(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), canvas = $("view");
  const gl = canvas.getContext("webgl2", { antialias: false });
  const cam = { yaw: 0, pitch: 0, fov: 70 * PNC.DEG };
  let pano, pack, game, here = null, moving = false, queued = false;
  const images = new Map(); // render key -> Promise of its bitmap, for this node and its neighbours

  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const s = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * s), h = Math.round(canvas.clientHeight * s);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      if (pano.tex) pano.draw(cam, w / h);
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

  async function enter(id, yaw, pitch) {
    const node = game.nodes[id];
    moving = true;
    canvas.className = "busy";
    try {
      pano.show(await load(node.images));
      here = id;
      if (yaw !== undefined) { cam.yaw = yaw; cam.pitch = pitch; }
    } finally {
      moving = false;
      canvas.className = "";
    }
    draw();
    const keep = new Set([node.images, ...node.zones.map((z) => game.nodes[z.go].images)]);
    for (const [key, p] of images) if (!keep.has(key)) {
      images.delete(key);
      p.then((b) => b.close(), () => {});
    }
    keep.forEach((key) => load(key).catch(() => {}));
  }

  const zoneUnder = (x, y) =>
    PNC.zoneAt(PNC.screenToDir(cam, x, y, canvas.clientWidth, canvas.clientHeight), game.nodes[here].zones);

  function fail(e) {
    $("cover").hidden = false;
    $("title").textContent = "This game could not be opened";
    $("message").textContent = e.message;
    $("begin").hidden = true;
    $("open").hidden = false;
  }

  async function open(blob) {
    try {
      pack = await PNC.openPackage(blob);
      game = JSON.parse(await (await pack.blob("game.json")).text());
      if (game.format !== 2) throw new Error("This game needs a different version of the player.");
      images.clear();
      document.title = $("title").textContent = game.title;
      $("message").textContent = "Drag to look around. Click to move.";
      $("open").hidden = true;
      $("begin").hidden = false;
      $("begin").focus();
      cam.fov = 70 * PNC.DEG;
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
  PNC.lookControls(canvas, cam, {
    enabled: () => here !== null && $("cover").hidden,
    change: draw,
    hover: (x, y) => { if (!moving) canvas.className = zoneUnder(x, y) ? "zone" : ""; },
    click: (x, y) => {
      const zone = !moving && zoneUnder(x, y);
      if (!zone) return;
      const from = game.nodes[here].position, to = game.nodes[zone.go].position;
      enter(zone.go, PNC.arrivalYaw(from, to, cam.yaw), 0).catch(fail);
    },
  });
  window.addEventListener("resize", () => pano && draw());
  $("begin").addEventListener("click", () => { $("cover").hidden = true; });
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
