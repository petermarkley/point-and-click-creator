(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), canvas = $("view"), layer = $("zones"), ink = layer.getContext("2d");
  const gl = canvas.getContext("webgl2", { antialias: false });
  const cam = { yaw: 0, pitch: 0, fov: 70 * PNC.DEG };
  let pano, pack, game, here = null, moving = false, queued = false;
  let state = {}, started = 0, mouse = null, hovered = null;
  const images = new Map(); // render key -> Promise of its bitmap, for this node and its neighbours

  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const s = Math.min(2, window.devicePixelRatio || 1), cw = canvas.clientWidth, ch = canvas.clientHeight;
      const w = Math.round(cw * s), h = Math.round(ch * s);
      for (const c of [canvas, layer]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      gl.viewport(0, 0, w, h);
      if (pano.tex) pano.draw(cam, w / h);
      // the zone under the mouse, faintly
      ink.setTransform(s, 0, 0, s, 0, 0);
      ink.clearRect(0, 0, cw, ch);
      const pts = hovered ? PNC.projectPolygon(cam, hovered.polygon, cw, ch) : [];
      if (pts.length > 2) {
        ink.beginPath();
        pts.forEach((p, i) => (i ? ink.lineTo(...p) : ink.moveTo(...p)));
        ink.fillStyle = "rgba(255,255,255,.1)";
        ink.fill();
      }
    });
  }

  function load(key) {
    if (!images.has(key)) {
      const p = pack.blob(`images/${key}.jpg`, "image/jpeg").then((b) => pano.decode(b));
      p.catch(() => images.delete(key));
      images.set(key, p);
    }
    return images.get(key);
  }

  // The render of a node that matches the game state: one bit per visibility rule it can see
  const imageOf = (node) => node.images[node.lit.map((id) => (PNC.holds(game.rules[id], state) ? "1" : "0")).join("")] || Object.values(node.images)[0];

  // Show a node in the current state. Without a yaw the view keeps facing where it was.
  async function enter(id, yaw, pitch) {
    const node = game.nodes[id];
    moving = true;
    hover();
    canvas.className = "busy";
    try {
      pano.show(await load(imageOf(node)));
      here = id;
      if (yaw !== undefined) { cam.yaw = yaw; cam.pitch = pitch; }
    } finally {
      moving = false;
      canvas.className = "";
    }
    hover();
    draw();
    // Keep this node's renders, so things change at once, and the ones next door as they look now
    const next = node.zones.flatMap((z) => z.actions.map((a) => a.go)).filter(Boolean);
    const keep = new Set([...Object.values(node.images), ...next.map((k) => imageOf(game.nodes[k]))]);
    for (const [key, p] of images) if (!keep.has(key)) {
      images.delete(key);
      p.then((b) => b.close(), () => {});
    }
    keep.forEach((key) => load(key).catch(() => {}));
  }

  // The frontmost zone under a point that does something now
  const zoneUnder = (x, y) =>
    PNC.zoneAt(PNC.screenToDir(cam, x, y, canvas.clientWidth, canvas.clientHeight), game.nodes[here].zones.filter((z) => PNC.outcome(z, state)));
  function hover() {
    const z = mouse && here && !moving && $("cover").hidden ? zoneUnder(...mouse) : null;
    if (!moving) canvas.className = z ? "zone" : "";
    if (z !== hovered) { hovered = z; draw(); }
  }

  function click(x, y) {
    const zone = !moving && zoneUnder(x, y);
    if (!zone) return;
    const a = PNC.outcome(zone, state);
    state = PNC.apply(a.set, state, game.variables);
    if (a.win) return win();
    if (a.go) enter(a.go, PNC.arrivalYaw(game.nodes[here].position, game.nodes[a.go].position, cam.yaw), 0).catch(fail);
    else enter(here).catch(fail); // a variable may have changed what this node looks like
  }

  function clock(ms) {
    const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  }
  function win() {
    const time = Date.now() - started, score = $("score");
    score.replaceChildren();
    const line = (name, value) => score.append(Object.assign(document.createElement("dt"), { textContent: name }), Object.assign(document.createElement("dd"), { textContent: value }));
    line("Time", clock(time));
    for (const v of game.variables) if (v.score) line(v.name, PNC.showValue(v, state[v.id]));
    $("title").textContent = game.ending || "The end";
    $("message").textContent = "";
    $("begin").hidden = true;
    score.hidden = false;
    $("again").hidden = false;
    $("cover").hidden = false;
    hover();
    $("again").focus();
  }
  async function begin() {
    state = PNC.initialState(game.variables);
    await enter(game.start.node, game.start.yaw, game.start.pitch);
    $("cover").hidden = true;
    $("score").hidden = $("again").hidden = true;
    started = Date.now();
    hover();
  }

  function fail(e) {
    $("cover").hidden = false;
    $("title").textContent = "This game could not be opened";
    $("message").textContent = e.message;
    $("begin").hidden = $("again").hidden = $("score").hidden = true;
    $("open").hidden = false;
  }

  // Games built before game logic existed
  function upgrade(g) {
    if (g.format !== 2) return g;
    for (const n of Object.values(g.nodes)) {
      n.images = { "": n.images };
      n.lit = [];
      n.zones = n.zones.map((z) => ({ polygon: z.polygon, actions: [{ when: [], set: [], go: z.go }] }));
    }
    return Object.assign(g, { format: 3, variables: [], rules: {}, ending: "The end" });
  }

  async function open(blob) {
    try {
      pack = await PNC.openPackage(blob);
      game = upgrade(JSON.parse(await (await pack.blob("game.json")).text()));
      if (game.format !== 3) throw new Error("This game needs a different version of the player.");
      images.clear();
      here = null;
      document.title = $("title").textContent = game.title;
      $("message").textContent = "Drag to look around. Click to move.";
      $("open").hidden = $("again").hidden = $("score").hidden = true;
      $("begin").hidden = false;
      $("begin").focus();
      cam.fov = 70 * PNC.DEG;
      state = PNC.initialState(game.variables);
      await enter(game.start.node, game.start.yaw, game.start.pitch);
    } catch (e) { fail(e); }
  }

  if (!gl) return fail(new Error(PNC.NO_WEBGL));
  pano = new PNC.Pano(gl);
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => {
    pano = new PNC.Pano(gl);
    if (here) enter(here).catch(fail);
  });
  // Where the mouse is, also while dragging, so the highlight follows what is under it
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const b = canvas.getBoundingClientRect();
    mouse = [e.clientX - b.left, e.clientY - b.top];
  });
  canvas.addEventListener("pointerleave", () => { mouse = null; hover(); });
  PNC.lookControls(canvas, cam, {
    enabled: () => here !== null && $("cover").hidden,
    change: () => { hover(); draw(); },
    hover,
    click,
  });
  window.addEventListener("resize", () => pano && draw());
  $("begin").addEventListener("click", () => begin().catch(fail));
  $("again").addEventListener("click", () => begin().catch(fail));
  $("file").addEventListener("change", (e) => e.target.files[0] && open(e.target.files[0]));
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });

  // player.html?game=my_game.game loads straight away when hosted on a website
  const url = new URLSearchParams(location.search).get("game");
  if (url) {
    $("title").textContent = "Loading";
    $("message").textContent = "";
    $("open").hidden = true;
    fetch(url).then((r) => {
      if (!r.ok) throw new Error("The game file was not found.");
      return r.blob();
    }).then(open, () => fail(new Error("The game file could not be downloaded. You can choose a copy from your computer instead.")));
  }
})();
