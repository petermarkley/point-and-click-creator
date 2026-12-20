// How the player looks round a closeup. Plain script: adds to window.PNC.
//
// The view is kept as a direction in the crop's own frame, (lon, lat) from the middle of the frame, plus a field of
// view, and the picture is drawn from there. In that frame straight up is never near, even when the closeup faces
// straight up or down in the world, so looking about feels the same everywhere.
//
// The frame is the same width along the long side of any window, so a window's shape does not change what is
// in the game: the other side shows what its shape gives. The margin is a share of the frame's own size on each
// side, on each axis, so its outer edge sits wherever that puts it for this window. The crop is a square, so there
// is always picture where a window of any shape could look, and some of it is never reachable. The view that
// shows the frame is the rest view. The player can look past it into the margin, with the margin
// pushing back harder the nearer its outer edge: the share of each movement that gets through drops from all of it
// to a quarter. Reaching the edge backs out. Let go in the margin and the view eases back to the nearest view that
// is not in it.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});
  const DEG = PNC.DEG, clamp = PNC.clamp;
  const LEAST = 0.25; // the share of a movement that gets through at the edge of the margin

  PNC.Closeup = class {
    // closeup: a node's {view: {yaw, pitch, half}, margin}
    constructor(closeup) {
      const crop = PNC.cropOf(closeup);
      this.A = crop.a;
      this.B = crop.b;
      this.frame = PNC.basis(crop.yaw, crop.pitch);
      this.half = PNC.viewHalf(closeup.view);
      this.grow = 1 + 2 * closeup.margin; // how much bigger than the frame the outer edge is, across and up and down
      this.aspect = 0;
      this.lon = this.lat = 0;
      this.fov = 0;
    }

    // Work out the rest view for a window of this shape: the frame, with its long side as wide as the window's.
    // Whatever the window shows beyond the frame's shape on its short side is margin, and so pushes back.
    fit(aspect) {
      const t = this.half / Math.max(aspect, 1); // tangent of half the field of view, which is the vertical one
      this.aspect = aspect;
      this.restFov = 2 * Math.atan(t);
      this.minFov = Math.max(8 * DEG, 0.3 * this.restFov);
      // how far a rest view reaches, and so how far the frame's edge is from the middle
      this.reachLon = Math.atan(t * aspect);
      this.reachLat = Math.atan(t);
      // the outer edge of the margin: the frame grown by the margin on each axis. It is what the player can
      // reach, and it is inside the square that was rendered.
      this.limitLon = Math.atan(t * aspect * this.grow);
      this.limitLat = Math.atan(t * this.grow);
      this.cushionLon = this.limitLon - this.reachLon;
      this.cushionLat = this.limitLat - this.reachLat;
      this.maxFov = Math.min(150 * DEG, 2 * Math.atan(Math.min(Math.tan(this.limitLon) / aspect, Math.tan(this.limitLat))) * 1.5);
    }
    rest() { this.lon = this.lat = 0; this.fov = this.restFov; }

    // The camera's axes in the world
    basis() {
      const b = PNC.basis(this.lon, this.lat), { r, f, u } = this.frame;
      const world = (v) => [0, 1, 2].map((i) => v[0] * r[i] + v[1] * f[i] + v[2] * u[i]);
      return { f: world(b.f), r: world(b.r), u: world(b.u) };
    }

    // How far the view reaches from the middle of the frame, across and up and down, round its whole outline
    reach(lon, lat, fov) {
      const b = PNC.basis(lon, lat), ty = Math.tan(fov / 2), tx = ty * this.aspect, N = 12;
      let across = 0, up = 0;
      for (let i = 0; i < 4 * N; i++) {
        const s = (i % N) / N * 2 - 1, side = Math.floor(i / N);
        const [sx, sy] = [[s, 1], [1, -s], [-s, -1], [-1, s]][side];
        const d = PNC.norm([0, 1, 2].map((k) => b.f[k] + sx * tx * b.r[k] + sy * ty * b.u[k]));
        if (d[1] < 0.001) return [Math.PI, Math.PI]; // looking away from the frame altogether
        across = Math.max(across, Math.abs(Math.atan2(d[0], d[1])));
        up = Math.max(up, Math.abs(Math.asin(clamp(d[2], -1, 1))));
      }
      return [across, up];
    }
    // How much room is left to the outer edge, across and up and down. At 0 or less the edge is reached.
    room(lon = this.lon, lat = this.lat, fov = this.fov) {
      const [across, up] = this.reach(lon, lat, fov);
      return [this.limitLon - across, this.limitLat - up];
    }
    // Is a view inside the rest view's reach, so that nothing pushes back?
    free(lon, lat, fov) {
      const [across, up] = this.reach(lon, lat, fov);
      return across <= this.reachLon + 1e-6 && up <= this.reachLat + 1e-6;
    }

    // Look by (dLon, dLat) and zoom out by the factor zoom. Movement towards the outer edge is held back more the
    // nearer it is, step by step, so that one big movement cannot jump over the margin. wall: there is no way
    // out, so the edge cannot be reached. Returns true if the edge was reached.
    move(dLon, dLat, zoom, wall) {
      const share = (room, cushion) => LEAST + (1 - LEAST) * clamp(room / cushion, 0, 1);
      const STEPS = 16;
      for (let i = 0; i < STEPS; i++) {
        const to = (k) => ({ lon: this.lon + (dLon * k) / STEPS, lat: this.lat + (dLat * k) / STEPS, fov: clamp(this.fov * Math.pow(zoom, k / STEPS), this.minFov, this.maxFov) });
        const now = this.room(), full = this.room(...Object.values(to(1)));
        const k = Math.min(full[0] < now[0] ? share(now[0], this.cushionLon) : 1, full[1] < now[1] ? share(now[1], this.cushionLat) : 1);
        let next = to(k), room = this.room(next.lon, next.lat, next.fov);
        if (wall && (room[0] <= 0 || room[1] <= 0)) {
          let lo = 0, hi = k;
          for (let j = 0; j < 24; j++) {
            const mid = (lo + hi) / 2, r = this.room(...Object.values(to(mid)));
            if (r[0] > 0.0005 && r[1] > 0.0005) lo = mid; else hi = mid;
          }
          next = to(lo);
          room = this.room(next.lon, next.lat, next.fov);
        }
        Object.assign(this, next);
        if (room[0] <= 0 || room[1] <= 0) return true;
      }
      return false;
    }

    // Where to ease back to after letting go: back to the rest view's size if zoomed out past it, and then as little
    // of the way back to the middle as it takes to be out of the margin. Null if the view is not in it.
    settleAt() {
      if (this.free(this.lon, this.lat, this.fov)) return null;
      const fov = Math.min(this.fov, this.restFov);
      const at = (t) => ({ lon: this.lon * (1 - t), lat: this.lat * (1 - t), fov });
      let lo = 0, hi = 1;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2, v = at(mid);
        if (this.free(v.lon, v.lat, v.fov)) hi = mid; else lo = mid;
      }
      return at(hi);
    }
  };
})();
