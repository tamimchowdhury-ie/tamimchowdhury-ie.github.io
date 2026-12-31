// A miniature kinetic exhibition for the education section.
// Coordinates are in model units. Y is up, the visitor looks toward -Z.
(() => {
  "use strict";
  const root = document.querySelector("#education");
  const surface = root.querySelector("#miniatures");
  const { sin, cos, sqrt, PI } = Math,
    tau = PI * 2;
  const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x));
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  const sub = (a, b) => a.map((n, i) => n - b[i]);
  const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  // Rigid transforms, column-major. A single pose can move a whole subassembly.
  const tr = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const X = (a) => [1, 0, 0, 0, 0, cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1];
  const Y = (a) => [cos(a), 0, -sin(a), 0, 0, 1, 0, 0, sin(a), 0, cos(a), 0, 0, 0, 0, 1];
  const Z = (a) => [cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function multiply(a, b) {
    const m = tr();
    for (let j = 0; j < 16; j += 4)
      for (let i = 0; i < 3; i++) {
        m[i + j] = a[i] * b[j] + a[i + 4] * b[j + 1] + a[i + 8] * b[j + 2] + a[i + 12] * b[j + 3];
      }
    return m;
  }
  const chain = (...ms) => ms.reduce(multiply);
  const mat = (hex, finish = 0) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, finish];
  const gold = mat(0xe0a552, 0.88),
    brass = mat(0xb46b2c, 0.91),
    pale = mat(0xffda87, 0.79);
  const steel = mat(0xc5d5cc, 0.85),
    gun = mat(0x55646a, 0.84),
    copper = mat(0xbb643c, 0.72);
  const black = mat(0x13232b, 0.45),
    ink = mat(0x102831, 0.27),
    obsidian = mat(0x07161b, 0.42);
  const green = mat(0x147264, 0.45),
    jade = mat(0x299886, 0.44),
    blue = mat(0x193e57, 0.27);
  const ivory = mat(0xffeacc, 0.13),
    red = mat(0xc74632, 0.22),
    yellow = mat(0xf1a126, 0.32);
  const amber = mat(0xffc15c, 2),
    glint = mat(0xffeda7, 2),
    mint = mat(0x6ffce0, 2),
    sea = mat(0x307873, 0.2);
  function workshop(lite = false) {
    let data = new Float32Array(lite ? 1070000 : 2300000),
      offset = 0,
      pose = tr();
    function part(build) {
      const first = offset / 10;
      build();
      return { first, count: offset / 10 - first };
    }
    function local(m, fn) {
      const old = pose;
      pose = multiply(old, m);
      fn();
      pose = old;
    }
    function put([x, y, z], [i, j, k], m) {
      if (offset + 10 > data.length) {
        const copy = new Float32Array(data.length * 2);
        copy.set(data);
        data = copy;
      }
      const r = pose;
      data[offset++] = r[0] * x + r[4] * y + r[8] * z + r[12];
      data[offset++] = r[1] * x + r[5] * y + r[9] * z + r[13];
      data[offset++] = r[2] * x + r[6] * y + r[10] * z + r[14];
      data[offset++] = r[0] * i + r[4] * j + r[8] * k;
      data[offset++] = r[1] * i + r[5] * j + r[9] * k;
      data[offset++] = r[2] * i + r[6] * j + r[10] * k;
      data[offset++] = m[0];
      data[offset++] = m[1];
      data[offset++] = m[2];
      data[offset++] = m[3];
    }
    function face(m, p, n) {
      const a = p[0],
        normal = n || norm(cross(sub(p[1], a), sub(p[2], a)));
      for (let i = 1; i < p.length - 1; i++) {
        put(a, normal, m);
        put(p[i], normal, m);
        put(p[i + 1], normal, m);
      }
    }
    function quad(m, a, b, d, e, na, nb, nd, ne) {
      put(a, na, m);
      put(d, nd, m);
      put(b, nb, m);
      put(a, na, m);
      put(e, ne, m);
      put(d, nd, m);
    }
    // Clockwise in X-Z as seen in a drawing with positive Z downward.
    function solid(m, foot, y0, y1) {
      const a = foot.map(([x, z]) => [x, y0, z]),
        b = foot.map(([x, z]) => [x, y1, z]);
      face(m, a, [0, -1, 0]);
      face(m, b.slice().reverse(), [0, 1, 0]);
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length;
        face(m, [a[j], b[j], b[k], a[k]]);
      }
    }
    function box(m, x, y, z, w, h, d, bevel = 0) {
      const a = x - w / 2,
        b = x + w / 2,
        f = z + d / 2,
        k = z - d / 2,
        B = Math.min(bevel, w * 0.45, d * 0.45);
      if (!B || (lite && B < 0.052)) {
        solid(
          m,
          [
            [a, k],
            [b, k],
            [b, f],
            [a, f],
          ],
          y - h / 2,
          y + h / 2,
        );
        return;
      }
      const edge = (u) => [
        [a + B, k + u],
        [b - B, k + u],
        [b - u, k + B],
        [b - u, f - B],
        [b - B, f - u],
        [a + B, f - u],
        [a + u, f - B],
        [a + u, k + B],
      ];
      const trim = Math.min(B * 0.57, h * 0.39);
      solid(m, edge(0), y - h / 2, y + h / 2 - trim);
      const top = y + h / 2,
        out = edge(0).map(([i, j]) => [i, top - trim, j]),
        inside = edge(trim).map(([i, j]) => [i, top, j]);
      for (let i = 0; i < 8; i++) {
        let j = (i + 1) % 8;
        face(m, [out[i], inside[i], inside[j], out[j]]);
      }
      face(m, inside.reverse(), [0, 1, 0]);
    }
    const direction = (x, y, z, r, a) => [x + sin(a) * r, y, z + cos(a) * r];
    // Surface of revolution, drawn from the lower end toward the upper end.
    function turn(m, x, y, z, profile, steps = 36) {
      if (lite && steps > 7) steps = Math.max(7, Math.round(steps * 0.45));
      for (let i = 0; i < profile.length - 1; i++) {
        const [r, h] = profile[i],
          [s, k] = profile[i + 1],
          v = r - s,
          u = k - h,
          mag = Math.hypot(v, u) || 1;
        const n = (a) => [(sin(a) * u) / mag, v / mag, (cos(a) * u) / mag];
        let a = direction(x, y + h, z, r, 0),
          b = direction(x, y + k, z, s, 0),
          na = n(0);
        for (let j = 1; j <= steps; j++) {
          const t = (tau * j) / steps,
            d = direction(x, y + h, z, r, t),
            e = direction(x, y + k, z, s, t),
            nb = n(t);
          if (r) {
            put(a, na, m);
            put(d, nb, m);
            put(b, na, m);
          }
          if (s) {
            put(b, na, m);
            put(d, nb, m);
            put(e, nb, m);
          }
          a = d;
          b = e;
          na = nb;
        }
      }
    }
    function cyl(m, x, y, z, r, h, n = 32, edge = 0) {
      const u = h / 2,
        b = lite && r < 0.7 ? 0 : Math.min(edge, u * 0.83, r * 0.6);
      turn(
        m,
        x,
        y,
        z,
        b
          ? [
              [0, -u],
              [r - b, -u],
              [r, -u + b],
              [r, u - b],
              [r - b, u],
              [0, u],
            ]
          : [
              [0, -u],
              [r, -u],
              [r, u],
              [0, u],
            ],
        n,
      );
    }
    function pipe(m, p, q, r, steps = 12, r2 = r) {
      const t = sub(q, p),
        ln = Math.hypot(...t),
        v = norm(t),
        xs = norm(cross(v, Math.abs(v[2]) < 0.98 ? [0, 0, 1] : [1, 0, 0])),
        zs = cross(xs, v);
      if (ln < 0.0001) return;
      local([...xs, 0, ...v, 0, ...zs, 0, ...p, 1], () =>
        turn(
          m,
          0,
          0,
          0,
          [
            [0, 0],
            [r, 0],
            [r2, ln],
            [0, ln],
          ],
          steps,
        ),
      );
    }
    function ring(m, x, y, z, r, w, h, n = 64) {
      turn(
        m,
        x,
        y,
        z,
        [
          [r - w, -h / 2],
          [r, -h / 2],
          [r, h / 2],
          [r - w, h / 2],
          [r - w, -h / 2],
        ],
        n,
      );
    }
    function ball(m, x, y, z, r, n = 20, ry = r, rz = r) {
      if (lite) n = Math.max(6, Math.round(n * 0.5));
      const stacks = Math.ceil(n / 2);
      function vert(j, k) {
        const a = (tau * j) / n,
          b = PI * (k / stacks - 0.5),
          i = cos(b) * sin(a),
          v = sin(b),
          u = cos(b) * cos(a);
        return [[x + r * i, y + ry * v, z + rz * u], norm([i / r, v / ry, u / rz])];
      }
      for (let k = 0; k < stacks; k++) {
        let [p, a] = vert(0, k),
          [q, b] = vert(0, k + 1);
        for (let j = 1; j <= n; j++) {
          const [v, l] = vert(j, k),
            [w, t] = vert(j, k + 1);
          quad(m, p, q, w, v, a, b, t, l);
          p = v;
          q = w;
          a = l;
          b = t;
        }
      }
    }
    function radial(n, fn) {
      for (let j = 0; j < n; j++) local(Y((j * tau) / n), () => fn(j));
    }
    function cog(m, r, h, count) {
      ring(m, 0, 0, 0, r * 0.945, r * 0.19, h, Math.max(36, count * 2));
      cyl(m, 0, 0, 0, r * 0.27, h * 1.32, 22, 0.025);
      radial(6, () => box(m, 0, 0, r * 0.46, r * 0.155, h * 0.85, r * 0.66, 0.024));
      radial(count, () => box(m, 0, 0, r * 0.967, (r * 2.78) / count, h, r * 0.136, 0.02));
    }
    function shaft(m, x, y, z, r, d, n = 20) {
      local(chain(tr(x, y, z), X(PI / 2)), () => cyl(m, 0, 0, 0, r, d, n, 0.018));
    }
    const pedestal = part(() => {
      // Solid turned bands and a recessed brushed-steel dial.
      cyl(black, 0, -0.82, 0, 3.57, 0.23, 96, 0.073);
      cyl(gold, 0, -0.701, 0, 3.79, 0.108, 104, 0.042);
      cyl(green, 0, -0.497, 0, 3.677, 0.346, 112, 0.045);
      ring(brass, 0, -0.596, 0, 3.707, 0.072, 0.03, 100);
      ring(gold, 0, -0.38, 0, 3.715, 0.082, 0.029, 100);
      cyl(obsidian, 0, -0.272, 0, 3.73, 0.15, 98);
      radial(lite ? 48 : 96, (j) => {
        box(j % 4 ? brass : pale, 0, -0.265, 3.725, 0.104, 0.127, 0.202, 0.018);
        if (j % (lite ? 2 : 4) === 0) box(gold, 0, -0.487, 3.676, 0.037, 0.134, 0.045);
      });
      cyl(gold, 0, -0.15, 0, 3.879, 0.126, 108, 0.044);
      cyl(ink, 0, -0.068, 0, 3.805, 0.086, 108, 0.02);
      ring(pale, 0, -0.036, 0, 3.746, 0.021, 0.054, 110);
      ring(gold, 0, -0.01, 0, 3.236, 0.062, 0.06, 100);
      cyl(black, 0, -0.025, 0, 3.14, 0.057, 96, 0.012);
      ring(brass, 0, 0.004, 0, 3.01, 0.018, 0.014, 90);
      radial(lite ? 72 : 144, (i) => {
        if (lite) i *= 2;
        const d = i % 12 === 0 ? 0.33 : i % 3 === 0 ? 0.2 : 0.097;
        box(i % 12 ? gold : glint, 0, -0.022, 3.67 - d / 2, i % 12 ? 0.023 : 0.061, 0.017, d);
      });
      radial(12, (i) => {
        cyl(gun, 0, 0.014, 3.116, 0.052, 0.039, 8);
        box(obsidian, 0, 0.037, 3.116, 0.078, 0.006, 0.017);
        if (i % 2 === 0) box(amber, 0, -0.486, 3.68, 0.205, 0.037, 0.044);
      });
    });

    // Science. A brass model of an atom, a telescope and a stack of books.
    const laboratory = part(() => {
      ring(brass, 0, 0.01, 0, 1.4, 0.023, 0.018);
      cyl(gun, 0, 0.106, 0, 1.04, 0.19, 48, 0.052);
      cyl(gold, 0, 0.22, 0, 0.974, 0.09, 56, 0.024);
      turn(
        green,
        0,
        0,
        0,
        [
          [0.88, 0.26],
          [0.795, 0.32],
          [0.78, 0.48],
          [0.48, 0.63],
          [0.42, 0.8],
          [0.32, 0.86],
          [0, 0.86],
        ],
        56,
      );
      cyl(brass, 0, 0.48, 0, 0.83, 0.063, 56, 0.026);
      cyl(pale, 0, 0.795, 0, 0.48, 0.062, 48, 0.018);

      // Fork supporting the central spindle.
      for (const side of [-1, 1]) {
        const p = [side * 0.61, 0.35, 0],
          q = [side * 2.57, 1.12, 0],
          a = [side * 2.71, 3.47, 0];
        pipe(gold, p, q, 0.071);
        pipe(gold, q, a, 0.071);
        ball(brass, ...q, 0.14);
        shaft(brass, ...a, 0.176, 0.29);
        shaft(pale, side * 2.71, 3.47, 0.14, 0.105, 0.086);
      }
      pipe(steel, [-2.71, 3.47, 0], [2.71, 3.47, 0], 0.034);
      // Books with brass spine bands, inset pages and a cloth bookmark.
      function book(x, y, z, a, cloth) {
        local(chain(tr(x, y, z), Y(a)), () => {
          box(ivory, 0, 0.164, 0, 1.37, 0.234, 1.125, 0.034);
          for (let j = 1; j < 5; j++) box(mat(0xc69f65), 0, 0.047 + j * 0.045, 0.562, 1.33, 0.007, 0.004);
          for (const yy of [0.042, 0.294]) box(cloth, 0, yy, 0, 1.54, 0.064, 1.23, 0.035);
          box(cloth, -0.7, 0.17, 0, 0.156, 0.27, 1.22, 0.036);
          for (const zz of [-0.46, -0.32, 0.32, 0.46]) box(gold, -0.71, 0.17, zz, 0.166, 0.3, 0.048);
          box(gold, 0.026, 0.33, 0, 0.66, 0.012, 0.45);
          box(cloth, 0.026, 0.341, 0, 0.59, 0.013, 0.38);
          box(red, 0.34, 0.12, 0.62, 0.15, 0.02, 0.33);
        });
      }
      book(-1.38, 0.01, 1.7, 0.13, blue);
      book(-1.4, 0.336, 1.71, -0.17, red);
      book(-1.36, 0.67, 1.68, 0.034, green);
      local(chain(tr(1.81, 0.02, 1.06), Y(-0.19)), () => {
        for (const [x, z] of [
          [-0.63, 0.34],
          [0.52, 0.43],
          [0.04, -0.69],
        ]) {
          pipe(brass, [x, 0.04, z], [0, 1.31, 0], 0.052);
          cyl(black, x, 0.063, z, 0.083, 0.124, 10);
        }
        shaft(gun, 0, 1.32, 0, 0.182, 0.44);
        shaft(pale, 0, 1.32, 0.21, 0.113, 0.084);
        local(chain(tr(0, 1.52, 0), Z(-1.07)), () => {
          cyl(gold, 0, 0.04, 0, 0.174, 1.47);
          cyl(black, 0, -0.84, 0, 0.092, 0.35);
          for (const y of [-0.66, -0.32, 0.35, 0.69]) cyl(brass, 0, y, 0, 0.195, 0.06);
          cyl(green, 0, 0.76, 0, 0.272, 0.34);
          cyl(pale, 0, 0.94, 0, 0.3, 0.081);
          cyl(ink, 0, 0.99, 0, 0.24, 0.052);
          ball(jade, 0, 1, 0, 0.184, 20, 0.054);
          cyl(black, 0, -1, 0, 0.14, 0.104);
        });
      });
    });
    const nucleus = part(() => {
      ball(copper, 0, 0, 0, 0.445);
      for (let i = 0; i < 13; i++) {
        const b = Math.acos(1 - (2 * (i + 0.5)) / 13),
          a = i * 2.4;
        ball(
          [red, steel, gold, red][i % 4],
          0.532 * cos(a) * sin(b),
          0.533 * cos(b),
          0.532 * sin(a) * sin(b),
          0.303,
          20,
        );
      }
    });
    const orbits = [2.26, 1.91, 1.56].map((r, i) => {
      const hoop = part(() => {
        ring(i === 1 ? steel : gold, 0, 0, 0, r, 0.073, 0.108, 108);
        ring(i === 1 ? mint : glint, 0, 0, 0, r + 0.004, 0.007, 0.026, 108);
        radial(30, (j) => box(j % 5 ? brass : gold, 0, 0, r - 0.04, 0.036, 0.122, j % 5 ? 0.083 : 0.124));
      });
      const bead = part(() => {
        ball(i === 1 ? pale : jade, 0, 0, r, 0.204, 22);
        ring(glint, 0, 0, r, 0.21, 0.026, 0.033, 24);
        for (let j = 1; j <= 10; j++) {
          const a = -0.061 * j - 0.116;
          ball(i === 1 ? glint : mint, r * sin(a), 0, r * cos(a), 0.06 - j * 0.004, 8);
        }
      });
      return { hoop, bead };
    });
    function labScene(t, add) {
      add(laboratory);
      add(nucleus, chain(tr(0, 3.47, 0), Y(t * 0.54), X(t * 0.33)));
      for (let i = 0; i < 3; i++) {
        const plane = chain(tr(0, 3.47, 0), X(-0.27), Z([1.035, -1.035, 0][i] + 0.14 * t), X(0.43));
        add(orbits[i].hoop, plane);
        add(orbits[i].bead, multiply(plane, Y(t * (1.018 + i * 0.32) + 1 + i * 2.06)));
      }
    }

    // Piemonte. The distinctive square dome of Turin's Mole Antonelliana,
    // with a tiny riverside arcade, cypress trees and a folded paper glider.
    const roof = mat(0x295a63, 0.55),
      tile = mat(0xb65633, 0.23),
      sandstone = mat(0xe8bc82, 0.12);
    const skyStone = mat(0x7198a3),
      snow = mat(0xf3f9ff, 0.08);
    const hillside = mat(0x294857, 0.14),
      grass = mat(0x376d52, 0.16);
    function peak(x, y, z, r, h, turnBy) {
      local(chain(tr(x, y, z), Y(turnBy)), () => {
        const top = [0.09, h, 0],
          outer = [],
          line = [];
        for (let i = 0; i < 10; i++) {
          const a = (i * tau) / 10,
            depth = r * (i % 2 ? 0.68 : 1),
            b = i % 2 ? 0.89 : 0.71;
          const base = direction(0, 0, 0, depth, a);
          base[2] *= 0.72;
          outer.push(base);
          line.push(top.map((n, j) => n * b + base[j] * (1 - b) * 1.13));
        }
        for (let i = 0; i < 10; i++) {
          const j = (i + 1) % 10;
          face(i % 2 ? hillside : skyStone, [outer[i], outer[j], line[j], line[i]]);
          face(snow, [line[i], line[j], top]);
        }
      });
    }
    function tree(x, z, h) {
      cyl(brass, x, 0.3, z, 0.039, 0.38, 8);
      turn(
        green,
        x,
        0.34,
        z,
        [
          [0, 0],
          [0.12 * h, 0.03],
          [0.145 * h, h * 0.24],
          [0.09 * h, h * 0.7],
          [0.01, h],
        ],
        8,
      );
    }
    function facade(x, z, h, m, a) {
      local(chain(tr(x, 0.14, z), Y(a)), () => {
        box(m, 0, h / 2, 0, 0.77, h, 0.72);
        box(sandstone, 0, h - 0.05, 0, 0.83, 0.09, 0.78);
        box(ink, 0, h + 0.018, 0, 0.86, 0.068, 0.78);
        const e = [-0.445, h + 0.054, 0.434],
          f = [0.445, h + 0.054, 0.434],
          g = [0.445, h + 0.054, -0.434],
          k = [-0.445, h + 0.054, -0.434];
        const l = [-0.24, h + 0.343, 0],
          r = [0.24, h + 0.343, 0];
        face(tile, [e, f, r, l]);
        face(copper, [f, g, r]);
        face(tile, [g, k, l, r]);
        face(copper, [k, e, l]);
        box(ivory, -0.22, h + 0.233, -0.18, 0.092, 0.365, 0.11);
        box(brass, -0.22, h + 0.42, -0.18, 0.13, 0.047, 0.16);
        for (const side of [-1, 1]) {
          local(Y(side === 1 ? 0 : PI), () => {
            for (let i = 0; i < 3; i++) {
              const x = -0.235 + 0.236 * i;
              box(ink, x, 0.22, 0.367, 0.162, 0.39, 0.03);
              shaft(ink, x, 0.41, 0.364, 0.081, 0.038, 8);
              box(i === 1 ? amber : green, x, 0.26, 0.389, 0.1, 0.23, 0.018);
              for (let y = 0.69; y < h - 0.056; y += 0.37) {
                box(black, x, y, 0.37, 0.142, 0.234, 0.048);
                box((i + (y > 0.86 ? 1 : 0)) % 2 === 1 ? amber : sea, x, y, 0.397, 0.073, 0.159, 0.021);
                box(ivory, x, y - 0.118, 0.398, 0.181, 0.032, 0.092);
              }
            }
          });
        }
      });
    }
    const city = part(() => {
      cyl(roof, 0, 0.071, 0, 2.954, 0.113, 72, 0.024);
      cyl(sea, 0, 0.14, 0, 2.897, 0.057, 72);
      cyl(grass, 0, 0.173, -0.608, 2.288, 0.072, 60, 0.023);
      peak(0.04, 0.13, -2.09, 1.19, 2.84, 0.36);
      peak(-1.41, 0.13, -1.35, 1.0, 3.34, 0.1);
      peak(1.28, 0.131, -1.45, 1.14, 2.62, 0.5);
      peak(1.96, 0.145, -0.92, 0.8, 2.12, 0);
      peak(-2.2, 0.138, -0.75, 0.67, 2.2, 0.21);
      local(chain(tr(0, 0.172, -0.31), Y(-0.23)), () => {
        box(mat(0xc69b6a), 0, 0.57, 0, 1.52, 1.11, 1.52, 0.054);
        for (let level = 0; level < 4; level++) {
          box(level % 2 ? gold : ivory, 0, 0.35 + level * 0.32, 0, 1.62, 0.053, 1.62);
        }
        box(sandstone, 0, 1.36, 0, 1.6, 0.402, 1.6);
        box(black, 0, 1.845, 0, 1.52, 0.69, 1.52);
        radial(4, () => {
          for (let i = -3; i <= 3; i++) {
            box(ivory, i * 0.235, 1.84, 0.84, 0.077, 0.68, 0.1);
            if (i !== 3) box(i % 2 === 0 ? glint : amber, i * 0.235 + 0.117, 1.86, 0.765, 0.107, 0.47, 0.036);
            if (i % 2 === 0) {
              box(blue, i * 0.206, 0.8, 0.76, 0.136, 0.78, 0.065);
              box(amber, i * 0.206, 0.78, 0.8, 0.082, 0.56, 0.026);
            }
          }
        });
        box(gold, 0, 1.518, 0, 1.966, 0.086, 1.966);
        box(ivory, 0, 2.17, 0, 1.92, 0.12, 1.92, 0.02);
        box(brass, 0, 2.266, 0, 2.017, 0.07, 2.017, 0.02);
        // Loft four curved roof faces over diminishing square sections.
        function width(t) {
          return 0.256 + 0.691 * Math.pow(1 - t, 1.83);
        }
        radial(4, () => {
          for (let j = 0; j < 11; j++) {
            const a = width(j / 11),
              b = width((j + 1) / 11),
              lo = 2.3 + (1.47 * j) / 11,
              hi = lo + 1.47 / 11;
            face(roof, [
              [-a, lo, a],
              [a, lo, a],
              [b, hi, b],
              [-b, hi, b],
            ]);
            for (let i = -3; i <= 2; i++) {
              const t = i / 3;
              face(i === -3 ? pale : gold, [
                [a * t - 0.013, lo, a + 0.012],
                [a * t + 0.013, lo, a + 0.012],
                [b * t + 0.013, hi, b + 0.012],
                [b * t - 0.013, hi, b + 0.012],
              ]);
            }
          }
        });
        box(pale, 0, 3.79, 0, 0.68, 0.075, 0.68);
        box(amber, 0, 4.039, 0, 0.462, 0.439, 0.462);
        radial(4, () => {
          for (let i = -1; i <= 1; i++) box(ink, i * 0.25, 4.03, 0.25, 0.064, 0.45, 0.062);
        });
        box(gold, 0, 4.28, 0, 0.7, 0.073, 0.7);
        turn(
          roof,
          0,
          0,
          0,
          [
            [0.464, 4.31],
            [0.208, 4.62],
            [0.118, 5.04],
            [0.03, 5.64],
          ],
          8,
        );
        for (const [y, r] of [
          [4.62, 0.24],
          [4.77, 0.196],
          [5.06, 0.146],
          [5.47, 0.084],
        ])
          cyl(gold, 0, y, 0, r, 0.046, 12);
        cyl(pale, 0, 5.73, 0, 0.021, 0.53, 10);
        ball(gold, 0, 5.91, 0, 0.074, 12);
      });
      const ochre = mat(0xe49a45, 0.1),
        rose = mat(0xc96e54, 0.09);
      for (const [i, z, h, m, a] of [
        [-2.27, 0.32, 1.35, ochre, -0.56],
        [-1.59, 0.88, 1.08, rose, -0.64],
        [-0.84, 1.312, 0.965, ivory, -0.36],
        [2.29, 0.194, 1.48, rose, 0.7],
        [1.69, 0.88, 1.23, ochre, 0.7],
        [0.99, 1.37, 0.97, ivory, 0.44],
      ])
        facade(i, z, h, m, a);
      for (const [x, z, h] of [
        [1.13, 0.437, 1.6],
        [-1.23, 0.24, 1.9],
        [1.624, -0.2, 1.48],
        [-1.75, -0.35, 1.63],
        [1.76, 1.63, 0.97],
        [-1.97, 1.36, 0.81],
        [-0.41, 0.97, 1.2],
        [0.57, 1.39, 0.8],
      ])
        tree(x, z, h);
      // A small, single-arch bridge across the water.
      for (let i = -10; i <= 10; i++) {
        const x = i * 0.116,
          y = 0.18 + 0.47 * sqrt(1 - (i / 11) ** 2);
        box(ivory, x, y, 2.028, 0.124, 0.155, 0.371);
        if (i % 2 === 0) box(brass, x, y + 0.145, 2.2, 0.033, 0.133, 0.035);
        if (i !== 10) {
          const next = 0.18 + 0.47 * sqrt(1 - ((i + 1) / 11) ** 2);
          pipe(gold, [x, y + 0.21, 2.2], [x + 0.116, next + 0.21, 2.2], 0.024, 6);
        }
      }
      for (const side of [-1, 1]) {
        cyl(sandstone, side * 1.25, 0.345, 2, 0.19, 0.36, 8);
        cyl(black, side * 1.25, 0.726, 2, 0.028, 0.407, 9);
        ball(glint, side * 1.25, 0.97, 2, 0.085, 12);
      }
      for (let j = 0; j < 16; j++) {
        const x = sin(15.4 * j) * 1.51,
          z = 2.38 + 0.422 * cos(j * 8.7) - x * x * 0.23;
        box(j % 2 ? jade : pale, x, 0.173, z, 0.071 + 0.114 * cos(j) ** 2, 0.007, 0.012);
      }
    });
    const glider = part(() => {
      const tip = [0.65, 0, 0],
        keel = [-0.295, -0.153, 0];
      for (const d of [-1, 1]) {
        const outer = [-0.488, 0.102, d * 0.415],
          inner = [-0.252, 0.016, 0.054 * d];
        face(ivory, [tip, inner, outer]);
        face(gold, [tip, keel, inner]);
        pipe(copper, tip, outer, 0.013, 5);
      }
    });
    function cityScene(t, add) {
      add(city);
      const a = -0.69 + t * 0.55;
      add(glider, chain(Y(a), tr(0, 3.37 + sin(a * 2) * 0.47, 2.57), Z(0.18 * cos(a * 2)), X(-0.4)));
    }

    // Industrial engineering. One infeed and two colour-coded outfeeds.
    const industrial = mat(0xf58216, 0.27),
      enamel = mat(0xffad27, 0.23),
      rubber = mat(0x102126, 0.06);
    const armX = -1.37,
      armZ = -0.37,
      armY = 1.73,
      L1 = 2.78,
      L2 = 2.54;
    const cartons = [jade, enamel],
      lanes = [0.26, 1.72],
      feedX = 1.12;
    const bench = part(() => {
      function line(x, z, len, color) {
        local(tr(x, 0, z), () => {
          for (const d of [-1, 1]) {
            for (const e of [-1, 1]) {
              box(gun, d * 0.42, 0.208, e * (len * 0.5 - 0.26), 0.143, 0.416, 0.154, 0.025);
              box(brass, d * 0.42, 0.05, e * (len * 0.5 - 0.26), 0.216, 0.088, 0.235, 0.017);
            }
            box(color, 0.547 * d, 0.5, 0, 0.138, 0.266, len + 0.048, 0.032);
            box(steel, 0.55 * d, 0.652, 0, 0.156, 0.05, len + 0.043, 0.028);
            box(ink, d * 0.587, 0.525, 0, 0.074, 0.08, len - 0.08);
          }
          box(rubber, 0, 0.433, 0, 1.04, 0.165, len, 0.07);
          const count = Math.round(len / 0.206);
          for (let j = 0; j < count; j++) {
            const z = -len * 0.5 + ((j + 0.5) * len) / count;
            pipe(j % 3 === 0 ? gun : steel, [-0.493, 0.555, z], [0.493, 0.555, z], 0.095, 14);
          }
          box(black, 0, 0.431, len * 0.5 + 0.021, 1.207, 0.178, 0.105, 0.015);
          box(color, 0, 0.447, len * 0.5 + 0.079, 1.055, 0.124, 0.026, 0.012);
          for (const s of [-1, 1]) shaft(steel, 0.539 * s, 0.464, len * 0.5 + 0.074, 0.039, 0.026, 8);
          for (let j = -2; j <= 2; j++)
            local(chain(tr(j * 0.175, 0.442, len * 0.5 + 0.096), Z(-0.41)), () =>
              box(ink, 0, 0, 0, 0.078, 0.123, 0.008),
            );
        });
      }
      line(feedX, -1.254, 2.49, steel);
      line(lanes[0], 1.5, 1.996, jade);
      line(lanes[1], 1.31, 1.616, enamel);
      // Foundation, ring bearing, motor and control console.
      local(tr(armX, 0, armZ), () => {
        cyl(black, 0, 0.091, 0, 1.128, 0.172, 48, 0.048);
        cyl(brass, 0, 0.216, 0, 1.039, 0.099, 48, 0.028);
        cyl(gun, 0, 0.342, 0, 0.844, 0.183, 44, 0.038);
        cyl(steel, 0, 0.407, 0, 0.867, 0.048, 44);
        radial(12, () => cyl(ink, 0, 0.28, 0.951, 0.054, 0.067, 6));
        cyl(industrial, 0, 0.512, 0, 0.772, 0.158, 48, 0.044);
        cyl(ink, 0, 0.64, 0, 0.676, 0.117, 40, 0.027);
        cyl(mint, 0, 0.641, 0, 0.682, 0.043, 48);
      });
      for (const [z, col] of [
        [-0.93, steel],
        [1.486, jade],
        [1.486, enamel],
      ]) {
        const x = z < 0 ? feedX : col === enamel ? lanes[1] : lanes[0];
        for (const d of [-1, 1]) {
          box(black, x + d * 0.56, 0.805, z, 0.166, 0.25, 0.115, 0.027);
          box(col === enamel ? amber : mint, x + d * 0.56, 0.96, z, 0.124, 0.06, 0.062, 0.019);
        }
      }
      local(chain(tr(-1.53, 0, 1.438), Y(-0.25)), () => {
        box(blue, 0, 0.43, 0, 1.23, 0.84, 0.88, 0.084);
        box(steel, 0, 0.826, 0, 1.29, 0.116, 0.91, 0.045);
        box(ink, 0, 0.452, 0.43, 1.1, 0.599, 0.046, 0.03);
        for (let j = 0; j < 5; j++) box(gun, -0.207, 0.259 + 0.094 * j, 0.472, 0.47, 0.042, 0.052, 0.017);
        for (let j = 0; j < 2; j++) shaft(j ? mint : amber, 0.28, 0.478 + 0.146 * j, 0.469, 0.046, 0.042, 10);
        cyl(yellow, 0.371, 0.938, 0, 0.161, 0.084, 18);
        cyl(red, 0.371, 1.04, 0, 0.127, 0.179, 20, 0.033);
        local(chain(tr(-0.169, 1.015, -0.045), X(0.72)), () => {
          box(black, 0, 0, 0, 0.653, 0.113, 0.56, 0.044);
          box(sea, 0, 0.057, 0, 0.565, 0.024, 0.463);
          for (let k = 0; k < 6; k++) {
            const h = 0.12 + 0.137 * (1 + cos(k * 2.32)) * 0.85;
            box(mint, -0.209 + k * 0.084, 0.072, 0.16 - h * 0.5, 0.048, 0.016, h);
          }
        });
      });
      // Stack light at the rear.
      const bx = -2.372,
        bz = -1.235;
      cyl(brass, bx, 0.135, bz, 0.188, 0.26, 20, 0.041);
      cyl(steel, bx, 1.253, bz, 0.053, 2.226, 16);
      for (const [j, m] of [red, amber, mint].entries()) {
        cyl(black, bx, 2.313 + 0.305 * j, bz, 0.16, 0.09, 24);
        cyl(m, bx, 2.461 + 0.305 * j, bz, 0.139, 0.23, 24);
      }
      cyl(ink, bx, 3.248, bz, 0.168, 0.118, 24, 0.027);
    });
    const axis = part(() => {
      cyl(enamel, 0, -0.938, 0, 0.781, 0.224, 40, 0.06);
      box(industrial, 0, -0.583, 0, 1.115, 0.673, 1.127, 0.15);
      box(enamel, 0, -0.264, 0, 0.943, 0.642, 1.18, 0.102);
      for (const d of [-1, 1]) shaft(enamel, 0, 0, d * 0.459, 0.514, 0.28, 30);
      box(ink, -0.618, -0.487, 0, 0.246, 0.618, 0.81, 0.058);
      for (let i = -2; i <= 2; i++) box(gun, -0.753, -0.489, 0.128 * i, 0.047, 0.426, 0.068);
    });
    function hub(x, r, w) {
      shaft(gun, x, 0, 0, r, w, 36);
      for (const d of [-1, 1]) {
        const z = w * 0.5 * d;
        shaft(rubber, x, 0, z, r * 0.88, 0.093, 36);
        shaft(steel, x, 0, z + 0.05 * d, r * 0.656, 0.07, 28);
        shaft(ink, x, 0, z + 0.084 * d, r * 0.486, 0.047, 24);
        shaft(gold, x, 0, z + 0.12 * d, r * 0.323, 0.064, 8);
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          shaft(gold, x + sin(a) * r * 0.756, cos(a) * r * 0.756, z + 0.055 * d, 0.029, 0.046, 6);
        }
      }
    }
    function cable(m, points, r) {
      let prev = points[0];
      for (let i = 1; i <= 16; i++) {
        const t = i / 16,
          s = 1 - t;
        const p = points[0].map(
          (a, k) =>
            a * s * s * s +
            3 * points[1][k] * t * s * s +
            3 * points[2][k] * t * t * s +
            points[3][k] * t * t * t,
        );
        pipe(m, prev, p, r, 8);
        prev = p;
      }
    }
    const boom = part(() => {
      box(industrial, L1 / 2, 0, 0, L1, 0.936, 0.716, 0.159);
      for (const d of [-1, 1]) {
        box(enamel, 1.364, 0, d * 0.349, 2.01, 0.794, 0.126, 0.061);
        box(ink, 1.34, 0, d * 0.41, 1.38, 0.296, 0.037, 0.07);
        box(steel, 1.33, 0, d * 0.43, 1.188, 0.124, 0.042, 0.035);
        for (let i = 0; i < 3; i++) box(gun, 0.92 + i * 0.319, 0, d * 0.453, 0.069, 0.193, 0.043, 0.019);
      }
      for (const [r, m, z] of [
        [0.085, ink, 0.04],
        [0.042, copper, 0.19],
      ]) {
        cable(
          m,
          [
            [0.24, 0.35, z],
            [0.66, 1.166, z],
            [2.54, 0.41, z],
            [2.72, 0.378, z],
          ],
          r,
        );
      }
      box(gun, 1.18, 0.576, 0, 0.097, 0.343, 0.534, 0.03);
      hub(0, 0.468, 1.232);
    });
    const jib = part(() => {
      box(enamel, 1.23, 0.052, 0, 2.49, 0.614, 0.663, 0.112);
      box(industrial, 1.108, -0.175, 0, 1.984, 0.326, 0.724, 0.068);
      for (const d of [-1, 1]) {
        box(ink, 1.213, 0.113, d * 0.33, 1.3, 0.269, 0.043, 0.018);
        for (let j = 0; j < 6; j++)
          local(chain(tr(0.749 + j * 0.182, 0.107, d * 0.36), Z(0.44)), () =>
            box(gold, 0, 0, 0, 0.096, 0.196, 0.026),
          );
        for (const x of [0.669, 1.807]) shaft(steel, x, -0.155, d * 0.355, 0.046, 0.051, 8);
      }
      cable(
        ink,
        [
          [0.072, 0.36, 0],
          [0.328, 1.075, 0],
          [1.52, 0.45, 0],
          [2.43, 0.232, 0],
        ],
        0.075,
      );
      cable(
        brass,
        [
          [0.093, 0.345, 0.2],
          [0.381, 1.013, 0.2],
          [1.68, 0.325, 0.2],
          [2.45, 0.187, 0.21],
        ],
        0.054,
      );
      box(black, 1.24, 0.488, 0, 0.11, 0.369, 0.559, 0.04);
      hub(0, 0.535, 0.952);
      hub(L2, 0.328, 0.769);
    });
    const tool = part(() => {
      cyl(gun, 0, -0.248, 0, 0.216, 0.413, 26, 0.026);
      cyl(steel, 0, -0.303, 0, 0.274, 0.11, 28, 0.022);
      cyl(mint, 0, -0.388, 0, 0.259, 0.052);
      box(rubber, 0, -0.515, 0, 1.11, 0.185, 0.511, 0.073);
      box(steel, 0, -0.521, 0.27, 0.96, 0.082, 0.036);
      box(gun, 0, -0.488, 0.295, 0.36, 0.187, 0.075, 0.019);
      box(mint, 0, -0.488, 0.337, 0.23, 0.055, 0.02);
    });
    const finger = part(() => {
      box(industrial, 0, -0.824, 0, 0.135, 0.535, 0.41, 0.042);
      box(steel, 0, -1.111, 0, 0.17, 0.217, 0.412, 0.026);
      box(black, -0.057, -1.082, 0, 0.127, 0.286, 0.352, 0.013);
      shaft(ink, 0, -0.77, 0.201, 0.043, 0.048, 10);
    });
    const crate = cartons.map((color) =>
      part(() => {
        box(color, 0, 0, 0, 0.724, 0.724, 0.724, 0.052);
        box(ivory, 0, 0.007, 0, 0.15, 0.73, 0.736, 0.011);
        for (const d of [-1, 1]) {
          box(ivory, 0.193 * d, -0.081, 0.363 * d, 0.167, 0.144, 0.014);
          for (let i = 0; i < 5; i++)
            box(ink, (0.145 + i * 0.024) * d, -0.081, 0.375 * d, 0.01 + (i % 2) * 0.008, 0.091, 0.013);
        }
      }),
    );
    function armScene(t, add) {
      add(bench);
      // Pick, lift, slew, place and return. The payload and the gripper
      // share one trajectory while the jaws are closed.
      const cycle = t / 5.2,
        u = cycle % 1,
        lane = Math.floor(cycle) % 2;
      const ramp = (a, b) => smooth((u - a) / (b - a));
      const travel = ramp(0.346, 0.61) - ramp(0.868, 1);
      const x = feedX + (lanes[lane] - feedX) * travel,
        z = -0.501 + 1.534 * travel;
      const load = 1.73 * (ramp(0.263, 0.409) - ramp(0.573, 0.732));
      const lift = load + 1.135 * (1 - ramp(0.062, 0.197) + ramp(0.805, 0.908));
      const height = 2.056 + lift;
      const reach = Math.hypot(x - armX, z - armZ),
        v = height - armY;
      const bend = -Math.acos(clamp((reach * reach + v * v - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
      const rise = Math.atan2(v, reach) - Math.atan2(L2 * sin(bend), L1 + L2 * cos(bend));
      const base = chain(tr(armX, armY, armZ), Y(Math.atan2(armZ - z, x - armX)));
      const upper = multiply(base, Z(rise));
      add(axis, base);
      add(boom, upper);
      add(jib, chain(upper, tr(L1), Z(bend)));
      add(tool, tr(x, height, z));
      const gap = 0.482 + 0.151 * (1 - ramp(0.203, 0.261) + ramp(0.74, 0.791));
      for (const d of [-1, 1]) add(finger, chain(tr(x + gap * d, height, z), Y(d === 1 ? 0 : PI)));
      const scale = ramp(0, 0.059) - ramp(0.932, 1);
      if (scale > 0.001) {
        const delta = -1.506 * (1 - ramp(0.046, 0.18)) + (lane === 0 ? 1.06 : 0.681) * ramp(0.826, 0.972);
        const pos = tr(x, 0.65 + scale * 0.362 + load, z + delta);
        if (u > 0.805) {
          pos[12] = lanes[lane];
          pos[14] = 1.033 + delta;
        }
        pos[0] = pos[5] = pos[10] = scale;
        add(crate[lane], pos);
      }
    }

    const scenes = [labScene, cityScene, armScene];
    function drawList(scene, t) {
      const parts = [[pedestal, tr()]];
      scenes[scene](t, (piece, m = tr()) => parts.push([piece, m]));
      return parts;
    }
    const scan = part(() =>
      face(amber, [
        [-3.22, 0, -3.22],
        [3.22, 0, -3.22],
        [3.22, 0, 3.22],
        [-3.22, 0, 3.22],
      ]),
    );
    const vertices = data.subarray(0, offset);
    data = null;
    return { vertices, drawList, scan };
  }

  // The shadow and colour passes share one vertex buffer. The camera has a
  // long focal length to keep the proportions of the desktop models legible.
  function makeRenderer(gl) {
    const header = `
     attribute vec3 pos,normal;
     attribute vec4 finish;
     uniform mat4 model;
     uniform vec3 front,right,up;
     uniform vec2 scale;
     varying vec3 p;
     const vec3 light=vec3(-.4663,.8249,.3199);
     vec3 fromLamp(vec3 v){
       return vec3(dot(v,vec3(.5657,0.,.8246)),dot(v,vec3(.6803,.5659,-.4666)),-dot(v,light))*.165;
     }
    `;
    const source =
      header +
      `
      varying vec3 N;
      varying vec4 base;
      void main(){
        p=(model*vec4(pos,1.)).xyz;
        vec3 q=p-vec3(0,1.93,0);
        N=mat3(model)*normal;base=finish;
        float z=dot(q,front);
        gl_Position=vec4(scale*vec2(dot(q,right),dot(q,up)),-z*.08,1.-z*.026);
      }`;
    const common = `precision highp float;
      varying vec3 p;
      uniform float cut;
      vec2 packZ(float z){
        vec2 t=fract(vec2(1.,255.)*z);
        return vec2(t.x-t.y/255.,t.y);
      }`;
    const lampProgram = program(
      header +
        `
        void main(){
          p=(model*vec4(pos,1.)).xyz;
          gl_Position=vec4(fromLamp(p-vec3(0,1.9,0)),1.);
        }`,
      common +
        `
        void main(){
          if(p.y>cut)discard;
          gl_FragColor=vec4(packZ(gl_FragCoord.z),0.,1.);
        }`,
    );
    const viewProgram = program(
      source,
      common +
        `
      varying vec3 N;
      varying vec4 base;
      uniform sampler2D depths;
      uniform vec3 front;
      uniform float casting,stepSize;
      const vec3 light=vec3(-.4663,.8249,.3199);
      vec3 fromLamp(vec3 v){
        return vec3(dot(v,vec3(.5657,0.,.8246)),dot(v,vec3(.6803,.5659,-.4666)),-dot(v,light))*.165;
      }
      float shadowAt(vec3 q,vec2 o){
        float z=dot(texture2D(depths,q.xy+o*stepSize).rg,vec2(1.,1./255.));
        return smoothstep(-.0015,.0015,z-q.z);
      }
      float panel(vec3 r,vec3 dir,float w){
         return pow(max(dot(r,normalize(dir)),.0),w);
      }
      void main(){
        if(p.y>cut)discard;
        vec3 n=normalize(N),v=normalize(front*38.46+vec3(0,1.93,0)-p);
        vec3 r=reflect(-v,n);
        float k=base.a;
        float nl=max(dot(n,light),0.);
        float f=pow(1.-clamp(dot(n,v),0.,1.),3.);
        vec3 q=fromLamp(p+n*.017-vec3(0,1.9,0))*.5+.5;
        q.z-=.0012;
        float sh=1.;
        if(casting>.5&&nl>.001){
          sh=.25*(shadowAt(q,vec2(-.5,-.78))+shadowAt(q,vec2(.78,-.5))+shadowAt(q,vec2(.5,.78))+shadowAt(q,vec2(-.78,.5)));
        }
        vec3 material=base.rgb;
        float a=clamp(n.y*.5+.5,0.,1.);
        vec3 ambient=mix(vec3(.29,.34,.37),vec3(.83,.88,.9),a);
        vec3 lit=material*(ambient*.79+nl*vec3(.73,.69,.61)*sh+.21*max(.0,dot(n,vec3(.84,.1,.51))));
        // Broad reflections of a warm key light and two vertical softboxes.
        vec3 env=mix(vec3(.55,.32,.24),vec3(.13,.22,.26),smoothstep(-.7,-.1,r.y));
        env+=vec3(.55,.63,.68)*smoothstep(.08,.58,r.y);
        env+=vec3(1.,.88,.69)*pow(1.-abs(clamp(r.y-.26,-1.,1.)),16.)*.85;
        env+=vec3(1.1,.97,.79)*panel(r,vec3(-.9,.32,.6),10.);
        env+=vec3(.69,1.,1.)*panel(r,vec3(.9,.15,-.35),15.);
        env+=vec3(1.15,1.08,1.)*panel(r,vec3(-.1,.85,-.61),24.);
        float key=panel(r,light,56.)*sh;
        float strip=pow(max(.0,1.-abs(r.x-.40)),38.)*smoothstep(-.1,.4,r.z);
        vec3 spec=vec3(1.,.96,.84)*(key+.66*strip);
        vec3 color=mix(lit,material*(env+nl*sh*.48),k*.75);
        color+=spec*(.09+k*.8)+vec3(.66,.95,1.)*f*(.12+.5*k);
        color+=vec3(.11,.32,.29)*pow(max(0.,dot(n,vec3(.62,.29,-.72))),4.);
        color*=mix(.77,1.,smoothstep(0.,.38,abs(p.y)));
        if(k>1.5)color=material;
        color=mix(color,vec3(1.,.87,.48),1.-smoothstep(.0,.085,cut-p.y));
        gl_FragColor=vec4(color,1.);
      }`,
    );
    // A moving section plane reveals each model from the base upward.
    const scanProgram = program(
      source,
      common +
        `
      void main(){
        float r=length(p.xz);
        float radius=3.05-1.48*smoothstep(3.5,6.,cut);
        float edge=abs(radius-r);
        float a=atan(p.z+.00001,p.x)+cut;
        float streak=smoothstep(.55,1.,sin(a*3.));
        float core=1.-smoothstep(.0,.035,edge);
        float halo=1.-smoothstep(.0,.29,edge);
        float marks=step(.1,sin(a*62.))*(1.-smoothstep(.0,.025,abs(radius-r-.114)));
        float opacity=(.059+.027*cos(35.*p.x))*step(r,radius)+.22*halo*halo
          +.34*marks+core*(.55+.44*streak);
        opacity*=1.-smoothstep(5.0,6.14,cut);
        gl_FragColor=vec4(mix(vec3(1.,.66,.21),vec3(1.,.97,.68),core),opacity);
      }`,
    );
    function program(vertex, fragment) {
      const p = gl.createProgram();
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      ["pos", "normal", "finish"].forEach((name, i) => gl.bindAttribLocation(p, i, name));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u = { p };
      for (const name of ["model", "front", "right", "up", "scale", "cut", "casting", "stepSize", "depths"])
        u[name] = gl.getUniformLocation(p, name);
      return u;
    }
    // Swap to simpler curved parts on a slow renderer. Only keep one
    // mesh on the GPU, regardless of how long the visitor stays.
    let drawList, scan, high;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, 12 * i);
    }
    function meshes(detail) {
      const built = workshop(!detail);
      gl.bufferData(gl.ARRAY_BUFFER, built.vertices, gl.STATIC_DRAW);
      drawList = built.drawList;
      scan = built.scan;
      high = detail;
    }
    meshes(true);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const S = gl.canvas.clientWidth < 450 ? 640 : 1024;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    const map = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, map);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, gl.createRenderbuffer());
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S);
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.RENDERBUFFER,
      gl.getParameter(gl.RENDERBUFFER_BINDING),
    );
    const valid = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    function pass(p, items, cut) {
      gl.uniform1f(p.cut, cut);
      for (const [part, m] of items) {
        gl.uniformMatrix4fv(p.model, false, m);
        gl.drawArrays(gl.TRIANGLES, part.first, part.count);
      }
    }
    return function render(scene, t, yaw, tilt, cut, detail) {
      if (detail !== high) meshes(detail);
      // The tower roof, mountains and glider have two-sided surfaces.
      if (scene !== 1 && cut > 6.14) gl.enable(gl.CULL_FACE);
      else gl.disable(gl.CULL_FACE);
      const items = drawList(scene, t),
        cast = valid && detail;
      if (cast) {
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, map);
        gl.viewport(0, 0, S, S);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(lampProgram.p);
        pass(lampProgram, items, cut);
      }
      const v = viewProgram;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(v.p);
      gl.uniform1i(v.depths, 0);
      gl.uniform1f(v.stepSize, 1 / S);
      gl.uniform1f(v.casting, cast ? 1 : 0);
      const x = sin(yaw),
        z = cos(yaw),
        h = cos(tilt),
        y = sin(tilt);
      const ratio = gl.drawingBufferWidth / gl.drawingBufferHeight,
        span = Math.max(8.88, 9.28 / ratio);
      function camera(program) {
        gl.uniform3f(program.front, x * h, y, z * h);
        gl.uniform3f(program.right, z, 0, -x);
        gl.uniform3f(program.up, -x * y, h, -z * y);
        gl.uniform2f(program.scale, 2 / (ratio * span), 2 / span);
      }
      camera(v);
      pass(v, items, cut);
      if (cut < 6.14) {
        gl.useProgram(scanProgram.p);
        camera(scanProgram);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        pass(scanProgram, [[scan, tr(0, cut, 0)]], cut);
        gl.disable(gl.BLEND);
      }
    };
  }

  const find = (s) => root.querySelector(s);
  const stage = find(".turntable"),
    bar = find(".model-controls-row"),
    still = find("#still");
  const title = find("#exhibit-caption"),
    tip = find("#rotate-tip");
  const auto = find("#model-auto"),
    timer = auto.querySelector("circle");
  const choices = [...root.querySelectorAll(".select-model")];
  const models = [
    {
      title: "2020 · Science lab",
      name: "science",
      description: "Dhaka College. A model atom spins above a telescope and books.",
      angle: 0.175,
      pitch: 0.294,
      start: 0,
      dwell: 6.2,
    },
    {
      title: "2022 · Turin, Italy",
      name: "turin",
      description: "EDISU Piemonte scholarship. A paper plane circles Turin’s Mole Antonelliana.",
      angle: 0.31,
      pitch: 0.302,
      start: -0.28,
      dwell: 6.8,
    },
    {
      title: "AUST · Sorting arm",
      name: "arm",
      description: "Industrial engineering at AUST. A robot sorts packages onto two conveyors.",
      angle: -0.235,
      pitch: 0.38,
      start: 2.29,
      dwell: 10.4,
    },
  ];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const paused = () => reduce.matches || document.documentElement.classList.contains("motion-paused");
  let render,
    ready = false,
    visible = false,
    frame = 0,
    last = 0,
    slow = 0,
    detail = true;
  let selected = 0,
    shown = 0,
    clock = 0,
    age = 0,
    elapsed = 0,
    autoPlay = true;
  let intro = 0,
    yaw = 0,
    sway = 0,
    speed = 0,
    drag = null,
    changed = true;
  const stillURL = (i) => "model-" + models[i].name + ".webp";
  function setAuto(yes) {
    autoPlay = yes;
    auto.hidden = paused();
    bar.classList.toggle("no-cycle", auto.hidden);
    const label = yes ? "Pause automatic changes" : "Resume automatic changes";
    auto.setAttribute("aria-label", label);
    auto.title = label;
    auto.querySelector("path").setAttribute("d", yes ? "M8 5v14m8-14v14" : "M7 4L19 12L7 20Z");
    timer.style.strokeDashoffset = "1";
    elapsed = 0;
  }
  function describe() {
    choices.forEach((b, i) => b.setAttribute("aria-pressed", String(i === selected)));
    const scene = models[selected];
    title.textContent = scene.title;
    if (render) {
      surface.setAttribute(
        "aria-label",
        scene.description + " Drag horizontally or use the arrow keys to rotate. Home resets the view.",
      );
    } else {
      if (still.getAttribute("src") !== stillURL(selected)) {
        still.src = stillURL(selected);
        if (!paused())
          still.animate?.(
            [
              { opacity: 0.36, clipPath: "inset(82% 0 0)" },
              { opacity: 1, clipPath: "inset(0 0 0)" },
            ],
            { duration: 580, easing: "cubic-bezier(.26,.66,.29,1)" },
          );
      }
      still.alt = scene.description;
      tip.textContent = "0" + (selected + 1) + " of 03";
    }
  }
  function resetView() {
    yaw = 0;
    sway = 0;
    speed = 0;
    clock = 0;
    if (drag && surface.hasPointerCapture(drag.id)) surface.releasePointerCapture(drag.id);
    drag = null;
  }
  function request() {
    if (ready && visible && !frame && !document.hidden && !document.querySelector("dialog[open]")) {
      frame = requestAnimationFrame(tick);
    }
  }
  function invalidate() {
    changed = true;
    request();
  }
  function settle() {
    if (shown !== selected) {
      resetView();
      shown = selected;
      age = 0;
    }
    intro = 1;
    speed = 0;
    invalidate();
  }
  function choose(index, manual = true) {
    if (manual) setAuto(false);
    elapsed = 0;
    selected = (index + models.length) % models.length;
    describe();
    if (!render || paused()) settle();
    else invalidate();
  }
  function paint() {
    const scene = models[shown];
    const quality = detail || paused();
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(
      1.86,
      Math.max(quality ? 1.27 : 1, devicePixelRatio || 1),
      Math.sqrt((quality ? 732000 : 254000) / (w * h)),
    );
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    const slice = smooth(intro);
    const angle = scene.angle + yaw + sway + (1 - slice) * (shown === selected ? -0.54 : 0.54);
    render(shown, scene.start + age, angle, scene.pitch, 0.02 + 6.18 * slice, quality);
  }
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || document.querySelector("dialog[open]")) {
      last = 0;
      return;
    }
    const moving = !paused();
    const dt = last ? (now - last) / 1000 : 0;
    if (moving && last && !changed && dt < 0.031) {
      request();
      return;
    }
    last = now;
    if (moving) {
      if (detail && render && dt > 0) {
        // A run of expensive frames is a better signal than screen size.
        slow = clamp(slow + (dt > 0.089 ? 1 : -0.28), 0, 5);
        if (slow >= 4) detail = false;
      }
      const step = Math.min(dt, 0.25);
      if (!render) intro = 1;
      if (shown !== selected) {
        intro = Math.max(0, intro - step / 0.35);
        if (intro === 0) {
          shown = selected;
          age = 0;
          resetView();
        }
      } else if (intro < 1) {
        intro = Math.min(1, intro + step / 0.86);
      } else {
        age += step;
        if (autoPlay) {
          elapsed += step;
          const frac = elapsed / models[shown].dwell;
          timer.style.strokeDashoffset = String(1 - clamp(frac));
          clock += step;
          sway = 0.265 * sin(clock * 0.63);
          if (frac >= 1) choose(selected + 1, false);
        }
        if (!drag) {
          yaw += speed * step;
          speed *= Math.exp(-4.7 * step);
        }
      }
    }
    if (render && (moving || changed)) paint();
    changed = false;
    if (moving && (render || autoPlay)) request();
    else last = 0;
  }
  function fallback() {
    render = null;
    surface.hidden = true;
    still.hidden = false;
    resetView();
    describe();
    settle();
  }
  function prepare() {
    if (ready) return;
    ready = true;
    surface.hidden = false;
    try {
      const gl = surface.getContext("webgl", { alpha: true, antialias: true });
      if (gl) render = makeRenderer(gl);
    } catch {
      // Shader support and GPU resources vary between browsers.
    }
    if (!render) fallback();
    if (paused()) intro = 1;
    setAuto(true);
    describe();
    bar.removeAttribute("inert");
    choices.forEach((b) => (b.disabled = false));
    invalidate();
  }
  function pick(index, event) {
    choose(index);
    const box = stage.getBoundingClientRect();
    // In the stacked layout a visitor can select a milestone from below
    // the stage. Bring the exhibit into view only after a deliberate tap.
    if (event.detail && matchMedia("(max-width:720px)").matches && box.top < 30) {
      stage.scrollIntoView({ block: "start", behavior: paused() ? "instant" : "smooth" });
    }
  }
  for (const [i, button] of choices.entries()) button.addEventListener("click", (e) => pick(i, e));
  find("#model-prev").addEventListener("click", (e) => pick(selected - 1, e));
  find("#model-next").addEventListener("click", (e) => pick(selected + 1, e));
  auto.addEventListener("click", () => {
    setAuto(!autoPlay);
    if (autoPlay) choose(selected + 1, false);
    invalidate();
  });
  surface.addEventListener("webglcontextlost", fallback);
  surface.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    speed = 0;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, turn: false };
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!drag.turn) {
      if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      setAuto(false);
      if (shown !== selected || intro < 1) {
        const pointer = drag;
        drag = null;
        settle();
        drag = pointer;
      }
      drag.turn = true;
    }
    const a = (-dx * tau) / surface.clientWidth;
    yaw += a;
    speed = paused() ? 0 : clamp((a * 1000) / Math.max(e.timeStamp - drag.t, 12), -4.4, 4.4);
    drag.x = e.clientX;
    drag.t = e.timeStamp;
    invalidate();
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    if (e.timeStamp - drag.t > 85 || e.type === "pointercancel" || paused()) speed = 0;
    drag = null;
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    surface.addEventListener(event, release);
  surface.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
    e.preventDefault();
    setAuto(false);
    settle();
    if (e.key === "Home") resetView();
    else yaw += e.key === "ArrowLeft" ? -0.22 : 0.22;
    invalidate();
  });
  function checkMotion() {
    if (!ready) return;
    last = 0;
    setAuto(autoPlay);
    if (paused()) {
      still.getAnimations?.().forEach((a) => a.cancel());
      settle();
    }
    invalidate();
  }
  reduce.addEventListener("change", checkMotion);
  document.querySelector(".motion-toggle")?.addEventListener("click", checkMotion);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    invalidate();
  });
  document.addEventListener(
    "close",
    () => {
      last = 0;
      invalidate();
    },
    true,
  );
  if ("ResizeObserver" in window) new ResizeObserver(invalidate).observe(stage);
  else window.addEventListener("resize", invalidate);
  if ("IntersectionObserver" in window) {
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          preload.disconnect();
          prepare();
        }
      },
      { rootMargin: "300px" },
    );
    preload.observe(root);
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.09;
        last = 0;
        if (visible) {
          prepare();
          invalidate();
        }
      },
      { threshold: [0, 0.09] },
    ).observe(stage);
  } else {
    visible = true;
    prepare();
  }
})();
