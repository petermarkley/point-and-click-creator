(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), DEG = PNC.DEG;
  const glCanvas = $("gl"), overlay = $("overlay"), ink = overlay.getContext("2d");
  const gl = glCanvas.getContext("webgl2", { antialias: true });

  let project = null, status = { renders: {}, blends: [] }, job = { state: "idle" };
  let scene = null, sceneName = null, pano = null;
  let view = "map", tool = "select", source = "preview", selected = null, selectedZone = null, connectFrom = null;
  // Editing zones in the node view. sketch: corners of a zone being drawn. tracing: {names, polygon} under the mouse.
  let zoneTool = "select", sketch = [], tracing = null, corner = null, nodeMouse = null;
  let cut = Infinity, pointer = null;
  const map = { x: 0, y: 0, scale: 1 };
  const cam = { yaw: 0, pitch: 0, fov: 70 * DEG };

  const nodeById = (id) => project.nodes.find((n) => n.id === id) || null;
  const current = () => nodeById(selected);
  const fmt = (v) => String(Math.round(v * 100) / 100);

  // ---------- talking to the helper ----------
  async function api(path, body) {
    let r;
    try {
      r = await fetch("/api/" + path, body === undefined ? {} : { method: "POST", headers: { "X-PNC": "1", "Content-Type": "application/json" }, body: JSON.stringify(body) });
    } catch (e) {
      throw new Error("The local helper is not responding. Is its Terminal window still open?");
    }
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }
  let toastTimer;
  function toast(text) {
    $("toast").textContent = text;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $("toast").hidden = true; }, 7000);
  }
  const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message); } };

  // ---------- saving and undo ----------
  const undoStack = [];
  let dirty = false, saveTimer = null, saving = Promise.resolve();

  function commit(fn) {
    const before = JSON.stringify(project);
    fn();
    if (JSON.stringify(project) !== before) { undoStack.push(before); changed(); }
  }
  function changed() {
    if (undoStack.length > 100) undoStack.shift();
    dirty = true;
    $("saved").textContent = "Saving";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(guard(flush), 400);
    refresh();
  }
  function flush() {
    clearTimeout(saveTimer);
    saving = saving.catch(() => {}).then(async () => {
      if (!dirty) return;
      dirty = false;
      try {
        project.rev = (await api("project", project)).rev;
      } catch (e) {
        dirty = true;
        $("saved").textContent = "Not saved";
        throw e;
      }
      if (!dirty) $("saved").textContent = "Saved";
      await loadStatus();
    });
    return saving;
  }
  function undo() {
    if (!undoStack.length || pointer) return;
    const rev = project.rev;
    project = JSON.parse(undoStack.pop());
    project.rev = rev;
    if (!current()) { selected = null; if (view === "node") setView("map"); }
    connectFrom = null;
    if (!zoneById(selectedZone)) selectedZone = null;
    corner = null;
    sketch = [];
    changed();
  }
  window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });

  async function loadStatus() {
    status = await api("status");
    watch(status.job);
    if (status.sceneReady && status.scene !== sceneName) await loadScene(status.scene);
    refresh(true);
    showPano();
  }

  async function loadScene(name) {
    const r = await fetch("/cache/" + name);
    if (!r.ok) throw new Error("The scene preview could not be loaded.");
    const first = !scene, next = new PNC.Scene(gl, await r.arrayBuffer());
    if (scene) scene.dispose();
    scene = next;
    sceneName = name;
    blocked.clear();
    if (first) fit(); else updateCut();
  }

  // ---------- Blender jobs ----------
  let polling = false, lastFinished = 0;
  function watch(j) {
    job = j;
    const running = j.state === "running";
    $("job").hidden = !running;
    const t = Math.max(0, Math.round(Date.now() / 1000 - j.started)), m = Math.floor(t / 60);
    $("job-text").textContent = running ? `${j.text}, ${m ? m + " min " : ""}${t % 60} s elapsed` : "";
    // Blender says little during an image, so until the first is done just show activity
    if (j.done) $("job-bar").value = j.done / j.total; else $("job-bar").removeAttribute("value");
    if (running && !polling) { polling = true; lastFinished = 0; setTimeout(poll, 700); }
  }
  async function poll() {
    try {
      const j = await api("job");
      watch(j);
      if (j.state === "running") {
        if (j.finished !== lastFinished) { lastFinished = j.finished; await loadStatus(); }
        return setTimeout(poll, 700);
      }
      polling = false;
      if (j.state === "failed") toast(j.text);
      await loadStatus();
    } catch (e) {
      polling = false;
      toast(e.message);
    }
  }
  const exportScene = guard(async () => { await flush(); watch(await api("export", {})); refresh(); });
  const render = guard(async (quality, nodes) => {
    await flush();
    watch(await api("render", { quality, nodes }));
    refresh();
  });

  // ---------- graph edits ----------
  const newId = (prefix) => prefix + Math.random().toString(36).slice(2, 9);

  // Height of the first surface below the cutaway at x, y
  function floorAt(x, y) {
    const top = Math.min(cut, scene.max[2] + 1), hit = scene.raycast([x, y, top], [0, 0, -1]);
    return hit ? top - hit.t : null;
  }
  function addNode(x, y) {
    const floor = floorAt(x, y);
    if (floor === null) return toast("There is no surface there to stand on.");
    let n = project.nodes.length + 1;
    while (project.nodes.some((k) => k.name === "Node " + n)) n++;
    commit(() => {
      const node = { id: newId("n"), name: "Node " + n, x, y, floor, eye: project.defaultEye, zones: [] };
      project.nodes.push(node);
      if (!project.start) project.start = { node: node.id, yaw: 0, pitch: 0 };
      selected = node.id;
    });
  }
  const leads = (a, b) => a.zones.find((z) => z.action.go === b.id);
  function connect(a, b) {
    if (a === b) return;
    if (leads(a, b) && leads(b, a)) return toast(`${a.name} and ${b.name} are already connected.`);
    commit(() => {
      for (const [p, q] of [[a, b], [b, a]])
        if (!leads(p, q)) p.zones.push({ id: newId("z"), shape: { toward: q.id }, action: { go: q.id } });
    });
  }
  function disconnect(a, b) {
    commit(() => {
      a.zones = a.zones.filter((z) => z.action.go !== b.id);
      b.zones = b.zones.filter((z) => z.action.go !== a.id);
    });
    selectedZone = null;
  }
  function removeNode(node) {
    commit(() => {
      project.nodes = project.nodes.filter((n) => n !== node);
      for (const n of project.nodes) {
        n.zones = n.zones.filter((z) => z.shape.toward !== node.id);
        for (const z of n.zones) if (z.action.go === node.id) z.action.go = null; // keep hand-drawn outlines
      }
      if (project.start && project.start.node === node.id)
        project.start = project.nodes.length ? { node: project.nodes[0].id, yaw: 0, pitch: 0 } : null;
    });
    selected = selectedZone = connectFrom = null;
    if (view === "node") setView("map");
    refresh();
  }

  // A zone is {id, name?, shape, action: {go: node id or null}}. shape is one of
  //   {toward: node id}                      outline worked out from the two nodes, so it follows them
  //   {polygon: [directions], eye, traced?}  drawn or traced; eye is where the node stood at the time
  // An automatic zone always leads to the node it points toward.
  const zoneById = (id) => (current() && current().zones.find((z) => z.id === id)) || null;

  // Zones with their outlines worked out, front to back. Drawn ones are in front, latest first.
  // Among automatic ones the nearest destination wins.
  function zonesOf(node) {
    const here = PNC.position(node);
    const list = node.zones.map((z) => {
      const to = z.action.go ? nodeById(z.action.go) : null;
      return { zone: z, id: z.id, go: z.action.go, to, name: z.name || (to ? "To " + to.name : "New zone"),
        auto: !!z.shape.toward, polygon: z.shape.toward ? PNC.towardPolygon(node, to) : z.shape.polygon,
        far: to ? Math.hypot(...PNC.sub(PNC.position(to), here)) : 0 };
    });
    return [...list.filter((z) => !z.auto).reverse(), ...list.filter((z) => z.auto).sort((a, b) => a.far - b.far)];
  }
  // Was the node moved after this outline was drawn, so it may no longer line up?
  const outdated = (node, zone) => !!zone.shape.polygon && Math.hypot(...PNC.sub(zone.shape.eye, PNC.position(node))) > 0.001;

  function setShape(zone, polygon, traced) {
    zone.shape = { polygon: polygon.map((p) => p.map((v) => Math.round(v * 1e7) / 1e7)), eye: PNC.position(current()) };
    if (traced) zone.shape.traced = traced;
  }
  function addZone(polygon, traced) {
    const zone = { id: newId("z"), action: { go: null } };
    commit(() => { setShape(zone, polygon, traced); current().zones.push(zone); selectedZone = zone.id; });
    if (!traced) zoneTool = "select"; // after tracing, more pieces can be added with Shift-click
    sketch = [];
    tracing = corner = null;
    refresh();
  }
  function setDestination(zone, go) {
    commit(() => {
      if (zone.shape.toward) {
        if (go) zone.shape.toward = go;
        else setShape(zone, zonesOf(current()).find((z) => z.id === zone.id).polygon);
      }
      zone.action.go = go;
    });
  }
  function removeZone(zone) {
    const node = current();
    commit(() => { node.zones = node.zones.filter((z) => z !== zone); });
    selectedZone = corner = null;
    refresh();
  }
  function removeCorner(zone) {
    const left = zone.shape.polygon.filter((_, i) => i !== corner);
    if (left.length < 3) return toast("A zone needs at least three corners.");
    if (!PNC.validPolygon(left)) return toast("Removing that corner would make the outline cross itself.");
    corner = null;
    commit(() => setShape(zone, left));
  }

  // Is something standing between two connected nodes?
  const blocked = new Map();
  function isBlocked(a, b) {
    if (!scene) return false;
    const p = PNC.position(a), q = PNC.position(b), key = [...p, ...q].join();
    if (!blocked.has(key)) {
      if (blocked.size > 5000) blocked.clear();
      const d = PNC.sub(q, p), l = Math.hypot(...d);
      blocked.set(key, l > 1e-6 && !!scene.raycast(p, PNC.norm(d), l));
    }
    return blocked.get(key);
  }

  // ---------- packaging ----------
  const build = guard(async () => {
    const tab = window.open("", "pnc-player"); // must open during the click or it counts as a pop-up
    try {
      await flush();
      if (!project.nodes.length) throw new Error("Add at least one node first.");
      const nodes = {}, missing = [];
      let drafts = 0;
      for (const n of project.nodes) {
        const r = status.renders[n.id] || {}, best = r.final || r.draft;
        if (!best) { missing.push(n.name); continue; }
        if (!r.final) drafts++;
        nodes[n.id] = { position: PNC.position(n), images: best.key, zones: zonesOf(n).filter((z) => z.go).map((z) => ({ polygon: z.polygon, go: z.go })) };
      }
      if (missing.length) throw new Error(`Render these nodes first: ${missing.join(", ")}.`);
      const out = await api("build", { format: 2, title: project.title, start: project.start, nodes });
      toast(`Built ${out.game} (${(out.bytes / 1e6).toFixed(1)} MB)` + (drafts ? `, using draft images for ${drafts} of ${project.nodes.length} nodes.` : "."));
      if (tab) tab.location.href = "/dist/player.html?game=" + encodeURIComponent(out.game);
    } catch (e) {
      if (tab) tab.close();
      throw e;
    }
  });

  // ---------- drawing ----------
  let queued = false;
  function redraw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }
  function draw() {
    if (!project) return;
    const w = overlay.clientWidth, h = overlay.clientHeight, s = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    for (const c of [glCanvas, overlay]) {
      const cw = Math.round(w * s), ch = Math.round(h * s);
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    }
    ink.setTransform(s, 0, 0, s, 0, 0);
    ink.clearRect(0, 0, w, h);
    ink.font = '600 12px "Helvetica Neue", "Segoe UI", sans-serif';
    ink.lineJoin = "round";
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    const bg = view === "node" && scene ? scene.background : [0.094, 0.102, 0.114];
    gl.clearColor(...bg, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (view === "map") {
      if (scene) scene.drawMap(map, w, h, cut);
      drawGraph(w, h);
    } else if (current()) {
      if (source !== "preview" && pano.tex) pano.draw(cam, w / h);
      else if (scene) scene.drawFrom(PNC.position(current()), cam, w / h);
      drawZones(w, h);
    }
  }
  function label(text, x, y, color = "#fff") {
    ink.lineWidth = 3.5;
    ink.strokeStyle = "rgba(0,0,0,.8)";
    ink.strokeText(text, x, y);
    ink.fillStyle = color;
    ink.fillText(text, x, y);
  }
  const toScreen = (n) => [overlay.clientWidth / 2 + (n.x - map.x) * map.scale, overlay.clientHeight / 2 - (n.y - map.y) * map.scale];
  const toWorld = (x, y) => [map.x + (x - overlay.clientWidth / 2) / map.scale, map.y - (y - overlay.clientHeight / 2) / map.scale];

  function drawGraph() {
    const line = (p, q, color, dash) => {
      ink.beginPath(); ink.moveTo(...p); ink.lineTo(...q);
      ink.setLineDash([]); ink.lineWidth = 5; ink.strokeStyle = "rgba(0,0,0,.6)"; ink.stroke();
      ink.setLineDash(dash); ink.lineWidth = 2.5; ink.strokeStyle = color; ink.stroke();
      ink.setLineDash([]);
    };
    const done = new Set();
    for (const a of project.nodes) for (const z of a.zones) {
      if (!z.action.go) continue;
      const b = nodeById(z.action.go), key = [a.id, b.id].sort().join();
      if (done.has(key)) continue;
      done.add(key);
      const bad = isBlocked(a, b), p = toScreen(a), q = toScreen(b), color = bad ? "#ff8a75" : "#fff";
      line(p, q, color, bad ? [7, 5] : []);
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (leads(b, a) || l < 30) continue;
      // one way: arrowhead halfway along
      const x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      ink.beginPath();
      ink.moveTo(mx + 9 * x, my + 9 * y);
      ink.lineTo(mx - 6 * x - 7 * y, my - 6 * y + 7 * x);
      ink.lineTo(mx - 6 * x + 7 * y, my - 6 * y - 7 * x);
      ink.closePath();
      ink.lineWidth = 3; ink.strokeStyle = "#16181b"; ink.stroke();
      ink.fillStyle = color; ink.fill();
    }
    if (tool === "connect" && connectFrom && mouse) line(toScreen(nodeById(connectFrom)), mouse, "#f2b632", [4, 4]);
    for (const n of project.nodes) {
      const [x, y] = toScreen(n), on = n.id === selected || n.id === connectFrom, above = n.floor > cut;
      ink.globalAlpha = above ? 0.45 : 1;
      ink.beginPath();
      ink.arc(x, y, 8, 0, 7);
      ink.fillStyle = on ? "#f2b632" : "#fff";
      ink.fill();
      ink.lineWidth = 2.5;
      ink.strokeStyle = "#16181b";
      ink.stroke();
      if (project.start && project.start.node === n.id) {
        ink.beginPath(); ink.arc(x, y, 3, 0, 7); ink.fillStyle = "#16181b"; ink.fill();
      }
      label(n.name + (project.start && project.start.node === n.id ? " (start)" : ""), x + 13, y + 4, on ? "#f2b632" : "#fff");
      ink.globalAlpha = 1;
    }
  }
  function trail(pts, close, fill, color, dash) {
    ink.beginPath();
    pts.forEach((p, i) => (i ? ink.lineTo(...p) : ink.moveTo(...p)));
    if (close) ink.closePath();
    if (fill) { ink.fillStyle = fill; ink.fill(); }
    ink.lineWidth = 4; ink.strokeStyle = "rgba(0,0,0,.55)"; ink.stroke();
    ink.setLineDash(dash || []);
    ink.lineWidth = 2; ink.strokeStyle = color; ink.stroke();
    ink.setLineDash([]);
  }
  function dot(p, radius, fill) {
    ink.beginPath();
    ink.arc(...p, radius, 0, 7);
    ink.fillStyle = fill; ink.fill();
    ink.lineWidth = 2; ink.strokeStyle = "#16181b"; ink.stroke();
  }
  function drawZones(w, h) {
    const list = zonesOf(current()), chosen = list.find((z) => z.id === selectedZone);
    for (const z of [...list].reverse()) {
      const pts = PNC.projectPolygon(cam, z.polygon, w, h), on = z === chosen;
      if (pts.length < 3) continue;
      trail(pts, true, on ? "rgba(242,182,50,.3)" : "rgba(255,255,255,.14)", on ? "#f2b632" : "#fff", z.go ? null : [6, 4]);
      const cx = pts.reduce((v, p) => v + p[0], 0) / pts.length, top = Math.max(38, Math.min(...pts.map((p) => p[1])) - 10);
      label(z.name, cx - ink.measureText(z.name).width / 2, top, on ? "#f2b632" : "#fff");
    }
    if (chosen && zoneTool === "select") {
      for (const k of handles(chosen.polygon)) dot(k.at, k.corner ? 6 : 4, k.corner ? (k.i === corner ? "#f2b632" : "#fff") : "#c9ced3");
    }
    if (tracing) trail(PNC.projectPolygon(cam, tracing.polygon, w, h), true, "rgba(242,182,50,.2)", "#f2b632", [6, 4]);
    if (zoneTool === "draw" && sketch.length) {
      // each edge on its own, since some may be behind the camera
      const ends = nodeMouse ? [...sketch, PNC.screenToDir(cam, ...nodeMouse, w, h)] : sketch;
      for (let i = 0; i + 1 < ends.length; i++) {
        const p = PNC.projectPolygon(cam, [ends[i], ends[i + 1]], w, h);
        if (p.length > 1) trail(p, false, null, "#f2b632", i === sketch.length - 1 ? [6, 4] : null);
      }
      sketch.forEach((d, i) => { const p = PNC.dirToScreen(cam, d, w, h); if (p) dot(p, i ? 5 : 7, i ? "#fff" : "#f2b632"); });
    }
  }

  // ---------- rendered panorama in the node view ----------
  let shownKey = null, wantedKey = null;
  async function showPano() {
    const n = current(), r = n && view === "node" && source !== "preview" && status.renders[n.id] && status.renders[n.id][source];
    wantedKey = r ? r.key : null;
    if (wantedKey === shownKey) return redraw();
    pano.show(null);
    shownKey = null;
    redraw();
    if (!wantedKey) return;
    const key = wantedKey;
    try {
      const res = await fetch(`/renders/${key}/pano.jpg`);
      if (!res.ok) throw new Error("A rendered image is missing.");
      const image = await pano.decode(await res.blob());
      if (key === wantedKey && key !== shownKey) { pano.show(image); shownKey = key; redraw(); }
      image.close();
    } catch (e) { toast(e.message); }
  }

  // ---------- views ----------
  function setView(v) {
    if (v === "node" && !current()) {
      if (!project.start) return toast("Add a node first.");
      selected = project.start.node;
    }
    if (v === "node" && view !== "node" && project.start && project.start.node === selected) {
      cam.yaw = project.start.yaw;
      cam.pitch = project.start.pitch;
    }
    view = v;
    resetZoneTools();
    selectedZone = connectFrom = null;
    refresh();
    showPano();
  }
  function goTo(id) {
    const from = current(), to = nodeById(id);
    cam.yaw = PNC.arrivalYaw(PNC.position(from), PNC.position(to), cam.yaw);
    cam.pitch = 0;
    selected = id;
    resetZoneTools();
    selectedZone = null;
    refresh();
    showPano();
  }
  function resetZoneTools() { zoneTool = "select"; sketch = []; tracing = corner = null; }
  function setZoneTool(t) {
    resetZoneTools();
    zoneTool = t;
    refresh();
  }
  function selectZone(id, look) {
    selectedZone = id;
    corner = null;
    const z = look && zonesOf(current()).find((k) => k.id === id);
    if (z) {
      const sum = PNC.norm(z.polygon.reduce((v, p) => v.map((x, k) => x + p[k]), [0, 0, 0]));
      Object.assign(cam, PNC.yawPitch(sum));
      cam.pitch = PNC.clamp(cam.pitch, -89 * DEG, 89 * DEG);
    }
    refresh();
  }
  function setTool(t) { tool = t; connectFrom = null; refresh(); }
  function fit() {
    if (!scene) return;
    const { min, max } = scene.focus;
    map.x = (min[0] + max[0]) / 2;
    map.y = (min[1] + max[1]) / 2;
    map.scale = 0.92 * Math.min(overlay.clientWidth / Math.max(1e-3, max[0] - min[0]), overlay.clientHeight / Math.max(1e-3, max[1] - min[1]));
    updateCut();
  }
  function updateCut() {
    const t = $("cut").value / 1000, lo = scene.min[2], hi = scene.max[2];
    cut = t >= 1 ? Infinity : lo + (hi - lo) * t;
    $("cut-value").textContent = t >= 1 ? "off" : fmt(cut);
    redraw();
  }

  // ---------- side panel ----------
  function el(tag, props, ...children) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
    return e;
  }
  const button = (text, onclick, props) => el("button", { textContent: text, onclick, ...props });
  let fieldCount = 0;
  function field(text, input) {
    input.id = "field-" + fieldCount++;
    return el("div", { className: "field" }, el("label", { textContent: text, htmlFor: input.id }), input);
  }
  function textField(text, value, set) {
    return field(text, el("input", { value, onchange: (e) => { const v = e.target.value.trim(); if (v) commit(() => set(v)); else e.target.value = value; } }));
  }
  function numberField(text, value, set, { min = -Infinity, max = Infinity, whole = false, scrub = 0 } = {}) {
    const input = el("input", { type: "number", step: "any", value: fmt(value) });
    input.onchange = () => {
      const v = whole ? Math.round(input.valueAsNumber) : input.valueAsNumber;
      if (!Number.isFinite(v)) { input.value = fmt(value); return; }
      commit(() => set(PNC.clamp(v, min, max)));
      refresh();
    };
    const row = field(text, input);
    if (scrub) {
      // drag the label sideways to change the value
      const tag = row.firstChild;
      tag.className = "scrub";
      tag.title = "Drag sideways to adjust";
      tag.onpointerdown = (e) => {
        e.preventDefault();
        const before = JSON.stringify(project), x = e.clientX;
        pointer = { kind: "scrub" };
        tag.setPointerCapture(e.pointerId);
        tag.onpointermove = (m) => {
          const v = PNC.clamp(value + (m.clientX - x) * scrub, min, max);
          set(v);
          input.value = fmt(v);
          redraw();
        };
        tag.onpointerup = tag.onpointercancel = () => {
          tag.onpointermove = tag.onpointerup = tag.onpointercancel = null;
          pointer = null;
          if (JSON.stringify(project) !== before) { undoStack.push(before); changed(); }
        };
      };
    }
    return row;
  }
  function renderTag(node) {
    const r = status.renders[node.id] || {};
    return el("span", { className: "tag" + (r.final ? " final" : ""), textContent: r.final ? "final" : r.draft ? "draft" : "not rendered" });
  }

  function zoneTags(node, z) {
    return [
      !z.go && el("span", { className: "tag bad", textContent: "does nothing" }),
      outdated(node, z.zone) && el("span", { className: "tag bad", textContent: "node moved", title: "The node has moved since this outline was drawn" }),
      z.auto && isBlocked(node, z.to) && el("span", { className: "tag bad", textContent: "blocked", title: "Something solid is between these nodes" }),
    ].filter(Boolean);
  }
  function zonePanel(n, zone) {
    const z = zonesOf(n).find((k) => k.id === zone.id), shape = zone.shape, drawn = n.zones.filter((k) => k.shape.polygon), place = drawn.indexOf(zone);
    const go = el("select", { onchange: () => setDestination(zone, go.value || null) }, el("option", { value: "", textContent: "Do nothing yet" }));
    for (const k of project.nodes) if (k !== n) go.append(el("option", { value: k.id, textContent: "Go to " + k.name }));
    go.value = zone.action.go || "";
    const restack = (to) => commit(() => { n.zones = n.zones.filter((k) => k !== zone); if (to) n.zones.push(zone); else n.zones.unshift(zone); });
    const retrace = () => {
      const p = scene && scene.outline(shape.traced, PNC.position(n));
      if (!p) return toast("That object can no longer be traced from here.");
      corner = null;
      commit(() => setShape(zone, p, shape.traced));
    };
    return [
      button("Back to " + n.name, () => selectZone(null)),
      el("h2", { textContent: z.name, style: "margin-top: 14px" }),
      field("Name", el("input", { value: zone.name || "", placeholder: z.name, onchange: (e) => {
        const v = e.target.value.trim();
        commit(() => { if (v) zone.name = v; else delete zone.name; });
      } })),
      field("When clicked", go),
      z.go && el("div", { className: "buttons" }, button("Go there", () => goTo(z.go))),
      el("h3", { textContent: "Outline" }),
      el("p", { textContent: z.auto ? "Automatic: it follows both nodes when they move. Changing it by hand stops that."
        : shape.traced ? "Traced around " + shape.traced.join(", ") + "." : "Drawn by hand." }),
      outdated(n, zone) && el("p", { className: "bad", textContent: "The node has moved since this was drawn. Check that it still lines up." }),
      el("div", { className: "buttons" },
        shape.traced && button("Trace again", retrace),
        outdated(n, zone) && button("It lines up", () => commit(() => { shape.eye = PNC.position(n); })),
        !z.auto && z.go && button("Make automatic", () => { corner = null; commit(() => { zone.shape = { toward: z.go }; }); })),
      el("p", { textContent: "Drag corners to move them, small dots to add corners, or the inside to move it all. Click a corner and press Delete to remove it." }),
      !z.auto && drawn.length > 1 && el("div", { className: "buttons" },
        button("Bring to front", () => restack(true), { disabled: place === drawn.length - 1 }),
        button("Send to back", () => restack(false), { disabled: place === 0 })),
      el("h3", {}), button("Delete zone", () => removeZone(zone), { className: "danger" }),
    ];
  }

  function nodePanel(n) {
    const isStart = project.start && project.start.node === n.id, busy = job.state === "running", r = status.renders[n.id] || {};
    const out = [
      el("h2", { textContent: n.name }),
      textField("Name", n.name, (v) => { n.name = v; }),
      numberField("X", n.x, (v) => { n.x = v; }, { scrub: 0.02 }),
      numberField("Y", n.y, (v) => { n.y = v; }, { scrub: 0.02 }),
      numberField("Floor height", n.floor, (v) => { n.floor = v; }, { scrub: 0.02 }),
      numberField("Eye height", n.eye, (v) => { n.eye = v; }, { min: 0.01, scrub: 0.01 }),
      el("div", { className: "buttons" },
        view === "map" && button("Look from here", () => setView("node")),
        !isStart && button("Start the game here", () => commit(() => { project.start = { node: n.id, yaw: view === "node" ? cam.yaw : 0, pitch: view === "node" ? cam.pitch : 0 }; })),
        isStart && view === "node" && button("Start facing this way", () => { commit(() => { project.start = { node: n.id, yaw: cam.yaw, pitch: cam.pitch }; }); toast("The game will start facing this way."); })),
      isStart && el("p", { textContent: "The game starts here." }),
    ];
    if (view === "node") {
      out.push(el("h3", { textContent: "Click zones" }));
      for (const z of zonesOf(n)) out.push(el("div", { className: "row" },
        button(z.name, () => selectZone(z.id, true), { className: "name", title: "Show and edit this zone" }), ...zoneTags(n, z)));
      if (!n.zones.length) out.push(el("p", { textContent: "None yet. Choose Draw zone or Trace object above." }));
    } else {
      out.push(el("h3", { textContent: "Connections" }));
      const to = [...new Set(zonesOf(n).map((z) => z.to).filter(Boolean))];
      for (const b of to) out.push(el("div", { className: "row" },
        button(b.name, () => { selected = b.id; refresh(); }, { className: "name", title: "Select " + b.name }),
        !leads(b, n) && el("span", { className: "tag", textContent: "one way" }),
        isBlocked(n, b) && el("span", { className: "tag bad", textContent: "blocked", title: "Something solid is between these nodes" }),
        button("Remove", () => disconnect(n, b), { title: "Remove every zone leading between these two nodes" })));
      if (!to.length) out.push(el("p", { textContent: "None yet. Choose Connect and click two nodes." }));
    }
    out.push(el("h3", { textContent: "Render" }));
    for (const q of ["draft", "final"]) out.push(el("div", { className: "row" },
      el("span", { className: "name", textContent: q === "draft" ? "Draft" : "Final" }),
      r[q] ? el("span", { className: "tag final", textContent: "up to date" }) : button("Render", () => render(q, [n.id]), { disabled: busy })));
    out.push(el("h3", {}), button("Delete node", () => removeNode(n), { className: "danger" }));
    return out;
  }

  function projectPanel() {
    const busy = job.state === "running";
    const out = [
      el("h2", { textContent: "Project" }),
      textField("Title", project.title, (v) => { project.title = v; }),
      field("Scene file", (() => {
        const s = el("select", { onchange: () => commit(() => { project.blend = s.value; }) });
        if (!status.blends.includes(project.blend)) s.append(el("option", { value: project.blend, textContent: project.blend || "None" }));
        for (const b of status.blends) s.append(el("option", { value: b, textContent: b }));
        s.value = project.blend;
        return s;
      })()),
      numberField("Eye height", project.defaultEye, (v) => { project.defaultEye = v; }, { min: 0.01 }),
      status.problem && el("p", { className: "bad", textContent: status.problem }),
    ];
    if (scene && !status.sceneReady && !status.problem) out.push(
      el("p", { className: "bad", textContent: "The Blender scene has changed since this preview was made." }),
      button("Update preview", exportScene, { disabled: busy }));
    out.push(el("h3", { textContent: "Nodes" }));
    for (const n of project.nodes) out.push(el("div", { className: "row" },
      button(n.name, () => { selected = n.id; refresh(); }, { className: "name" }), renderTag(n)));
    if (!project.nodes.length) out.push(el("p", { textContent: "Choose Add node, then click the map." }));
    out.push(el("h3", { textContent: "Rendering" }));
    for (const q of ["draft", "final"]) {
      const s = project.quality[q], todo = project.nodes.filter((n) => !(status.renders[n.id] || {})[q]);
      const times = project.nodes.map((n) => (status.renders[n.id] || {})[q]).filter(Boolean).map((r) => r.seconds);
      const each = times.length ? times.reduce((a, b) => a + b) / times.length / 60 : 0;
      const name = q === "draft" ? "Draft" : "Final";
      out.push(
        numberField(name + " width", s.width, (v) => { s.width = 2 * Math.round(v / 2); }, { min: 256, max: 16384, whole: true }),
        numberField(name + " samples", s.samples, (v) => { s.samples = v; }, { min: 1, max: 4096, whole: true }),
        todo.length && each ? el("p", { textContent: `${todo.length} to render: about ${Math.max(1, Math.round(todo.length * each))} min, going by earlier renders.` }) : null);
    }
    out.push(el("p", { textContent: "Width is in pixels for the full 360 degrees. Height is half of that." }));
    return out;
  }

  // Background refreshes must not wipe a field someone is typing in, or swap out a button
  // between mouse down and mouse up, which would lose the click.
  let pressing = false, refreshLater = false;
  $("panel").addEventListener("pointerdown", () => { pressing = true; });
  for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => setTimeout(() => {
    pressing = false;
    if (refreshLater) refresh(true);
  }));
  function refresh(background) {
    if (!project) return;
    $("view-map").setAttribute("aria-pressed", view === "map");
    $("view-node").setAttribute("aria-pressed", view === "node");
    $("tools").hidden = $("fit").hidden = $("cutter").hidden = view !== "map";
    $("source").hidden = $("zone-tools").hidden = view !== "node";
    document.querySelectorAll("[data-zone-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.zoneTool === zoneTool));
    document.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === tool));
    const r = (current() && status.renders[selected]) || {};
    document.querySelectorAll("[data-source]").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.source === source);
      b.disabled = b.dataset.source !== "preview" && !r[b.dataset.source] && b.dataset.source !== source;
    });
    $("undo").disabled = !undoStack.length;
    for (const q of ["draft", "final"]) {
      const b = $("render-" + q), n = project.nodes.filter((k) => !(status.renders[k.id] || {})[q]).length;
      b.textContent = n ? `Render all ${q}s (${n})` : `All ${q}s done`;
      b.hidden = !project.nodes.length;
      b.disabled = !n || job.state === "running";
    }
    $("hint").textContent = view === "node"
      ? (source !== "preview" && !r[source] ? "This render does not exist yet, so the preview is shown. " : "") + (
        zoneTool === "draw" ? (sketch.length > 2 ? "Click the first corner or press Return to finish. Backspace removes the last corner." : "Click to place corners. Drag to look around.")
        : zoneTool === "trace" ? (tracing ? tracing.names[tracing.names.length - 1] + ". Click to trace it" + (canExtend() ? ", or Shift-click to add it to the selected zone." : ".") : "Point at an object. Drag to look around.")
        : "Drag to look. Click a zone to edit it, double-click to go there.")
      : tool === "add" ? "Click to drop a node on the surface you see."
      : tool === "connect" ? (connectFrom ? "Click the node to connect to." : "Click the first node.")
      : "Drag a node to move it. Drag the map to scroll, use the wheel to zoom.";
    $("empty").hidden = !!scene;
    $("empty").textContent = status.problem || (job.state === "running" ? "Reading the scene with Blender" : "No scene preview yet");
    overlay.style.cursor = view === "node" ? (zoneTool === "select" ? "grab" : "crosshair") : tool === "select" ? "default" : "crosshair";
    redraw();
    const active = document.activeElement;
    refreshLater = !!background && pressing;
    if (refreshLater) return;
    if ((background || pointer) && (pointer || ($("panel").contains(active) && /^(INPUT|SELECT)$/.test(active.tagName)))) return;
    const top = $("panel").scrollTop;
    fieldCount = 0;
    $("panel").replaceChildren(...(view === "node" && zoneById(selectedZone) ? zonePanel(current(), zoneById(selectedZone)) : current() ? nodePanel(current()) : projectPanel()).filter(Boolean));
    $("panel").scrollTop = top;
  }

  // ---------- overhead input ----------
  let mouse = null;
  const at = (e) => { const b = overlay.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const nodeUnder = (x, y) => [...project.nodes].reverse().find((n) => { const p = toScreen(n); return Math.hypot(p[0] - x, p[1] - y) < 13; });

  overlay.addEventListener("pointerdown", (e) => {
    if (view !== "map" || !scene || pointer || e.button > 1) return;
    if (document.activeElement) document.activeElement.blur(); // finish any edit in the side panel
    overlay.setPointerCapture(e.pointerId);
    const [x, y] = at(e), n = nodeUnder(x, y);
    pointer = { kind: n && tool === "select" && e.button === 0 ? "node" : "pan", node: n, button: e.button, x, y, moved: false, before: JSON.stringify(project), map: { ...map } };
  });
  overlay.addEventListener("pointermove", (e) => {
    if (view !== "map" || !scene) return;
    mouse = at(e);
    if (!pointer) { if (connectFrom) redraw(); return; }
    const dx = mouse[0] - pointer.x, dy = mouse[1] - pointer.y;
    if (!pointer.moved && Math.hypot(dx, dy) < 4) return;
    pointer.moved = true;
    if (pointer.kind === "pan") {
      map.x = pointer.map.x - dx / map.scale;
      map.y = pointer.map.y + dy / map.scale;
    } else if (pointer.kind === "node") {
      const [wx, wy] = toWorld(...mouse), floor = floorAt(wx, wy);
      pointer.node.x = wx;
      pointer.node.y = wy;
      if (floor !== null) pointer.node.floor = floor;
    }
    redraw();
  });
  overlay.addEventListener("pointerup", (e) => {
    if (!pointer || pointer.kind === "scrub" || view !== "map") return;
    const p = pointer;
    pointer = null;
    if (p.moved) {
      if (p.kind === "node") { selected = p.node.id; undoStack.push(p.before); changed(); }
      return;
    }
    if (p.button !== 0) return;
    if (tool === "add" && !p.node) return addNode(...toWorld(p.x, p.y));
    if (tool === "connect" && p.node) {
      if (connectFrom && connectFrom !== p.node.id) {
        const a = nodeById(connectFrom);
        connectFrom = null;
        connect(a, p.node);
      } else connectFrom = connectFrom ? null : p.node.id;
      return refresh();
    }
    connectFrom = null;
    selected = p.node ? p.node.id : null;
    refresh();
  });
  overlay.addEventListener("pointercancel", () => {
    if (pointer && pointer.kind === "node") project = Object.assign(JSON.parse(pointer.before), { rev: project.rev });
    if (pointer && pointer.kind !== "scrub") pointer = null;
    refresh();
  });
  overlay.addEventListener("dblclick", (e) => {
    if (view === "map") {
      const n = project && tool === "select" && nodeUnder(...at(e));
      if (n) { selected = n.id; setView("node"); }
    } else {
      if (!current() || zoneTool !== "select" || handleUnder(...at(e))) return;
      const z = zoneUnder(...at(e));
      if (z && z.go) goTo(z.go);
    }
  });
  overlay.addEventListener("wheel", (e) => {
    if (view !== "map" || !scene) return;
    e.preventDefault();
    const [x, y] = at(e), [wx, wy] = toWorld(x, y);
    map.scale = PNC.clamp(map.scale * Math.exp(-PNC.clamp(e.deltaY, -100, 100) * 0.003), 1e-3, 1e4);
    const [nx, ny] = toWorld(x, y);
    map.x += wx - nx;
    map.y += wy - ny;
    redraw();
  }, { passive: false });

  // ---------- in-node input ----------
  const zoneUnder = (x, y) => PNC.zoneAt(PNC.screenToDir(cam, x, y, overlay.clientWidth, overlay.clientHeight), zonesOf(current()));
  const dirAt = (x, y) => PNC.screenToDir(cam, x, y, overlay.clientWidth, overlay.clientHeight);

  // Corners, and the midpoints between them that turn into new corners
  function handles(polygon) {
    const out = [], put = (d, i, isCorner) => {
      const p = PNC.dirToScreen(cam, d, overlay.clientWidth, overlay.clientHeight);
      if (p) out.push({ at: p, i, corner: isCorner });
    };
    polygon.forEach((d, i) => put(d, i, true));
    const corners = [...out];
    polygon.forEach((d, i) => put(PNC.midpoint(d, polygon[(i + 1) % polygon.length]), i, false));
    // no room for a midpoint on a short edge
    return out.filter((k) => k.corner || corners.every((c) => Math.hypot(c.at[0] - k.at[0], c.at[1] - k.at[1]) > 14));
  }
  function handleUnder(x, y) {
    const z = zonesOf(current()).find((k) => k.id === selectedZone);
    if (!z || zoneTool !== "select") return null;
    let best = null, reach = 11;
    for (const k of handles(z.polygon)) {
      const d = Math.hypot(k.at[0] - x, k.at[1] - y);
      if (d < reach) { reach = d; best = k; }
    }
    return best;
  }

  // Start changing the selected zone if the press was on one of its handles or inside it
  function grabZone(x, y) {
    if (document.activeElement) document.activeElement.blur(); // finish any edit in the side panel
    const zone = zoneById(selectedZone);
    if (!zone || zoneTool !== "select") return null;
    const handle = handleUnder(x, y), start = zonesOf(current()).find((z) => z.id === zone.id).polygon, from = dirAt(x, y);
    if (!handle && !(zoneUnder(x, y) && zoneUnder(x, y).id === zone.id)) return null;
    const before = JSON.stringify(project);
    pointer = { kind: "zone" };
    return {
      move(mx, my) {
        const to = dirAt(mx, my);
        let next;
        if (!handle) next = PNC.turnPolygon(start, from, to);
        else if (handle.corner) next = start.map((p, i) => (i === handle.i ? to : p));
        else next = [...start.slice(0, handle.i + 1), to, ...start.slice(handle.i + 1)];
        if (!PNC.validPolygon(next)) return; // stay at the last good shape
        corner = handle ? handle.i + (handle.corner ? 0 : 1) : null;
        setShape(zone, next);
        redraw();
      },
      end(moved) {
        pointer = null;
        if (JSON.stringify(project) !== before) { undoStack.push(before); changed(); return true; }
        if (moved) return true;
        if (handle && handle.corner && !zone.shape.toward) { corner = handle.i; refresh(); }
        return !!handle;
      },
    };
  }

  // ----- drawing a new zone
  function finishSketch() {
    if (sketch.length < 3) return toast("A zone needs at least three corners.");
    if (!PNC.validPolygon(sketch)) return toast("The last edge would cross the outline. Move on to another spot or press Backspace.");
    addZone(sketch);
  }
  function sketchClick(x, y) {
    const near = (d) => { const p = PNC.dirToScreen(cam, d, overlay.clientWidth, overlay.clientHeight); return p && Math.hypot(p[0] - x, p[1] - y) < 11; };
    if (sketch.length && near(sketch[0])) { if (sketch.length > 2) finishSketch(); return; }
    if (sketch.length && near(sketch[sketch.length - 1])) return; // second half of a double-click
    const next = [...sketch, dirAt(x, y)];
    if (!PNC.validPolygon(next, true)) return toast("Edges cannot cross each other.");
    sketch = next;
    refresh();
  }

  // ----- tracing an object
  const canExtend = () => { const z = zoneById(selectedZone); return !!(z && z.shape.traced && !outdated(current(), z)); };
  function traceAt(x, y, extend) {
    const eye = PNC.position(current()), hit = scene && scene.raycast(eye, dirAt(x, y));
    if (!hit) return null;
    const had = extend && canExtend() ? zoneById(selectedZone).shape.traced : [];
    const names = [...had.filter((n) => n !== hit.object.name), hit.object.name], key = [sceneName, ...eye, ...names].join();
    if (!traceAt.last || traceAt.last.key !== key) traceAt.last = { key, names, polygon: scene.outline(names, eye) };
    return traceAt.last;
  }
  function showTrace(x, y, extend) {
    const t = traceAt(x, y, extend), next = t && t.polygon ? t : null;
    if (next === tracing) return;
    tracing = next;
    refresh(true);
  }
  function traceClick(x, y, extend) {
    const t = traceAt(x, y, extend);
    if (!t) return;
    if (!t.polygon) return toast("That reaches too far around you to trace. Use Draw zone instead.");
    if (extend && canExtend()) {
      commit(() => setShape(zoneById(selectedZone), t.polygon, t.names));
      tracing = null;
      refresh();
    } else addZone(t.polygon, t.names);
  }

  PNC.lookControls(overlay, cam, {
    enabled: () => !!project && view === "node" && !!current(),
    change: () => { tracing = null; redraw(); },
    grab: grabZone,
    hover: (x, y, e) => {
      nodeMouse = [x, y];
      if (zoneTool === "draw") { if (sketch.length) redraw(); return; }
      if (zoneTool === "trace") return showTrace(x, y, e.shiftKey);
      const z = zoneUnder(x, y);
      overlay.style.cursor = handleUnder(x, y) ? "crosshair" : z && z.id === selectedZone ? "move" : z ? "pointer" : "grab";
    },
    click: (x, y, e) => {
      if (zoneTool === "draw") return sketchClick(x, y);
      if (zoneTool === "trace") return traceClick(x, y, e.shiftKey);
      const z = zoneUnder(x, y);
      selectZone(z ? z.id : null);
    },
  });

  // ---------- buttons and keys ----------
  $("view-map").onclick = () => setView("map");
  $("view-node").onclick = () => setView("node");
  $("fit").onclick = fit;
  $("undo").onclick = undo;
  $("build").onclick = build;
  for (const q of ["draft", "final"]) $("render-" + q).onclick = () => render(q, null);
  $("cut").oninput = () => scene && updateCut();
  $("job-cancel").onclick = guard(async () => { watch(await api("cancel", {})); });
  document.querySelectorAll("[data-tool]").forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });
  document.querySelectorAll("[data-zone-tool]").forEach((b) => { b.onclick = () => setZoneTool(b.dataset.zoneTool); });
  document.querySelectorAll("[data-source]").forEach((b) => { b.onclick = () => { source = b.dataset.source; refresh(); showPano(); }; });
  window.addEventListener("keydown", (e) => {
    if (!project || (/^(INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== "range")) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); return undo(); }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (view === "node") return pointer ? undefined : nodeKey(key, e);
    if (key === "escape") { if (connectFrom) { connectFrom = null; refresh(); } else { selected = null; setTool("select"); } }
    if (key === "v") setTool("select");
    if (key === "n") setTool("add");
    if (key === "c") setTool("connect");
    if (key === "f") fit();
    if ((key === "delete" || key === "backspace") && current() && !pointer) removeNode(current());
  });
  function nodeKey(key, e) {
    const zone = zoneById(selectedZone), erase = key === "delete" || key === "backspace";
    if (key === "v") setZoneTool("select");
    else if (key === "d") setZoneTool("draw");
    else if (key === "t") setZoneTool("trace");
    else if (key === "escape") {
      if (sketch.length) { sketch = []; refresh(); }
      else if (zoneTool !== "select") setZoneTool("select");
      else if (zone) selectZone(null);
      else setView("map");
    } else if (zoneTool === "draw") {
      if (key === "enter" && e.target.tagName !== "BUTTON") finishSketch();
      else if (erase && sketch.length) { sketch = sketch.slice(0, -1); refresh(); }
    } else if (erase && zone) {
      if (corner !== null && zone.shape.polygon) removeCorner(zone); else removeZone(zone);
    }
  }
  new ResizeObserver(redraw).observe($("stage"));

  // ---------- start ----------
  guard(async () => {
    if (!gl) {
      $("empty").hidden = false;
      $("empty").textContent = PNC.NO_WEBGL;
      return;
    }
    pano = new PNC.Pano(gl);
    glCanvas.addEventListener("webglcontextlost", () => toast("The graphics driver reset. Reload this page; your project is saved."));
    project = await api("project");
    document.title = project.title + " | Point-and-click creator";
    await loadStatus();
    // look for edits to the .blend when coming back from Blender
    window.addEventListener("focus", guard(() => (dirty ? null : loadStatus())));
    if (!status.sceneReady && !status.problem && job.state !== "running") await exportScene();
  })();
})();
