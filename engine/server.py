"""Local helper for the point-and-click creator. Standard library only.

Serves the editor, stores the project, and runs Blender for exports and renders.
It listens on this computer only.
"""
import argparse
import atexit
import hashlib
import json
import math
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import unicodedata
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

ENGINE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(ENGINE)
EXAMPLE = "example_game"  # listed after the author's own games, which are named game-001-title
WEB = os.path.join(ENGINE, "web")
HELPER_VERSION = 5  # bump when the editor needs something new from this file, and change it in editor.js too
RENDER_VERSION = 3  # bump when render_job.py changes what an image looks like
EXPORT_VERSION = 3
QUALITIES = ("draft", "final")
ASSET_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif",
               ".webp": "image/webp", ".wav": "audio/wav", ".mp3": "audio/mpeg"}
ASSET_LIMIT = 200 * 1000 * 1000  # bytes in one imported file
DEFAULT_ASSETS = os.path.join(os.path.dirname(ENGINE), "default_assets")
INCLUDED = "@default/"  # projects refer to a file in default_assets by its path there, after this
# What a new game starts with. Anything that is not in default_assets is left out.
NEW_GAME_MUSIC = INCLUDED + "music/ready/scott-buckley-moonlight.mp3"
NEW_GAME_FOOTSTEP = INCLUDED + "sfx/ready/footstep-concrete.wav"
NEW_GAME_WIN_SOUND = INCLUDED + "sfx/ready/fanfare.wav"
NEW_GAME_GO_CURSOR = INCLUDED + "cursors/ready/footprints.png"
CREDIT_HEADINGS = ("Music", "Sounds", "Images", "CGI assets")


class UserError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def write_atomic(path, data):
    tmp = path + ".partial"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, path)


def asset_type(name):
    return ASSET_TYPES.get(os.path.splitext(name)[1].lower())


def inside(root, rel):
    """Resolve rel under root, refusing to leave it."""
    root = os.path.realpath(root)
    path = os.path.realpath(os.path.join(root, rel))
    if path != root and not path.startswith(root + os.sep):
        raise UserError("Not found", 404)
    return path


def web_link(value):
    """value if it is a link to a web page. Anything else could run as a script when clicked."""
    value = value.strip() if isinstance(value, str) else ""
    return value if re.fullmatch(r"https?://\S+", value, re.I) else ""


def describe(item):
    """What an entry of a meta.json says about crediting its file."""
    license = item.get("license")
    # No license (null) means made for this creator and included with it. Like CC0, it needs no credit,
    # so for both of those "attribute" decides. Anything under another license is always credited.
    licensed = license is not None and str(license).strip().upper() != "CC0"
    text = lambda key: str(item.get(key) or "").strip()
    return {"credited": licensed or item.get("attribute") is True, "licensed": licensed,
            "author": text("author"), "title": text("src-title"), "license": text("license"),
            "url": web_link(item.get("download-url")), "licenseUrl": web_link(item.get("license-url")),
            "edited": item.get("edited") is True}


def file_slug(title):
    """A title as a plain file name: "Café Noir" is cafe_noir."""
    plain = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "_", plain).strip("_") or "game"


def attribution_fields(about):
    """The meta.json fields for attribution typed in the editor, checked. None for no attribution."""
    if about is None:
        return None
    if not isinstance(about, dict):
        raise UserError("That is not an attribution.")
    got = {}
    for key in ("author", "title", "license", "url", "licenseUrl"):
        value = about.get(key) or ""
        if not isinstance(value, str) or len(value) > 1000:
            raise UserError("The attribution's %s is not usable text." % key)
        got[key] = value.strip()
    if not (got["author"] and got["title"] and got["license"]):
        raise UserError("Attribution needs an author, a title and a license.")
    for key in ("url", "licenseUrl"):
        if got[key] and not web_link(got[key]):
            raise UserError("Attribution links must start with http:// or https://")
    return {"download-url": got["url"] or None, "edited": about.get("edited") is True, "license": got["license"],
            "license-url": got["licenseUrl"] or None, "author": got["author"], "src-title": got["title"], "attribute": True}


def auxiliary_attributions(items):
    """In-project credits for works that are not separate files in assets/."""
    if not isinstance(items, list):
        raise UserError("Additional credits should be a list.")
    out = []
    for item in items:
        if not isinstance(item, dict) or item.get("heading") not in CREDIT_HEADINGS:
            raise UserError("An additional credit needs a heading: " + ", ".join(CREDIT_HEADINGS) + ".")
        out.append((item["heading"], describe(attribution_fields(item))))
    return out


