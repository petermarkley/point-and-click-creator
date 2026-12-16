// Draws one equirectangular panorama. Plain script: adds to window.PNC.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});

  PNC.NO_WEBGL = "3D graphics (WebGL 2) are switched off in this browser right now. Quit the browser completely, " +
    "not just this window, then open it again. If that does not help, check that hardware or graphics acceleration is on in its settings.";

  PNC.program = function (gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };

  PNC.Pano = class {
    constructor(gl) {
      this.gl = gl;
      this.prog = PNC.program(gl,
        `uniform vec3 f, r, u; uniform vec2 t; out vec3 d;
         void main() {
           vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
           d = f + p.x * t.x * r + p.y * t.y * u;
           gl_Position = vec4(p, 0., 1.);
         }`,
        `uniform sampler2D pano; in vec3 d; out vec4 c;
         const float PI = 3.14159265358979;
         void main() {
           vec3 n = normalize(d);
           // image centre faces +Y, +X is to its right, up is at the top row
           vec2 uv = vec2(atan(n.x, n.y) / (2. * PI) + .5, .5 - asin(clamp(n.z, -1., 1.)) / PI);
           // u jumps from 1 to 0 where the image's edges meet. Undo the jump in the derivatives,
           // or the GPU would pick a tiny mip level there and draw a visible line.
           vec2 dx = dFdx(uv), dy = dFdy(uv);
           dx.x -= round(dx.x); dy.x -= round(dy.x);
           c = vec4(textureGrad(pano, uv, dx, dy).rgb, 1.);
         }`);
      this.loc = {};
      for (const n of ["f", "r", "u", "t"]) this.loc[n] = gl.getUniformLocation(this.prog, n);
      this.vao = gl.createVertexArray();
      this.tex = null;
    }
    // image: an ImageBitmap, or null to clear
    show(image) {
      const gl = this.gl;
      if (this.tex) gl.deleteTexture(this.tex);
      this.tex = null;
      if (!image) return;
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    // Decode an image file, shrinking it if this device cannot hold a texture that wide.
    async decode(blob) {
      const full = await createImageBitmap(blob), max = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE);
      if (full.width <= max) return full;
      const small = await createImageBitmap(full, { resizeWidth: max, resizeHeight: max / 2, resizeQuality: "high" });
      full.close();
      return small;
    }
    draw(cam, aspect) {
      const gl = this.gl, b = PNC.basis(cam.yaw, cam.pitch), t = Math.tan(cam.fov / 2);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.prog);
      gl.bindVertexArray(this.vao);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.uniform3fv(this.loc.f, b.f);
      gl.uniform3fv(this.loc.r, b.r);
      gl.uniform3fv(this.loc.u, b.u);
      gl.uniform2f(this.loc.t, t * aspect, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
