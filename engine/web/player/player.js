(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), canvas = $("view"), layer = $("zones"), ink = layer.getContext("2d");
  const gl = canvas.getContext("webgl2", { antialias: false });
  const cam = { yaw: 0, pitch: 0, fov: 70 * PNC.DEG };
  let pano, pack, game, here = null, moving = false, queued = false;
  let state = {}, started = 0, mouse = null, hovered = null, playing = false;
  const images = new Map(); // render key -> Promise of its bitmap, for this node and its neighbours
  // live: from Begin until another game is opened, so also on the score page. Music plays while it holds.
  // speech: the text on screen, as {ready, timers, after}.
  let live = false, speech = null, icons = new Map(), cursors = new Map(), cursorNow = "";
  // Not before 2026, whatever the player's clock says
  document.querySelector("#software .year").textContent = Math.max(2026, new Date().getFullYear());
  // Hero pictures for the start and end pages, as object URLs
  let heroes = {};
  async function loadHeroes() {
    for (const url of Object.values(heroes)) URL.revokeObjectURL(url);
    heroes = {};
    for (const key of ["startScreen", "endScreen"]) {
      const file = (game[key] || {}).image;
      if (!file) continue;
      const ext = file.split(".").pop().toLowerCase();
      try { heroes[key] = URL.createObjectURL(await pack.blob("assets/" + file, "image/" + (ext === "jpg" ? "jpeg" : ext))); }
      catch (e) { console.warn(`Could not show ${file}:`, e); }
    }
  }
  function showHero(key) {
    const s = (key && game[key]) || {}, img = $("hero"), line = $("tagline");
    if (key && heroes[key]) img.src = heroes[key]; else img.removeAttribute("src");
    img.hidden = !(key && heroes[key]);
    line.textContent = s.text || "";
    line.hidden = !s.text;
  }
  const sound = new PNC.Sound(async (file) => (await pack.blob("assets/" + file)).arrayBuffer());

  // ----- closeups. cu is the looking-about state of the closeup the player is in, or null.
  let cu = null, playerFov = null, held = 0, settling = 0, easing = 0;
  const zonesOf = (node) => (node.closeup ? [...node.zones, node.closeup.back] : node.zones);
  const backOutcome = () => (cu && here !== null ? PNC.outcome(game.nodes[here].closeup.back, state) : null);
  const shape = () => canvas.clientWidth / (canvas.clientHeight || 1) || 1.6;
  function syncCam() {
    cam.basis = cu.basis();
    cam.fov = cu.fov;
    Object.assign(cam, PNC.yawPitch(cam.basis.f)); // for saving
  }
  function stillView() {
    clearTimeout(settling);
    cancelAnimationFrame(easing);
    easing = 0;
  }
  function startCloseup(id, node) {
    if (!cu) playerFov = cam.fov; // the zoom they had outside, for when they come out
    stillView();
    cu = Object.assign(new PNC.Closeup(node.closeup), { id });
    cu.fit(shape());
    cu.rest();
    syncCam();
  }
  function endCloseup() {
    if (!cu) return;
    stillView();
    cu = null;
    delete cam.basis;
    cam.fov = playerFov;
  }
  // Looking about in a closeup. Returns true if it was dealt with.
  function lookCloseup(dLon, dLat, zoom) {
    if (!cu || moving) return !!cu;
    stillView();
    const reached = cu.move(dLon, dLat, zoom, !backOutcome());
    syncCam();
    hover();
    draw();
    if (!reached || !backOut()) settleSoon();
    return true;
  }
  // Let go in the margin: ease back to the nearest view outside it
  function settleSoon() {
    clearTimeout(settling);
    settling = setTimeout(() => {
      const to = cu && !held && cu.settleAt();
      if (!to) return;
      const from = { lon: cu.lon, lat: cu.lat, fov: cu.fov }, began = performance.now();
      const step = () => {
        if (!cu) return;
        // not the frame's own timestamp: that can be from before began, and then the view would first move the wrong way
        const t = PNC.clamp((performance.now() - began) / 320, 0, 1), k = 1 - Math.pow(1 - t, 3);
        cu.lon = from.lon + (to.lon - from.lon) * k;
        cu.lat = from.lat + (to.lat - from.lat) * k;
        cu.fov = Math.exp(Math.log(from.fov) + (Math.log(to.fov) - Math.log(from.fov)) * k);
        syncCam();
        hover();
        draw();
        easing = t < 1 ? requestAnimationFrame(step) : 0;
      };
      easing = requestAnimationFrame(step);
    }, 140);
  }
  // Back out of the closeup, the way the Back outcomes say. False if that is not possible now.
  function backOut() {
    if (!cu || moving) return false;
    if (speech) { if (speech.ready) hush(); return false; }
    const a = backOutcome();
    if (!a) return false;
    perform(a);
    return true;
  }
  function updateBack() {
    $("back").hidden = !(cu && $("cover").hidden && backOutcome());
  }

  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const s = Math.min(2, window.devicePixelRatio || 1), cw = canvas.clientWidth, ch = canvas.clientHeight;
      const w = Math.round(cw * s), h = Math.round(ch * s);
      for (const c of [canvas, layer]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      gl.viewport(0, 0, w, h);
      if (cu && Math.abs(cu.aspect - cw / ch) > 1e-3) { // the window changed shape
        const atRest = cu.lon === 0 && cu.lat === 0 && cu.fov === cu.restFov;
        cu.fit(cw / ch);
        if (atRest) cu.rest(); else cu.fov = PNC.clamp(cu.fov, cu.minFov, cu.maxFov);
        syncCam();
        settleSoon();
      }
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
      pano.show(await load(imageOf(node)), node.closeup ? PNC.cropOf(node.closeup) : null);
      here = id;
      PNC.fillHud($("icons"), $("values"), game, state, (file) => icons.get(file));
      $("hud").hidden = false;
      if (live) tune();
      if (node.closeup) { if (!cu || cu.id !== id) startCloseup(id, node); } // else the view stays as it is
      else {
        endCloseup();
        if (yaw !== undefined) { cam.yaw = yaw; cam.pitch = pitch; }
      }
    } finally {
      moving = false;
      canvas.className = "";
    }
    hover();
    draw();
    save();
    // Keep this node's renders, so things change at once, and the ones next door as they look now
    const next = zonesOf(node).flatMap((z) => z.actions.map((a) => a.go)).filter(Boolean);
    const keep = new Set([...Object.values(node.images), ...next.map((k) => imageOf(game.nodes[k]))]);
    for (const [key, p] of images) if (!keep.has(key)) {
      images.delete(key);
      p.then((b) => b.close(), () => {});
    }
    keep.forEach((key) => load(key).catch(() => {}));
  }

  // Music for where the player is now, and whatever the next click could need, ready to start at once
  function tune() {
    const node = game.nodes[here];
    sound.setMusic(PNC.musicFor(game, node, state));
    const effects = new Set(), tracks = new Set();
    for (const z of zonesOf(node)) {
      for (const a of z.actions) effects.add(PNC.clickSound(game, here, a));
      const a = PNC.outcome(z, state);
      if (!a) continue;
      const track = PNC.musicFor(game, game.nodes[a.go || here], PNC.apply(a.set, state, game.variables));
      if (track && track !== sound.wanted && tracks.size < 2) tracks.add(track); // two at most: they are big
    }
    sound.keep([...effects, ...tracks]);
  }

  // ----- speech box. While it shows it has the clicks; looking around still works.
  function say(text, after) {
    const { min, max } = PNC.textTimes(text), box = $("speech"), said = { ready: false, timers: [], after };
    speech = said;
    box.textContent = text.text;
    box.hidden = false;
    box.scrollTop = 0;
    fitSpeech();
    said.timers.push(setTimeout(() => { said.ready = true; hover(); }, min * 1000));
    if (max !== null) said.timers.push(setTimeout(hush, max * 1000));
    hover();
  }
  // Text too long for the box can be scrolled, so then the box takes the mouse
  function fitSpeech() {
    const box = $("speech");
    box.classList.toggle("long", box.scrollHeight > box.clientHeight + 1);
  }
  function clearSpeech() {
    if (!speech) return;
    speech.timers.forEach(clearTimeout);
    speech = null;
    $("speech").hidden = true;
  }
  function hush() {
    const after = speech && speech.after;
    clearSpeech();
    if (after) after();
    hover();
  }

  // The frontmost zone under a point that does something now
  const zoneUnder = (x, y) =>
    PNC.zoneAt(PNC.screenToDir(cam, x, y, canvas.clientWidth, canvas.clientHeight), game.nodes[here].zones.filter((z) => PNC.outcome(z, state)));
  function hover() {
    const z = mouse && here && !moving && !speech && $("cover").hidden ? zoneUnder(...mouse) : null;
    if (!moving) canvas.className = z ? "zone" : speech && speech.ready ? "ready" : "";
    const file = z ? PNC.cursorFor(game, PNC.outcome(z, state)) : "";
    if (file !== cursorNow) { cursorNow = file; PNC.setCursor(canvas, cursors.get(file)); }
    if (z !== hovered) { hovered = z; draw(); }
    updateBack();
  }

  // The yaw and pitch to start with in a node, arriving from another
  function arrive(from, to) {
    const out = game.nodes[from].closeup && game.nodes[from].closeup.parent === to ? game.nodes[from].closeup.view : null;
    const v = PNC.arrivalView(game.nodes[to].zones, from, game.nodes[from].position, game.nodes[to].position, cam.yaw, out);
    return [v.yaw, v.pitch];
  }

  function click(x, y) {
    if (speech) { if (speech.ready) hush(); return; }
    const zone = !moving && zoneUnder(x, y);
    if (zone) perform(PNC.outcome(zone, state));
  }
  // Do what a click on a zone, or on Back, does
  function perform(a) {
    const playedFor = Date.now() - started, inGame = game;
    sound.play(PNC.clickSound(game, here, a));
    state = PNC.apply(a.set, state, game.variables);
    if (a.win) {
      playing = false; // the clock stops at the winning click
      if (!a.text) return win(playedFor);
    } else save();
    const shown = a.go ? enter(a.go, ...arrive(here, a.go))
      : enter(here); // a variable may have changed what this node looks like
    shown.then(() => {
      if (a.text && game === inGame) say(a.text, a.win ? () => win(playedFor) : null);
    }).catch(fail);
  }

  // ----- saved progress, kept in this browser for each game title
  const saveKey = () => "pnc-progress:" + game.title;
  function save() {
    if (!playing || here === null) return;
    try {
      localStorage.setItem(saveKey(), JSON.stringify({ node: here, yaw: cam.yaw, pitch: cam.pitch, state, elapsed: Date.now() - started }));
    } catch (e) { /* storage may be switched off; the game still plays */ }
  }
  function forget() { try { localStorage.removeItem(saveKey()); } catch (e) { /* as above */ } }
  // The saved game, if there is one that still fits this version of the game
  function saved() {
    let p;
    try { p = JSON.parse(localStorage.getItem(saveKey())); } catch (e) { return null; }
    if (!p || !game.nodes[p.node] || !p.state || typeof p.elapsed !== "number") return null;
    if (!game.variables.every((v) => PNC.valid(v, p.state[v.id]))) return null;
    return p;
  }

  function clock(ms) {
    const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  }
  function win(time) {
    const score = $("score");
    playing = false;
    sound.setMusic(PNC.musicFor(game, game.nodes[here], state));
    forget();
    score.replaceChildren();
    const line = (name, value) => score.append(Object.assign(document.createElement("dt"), { textContent: name }), Object.assign(document.createElement("dd"), { textContent: value }));
    line("Time", clock(time));
    for (const v of game.variables) if (v.score) line(v.name, PNC.showValue(v, state[v.id]));
    $("title").textContent = game.ending || "The end";
    showHero("endScreen");
    $("message").textContent = "";
    $("begin").hidden = $("resume").hidden = true;
    score.hidden = false;
    $("again").hidden = false;
    $("cover").hidden = false;
    $("cover").scrollTop = 0;
    hover();
    $("again").focus({ preventScroll: true }); // focusing would scroll the button into view
    $("cover").scrollTop = 0;
  }
  // Start over, or carry on from saved progress
  async function begin(progress) {
    playing = false;
    live = true;
    clearSpeech();
    if (progress) {
      state = progress.state;
      await enter(progress.node, progress.yaw, progress.pitch);
    } else {
      forget();
      state = PNC.initialState(game.variables);
      await enter(game.start.node, game.start.yaw, game.start.pitch);
    }
    $("cover").hidden = true;
    $("score").hidden = $("again").hidden = $("resume").hidden = true;
    started = Date.now() - (progress ? progress.elapsed : 0);
    playing = true;
    save();
    hover();
  }

  // At the bottom of the start and score pages
  function showCredits() {
    const make = (tag, textContent, ...children) => {
      const e = Object.assign(document.createElement(tag), { textContent });
      e.append(...children);
      return e;
    };
    // A game file can come from anyone, so only web addresses become links
    const linked = (text, url) => (text && /^https?:\/\//i.test(url || "")
      ? Object.assign(make("a", text), { href: url, target: "_blank", rel: "noopener noreferrer" }) : text);
    const line = (k) => {
      const li = make("li", "", ...(k.author && k.title ? [k.author, " – ", linked(k.title, k.url)] : [linked(k.title || k.author, k.url)]));
      if (k.license) li.append(make("small", "", linked(k.license, k.licenseUrl), k.edited ? ", edited" : ""));
      return li;
    };
    const statement = game.creditsStatement || "", groups = (game.credits || []).filter((g) => g.items.length);
    $("statement").textContent = statement;
    $("statement").hidden = !statement;
    $("credit-groups").replaceChildren(...groups.map((g) => make("div", "", make("h3", g.heading), make("ul", "", ...g.items.map(line)))));
    $("credits").hidden = false; // the creator's own notice is always at the bottom
  }
  function quiet() {
    live = false;
    clearSpeech();
    sound.stop();
    $("hud").hidden = $("mute").hidden = $("credits").hidden = $("back").hidden = true;
    endCloseup();
  }
  function fail(e) {
    busy(false);
    quiet();
    $("cover").hidden = false;
    $("title").textContent = "This game could not be opened";
    showHero(null);
    $("message").textContent = e.message;
    $("begin").hidden = $("resume").hidden = $("again").hidden = $("score").hidden = true;
    playing = false;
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

  // The HUD and cursor images, made ready before the game shows
  async function loadPictures() {
    const decoded = new Map(), nextIcons = new Map(), nextCursors = new Map();
    const picture = (file) => {
      if (!decoded.has(file)) {
        const ext = file.split(".").pop().toLowerCase();
        decoded.set(file, pack.blob("assets/" + file, "image/" + (ext === "jpg" ? "jpeg" : ext)).then(PNC.still).catch((e) => {
          console.warn(`Could not show ${file}:`, e);
          return null;
        }));
      }
      return decoded.get(file);
    };
    for (const file of new Set((game.hud || []).map((k) => k.image).filter(Boolean))) {
      let image = await picture(file);
      if (!image) continue;
      if (image.height > 256) image = PNC.resized(image, Math.max(1, Math.round((image.width * 256) / image.height)), 256);
      nextIcons.set(file, image.toDataURL());
    }
    for (const file of PNC.cursorFiles(game, Object.values(game.nodes))) {
      const image = await picture(file);
      if (image) nextCursors.set(file, PNC.cursorStyles(image, (game.hotspots || {})[file]));
    }
    icons = nextIcons;
    cursors = nextCursors;
    cursorNow = "";
    PNC.setCursor(canvas, null);
  }

  // The loading indicator: a bar when the share done is known (0 to 1), else a spinner
  function busy(on, share) {
    const box = $("loading"), bar = $("loading-bar");
    box.hidden = !on;
    box.classList.toggle("known", on && share !== undefined);
    bar.style.width = share === undefined ? "" : Math.round(share * 100) + "%";
  }
  async function open(blob) {
    try {
      busy(true, undefined);
      pack = await PNC.openPackage(blob);
      game = upgrade(JSON.parse(await (await pack.blob("game.json")).text()));
      if (game.format !== 3) throw new Error("This game needs a different version of the player.");
      images.clear();
      here = null;
      playing = false;
      quiet();
      $("cover").hidden = false; // a game can be dropped onto one being played
      await loadPictures();
      await loadHeroes();
      $("mute").hidden = !(game.assets || []).some((file) => PNC.AUDIO_FILE.test(file));
      const progress = saved();
      document.title = $("title").textContent = game.title;
      showHero("startScreen");
      showCredits();
      $("cover").scrollTop = 0;
      $("message").textContent = progress ? `You have a game in progress (${clock(progress.elapsed)} so far).` : "Drag to look around. Click to move.";
      $("open").hidden = $("again").hidden = $("score").hidden = true;
      $("begin").hidden = false;
      $("begin").textContent = progress ? "Start over" : "Begin";
      $("resume").hidden = !progress;
      $("resume").onclick = () => { sound.wake(); begin(progress).catch(fail); };
      (progress ? $("resume") : $("begin")).focus({ preventScroll: true });
      cam.fov = 70 * PNC.DEG;
      state = progress ? progress.state : PNC.initialState(game.variables);
      if (progress) await enter(progress.node, progress.yaw, progress.pitch);
      else await enter(game.start.node, game.start.yaw, game.start.pitch);
    } catch (e) { fail(e); } finally { busy(false); }
  }

  function showMuted(on) {
    sound.mute(on);
    $("mute").textContent = on ? "Sound off" : "Sound on";
    $("mute").setAttribute("aria-label", on ? "Turn sound on" : "Turn sound off");
  }
  try { showMuted(localStorage.getItem("pnc-muted") === "1"); } catch (e) { showMuted(false); }
  $("mute").addEventListener("click", () => {
    showMuted(!sound.muted);
    try { localStorage.setItem("pnc-muted", sound.muted ? "1" : "0"); } catch (e) { /* as for saving */ }
  });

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
    move: lookCloseup,
    hover,
    click,
  });
  canvas.addEventListener("pointerdown", () => { held++; });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { held = Math.max(0, held - 1); if (cu) settleSoon(); });
  $("back").addEventListener("click", () => { sound.wake(); backOut(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && cu && $("cover").hidden) backOut(); });
  window.addEventListener("resize", () => {
    if (pano) draw();
    if (speech) fitSpeech();
  });
  $("speech").addEventListener("click", () => { if (speech && speech.ready) hush(); });
  // Browsers only allow sound from a click, and may suspend it again later
  window.addEventListener("pointerup", () => { if (live) sound.wake(); }, true);
  $("begin").addEventListener("click", () => {
    sound.wake(); // before confirm(), which can use up the click
    if ($("begin").textContent === "Start over" && !confirm("Start over? Your progress in this game will be lost.")) return;
    begin().catch(fail);
  });
  // remember which way the player was facing when they leave
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
  $("again").addEventListener("click", () => { sound.wake(); begin().catch(fail); });
  $("file").addEventListener("change", (e) => e.target.files[0] && open(e.target.files[0]));
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });

  // On a website the game loads straight away: the one the page was built with, or player.html?game=other.game.
  // A page opened from disk may not fetch files, so there the player chooses it.
  const builtWith = document.querySelector('meta[name="pnc-game"]').content, fromDisk = location.protocol === "file:";
  const url = new URLSearchParams(location.search).get("game") || (fromDisk ? "" : builtWith);
  if (!url && builtWith) $("message").textContent = `Choose ${builtWith}, or drop it here.`;
  if (url) {
    $("title").textContent = "Loading";
    $("message").textContent = "";
    $("open").hidden = true;
    busy(true, 0);
    fetch(url, { cache: "no-cache" }).then(async (r) => { // no-cache: check for a newer build
      if (!r.ok) throw new Error("The game file was not found.");
      // Read in pieces to show progress. Not r.blob(): Chrome can fail that above 10 MB when the disk is nearly full.
      // A compressing server hides the real size, so the bar is only trusted when the total is known and not exceeded.
      const total = Number(r.headers.get("Content-Length")) || 0, chunks = [];
      let got = 0;
      if (!r.body) return r.arrayBuffer();
      const reader = r.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        busy(true, total && got <= total ? got / total : undefined);
      }
      busy(true, undefined); // downloaded: now unpacking and preparing
      return new Blob(chunks).arrayBuffer();
    }).then((data) => open(new Blob([data])), () => fail(new Error("The game file could not be downloaded. You can choose a copy from your computer instead.")));
  }
})();
