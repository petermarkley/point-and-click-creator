// Directions, cameras and click zones. Plain script: adds to window.PNC.
// World axes are Blender's: Z up. Yaw is a compass heading: 0 faces +Y, 90 degrees faces +X.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});
  const DEG = (PNC.DEG = Math.PI / 180);
  const dot = (PNC.dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const cross = (PNC.cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const sub = (PNC.sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
  const norm = (PNC.norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; });
  // ka*a + kb*b + kc*c
  const mix = (a, b, ka, kb, c, kc) => [0, 1, 2].map((i) => a[i] * ka + b[i] * kb + (c ? c[i] * kc : 0));
  const clamp = (PNC.clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)));

  // camera: {yaw, pitch, fov} in radians; fov is vertical
  PNC.basis = function (yaw, pitch) {
    const f = [Math.sin(yaw) * Math.cos(pitch), Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch)];
    const r = [Math.cos(yaw), -Math.sin(yaw), 0];
    return { f, r, u: cross(r, f) };
  };
  // A camera usually has its axes worked out from yaw and pitch. A closeup's gives them as cam.basis instead.
  PNC.camBasis = (cam) => cam.basis || PNC.basis(cam.yaw, cam.pitch);
  PNC.yawPitch = (d) => ({ yaw: Math.atan2(d[0], d[1]), pitch: Math.asin(clamp(d[2], -1, 1)) });

  PNC.screenToDir = function (cam, x, y, w, h) {
    const { f, r, u } = PNC.camBasis(cam), t = Math.tan(cam.fov / 2);
    return norm(mix(f, r, 1, ((2 * x - w) / h) * t, u, (1 - (2 * y) / h) * t));
  };

  // Where a direction appears on screen, or null if it is behind the camera
  PNC.dirToScreen = function (cam, d, w, h) {
    const { f, r, u } = PNC.camBasis(cam), k = h / 2 / Math.tan(cam.fov / 2), z = dot(d, f);
    return z < 0.02 ? null : [w / 2 + (dot(d, r) / z) * k, h / 2 - (dot(d, u) / z) * k];
  };

  // The point halfway along the great-circle edge from a to b
  PNC.midpoint = (a, b) => norm(mix(a, b, 1, 1));

  // Turn a polygon so that direction `from` lands on `to`, keeping it upright:
  // a turn about the vertical axis, then a tilt.
  PNC.turnPolygon = function (poly, from, to) {
    const a = PNC.yawPitch(from), b = PNC.yawPitch(to);
    const A = PNC.basis(a.yaw, a.pitch), B = PNC.basis(b.yaw, b.pitch);
    return poly.map((p) => norm(mix(B.f, B.r, dot(p, A.f), dot(p, A.r), B.u, dot(p, A.u))));
  };

  // Do the great-circle arcs a-b and c-d (each under 180 degrees) cross?
  const arcsCross = (a, b, c, d) => {
    const m = cross(a, b), n = cross(c, d);
    if (dot(c, m) > 0 === dot(d, m) > 0 || dot(a, n) > 0 === dot(b, n) > 0) return false;
    const x = cross(m, n);
    return dot(x, mix(a, b, 1, 1)) > 0 === dot(x, mix(c, d, 1, 1)) > 0;
  };

  // Can this be a click zone? No crossing edges, no repeated corners, no edge near 180 degrees
  // (where "the" great circle between its ends stops being well defined).
  // open: the outline is still being drawn, so there is no edge from the last corner to the first.
  PNC.validPolygon = function (poly, open) {
    const n = poly.length, edges = open ? n - 1 : n;
    if (!open && n < 3) return false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (dot(poly[i], poly[j]) > Math.cos(0.1 * DEG)) return false;
    for (let i = 0; i < edges; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      if (dot(a, b) < Math.cos(170 * DEG)) return false;
      for (let j = i + 2; j < edges; j++)
        if ((j + 1) % n !== i && arcsCross(a, b, poly[j], poly[(j + 1) % n])) return false;
    }
    return true;
  };

  // Screen outline of a spherical polygon, clipped to what is in front of the camera.
  PNC.projectPolygon = function (cam, polygon, w, h) {
    const { f, r, u } = PNC.camBasis(cam), k = h / 2 / Math.tan(cam.fov / 2), NEAR = 0.02;
    const pts = [];
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length], ang = Math.acos(clamp(dot(a, b), -1, 1));
      const n = Math.max(1, Math.ceil(ang / (4 * DEG)));
      for (let j = 0; j < n; j++) {
        // slerp: points along the great circle through a and b
        const s = ang < 1e-6 ? a : mix(a, b, Math.sin(ang * (1 - j / n)) / Math.sin(ang), Math.sin((ang * j) / n) / Math.sin(ang));
        pts.push([dot(s, r), dot(s, u), dot(s, f)]);
      }
    });
    const out = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if (a[2] >= NEAR) out.push(a);
      if (a[2] >= NEAR !== b[2] >= NEAR) {
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), NEAR]);
      }
    });
    return out.map((p) => [w / 2 + (p[0] / p[2]) * k, h / 2 - (p[1] / p[2]) * k]);
  };

  // Is direction p inside a simple polygon whose edges are great-circle arcs (each under 180 degrees)?
  // "Inside" is the smaller of the two regions the outline separates. Concave outlines are fine.
  // Walk from p to a point known to be outside and count the edges crossed.
  PNC.insidePolygon = function (p, poly) {
    const n = poly.length;
    if (n < 3) return false;
    const normals = poly.map((a, i) => norm(cross(a, poly[(i + 1) % n])));
    let turning = 0, longest = 0, length = -1;
    for (let i = 0; i < n; i++) {
      const b = poly[(i + 1) % n], n0 = normals[i], n1 = normals[(i + 1) % n];
      turning += Math.atan2(dot(b, cross(n0, n1)), dot(n0, n1));
      const l = 1 - dot(poly[i], b);
      if (l > length) { length = l; longest = i; }
    }
    const left = turning > 0 ? 1 : -1; // Gauss-Bonnet: area to the left = 2 pi - turning
    const a = poly[longest], b = poly[(longest + 1) % n];
    const q = norm(mix(norm(mix(a, b, 1, 1)), normals[longest], 1, -1e-4 * left));
    let inside = false;
    for (let i = 0; i < n; i++) if (arcsCross(p, q, poly[i], poly[(i + 1) % n])) inside = !inside;
    return inside;
  };

  PNC.position = (node) => [node.x, node.y, node.floor + node.eye];

  // The automatic zone toward another node: a generous box around a person standing there.
  // size scales it (1 is the default). It never grows past about 110 degrees across.
  PNC.towardPolygon = function (from, to, size = 1) {
    const a = PNC.position(from), b = PNC.position(to);
    // A closeup standing (nearly) where the node does has no direction from it, but its frame is just where it appears
    if (to.closeup && to.closeup.view && Math.hypot(...sub(b, a)) < 0.2 * Math.max(from.eye, to.eye)) {
      // (the player's window is not known here, so take a 4:3 one)
      const { yaw, pitch } = to.closeup.view, half = PNC.viewHalf(to.closeup.view), { f, r, u } = PNC.basis(yaw, pitch);
      return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => norm(mix(f, r, 1, x * half * size, u, y * half * 0.75 * size)));
    }
    const d = sub([b[0], b[1], b[2] - to.eye / 2], a), dist = Math.hypot(...d) || 1;
    const half = Math.atan((0.6 * to.eye) / dist), k = 3 * size;
    const tv = Math.tan(Math.min(55 * DEG, k * clamp(half, 5 * DEG, 20 * DEG)));
    const th = Math.tan(Math.min(50 * DEG, k * clamp(half * 0.8, 5 * DEG, 18 * DEG)));
    const { yaw, pitch } = PNC.yawPitch(norm(d)), { f, r, u } = PNC.basis(yaw, pitch);
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => norm(mix(f, r, 1, x * th, u, y * tv)));
  };

  // Arriving at a node the player keeps facing the way they travelled, looking level.
  // For a near-vertical move (a ladder) there is no heading, so keep the current one.
  PNC.arrivalYaw = function (from, to, yaw) {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    return Math.hypot(dx, dy) > 0.1 * Math.abs(dz) && Math.hypot(dx, dy) > 1e-6 ? Math.atan2(dx, dy) : yaw;
  };

  // A closeup's view is {yaw, pitch, half}: the direction of the middle of the frame, and the tangent of the angle
  // from there to the edge of the frame along its long side. It does not depend on the shape of any window: each
  // window shows the frame with its long side that wide, and the short side as it comes. (Older games stored
  // tx and ty, the tangents across and up, and the longer one does the same job.)
  PNC.viewHalf = (v) => v.half ?? Math.max(v.tx, v.ty);

  // The part of the panorama a closeup renders: {yaw, pitch, a, b}. It is square, as wide as the frame's long side
  // would need in any window, plus the margin (a share of the frame's size added on each side), so that
  // a window of any shape finds the picture it needs. Round the direction the frame faces, it runs from -a to a
  // across and -b to b up and down. Keep in step with crop_of in server.py.
  PNC.cropOf = function (closeup) {
    const v = closeup.view, reach = Math.atan(PNC.viewHalf(v) * (1 + 2 * closeup.margin));
    return { yaw: v.yaw, pitch: v.pitch, a: reach, b: reach };
  };

  // The middle of a zone, as a direction
  PNC.zoneCenter = (polygon) => norm(polygon.reduce((v, p) => [v[0] + p[0], v[1] + p[1], v[2] + p[2]], [0, 0, 0]));

  // Where the view starts on arriving at a node from another. zones: the destination's, as {polygon, actions}.
  // The player faces away from the middle of the zone that leads back to where they came from, level, so that
  // a zone dragged round a corner still decides. Without such a zone it is the heading of the move.
  // Backing out of a closeup (closeupView: its {yaw, pitch}) the player instead faces the middle of that zone,
  // or the middle of the closeup's frame if there is none.
  PNC.arrivalView = function (zones, fromId, fromPosition, toPosition, yaw, closeupView) {
    const back = zones.find((z) => z.actions.some((a) => a.go === fromId));
    if (closeupView) {
      if (!back) return { yaw: closeupView.yaw, pitch: closeupView.pitch };
      return PNC.yawPitch(PNC.zoneCenter(back.polygon));
    }
    if (back) {
      const c = PNC.zoneCenter(back.polygon);
      if (Math.hypot(c[0], c[1]) > 1e-6) return { yaw: Math.atan2(-c[0], -c[1]), pitch: 0 };
    }
    return { yaw: PNC.arrivalYaw(fromPosition, toPosition, yaw), pitch: 0 };
  };

  // First match wins, so callers order zones from front to back.
  PNC.zoneAt = (dir, zones) => zones.find((z) => PNC.insidePolygon(dir, z.polygon)) || null;

  // Mouse, touch, wheel and arrow-key looking, shared by player and editor.
  // on: {change(), click(x, y, event), hover(x, y, event), enabled(), grab(x, y), move(dYaw, dPitch, zoom)}
  // move may take over looking about (a closeup does): it gets the turn and the factor to widen the field of view
  // by, and returns true if it dealt with them.
  // grab may return {move(x, y), end(moved)} to take over a drag that would otherwise turn the view.
  PNC.lookControls = function (el, cam, on) {
    let drag = null;
    const enabled = () => !on.enabled || on.enabled();
    const turn = (dx, dy) => {
      if (on.move && on.move(dx, dy, 1)) return;
      cam.yaw += dx;
      cam.pitch = clamp(cam.pitch + dy, -89 * DEG, 89 * DEG);
      on.change();
    };
    const at = (e) => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    el.addEventListener("pointerdown", (e) => {
      if (!enabled() || e.button !== 0 || drag) return;
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, grab: on.grab && on.grab(...at(e)) };
    });
    el.addEventListener("pointermove", (e) => {
      if (!enabled()) return;
      if (!drag) return on.hover && on.hover(...at(e), e);
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      if (drag.grab) return drag.grab.move(...at(e));
      const perPixel = (2 * Math.tan(cam.fov / 2)) / el.clientHeight;
      turn(-dx * perPixel, dy * perPixel);
      drag.x = e.clientX; drag.y = e.clientY;
    });
    el.addEventListener("pointerup", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const click = !drag.moved, grab = drag.grab;
      drag = null;
      if (grab && grab.end(!click)) return; // true: the click was used up
      if (click && enabled()) on.click(...at(e), e);
    });
    el.addEventListener("pointercancel", () => {
      const grab = drag && drag.grab;
      drag = null;
      if (grab) grab.end(true);
    });
    el.addEventListener("wheel", (e) => {
      if (!enabled()) return;
      e.preventDefault();
      const zoom = Math.exp(clamp(e.deltaY, -100, 100) * 0.0015);
      if (on.move && on.move(0, 0, zoom)) return;
      cam.fov = clamp(cam.fov * zoom, 30 * DEG, 95 * DEG);
      on.change();
    }, { passive: false });
    window.addEventListener("keydown", (e) => {
      if (!enabled() || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (step) { e.preventDefault(); turn(step[0] * 4 * DEG, step[1] * 4 * DEG); }
    });
  };
})();
