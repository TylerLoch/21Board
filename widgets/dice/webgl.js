// Chance: dice and D20s in true 3D, with WebGL 1 and no library. Lit per pixel, rounded by smooth normals at the
// edges, with the pips or numbers from one texture. It draws only when asked: a frame of a throw, or one frame for a
// change. Ported from the D20 prototype (r-chance/work/d20/src/r-webgl.js).
'use strict';
self.ChanceWebGL = (() => {
  const VS = `
    attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV; attribute float aInk; attribute float aEdge;
    uniform mat3 uR; uniform vec4 uC; uniform vec2 uView;
    varying vec3 vN; varying vec2 vUV; varying float vInk; varying float vEdge; varying vec3 vP;
    void main() {
      vec3 p = uR * aP;
      vN = uR * aN; vUV = aUV; vInk = aInk; vEdge = aEdge; vP = p;
      // The camera sits six units away, so near corners look a little bigger. w carries it, for true perspective.
      float w = (6.0 - p.z) / 6.0;
      vec2 s = uC.xy + vec2(p.x, -p.y) * uC.z / w;
      vec2 clip = vec2(s.x / uView.x * 2.0 - 1.0, 1.0 - s.y / uView.y * 2.0);
      gl_Position = vec4(clip * w, (uC.w - p.z * 0.1) * w, w);
    }`;
  const FS = `
    precision mediump float;
    varying vec3 vN; varying vec2 vUV; varying float vInk; varying float vEdge; varying vec3 vP;
    uniform sampler2D uTex; uniform vec3 uBase; uniform vec3 uInk; uniform float uSpec; uniform float uEdge;
    const vec3 L1 = vec3(-0.36896, 0.61494, 0.69693);
    const vec3 L2 = vec3(0.79259, -0.22646, 0.56614);
    const vec3 LAMP = vec3(-2.02928, 3.38217, 3.83312);
    void main() {
      vec3 n = normalize(vN);
      vec4 tx = texture2D(uTex, vUV);
      float ink = tx.a * vInk;
      // Paint set into a groove: the soft dark edge around each mark.
      vec3 base = mix(uBase, mix(uBase * 0.45, uInk, tx.r), ink);
      float amb = 0.28 + 0.2 * (0.5 + 0.5 * n.y);
      float d = amb + 0.62 * max(dot(n, L1), 0.0) + 0.18 * max(dot(n, L2), 0.0);
      vec3 h = normalize(normalize(LAMP - vP) + normalize(vec3(0.0, 0.0, 6.0) - vP));
      float s = pow(max(dot(n, h), 0.0), 70.0) * uSpec * (1.0 - 0.5 * ink * tx.r);
      float rim = 0.08 * pow(1.0 - max(n.z, 0.0), 3.0);
      vec3 c = (base * d + vec3(s + rim)) * mix(1.0, uEdge, vEdge);
      gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
    }`;
  const CELL = 256, COLS = 8;
  // (rows: a power of two, so the texture can have mipmaps in WebGL 1)
  const rowsOf = sh => Math.pow(2, Math.ceil(Math.log2(Math.ceil(sh.faces.length / COLS))));

  // make(layer, S, font, onLost): a renderer, or null when WebGL can't start. onLost: the browser took the context back
  // without being asked.
  function make(layer, S, font, onLost) {
    const canvas = document.createElement('canvas');
    let gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return null;
    let prog, loc = {}, shape = null, ready = {}, dpr = 1, box = { x: 0, y: 0, w: 1, h: 1 }, asked = false, dark = false;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      ['aP', 'aN', 'aUV', 'aInk', 'aEdge'].forEach(a => { loc[a] = gl.getAttribLocation(prog, a); gl.enableVertexAttribArray(loc[a]); });
      ['uR', 'uC', 'uView', 'uTex', 'uBase', 'uInk', 'uSpec', 'uEdge'].forEach(u => { loc[u] = gl.getUniformLocation(prog, u); });
      gl.uniform1i(loc.uTex, 0);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
      gl.clearColor(0, 0, 0, 0);
    } catch (e) { return null; }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!asked && onLost) onLost(); });
    canvas.style.cssText = 'position:absolute;left:0;top:0';
    layer.appendChild(canvas);

    // Each vertex: place (3), normal (3), texture (2), ink (1), edge (1).
    function mesh(sh) {
      const out = [], put = (p, n, uv, ink, e) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], ink, e);
      const index = new Map(sh.faces.map((F, i) => [F, i]));
      (sh.fine || sh.polys).forEach(P => {
        const F = P.face || P.owner, cell = F ? index.get(F) : -1, col = cell % COLS, row = Math.floor(cell / COLS), rows = rowsOf(sh);
        // A point's place in its face's text, then in the face's cell of the texture.
        const uv = p => {
          if (!F) return [0.001, 0.001];
          const d = S.sub(p, F.c), k = sh.name === 'd20' ? 100 / F.rho : sh.cell, x = S.dot(d, F.r) * k, y = -S.dot(d, F.u) * k;
          return [(col + 0.5 + 0.5 * x / sh.cell) / COLS, (row + 0.5 + 0.5 * y / sh.cell) / rows];
        };
        const tris = P.pts.length === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]];
        tris.forEach(t => t.forEach(i => put(P.pts[i], P.ns[i], uv(P.pts[i]), F ? 1 : 0, P.es ? P.es[i] : P.edge)));
      });
      return new Float32Array(out);
    }
    // The marks: white paint (red 1) over a soft dark groove (red 0), in the alpha channel's shape.
    function atlas(sh) {
      const c = document.createElement('canvas'), rows = rowsOf(sh);
      c.width = CELL * COLS; c.height = CELL * rows;
      const x = c.getContext('2d'), k = CELL / 2 / sh.cell;
      x.font = `800 ${sh.font || 68}px ${font()}`;
      x.textAlign = 'center';
      sh.faces.forEach((F, i) => {
        const cx = (i % COLS) * CELL + CELL / 2, cy = Math.floor(i / COLS) * CELL + CELL / 2;
        x.setTransform(k, 0, 0, k, cx, cy);
        x.save(); x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3.4 * k; x.shadowOffsetX = 0.8 * k; x.shadowOffsetY = 1.5 * k;
        x.fillStyle = '#000'; sh.glyph(x, F.num); x.restore();
        x.fillStyle = '#fff'; sh.glyph(x, F.num);
      });
      return c;
    }
    function texture(sh) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(sh));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }
    // Each shape's mesh and texture, made once in this context: Dice and D20 share it.
    function use(sh) {
      if (!ready[sh.name]) {
        const data = mesh(sh), buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        ready[sh.name] = { buf, n: data.length / 10, tex: texture(sh) };
      }
      const r = ready[sh.name], F = 4, stride = 10 * F;
      gl.bindBuffer(gl.ARRAY_BUFFER, r.buf);
      gl.vertexAttribPointer(loc.aP, 3, gl.FLOAT, false, stride, 0);
      gl.vertexAttribPointer(loc.aN, 3, gl.FLOAT, false, stride, 3 * F);
      gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, stride, 6 * F);
      gl.vertexAttribPointer(loc.aInk, 1, gl.FLOAT, false, stride, 8 * F);
      gl.vertexAttribPointer(loc.aEdge, 1, gl.FLOAT, false, stride, 9 * F);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.tex);
      return r;
    }

    return {
      name: 'webgl', canvas,
      // What it draws now: a shape, and the theme (dark: true).
      shape(sh, isDark) { shape = sh; dark = !!isDark; },
      // The fonts loaded: the marks again, in the board's font.
      glyphs() { if (gl.isContextLost()) return; for (const k of Object.keys(ready)) { gl.deleteTexture(ready[k].tex); ready[k].tex = texture(S.shapes[k]); } },
      // Where it draws: b, a box in the window's CSS px, at ratio device pixels per CSS px.
      layout(b, ratio) {
        box = b; dpr = ratio;
        canvas.style.width = b.w + 'px'; canvas.style.height = b.h + 'px';
        canvas.style.transform = `translate(${b.x}px, ${b.y}px)`;
        canvas.width = Math.max(1, Math.round(b.w * dpr)); canvas.height = Math.max(1, Math.round(b.h * dpr));
      },
      draw(dice) {
        if (gl.isContextLost() || !shape) return;
        const r = use(shape), C = shape.colors(dark);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(loc.uView, canvas.width, canvas.height);
        gl.uniform3fv(loc.uBase, S.lin(C.base)); gl.uniform3fv(loc.uInk, S.lin(C.ink)); gl.uniform1f(loc.uSpec, C.spec); gl.uniform1f(loc.uEdge, C.edge);
        dice.forEach((d, k) => {
          const m = S.qmat(d.q), { py, sc } = S.lift(d);
          // GL wants columns: the transpose of the rows.
          gl.uniformMatrix3fv(loc.uR, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
          gl.uniform4f(loc.uC, (d.cx - box.x) * dpr, (py - box.y) * dpr, d.size * shape.scale * sc * dpr, -0.5 + k * 0.15);
          gl.drawArrays(gl.TRIANGLES, 0, r.n);
        });
      },
      // Let the context go: Coin mode, a hidden tab, or the window closing. Asked for, so it never means canvas.
      release() {
        asked = true;
        try { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { /* gone already */ }
        canvas.remove();
      }
    };
  }
  return { make };
})();
