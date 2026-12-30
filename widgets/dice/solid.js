// Chance: what its dice and D20s share, however they are drawn (webgl.js, or canvas.js when WebGL can't start). The two
// shapes, a rounded cube and an icosahedron, with their numbering, the fair draw, the tumble, the light, and the layout.
// Ported from the D20 prototype (r-chance/work/d20/src/core.js).
'use strict';
self.ChanceSolid = (() => {
  // ---- Vectors and quaternions. World space: x right, y up, z toward the room.
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
  const lerp = (a, b, s) => add(a, mul(sub(b, a), s));
  const qmul = (a, b) => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  const qaxis = (ax, ang) => { const s = Math.sin(ang / 2); return [Math.cos(ang / 2), ax[0] * s, ax[1] * s, ax[2] * s]; };
  const qnorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]); return q.map(x => x / l); };
  function qslerp(a, b, s) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = b.map(x => -x); d = -d; }
    if (d > 0.9995) return qnorm(a.map((x, i) => x + (b[i] - x) * s));
    const th = Math.acos(d), sn = Math.sin(th), wa = Math.sin((1 - s) * th) / sn, wb = Math.sin(s * th) / sn;
    return a.map((x, i) => x * wa + b[i] * wb);
  }
  // A rotation matrix, row by row: v' = M v.
  function qmat(q) {
    const [w, x, y, z] = q;
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
      2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
      2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  }
  const mrot = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  function qfromRows(r) {
    const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = r, tr = m00 + m11 + m22;
    let q;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [s / 4, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s]; }
    else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [(m21 - m12) / s, s / 4, (m01 + m10) / s, (m02 + m20) / s]; }
    else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m02 - m20) / s, (m01 + m10) / s, s / 4, (m12 + m21) / s]; }
    else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, s / 4]; }
    return qnorm(q);
  }

  // A die rests with its result toward the room, tipped back 12° as if seen from just above the table, upright.
  const TILT = 12 * Math.PI / 180;
  const VIEW = [0, Math.sin(TILT), Math.cos(TILT)];
  const qTilt = qaxis([1, 0, 0], -TILT);
  const CAM = 6;   // the camera, six units from the middle of a die: near corners look a little bigger

  // What a shape gives its drawing:
  //   faces: { num, n (out), u (up for its marks), r (right), c (middle), text: [3 corners, their [x, y] in text units] }
  //   polys: facets to fill, each { pts, ns (a normal per point), edge (0 on a face, 1 at the rounded edge), face }
  //   target(num): the turn that shows num toward the room. top(q): the number toward the room.
  //   scale: the shape's size in the die's box. cell: text units from a face's middle to the side of its glyph's cell.
  //   glyph(ctx, num): draws num's marks in text units, around 0, 0 (y down).
  function finish(shape) {
    const T = {};
    shape.faces.forEach(F => { T[F.num] = qmul(qTilt, qfromRows([...F.r, ...F.u, ...F.n])); });
    shape.target = num => T[num] || T[shape.faces[0].num];
    shape.top = q => {
      const m = qmat(q);
      let best = -2, num = 0;
      shape.faces.forEach(F => { const d = dot(mrot(m, F.n), VIEW); if (d > best) { best = d; num = F.num; } });
      return num;
    };
    // The points that reach furthest, for the box a die is drawn in.
    const seen = new Map();
    shape.polys.forEach(P => P.pts.forEach(p => seen.set(p.map(v => v.toFixed(4)).join(), p)));
    shape.hull = [...seen.values()];
    return shape;
  }

  // ---- The D20: a regular icosahedron with its corners on the unit sphere, and the classic numbering.
  const D20 = (() => {
    const PHI = (1 + Math.sqrt(5)) / 2, VERT = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) VERT.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
    VERT.forEach((v, i) => { VERT[i] = norm(v); });
    // Each face's corners, counterclockwise seen from outside.
    const FACES = [[0, 1, 2], [0, 7, 1], [0, 2, 6], [0, 6, 5], [0, 5, 7], [1, 8, 2], [1, 7, 3], [1, 3, 8], [2, 4, 6], [2, 8, 4],
      [3, 7, 11], [3, 9, 8], [3, 11, 9], [4, 10, 6], [4, 8, 9], [4, 9, 10], [5, 6, 10], [5, 11, 7], [5, 10, 11], [9, 11, 10]];
    // Opposite faces add up to 21, the five faces around each corner add up to 52 or 53, and no two faces that touch are
    // one apart.
    const NUM = [5, 3, 20, 14, 10, 9, 17, 19, 13, 6, 8, 7, 1, 4, 11, 18, 2, 15, 12, 16];
    const BEVEL = 0.09;
    const FACE = FACES.map((v, i) => {
      const c = mul(add(add(VERT[v[0]], VERT[v[1]]), VERT[v[2]]), 1 / 3);
      const n = norm(c), up = sub(VERT[v[0]], c), rho = Math.hypot(up[0], up[1], up[2]), u = mul(up, 1 / rho), r = cross(u, n);
      return { i, v, c, n, u, r, rho, num: NUM[i] };
    });
    // A face is inset toward its middle, and the gaps become edge strips and corner caps, rounded by their normals.
    const P = FACE.map(F => F.v.map(k => lerp(VERT[k], F.c, BEVEL)));
    const polys = FACE.map((F, f) => {
      // Text units: 100 from the face's middle to a corner of the face before its inset.
      const text = P[f].map(p => { const d = sub(p, F.c); return [dot(d, F.r) / F.rho * 100, -dot(d, F.u) / F.rho * 100]; });
      F.text = [P[f], text];
      return { pts: P[f], ns: [F.n, F.n, F.n], edge: 0, face: F };
    });
    const outward = (pts, ns) => {
      const c = pts.reduce((a, p) => add(a, p), [0, 0, 0]);
      if (dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), c) < 0) { pts.reverse(); ns.reverse(); }
    };
    for (let A = 0; A < 20; A++) for (let B = A + 1; B < 20; B++) {
      const shared = FACE[A].v.filter(k => FACE[B].v.includes(k));
      if (shared.length !== 2) continue;
      const [i, j] = shared, ai = FACE[A].v.indexOf(i), aj = FACE[A].v.indexOf(j), bi = FACE[B].v.indexOf(i), bj = FACE[B].v.indexOf(j);
      const pts = [P[A][ai], P[A][aj], P[B][bj], P[B][bi]], ns = [FACE[A].n, FACE[A].n, FACE[B].n, FACE[B].n];
      outward(pts, ns);
      polys.push({ pts: [pts[0], pts[1], pts[2]], ns: [ns[0], ns[1], ns[2]], edge: 0 }, { pts: [pts[0], pts[2], pts[3]], ns: [ns[0], ns[2], ns[3]], edge: 0 });
    }
    VERT.forEach((V, k) => {
      const around = FACE.filter(F => F.v.includes(k));
      const e1 = norm(cross(V, Math.abs(V[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), e2 = cross(V, e1);
      const items = around.map(F => { const p = P[F.i][F.v.indexOf(k)], d = sub(p, V); return { p, n: F.n, ang: Math.atan2(dot(d, e2), dot(d, e1)) }; }).sort((x, y) => x.ang - y.ang);
      const pts = items.map(x => x.p), ns = items.map(x => x.n);
      outward(pts, ns);
      const mid = mul(pts.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / 5);
      for (let q = 0; q < 5; q++) polys.push({ pts: [mid, pts[q], pts[(q + 1) % 5]], ns: [V, ns[q], ns[(q + 1) % 5]], edge: 0 });
    });
    return finish({
      name: 'd20', faces: FACE, polys, scale: 0.49, cell: 100,
      glyph(ctx, num) {
        // Engraved numbers, with a bar under 6 and 9, as on real dice. The font is the board's, set by the drawing.
        const s = String(num), m = ctx.measureText('0'), cap = m.actualBoundingBoxAscent || 49, base = 8 + cap / 2;
        ctx.fillText(s, 0, base);
        if (num === 6 || num === 9) { const w = ctx.measureText(s).width * 0.62; ctx.fillRect(-w / 2, base + 6.1, w, 5.8); }
      },
      font: 68,
      colors: () => ({ base: '#2453c8', ink: '#ffffff', spec: 0.55, edge: 1 })
    });
  })();

  // ---- The six-sided die: a cube with rounded edges and corners. Opposite faces add up to 7, and 1, 2, and 3 go
  // counterclockwise around their shared corner.
  const DICE = (() => {
    const RR = 0.25, FLAT = 1 - RR;
    // Each face: its number, outward normal, and up. 1, 2, 3 are +x, +y, +z: (x × y) · z > 0, counterclockwise seen
    // from outside their corner.
    const SPEC = [[1, [1, 0, 0], [0, 1, 0]], [6, [-1, 0, 0], [0, 1, 0]], [2, [0, 1, 0], [0, 0, -1]], [5, [0, -1, 0], [0, 0, 1]],
      [3, [0, 0, 1], [0, 1, 0]], [4, [0, 0, -1], [0, 1, 0]]];
    // Steps across a face: through the rounding at each side (by its angle), then the flat middle in one.
    const steps = k => { const out = []; for (let i = 0; i <= k; i++) out.push(-FLAT - RR * Math.tan(Math.PI / 4 * (1 - i / k))); return out; };
    const STEPS = n => { const a = steps(n); return [...a, ...a.map(x => -x)].sort((x, y) => x - y); };
    // A point of the cube's face grid, pushed out onto the rounded cube: its place and normal.
    const round = v => {
      const inner = v.map(x => Math.max(-FLAT, Math.min(FLAT, x))), d = sub(v, inner), l = Math.hypot(d[0], d[1], d[2]);
      const n = l > 1e-9 ? mul(d, 1 / l) : null;
      return n ? { p: add(inner, mul(n, RR)), n } : { p: v, n: null };
    };
    const faces = SPEC.map(([num, n, u]) => {
      const r = cross(u, n), c = n.slice();
      // Text units: 46 from the face's middle to its side, as Dice's pips were drawn in a 92-wide face.
      const corner = (x, y) => add(c, add(mul(r, x), mul(u, y)));
      const text = [[corner(-FLAT, FLAT), corner(FLAT, FLAT), corner(-FLAT, -FLAT)], [[-FLAT * 46, -FLAT * 46], [FLAT * 46, -FLAT * 46], [-FLAT * 46, FLAT * 46]]];
      return { num, n, u, r, c, text };
    });
    // Facets: each face a grid, fine across its rounded sides (k steps each) and one cell across its flat middle.
    const grid = k => {
      const polys = [], S = STEPS(k);
      faces.forEach(F => {
        const at = (x, y) => { const v = add(F.c, add(mul(F.r, x), mul(F.u, y))), o = round(v); return { p: o.p, n: o.n || F.n, e: Math.min(1, Math.max(Math.abs(x), Math.abs(y), FLAT) - FLAT) / RR }; };
        for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < S.length - 1; j++) {
          const q = [at(S[i], S[j + 1]), at(S[i + 1], S[j + 1]), at(S[i + 1], S[j]), at(S[i], S[j])];
          const flat = Math.abs(S[i]) <= FLAT + 1e-9 && Math.abs(S[i + 1]) <= FLAT + 1e-9 && Math.abs(S[j]) <= FLAT + 1e-9 && Math.abs(S[j + 1]) <= FLAT + 1e-9;
          // (corners: q runs counterclockwise seen from outside, x right and y up on the face)
          polys.push({ pts: [q[3].p, q[2].p, q[1].p, q[0].p], ns: [q[3].n, q[2].n, q[1].n, q[0].n], es: [q[3].e, q[2].e, q[1].e, q[0].e], edge: flat ? 0 : 1, face: flat ? F : null, owner: F,
            xy: [[S[i], S[j]], [S[i + 1], S[j]], [S[i + 1], S[j + 1]], [S[i], S[j + 1]]] });
        }
      });
      return polys;
    };
    const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]] };
    return finish({
      name: 'dice', faces, polys: grid(2), fine: grid(4), scale: 0.36, cell: 46, flat: FLAT,
      // Dark round pips set into the face, as Dice drew them: r 9 in a face 100 across.
      glyph(ctx, num) { for (const [x, y] of PIPS[num] || []) { ctx.beginPath(); ctx.arc(x - 50, y - 50, 9, 0, Math.PI * 2); ctx.fill(); } },
      // White, with its edges a little darker on a light window so they show. The lit face stays at #f3f4f6 or darker.
      colors: dark => ({ base: dark ? '#f3f4f6' : '#eceef1', ink: '#111827', spec: 0.22, edge: dark ? 0.9 : 0.78 })
    });
  })();

  // ---- The light, the same for both drawings: a key light from the upper left, a soft fill from the lower right, sky
  // and floor, a faint rim, and a glossy highlight from a lamp up and to the left. Lit in linear light, shown in sRGB.
  const L1 = norm([-0.45, 0.75, 0.85]), L2 = norm([0.7, -0.2, 0.5]), H1 = norm(add(L1, [0, 0, 1]));
  const LAMP = mul(L1, 5.5), GLOSS = 70;
  function light(n, p) {
    const amb = 0.28 + 0.2 * (0.5 + 0.5 * n[1]);
    const h = p ? norm(add(norm(sub(LAMP, p)), norm(sub([0, 0, CAM], p)))) : H1;
    return { d: amb + 0.62 * Math.max(0, dot(n, L1)) + 0.18 * Math.max(0, dot(n, L2)), s: Math.pow(Math.max(0, dot(n, h)), GLOSS), rim: 0.08 * Math.pow(1 - Math.max(n[2], 0), 3) };
  }
  const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));
  const toS = c => (c <= 0 ? 0 : c >= 1 ? 1 : Math.pow(c, 1 / 2.2));
  // A flat shade for normal n, as sRGB 0..1. inkiness: 0 the die, 1 its paint.
  function shade(n, base, spec, inkiness, p, edge) {
    const L = light(n, p), s = L.s * spec * (1 - 0.5 * (inkiness || 0)), k = edge == null ? 1 : edge;
    return base.map(c => toS((c * L.d + s + L.rim) * k));
  }

  // ---- The fair draw: crypto.getRandomValues, with rejection, so every result is equally likely. One draw per die,
  // coin, or D20. (How one tumbles isn't fair, and needn't be: luck.)
  function randInt(n) {
    const buf = new Uint32Array(1), limit = Math.floor(0x100000000 / n) * n;
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }
  function randomAxis(luck) {
    const z = luck() * 2 - 1, a = luck() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    return [s * Math.cos(a), s * Math.sin(a), z];
  }

  // ---- The tumble. A die spins about a random axis, slowing down, while it slides along the shortest turn to where it
  // lands, so it ends exactly on its result. A small rock that dies away keeps it from looking mechanical. It hops,
  // falls, and bounces twice.
  function hop(p) {
    if (p < 0.16) { const k = p / 0.16; return 1 - (1 - k) * (1 - k); }
    if (p < 0.46) { const k = (p - 0.16) / 0.3; return 1 - k * k; }
    if (p < 0.66) { const k = (p - 0.46) / 0.2; return 0.3 * 4 * k * (1 - k); }
    if (p < 0.8) { const k = (p - 0.66) / 0.14; return 0.09 * 4 * k * (1 - k); }
    return 0;
  }
  // From q0 to qt, starting at t0 (ms, performance.now()), for dur ms. luck: how it tumbles, 0 to 1 at each call.
  function tumble(q0, qt, t0, dur, luck = Math.random) {
    const a = randomAxis(luck), th = (2 + luck()) * Math.PI * 2;
    return { t0, dur, q0, qt, mid: qmul(qaxis(a, -th), qt), a, th, c: randomAxis(luck), rock: 0.16 + luck() * 0.12 };
  }
  // Where a tumble is at time now: { q, h, done }.
  function at(A, now) {
    const p = Math.max(0, (now - A.t0) / A.dur);
    if (p >= 1) return { q: A.qt, h: 0, done: true };
    const s = 1 - Math.pow(1 - p, 3);
    let q = qmul(qaxis(A.a, A.th * s), qslerp(A.q0, A.mid, s));
    q = qmul(qaxis(A.c, A.rock * Math.sin(p * Math.PI * 3) * (1 - p) * (1 - p)), q);
    return { q: qnorm(q), h: hop(p), done: false };
  }

  // ---- Seen from the room: a die at cx, cy (CSS px), size px across, turned q, hopped h (0 to 1). In the air a die
  // rises a little and grows, as if nearer.
  const lift = d => ({ py: d.cy - d.size * 0.02 * d.h, sc: 1 + 0.14 * d.h });
  function project(shape, d) {
    const m = qmat(d.q), { py, sc } = lift(d), R = d.size * shape.scale * sc;
    return p => { const q = mrot(m, p), w = (CAM - q[2]) / CAM; return [d.cx + q[0] * R / w, py - q[1] * R / w, q[2]]; };
  }
  // The box a die covers as drawn now, in CSS px.
  function rect(shape, d) {
    const pr = project(shape, d);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of shape.hull) { const s = pr(p); x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // How far from its middle a die can reach while it tumbles, as a share of its size: its furthest point, near the
  // camera, grown by the hop.
  function reach(shape) {
    const r = Math.max(...shape.hull.map(p => Math.hypot(p[0], p[1], p[2])));
    let most = 0;
    for (let z = 0; z < r; z += r / 50) most = Math.max(most, Math.sqrt(r * r - z * z) * CAM / (CAM - z));
    return shape.scale * 1.14 * most + 0.02;
  }

  // The biggest dice that fit a box w × h, in one row or more, with a gap between them and at the sides (gap: its share
  // of a die). Returns each die's middle and size, in the box.
  function layout(n, w, h, gap) {
    let best = 0, cols = 1;
    for (let c = 1; c <= n; c++) {
      const rows = Math.ceil(n / c), s = Math.min(w / (c + gap * (c + 1)), h / (rows + gap * (rows + 1)));
      if (s > best + 0.5) { best = s; cols = c; }
    }
    const size = Math.max(16, Math.floor(best)), rows = Math.ceil(n / cols), g = size * gap;
    const top = (h - (rows * size + (rows - 1) * g)) / 2;
    return Array.from({ length: n }, (_, k) => {
      const row = Math.floor(k / cols), col = k % cols, inRow = Math.min(cols, n - row * cols);
      const left = (w - (inRow * size + (inRow - 1) * g)) / 2;
      return { cx: left + col * (size + g) + size / 2, cy: top + row * (size + g) + size / 2, size };
    });
  }

  return { shapes: { dice: DICE, d20: D20 }, VIEW, CAM, qmat, mrot, dot, sub, add, mul, norm, cross, light, shade, lin, toS, randInt, tumble, at, lift, project, rect, reach, layout };
})();
