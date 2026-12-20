// Speech text, HUD, sound and cursors, used by both editor and player. Plain script: adds to window.PNC.
// None of it touches the render or the game state. All of it is optional. Files are paths inside the game's
// assets/, or "@default/..." for those in default_assets/, which every game can use.
//
// The functions take a "game": either project.json or game.json, which name these things alike.
//   footstep: file                                      for every move between nodes
//   winSound: file                                      for every outcome that wins
//   footsteps: [{between: [node id, node id], sound}]   for one connection, either way. "" is silence.
//   music: [track]                                      track = {id, file, when}. The first that holds plays. "" is silence.
//   areas: [{id, name, tracks: [track]}]                other music, for the nodes that choose it
//   node.music: area id | "none"                        left out: the game's music
//   hud: [{id, name, image, when}], hudSize: pixels     top left, in list order
//   variable.hud: true                                  top right
//   cursors: {go, act, win}                             default cursor for each kind of outcome
//   hotspots: {file: [x, y]}                            where a cursor image clicks, as fractions of its size
//   action.text: {text, min?, max?}                     seconds; max null waits for a click
//   action.sound, action.cursor                         left out: the default. "": silence, or the browser's pointer.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});

  PNC.IMAGE_FILE = /\.(png|jpe?g|gif|webp)$/i;
  PNC.AUDIO_FILE = /\.(wav|mp3)$/i;
  PNC.HUD_SIZE = 48;
  PNC.TEXT_MIN = 3;
  PNC.TEXT_MAX = 10;
  const CURSOR_SIZE = 32; // browsers refuse bigger cursors near the edges of the window
  const CUT = 0.01; // seconds: just enough of a ramp that a hard cut does not pop

  // How long a speech box stays: no clicks count before min, and it goes by itself at max (null: never)
  PNC.textTimes = function (text) {
    const min = text.min ?? PNC.TEXT_MIN, max = text.max === undefined ? PNC.TEXT_MAX : text.max;
    return { min, max: max === null ? null : Math.max(min, max) };
  };

  PNC.connection = (game, a, b) => (game.footsteps || []).find((k) => k.between.includes(a) && k.between.includes(b)) || null;
  // A node of a game: the editor has a list of them, the player a table
  PNC.nodeOf = (game, id) => (Array.isArray(game.nodes) ? game.nodes.find((n) => n.id === id) : game.nodes[id]) || null;
  // Going into or out of a closeup makes no sound, unless that connection has its own
  PNC.footstep = function (game, a, b) {
    const own = PNC.connection(game, a, b);
    if (own) return own.sound;
    const p = PNC.nodeOf(game, a), q = PNC.nodeOf(game, b);
    return (p && p.closeup) || (q && q.closeup) ? "" : game.footstep || "";
  };
  // An outcome's own sound replaces the footstep or winning sound
  PNC.clickSound = (game, from, action) =>
    action.sound ?? (action.win ? game.winSound || "" : action.go ? PNC.footstep(game, from, action.go) : "");

  PNC.musicFor = function (game, node, state) {
    if (node.music === "none") return "";
    const area = node.music && (game.areas || []).find((k) => k.id === node.music);
    const track = ((area ? area.tracks : game.music) || []).find((t) => PNC.holds(t.when, state));
    return track ? track.file : "";
  };

  PNC.cursorKind = (action) => (action.win ? "win" : action.go ? "go" : "act");
  PNC.cursorFor = (game, action) => action.cursor ?? ((game.cursors || {})[PNC.cursorKind(action)] || "");
  PNC.cursorFiles = function (game, nodes) {
    const own = nodes.flatMap((n) => n.zones.flatMap((z) => z.actions.map((a) => a.cursor)));
    return [...new Set([...Object.values(game.cursors || {}), ...own])].filter(Boolean);
  };

  // Every file the game needs, given the nodes with the zones it will have
  PNC.assetsUsed = function (game, nodes) {
    const tracks = [...(game.music || []), ...(game.areas || []).flatMap((k) => k.tracks)];
    const files = [game.footstep, game.winSound, ...(game.footsteps || []).map((k) => k.sound), ...tracks.map((t) => t.file),
      ...(game.hud || []).map((k) => k.image), (game.startScreen || {}).image, (game.endScreen || {}).image, ...PNC.cursorFiles(game, nodes),
      ...nodes.flatMap((n) => n.zones.flatMap((z) => z.actions.map((a) => a.sound)))];
    return [...new Set(files.filter(Boolean))].sort();
  };

  // ----- HUD
  // urlOf gives the address to show for an image file, or nothing to leave it out
  PNC.fillHud = function (icons, values, game, state, urlOf) {
    const shown = (game.hud || []).filter((k) => k.image && PNC.holds(k.when, state)).map((k) => ({ name: k.name, url: urlOf(k.image) })).filter((k) => k.url);
    const listed = game.variables.filter((v) => v.hud).map((v) => [v.name, PNC.showValue(v, state[v.id])]);
    icons.style.setProperty("--size", (Number(game.hudSize) || PNC.HUD_SIZE) + "px");
    const old = [...icons.children];
    if (old.length !== shown.length || shown.some((k, i) => old[i].getAttribute("src") !== k.url || old[i].alt !== k.name)) // else they could flicker
      icons.replaceChildren(...shown.map((k) => Object.assign(document.createElement("img"), { src: k.url, alt: k.name, draggable: false })));
    values.replaceChildren(...listed.flat().map((text, i) => Object.assign(document.createElement(i % 2 ? "dd" : "dt"), { textContent: text })));
  };

  // ----- pictures
  // A picture as a canvas. Only the first frame, so animated files stand still.
  PNC.still = async function (blob) {
    const image = await createImageBitmap(blob), canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext("2d").drawImage(image, 0, 0);
    image.close();
    return canvas;
  };
  // Shrink by halves, which keeps much more detail than one big step
  PNC.resized = function (image, w, h) {
    let from = image;
    while (from.width !== w || from.height !== h) {
      const next = document.createElement("canvas");
      next.width = Math.max(w, Math.min(from.width, Math.ceil(from.width / 2)));
      next.height = Math.max(h, Math.min(from.height, Math.ceil(from.height / 2)));
      const ink = next.getContext("2d");
      ink.imageSmoothingQuality = "high";
      ink.drawImage(from, 0, 0, next.width, next.height);
      from = next;
    }
    return from;
  };

  // CSS cursor values for an image, plainest first, to assign in turn: a browser ignores any it can't use.
  PNC.cursorStyles = function (image, spot) {
    const scale = Math.min(1, CURSOR_SIZE / Math.max(image.width, image.height));
    const w = Math.max(1, Math.round(image.width * scale)), h = Math.max(1, Math.round(image.height * scale));
    const [fx, fy] = spot || [0.5, 0.5];
    const at = `${PNC.clamp(Math.floor(fx * w), 0, w - 1)} ${PNC.clamp(Math.floor(fy * h), 0, h - 1)}, pointer`;
    const small = `url("${PNC.resized(image, w, h).toDataURL()}")`, out = [`${small} ${at}`];
    if (image.width >= 2 * w && image.height >= 2 * h) { // sharper on high-density screens
      const set = `image-set(${small} 1x, url("${PNC.resized(image, 2 * w, 2 * h).toDataURL()}") 2x) ${at}`;
      out.push("-webkit-" + set, set);
    }
    return out;
  };
  PNC.setCursor = function (element, styles) {
    element.style.cursor = "";
    for (const s of styles || []) element.style.cursor = s;
  };

  // ----- sound
  // read(file) resolves to the file's ArrayBuffer. Nothing plays until wake() is called from a click.
  // Everything is decoded up front, since that is the only way MP3s loop without a gap.
  PNC.Sound = class {
    constructor(read) {
      this.read = read;
      this.ctx = this.master = null;
      this.muted = false;
      this.epoch = 0; // goes up at stop(), so that whatever was still loading never plays
      this.buffers = new Map(); // file -> Promise of its AudioBuffer, or null
      this.effects = new Set();
      this.wanted = "";
      this.track = null;
    }
    wake() {
      if (!this.ctx) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        this.ctx = new Context();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    }
    mute(on) {
      this.muted = on;
      if (this.master) this.master.gain.value = on ? 0 : 1;
    }
    load(file) {
      if (!this.buffers.has(file)) {
        this.buffers.set(file, Promise.resolve().then(() => this.read(file)).then((data) => this.ctx.decodeAudioData(data)).catch((e) => {
          console.warn(`Could not play ${file}:`, e);
          return null;
        }));
      }
      return this.buffers.get(file);
    }
    // Have these ready and let go of the rest. Decoded sound is big: about 20 MB for each stereo minute.
    keep(files) {
      if (!this.ctx) return;
      const keep = new Set([...files, this.wanted, this.track && this.track.file].filter(Boolean));
      for (const file of [...this.buffers.keys()]) if (!keep.has(file)) this.buffers.delete(file);
      for (const file of keep) this.load(file);
    }
    // Resolves once it has started: true, or false if it could not.
    async play(file, ended) {
      if (!this.ctx || !file) return false;
      const epoch = this.epoch, buffer = await this.load(file);
      if (!buffer || epoch !== this.epoch) return false;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.master);
      source.onended = () => {
        source.disconnect();
        if (this.effects.delete(source) && ended) ended();
      };
      this.effects.add(source);
      source.start();
      return true;
    }
    // Hard cut to a track. The same track plays on; the old one plays until the new one is ready.
    async setMusic(file) {
      if (!this.ctx || file === this.wanted) return;
      this.wanted = file;
      if (!file) return this.cut();
      const epoch = this.epoch, buffer = await this.load(file);
      if (epoch !== this.epoch || file !== this.wanted || (this.track && this.track.file === file)) return;
      this.cut();
      if (!buffer) return;
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain(), now = this.ctx.currentTime;
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(this.master);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + CUT);
      source.start(now);
      this.track = { file, source, gain };
    }
    cut() {
      if (!this.track) return;
      const { source, gain } = this.track, now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(1, now);
      gain.gain.linearRampToValueAtTime(0, now + CUT);
      source.onended = () => gain.disconnect();
      source.stop(now + CUT);
      this.track = null;
    }
    stop() {
      this.epoch++;
      this.wanted = "";
      this.cut();
      const effects = [...this.effects];
      this.effects.clear();
      for (const source of effects) source.stop();
      this.buffers.clear();
    }
  };
})();
