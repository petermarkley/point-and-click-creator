"""Local helper for the point-and-click creator. Standard library only.

Serves the editor, stores the project, and runs Blender for exports and renders.
It listens on this computer only.
"""
import argparse
import atexit
import hashlib
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ENGINE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(ENGINE, "web")
RENDER_VERSION = 3  # bump when render_job.py changes what an image looks like
EXPORT_VERSION = 3
QUALITIES = ("draft", "final")


class UserError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def write_atomic(path, data):
    tmp = path + ".partial"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, path)


def inside(root, rel):
    """Resolve rel under root, refusing to leave it."""
    root = os.path.realpath(root)
    path = os.path.realpath(os.path.join(root, rel))
    if path != root and not path.startswith(root + os.sep):
        raise UserError("Not found", 404)
    return path


class Game:
    def __init__(self, folder, blender):
        self.dir, self.blender = os.path.abspath(folder), blender
        self.file = os.path.join(self.dir, "project.json")
        self.cache = os.path.join(self.dir, "cache")
        self.renders = os.path.join(self.dir, "renders")
        self.dist = os.path.join(self.dir, "dist")
        for d in (self.cache, self.renders, self.dist):
            os.makedirs(d, exist_ok=True)
        self.lock = threading.RLock()
        self.hashes = {}
        self.proc = None
        self.job = {"id": 0, "state": "idle"}
        if not os.path.exists(self.file):
            self.create()

    # ---- project ----
    def blends(self):
        found = []
        for base, dirs, files in os.walk(self.dir):
            dirs[:] = [d for d in dirs if d not in ("cache", "renders", "dist") and not d.startswith(".")]
            found += [os.path.relpath(os.path.join(base, f), self.dir) for f in files if f.endswith(".blend")]
        return sorted(found)

    def create(self):
        blends = self.blends()
        name = re.sub(r"^game-\d+-", "", os.path.basename(self.dir))
        self.store({
            "format": 3, "rev": 0,
            "title": name.replace("_", " ").replace("-", " ").title(),
            "blend": blends[0] if blends else "",
            "defaultEye": 1.6,
            "quality": {"draft": {"width": 2048, "samples": 8}, "final": {"width": 4096, "samples": 32}},
            "start": None, "nodes": [], "variables": [], "rules": [], "ending": "The end",
        })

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
            project["rev"] += 1
            self.store(project)
            return project["rev"]

    # ---- what is up to date ----
    def blend_path(self, project):
        path = inside(self.dir, project["blend"])
        if not project["blend"] or not os.path.isfile(path):
            raise UserError("The Blender scene file was not found. Choose one in the project settings.")
        return path

    def blend_hash(self, project):
        path = self.blend_path(project)
        st = os.stat(path)
        stamp = (path, st.st_mtime_ns, st.st_size)
        if stamp not in self.hashes:
            h = hashlib.sha1()
            with open(path, "rb") as f:
                for chunk in iter(lambda: f.read(1 << 20), b""):
                    h.update(chunk)
            self.hashes[stamp] = h.hexdigest()
        return self.hashes[stamp]

    def scene_name(self, project):
        return "scene-%s-%d.bin" % (self.blend_hash(project)[:12], EXPORT_VERSION)

    def render_key(self, project, node, quality, view):
        q = project["quality"][quality]
        recipe = [RENDER_VERSION, self.blend_hash(project), [round(float(v), 4) for v in position(node)],
                  q["width"], q["samples"], sorted(view["hidden"])]
        if view["collections"]:
            recipe.append(sorted(view["collections"]))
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
        info = {"blends": self.blends(), "scene": None, "sceneReady": False, "renders": {}, "job": self.job, "problem": None}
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
    def start_job(self, kind, project, script, arg):
        with self.lock:
            if self.job["state"] == "running":
                raise UserError("Blender is already busy. Wait for it to finish or cancel it.", 409)
            cmd = [self.blender, "--factory-startup", "--disable-autoexec", "-b", self.blend_path(project),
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
        return self.start_job("export", project, "export_scene.py", os.path.join(self.cache, self.scene_name(project)))

    def render(self, quality, ids):
        if quality not in QUALITIES:
            raise UserError("Unknown render quality.")
        project = self.load()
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
                                  "hiddenCollections": view["collections"]})
        if not items:
            raise UserError("Those renders are already up to date.")
        q = project["quality"][quality]
        path = os.path.join(self.cache, "job.json")
        with self.lock:
            if self.job["state"] != "running":  # start_job reports it if one is
                write_atomic(path, json.dumps({"out": self.renders, "width": int(q["width"]) // 2 * 2,
                                               "samples": int(q["samples"]), "items": items}).encode())
            return self.start_job("render", project, "render_job.py", path)

    # ---- packaging ----
    def build(self, game):
        """game is compiled by the editor; nodes refer to renders by key, one per view."""
        keys = sorted({k for n in game["nodes"].values() for k in n["images"].values()})
        for key in keys:
            if not re.fullmatch(r"[0-9a-f]{16}", key) or not os.path.exists(os.path.join(self.renders, key, "meta.json")):
                raise UserError("A render is missing. Render all nodes and build again.")
        slug = re.sub(r"[^a-z0-9]+", "_", game["title"].lower()).strip("_") or "game"
        path = os.path.join(self.dist, slug + ".game")
        with zipfile.ZipFile(path + ".partial", "w", zipfile.ZIP_STORED) as z:
            z.writestr("game.json", json.dumps(game, ensure_ascii=False))
            for key in keys:
                z.write(os.path.join(self.renders, key, "pano.jpg"), "images/%s.jpg" % key)
        os.replace(path + ".partial", path)
        write_atomic(os.path.join(self.dist, "player.html"), standalone_player())
        return {"game": slug + ".game", "bytes": os.path.getsize(path), "folder": self.dist}


