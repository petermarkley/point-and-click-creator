(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), DEG = PNC.DEG;
  const glCanvas = $("gl"), overlay = $("overlay"), ink = overlay.getContext("2d");
  const gl = glCanvas.getContext("webgl2", { antialias: true });

  let project = null, status = { renders: {}, blends: [] }, job = { state: "idle" };
  let scene = null, sceneName = null, pano = null;
  let view = "map", tool = "select", source = "preview", selected = null, selectedZone = null, connectFrom = null;
  // Editing zones in the node view. sketch: corners of a zone being drawn. tracing: {names, polygon} under the mouse.
  // zoneTool "pick" adds objects to the selected visibility rule. "focus" sets the node's focal distance from an object.
  let zoneTool = "select", sketch = [], tracing = null, corner = null, nodeMouse = null, focusPreview = false;
  // Side panel for game logic: the list, or one variable or rule
  let logicOpen = false, selectedVar = null, selectedRule = null;
  // Side panel for media: {} the list, {icon: id} or {area: id} one thing in it
  let mediaAt = null;
  // Variable values used to show nodes and zones in the editor, as if playing. Not saved.
  let testState = {};
  let cut = Infinity, pointer = null;
  const map = { x: 0, y: 0, scale: 1 };
  const cam = { yaw: 0, pitch: 0, fov: 70 * DEG };

  const nodeById = (id) => project.nodes.find((n) => n.id === id) || null;
  const varById = (id) => project.variables.find((v) => v.id === id) || null;
  const ruleById = (id) => project.rules.find((r) => r.id === id) || null;
  const iconById = (id) => (project.hud || []).find((k) => k.id === id) || null;
  const areaById = (id) => (project.areas || []).find((k) => k.id === id) || null;
  const current = () => nodeById(selected);
  const fmt = (v) => String(Math.round(v * 100) / 100);

  // Older projects: the helper upgrades them too, but this page may be talking to an older helper
  function migrate(p) {
    if (p.format === 2) {
      for (const n of p.nodes) for (const z of n.zones) {
        z.actions = [{ when: [], set: [], go: (z.action || {}).go || null }];
        delete z.action;
      }
      Object.assign(p, { format: 3, variables: [], rules: [], ending: "The end" });
    }
    return p;
  }

  // Not before 2026, whatever the computer's clock says
  document.querySelector("#software .year").textContent = Math.max(2026, new Date().getFullYear());

  // ---------- talking to the helper ----------
  let gameId = ""; // which game this tab is editing, as the helper first said
  async function api(path, body) {
    let r;
    try {
      const raw = body instanceof Blob; // an imported file is sent as it is
      const which = gameId ? { "X-PNC-Game": gameId } : {};
      r = await fetch("/api/" + path, body === undefined ? { headers: which } : { method: "POST",
        headers: { ...which, "X-PNC": "1", "Content-Type": raw ? "application/octet-stream" : "application/json" }, body: raw ? body : JSON.stringify(body) });
      gameId = gameId || r.headers.get("X-PNC-Game") || "";
    } catch (e) {
      throw new Error("The local helper is not responding. Is its Terminal window still open?");
    }
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }
  // Not response.blob(): Chrome can fail that above 10 MB when the disk is nearly full
  const blobOf = async (response) => new Blob([await response.arrayBuffer()]);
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

  // quiet: leave the panel as it is, so that a click on its way to a button or field still lands
  function commit(fn, quiet) {
    const before = JSON.stringify(project);
    fn();
    if (JSON.stringify(project) !== before) { undoStack.push(before); changed(quiet); }
  }
  function changed(quiet) {
    updatePlans();
    if (undoStack.length > 100) undoStack.shift();
    dirty = true;
    $("saved").textContent = "Saving";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(guard(flush), 400);
    refresh(quiet, quiet);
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
    if (!ruleById(selectedRule) && zoneTool === "pick") zoneTool = "select";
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
    // suggestions for typing object names
    $("object-names").replaceChildren(...[...new Set(scene.objects.map((o) => o.name))].sort().map((n) => el("option", { value: n })));
    if (updatePlans()) changed();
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
  // Nodes a zone can lead to: where it points, and where its actions go
  const goesTo = (z) => [z.shape.toward, ...z.actions.map((a) => a.go)].filter(Boolean);
  const leads = (a, b) => a.zones.find((z) => goesTo(z).includes(b.id));
  const does = PNC.does;
  // Closeup nodes: node.closeup = {parent, view: {yaw, pitch, half}, margin, scale, back}. view is the frame the
  // player sees: the direction of its middle, and the tangent of the angle to its edge along its long side (see
  // PNC.viewHalf). The other side is whatever the window's shape gives. back is
  // a zone without an outline: its outcomes happen when the player backs out, and always lead to the parent.
  const parentOf = (n) => (n.closeup ? nodeById(n.closeup.parent) : null);
  const withBack = (n) => (n.closeup ? [...n.zones, n.closeup.back] : n.zones);
  const BACK = "@back";
  // Does a zone of the parent lead into the closeup? There must always be one: it is the only way in from the parent.
  const enters = (parent, c) => !!parent && parent.zones.some((z) => z.actions.some((a) => a.go === c.id));
  function addEntry(parent, c) {
    if (!parent || enters(parent, c)) return false;
    parent.zones.push({ id: newId("z"), shape: { toward: c.id }, actions: [{ when: [], set: [], go: c.id }] });
    return true;
  }
  const NO_LAST = (a, b) => `${a.name} needs a zone that leads into ${b.name}, since that is the only way in from its parent. Add another first, or turn ${b.name} back into an ordinary node.`;
  // Would taking these zones out of a node leave one of its closeups with no way in?
  const lastEntry = (node, zones) => project.nodes.find((c) => c.closeup && c.closeup.parent === node.id
    && node.zones.some((z) => z.actions.some((a) => a.go === c.id)) && !node.zones.some((z) => !zones.includes(z) && z.actions.some((a) => a.go === c.id)));
  // Is a a closeup of b, however many closeups deep?
  function within(a, b) {
    for (let k = a, i = 0; k && k.closeup && i < 50; k = parentOf(k), i++) if (k.closeup.parent === b.id) return true;
    return false;
  }
  // The music setting a node plays by: a closeup with none of its own carries on from its parent
  function musicOf(n) {
    for (let k = n, i = 0; k && i < 50; k = parentOf(k), i++) if (!k.closeup || k.music !== undefined) return k.music;
    return undefined;
  }
  function connect(a, b) {
    if (a === b) return;
    if (a.closeup || b.closeup) { // one way, from the first node to the second. Backing out is the closeup's own Back.
      if (a.closeup && a.closeup.parent === b.id) return toast(`${a.name} backs out to ${b.name} with its Back button.`);
      if (b.closeup && b.closeup.parent === a.id && leads(a, b)) return toast(`${a.name} already leads to ${b.name}.`);
      if (leads(a, b)) return toast(`${a.name} already leads to ${b.name}.`);
      return commit(() => { a.zones.push({ id: newId("z"), shape: { toward: b.id }, actions: [{ when: [], set: [], go: b.id }] }); });
    }
    if (leads(a, b) && leads(b, a)) return toast(`${a.name} and ${b.name} are already connected.`);
    commit(() => {
      for (const [p, q] of [[a, b], [b, a]])
        if (!leads(p, q)) p.zones.push({ id: newId("z"), shape: { toward: q.id }, actions: [{ when: [], set: [], go: q.id }] });
    });
  }
  function disconnect(a, b) {
    const stuck = [[a, b], [b, a]].map(([p, c]) => c.closeup && c.closeup.parent === p.id ? lastEntry(p, p.zones.filter((z) => goesTo(z).includes(c.id))) : null).find(Boolean);
    if (stuck) return toast(NO_LAST(nodeById(stuck.closeup.parent), stuck));
    commit(() => {
      a.zones = a.zones.filter((z) => !goesTo(z).includes(b.id));
      b.zones = b.zones.filter((z) => !goesTo(z).includes(a.id));
      setFootstep(a, b, undefined);
    });
    selectedZone = null;
  }
  function removeNode(node) {
    commit(() => {
      project.nodes = project.nodes.filter((n) => n !== node);
      if (project.footsteps) project.footsteps = project.footsteps.filter((k) => !k.between.includes(node.id));
      for (const n of project.nodes) {
        n.zones = n.zones.filter((z) => z.shape.toward !== node.id);
        for (const z of n.zones) for (const a of z.actions) if (a.go === node.id) a.go = null; // keep hand-drawn outlines
        if (n.closeup && n.closeup.parent === node.id) { // a closeup with no parent is a problem for the checks to report
          n.closeup.parent = null;
          for (const a of n.closeup.back.actions) a.go = null;
        }
      }
      if (project.start && project.start.node === node.id)
        project.start = project.nodes.length ? { node: project.nodes[0].id, yaw: 0, pitch: 0 } : null;
    });
    selected = selectedZone = connectFrom = null;
    if (view === "node") setView("map");
    refresh();
  }

  // A zone is {id, name?, shape, actions: [action]} (actions are described in logic.js). shape is one of
  //   {toward: node id, size?}               outline worked out from the two nodes, so it follows them
  //   {polygon: [directions], eye, traced?}  drawn or traced; eye is where the node stood at the time
  const zoneById = (id) => (current() && current().zones.find((z) => z.id === id)) || null;

  // Zones with their outlines worked out, front to back. Drawn ones are in front, latest first.
  // Among automatic ones the nearest destination wins.
  // go: where clicking it now leads, given the test state. on: whether it reacts to clicks now.
  function zonesOf(node) {
    const here = PNC.position(node), state = testValues();
    const list = node.zones.map((z) => {
      const to = nodeById(goesTo(z)[0]), now = PNC.outcome(z, state);
      return { zone: z, id: z.id, go: now && now.go, to, now, on: !!now, does: z.actions.some(does),
        name: z.name || (to ? "To " + to.name : "New zone"), auto: !!z.shape.toward,
        polygon: z.shape.toward ? PNC.towardPolygon(node, to, z.shape.size || 1) : z.shape.polygon,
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
    const zone = { id: newId("z"), actions: [{ when: [], set: [], go: null }] };
    commit(() => { setShape(zone, polygon, traced); current().zones.push(zone); selectedZone = zone.id; });
    if (!traced) zoneTool = "select"; // after tracing, more pieces can be added with Shift-click
    sketch = [];
    tracing = corner = null;
    refresh();
  }
  function removeZone(zone) {
    const node = current(), c = lastEntry(node, [zone]);
    if (c) return toast(NO_LAST(node, c));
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

  // ---------- game logic in the editor ----------
  // The test state, made valid for the variables as they are now
  function testValues() {
    for (const v of project.variables) if (!PNC.valid(v, testState[v.id])) testState[v.id] = v.initial;
    return testState;
  }
  // Objects and collections hidden at a node in a game state
  function hiddenAt(node, state) {
    const objects = new Set(), collections = new Set(), show = node.show || {};
    for (const r of project.rules) {
      const mode = show[r.id];
      if (mode === "shown" || (mode !== "hidden" && PNC.holds(r.when, state))) continue;
      r.objects.forEach((o) => objects.add(o));
      r.collections.forEach((c) => collections.add(c));
    }
    return { objects, collections };
  }
  // What the node view leaves out: hidden in the test state, and while picking, the rule's own objects,
  // so that clicks reach whatever is behind or inside them
  function viewHidden() {
    const h = hiddenAt(current(), testValues()), r = zoneTool === "pick" && ruleById(selectedRule);
    if (r) { r.objects.forEach((o) => h.objects.add(o)); r.collections.forEach((c) => h.collections.add(c)); }
    return h;
  }
  const hider = ({ objects, collections }) => (objects.size || collections.size ? (o) => objects.has(o.name) || o.in.some((c) => collections.has(c)) : null);

  // Can a node see any object of a rule? Objects named by any rule do not count as blocking the view,
  // since they may be hidden. Remembered until the node moves or the rules change.
  const seenCache = new Map();
  function sees(node, rule) {
    const all = new Set(project.rules.flatMap((r) => r.objects)), allC = new Set(project.rules.flatMap((r) => r.collections));
    const crop = node.closeup ? PNC.cropOf(node.closeup) : null, key = JSON.stringify([sceneName, PNC.position(node), crop, rule.objects, rule.collections, [...all].sort(), [...allC].sort()]);
    if (!seenCache.has(key)) {
      if (seenCache.size > 20000) seenCache.clear();
      const parts = scene.parts(rule.objects, rule.collections);
      seenCache.set(key, parts.length > 0 && scene.sees(PNC.position(node), parts, (o) => all.has(o.name) || o.in.some((c) => allC.has(c)), crop));
    }
    return seenCache.get(key);
  }

  // Which renders a node needs. Each rule is, at this node:
  //   "vary"   seen, or marked as mattering: a render for each way it can turn out
  //   "off"    not seen: rendered as in the .blend
  //   "shown" / "hidden"   fixed by hand
  // Returns {lit: [ids of varying rules], views: [{bits, label, hidden, collections}]}, bits holding
  // 1 or 0 per varying rule for shown or hidden; or null when the node needs one ordinary render.
  function modeAt(node, rule) {
    const set = (node.show || {})[rule.id];
    if (set && set !== "auto") return set;
    if (!rule.objects.length && !rule.collections.length) return "off";
    if (!scene) return node.plan && node.plan.lit.includes(rule.id) ? "vary" : "off"; // keep the last answer
    return sees(node, rule) ? "vary" : "off";
  }
  function planNode(node) {
    const vary = [], fixed = [];
    for (const r of project.rules) {
      const m = modeAt(node, r);
      if (m === "vary") vary.push(r); else if (m === "hidden") fixed.push(r);
    }
    if (!vary.length && !fixed.length) return null;
    const patterns = new Set(), vars = [...new Set(vary.flatMap((r) => r.when.map((t) => t.v)))].map(varById).filter(Boolean);
    const combos = vars.reduce((n, v) => n * (v.type === "int" ? v.max - v.min + 1 : v.type === "bool" ? 2 : v.values.length), 1);
    if (combos <= 50000) {
      // every combination of the variables involved, to find the ways the rules can turn out together
      const walk = (i, state) => {
        if (i === vars.length) return patterns.add(vary.map((r) => (PNC.holds(r.when, state) ? "1" : "0")).join(""));
        for (const x of PNC.domain(vars[i])) walk(i + 1, { ...state, [vars[i].id]: x });
      };
      walk(0, {});
    } else for (let k = 0; k < 2 ** vary.length; k++) patterns.add(vary.map((_, i) => ((k >> i) & 1 ? "1" : "0")).join(""));
    const views = [...patterns].sort().reverse().map((bits) => {
      const off = [...fixed, ...vary.filter((_, i) => bits[i] === "0")];
      return {
        bits, label: vary.map((r, i) => r.name + (bits[i] === "1" ? " shown" : " hidden")).join(", "),
        hidden: [...new Set(off.flatMap((r) => r.objects))].sort(), collections: [...new Set(off.flatMap((r) => r.collections))].sort(),
      };
    });
    return { lit: vary.map((r) => r.id), views };
  }
  // Bring every node's plan up to date. True if any changed.
  function updatePlans() {
    let any = false;
    for (const n of project.nodes) {
      const next = planNode(n);
      if (JSON.stringify(next) === JSON.stringify(n.plan || null)) continue;
      if (next) n.plan = next; else delete n.plan;
      any = true;
    }
    return any;
  }

  // Renders a node needs, as the helper reports them: [{bits, label, draft, final}]
  function viewsOf(node) {
    const r = status.renders[node.id];
    if (!r) return [];
    return Array.isArray(r) ? r : [{ bits: "", label: "", draft: r.draft, final: r.final }]; // older helper
  }
  const bitsAt = (node, state) => ((node.plan && node.plan.lit) || []).map((id) => (PNC.holds(ruleById(id).when, state) ? "1" : "0")).join("");
  const viewNow = (node) => viewsOf(node).find((v) => v.bits === bitsAt(node, testValues())) || null;
  const missing = (node, q) => viewsOf(node).filter((v) => !v[q]).length;

  // Everything that mentions a variable, for the people deciding whether to delete it
  function usesOf(test) {
    const out = [];
    for (const r of project.rules) if (r.when.some(test)) out.push(`Rule "${r.name}"`);
    for (const n of project.nodes) for (const z of zonesOf(n)) if (z.zone.actions.some((a) => a.when.some(test) || a.set.some(test))) out.push(`${n.name}: ${z.name}`);
    for (const n of project.nodes) if (n.closeup && n.closeup.back.actions.some((a) => a.when.some(test) || a.set.some(test))) out.push(`${n.name}: Back`);
    for (const k of project.hud || []) if (k.when.some(test)) out.push(`HUD icon "${k.name}"`);
    if ((project.music || []).some((t) => t.when.some(test))) out.push("The game's music");
    for (const k of project.areas || []) if (k.tracks.some((t) => t.when.some(test))) out.push(`Music for "${k.name}"`);
    return out;
  }

  // ---------- game checks ----------
  // Explores every situation the player can reach: a node plus the values of all variables.
  // Results: [{level: "problem" | "note", text, node?, zone?, state?}], shown in the Logic panel.
  let checks = null;
  const CHECK_LIMIT = 200000;
  function checkGame() {
    const out = [], vars = project.variables, problem = (text, at) => out.push({ level: "problem", text, ...at }), note = (text, at) => out.push({ level: "note", text, ...at });
    const start = project.start && nodeById(project.start.node);
    if (!start) { problem("The game has no start node."); return { results: out, situations: 0, complete: true }; }
    const key = (id, s) => id + "|" + vars.map((v) => JSON.stringify(s[v.id])).join(",");
    const seen = new Map(), queue = [], happened = new Set(), wins = [];
    const visit = (node, state, from) => {
      const k = key(node.id, state);
      if (!seen.has(k)) { seen.set(k, { node, state, next: [], back: [] }); queue.push(k); }
      if (from) { seen.get(from).next.push(k); seen.get(k).back.push(from); }
    };
    visit(start, PNC.initialState(vars));
    let complete = true;
    for (let i = 0; i < queue.length; i++) {
      if (seen.size > CHECK_LIMIT) { complete = false; break; }
      const k = queue[i], { node, state } = seen.get(k);
      for (const z of withBack(node)) {
        const a = PNC.outcome(z, state);
        if (!a) continue;
        happened.add(a);
        const after = PNC.apply(a.set, state, vars);
        if (a.win) { wins.push(k); continue; }
        const to = a.go ? nodeById(a.go) : node;
        if (to) visit(to, after, k);
      }
    }
    // Situations from which winning is still possible: walk back from the winning ones
    const canWin = new Set(wins), back = [...wins];
    while (back.length) for (const b of seen.get(back.pop()).back) if (!canWin.has(b)) { canWin.add(b); back.push(b); }

    const describe = (s) => vars.map((v) => `${v.name} ${v.type === "bool" ? String(s[v.id]) : PNC.showValue(v, s[v.id])}`).join(", ");
    const anyWin = project.nodes.some((n) => withBack(n).some((z) => z.actions.some((a) => a.win)));
    if (!anyWin) problem("No zone wins the game yet. Give one an outcome that wins.");
    else if (!wins.length && complete) problem("The player can never win: no winning outcome can be reached.");
    else {
      // only after a full search: situations at the edge of a partial one may just not be explored yet
      const stuck = complete ? [...seen].filter(([k]) => !canWin.has(k)).map(([, v]) => v) : [];
      if (stuck.length) {
        const s = stuck[0];
        problem(`The player can get stuck: in ${stuck.length} of ${seen.size} situations they can no longer win. For example at ${s.node.name}` + (vars.length ? ` with ${describe(s.state)}.` : "."),
          { node: s.node.id, state: s.state });
      }
    }
    if (complete) {
      const reached = new Set([...seen.values()].map((v) => v.node.id));
      for (const n of project.nodes) if (!reached.has(n.id)) problem(`${n.name} can never be reached.`, { node: n.id });
      for (const n of project.nodes) {
        if (!reached.has(n.id)) continue;
        if (n.closeup && parentOf(n) && !enters(parentOf(n), n)) problem(`${parentOf(n).name} has no zone leading into its closeup ${n.name}.`, { node: parentOf(n).id });
        if (n.closeup && !parentOf(n)) problem(`${n.name} is a closeup but has no parent to back out to.`, { node: n.id });
        else if (n.closeup && !n.closeup.back.actions.some((a) => happened.has(a))) problem(`${n.name}: Back can never be used.`, { node: n.id, zone: BACK });
        for (const z of zonesOf(n)) {
          if (!z.does) continue;
          const used = z.zone.actions.filter((a) => happened.has(a));
          if (!used.length) problem(`${n.name}: "${z.name}" can never be clicked.`, { node: n.id, zone: z.id });
          else if (z.zone.actions.length > 1) z.zone.actions.forEach((a, i) => {
            if (!happened.has(a)) note(`${n.name}: outcome ${i + 1} of "${z.name}" never happens.`, { node: n.id, zone: z.id });
          });
        }
      }
    } else note(`Stopped after ${CHECK_LIMIT.toLocaleString()} situations, so unreachable nodes and zones are not listed. Narrower number ranges make the game quicker to check.`);
    for (const v of vars) if (!project.nodes.some((n) => withBack(n).some((z) => z.actions.some((a) => a.set.some((c) => c.v === v.id)))))
      note(`Nothing changes "${v.name}", so it always stays ${v.type === "bool" ? String(v.initial) : PNC.showValue(v, v.initial)}.`);
    for (const r of project.rules) if (!r.objects.length && !r.collections.length) note(`Rule "${r.name}" has no objects.`);
    for (const k of project.hud || []) if (!k.image) note(`HUD icon "${k.name}" has no image, so it is left out of the game.`);
    if (status.assets) for (const name of gameMedia().assets) if (!assetInfo(name)) problem(`${name} is missing.`);
    for (const n of project.nodes) for (const z of zonesOf(n)) if (!z.does) note(`${n.name}: "${z.name}" does nothing, so it is left out of the game.`, { node: n.id, zone: z.id });
    return { results: out, situations: seen.size, complete };
  }
  // Go and look at what a check result is about
  function showCheck(r) {
    if (r.state) testState = { ...r.state };
    selected = r.node;
    if (view !== "node") setView("node"); else { resetZoneTools(); showPano(); }
    closePanels();
    if (r.zone) selectZone(r.zone, true); else refresh();
  }
  function checksSection() {
    const out = [el("h3", { textContent: "Checks" }),
      el("p", { textContent: "Plays through every situation the player can reach, looking for ways to get stuck and for parts of the game nobody can get to." }),
      el("div", { className: "buttons" }, button(checks ? "Check again" : "Check the game", () => { checks = checkGame(); refresh(); }))];
    if (!checks) return out;
    const problems = checks.results.filter((r) => r.level === "problem").length;
    out.push(el("p", { className: problems ? "bad" : "good", textContent: (problems ? `${problems} problem${problems > 1 ? "s" : ""}` : "No problems")
      + ` in ${checks.situations.toLocaleString()} situation${checks.situations === 1 ? "" : "s"}.` }));
    for (const r of checks.results) out.push(el("div", { className: "check " + r.level },
      el("span", { textContent: r.text }), r.node && button("Show", () => showCheck(r), { title: r.state ? "Go there with these variable values as the test state" : "Go there" })));
    return out;
  }

  // ---------- packaging ----------
  // The media part of game.json, without what the game can never use
  function gameMedia() {
    const used = new Set(project.nodes.map(musicOf));
    const joined = ([a, b]) => { const p = nodeById(a), q = nodeById(b); return !!(p && q && (leads(p, q) || leads(q, p))); };
    const out = {
      footstep: project.footstep || "", winSound: project.winSound || "", creditsStatement: project.creditsStatement || "",
      footsteps: (project.footsteps || []).filter((k) => joined(k.between)),
      music: project.music || [], areas: (project.areas || []).filter((k) => used.has(k.id)),
      hud: (project.hud || []).filter((k) => k.image), hudSize: project.hudSize || PNC.HUD_SIZE,
      cursors: project.cursors || {}, hotspots: project.hotspots || {},
    };
    for (const key of ["startScreen", "endScreen"]) {
      const s = project[key] || {}, kept = { ...(s.image ? { image: s.image } : {}), ...(s.text ? { text: s.text } : {}) };
      if (s.image || s.text) out[key] = kept;
    }
    out.assets = PNC.assetsUsed(out, project.nodes.map((n) => ({ zones: withBack(n).filter((z) => z.actions.some(does)) })));
    return out;
  }
  const build = guard(async () => {
    const tab = window.open("", "pnc-player"); // must open during the click or it counts as a pop-up
    try {
      await flush();
      if (!project.nodes.length) throw new Error("Add at least one node first.");
      const nodes = {}, unrendered = [];
      let drafts = 0, total = 0;
      for (const n of project.nodes) {
        const images = {};
        for (const v of viewsOf(n)) {
          const best = v.final || v.draft;
          total++;
          if (!best) unrendered.push(n.name + (v.label ? ` (${v.label})` : ""));
          else { images[v.bits] = best.key; if (!v.final) drafts++; }
        }
        // zones that can never do anything are left out
        const zones = zonesOf(n).filter((z) => z.does).map((z) => ({ polygon: z.polygon, actions: z.zone.actions }));
        nodes[n.id] = { position: PNC.position(n), lit: (n.plan && n.plan.lit) || [], images, zones };
        if (musicOf(n)) nodes[n.id].music = musicOf(n);
        if (n.closeup) nodes[n.id].closeup = { parent: n.closeup.parent, view: n.closeup.view, margin: n.closeup.margin, scale: n.closeup.scale,
          back: { actions: n.closeup.back.actions } };
      }
      if (unrendered.length) throw new Error(`Render these first: ${unrendered.join(", ")}.`);
      const media = gameMedia();
      if (oldHelper()) throw new Error(OLD_HELPER);
      if (media.assets.length) {
        const gone = media.assets.filter((name) => !assetInfo(name));
        if (gone.length) throw new Error(`Missing media files: ${gone.join(", ")}.`);
      }
      const wav = media.assets.filter((name) => /\.wav$/i.test(name)).reduce((sum, name) => sum + assetInfo(name).bytes, 0);
      const out = await api("build", {
        format: 3, title: project.title, ending: project.ending, start: project.start, variables: project.variables,
        rules: Object.fromEntries(project.rules.map((r) => [r.id, r.when])), nodes, ...media,
      });
      checks = checkGame();
      const problems = checks.results.filter((r) => r.level === "problem").length;
      toast(`Built ${out.game} (${(out.bytes / 1e6).toFixed(1)} MB)` + (drafts ? `, using draft images for ${drafts} of ${total} renders.` : ".")
        + (wav > 5e6 ? ` WAV files make up ${(wav / 1e6).toFixed(0)} MB of it. As MP3s they would be far smaller.` : "")
        + (problems ? ` The checks found ${problems} problem${problems > 1 ? "s" : ""}: see Logic.` : ""));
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
      else if (scene) scene.drawFrom(PNC.position(current()), cam, w / h, hider(viewHidden()));
      if (focusPreview && scene) scene.drawFocusSphere(PNC.position(current()), cam, w / h, hider(viewHidden()), Math.max(0.01, PNC.focusOf(project, current()).distance), source !== "preview" && !!pano.tex);
      drawZones(w, h);
      if (current().closeup) drawCloseup(w, h);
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
    for (const a of project.nodes) for (const b of new Set(a.zones.flatMap(goesTo).map(nodeById))) {
      const key = [a.id, b.id].sort().join();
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
    for (const n of project.nodes) if (n.closeup && parentOf(n)) line(toScreen(n), toScreen(parentOf(n)), "#a9a593", [2, 5]); // where Back leads
    for (const n of project.nodes) {
      const [x, y] = toScreen(n), on = n.id === selected || n.id === connectFrom, above = n.floor > cut;
      ink.globalAlpha = above ? 0.45 : 1;
      ink.beginPath();
      if (n.closeup) ink.rect(x - 7, y - 7, 14, 14); else ink.arc(x, y, 8, 0, 7);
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
  // The frame of a closeup and the margin round it, and the Back button as the player sees it
  const backRect = (h) => [14, h - 46, 84, 30];
  const backAt = (x, y) => { const n = current(), r = backRect(overlay.clientHeight); return !!(n && n.closeup && x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]); };
  function drawCloseup(w, h) {
    const n = current(), c = n.closeup, { f, r, u } = PNC.basis(c.view.yaw, c.view.pitch), k = 1 + 2 * c.margin, STEPS = 24;
    const tangent = (x, y) => PNC.norm([0, 1, 2].map((i) => f[i] + x * r[i] + y * u[i]));
    const angles = (lon, lat) => [0, 1, 2].map((i) => Math.cos(lat) * (Math.cos(lon) * f[i] + Math.sin(lon) * r[i]) + Math.sin(lat) * u[i]);
    const along = (a, b, make) => Array.from({ length: STEPS }, (_, i) => make(a[0] + ((b[0] - a[0]) * i) / STEPS, a[1] + ((b[1] - a[1]) * i) / STEPS));
    // the frame as a window shaped like this one would show it, and the square that is rendered
    const half = PNC.viewHalf(c.view), shape = w / h, tx = half * Math.min(1, shape), ty = half * Math.min(1, 1 / shape), A = Math.atan(half * k), B = A;
    const MA = Math.atan(tx * k), MB = Math.atan(ty * k); // the outer edge of the margin in a window shaped like this one
    const box = [...along([-tx, ty], [tx, ty], tangent), ...along([tx, ty], [tx, -ty], tangent), ...along([tx, -ty], [-tx, -ty], tangent), ...along([-tx, -ty], [-tx, ty], tangent)];
    const ring = (a, b) => [...along([-a, b], [a, b], angles), ...along([a, b], [a, -b], angles), ...along([a, -b], [-a, -b], angles), ...along([-a, -b], [-a, b], angles)];
    trail(PNC.projectPolygon(cam, ring(A, B), w, h), true, null, "rgba(255,255,255,.3)", [2, 6]); // the square that is rendered
    trail(PNC.projectPolygon(cam, ring(MA, MB), w, h), true, null, "rgba(255,255,255,.75)", [8, 6]); // the margin's outer edge
    trail(PNC.projectPolygon(cam, box, w, h), true, null, "#f2b632");
    const p = PNC.dirToScreen(cam, tangent(-tx, ty), w, h);
    if (p) label("Frame: its long side is what is kept", Math.max(6, Math.min(w - 250, p[0] + 4)), Math.max(38, Math.min(h - 8, p[1] - 6)), "#f2b632");
    const [x, y, bw, bh] = backRect(h), on = selectedZone === BACK, off = !PNC.outcome(c.back, testValues());
    ink.fillStyle = on ? "rgba(242,182,50,.35)" : "rgba(11,13,15,.7)";
    ink.fillRect(x, y, bw, bh);
    ink.lineWidth = 2; ink.strokeStyle = on ? "#f2b632" : "#fff"; ink.setLineDash(off ? [5, 3] : []);
    ink.strokeRect(x, y, bw, bh); ink.setLineDash([]);
    ink.fillStyle = on ? "#f2b632" : "#fff";
    ink.fillText("< Back", x + (bw - ink.measureText("< Back").width) / 2, y + bh / 2 + 4);
  }
  function drawZones(w, h) {
    const list = zonesOf(current()), chosen = list.find((z) => z.id === selectedZone);
    for (const z of [...list].reverse()) {
      const pts = PNC.projectPolygon(cam, z.polygon, w, h), on = z === chosen;
      if (pts.length < 3) continue;
      // dashed: does nothing in the test state
      const fill = on ? "rgba(242,182,50,.3)" : z.on ? "rgba(255,255,255,.14)" : "rgba(255,255,255,.05)";
      trail(pts, true, fill, on ? "#f2b632" : "#fff", z.on && does(z.now) ? null : [6, 4]);
      const text = z.name + (z.on ? "" : " (off)");
      const cx = pts.reduce((v, p) => v + p[0], 0) / pts.length, top = Math.max(38, Math.min(...pts.map((p) => p[1])) - 10);
      label(text, cx - ink.measureText(text).width / 2, top, on ? "#f2b632" : "#fff");
    }
    if (zoneTool === "pick" && ruleById(selectedRule)) {
      for (const name of ruleById(selectedRule).objects) {
        const p = outlineOf(name);
        if (p) trail(PNC.projectPolygon(cam, p, w, h), true, "rgba(143,206,138,.2)", "#8fce8a");
      }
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
    const n = current(), v = n && view === "node" && source !== "preview" && viewNow(n), r = v && v[source];
    wantedKey = r ? r.key : null;
    if (wantedKey === shownKey) return redraw();
    pano.show(null);
    shownKey = null;
    redraw();
    if (!wantedKey) return;
    const key = wantedKey, crop = n.closeup ? PNC.cropOf(n.closeup) : null;
    try {
      const res = await fetch(`/renders/${key}/pano.jpg`);
      if (!res.ok) throw new Error("A rendered image is missing.");
      const image = await pano.decode(await blobOf(res));
      if (key === wantedKey && key !== shownKey) { pano.show(image, crop); shownKey = key; redraw(); }
      image.close();
    } catch (e) { toast(e.message); }
  }

  // ---------- views ----------
  function setView(v) {
    if (v === "node" && !current()) {
      if (!project.start) return toast("Add a node first.");
      selected = project.start.node;
    }
    if (v === "node" && view !== "node" && current().closeup) lookAtFrame(current());
    else if (v === "node" && view !== "node" && project.start && project.start.node === selected) {
      cam.yaw = project.start.yaw;
      cam.pitch = project.start.pitch;
    }
    view = v;
    resetZoneTools();
    selectedZone = connectFrom = null;
    refresh();
    showPano();
  }
  // Look at a closeup the way the player starts out
  function lookAtFrame(n) {
    const v = n.closeup.view;
    Object.assign(cam, { yaw: v.yaw, pitch: PNC.clamp(v.pitch, -89 * DEG, 89 * DEG), fov: PNC.clamp(2 * Math.atan((PNC.viewHalf(v) * (1 + 2 * n.closeup.margin) * 1.1) / Math.max(1, overlay.clientWidth / overlay.clientHeight)), 20 * DEG, 95 * DEG) }); // wide enough to see the margin too
  }
  function goTo(id) {
    const from = current(), to = nodeById(id);
    const out = from.closeup && from.closeup.parent === to.id ? from.closeup.view : null;
    Object.assign(cam, PNC.arrivalView(zonesOf(to).filter((z) => z.does).map((z) => ({ polygon: z.polygon, actions: z.zone.actions })), from.id, PNC.position(from), PNC.position(to), cam.yaw, out));
    if (to.closeup) lookAtFrame(to);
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
    if (id) closePanels();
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
    const v = viewsOf(node), finals = v.filter((k) => k.final).length, any = v.filter((k) => k.final || k.draft).length;
    const text = !v.length ? "" : finals === v.length ? "final" : any === v.length ? "draft" : any ? `${any} of ${v.length} rendered` : "not rendered";
    return el("span", { className: "tag" + (finals === v.length && v.length ? " final" : ""), textContent: text + (v.length > 1 && any === v.length ? ` (${v.length})` : "") });
  }

  // ----- conditions and changes
  const TYPE_NAMES = { bool: "True or false", int: "Whole number", enum: "One of a list" };
  const firstValue = (v) => (v.type === "int" ? v.initial : v.type === "enum" ? v.values[0].id : undefined);
  const clampTo = (v, x) => (v.type === "int" ? Math.min(v.max, Math.max(v.min, x)) : x);
  // An input for one value of a variable
  function valueInput(v, x, set) {
    if (v.type === "int") {
      const i = el("input", { type: "number", step: 1, value: x, className: "value" });
      i.onchange = () => { const n = Math.round(i.valueAsNumber); if (Number.isFinite(n)) set(n); else i.value = x; };
      return i;
    }
    const opts = v.type === "bool" ? [[true, "true"], [false, "false"]] : v.values.map((k) => [k.id, k.name]);
    const s = el("select", { className: "value", onchange: () => set(opts[+s.value][0]) }, ...opts.map(([, l], i) => el("option", { value: i, textContent: l })));
    s.value = String(Math.max(0, opts.findIndex(([k]) => k === x)));
    return s;
  }
  // Lines of the form: variable, op, value. ops is PNC.TESTS or PNC.CHANGES.
  function linesEditor(list, ops, empty, add) {
    const box = el("div", { className: "lines" });
    if (!list.length) box.append(el("p", { textContent: empty }));
    list.forEach((t, i) => {
      const v = varById(t.v), remove = button("×", () => commit(() => list.splice(i, 1)), { className: "remove", title: "Remove" });
      if (!v) return box.append(el("div", { className: "line" }, el("span", { textContent: "A deleted variable" }), remove));
      const fresh = (k) => ({ v: k.id, op: ops[k.type][0][0], x: firstValue(k) });
      const which = el("select", { onchange: () => commit(() => Object.assign(t, fresh(varById(which.value)))) },
        ...project.variables.map((k) => el("option", { value: k.id, textContent: k.name })));
      which.value = v.id;
      const op = el("select", { onchange: () => commit(() => {
        t.op = op.value;
        if (PNC.takesValue(v.type, t.op) && t.x === undefined) t.x = firstValue(v);
      }) }, ...ops[v.type].map(([k, l]) => el("option", { value: k, textContent: l })));
      op.value = t.op;
      box.append(el("div", { className: "line" }, which, op, PNC.takesValue(v.type, t.op) && valueInput(v, t.x, (x) => commit(() => { t.x = x; })), remove));
    });
    box.append(el("div", { className: "buttons" }, button(add, () => commit(() => {
      const k = project.variables[0];
      list.push({ v: k.id, op: ops[k.type][0][0], x: firstValue(k) });
    }), { disabled: !project.variables.length, title: project.variables.length ? "" : "Add a variable first, under Logic" })));
    return box;
  }
  const testsEditor = (list, empty) => linesEditor(list, PNC.TESTS, empty, "Add condition");
  const changesEditor = (list) => linesEditor(list, PNC.CHANGES, "No variables change.", "Add change");

  // ----- zones
  function zoneTags(node, z) {
    return [
      !z.does && el("span", { className: "tag bad", textContent: "does nothing" }),
      z.does && !z.on && el("span", { className: "tag", textContent: "off now", title: "None of its outcomes can happen in the test state" }),
      outdated(node, z.zone) && el("span", { className: "tag bad", textContent: "node moved", title: "The node has moved since this outline was drawn" }),
      z.auto && isBlocked(node, z.to) && el("span", { className: "tag bad", textContent: "blocked", title: "Something solid is between these nodes" }),
    ].filter(Boolean);
  }
  // Click a zone as the player would, in the test state
  function perform(z) {
    if (!z.now) return toast("This zone is off in the test state.");
    const a = z.now, effect = PNC.clickSound(project, selected, a);
    if (effect) {
      stopAudition();
      speaker.wake();
      speaker.play(effect);
    }
    testState = PNC.apply(a.set, testValues(), project.variables);
    const said = [a.text && `“${a.text.text}”`, a.win && "Here the player wins and sees the score page."].filter(Boolean);
    if (said.length) toast(said.join("\n"));
    if (a.go) goTo(a.go); else { refresh(); showPano(); }
  }
  // The speech box's text and timing. It commits quietly, since people click straight on from typing.
  function textEditor(a) {
    const times = PNC.textTimes(a.text || {});
    const words = el("textarea", { value: a.text ? a.text.text : "", placeholder: "Nothing", rows: 2 });
    words.setAttribute("aria-label", "Text to show");
    const least = el("input", { type: "number", min: 0, step: "any", value: times.min });
    const most = el("input", { type: "number", min: 0, step: "any", value: times.max ?? "", placeholder: "never", title: "Leave empty to wait for a click" });
    least.setAttribute("aria-label", "Seconds before a click can dismiss the text");
    most.setAttribute("aria-label", "Seconds until the text goes away by itself");
    const row = el("div", { className: "times", hidden: !a.text },
      el("span", { textContent: "A click dismisses it after" }), least, el("span", { textContent: "s" }),
      el("span", { textContent: "It goes by itself after" }), most, el("span", { textContent: "s" }));
    const store = () => {
      const text = words.value.trim();
      times.min = Number.isFinite(least.valueAsNumber) ? Math.max(0, least.valueAsNumber) : PNC.TEXT_MIN;
      times.max = most.value === "" ? null : Math.max(times.min, most.valueAsNumber || 0);
      least.value = times.min;
      most.value = times.max ?? "";
      commit(() => {
        if (!text) { delete a.text; return; }
        a.text = { text };
        if (times.min !== PNC.TEXT_MIN) a.text.min = times.min;
        if (times.max !== PNC.TEXT_MAX) a.text.max = times.max;
      }, true);
    };
    words.oninput = () => { row.hidden = !words.value.trim(); };
    words.onchange = least.onchange = most.onchange = store;
    return [words, row];
  }
  // back: the parent, when these are a closeup's Back outcomes, which always lead there
  function outcomesEditor(n, zone, z, back) {
    const many = zone.actions.length > 1, out = [el("h3", { textContent: "When clicked" })];
    if (many) out.push(el("p", { textContent: "The first outcome whose conditions hold is the one that happens. If none hold, the zone is off and the player cannot click it." }));
    zone.actions.forEach((a, i) => {
      const then = el("select", { onchange: () => commit(() => {
        a.go = then.value === "win" ? null : then.value || null;
        if (then.value === "win") a.win = true; else delete a.win;
      }) }, el("option", { value: "", textContent: "Stay here" }),
      ...project.nodes.filter((k) => k !== n).map((k) => el("option", { value: k.id, textContent: "Go to " + k.name })),
      el("option", { value: "win", textContent: "Win the game" }));
      then.value = a.win ? "win" : a.go || "";
      const thenField = back ? el("p", { textContent: back.parent ? "Back out to " + back.parent.name : "Back out (no parent yet)" }) : then;
      out.push(el("div", { className: "outcome" + (z.now === a ? " now" : "") },
        el("div", { className: "outcome-head" },
          el("strong", { textContent: many ? `Outcome ${i + 1}` : "Outcome" }),
          z.now === a && el("span", { className: "tag final", textContent: "happens now" }),
          many && button("Move up", () => commit(() => { zone.actions.splice(i, 1); zone.actions.splice(i - 1, 0, a); }), { disabled: i === 0 }),
          many && button("×", () => commit(() => zone.actions.splice(i, 1)), { className: "remove", title: "Remove this outcome" })),
        el("div", { className: "sub", textContent: "If" }), testsEditor(a.when, "Always."),
        el("div", { className: "sub", textContent: "Change" }), changesEditor(a.set),
        el("div", { className: "sub", textContent: "Then" }), thenField,
        el("div", { className: "sub", textContent: "Say" }), ...textEditor(a),
        el("div", { className: "sub", textContent: "Sound and cursor" }),
        fileField("Sound", "sound", a.sound, (v) => setOptional(a, "sound", a.go || a.win ? v : v || undefined),
          { none: a.go || a.win ? "Silent" : "None",
            inherit: a.win ? `Winning (${assetLabel(project.winSound || "") || "none"})`
              : a.go ? `Footstep (${assetLabel(PNC.footstep(project, n.id, a.go)) || "none"})` : null }),
        fileField("Cursor", "image", a.cursor, (v) => setOptional(a, "cursor", v),
          { none: "Standard pointer", inherit: `Default (${assetLabel((project.cursors || {})[PNC.cursorKind(a)] || "") || "pointer"})` }),
        a.go && nodeById(a.go) && a.sound === undefined && el("div", { className: "sub", textContent: `Between ${n.name} and ${nodeById(a.go).name}, both ways` }),
        a.go && nodeById(a.go) && a.sound === undefined && footstepField(n, nodeById(a.go))));
    });
    out.push(el("div", { className: "buttons" },
      button("Add outcome", () => commit(() => zone.actions.push({ when: [], set: [], go: back ? (back.parent ? back.parent.id : null) : null }))),
      button("Try clicking it", () => perform(z), { disabled: !z.now, title: "Do what the player would get now, using the test state" })));
    return out;
  }
  // What the player sees of a closeup, as the tangents of half its width and height, for the editor's view
  function frameNow() {
    const ty = Math.tan(cam.fov / 2), tx = (ty * overlay.clientWidth) / overlay.clientHeight;
    return { yaw: cam.yaw, pitch: cam.pitch, half: Math.round(Math.max(tx, ty) * 1e4) / 1e4 };
  }
  function makeCloseup(n, on) {
    if (!on) {
      const plain = n.closeup.back.actions.length === 1 && !n.closeup.back.actions[0].when.length && !n.closeup.back.actions[0].set.length
        && n.closeup.back.actions[0].sound === undefined && !n.closeup.back.actions[0].text && n.closeup.back.actions[0].cursor === undefined;
      if (!plain && !confirm("Turning this back into an ordinary node removes the outcomes of its Back button. Continue?")) return refresh();
      if (selectedZone === BACK) selectedZone = null;
      return commit(() => { delete n.closeup; });
    }
    if (project.start && project.start.node === n.id) { toast("The game starts here, so it cannot be a closeup."); return refresh(); }
    const here = PNC.position(n);
    const options = project.nodes.filter((k) => k !== n && !within(k, n)).sort((a, b) => Math.hypot(...PNC.sub(PNC.position(a), here)) - Math.hypot(...PNC.sub(PNC.position(b), here)));
    if (!options.length) { toast("A closeup needs another node to back out to."); return refresh(); }
    const parent = options[0];
    commit(() => {
      n.closeup = { parent: parent.id, view: view === "node" ? frameNow() : { yaw: 0, pitch: 0, half: 0.6 }, margin: 0.15, scale: 2,
        back: { id: BACK, actions: [{ when: [], set: [], go: parent.id }] } };
      n.zones = n.zones.filter((z) => !(z.shape.toward === parent.id && z.actions.every((a) => !a.go || a.go === parent.id))); // Back does that
      addEntry(parent, n);
    });
  }
  function setParent(n, id) {
    commit(() => {
      const old = parentOf(n);
      n.closeup.parent = id;
      for (const a of n.closeup.back.actions) a.go = id;
      // the old parent's plain automatic zone in goes, and the new parent gets one
      if (old) old.zones = old.zones.filter((z) => !(z.shape.toward === n.id && z.actions.length === 1 && z.actions[0].go === n.id
        && !z.actions[0].when.length && !z.actions[0].set.length && !z.actions[0].text && z.actions[0].sound === undefined && z.actions[0].cursor === undefined));
      addEntry(nodeById(id), n);
    });
  }
  // The angle from the middle to the far edge of the margin, for telling whether the player's view fits
  const frameReach = (c) => Math.atan(PNC.viewHalf(c.view) * (1 + 2 * c.margin)) / DEG;
  function closeupFields(n) {
    const c = n.closeup, out = [];
    const options = project.nodes.filter((k) => k !== n && !within(k, n));
    const s = el("select", { onchange: () => setParent(n, s.value) }, ...options.map((k) => el("option", { value: k.id, textContent: k.name })));
    if (!options.some((k) => k.id === c.parent)) s.prepend(el("option", { value: c.parent || "", textContent: "None" }));
    s.value = c.parent || "";
    out.push(field("Backs out to", s),
      numberField("Margin (%)", 100 * c.margin, (v) => { c.margin = v / 100; }, { min: 5, max: 40, scrub: 0.5 }),
      numberField("Resolution", c.scale, (v) => { c.scale = v; }, { min: 0.25, max: 8, scrub: 0.05 }),
      el("p", { textContent: "Resolution is how many times more pixels per degree than an ordinary node has. The view keeps the direction you set and how wide its long side is, so any shape of window works. The picture is rendered square." }),
      el("div", { className: "buttons" },
        view === "node" ? button("Set view", () => commit(() => { c.view = frameNow(); }), { title: "Use what the window shows now as the frame the player sees" })
          : el("p", { textContent: "Look from the node to set its view." }),
        parentOf(n) && button("Move to the parent", () => commit(() => { Object.assign(n, { x: parentOf(n).x, y: parentOf(n).y, floor: parentOf(n).floor, eye: parentOf(n).eye }); }), { title: "Stand where the parent stands" })));
    if (frameReach(c) > 80) out.push(el("p", { className: "bad", textContent: "The frame and margin are very wide. A closeup should show a small part of the scene." }));
    return out;
  }
  function backPanel(n) {
    const back = n.closeup.back, parent = parentOf(n);
    return [
      button("Back to " + n.name, () => selectZone(null)),
      el("h2", { textContent: "Back button", style: "margin-top: 14px" }),
      el("p", { textContent: "The player backs out of the closeup with this button, or by pushing the view past the margin. The first outcome whose conditions hold happens." }),
      ...outcomesEditor(n, back, { now: PNC.outcome(back, testValues()) }, { parent }),
    ];
  }
  function zonePanel(n, zone) {
    const z = zonesOf(n).find((k) => k.id === zone.id), shape = zone.shape, drawn = n.zones.filter((k) => k.shape.polygon), place = drawn.indexOf(zone);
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
      ...outcomesEditor(n, zone, z),
      el("h3", { textContent: "Outline" }),
      el("p", { textContent: z.auto ? `Automatic: it surrounds ${z.to.name} and follows both nodes when they move. Changing it by hand stops that.`
        : shape.traced ? "Traced around " + shape.traced.join(", ") + "." : "Drawn by hand." }),
      z.auto && numberField("Size (%)", 100 * (shape.size || 1), (v) => { if (v === 100) delete shape.size; else shape.size = v / 100; }, { min: 20, max: 300, whole: true, scrub: 1 }),
      outdated(n, zone) && el("p", { className: "bad", textContent: "The node has moved since this was drawn. Check that it still lines up." }),
      el("div", { className: "buttons" },
        z.to && button("Go to " + z.to.name, () => goTo(z.to.id)),
        shape.traced && button("Trace again", retrace),
        outdated(n, zone) && button("It lines up", () => commit(() => { shape.eye = PNC.position(n); })),
        !z.auto && z.to && button("Make automatic", () => { corner = null; commit(() => { zone.shape = { toward: z.to.id }; }); })),
      !z.auto && el("p", { textContent: "Drag corners to move them, small dots to add corners, or the inside to move it all. Click a corner and press Delete to remove it." }),
      !z.auto && drawn.length > 1 && el("div", { className: "buttons" },
        button("Bring to front", () => restack(true), { disabled: place === drawn.length - 1 }),
        button("Send to back", () => restack(false), { disabled: place === 0 })),
      el("h3", {}), button("Delete zone", () => removeZone(zone), { className: "danger" }),
    ];
  }

  // ----- variables and rules
  function closePanels() {
    logicOpen = false;
    mediaAt = null;
    selectedVar = selectedRule = null;
    if (zoneTool === "pick") zoneTool = "select";
  }
  function addVariable() {
    let k = project.variables.length + 1;
    while (project.variables.some((v) => v.name === "Variable " + k)) k++;
    const v = { id: newId("v"), name: "Variable " + k, type: "bool", initial: false, score: false };
    selectedVar = v.id;
    commit(() => project.variables.push(v));
  }
  function addRule() {
    let k = project.rules.length + 1;
    while (project.rules.some((r) => r.name === "Rule " + k)) k++;
    const r = { id: newId("r"), name: "Rule " + k, objects: [], collections: [], when: [] };
    selectedRule = r.id;
    commit(() => project.rules.push(r));
  }
  function retype(v, type) {
    for (const k of ["min", "max", "values"]) delete v[k];
    v.type = type;
    if (type === "bool") v.initial = false;
    if (type === "int") Object.assign(v, { min: 0, max: 10, initial: 0 });
    if (type === "enum") {
      v.values = [{ id: newId("e"), name: "First" }, { id: newId("e"), name: "Second" }];
      v.initial = v.values[0].id;
    }
  }
  function logicPanel() {
    const out = [el("h2", { textContent: "Game logic" }), el("h3", { textContent: "Variables" })];
    for (const v of project.variables) out.push(el("div", { className: "row" },
      button(v.name, () => { selectedVar = v.id; refresh(); }, { className: "name" }),
      el("span", { className: "tag", textContent: "starts as " + (v.type === "bool" ? String(v.initial) : PNC.showValue(v, v.initial)) })));
    if (!project.variables.length) out.push(el("p", { textContent: "None yet. Variables hold the state of the game, such as whether the player has found something." }));
    out.push(el("div", { className: "buttons" }, button("Add variable", addVariable)));
    out.push(el("h3", { textContent: "Visibility rules" }));
    for (const r of project.rules) {
      const n = project.nodes.filter((k) => k.plan && k.plan.lit.includes(r.id)).length;
      out.push(el("div", { className: "row" }, button(r.name, () => { selectedRule = r.id; refresh(); }, { className: "name" }),
        el("span", { className: "tag", textContent: n === 1 ? "1 node" : n + " nodes" })));
    }
    if (!project.rules.length) out.push(el("p", { textContent: "None yet. A rule shows or hides objects depending on variables, for example hiding something once the player has picked it up." }));
    out.push(el("div", { className: "buttons" }, button("Add rule", addRule)));
    out.push(el("h3", { textContent: "Ending" }),
      textField("Title", project.ending, (v) => { project.ending = v; }),
      ...screenFields("endScreen"),
      el("p", { textContent: "When the player wins they see the title, the hero image and line of text if any, their time, and the variables marked for the score page." }));
    out.push(...checksSection());
    return out;
  }
  // A hero image and a line of text for the start or the end page
  function screenFields(key) {
    const s = project[key] || {};
    const set = (name, value) => {
      const next = { ...(project[key] || {}) };
      if (value) next[name] = value; else delete next[name];
      if (Object.keys(next).length) project[key] = next; else delete project[key];
    };
    return [
      fileField("Hero image", "image", s.image || "", (v) => set("image", v), { none: "None" }),
      el("label", { className: "above", textContent: "Line of text" }),
      el("input", { value: s.text || "", title: "Shown under the hero image", onchange: (e) => commit(() => set("text", e.target.value.trim())) }),
    ];
  }
  function varPanel(v) {
    const used = usesOf((t) => t.v === v.id);
    const type = el("select", { disabled: used.length > 0, onchange: () => commit(() => retype(v, type.value)) },
      ...Object.entries(TYPE_NAMES).map(([k, l]) => el("option", { value: k, textContent: l })));
    type.value = v.type;
    const out = [
      button("Back to game logic", () => { selectedVar = null; refresh(); }),
      el("h2", { textContent: v.name, style: "margin-top: 14px" }),
      textField("Name", v.name, (x) => { v.name = x; }),
      field("Type", type),
      used.length > 0 && el("p", { textContent: "The type cannot change while the variable is in use." }),
    ];
    if (v.type === "int") out.push(
      numberField("Lowest", v.min, (x) => { v.min = x; v.max = Math.max(v.max, x); v.initial = clampTo(v, v.initial); }, { whole: true }),
      numberField("Highest", v.max, (x) => { v.max = x; v.min = Math.min(v.min, x); v.initial = clampTo(v, v.initial); }, { whole: true }));
    if (v.type === "enum") {
      out.push(el("h3", { textContent: "Values" }));
      v.values.forEach((k, i) => {
        const inUse = usesOf((t) => t.v === v.id && t.x === k.id).length > 0;
        out.push(el("div", { className: "row" },
          el("input", { value: k.name, className: "name", "aria-label": "Value name", onchange: (e) => {
            const x = e.target.value.trim();
            if (x) commit(() => { k.name = x; }); else e.target.value = k.name;
          } }),
          button("×", () => commit(() => { v.values.splice(i, 1); if (v.initial === k.id) v.initial = v.values[0].id; }),
            { className: "remove", disabled: inUse || v.values.length < 2, title: inUse ? "This value is in use" : "Remove this value" })));
      });
      out.push(el("div", { className: "buttons" }, button("Add value", () => commit(() => v.values.push({ id: newId("e"), name: "Value " + (v.values.length + 1) })))));
    }
    out.push(
      field("Starts as", valueInput(v, v.initial, (x) => commit(() => { v.initial = clampTo(v, x); }))),
      el("label", { className: "check" }, el("input", { type: "checkbox", checked: !!v.score, onchange: (e) => commit(() => { v.score = e.target.checked; }) }), "Show on the score page"),
      hudCheck(v, "Show in the top right corner while playing"),
      el("h3", { textContent: "Used by" }),
      ...(used.length ? used.map((u) => el("p", { textContent: u })) : [el("p", { textContent: "Nothing yet." })]),
      el("h3", {}),
      button("Delete variable", () => { selectedVar = null; commit(() => { project.variables = project.variables.filter((k) => k !== v); }); },
        { className: "danger", disabled: used.length > 0, title: used.length ? "Remove its uses first" : "" }));
    return out;
  }
  const outlines = new Map();
  function outlineOf(name) {
    const eye = PNC.position(current()), key = [sceneName, ...eye, name].join();
    if (!outlines.has(key)) { if (outlines.size > 500) outlines.clear(); outlines.set(key, scene && scene.outline([name], eye)); }
    return outlines.get(key);
  }
  function rulePanel(r) {
    const picking = zoneTool === "pick", out = [
      button("Back to game logic", () => { selectedRule = null; if (picking) zoneTool = "select"; refresh(); }),
      el("h2", { textContent: r.name, style: "margin-top: 14px" }),
      textField("Name", r.name, (x) => { r.name = x; }),
      el("h3", { textContent: "Objects" }),
    ];
    const item = (text, remove) => el("div", { className: "row" }, el("span", { className: "name", textContent: text, title: text }), button("×", remove, { className: "remove", title: "Remove" }));
    for (const name of r.objects) out.push(item(name, () => commit(() => { r.objects = r.objects.filter((k) => k !== name); })));
    for (const c of r.collections) out.push(item("Collection: " + c, () => commit(() => { r.collections = r.collections.filter((k) => k !== c); })));
    if (!r.objects.length && !r.collections.length) out.push(el("p", { textContent: "None yet." }));
    const add = scene && scene.collections.length > 0 && el("select", { onchange: () => commit(() => { r.collections.push(add.value); }) },
      el("option", { value: "", textContent: "Add a collection" }),
      ...scene.collections.filter((c) => !r.collections.includes(c)).map((c) => el("option", { value: c, textContent: c })));
    const byName = el("input", { placeholder: "Type an object's name", spellcheck: false, onchange: () => {
      const name = byName.value.trim();
      if (!name) return;
      if (scene && !scene.objects.some((o) => o.name === name)) return toast(`The scene has no object called "${name}".`);
      if (!r.objects.includes(name)) commit(() => { r.objects = [...r.objects, name]; });
    } });
    byName.setAttribute("list", "object-names");
    out.push(field("Add by name", byName));
    out.push(el("div", { className: "buttons" },
      button(picking ? "Stop picking" : "Pick objects", () => {
        if (view !== "node") setView("node");
        setZoneTool(picking ? "select" : "pick");
      }), add),
      picking && el("p", { textContent: "Click objects in the view to add them. While picking, objects already in this rule are left out of the view and outlined in green, so you can reach what is behind or inside them." }));
    out.push(el("h3", { textContent: "Shown when" }),
      testsEditor(r.when, "Always shown. Add a condition to hide the objects at other times."),
      el("h3", { textContent: "Nodes that need a render for each case" }));
    const seen = project.nodes.filter((k) => k.plan && k.plan.lit.includes(r.id));
    for (const k of seen) out.push(el("div", { className: "row" },
      button(k.name, () => (view === "node" ? goTo(k.id) : ((selected = k.id), refresh())), { className: "name" }),
      el("span", { className: "tag", textContent: (k.show || {})[r.id] === "vary" ? "set by hand" : "sees it" })));
    if (!seen.length) out.push(el("p", { textContent: "None. No node can see these objects." }));
    out.push(el("h3", {}), button("Delete rule", () => {
      selectedRule = null;
      if (picking) zoneTool = "select";
      commit(() => {
        project.rules = project.rules.filter((k) => k !== r);
        for (const n of project.nodes) if (n.show) { delete n.show[r.id]; if (!Object.keys(n.show).length) delete n.show; }
      });
    }, { className: "danger" }));
    return out;
  }

  // ----- nodes
  function visibilitySection(n) {
    if (!project.rules.length) return [];
    const out = [el("h3", { textContent: "Visibility rules here" }),
      el("p", { textContent: "Rules for objects this node can see get a render for each case. Mark one by hand for shadows or reflections, or to ignore a distant change." })];
    for (const r of project.rules) {
      const auto = { ...n, show: undefined }, seen = modeAt(auto, r) === "vary";
      const s = el("select", { "aria-label": r.name, onchange: () => commit(() => {
        n.show = n.show || {};
        if (s.value === "auto") delete n.show[r.id]; else n.show[r.id] = s.value;
        if (!Object.keys(n.show).length) delete n.show;
      }) },
      el("option", { value: "auto", textContent: seen ? "Seen: a render for each case" : "Not seen: ignored" }),
      el("option", { value: "vary", textContent: "A render for each case" }),
      el("option", { value: "shown", textContent: "Always shown here" }),
      el("option", { value: "hidden", textContent: "Always hidden here" }));
      s.value = (n.show || {})[r.id] || "auto";
      out.push(field(r.name, s));
    }
    return out;
  }
  function testStateSection() {
    if (!project.variables.length) return [];
    const state = testValues(), set = (v, x) => { testState[v.id] = clampTo(v, x); refresh(); showPano(); };
    return [el("h3", { textContent: "Test state" }),
      el("p", { textContent: "Variable values for trying things out here. Double-click a zone to click it as the player would. Not saved." }),
      ...project.variables.map((v) => field(v.name, valueInput(v, state[v.id], (x) => set(v, x)))),
      el("div", { className: "buttons" }, button("Reset to the start", () => { testState = PNC.initialState(project.variables); refresh(); showPano(); }))];
  }
  function rendersSection(n) {
    const busy = job.state === "running", views = viewsOf(n), now = view === "node" && viewNow(n);
    const out = [el("h3", { textContent: views.length > 1 ? `Renders (${views.length})` : "Render" })];
    if (views.length > 1) for (const v of views) out.push(el("div", { className: "row" },
      el("span", { className: "name", textContent: v.label + (v === now ? " (showing)" : ""), title: v.label }),
      el("span", { className: "tag" + (v.final ? " final" : ""), textContent: v.final ? "final" : v.draft ? "draft" : "not rendered" })));
    for (const q of ["draft", "final"]) {
      const m = missing(n, q);
      out.push(el("div", { className: "row" },
        el("span", { className: "name", textContent: q === "draft" ? "Draft" : "Final" }),
        m ? button(m > 1 ? `Render ${m}` : "Render", () => render(q, [n.id]), { disabled: busy }) : el("span", { className: "tag final", textContent: "up to date" })));
    }
    return out;
  }
  // Focal blur settings: the game's defaults (target is the project) or one node's overrides (target is the node)
  function focusFields(target, node) {
    const base = PNC.focusOf(project, null), eff = PNC.focusOf(project, node), own = (node && node.focus) || {};
    const set = (key, value) => commit(() => {
      const next = { ...target.focus };
      if (value === undefined) delete next[key]; else next[key] = value;
      if (Object.keys(next).length) target.focus = next; else delete target.focus;
    });
    const out = [];
    if (node) {
      const s = el("select", { onchange: () => set("on", s.value === "" ? undefined : s.value === "on") },
        el("option", { value: "", textContent: `Game's (${base.on ? "on" : "off"})` }), el("option", { value: "on", textContent: "On" }), el("option", { value: "off", textContent: "Off" }));
      s.value = own.on === undefined ? "" : own.on ? "on" : "off";
      out.push(field("Focal blur", s));
    } else {
      out.push(el("label", { className: "check" }, el("input", { type: "checkbox", checked: base.on, onchange: (e) => set("on", e.target.checked) }), "Focal blur on"));
    }
    out.push(
      numberField("Focal distance", eff.distance, (v) => set("distance", v), { min: 0.01, scrub: 0.05 }),
      numberField("F-stop", eff.fstop, (v) => set("fstop", v), { min: 0.01, scrub: 0.01 }));
    if (node && Object.keys(own).length) out.push(button("Use the game's settings", () => commit(() => { delete node.focus; })));
    return out;
  }
  function nodePanel(n) {
    const isStart = project.start && project.start.node === n.id;
    const out = [
      el("h2", { textContent: n.name }),
      textField("Name", n.name, (v) => { n.name = v; }),
      numberField("X", n.x, (v) => { n.x = v; }, { scrub: 0.02 }),
      numberField("Y", n.y, (v) => { n.y = v; }, { scrub: 0.02 }),
      numberField("Floor height", n.floor, (v) => { n.floor = v; }, { scrub: 0.02 }),
      numberField("Eye height", n.eye, (v) => { n.eye = v; }, { min: 0.01, scrub: 0.01 }),
      el("label", { className: "check" }, el("input", { type: "checkbox", checked: !!n.closeup, onchange: (e) => makeCloseup(n, e.target.checked) }), "Make closeup"),
      ...(n.closeup ? closeupFields(n) : []),
      el("div", { className: "buttons" },
        view === "map" && button("Look from here", () => setView("node")),
        !isStart && !n.closeup && button("Start the game here", () => commit(() => { project.start = { node: n.id, yaw: view === "node" ? cam.yaw : 0, pitch: view === "node" ? cam.pitch : 0 }; })),
        isStart && view === "node" && button("Start facing this way", () => { commit(() => { project.start = { node: n.id, yaw: cam.yaw, pitch: cam.pitch }; }); toast("The game will start facing this way."); })),
      isStart && el("p", { textContent: "The game starts here." }),
      el("h3", { textContent: "Focal blur" }),
      ...focusFields(n, n),
    ];
    if (view === "node") {
      out.push(el("div", { className: "buttons" },
        button(zoneTool === "focus" ? "Cancel" : "Pick focus object", () => setZoneTool(zoneTool === "focus" ? "select" : "focus"), { title: "Click an object in the view to focus on it" }),
        button(focusPreview ? "Hide distance" : "Preview distance", () => { focusPreview = !focusPreview; refresh(); }, { ariaPressed: String(focusPreview), title: "Show a red wireframe sphere at the focal distance: what it touches is in focus" })));
      out.push(el("h3", { textContent: "Click zones" }));
      if (n.closeup) out.push(el("div", { className: "row" }, button("< Back", () => selectZone(BACK), { className: "name", title: "Edit what the Back button does" }),
        !PNC.outcome(n.closeup.back, testValues()) && el("span", { className: "tag", textContent: "off now" })));
      for (const z of zonesOf(n)) out.push(el("div", { className: "row" },
        button(z.name, () => selectZone(z.id, true), { className: "name", title: "Show and edit this zone" }), ...zoneTags(n, z)));
      if (!n.zones.length && !n.closeup) out.push(el("p", { textContent: "None yet. Choose Draw zone or Trace object above." }));
      out.push(...testStateSection());
    } else {
      out.push(el("h3", { textContent: "Connections" }));
      const to = [...new Set(n.zones.flatMap(goesTo))].map(nodeById);
      for (const b of to) out.push(el("div", { className: "row" },
        button(b.name, () => { selected = b.id; refresh(); }, { className: "name", title: "Select " + b.name }),
        !leads(b, n) && el("span", { className: "tag", textContent: "one way" }),
        isBlocked(n, b) && el("span", { className: "tag bad", textContent: "blocked", title: "Something solid is between these nodes" }),
        button("Remove", () => disconnect(n, b), { title: "Remove every zone leading between these two nodes" })),
      footstepField(n, b));
      if (!to.length) out.push(el("p", { textContent: "None yet. Choose Connect and click two nodes." }));
    }
    out.push(...musicSection(n), ...visibilitySection(n), ...rendersSection(n));
    out.push(el("h3", {}), button("Delete node", () => removeNode(n), { className: "danger" }));
    return out;
  }

  // ----- media: HUD, cursors, sound and music
  const DEFAULT = "*"; // in a file menu: not set, so the default applies
  function setOptional(object, key, value) {
    if (value === undefined) delete object[key]; else object[key] = value;
  }
  function setFootstep(a, b, sound) {
    const others = (project.footsteps || []).filter((k) => !(k.between.includes(a.id) && k.between.includes(b.id)));
    if (sound !== undefined) others.push({ between: [a.id, b.id], sound });
    if (others.length) project.footsteps = others; else delete project.footsteps;
  }
  const assetInfo = (name) => (status.assets || []).find((k) => k.name === name) || null;
  const assetLabel = (name) => (assetInfo(name) || {}).title || name;
  const OLD_HELPER = "The helper is from an older version. Close its Terminal window and start it again.";
  const oldHelper = () => !(status.helper >= 5); // HELPER_VERSION in server.py
  function assetUrl(name) {
    const info = assetInfo(name);
    return info && `/assets/${name.split("/").map(encodeURIComponent).join("/")}?v=${info.time}-${info.bytes}`;
  }

  const speaker = new PNC.Sound(async (name) => {
    const url = assetUrl(name), r = url && (await fetch(url));
    if (!r || !r.ok) throw new Error("The file is missing.");
    return r.arrayBuffer();
  });
  let auditioning = null; // the play button that is now a stop button
  function stopAudition() {
    speaker.stop();
    if (auditioning) auditioning.file = null;
    auditioning = null;
    document.querySelectorAll("button.play").forEach((b) => { b.textContent = "▶"; });
  }
  async function audition(file, play) {
    const stopping = auditioning && auditioning.file === file;
    stopAudition();
    if (stopping) return;
    const run = (auditioning = { file });
    play.textContent = "■";
    speaker.wake();
    const started = await speaker.play(file, () => { if (auditioning === run) stopAudition(); });
    if (!started && auditioning === run) {
      stopAudition();
      toast(`${assetLabel(file)} could not be played.`);
    }
  }

  // Ask for files and copy them into the game's assets folder. then(name) is told about the first.
  function importFiles(kind, then) {
    const input = $("import-file"), asked = project;
    const types = { image: ".png,.jpg,.jpeg,.gif,.webp", sound: ".wav,.mp3" };
    input.accept = types[kind] || `${types.image},${types.sound}`;
    input.multiple = !then;
    input.value = "";
    input.onchange = guard(async () => {
      if (oldHelper()) throw new Error(OLD_HELPER);
      const files = [...input.files], names = [];
      if (!files.length) return;
      const right = { image: PNC.IMAGE_FILE, sound: PNC.AUDIO_FILE }[kind];
      for (const file of files) {
        if (right && !right.test(file.name)) throw new Error(kind === "image" ? "Choose a PNG, JPEG, GIF or WebP image." : "Choose a WAV or MP3 file.");
        if (!PNC.IMAGE_FILE.test(file.name) && !PNC.AUDIO_FILE.test(file.name)) throw new Error(`${file.name}: choose PNG, JPEG, GIF, WebP, WAV or MP3 files.`);
      }
      const imported = await PNC.askAttribution($("attribution"), {
        heading: files.length > 1 ? `Import ${files.length} files` : "Import a file", action: "Import",
        items: files.map((file) => ({ name: file.name })),
        save: async (answers) => {
          names.length = 0; // this may be another go after an error
          for (const [i, file] of files.entries()) {
            const query = "asset?name=" + encodeURIComponent(file.name) + (answers[i] ? "&attribution=" + encodeURIComponent(JSON.stringify(answers[i])) : "");
            names.push((await api(query, file)).name);
          }
        },
      });
      await loadStatus(); // even if cancelled: some may have arrived before an error
      if (!imported) return;
      if (then && asked === project) then(names[0]); // not if an undo replaced what it was for
      else toast(`Imported ${names.join(", ")}.`);
    });
    input.click();
  }

  // A menu of the files in assets, with Import. set gets a name, "" for none, or undefined for the default.
  function fileField(text, kind, value, set, { none = "None", inherit = null } = {}) {
    const fits = kind === "image" ? PNC.IMAGE_FILE : PNC.AUDIO_FILE;
    const files = (status.assets || []).filter((k) => fits.test(k.name));
    const option = (k, label) => el("option", { value: k, textContent: label });
    const group = (label, list) => list.length > 0 && el("optgroup", { label }, ...list.map((k) => option(k.name, assetLabel(k.name))));
    const s = el("select", { onchange: () => commit(() => set(s.value === DEFAULT ? undefined : s.value)) },
      inherit && option(DEFAULT, inherit), option("", none),
      value && !assetInfo(value) && option(value, value + " (missing)"),
      group("This game's files", files.filter((k) => !k.kind)),
      ...["Music", "Sounds", "Images"].map((kind) => group("Included " + kind.toLowerCase(),
        files.filter((k) => k.kind === kind).sort((a, b) => a.title.localeCompare(b.title)))));
    s.value = value === undefined && inherit ? DEFAULT : value || "";
    s.title = value ? assetLabel(value) : "";
    const row = field(text, s);
    row.classList.add("file");
    row.append(button("+", () => importFiles(kind, (name) => commit(() => set(name))), { title: "Import a file", ariaLabel: "Import a file" }));
    if (kind === "sound" && value && assetInfo(value)) {
      const play = button(auditioning && auditioning.file === value ? "■" : "▶", () => audition(value, play), { className: "play", title: "Play or stop", ariaLabel: "Play or stop " + assetLabel(value) });
      row.append(play);
    }
    return row;
  }
  function footstepField(a, b) {
    const own = PNC.connection(project, a.id, b.id);
    return fileField("Footstep", "sound", own ? own.sound : undefined, (v) => setFootstep(a, b, v),
      { none: "Silent", inherit: a.closeup || b.closeup ? "Silent (into or out of a closeup)" : `Game's (${assetLabel(project.footstep || "") || "none"})` });
  }
  function hudCheck(v, text) {
    return el("label", { className: "check" }, el("input", { type: "checkbox", checked: !!v.hud,
      onchange: (e) => commit(() => { if (e.target.checked) v.hud = true; else delete v.hud; }) }), text);
  }

  const editAttribution = guard(async (file) => {
    if (oldHelper()) throw new Error(OLD_HELPER);
    const saved = await PNC.askAttribution($("attribution"), {
      heading: "Attribution", action: "Save", items: [file],
      save: async ([answer]) => {
        // unchanged if it was not credited and still isn't
        if (answer || (file.about && file.about.credited)) await api("attribution", { name: file.name, attribution: answer });
      },
    });
    if (saved) await loadStatus();
  });
  function attributionSection() {
    const own = (status.assets || []).filter((k) => !k.kind), lost = status.lostCredits || [];
    if (!own.length && !lost.length) return [];
    const out = [el("h3", { textContent: "Attribution for this game's files" }),
      el("p", { textContent: "Who the credits name for the files you imported or copied in." })];
    for (const file of own) {
      const who = file.about && file.about.credited ? file.about.author || "credited" : "";
      out.push(el("div", { className: "row" },
        button(file.name, () => editAttribution(file), { className: "name", title: "Set the attribution for " + file.name }),
        el("span", { className: "tag credited", textContent: who || "not credited", title: who })));
    }
    for (const name of lost) out.push(el("div", { className: "row" },
      el("span", { className: "name", textContent: name, title: name }),
      el("span", { className: "tag bad", textContent: "file missing" }),
      button("Forget", guard(async () => {
        await api("attribution", { name, attribution: null });
        await loadStatus();
      }), { title: "Delete this missing file's attribution" })));
    return out;
  }

  const editAuxiliaryCredit = guard(async (credit) => {
    if (oldHelper()) throw new Error(OLD_HELPER);
    await PNC.askAttribution($("attribution"), {
      heading: credit ? "Edit credit" : "Add credit", action: "Save", auxiliary: true,
      items: [{ about: credit }],
      save: ([answer]) => commit(() => {
        if (credit) Object.assign(credit, answer);
        else project.auxiliaryCredits = [...(project.auxiliaryCredits || []), answer];
      }),
    });
  });
  function auxiliaryCreditsSection() {
    const out = [el("h3", { textContent: "Additional credits" }),
      el("p", { textContent: "Credit works that are not separate files here, such as models or textures in the Blender scene." })];
    for (const credit of project.auxiliaryCredits || []) {
      const label = credit.title + " – " + credit.author;
      out.push(el("div", { className: "row" },
        button(label, () => editAuxiliaryCredit(credit), { className: "name", title: "Edit " + label }),
        el("span", { className: "tag", textContent: credit.heading }),
        button("×", () => commit(() => {
          const list = project.auxiliaryCredits.filter((k) => k !== credit);
          setOptional(project, "auxiliaryCredits", list.length ? list : undefined);
        }), { className: "remove", title: "Remove this credit", ariaLabel: "Remove " + label })));
    }
    out.push(el("div", { className: "buttons" }, button("Add credit", () => editAuxiliaryCredit())));
    return out;
  }

  function openMedia(at) {
    closePanels();
    mediaAt = at;
    refresh();
  }
  function musicSection(n) {
    const s = el("select", { onchange: () => {
      if (s.value === "new") return addArea(n);
      commit(() => setOptional(n, "music", s.value || undefined));
    } },
    el("option", { value: "", textContent: n.closeup ? "Carry on from the parent" : "The game's music" }),
    el("option", { value: "none", textContent: "No music" }),
    ...(project.areas || []).map((k) => el("option", { value: k.id, textContent: k.name })),
    el("option", { value: "new", textContent: "New area" }));
    const area = areaById(n.music);
    s.value = n.music === "none" ? "none" : area ? area.id : "";
    const now = PNC.musicFor(project, { music: musicOf(n) }, testValues());
    return [el("h3", { textContent: "Music" }), field("Plays here", s),
      now && el("p", { textContent: `In the test state: ${assetLabel(now)}` }),
      area && el("div", { className: "buttons" }, button("Edit " + area.name, () => openMedia({ area: area.id })))];
  }
  function addArea(node) {
    const list = project.areas || [];
    let k = list.length + 1;
    while (list.some((a) => a.name === "Area " + k)) k++;
    const area = { id: newId("a"), name: "Area " + k, tracks: [] };
    closePanels();
    mediaAt = { area: area.id };
    commit(() => {
      project.areas = [...list, area];
      if (node) node.music = area.id;
    });
  }
  // tracks is the list to show, store puts it in the project when it gains its first
  function tracksEditor(tracks, store) {
    const out = [], playing = tracks.find((t) => PNC.holds(t.when, testValues()));
    if (!tracks.length) out.push(el("p", { textContent: "No tracks, so no music." }));
    if (tracks.length > 1) out.push(el("p", { textContent: "The first track whose conditions hold plays. If none hold, there is no music." }));
    tracks.forEach((t, i) => {
      const never = tracks.slice(0, i).some((k) => !k.when.length);
      out.push(el("div", { className: "outcome" + (t === playing ? " now" : "") },
        el("div", { className: "outcome-head" },
          el("strong", { textContent: "Track " + (i + 1) }),
          t === playing && el("span", { className: "tag final", textContent: "plays now" }),
          never && el("span", { className: "tag bad", textContent: "never plays", title: "A track above it has no conditions, so that one always plays" }),
          tracks.length > 1 && button("Move up", () => commit(() => { tracks.splice(i, 1); tracks.splice(i - 1, 0, t); }), { disabled: i === 0 }),
          button("×", () => commit(() => tracks.splice(i, 1)), { className: "remove", title: "Remove this track" })),
        fileField("File", "sound", t.file, (v) => { t.file = v; }, { none: "Silence" }),
        el("div", { className: "sub", textContent: "Plays when" }), testsEditor(t.when, "Always.")));
    });
    out.push(el("div", { className: "buttons" }, button("Add track", () => commit(() => {
      tracks.push({ id: newId("m"), file: "", when: [] });
      store(tracks);
    }))));
    return out;
  }

  const cursorCache = new Map(); // address and click point -> Promise of CSS cursor values
  function cursorPreview(name) {
    const url = assetUrl(name);
    if (!url) return el("p", { className: "bad", textContent: name + " is missing." });
    const spot = (project.hotspots || {})[name] || [0.5, 0.5], key = url + spot;
    if (!cursorCache.has(key)) cursorCache.set(key, fetch(url).then(blobOf).then(PNC.still).then((image) => PNC.cursorStyles(image, spot)).catch(() => null));
    const tryIt = el("span", { className: "try", textContent: "Hover to try", title: assetLabel(name) });
    cursorCache.get(key).then((styles) => PNC.setCursor(tryIt, styles));
    const dot = el("i", {});
    dot.style.left = spot[0] * 100 + "%";
    dot.style.top = spot[1] * 100 + "%";
    const box = el("div", { className: "spot", title: "Click to set the point that does the clicking", onclick: (e) => {
      const r = box.getBoundingClientRect(), part = (v) => Math.round(PNC.clamp(v, 0, 1) * 1000) / 1000;
      const at = [part((e.clientX - r.left) / r.width), part((e.clientY - r.top) / r.height)];
      commit(() => { project.hotspots = { ...project.hotspots, [name]: at }; });
    } }, el("img", { src: url, alt: name }), dot);
    return el("div", { className: "hotspot" }, box, tryIt);
  }

  function mediaPanel() {
    const state = testValues(), hud = project.hud || [], out = [el("h2", { textContent: "Media" }),
      oldHelper() && el("p", { className: "bad", textContent: OLD_HELPER }),
      ...(status.assetProblems || []).map((text) => el("p", { className: "bad", textContent: text })),
      el("p", { textContent: "Every game can use the included files. A game's own go in its assets folder: import them, or copy them in and come back to this window." }),
      el("div", { className: "buttons" }, button("Import files", () => importFiles()))];

    out.push(el("h3", { textContent: "HUD icons, top left" }));
    hud.forEach((k, i) => {
      const move = (by) => commit(() => { hud.splice(i, 1); hud.splice(i + by, 0, k); }), url = k.image && assetUrl(k.image);
      out.push(el("div", { className: "row" },
        url && el("img", { className: "thumb", src: url, alt: "" }),
        button(k.name, () => openMedia({ icon: k.id }), { className: "name" }),
        !url && el("span", { className: "tag bad", textContent: k.image ? "missing" : "no image" }),
        button("↑", () => move(-1), { className: "step", disabled: i === 0, title: "Move earlier" }),
        button("↓", () => move(1), { className: "step", disabled: i === hud.length - 1, title: "Move later" })));
    });
    if (!hud.length) out.push(el("p", { textContent: "None yet. Icons can come and go with variables, for example things the player has picked up." }));
    out.push(el("div", { className: "buttons" }, button("Add icon", () => {
      let n = hud.length + 1;
      while (hud.some((k) => k.name === "Icon " + n)) n++;
      const icon = { id: newId("h"), name: "Icon " + n, image: "", when: [] };
      mediaAt = { icon: icon.id };
      commit(() => { project.hud = [...hud, icon]; });
    })));
    if (hud.length) out.push(numberField("Icon height", project.hudSize || PNC.HUD_SIZE,
      (v) => setOptional(project, "hudSize", v === PNC.HUD_SIZE ? undefined : v), { min: 12, max: 256, whole: true }));
    out.push(el("h3", { textContent: "HUD variables, top right" }),
      ...project.variables.map((v) => hudCheck(v, v.name)),
      !project.variables.length && el("p", { textContent: "There are no variables yet. Add them under Logic." }));
    if (hud.length || project.variables.some((v) => v.hud)) {
      const icons = el("div", {}), values = el("dl", {});
      PNC.fillHud(icons, values, project, state, assetUrl);
      out.push(el("h3", { textContent: "HUD in the test state" }), el("div", { className: "hud-preview" }, icons, values));
    }

    out.push(el("h3", { textContent: "Footsteps" }),
      fileField("Every move", "sound", project.footstep, (v) => setOptional(project, "footstep", v || undefined)),
      el("p", { textContent: "To change it for one connection, select a node in the overhead view, or a zone that leads there. A zone's own sound replaces it." }));
    for (const k of project.footsteps || []) {
      const [a, b] = k.between.map(nodeById);
      if (a && b) out.push(el("p", { textContent: `${a.name} and ${b.name}` }), footstepField(a, b));
    }
    out.push(el("h3", { textContent: "Winning" }),
      fileField("Every win", "sound", project.winSound, (v) => setOptional(project, "winSound", v || undefined)),
      el("p", { textContent: "A winning zone's own sound replaces it." }));

    out.push(el("h3", { textContent: "Music" }), ...tracksEditor(project.music || [], (list) => { project.music = list; }));
    out.push(el("h3", { textContent: "Areas with other music" }));
    for (const k of project.areas || []) {
      const n = project.nodes.filter((node) => node.music === k.id).length;
      out.push(el("div", { className: "row" }, button(k.name, () => openMedia({ area: k.id }), { className: "name" }),
        el("span", { className: "tag", textContent: n === 1 ? "1 node" : n + " nodes" })));
    }
    out.push(el("div", { className: "buttons" }, button("Add area", () => addArea())));

    out.push(el("h3", { textContent: "Cursors over zones" }));
    for (const [kind, text] of [["go", "Going"], ["act", "Staying"], ["win", "Winning"]]) {
      out.push(fileField(text, "image", (project.cursors || {})[kind], (v) => {
        const next = { ...project.cursors };
        setOptional(next, kind, v || undefined);
        setOptional(project, "cursors", Object.keys(next).length ? next : undefined);
      }, { none: "Standard pointer" }));
    }
    out.push(el("p", { textContent: "An outcome can have its own cursor instead. Images bigger than 32 pixels are shown at 32." }));
    const cursors = PNC.cursorFiles(project, project.nodes);
    if (cursors.length) out.push(el("p", { textContent: "Click each image at the point that should do the clicking." }));
    for (const name of cursors) out.push(cursorPreview(name));
    out.push(...attributionSection(), ...auxiliaryCreditsSection());
    return out;
  }
  function iconPanel(k) {
    const url = k.image && assetUrl(k.image);
    return [
      button("Back to media", () => openMedia({})),
      el("h2", { textContent: k.name, style: "margin-top: 14px" }),
      textField("Name", k.name, (v) => { k.name = v; }),
      fileField("Image", "image", k.image, (v) => { k.image = v; }),
      url && el("div", { className: "hud-preview" }, el("img", { src: url, alt: k.name, style: `--size: ${project.hudSize || PNC.HUD_SIZE}px` })),
      el("h3", { textContent: "Shown when" }),
      testsEditor(k.when, "Always shown. Add a condition to hide it at other times."),
      el("h3", {}),
      button("Delete icon", () => { mediaAt = {}; commit(() => { project.hud = project.hud.filter((i) => i !== k); }); }, { className: "danger" }),
    ];
  }
  function areaPanel(area) {
    const inArea = project.nodes.filter((n) => n.music === area.id);
    return [
      button("Back to media", () => openMedia({})),
      el("h2", { textContent: area.name, style: "margin-top: 14px" }),
      textField("Name", area.name, (v) => { area.name = v; }),
      el("p", { textContent: "In these nodes this music replaces the game's. A track that is in both plays on without a break." }),
      ...tracksEditor(area.tracks, () => {}),
      el("h3", { textContent: "Nodes in this area" }),
      ...project.nodes.map((n) => el("div", { className: "row" },
        el("label", { className: "check" }, el("input", { type: "checkbox", checked: inArea.includes(n),
          onchange: (e) => commit(() => setOptional(n, "music", e.target.checked ? area.id : undefined)) }), n.name),
        n.music && n.music !== area.id && el("span", { className: "tag",
          textContent: n.music === "none" ? "no music" : (areaById(n.music) || {}).name || "" }))),
      el("h3", {}),
      button("Delete area", () => {
        mediaAt = {};
        commit(() => {
          project.areas = project.areas.filter((k) => k !== area);
          for (const n of inArea) delete n.music;
        });
      }, { className: "danger" }),
    ];
  }

  function projectPanel() {
    const busy = job.state === "running";
    const out = [
      el("h2", { textContent: "Project" }),
      textField("Title", project.title, (v) => { project.title = v; }),
      el("h3", { textContent: "Start page" }),
      ...screenFields("startScreen"),
      el("label", { className: "above", htmlFor: "credits-statement", textContent: "Credits statement" }),
      el("input", { id: "credits-statement", value: project.creditsStatement || "",
        placeholder: `Copyright © ${new Date().getFullYear()} Your Name`, title: "The first line of the credits on the start and score pages",
        onchange: (e) => commit(() => setOptional(project, "creditsStatement", e.target.value.trim() || undefined), true) }),
      field("Rendering scene file", (() => {
        const s = el("select", { onchange: () => commit(() => { project.blend = s.value; }) });
        if (!status.blends.includes(project.blend)) s.append(el("option", { value: project.blend, textContent: project.blend || "None" }));
        for (const b of status.blends) s.append(el("option", { value: b, textContent: b }));
        s.value = project.blend;
        return s;
      })()),
      field("Preview scene file", (() => {
        const current = project.previewBlend || "";
        const s = el("select", { onchange: () => commit(() => setOptional(project, "previewBlend", s.value || undefined)) });
        s.append(el("option", { value: "", textContent: "Same as rendering scene" }));
        if (current && !status.blends.includes(current)) s.append(el("option", { value: current, textContent: current }));
        for (const b of status.blends) s.append(el("option", { value: b, textContent: b }));
        s.value = current;
        return s;
      })()),
      el("p", { textContent: "The preview scene supplies the editor's map, surfaces and object picking. Keep its layout aligned with the rendering scene, and preserve names used by visibility rules. Panorama renders still use the rendering scene." }),
      numberField("Eye height", project.defaultEye, (v) => { project.defaultEye = v; }, { min: 0.01 }),
      status.problem && el("p", { className: "bad", textContent: status.problem }),
    ];
    if (!status.sceneReady && !status.problem) out.push(
      el("p", { className: "bad", textContent: scene ? "The Blender scene has changed since this preview was made." : "This scene has no preview yet." }),
      button(scene ? "Update preview" : "Make preview", exportScene, { disabled: busy }));
    out.push(el("h3", { textContent: "Nodes" }));
    for (const n of project.nodes) out.push(el("div", { className: "row" },
      button(n.name, () => { selected = n.id; refresh(); }, { className: "name" }), renderTag(n)));
    if (!project.nodes.length) out.push(el("p", { textContent: "Choose Add node, then click the map." }));
    out.push(el("h3", { textContent: "Rendering" }),
      el("label", { className: "above", htmlFor: "camera-proxy", textContent: "Camera stand-in object" }),
      el("input", { id: "camera-proxy", value: project.cameraProxy || "", placeholder: "None", title: "The name of an object in the Blender scene, such as an empty",
        onchange: (e) => commit(() => setOptional(project, "cameraProxy", e.target.value.trim() || undefined)) }),
      el("p", { textContent: "While rendering, this object is moved to wherever the camera is, so that a Track To constraint or a driver can follow the camera. The preview here does not show that." }),
      el("h3", { textContent: "Focal blur" }),
      ...focusFields(project, null),
      el("p", { textContent: "These are the defaults for every node, and each node can override them. The distance is in scene units, measured from the camera in every direction." }));
    for (const q of ["draft", "final"]) {
      const s = project.quality[q], todo = project.nodes.reduce((v, n) => v + missing(n, q), 0);
      const times = project.nodes.flatMap((n) => viewsOf(n).map((v) => v[q])).filter(Boolean).map((r) => r.seconds);
      const each = times.length ? times.reduce((a, b) => a + b) / times.length / 60 : 0;
      const name = q === "draft" ? "Draft" : "Final";
      out.push(
        numberField(name + " width", s.width, (v) => { s.width = 2 * Math.round(v / 2); }, { min: 256, max: 16384, whole: true }),
        numberField(name + " samples", s.samples, (v) => { s.samples = v; }, { min: 1, max: 4096, whole: true }),
        todo && each ? el("p", { textContent: `${todo} to render: about ${Math.max(1, Math.round(todo * each))} min, going by earlier renders.` }) : null);
    }
    out.push(el("p", { textContent: "Width is in pixels for the full 360 degrees. Height is half of that." }));
    const st = status.storage;
    if (st) {
      const mb = (b) => (b / 1e6).toFixed(b < 1e7 ? 1 : 0) + " MB";
      out.push(el("p", { textContent: `Renders take ${mb(st.bytes)}.` + (st.unused ? ` ${st.unused} of them (${mb(st.unusedBytes)}) are no longer used by any node.` : "") }));
      if (st.unused) out.push(el("div", { className: "buttons" }, button("Delete unused renders", guard(async () => {
        if (!confirm(`Delete ${st.unused} unused render${st.unused > 1 ? "s" : ""}? They are left over from earlier versions of the scene, node positions, quality settings or visibility rules. If you go back to one of those, it has to be rendered again.`)) return;
        await flush();
        const r = await api("cleanup", {});
        toast(`Deleted ${r.removed} render${r.removed === 1 ? "" : "s"} (${mb(r.bytes)}).`);
        await loadStatus();
      }), { disabled: busy })));
    }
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
  function refresh(background, keepPanel) {
    if (!project) return;
    $("view-map").setAttribute("aria-pressed", view === "map");
    $("view-node").setAttribute("aria-pressed", view === "node");
    $("tools").hidden = $("fit").hidden = $("cutter").hidden = view !== "map";
    $("source").hidden = $("zone-tools").hidden = view !== "node";
    document.querySelectorAll("[data-zone-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.zoneTool === zoneTool));
    document.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === tool));
    const r = (current() && viewNow(current())) || {};
    $("logic").setAttribute("aria-pressed", logicOpen || !!varById(selectedVar) || !!ruleById(selectedRule));
    $("media").setAttribute("aria-pressed", !!mediaAt);
    document.querySelectorAll("[data-source]").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.source === source);
      b.disabled = b.dataset.source !== "preview" && !r[b.dataset.source] && b.dataset.source !== source;
    });
    $("undo").disabled = !undoStack.length;
    for (const q of ["draft", "final"]) {
      const b = $("render-" + q), n = project.nodes.reduce((v, k) => v + missing(k, q), 0);
      b.textContent = n ? `Render all ${q}s (${n})` : `All ${q}s done`;
      b.hidden = !project.nodes.length;
      b.disabled = !n || job.state === "running";
    }
    $("hint").textContent = view === "node"
      ? (source !== "preview" && !r[source] ? "This render does not exist yet, so the preview is shown. " : "") + (
        zoneTool === "draw" ? (sketch.length > 2 ? "Click the first corner or press Return to finish. Backspace removes the last corner." : "Click to place corners. Drag to look around.")
        : zoneTool === "trace" ? (tracing ? tracing.names[tracing.names.length - 1] + ". Click to trace it" + (canExtend() ? ", or Shift-click to add it to the selected zone." : ".") : "Point at an object. Drag to look around.")
        : zoneTool === "focus" ? (tracing ? tracing.names[0] + ". Click to focus on it." : "Point at the object to focus on. Drag to look around.")
        : zoneTool === "pick" ? (tracing ? tracing.names[0] + ". Click to add it to the rule." : "Point at an object. Drag to look around.")
        : "Drag to look. Click a zone to edit it, double-click to click it as the player would.")
      : tool === "add" ? "Click to drop a node on the surface you see."
      : tool === "connect" ? (connectFrom ? "Click the node to connect to." : "Click the first node.")
      : "Drag a node to move it. Drag the map to scroll, use the wheel to zoom.";
    $("empty").hidden = !!scene;
    $("empty").textContent = status.problem || (job.state === "running" ? "Reading the scene with Blender" : "No scene preview yet");
    overlay.style.cursor = view === "node" ? (zoneTool === "select" ? "grab" : "crosshair") : tool === "select" ? "default" : "crosshair";
    redraw();
    const active = document.activeElement;
    refreshLater = !!background && pressing;
    if (refreshLater || keepPanel) return;
    if ((background || pointer) && (pointer || ($("panel").contains(active) && /^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName)))) return;
    const top = $("panel").scrollTop;
    fieldCount = 0;
    const which = varById(selectedVar) ? varPanel(varById(selectedVar)) : ruleById(selectedRule) ? rulePanel(ruleById(selectedRule))
      : mediaAt ? (iconById(mediaAt.icon) ? iconPanel(iconById(mediaAt.icon)) : areaById(mediaAt.area) ? areaPanel(areaById(mediaAt.area)) : mediaPanel())
      : logicOpen ? logicPanel() : view === "node" && selectedZone === BACK && current() && current().closeup ? backPanel(current())
      : view === "node" && zoneById(selectedZone) ? zonePanel(current(), zoneById(selectedZone))
      : current() ? nodePanel(current()) : projectPanel();
    $("panel").replaceChildren(...which.filter(Boolean));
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
    closePanels();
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
      // the zone the player would get here: the frontmost one that is on
      const z = PNC.zoneAt(dirAt(...at(e)), zonesOf(current()).filter((k) => k.on));
      if (z) perform(z);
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
    const eye = PNC.position(current()), hit = scene && scene.raycast(eye, dirAt(x, y), Infinity, { skip: hider(viewHidden()) });
    if (!hit) return null;
    const had = extend && canExtend() ? zoneById(selectedZone).shape.traced : [];
    const names = [...had.filter((n) => n !== hit.object.name), hit.object.name], key = [sceneName, ...eye, ...names, ...viewHidden().objects, ...viewHidden().collections].join();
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

  // Focus on the object under the mouse: its distance from the node
  function focusClick(x, y) {
    const n = current(), hit = scene && scene.raycast(PNC.position(n), dirAt(x, y), Infinity, { skip: hider(viewHidden()) });
    if (!hit) return;
    const distance = Math.round(hit.t * 1000) / 1000;
    commit(() => { n.focus = { ...n.focus, distance }; });
    setZoneTool("select");
    toast(`Focal distance set to ${distance} (${hit.object.name}).` + (PNC.focusOf(project, n).on ? "" : " Focal blur is off for this node."));
  }
  function pickClick(x, y) {
    const r = ruleById(selectedRule), t = traceAt(x, y, false);
    if (!r || !t) return;
    const name = t.names[0];
    if (!r.objects.includes(name)) commit(() => { r.objects = [...r.objects, name]; });
  }

  PNC.lookControls(overlay, cam, {
    enabled: () => !!project && view === "node" && !!current() && !$("attribution").open,
    change: () => { tracing = null; redraw(); },
    grab: grabZone,
    hover: (x, y, e) => {
      nodeMouse = [x, y];
      if (zoneTool === "draw") { if (sketch.length) redraw(); return; }
      if (zoneTool === "trace" || zoneTool === "pick" || zoneTool === "focus") return showTrace(x, y, zoneTool === "trace" && e.shiftKey);
      if (backAt(x, y)) { overlay.style.cursor = "pointer"; return; }
      const z = zoneUnder(x, y);
      overlay.style.cursor = handleUnder(x, y) ? "crosshair" : z && z.id === selectedZone ? "move" : z ? "pointer" : "grab";
    },
    click: (x, y, e) => {
      if (zoneTool === "draw") return sketchClick(x, y);
      if (zoneTool === "trace") return traceClick(x, y, e.shiftKey);
      if (zoneTool === "pick") return pickClick(x, y);
      if (zoneTool === "focus") return focusClick(x, y);
      if (backAt(x, y)) return selectZone(BACK);
      const z = zoneUnder(x, y);
      selectZone(z ? z.id : null);
    },
  });

  // ---------- buttons and keys ----------
  $("view-map").onclick = () => setView("map");
  $("view-node").onclick = () => setView("node");
  $("logic").onclick = () => {
    const open = logicOpen || varById(selectedVar) || ruleById(selectedRule);
    closePanels();
    logicOpen = !open;
    refresh();
  };
  $("media").onclick = () => {
    if (!mediaAt) return openMedia({});
    closePanels();
    refresh();
  };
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
    if ($("attribution").open) return; // or Backspace there would delete the selected node
    if (!project || (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== "range")) return;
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
    project = migrate(await api("project"));
    // a closeup made before its parent was given a way in
    for (const n of project.nodes) if (n.closeup && n.closeup.view.half === undefined) { // before views were independent of the window's shape
      const v = n.closeup.view;
      n.closeup.view = { yaw: v.yaw, pitch: v.pitch, half: Math.max(v.tx, v.ty) };
      dirty = true;
    }
    const mended = project.nodes.filter((n) => n.closeup && addEntry(parentOf(n), n));
    if (mended.length) dirty = true;
    if (dirty) saveTimer = setTimeout(guard(flush), 400);
    if (mended.length) { toast(`Added a zone into ${mended.map((n) => n.name).join(", ")} from ${mended.length > 1 ? "their parents" : parentOf(mended[0]).name}.`); }
    document.title = project.title + " | Point-and-click creator";
    await loadStatus();
    // look for edits to the .blend when coming back from Blender
    window.addEventListener("focus", guard(() => (dirty ? null : loadStatus())));
    if (!status.sceneReady && !status.problem && job.state !== "running") await exportScene();
  })();
})();