def read_default_assets():
    """The ready files that default_assets/*/meta.json lists, for every game to use.
    Returns ({name: {path, title, kind, about}}, [problems]). about is from describe()."""
    found, problems = {}, []
    if not os.path.isdir(DEFAULT_ASSETS):
        return found, problems
    for folder in sorted(os.listdir(DEFAULT_ASSETS)):
        meta = os.path.join(DEFAULT_ASSETS, folder, "meta.json")
        if not os.path.isfile(meta):
            continue
        where = "default_assets/%s/meta.json" % folder
        try:
            with open(meta, encoding="utf-8-sig") as f:
                items = json.load(f)
        except (OSError, ValueError) as e:
            problems.append("%s could not be read: %s" % (where, e))
            continue
        if not isinstance(items, list):
            problems.append("%s should hold a list." % where)
            continue
        for item in items:
            file = item.get("file") if isinstance(item, dict) else None
            if not isinstance(file, str):
                problems.append('An entry in %s has no "file".' % where)
                continue
            parts = file.split("/")
            if parts[:2] != ["default_assets", folder] or ".." in parts:
                problems.append("%s lists %s, which is not in its folder." % (where, file))
                continue
            if parts[2:3] != ["ready"]:
                continue  # only what is ready is offered
            try:
                path = inside(os.path.join(DEFAULT_ASSETS, folder, "ready"), "/".join(parts[3:]))
            except (UserError, ValueError):
                path = None
            if not path or not asset_type(file) or not os.path.isfile(path):
                problems.append("%s lists %s, which is missing or not a usable kind of file." % (where, file))
                continue
            title = str(item.get("display-title") or parts[-1])
            kind = "Images" if asset_type(file).startswith("image/") else "Music" if folder == "music" else "Sounds"
            found[INCLUDED + "/".join(parts[1:])] = {"path": path, "title": title, "kind": kind, "about": describe(item)}
    return found, problems


def credits_for(game, names, included, attributions, auxiliary=()):
    """The credits for the files a game uses, and its additional credits: [{heading, items}].
    An item is {author, title}, and maybe url, license, licenseUrl and edited."""
    tracks = game.get("music", []) + [t for area in game.get("areas", []) for t in area["tracks"]]
    as_music = {t["file"] for t in tracks}
    groups = {heading: {} for heading in CREDIT_HEADINGS}

    def add(about, kind, label=""):
        if not about["credited"]:
            return
        item = {"author": about["author"], "title": about["title"] or ("" if about["author"] else label)}
        if about["url"]:
            item["url"] = about["url"]
        if about["licensed"] and about["license"]:
            item["license"] = about["license"]
            if about["licenseUrl"]:
                item["licenseUrl"] = about["licenseUrl"]
            if about["edited"]:
                item["edited"] = True
        # one line for each work, however many files come from it
        key = (item["author"], item["title"], item.get("url", ""), item.get("license", ""))
        if key not in groups[kind] or item.get("edited"):
            groups[kind][key] = item

    for name in names:
        if name in included:
            about, kind, label = included[name]["about"], included[name]["kind"], included[name]["title"]
        else:
            key = unicodedata.normalize("NFC", name)
            if key not in attributions:
                continue
            about, label = describe(attributions[key]), name.split("/")[-1]
            # A game's own sound is music if it is used as a track
            kind = "Images" if asset_type(name).startswith("image/") else "Music" if name in as_music else "Sounds"
        add(about, kind, label)
    for heading, about in auxiliary:
        add(about, heading)
    return [{"heading": heading, "items": [items[key] for key in sorted(items)]} for heading, items in groups.items() if items]