def views(node):
    """The renders a node needs: the editor plans them from the game's visibility rules.
    Each is {bits, label, hidden: [object names], collections: [collection names]}."""
    planned = (node.get("plan") or {}).get("views")
    return planned or [{"bits": "", "label": "", "hidden": [], "collections": []}]


def position(node):
    return [node["x"], node["y"], node["floor"] + node["eye"]]


def standalone_player():
    """The player page with its scripts and styles folded in, so it is one file."""
    folder = os.path.join(WEB, "player")

    def read(ref):
        with open(os.path.normpath(os.path.join(folder, ref)), encoding="utf-8") as f:
            return f.read()

    html = read("index.html")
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

    def get(self, path):
        g = self.game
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
        else:
            self.file(inside(WEB, path.lstrip("/")), "no-store")

    def file(self, path, cache):
        if not os.path.isfile(path):
            raise UserError("Not found", 404)
        with open(path, "rb") as f:
            data = f.read()
        self.reply(200, data, mimetypes.guess_type(path)[0] or "application/octet-stream", cache)

    def post(self, path):
        g = self.game
        if self.headers.get("X-PNC") != "1":
            raise UserError("Forbidden", 403)
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}")
        if path == "/api/project":
            self.reply(200, {"rev": g.save(body)})
        elif path == "/api/export":
            self.reply(200, g.export())
        elif path == "/api/render":
            self.reply(200, g.render(body.get("quality"), body.get("nodes")))
        elif path == "/api/cancel":
            self.reply(200, g.cancel())
        elif path == "/api/build":
            self.reply(200, g.build(body))
        elif path == "/api/cleanup":
            self.reply(200, g.cleanup())
        else:
            raise UserError("Not found", 404)


def choose_game(arg):
    if arg:
        if not os.path.isdir(arg):
            sys.exit("No such folder: " + arg)
        return arg
    root = os.path.dirname(ENGINE)
    games = sorted(d for d in os.listdir(root) if d.startswith("game-") and os.path.isdir(os.path.join(root, d)))
    if not games:
        sys.exit("No game folders found. Make one named like game-001-my_game with a .blend file inside.")
    if len(games) == 1:
        return os.path.join(root, games[0])
    for i, name in enumerate(games, 1):
        print("%3d  %s" % (i, name))
    while True:
        pick = input("Open which game? ")
        if pick.isdigit() and 1 <= int(pick) <= len(games):
            return os.path.join(root, games[int(pick) - 1])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("game", nargs="?")
    ap.add_argument("--blender", default=os.environ.get("BLENDER", "blender"))
    ap.add_argument("--port", type=int, default=8360)
    ap.add_argument("--no-open", action="store_true")
    a = ap.parse_args()
    Handler.game = game = Game(choose_game(a.game), a.blender)
    atexit.register(game.cancel)
    try:
        server = ThreadingHTTPServer(("127.0.0.1", a.port), Handler)
    except OSError:
        sys.exit("Port %d is in use. The editor may already be open; otherwise try --port %d." % (a.port, a.port + 1))
    server.daemon_threads = True
    url = "http://localhost:%d/" % a.port
    print("Editing %s\nOpen %s   (press Ctrl-C here to stop)" % (game.dir, url), flush=True)
    if not a.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


main()
