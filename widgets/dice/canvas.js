// Chance: the same dice and D20s on a 2D canvas, for when WebGL can't start or is lost. Each frame, every facet that
// faces the room is filled with its lit color, and each face's pips or number is drawn in the face's own plane. Ported
// from the D20 prototype (r-chance/work/d20/src/r-canvas.js).
'use strict';
self.ChanceCanvas = (() => {
  function inverse3(m) {
    const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
  }
  const rgb = c => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;

  function make(layer, S, font) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    if (!ctx) return null;
    canvas.style.cssText = 'position:absolute;left:0;top:0';
    layer.appendChild(canvas);
    let shape = null, dark = false, dpr = 1, box = { x: 0, y: 0, w: 1, h: 1 };
    const prepared = {};
    // Facets with one flat normal each, and each face's map from its text to its three corners.
    function prepare(sh) {
      if (prepared[sh.name]) return prepared[sh.name];
      const avg = ns => S.norm(ns.reduce((a, n) => S.add(a, n), [0, 0, 0]));
      const faces = new Map(sh.faces.map(F => [F, { inv: inverse3(F.text[1].map(([x, y]) => [x, y, 1])) }]));
      const polys = sh.polys.map(P => ({ pts: P.pts, n: avg(P.ns), edge: P.es ? P.es.reduce((a, e) => a + e, 0) / P.es.length : P.edge, face: P.face || null }));
      return (prepared[sh.name] = { polys, faces });
    }

    function drawDie(d, sh, prep, C, base, ink, groove) {
      const pr = S.project(sh, d), m = S.qmat(d.q);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.1 / dpr;
      const faces = [];
      for (const poly of prep.polys) {
        const s = poly.pts.map(pr);
        // Facing the room when its corners run clockwise on screen (y grows downward).
        if ((s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (s[1][1] - s[0][1]) >= 0) continue;
        const n = S.mrot(m, poly.n), k = 1 + (C.edge - 1) * poly.edge;
        let fill = rgb(S.shade(n, base, C.spec, 0, null, k)), seam = fill;
        if (poly.face) {
          // A face is big enough to show the highlight sliding across it: its brightest corner, blended to the far side.
          const w = poly.pts.map(p => S.mrot(m, p)), lit = w.map(p => S.shade(n, base, C.spec, 0, p));
          const lum = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
          const a = lit.reduce((x, c, y) => (lum(c) > lum(lit[x]) ? y : x), 0), N = s.length;
          // (the far side: the middle of a triangle's other two corners, or a square's opposite corner)
          const others = N === 3 ? [(a + 1) % 3, (a + 2) % 3] : [(a + 2) % 4];
          const mid = list => list.reduce((acc, p) => acc.map((v, i) => v + p[i] / others.length), [0, 0, 0]);
          const far = S.shade(n, base, C.spec, 0, mid(others.map(i => w[i]))), fs = mid(others.map(i => [s[i][0], s[i][1], 0]));
          const g = ctx.createLinearGradient(s[a][0], s[a][1], fs[0], fs[1]);
          g.addColorStop(0, rgb(lit[a])); g.addColorStop(1, rgb(far));
          fill = g; seam = rgb(far);
        }
        ctx.beginPath();
        ctx.moveTo(s[0][0], s[0][1]);
        for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
        ctx.closePath();
        ctx.fillStyle = fill; ctx.fill();
        ctx.strokeStyle = seam; ctx.stroke();   // (covers the hairline seams between facets)
        if (poly.face) faces.push({ F: poly.face, n });
      }
      // The marks: each face's text mapped to the screen through its three corners.
      for (const { F, n } of faces) {
        const I = prep.faces.get(F).inv, sc = F.text[0].map(pr), X = sc.map(p => p[0]), Y = sc.map(p => p[1]);
        const row = (r, v) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
        const a = row(I[0], X), c = row(I[1], X), e = row(I[2], X), b = row(I[0], Y), dd = row(I[1], Y), f = row(I[2], Y);
        ctx.setTransform(a * dpr, b * dpr, c * dpr, dd * dpr, (e - box.x) * dpr, (f - box.y) * dpr);
        // (the groove first, a little down and to the right, then the paint)
        ctx.save(); ctx.translate(0.84, 1.4); ctx.fillStyle = rgb(S.shade(n, groove, 0, 1)); sh.glyph(ctx, F.num); ctx.restore();
        ctx.fillStyle = rgb(S.shade(n, ink, C.spec, 1)); sh.glyph(ctx, F.num);
        ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
      }
    }

    return {
      name: 'canvas', canvas,
      shape(sh, isDark) { shape = sh; dark = !!isDark; },
      glyphs() {},
      layout(b, ratio) {
        box = b; dpr = ratio;
        canvas.style.width = b.w + 'px'; canvas.style.height = b.h + 'px';
        canvas.style.transform = `translate(${b.x}px, ${b.y}px)`;
        canvas.width = Math.max(1, Math.round(b.w * dpr)); canvas.height = Math.max(1, Math.round(b.h * dpr));
      },
      draw(dice) {
        if (!shape) return;
        const prep = prepare(shape), C = shape.colors(dark), base = S.lin(C.base), ink = S.lin(C.ink), groove = base.map(c => c * 0.5);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
        ctx.font = `800 ${shape.font || 68}px ${font()}`;
        ctx.textAlign = 'center';
        dice.forEach(d => drawDie(d, shape, prep, C, base, ink, groove));
      },
      release() { canvas.remove(); }
    };
  }
  return { make };
})();
