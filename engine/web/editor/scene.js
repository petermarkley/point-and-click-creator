// The preview mesh: drawing it and casting rays into it.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});
  const srgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - 0.055);

  PNC.Scene = class {
    constructor(gl, buffer) {
      const view = new DataView(buffer);
      if (view.getUint32(0, false) !== 0x504e4331) throw new Error("The preview file is damaged. Export the scene again.");
      const len = view.getUint32(4, true);
      const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, len)));
      this.gl = gl;
      this.objects = head.objects;
      // Collections each object is in, counting collections inside collections (newer previews only)
      for (const o of this.objects) o.in = o.in || [];
      this.collections = head.collections || [];
      this.materials = head.materials.map((m) => [...m.color.map(srgb), m.alpha]);
      this.background = head.background.map(srgb);
      this.xyz = new Float32Array(buffer, 8 + len, head.vertexCount * 3);
      this.index = new Uint32Array(buffer, 8 + len + head.vertexCount * 12, head.indexCount);
      this.min = [0, 1, 2].map((k) => head.objects.reduce((v, o) => Math.min(v, o.min[k]), Infinity));
      this.max = [0, 1, 2].map((k) => head.objects.reduce((v, o) => Math.max(v, o.max[k]), -Infinity));
      this.focus = this.focusBounds();
      this.upload();
    }

    // Bounds for zoom-to-fit. Skips "infinite" ground planes: a few objects vastly bigger than all others.
    focusBounds() {
      const size = (o) => Math.max(o.max[0] - o.min[0], o.max[1] - o.min[1]);
      const list = [...this.objects].sort((a, b) => size(b) - size(a));
      let skip = 0;
      for (let i = 0; i < Math.min(list.length - 1, Math.max(3, list.length * 0.02)); i++)
        if (size(list[i]) > 8 * size(list[i + 1])) skip = i + 1;
      const rest = list.slice(skip);
      return {
        min: [0, 1, 2].map((k) => rest.reduce((v, o) => Math.min(v, o.min[k]), Infinity)),
        max: [0, 1, 2].map((k) => rest.reduce((v, o) => Math.max(v, o.max[k]), -Infinity)),
      };
    }

    upload() {
      const gl = this.gl;
      this.prog = PNC.program(gl,
        `in vec3 p; uniform mat4 vp; uniform vec3 origin; out vec3 w; out float z;
         void main() { w = p - origin; z = p.z; gl_Position = vp * vec4(w, 1.); }`,
        `in vec3 w; in float z; uniform vec4 color; uniform vec3 toward; uniform float cut; out vec4 c;
         void main() {
           if (z > cut) discard;
           // see-through materials: drop a checkerboard of pixels
           if (color.a < .75 && (int(gl_FragCoord.x) + int(gl_FragCoord.y)) % 2 == 0) discard;
           vec3 n = normalize(cross(dFdx(w), dFdy(w)));
           vec3 e = toward == vec3(0.) ? -w : toward;
           if (dot(n, e) < 0.) n = -n;
           float l = .5 + .32 * dot(n, normalize(vec3(-.45, -.6, .66))) + .18 * n.z;
           c = vec4(color.rgb * clamp(l, .25, 1.) + .03, 1.);
         }`);
      this.loc = {};
      for (const n of ["vp", "origin", "color", "toward", "cut"]) this.loc[n] = gl.getUniformLocation(this.prog, n);
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      this.buffers = [gl.createBuffer(), gl.createBuffer()];
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]);
      gl.bufferData(gl.ARRAY_BUFFER, this.xyz, gl.STATIC_DRAW);
      const at = gl.getAttribLocation(this.prog, "p");
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers[1]);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.index, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    }

    dispose() {
      this.buffers.forEach((b) => this.gl.deleteBuffer(b));
      this.gl.deleteVertexArray(this.vao);
      this.gl.deleteProgram(this.prog);
      if (this.lines) { this.gl.deleteProgram(this.lines.prog); this.gl.deleteBuffer(this.lines.buffer); this.gl.deleteVertexArray(this.lines.vao); }
    }

    // hide(object): true to leave it out
    draw(vp, origin, toward, cut, hide) {
      const gl = this.gl;
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.prog);
      gl.bindVertexArray(this.vao);
      gl.uniformMatrix4fv(this.loc.vp, false, vp);
      gl.uniform3fv(this.loc.origin, origin);
      gl.uniform3fv(this.loc.toward, toward);
      gl.uniform1f(this.loc.cut, cut);
      for (const o of this.objects) {
        if (o.min[2] > cut || (hide && hide(o))) continue;
        for (const [start, count, mat] of o.groups) {
          gl.uniform4fv(this.loc.color, this.materials[mat]);
          gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, start * 4);
        }
      }
      gl.bindVertexArray(null);
    }

    // map: {x, y, scale} with scale in pixels per unit
    drawMap(map, w, h, cut) {
      const lo = this.min[2] - 1, hi = this.max[2] + 1, sx = (2 * map.scale) / w, sy = (2 * map.scale) / h, sz = -2 / (hi - lo);
      this.draw(new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, 0, 0, -sz * ((lo + hi) / 2), 1]), [map.x, map.y, 0], [0, 0, 1], cut);
    }

    viewMatrix(cam, aspect) {
      const { f, r, u } = PNC.basis(cam.yaw, cam.pitch), t = 1 / Math.tan(cam.fov / 2), x = t / aspect;
      const near = 0.03, far = Math.max(100, 2 * Math.hypot(...[0, 1, 2].map((k) => this.max[k] - this.min[k])));
      const a = (far + near) / (far - near), b = (-2 * far * near) / (far - near);
      const m = [];
      for (let i = 0; i < 3; i++) m.push(r[i] * x, u[i] * t, f[i] * a, f[i]);
      m.push(0, 0, b, 0);
      return new Float32Array(m);
    }

    drawFrom(eye, cam, aspect, hide) {
      this.draw(this.viewMatrix(cam, aspect), eye, [0, 0, 0], Infinity, hide);
    }

    // A faint red wireframe sphere of this radius around the eye, hidden where the scene is nearer than that,
    // so that it shows where objects are at exactly this distance. depthFirst: the scene's depth has not been
    // drawn yet, because a rendered image was shown instead.
    drawFocusSphere(eye, cam, aspect, hide, radius, depthFirst) {
      const gl = this.gl, STEP = 7.5, SEG = 3;
      if (!this.lines) {
        this.lines = { prog: PNC.program(gl,
          "in vec3 p; uniform mat4 vp; void main() { gl_Position = vp * vec4(p, 1.); }",
          "out vec4 c; void main() { c = vec4(1., .1, .1, .5); }"), vao: gl.createVertexArray(), buffer: gl.createBuffer(), radius: 0, count: 0 };
        this.lines.vp = gl.getUniformLocation(this.lines.prog, "vp");
        gl.bindVertexArray(this.lines.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lines.buffer);
        const at = gl.getAttribLocation(this.lines.prog, "p");
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
      }
      const L = this.lines, vp = this.viewMatrix(cam, aspect);
      if (L.radius !== radius) {
        const v = [], rad = Math.PI / 180, at = (lat, lon) => [radius * Math.cos(lat * rad) * Math.sin(lon * rad), radius * Math.cos(lat * rad) * Math.cos(lon * rad), radius * Math.sin(lat * rad)];
        for (let lat = -90 + STEP; lat < 90; lat += STEP) // parallels
          for (let lon = 0; lon < 360; lon += SEG) v.push(...at(lat, lon), ...at(lat, lon + SEG));
        for (let lon = 0; lon < 360; lon += STEP) // meridians
          for (let lat = -90; lat < 90; lat += SEG) v.push(...at(lat, lon), ...at(lat + SEG, lon));
        L.radius = radius;
        L.data = new Float32Array(v);
        L.count = v.length / 3;
        gl.bindBuffer(gl.ARRAY_BUFFER, L.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, L.data, gl.DYNAMIC_DRAW);
      }
      if (depthFirst) {
        gl.colorMask(false, false, false, false);
        this.draw(vp, eye, [0, 0, 0], Infinity, hide);
        gl.colorMask(true, true, true, true);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); // keep the canvas opaque
      gl.useProgram(L.prog);
      gl.bindVertexArray(L.vao);
      gl.uniformMatrix4fv(L.vp, false, vp);
      gl.drawArrays(gl.LINES, 0, L.count);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
      gl.depthFunc(gl.LESS);
    }

    // Outline of the named objects as seen from a point: their convex hull, slightly enlarged,
    // with few corners. Null if they are gone or reach too far round the viewer to have an outline.
    outline(names, eye) {
      const V = this.xyz, I = this.index, parts = this.objects.filter((o) => names.includes(o.name));
      if (!parts.length) return null;
      const mid = [0, 1, 2].map((k) => (Math.min(...parts.map((o) => o.min[k])) + Math.max(...parts.map((o) => o.max[k]))) / 2 - eye[k]);
      const { yaw, pitch } = PNC.yawPitch(PNC.norm(mid)), { f, r, u } = PNC.basis(yaw, pitch);
      // Seen on a flat plane facing the object, great circles are straight lines, so an ordinary 2D hull is exact.
      let pts = [];
      for (const o of parts) for (let i = o.start; i < o.start + o.count; i++) {
        const k = I[i] * 3, d = [V[k] - eye[0], V[k + 1] - eye[1], V[k + 2] - eye[2]], z = PNC.dot(d, f);
        if (z < 0.2 * Math.hypot(...d)) return null;
        pts.push([PNC.dot(d, r) / z, PNC.dot(d, u) / z]);
      }
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const half = (list) => {
        const h = [];
        for (const p of list) {
          while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 1e-12) h.pop();
          h.push(p);
        }
        h.pop();
        return h;
      };
      const hull = [...half(pts), ...half(pts.reverse())];
      if (hull.length < 3) return null;
      const loss = (i) => Math.abs(turn(hull[(i + hull.length - 1) % hull.length], hull[i], hull[(i + 1) % hull.length])) / 2;
      const area = hull.reduce((v, p, i) => v + p[0] * hull[(i + 1) % hull.length][1] - p[1] * hull[(i + 1) % hull.length][0], 0) / 2;
      while (hull.length > 3) {
        let least = 0;
        for (let i = 1; i < hull.length; i++) if (loss(i) < loss(least)) least = i;
        if (hull.length <= 12 && loss(least) > 0.004 * area) break;
        hull.splice(least, 1);
      }
      const c = [0, 1].map((k) => hull.reduce((v, p) => v + p[k], 0) / hull.length), pad = Math.tan(0.6 * PNC.DEG);
      const poly = hull.map((p) => {
        const l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, x = p[0] + ((p[0] - c[0]) / l) * pad, y = p[1] + ((p[1] - c[1]) / l) * pad;
        return PNC.norm([0, 1, 2].map((k) => f[k] + x * r[k] + y * u[k]));
      });
      return PNC.validPolygon(poly) ? poly : null;
    }

    // The objects a visibility rule names, directly or through their collections
    parts(objects, collections) {
      return this.objects.filter((o) => objects.includes(o.name) || o.in.some((c) => collections.includes(c)));
    }

    // Can any of these parts be seen from eye? Objects for which skip(object) is true do not block
    // the view, nor do see-through materials. Checks a sample of points spread over the parts.
    // crop: {yaw, pitch, a, b}: only what lies inside this part of the panorama counts (see PNC.cropOf)
    sees(eye, parts, skip, crop) {
      const I = this.index, V = this.xyz, tris = [];
      for (const o of parts) tris.push([o.start, o.count / 3]);
      const total = tris.reduce((v, t) => v + t[1], 0), n = Math.min(total, crop ? 4000 : 160); // most samples miss a small crop
      const b = crop && PNC.basis(crop.yaw, crop.pitch);
      for (let s = 0; s < n; s++) {
        // spread evenly over all triangles, then take that triangle's centre
        let k = Math.floor(((s + 0.5) * total) / n), i = 0;
        while (k >= tris[i][1]) { k -= tris[i][1]; i++; }
        const at = tris[i][0] + 3 * k, corner = (j) => [0, 1, 2].map((c) => V[I[at + j] * 3 + c]);
        const centre = [0, 1, 2].map((c) => (V[I[at] * 3 + c] + V[I[at + 1] * 3 + c] + V[I[at + 2] * 3 + c]) / 3);
        // a crop may take in only the edge of a big triangle, so try its corners too
        for (const p of crop ? [centre, corner(0), corner(1), corner(2)] : [centre]) {
          const d = PNC.sub(p, eye), l = Math.hypot(...d);
          if (crop && l > 1e-6) {
            if (PNC.dot(d, b.f) <= 0 || Math.abs(Math.atan2(PNC.dot(d, b.r), PNC.dot(d, b.f))) > crop.a || Math.abs(Math.asin(PNC.clamp(PNC.dot(d, b.u) / l, -1, 1))) > crop.b) continue;
          }
          if (l < 1e-6 || !this.raycast(eye, PNC.norm(d), l * 0.999, { skip, clear: true })) return true;
        }
      }
      return false;
    }

    // Nearest hit along origin + t * dir with 0 < t < limit: {t, object} or null.
    // skip(object): true to ignore it. clear: ignore see-through materials.
    raycast(o, d, limit = Infinity, { skip, clear } = {}) {
      const V = this.xyz, I = this.index;
      let best = limit, hit = null;
      for (const ob of this.objects) {
        if (skip && skip(ob)) continue;
        let t0 = 0, t1 = best;
        for (let k = 0; k < 3 && t0 <= t1; k++) {
          if (d[k] === 0) { if (o[k] < ob.min[k] || o[k] > ob.max[k]) t1 = -1; continue; }
          const a = (ob.min[k] - o[k]) / d[k], b = (ob.max[k] - o[k]) / d[k], pad = 1e-5 * (1 + Math.abs(a));
          t0 = Math.max(t0, Math.min(a, b) - pad);
          t1 = Math.min(t1, Math.max(a, b) + pad);
        }
        if (t0 > t1) continue;
        for (const [start, count, mat] of ob.groups) {
          if (clear && this.materials[mat][3] < 0.75) continue;
          for (let i = start, end = start + count; i < end; i += 3) {
            const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
            const ax = V[a], ay = V[a + 1], az = V[a + 2];
            const e1x = V[b] - ax, e1y = V[b + 1] - ay, e1z = V[b + 2] - az;
            const e2x = V[c] - ax, e2y = V[c + 1] - ay, e2z = V[c + 2] - az;
            const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
            const det = e1x * px + e1y * py + e1z * pz;
            if (Math.abs(det) < 1e-14) continue;
            const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az;
            const u = (sx * px + sy * py + sz * pz) / det;
            if (u < 0 || u > 1) continue;
            const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
            const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
            if (v < 0 || u + v > 1) continue;
            const t = (e2x * qx + e2y * qy + e2z * qz) / det;
            if (t > 1e-6 && t < best) { best = t; hit = ob; }
          }
        }
      }
      return hit && { t: best, object: hit };
    }
  };
})();