class Game:
    def __init__(self, folder, blender, title=None):
        self.dir, self.blender = os.path.abspath(folder), blender
        # The editor sends this back, so that a tab left open from another game can't save into this one
        self.id = hashlib.sha1(os.path.realpath(self.dir).encode()).hexdigest()[:12]
        self.file = os.path.join(self.dir, "project.json")
        self.cache = os.path.join(self.dir, "cache")
        self.renders = os.path.join(self.dir, "renders")
        self.dist = os.path.join(self.dir, "dist")
        self.asset_dir = os.path.join(self.dir, "assets")  # made when something is first imported
        for d in (self.cache, self.renders, self.dist):
            os.makedirs(d, exist_ok=True)
        self.lock = threading.RLock()
        self.hashes = {}
        self.proc = None
        self.job = {"id": 0, "state": "idle"}
        if not os.path.exists(self.file):
            self.create(title)

    # ---- project ----
    def blends(self):
        found = []
        for base, dirs, files in os.walk(self.dir):
            dirs[:] = [d for d in dirs if d not in ("cache", "renders", "dist") and not d.startswith(".")]
            found += [os.path.relpath(os.path.join(base, f), self.dir) for f in files if f.endswith(".blend")]
        return sorted(found)

    def create(self, title=None):
        blends = self.blends()
        name = re.sub(r"^game-\d+-", "", os.path.basename(self.dir))
        project = {
            "format": 3, "rev": 0,
            "title": title or name.replace("_", " ").replace("-", " ").title(),
            "blend": blends[0] if blends else "",
            "defaultEye": 1.6,
            "quality": {"draft": {"width": 2048, "samples": 8}, "final": {"width": 4096, "samples": 32}},
            "start": None, "nodes": [], "variables": [], "rules": [], "ending": "The end",
        }
        included = read_default_assets()[0]
        if NEW_GAME_MUSIC in included:
            project["music"] = [{"id": "mdefault", "file": NEW_GAME_MUSIC, "when": []}]
        if NEW_GAME_FOOTSTEP in included:
            project["footstep"] = NEW_GAME_FOOTSTEP
        if NEW_GAME_WIN_SOUND in included:
            project["winSound"] = NEW_GAME_WIN_SOUND
        if NEW_GAME_GO_CURSOR in included:
            project["cursors"] = {"go": NEW_GAME_GO_CURSOR}
        self.store(project)

    def load(self):
        with self.lock, open(self.file, encoding="utf-8") as f:
            project = json.load(f)
        if project["format"] == 1:  # renders used to be six square cube sides
            for q in project["quality"].values():
                q["width"] = 4 * q.pop("faceSize")
            project["format"] = 2
        if project["format"] == 2:  # a zone used to have one action, and there was no game logic
            for node in project["nodes"]:
                for z in node["zones"]:
                    z["actions"] = [{"when": [], "set": [], "go": z.pop("action", {}).get("go")}]
            project.update(format=3, variables=[], rules=[], ending="The end")
        return project

    def store(self, project):
        write_atomic(self.file, json.dumps(project, indent=1, ensure_ascii=False).encode())

    def save(self, project):
        with self.lock:
            if not isinstance(project, dict) or not isinstance(project.get("nodes"), list):
                raise UserError("That is not a project.")
            if project.get("rev") != self.load()["rev"]:
                raise UserError("This project was changed in another window. Reload to get the latest version.", 409)
            auxiliary_attributions(project.get("auxiliaryCredits", []))  # validate before saving
            project["rev"] += 1
            self.store(project)
            return project["rev"]

    # ---- pictures and sounds ----
    def assets(self, included):
        """Every file this game can use: its own in assets/ and its subfolders, then the included ones.
        [{name, bytes, time}], and included ones also have a title and kind."""
        out = []
        for name, a in included.items():
            st = os.stat(a["path"])
            out.append({"name": name, "title": a["title"], "kind": a["kind"], "bytes": st.st_size, "time": int(st.st_mtime * 1000)})
        for base, dirs, files in os.walk(self.asset_dir):
            dirs[:] = [d for d in dirs if not d.startswith(".")
                       and not (base == self.asset_dir and d + "/" == INCLUDED)]  # that name is taken
            for name in files:
                path = os.path.join(base, name)
                if not name.startswith(".") and asset_type(name) and os.path.isfile(path):
                    st = os.stat(path)
                    out.append({"name": os.path.relpath(path, self.asset_dir).replace(os.sep, "/"),
                                "bytes": st.st_size, "time": int(st.st_mtime * 1000)})
        return sorted(out, key=lambda a: a["name"].lower())

    def asset_path(self, name, included):
        if name.startswith(INCLUDED):
            if name not in included:
                raise UserError("Not found", 404)
            return included[name]["path"]
        return inside(self.asset_dir, name)

    # A game's own files have their attribution in assets/meta.json, in the same form as default_assets
    def attributions(self):
        """{name: its meta.json entry}. Refuses a file it can't read, rather than losing credits."""
        path = os.path.join(self.asset_dir, "meta.json")
        if not os.path.exists(path):
            return {}
        try:
            with open(path, encoding="utf-8-sig") as f:
                items = json.load(f)
        except (OSError, ValueError) as e:
            raise UserError("assets/meta.json could not be read: %s" % e)
        out = {}
        for item in items if isinstance(items, list) else [None]:
            file = item.get("file") if isinstance(item, dict) else None
            if not isinstance(file, str) or not file.startswith("assets/"):
                raise UserError('assets/meta.json should be a list of entries, each with a "file" starting assets/')
            out[unicodedata.normalize("NFC", file[len("assets/"):])] = item
        return out

    def store_attribution(self, entries, name, fields):
        """Set one file's attribution, or with no fields take it away. Anything else in its entry stays."""
        key = unicodedata.normalize("NFC", name)
        item = entries.get(key, {"file": "assets/" + name})
        if fields:
            entries[key] = dict(item, **fields)
        elif key not in entries:
            return
        else:
            ours = ("download-url", "edited", "license", "license-url", "author", "src-title", "attribute")
            rest = {k: v for k, v in item.items() if k not in ours}
            if len(rest) > 1:
                entries[key] = rest
            else:
                del entries[key]
        os.makedirs(self.asset_dir, exist_ok=True)
        text = json.dumps(list(entries.values()), indent=4, ensure_ascii=False) + "\n"
        write_atomic(os.path.join(self.asset_dir, "meta.json"), text.encode())

    def set_attribution(self, name, about):
        fields = attribution_fields(about)
        with self.lock:
            entries = self.attributions()
            # Taking away also works for a file that has gone
            if fields and name not in {a["name"] for a in self.assets({})}:
                raise UserError("That file is not in the assets folder.")
            self.store_attribution(entries, name, fields)
        return {"ok": True}

    def import_asset(self, name, data, about=None):
        """Copy a file into assets/ without ever replacing one, with its attribution if it has one.
        Returns the name it got."""
        stem, ext = os.path.splitext(re.split(r"[/\\]", name)[-1])
        ext = ext.lower()
        if ext not in ASSET_TYPES:
            raise UserError("Use PNG, JPEG, GIF or WebP for pictures, and WAV or MP3 for sounds.")
        if not data:
            raise UserError("That file is empty.")
        stem = re.sub(r"[^\w .()'-]+", "_", stem).lstrip(". ")[:80] or "file"
        fields = attribution_fields(about)
        with self.lock:
            entries = self.attributions()  # before anything is written, in case it can't be read
            os.makedirs(self.asset_dir, exist_ok=True)
            there = {f.lower(): f for f in os.listdir(self.asset_dir)}  # the disk may ignore case, so report names as they are
            final, n = stem + ext, 1
            while final.lower() in there:
                old = os.path.join(self.asset_dir, there[final.lower()])
                if os.path.isfile(old):
                    with open(old, "rb") as f:
                        if f.read() == data:
                            final = there[final.lower()]
                            if fields:  # otherwise it keeps what it had
                                self.store_attribution(entries, final, fields)
                            return final
                n += 1
                final = "%s-%d%s" % (stem, n, ext)
            write_atomic(os.path.join(self.asset_dir, final), data)
            self.store_attribution(entries, final, fields)  # also clears what was left from a deleted file of that name
        return final

    # ---- what is up to date ----
    def blend_path(self, project):
        """The scene used for panorama rendering."""
        name = project.get("blend")
        path = inside(self.dir, name) if isinstance(name, str) else ""
        if not name or not os.path.isfile(path):
            raise UserError("The rendering scene file was not found. Choose one in the project settings.")
        return path

    def preview_blend_path(self, project):
        """The scene used to make the editor's interactive preview; defaults to the render scene."""
        name = project.get("previewBlend") or project.get("blend")
        path = inside(self.dir, name) if isinstance(name, str) else ""
        if not name or not os.path.isfile(path):
            raise UserError("The preview scene file was not found. Choose one in the project settings.")
        return path

    def file_hash(self, path):
        st = os.stat(path)
        stamp = (path, st.st_mtime_ns, st.st_size)
        if stamp not in self.hashes:
            h = hashlib.sha1()
            with open(path, "rb") as f:
                for chunk in iter(lambda: f.read(1 << 20), b""):
                    h.update(chunk)
            self.hashes[stamp] = h.hexdigest()
        return self.hashes[stamp]

    def blend_hash(self, project):
        return self.file_hash(self.blend_path(project))

    def preview_blend_hash(self, project):
        return self.file_hash(self.preview_blend_path(project))

    def scene_name(self, project):
        return "scene-%s-%d.bin" % (self.preview_blend_hash(project)[:12], EXPORT_VERSION)

    def render_key(self, project, node, quality, view):
        q = project["quality"][quality]
        recipe = [RENDER_VERSION, self.blend_hash(project), [round(float(v), 4) for v in position(node)],
                  q["width"], q["samples"], sorted(view["hidden"])]
        if view["collections"]:
            recipe.append(sorted(view["collections"]))
        crop = crop_of(node, int(q["width"]) // 2 * 2)
        if crop:
            recipe.append(["crop"] + [round(crop[k], 5) if isinstance(crop[k], float) else crop[k] for k in ("yaw", "pitch", "a", "b", "width", "height")])
        focus = focus_of(project, node)
        if focus:  # only when on, so that older renders stay valid
            recipe.append(["focus", round(focus["distance"], 4), round(focus["fstop"], 3)])
        if project.get("cameraProxy"):
            recipe.append(["proxy", project["cameraProxy"]])
        return hashlib.sha1(json.dumps(recipe).encode()).hexdigest()[:16]

    def render_status(self, project):
        """Node id -> one entry per view the node needs: {bits, label, draft, final}."""
        out = {}
        for node in project["nodes"]:
            out[node["id"]] = []
            for view in views(node):
                entry = {"bits": view["bits"], "label": view["label"]}
                for q in QUALITIES:
                    key = self.render_key(project, node, q, view)
                    try:
                        with open(os.path.join(self.renders, key, "meta.json")) as f:
                            entry[q] = {"key": key, "seconds": json.load(f)["seconds"]}
                    except (OSError, ValueError, KeyError):
                        entry[q] = None
                out[node["id"]].append(entry)
        return out

    def status(self):
        project = self.load()
        included, problems = read_default_assets()
        assets, lost = self.assets(included), []
        try:
            entries = self.attributions()
            for a in assets:
                key = unicodedata.normalize("NFC", a["name"])
                if key in entries and a["name"] not in included:
                    a["about"] = describe(entries[key])
            there = {unicodedata.normalize("NFC", a["name"]) for a in assets}
            lost = sorted(key for key, item in entries.items() if key not in there and describe(item)["credited"])
        except UserError as e:
            problems.append(str(e))
        info = {"helper": HELPER_VERSION, "blends": self.blends(), "assets": assets, "assetProblems": problems,
                "lostCredits": lost, "scene": None, "sceneReady": False, "renders": {}, "job": self.job, "problem": None}
        try:
            info["scene"] = self.scene_name(project)
            info["sceneReady"] = os.path.exists(os.path.join(self.cache, info["scene"]))
            info["renders"] = self.render_status(project)
            info["storage"] = self.storage(project)
        except UserError as e:
            info["problem"] = str(e)
        return info

    # ---- render folders ----
    def unused(self, project):
        """Render folders that no node needs now, at either quality: {name: bytes}. They are left over
        from earlier versions of the .blend, node positions, quality settings or visibility rules."""
        wanted = {self.render_key(project, n, q, v) for n in project["nodes"] for v in views(n) for q in QUALITIES}
        out = {}
        for entry in os.scandir(self.renders):
            if entry.is_dir() and entry.name not in wanted:
                out[entry.name] = sum(f.stat().st_size for f in os.scandir(entry.path) if f.is_file())
        return out

    def storage(self, project):
        total = sum(f.stat().st_size for d in os.scandir(self.renders) if d.is_dir()
                    for f in os.scandir(d.path) if f.is_file())
        unused = self.unused(project)
        return {"bytes": total, "unused": len(unused), "unusedBytes": sum(unused.values())}

    def cleanup(self):
        """Delete unused render folders and old scene previews."""
        with self.lock:
            if self.job["state"] == "running":
                raise UserError("Wait for Blender to finish first.", 409)
            project = self.load()
            unused = self.unused(project)
            for name in unused:
                shutil.rmtree(os.path.join(self.renders, name), ignore_errors=True)
            current = self.scene_name(project)
            for entry in os.scandir(self.cache):
                if entry.name.startswith("scene-") and entry.name != current:
                    os.remove(entry.path)
            return {"removed": len(unused), "bytes": sum(unused.values())}

    # ---- Blender jobs, one at a time ----
    def start_job(self, kind, project, script, arg, scene=None):
        with self.lock:
            if self.job["state"] == "running":
                raise UserError("Blender is already busy. Wait for it to finish or cancel it.", 409)
            cmd = [self.blender, "--factory-startup", "--disable-autoexec", "-b", scene or self.blend_path(project),
                   "--python-exit-code", "1", "-P", os.path.join(ENGINE, "blender", script), "--", arg]
            if os.name != "nt":
                cmd = ["nice", "-n", "10"] + cmd  # keep the editor responsive
            try:
                self.proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                             text=True, errors="replace")
            except OSError as e:
                raise UserError("Could not start Blender: %s" % e)
            self.job = {"id": self.job["id"] + 1, "kind": kind, "state": "running", "text": "Starting Blender",
                        "done": 0, "total": 1, "finished": 0, "started": time.time()}
            threading.Thread(target=self.watch, args=(self.proc, self.job), daemon=True).start()
            return self.job

    def watch(self, proc, job):
        with open(os.path.join(self.cache, "blender.log"), "w", encoding="utf-8") as log:
            for line in proc.stdout:
                log.write(line)
                if line.startswith("@@P "):
                    try:
                        job.update(json.loads(line[4:]))
                    except ValueError:
                        pass
        code = proc.wait()
        job["seconds"] = round(time.time() - job["started"], 1)
        if job.get("cancelled"):
            job["text"], job["state"] = "Cancelled", "cancelled"
        elif code == 0:
            job["state"] = "done"
        else:
            job["text"] = "Blender stopped with an error. Details are in cache/blender.log."
            job["state"] = "failed"

    def cancel(self):
        with self.lock:
            if self.job["state"] == "running":
                self.job["cancelled"] = True
                self.proc.terminate()
            return self.job

    def export(self):
        project = self.load()
        return self.start_job("export", project, "export_scene.py", os.path.join(self.cache, self.scene_name(project)),
                              scene=self.preview_blend_path(project))

    def render(self, quality, ids):
        if quality not in QUALITIES:
            raise UserError("Unknown render quality.")
        project = self.load()
        q = project["quality"][quality]
        ready, items, seen = self.render_status(project), [], set()
        for node in project["nodes"]:
            if ids is not None and node["id"] not in ids:
                continue
            for view, done in zip(views(node), ready[node["id"]]):
                key = self.render_key(project, node, quality, view)
                if not done[quality] and key not in seen:
                    seen.add(key)
                    items.append({"key": key, "label": node["name"] + (", " + view["label"] if view["label"] else ""),
                                  "position": position(node), "hidden": view["hidden"],
                                  "hiddenCollections": view["collections"],
                                  "focus": focus_of(project, node), "crop": crop_of(node, int(q["width"]) // 2 * 2)})
        if not items:
            raise UserError("Those renders are already up to date.")
        path = os.path.join(self.cache, "job.json")
        with self.lock:
            if self.job["state"] != "running":  # start_job reports it if one is
                write_atomic(path, json.dumps({"out": self.renders, "width": int(q["width"]) // 2 * 2,
                                               "samples": int(q["samples"]), "items": items,
                                               "cameraProxy": str(project.get("cameraProxy") or "")}).encode())
            return self.start_job("render", project, "render_job.py", path)

    # ---- packaging ----
    def build(self, game):
        """game is compiled by the editor; nodes refer to renders by key, one per view."""
        keys = sorted({k for n in game["nodes"].values() for k in n["images"].values()})
        for key in keys:
            if not re.fullmatch(r"[0-9a-f]{16}", key) or not os.path.exists(os.path.join(self.renders, key, "meta.json")):
                raise UserError("A render is missing. Render all nodes and build again.")
        assets, included = sorted(set(game.get("assets", []))), read_default_assets()[0]
        gone = set(assets) - {a["name"] for a in self.assets(included)}
        if gone:
            raise UserError("Missing media files: %s." % ", ".join(sorted(gone)))
        auxiliary = auxiliary_attributions(self.load().get("auxiliaryCredits", []))
        game["credits"] = credits_for(game, assets, included, self.attributions(), auxiliary)
        slug = file_slug(game["title"])
        path = os.path.join(self.dist, slug + ".game")
        with zipfile.ZipFile(path + ".partial", "w", zipfile.ZIP_STORED, strict_timestamps=False) as z:
            z.writestr("game.json", json.dumps(game, ensure_ascii=False))
            for key in keys:
                z.write(os.path.join(self.renders, key, "pano.jpg"), "images/%s.jpg" % key)
            for name in assets:
                z.write(self.asset_path(name, included), "assets/" + name)
        os.replace(path + ".partial", path)
        write_atomic(os.path.join(self.dist, "player.html"), standalone_player(slug + ".game"))
        return {"game": slug + ".game", "bytes": os.path.getsize(path), "folder": self.dist}


def views(node):
    """The renders a node needs: the editor plans them from the game's visibility rules.
    Each is {bits, label, hidden: [object names], collections: [collection names]}."""
    planned = (node.get("plan") or {}).get("views")
    return planned or [{"bits": "", "label": "", "hidden": [], "collections": []}]


def focus_of(project, node):
    """The focal blur settings a node renders with, or None if it has none. Keep in step with PNC.focusOf."""
    own = {**{"on": False, "distance": 10, "fstop": 2.8}, **(project.get("focus") or {}), **(node.get("focus") or {})}
    if not own["on"]:
        return None
    try:
        return {"distance": max(0.001, float(own["distance"])), "fstop": max(0.01, float(own["fstop"]))}
    except (TypeError, ValueError):
        raise UserError("The focal blur settings are not numbers.")


def crop_of(node, width):
    """The part of the panorama a closeup node renders, or None for an ordinary node. width is the width of a
    whole panorama at this quality. The crop is centred on the frame's middle and tilted to face it, so that it
    is [-a, a] across and [-b, b] up and down. It is a square, reaching as far as the frame's long side plus its
    margin, so that a window of any shape finds the picture it needs. Keep in step with PNC.cropOf."""
    c = node.get("closeup")
    if not c:
        return None
    try:
        v, k = c["view"], 1 + 2 * float(c["margin"])
        half = float(v["half"]) if "half" in v else max(float(v["tx"]), float(v["ty"]))
        yaw, pitch, a = float(v["yaw"]), float(v["pitch"]), math.atan(half * k)
        b = a  # a square: see PNC.cropOf
        ppd = width / 360 * float(c["scale"])
    except (KeyError, TypeError, ValueError):
        raise UserError("The closeup %s has no usable view. Set its view first." % node.get("name", ""))
    if not (0 < a < math.radians(85) and 0 < b < math.radians(85)) or ppd <= 0:
        raise UserError("The closeup %s shows too wide a part of the scene. Zoom in and set its view again." % node.get("name", ""))
    w, h = max(2, round(2 * math.degrees(a) * ppd)), max(2, round(2 * math.degrees(b) * ppd))
    if max(w, h) > 16384:
        raise UserError("The closeup %s would be %d pixels across. Lower its resolution." % (node.get("name", ""), max(w, h)))
    return {"yaw": yaw, "pitch": pitch, "a": a, "b": b, "width": w // 2 * 2, "height": h // 2 * 2}


def position(node):
    return [node["x"], node["y"], node["floor"] + node["eye"]]


def standalone_player(game_file):
    """The player page with its scripts and styles folded in, so it is one file.
    It names the game to load when it is on a website."""
    folder = os.path.join(WEB, "player")

    def read(ref):
        with open(os.path.normpath(os.path.join(folder, ref)), encoding="utf-8") as f:
            return f.read()

    html = read("index.html")
    html = html.replace('<meta name="pnc-game" content="">', '<meta name="pnc-game" content="%s">' % game_file)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: "<style>\n%s</style>" % read(m[1]), html)
    html = re.sub(r'<script src="([^"]+)"></script>',
                  lambda m: "<script>\n%s</script>" % read(m[1]).replace("</script", "<\\/script"), html)
    return html.encode()


class Handler(BaseHTTPRequestHandler):
    game = None
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def reply(self, status, body, kind="application/json", cache="no-store"):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-PNC-Game", self.game.id)
        self.end_headers()
        self.wfile.write(body)

    def handle_safely(self, action):
        try:
            # Other websites must not be able to reach this helper through the browser.
            port = self.server.server_address[1]
            if self.headers.get("Host") not in ("localhost:%d" % port, "127.0.0.1:%d" % port):
                raise UserError("Forbidden", 403)
            action(unquote(urlsplit(self.path).path))
        except UserError as e:
            self.close_connection = True
            self.reply(e.status, {"error": str(e)})
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        except (KeyError, TypeError, ValueError) as e:
            self.close_connection = True
            self.reply(400, {"error": "Invalid request or project data (%s: %s)" % (type(e).__name__, e)})

    def do_GET(self):
        self.handle_safely(self.get)

    def do_POST(self):
        self.handle_safely(self.post)

    def same_game(self):
        if self.headers.get("X-PNC-Game") != self.game.id:
            raise UserError("This tab is out of date: the helper was restarted, and is editing %s. Reload the tab."
                            % os.path.basename(self.game.dir), 409)

    def get(self, path):
        g = self.game
        if path.startswith("/api/") and self.headers.get("X-PNC-Game"):  # not sent until the editor has been told it
            self.same_game()
        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/editor/index.html")
            self.send_header("Content-Length", "0")
            self.end_headers()
        elif path == "/api/project":
            self.reply(200, g.load())
        elif path == "/api/status":
            self.reply(200, g.status())
        elif path == "/api/job":
            self.reply(200, g.job)
        elif path.startswith(("/cache/", "/renders/", "/dist/")):
            top, rel = path[1:].split("/", 1)
            # Cached scenes and renders are named by their content, so they never change.
            self.file(inside(os.path.join(g.dir, top), rel), "no-store" if top == "dist" else "max-age=31536000, immutable")
        elif path.startswith("/assets/"):
            name, kind = path[len("/assets/"):], asset_type(path)
            if not kind:
                raise UserError("Not found", 404)
            full = g.asset_path(name, read_default_assets()[0] if name.startswith(INCLUDED) else {})
            # The editor puts each file's time in the query, so an edited file gets a new address.
            self.file(full, "max-age=31536000, immutable", kind)
        else:
            self.file(inside(WEB, path.lstrip("/")), "no-store")

    def file(self, path, cache, kind=None):
        if not os.path.isfile(path):
            raise UserError("Not found", 404)
        with open(path, "rb") as f:
            data = f.read()
        self.reply(200, data, kind or mimetypes.guess_type(path)[0] or "application/octet-stream", cache)

    def post(self, path):
        g = self.game
        if self.headers.get("X-PNC") != "1":
            raise UserError("Forbidden", 403)
        self.same_game()
        size = int(self.headers.get("Content-Length") or 0)
        if path == "/api/asset":  # the body is the file itself
            if not 0 <= size <= ASSET_LIMIT:
                raise UserError("That file is too big to import. The limit is %d MB." % (ASSET_LIMIT // 1000000), 413)
            data = self.rfile.read(size)
            query = parse_qs(urlsplit(self.path).query)
            about = json.loads(query.get("attribution", ["null"])[0])
            self.reply(200, {"name": g.import_asset(query.get("name", [""])[0], data, about)})
            return
        body = json.loads(self.rfile.read(size) or b"{}")
        if path == "/api/project":
            self.reply(200, {"rev": g.save(body)})
        elif path == "/api/export":
            self.reply(200, g.export())
        elif path == "/api/render":
            self.reply(200, g.render(body.get("quality"), body.get("nodes")))
        elif path == "/api/cancel":
            self.reply(200, g.cancel())
        elif path == "/api/attribution":
            self.reply(200, g.set_attribution(str(body["name"]), body.get("attribution")))
        elif path == "/api/build":
            self.reply(200, g.build(body))
        elif path == "/api/cleanup":
            self.reply(200, g.cleanup())
        else:
            raise UserError("Not found", 404)


def game_title(folder):
    try:
        with open(os.path.join(ROOT, folder, "project.json"), encoding="utf-8") as f:
            return str(json.load(f)["title"])
    except (OSError, ValueError, KeyError, TypeError):
        return ""


def new_game(blender):
    """Ask for a title, then make a game folder with a simple scene in it. Returns (folder, title)."""
    while True:
        title = "".join(c for c in input("Title of the new game: ") if c.isprintable()).strip()
        if title:
            break
    slug = file_slug(title)[:50].rstrip("_")
    taken = [int(m[1]) for m in (re.match(r"game-(\d+)", d) for d in os.listdir(ROOT)) if m]
    folder = os.path.join(ROOT, "game-%03d-%s" % (max(taken, default=0) + 1, slug))
    scenes = os.path.join(folder, "env_scene_src")
    blend = os.path.join(scenes, slug + ".blend")
    os.makedirs(scenes)
    print("Making it, with a simple scene to start from...", flush=True)
    problem = ""
    try:
        done = subprocess.run([blender, "--factory-startup", "-b", "--python-exit-code", "1", "-P",
                               os.path.join(ENGINE, "blender", "new_scene.py"), "--", blend],
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
        if done.returncode or not os.path.isfile(blend):
            problem = done.stdout[-1500:].strip() or "It stopped without saying why."
    except OSError as e:
        problem = str(e)
    if problem:
        for path in (scenes, folder):
            try:
                os.rmdir(path)  # only if empty
            except OSError:
                pass
        sys.exit("Blender could not make the scene for the new game.\n" + problem)
    print("\nMade %s\nIts scene is %s\nChange that in Blender whenever you like.\n" % (folder, blend))
    return folder, title


def choose_game(arg, blender):
    """Returns (folder, title), where title is only for a game that is new."""
    if arg:
        if not os.path.isdir(arg):
            sys.exit("No such folder: %s\nStart again without naming one to make a new game." % arg)
        return arg, None
    games = sorted(d for d in os.listdir(ROOT) if d.startswith("game-") and os.path.isdir(os.path.join(ROOT, d)))
    if os.path.isdir(os.path.join(ROOT, EXAMPLE)):
        games.append(EXAMPLE)
    print("Point-and-Click Creator\n\n  N  Start a new game")
    for i, name in enumerate(games, 1):
        title = game_title(name)
        print("%3d  %s" % (i, "%s (%s)" % (title, name) if title else name))
    print()
    while True:
        pick = input("Type N or a number, then press Return: ").strip()
        if pick.lower() == "n":
            return new_game(blender)
        if pick.isdigit() and 1 <= int(pick) <= len(games):
            return os.path.join(ROOT, games[int(pick) - 1]), None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("game", nargs="?", help="a game folder; leave it out to choose or start one")
    ap.add_argument("--blender", default=os.environ.get("BLENDER", "blender"))
    ap.add_argument("--port", type=int, default=8360)
    ap.add_argument("--no-open", action="store_true")
    a = ap.parse_args()
    # Take the port before asking anything, but don't answer on it until there is a game
    server = ThreadingHTTPServer(("127.0.0.1", a.port), Handler, bind_and_activate=False)
    in_use = ("The editor is already open in another Terminal window. To work on another game, "
              "press Ctrl-C in that window and then start again.\n(Or something else is using port %d: try --port %d.)"
              % (a.port, a.port + 1))
    try:
        server.server_bind()
    except OSError:
        server.server_close()
        sys.exit(in_use)
    try:
        folder, title = choose_game(a.game, a.blender)
    except (EOFError, KeyboardInterrupt):
        sys.exit("\nStopped.")
    Handler.game = game = Game(folder, a.blender, title)
    atexit.register(game.cancel)
    try:
        server.server_activate()
    except OSError:
        sys.exit(in_use)
    server.daemon_threads = True
    url = "http://localhost:%d/" % a.port
    print("Editing %s\nOpen %s   (press Ctrl-C here to stop, or to switch games)" % (game.dir, url), flush=True)
    if not a.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


main()
