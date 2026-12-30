(() => {
  "use strict";
  // Local coordinates are in illustration units. +Y is up, +X points toward the tailgate.
  function buildGeometry(sweeper) {
    const vertices = [],
      pieces = [];
    let offset = 0;
    const pi = Math.PI;
    function finish(name) {
      pieces.push({ name, start: offset, count: vertices.length / 10 - offset });
      offset = vertices.length / 10;
    }
    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    function emit(p, n, c) {
      vertices.push(...p, ...n, (c[0] >> 16) / 255, ((c[0] >> 8) & 255) / 255, (c[0] & 255) / 255, c[1]);
    }
    // Planar faces are triangulated as fans with an explicit outward normal.
    function face(c, points, normal) {
      if (!normal) {
        const [a, b, d] = points;
        const n = cross(sub(b, a), sub(d, a)),
          length = Math.hypot(...n);
        normal = n.map((v) => v / length);
      }
      for (let k = 1; k < points.length - 1; k++) {
        for (const i of [0, k, k + 1]) emit(points[i], normal, c);
      }
    }
    // Side profile extruded along the axle direction.
    function profile(c, z, w, points) {
      const area = points.reduce((acc, [x, y], i) => {
        const [u, v] = points[(i + 1) % points.length];
        return acc + x * v - u * y;
      }, 0);
      if (area < 0) points = points.slice().reverse();
      const lo = points.map(([x, y]) => [x, y, z - w / 2]);
      const hi = points.map(([x, y]) => [x, y, z + w / 2]);
      face(c, lo, [0, 0, -1]);
      face(c, hi, [0, 0, 1]);
      lo.forEach((p, i) => {
        const j = (i + 1) % lo.length;
        face(c, [p, lo[j], hi[j], hi[i]]);
      });
    }
    function box(c, x, y, z, l, h, w, b = 0) {
      b = Math.min(b, l * 0.49, h * 0.49, w * 0.49);
      const center = [x, y, z],
        size = [l / 2, h / 2, w / 2];
      const point = (normal, corner) => normal.map((a, i) => center[i] + corner[i] * (size[i] - (a ? 0 : b)));
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3,
          k = (i + 2) % 3;
        const vec = (a, d, e) => {
          const v = [];
          v[i] = a;
          v[j] = d;
          v[k] = e;
          return v;
        };
        for (let a of [-1, 1]) {
          const n = vec(a, 0, 0);
          face(
            c,
            [
              [1, 1],
              [-1, 1],
              [-1, -1],
              [1, -1],
            ].map(([d, e]) => point(n, vec(a, d, e))),
            n,
          );
          if (!b) continue;
          for (let d of [-1, 1]) {
            const m = vec(0, d, 0),
              u = vec(a, d, -1),
              v = vec(a, d, 1);
            face(c, [point(n, u), point(n, v), point(m, v), point(m, u)], vec(0.707 * a, 0.707 * d, 0));
            if (i === 0)
              for (let e of [-1, 1]) {
                const t = vec(a, d, e);
                face(
                  c,
                  [n, m, vec(0, 0, e)].map((q) => point(q, t)),
                  t.map((f) => f * 0.57735),
                );
              }
          }
        }
      }
    }
    // Axial lathe. The profile pairs are (axial distance, radius).
    function lathe(c, x, y, z, axis, rings, count = 24) {
      const vector = ([d, r], a) => {
        const i = r * Math.cos(a),
          j = r * Math.sin(a);
        return axis === "z" ? [i, j, d] : axis === "x" ? [d, i, j] : [j, d, i];
      };
      const pos = (ring, a) => vector(ring, a).map((v, i) => v + [x, y, z][i]);
      for (let j = 1; j < rings.length; j++) {
        const a = rings[j - 1],
          b = rings[j],
          dx = b[0] - a[0],
          dr = b[1] - a[1],
          len = Math.hypot(dx, dr);
        const n = [-dr / len, dx / len];
        for (let i = 0; i < count; i++) {
          const t = (i * pi * 2) / count,
            u = ((i + 1) * pi * 2) / count;
          const p = pos(a, t),
            q = pos(a, u),
            r = pos(b, t),
            s = pos(b, u);
          const n1 = vector(n, t),
            n2 = vector(n, u);
          if (a[1]) {
            emit(p, n1, c);
            emit(q, n2, c);
            emit(r, n1, c);
          }
          if (b[1]) {
            emit(r, n1, c);
            emit(q, n2, c);
            emit(s, n2, c);
          }
        }
      }
    }
    function tube(c, x, y, z, axis, l, r, count = 20) {
      lathe(
        c,
        x,
        y,
        z,
        axis,
        [
          [-l / 2, 0],
          [-l / 2, r],
          [l / 2, r],
          [l / 2, 0],
        ],
        count,
      );
    }
    // Paint, satin metal, rubber, glazing and lamps use different highlights.
    const pine = [0x176755, 0.36],
      green = [0x145342, 0.33],
      mint = [0x8db9a5, 0.37],
      cream = [0xf1ede1, 0.32],
      gold = [0xe9a331, 0.35],
      amber = [0xffc454, 0.32],
      ochre = [0xad651b, 0.25],
      gun = [0x324347, 0.57],
      steel = [0x8b9b9e, 0.67],
      chrome = [0xc8d3d2, 0.85],
      black = [0x131e23, 0.12],
      rubber = [0x242d32, 0.04],
      tread = [0x323b3f, 0.07],
      glass = [0x1d3a45, 1.2],
      lamp = [0xfff2c7, 2],
      signal = [0xff9f24, 2],
      red = [0xec4834, 1.9],
      white = [0xf2ecce, 0.16];
    // Illustration based on the side and perspective CAD views. These
    // are display proportions, not a dimensioned manufacturing model.
    if (sweeper) {
      const blue = [0x1152b7, 0.23],
        highlight = [0x4385e4, 0.24],
        navy = [0x093579, 0.24];
      const paint = [0xffc722, 0.28],
        edge = [0xe4a117, 0.3];
      const alloy = [0xdde4e1, 0.48];
      for (const sign of [-1, 1]) {
        const z = sign * 1.47;
        box(alloy, -0.19, 1.04, z, 6.44, 0.34, 0.178, 0.024);
        box(steel, -0.17, 0.879, z, 6.32, 0.061, 0.201);
        box(gun, 1.93, 1.18, z, 0.83, 0.36, 0.234, 0.071);
        box(alloy, 0.031, 1.815, z, 0.179, 1.83, 0.191, 0.022);
        box(gun, 0.031, 2.735, z, 0.171, 0.09, 0.173);
        box(steel, 2.777, 2.58, sign * 1.11, 0.217, 3.08, 0.217, 0.027);
        box(black, 2.777, 4.082, sign * 1.11, 0.239, 0.158, 0.239, 0.025);
        tube(chrome, 2.777, 3.924, sign * 1.11, "x", 0.287, 0.058);
        box(gun, 2.777, 3.375, sign * 1.11, 0.242, 0.108, 0.239, 0.022);
        tube(steel, -3.117, 0.608, sign * 1.35, "y", 0.55, 0.116);
        tube(gun, -3.117, 0.726, sign * 1.35, "y", 0.134, 0.143);
        box(steel, -3.114, 0.375, sign * 1.35, 0.131, 0.347, 0.24, 0.035);
        for (let x of [-3.225, -2.055, 0.04, 2.718])
          tube(gun, x, 1.047, z + sign * 0.1, "z", 0.036, 0.056, 10);
      }
      for (const x of [-3.321, 2.897]) box(chrome, x, 1.038, 0, 0.189, 0.334, 2.81, 0.022);
      // Vacuum inlet and floor-facing slot directly behind the brush.
      profile(steel, 0, 2.72, [
        [-1.031, 0.157],
        [-0.701, 1.066],
        [-0.57, 1.084],
        [-0.854, 0.193],
      ]);
      profile(alloy, 0, 2.72, [
        [-0.658, 1.065],
        [-0.467, 1.899],
        [0.048, 1.892],
        [0.29, 1.05],
      ]);
      box(gun, -0.942, 0.136, 0, 0.205, 0.091, 2.75, 0.03);
      box(chrome, -0.22, 1.91, 0, 0.577, 0.107, 2.746, 0.045);
      box(steel, 1.432, 1.214, 0, 2.67, 0.33, 2.584, 0.056);
      // Yellow vacuum housing, raised lid, vent slats and latches.
      box(paint, 1.455, 2.221, 0, 2.286, 1.873, 2.488, 0.174);
      box(edge, 1.455, 2.988, 0, 2.321, 0.067, 2.516, 0.022);
      box(paint, 1.455, 3.104, 0, 2.344, 0.204, 2.562, 0.088);
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 7; i++)
          box(gun, 0.81 + 0.168 * i, 2.735, 1.253 * sign, 0.089, 0.232, 0.024, 0.011);
        box(gun, 0.531, 2.874, 1.27 * sign, 0.124, 0.241, 0.054, 0.022);
        box(steel, 0.531, 2.915, 1.307 * sign, 0.075, 0.139, 0.033, 0.013);
        box(black, 1.455, 3.221, sign * 0.626, 0.61, 0.07, 0.186, 0.024);
      }
      box(gun, 1.455, 3.259, 0, 0.144, 0.108, 1.368, 0.035);
      box(steel, 2.775, 3.375, 0, 0.163, 0.165, 2.288, 0.024);
      // Motor and belt on the visible end of the roller.
      box(steel, -2.049, 1.633, 1.472, 0.497, 1.211, 0.213, 0.044);
      tube(gun, -2.05, 2.365, 1.147, "z", 1.018, 0.277);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        tube(black, -2.05 + 0.273 * Math.cos(a), 2.365 + 0.273 * Math.sin(a), 1.14, "z", 0.888, 0.031, 8);
      }
      tube(chrome, -2.05, 2.365, 1.655, "z", 0.148, 0.241);
      for (const x of [-2.305, -1.796]) box(black, x, 1.68, 1.801, 0.071, 1.392, 0.088, 0.012);
      tube(steel, 1.927, 1.093, 0, "z", 3.63, 0.117);
      finish("frame");
      for (const sign of [-1, 1]) {
        const z = sign * 1.119;
        tube(chrome, 2.777, 4.01, z, "y", 2.28, 0.077);
        tube(gun, 2.777, 5.131, z, "y", 0.182, 0.095);
        tube(black, 2.777, 5.155, sign * 1.231, "z", 0.631, 0.12);
        for (let i = 0; i < 8; i++)
          tube(tread, 2.777, 5.155, sign * (1.018 + 0.069 * i), "z", 0.023, 0.124, 12);
      }
      tube(chrome, 2.777, 5.155, 0, "z", 1.904, 0.082);
      finish("grip");
      // Spokes, hub, and tire revolve together around the rear axle.
      lathe(
        rubber,
        0,
        0,
        0,
        "z",
        [
          [-0.173, 0.899],
          [-0.173, 1.01],
          [-0.119, 1.083],
          [0.119, 1.083],
          [0.173, 1.01],
          [0.173, 0.899],
          [-0.173, 0.899],
        ],
        42,
      );
      lathe(
        steel,
        0,
        0,
        0,
        "z",
        [
          [-0.15, 0.852],
          [-0.15, 0.907],
          [0.15, 0.907],
          [0.15, 0.852],
          [-0.15, 0.852],
        ],
        42,
      );
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        const xy = [
          [0.14, -0.041],
          [0.884, -0.032],
          [0.884, 0.032],
          [0.14, 0.041],
        ];
        profile(
          chrome,
          0,
          0.089,
          xy.map(([r, d]) => [r * Math.cos(a) - d * Math.sin(a), r * Math.sin(a) + d * Math.cos(a)]),
        );
      }
      tube(steel, 0, 0, 0, "z", 0.321, 0.281);
      tube(gun, 0, 0, 0, "z", 0.401, 0.211);
      tube(chrome, 0, 0, 0, "z", 0.499, 0.147);
      tube(black, 0, 0, 0, "z", 0.522, 0.074, 6);
      finish("wheel");
      tube(rubber, 0, 0, 0, "z", 0.17, 0.244);
      tube(steel, 0, 0, 0, "z", 0.21, 0.143);
      tube(black, 0, 0, 0, "z", 0.24, 0.071, 6);
      finish("caster");
      tube(navy, 0, 0, 0, "z", 2.609, 0.703, 40);
      for (let i = 0; i < 32; i++) {
        const a = (i * pi) / 16;
        // Offset successive sections for a shallow helical bristle pattern.
        for (let j = 0; j < 7; j++) {
          const theta = a + j * 0.069;
          const points = [
            [0.65, -0.07],
            [0.956, -0.102],
            [0.975, 0.051],
            [0.71, 0.032],
          ];
          profile(
            i % 4 === 0 ? highlight : i % 2 === 0 ? navy : blue,
            (j - 3) * 0.379,
            0.378,
            points.map(([r, d]) => [
              r * Math.cos(theta) - d * Math.sin(theta),
              r * Math.sin(theta) + d * Math.cos(theta),
            ]),
          );
        }
      }
      tube(steel, 0, 0, 0, "z", 2.753, 0.379);
      tube(gun, 0, 0, 0, "z", 3.412, 0.186);
      tube(steel, 0, 0, 1.813, "z", 0.131, 0.227);
      tube(black, 0, 0, 1.903, "z", 0.056, 0.079, 6);
      finish("roller");
      tube(chrome, 0, 0, 0, "z", 0.123, 0.227);
      tube(gun, 0, 0, 0.078, "z", 0.08, 0.104, 6);
      finish("drive");
      box(amber, 0, 0, 0, 0.128, 0.105, 0.133, 0.033);
      finish("crumb");
      return { vertices: new Float32Array(vertices), pieces };
    }

    const axles = [-2.78, 1.32, 2.94];

    // Longitudinal rails, crossmembers, suspension, fuel tanks and bumper.
    for (const s of [-1, 1]) {
      box(gun, 0.01, 1.26, s * 0.69, 7.84, 0.38, 0.21, 0.035);
      box(steel, 0.01, 1.44, s * 0.69, 7.88, 0.047, 0.255);
      box(black, 0.01, 1.085, s * 0.69, 7.88, 0.05, 0.255);
      box(green, -0.54, 1.355, s * 1.03, 1.78, 0.17, 0.44, 0.03);
      box(steel, -0.59, 0.87, s * 1.047, 1.48, 0.72, 0.61, 0.117);
      for (const x of [-1.08, -0.11]) {
        box(gun, x, 0.87, s * 1.05, 0.102, 0.738, 0.638, 0.03);
        box(chrome, x, 0.87, s * 1.374, 0.042, 0.54, 0.017);
      }
      tube(gun, -0.58, 1.235, s * 1.16, "y", 0.098, 0.112);
      box(black, 0.46, 0.96, s * 1.09, 0.32, 0.85, 0.58, 0.04);
      for (const x of [1.32, 2.94]) {
        box(gun, x, 1.565, s * 1.23, 1.38, 0.088, 0.7, 0.035);
        box(steel, x, 1.552, s * 1.56, 1.36, 0.052, 0.06);
      }
      box(black, 3.72, 0.886, s * 1.27, 0.082, 1.16, 0.61);
      box(steel, 3.77, 0.39, s * 1.27, 0.06, 0.056, 0.59);
      box(gun, 3.84, 1.22, s * 1.16, 0.2, 0.29, 0.83, 0.03);
      for (let i = 0; i < 3; i++)
        box([red, signal, red][i], 3.951, 1.22, s * (0.96 + i * 0.202), 0.055, 0.16, 0.17, 0.018);
      box(gold, 3.63, 1.558, s * 0.68, 0.34, 0.28, 0.33, 0.06);
      tube(chrome, 3.65, 1.64, s * 0.9, "z", 0.15, 0.116);
    }
    for (const x of [-3.83, -2.12, -1.39, 1.06, 2.19, 3.65]) box(gun, x, 1.27, 0, 0.26, 0.29, 1.46, 0.027);
    for (const x of axles) {
      tube(gun, x, 0.756, 0, "z", 2.58, 0.139);
      tube(black, x, 0.756, 0, "z", 0.54, 0.302);
      for (const s of [-1, 1]) {
        box(black, x, 0.997, s * 0.707, 1.21, 0.12, 0.194);
        box(steel, x, 0.96, s * 0.707, 0.22, 0.32, 0.225);
        tube(gun, x, 0.756, s * 0.956, "z", 0.23, 0.344);
      }
    }
    box(steel, 3.984, 0.772, 0, 0.135, 0.19, 2.48, 0.035);
    for (const s of [-1, 1]) box(red, 4.057, 0.77, s * 0.923, 0.022, 0.116, 0.47);
    box(black, -4.037, 1.097, 0, 0.38, 0.54, 2.77, 0.098);
    box(steel, -4.104, 0.864, 0, 0.275, 0.165, 2.715, 0.045);
    box(gun, -4.238, 1.082, 0, 0.09, 0.343, 1.46, 0.028);
    for (let i = -4; i <= 4; i++) box(black, -4.29, 1.081, 0.136 * i, 0.015, 0.19, 0.08);
    for (const s of [-1, 1]) {
      box(chrome, -4.242, 1.122, s * 1.044, 0.079, 0.226, 0.462, 0.04);
      box(lamp, -4.288, 1.122, s * 1.036, 0.032, 0.129, 0.322, 0.012);
      box(signal, -4.247, 1.122, s * 1.297, 0.03, 0.161, 0.071);
    }
    finish("frame");

    // The hub and tread are shared by all six wheels.
    lathe(
      rubber,
      0,
      0,
      0,
      "z",
      [
        [-0.288, 0],
        [-0.288, 0.51],
        [-0.266, 0.622],
        [-0.212, 0.698],
        [0.212, 0.698],
        [0.266, 0.622],
        [0.288, 0.51],
        [0.288, 0],
      ],
      40,
    );
    for (let k = 0; k < 32; k++) {
      const t = (k * pi) / 16;
      for (const side of [-1, 1]) {
        const lug = [
          [-0.06, 0.684],
          [0.06, 0.684],
          [0.052, 0.749],
          [-0.051, 0.749],
        ].map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), y * Math.cos(t) + x * Math.sin(t)]);
        profile(tread, side * 0.117, 0.216, lug);
      }
    }
    for (let side of [-1, 1]) {
      tube(black, 0, 0, side * 0.293, "z", 0.027, 0.515, 36);
      tube(rubber, 0, 0, side * 0.306, "z", 0.034, 0.48, 36);
      tube(chrome, 0, 0, side * 0.329, "z", 0.06, 0.402, 36);
      tube(gun, 0, 0, side * 0.36, "z", 0.03, 0.351, 36);
      tube(steel, 0, 0, side * 0.378, "z", 0.026, 0.264, 28);
      for (let k = 0; k < 10; k++) {
        const x = Math.sin((k * pi) / 5),
          y = Math.cos((k * pi) / 5);
        tube(black, x * 0.304, y * 0.304, side * 0.38, "z", 0.017, 0.034, 8);
        tube(chrome, x * 0.206, y * 0.206, side * 0.413, "z", 0.06, 0.032, 6);
      }
      tube(gun, 0, 0, side * 0.434, "z", 0.122, 0.153);
      tube(gold, 0, 0, side * 0.503, "z", 0.04, 0.106);
    }
    finish("wheel");

    // Cab shell, pillars, wraparound glazing, side steps, wipers and mirrors.
    box(green, -2.783, 1.74, 0, 2.545, 0.656, 2.607, 0.11);
    box(pine, -2.78, 2.151, 0, 2.544, 0.662, 2.628, 0.098);
    box(cream, -2.784, 2.436, 0, 2.544, 0.142, 2.664, 0.05);
    profile(green, 0, 2.549, [
      [-4, 2.482],
      [-3.71, 3.556],
      [-1.523, 3.556],
      [-1.523, 2.482],
    ]);
    profile(glass, 0, 2.366, [
      [-4.037, 2.555],
      [-3.805, 3.441],
      [-3.73, 3.441],
      [-3.961, 2.555],
    ]);
    for (const z of [-0.61, 0.61]) {
      box(black, -4.038, 2.607, z, 0.054, 0.05, 0.937, 0.012);
      box(gun, -4.055, 2.602, z + 0.246, 0.082, 0.139, 0.06);
    }
    box(cream, -2.632, 3.579, 0, 2.31, 0.231, 2.732, 0.092);
    box(green, -3.771, 3.486, 0, 0.342, 0.103, 2.688, 0.045);
    box(steel, -2.613, 3.726, 0, 1.014, 0.085, 1.588, 0.037);
    for (let j = -3; j <= 3; j++) box(gun, -2.613, 3.774, j * 0.171, 0.674, 0.02, 0.077);
    for (const z of [-0.985, 0, 0.985]) box(signal, -3.805, 3.583, z, 0.052, 0.071, 0.197, 0.015);
    box(black, -4.071, 1.905, 0, 0.116, 0.928, 1.784, 0.055);
    for (let j = 0; j < 6; j++)
      box(j === 5 ? chrome : steel, -4.139, 1.543 + 0.145 * j, 0, 0.036, 0.046, 1.722, 0.009);
    box(green, -4.164, 2.048, 0, 0.056, 0.337, 0.365, 0.036);
    box(cream, -4.198, 2.129, 0, 0.025, 0.052, 0.236);
    box(cream, -4.198, 2.031, 0, 0.025, 0.185, 0.058);
    box(amber, -4.198, 1.988, 0.094, 0.026, 0.048, 0.044);
    for (const s of [-1, 1]) {
      const z = s * 1.314;
      profile(glass, z, 0.044, [
        [-3.866, 2.557],
        [-3.651, 3.403],
        [-2.37, 3.403],
        [-2.37, 2.557],
      ]);
      box(glass, -1.938, 2.977, z, 0.554, 0.856, 0.04, 0.015);
      box(mint, -2.263, 2.969, z, 0.036, 0.925, 0.06);
      box(green, -2.264, 2.005, z, 0.039, 0.749, 0.034);
      box(gun, -2.538, 2.267, s * 1.352, 0.324, 0.09, 0.05, 0.02);
      box(white, -3.001, 2.106, s * 1.337, 0.403, 0.058, 0.026);
      box(white, -3.001, 1.973, s * 1.337, 0.078, 0.247, 0.026);
      box(amber, -2.846, 1.907, s * 1.337, 0.076, 0.069, 0.026);
      for (let j = 0; j < 3; j++) {
        box(black, -1.906, 1.837 + j * 0.147, s * 1.326, 0.534, 0.059, 0.051);
      }
      box(gun, -3.669, 3.256, s * 1.515, 0.067, 0.061, 0.456);
      box(black, -3.677, 2.963, s * 1.744, 0.193, 0.578, 0.261, 0.068);
      box(steel, -3.576, 2.969, s * 1.747, 0.018, 0.434, 0.16);
      box(black, -3.668, 2.699, s * 1.516, 0.067, 0.062, 0.456);
      box(gun, -2.793, 1.566, s * 1.265, 1.566, 0.144, 0.626, 0.046);
      for (let j = 0; j < 2; j++) {
        box(gun, -1.765, 0.871 + j * 0.326, s * 1.218, 0.523, 0.151, 0.621, 0.018);
        box(chrome, -1.765, 0.941 + j * 0.326, s * 1.222, 0.488, 0.029, 0.637);
      }
      box(black, -4.067, 1.817, s * 1.111, 0.107, 0.633, 0.338, 0.034);
      box(lamp, -4.129, 1.969, s * 1.111, 0.044, 0.19, 0.245, 0.014);
      box(lamp, -4.129, 1.736, s * 1.111, 0.044, 0.158, 0.242, 0.014);
      box(signal, -4.129, 1.568, s * 1.111, 0.04, 0.077, 0.251, 0.01);
      tube(gun, -1.329, 2.313, s * 1.121, "y", 1.65, 0.102);
      tube(steel, -1.329, 2.474, s * 1.121, "y", 1.056, 0.139);
      tube(black, -1.329, 3.329, s * 1.121, "y", 0.697, 0.097);
      tube(chrome, -1.329, 3.669, s * 1.121, "y", 0.071, 0.122);
      tube(black, -1.329, 3.709, s * 1.121, "y", 0.021, 0.083);
      for (let i = 0; i < 6; i++) tube(gun, -1.329, 2.21 + i * 0.113, s * 1.121, "y", 0.026, 0.144);
    }
    finish("cab");
    // Ribbed tipping body. The tailgate has a second hinge at the top rear.
    box(ochre, 1.418, 1.758, 0, 5.183, 0.192, 2.91, 0.04);
    box(gold, 1.418, 1.871, 0, 5.147, 0.075, 2.88);
    box(gold, -1.062, 2.73, 0, 0.172, 1.78, 2.853, 0.033);
    for (let n = -2; n <= 2; n++) box(amber, -1.173, 2.81, n * 0.58, 0.092, 1.528, 0.081);
    for (const s of [-1, 1]) {
      const z = 1.426 * s;
      box(gold, 1.442, 2.548, z, 5.084, 1.53, 0.132, 0.03);
      box(amber, 1.433, 3.314, z, 5.254, 0.173, 0.239, 0.027);
      box(amber, 1.437, 1.908, z, 5.236, 0.216, 0.236, 0.029);
      box(ochre, 1.49, 1.811, s * 1.501, 4.97, 0.046, 0.096);
      for (let j = 0; j < 7; j++) {
        const x = -1.039 + j * 0.819;
        profile(amber, 1.533 * s, 0.109, [
          [x - 0.091, 1.979],
          [x + 0.081, 1.979],
          [x + 0.175, 3.276],
          [x + 0.027, 3.276],
        ]);
        box(j === 0 || j === 6 ? red : white, x + 0.017, 1.907, 1.554 * s, 0.349, 0.075, 0.018);
      }
      box(ochre, 1.432, 1.683, s * 0.719, 5.084, 0.143, 0.162);
      box(gun, 3.65, 1.664, s * 0.718, 0.418, 0.185, 0.315, 0.035);
      tube(steel, 3.65, 1.66, s * 0.938, "z", 0.191, 0.108);
      profile(gold, z, 0.181, [
        [-1.153, 3.218],
        [-1.153, 3.727],
        [-0.562, 3.218],
      ]);
      tube(gun, 4.015, 3.302, s * 1.532, "z", 0.205, 0.132);
      tube(chrome, 4.015, 3.302, s * 1.649, "z", 0.06, 0.069);
    }
    box(amber, -1.065, 3.653, 0, 0.245, 0.129, 3.022, 0.021);
    box(gun, -0.704, 1.649, 0, 0.456, 0.247, 0.66, 0.044);
    tube(chrome, -0.704, 1.646, 0, "z", 0.81, 0.099);
    finish("bed");
    box(gold, 4.012, 2.56, 0, 0.157, 1.52, 2.788, 0.038);
    for (const y of [1.917, 2.568, 3.278]) box(amber, 4.13, y, 0, 0.148, 0.139, 2.813, 0.014);
    for (let j = -2; j <= 2; j++) box(amber, 4.11, 2.58, j * 0.603, 0.128, 1.412, 0.13, 0.014);
    for (let j = -3; j <= 3; j++)
      box(j % 2 ? white : red, 4.211, 1.917, 0.342 * j, 0.288 * 0.06, 0.078, 0.32);
    finish("gate");
    // The cylinder's local X axis runs between the two pins. Three nested
    // stages overlap so there is no gap at any angle of the bed.
    tube(green, 0.748, 0, 0, "x", 1.498, 0.201);
    for (const x of [0.098, 1.46]) tube(steel, x, 0, 0, "x", 0.11, 0.226);
    tube(gun, 0, 0, 0, "z", 0.92, 0.191);
    finish("barrel");
    for (let i = 0; i < 2; i++) {
      const r = 0.171 - i * 0.048;
      tube(chrome, 0.685, 0, 0, "x", 1.373, r);
      tube(gun, 1.346, 0, 0, "x", 0.096, r + 0.014);
      finish("piston" + i);
    }
    return { vertices: new Float32Array(vertices), pieces, axles };
  }
  // The load is a stylized particle simulation. Bake six narrow slices into a
  // short track once so that playing backward and seeking are deterministic.
  async function stoneTrack() {
    const start = 5.36,
      rate = 60,
      total = Math.ceil((10.58 - start) * rate);
    const lanes = [],
      frames = [],
      r = 0.196;
    let seed = 112;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    const stones = [];
    for (let k = 0; k < 6; k++) {
      const slice = [];
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 11; i++) {
          if (j === 2 && (i < 1 + Math.floor(random() * 2) || i > 8 || k === 0 || k === 5)) continue;
          const x = -0.725 + 0.448 * i + 0.012 * random(),
            y = 1.91 + r + j * 0.424 + 0.01 * random();
          const ball = {
            x,
            y,
            z: (k - 2.5) * 0.433 + (random() - 0.5) * 0.06,
            vx: 0,
            vy: 0,
            spin: random() * 6,
            tone: random(),
            slip: 0.985 + 0.013 * random(),
          };
          slice.push(ball);
          stones.push(ball);
        }
      }
      lanes.push(slice);
    }
    const stride = stones.length * 3;
    for (let step = 0; step <= total + 3; step++) {
      if (step % 16 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      const t = start + step / rate;
      const angle = bedAngle(t),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const edgeX = 3.65 + 0.36 * c - 0.25 * s,
        edgeY = 1.66 + 0.36 * s + 0.25 * c;
      const topX = 3.65 + 0.365 * c - 1.642 * s,
        topY = 1.66 + 0.365 * s + 1.642 * c;
      const gateTilt = 0.66 * ease(t, 6.65, 7.74);
      for (const slice of lanes) {
        for (const p of slice) {
          p.x0 = p.x;
          p.y0 = p.y;
          p.vy -= 14 / (rate * rate);
          p.x += p.vx;
          p.y += p.vy;
        }
        for (let pass = 0; pass < 3; pass++) {
          for (let i = 0; i < slice.length; i++) {
            const p = slice[i];
            for (let j = 0; j < i; j++) {
              const q = slice[j],
                dx = q.x - p.x,
                dy = q.y - p.y;
              const d = dx * dx + dy * dy;
              if (d >= 4 * r * r || d < 1e-8) continue;
              const f = r / Math.sqrt(d) - 0.5;
              p.x -= dx * f;
              p.y -= dy * f;
              q.x += dx * f;
              q.y += dy * f;
            }
            const dx = p.x - edgeX,
              dy = p.y - edgeY;
            const local = dx * c + dy * s,
              height = dy * c - dx * s;
            if (local < 0 && height < r && p.x < edgeX + r) {
              p.x -= s * (r - height);
              p.y += c * (r - height);
            }
            if (local < -4.72) {
              p.x += c * (-4.72 - local);
              p.y += s * (-4.72 - local);
            }
            const gateX = topX + gateTilt * (topY - p.y);
            if (p.y > topY - 1.45 && p.x > gateX - r && p.x < gateX + 0.14) {
              p.x = gateX - r;
            }
            if (p.y < 1.5 && p.x < 4.29) p.x = 4.29;
            if (p.y < r) p.y = r;
          }
        }
        for (const p of slice) {
          const friction = p.y <= r + 0.001 ? 0.752 : p.x > 4.2 && p.y < 0.89 ? 0.964 : p.slip;
          if (p.x > 7.68) p.x = 7.68;
          if (p.x < 4.2 && p.y > 1.4 && t < 6.6) p.x = p.x0 + (p.x - p.x0) * 0.67;
          p.vx = clamp((p.x - p.x0) * friction, -0.08, 0.099);
          p.vy = clamp((p.y - p.y0) * 0.99, -0.1, 0.085);
          p.spin -= p.vx * 2;
        }
      }
      if (step % 2 === 0) {
        const frame = new Float32Array(stride);
        for (let i = 0; i < stones.length; i++) {
          const p = stones[i];
          frame.set([p.x, p.y, p.spin], i * 3);
        }
        frames.push(frame);
      }
    }
    return { frames, stones, start };
  }

  // Twenty flat facets per grain give the load a mix of sunlit and shaded faces.
  function stoneMesh({ stones }) {
    const phi = (1 + Math.sqrt(5)) / 2;
    const corners = [
      [-1, phi, 0],
      [1, phi, 0],
      [-1, -phi, 0],
      [1, -phi, 0],
      [0, -1, phi],
      [0, 1, phi],
      [0, -1, -phi],
      [0, 1, -phi],
      [phi, 0, -1],
      [phi, 0, 1],
      [-phi, 0, -1],
      [-phi, 0, 1],
    ];
    const tris = [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1],
    ];
    const buffer = [];
    for (const stone of stones) {
      const { tone, z } = stone;
      const color = 0.35 + 0.38 * tone;
      const shape = corners.map(([x, y, d], i) => {
        const k = 0.119 + 0.015 * Math.sin(tone * 431 + i * 2);
        return [x * k, y * k * (0.94 + 0.13 * tone), d * k + z];
      });
      for (const tri of tris) {
        const coords = tri.map((i) => shape[i]);
        const [A, B, C] = coords;
        const [x, y, d] = B.map((v, i) => v - A[i]),
          [u, v, w] = C.map((v, i) => v - A[i]);
        const face = [y * w - d * v, d * u - x * w, x * v - y * u];
        const norm = Math.hypot(...face);
        for (const point of coords)
          buffer.push(
            ...point,
            face[0] / norm,
            face[1] / norm,
            face[2] / norm,
            color,
            color * 0.945,
            color * 0.86,
            -2,
          );
      }
    }
    return new Float32Array(buffer);
  }
  // A compact WebGL renderer. All geometry, lighting and motion are local.
  const lengthSeconds = 14;
  const clamp = (t, a, b) => Math.min(b, Math.max(a, t));
  const ease = (t, a, b) => {
    const k = clamp((t - a) / (b - a), 0, 1);
    return k * k * (3 - 2 * k);
  };
  const rad = Math.PI / 180;
  const vertex = `
  attribute vec3 position, normal;
  attribute vec4 paint;
  attribute vec3 pose;
  uniform mat4 model, view;
  uniform vec2 scale;
  varying vec3 point,n;
  varying vec4 tint;
  void main(){
    vec3 pos=position;
    vec3 dir=normal;
    if(paint.a < -1.5){
      float c=cos(pose.z),s=sin(pose.z);
      mat2 rot=mat2(c,s,-s,c);
      pos.xy=rot*position.xy+pose.xy;
      // Stones at the foot of the pile spill to either side.
      float scatter = smoothstep(4.17,5.34,pose.x)*(1.-smoothstep(.1,1.54,pose.y));
      pos.z+=scatter*(position.z*.49+sin(paint.r*430.)*.32);
      pos.x+=scatter*.23*sin(paint.r*92.);
      dir.xy=rot*normal.xy;
    }
    point=(model*vec4(pos,1.)).xyz;
    n=mat3(model)*dir;
    tint=paint;
    if(paint.a < -1.5)tint.a=.05;
    vec3 v=(view*vec4(point,1.)).xyz;
    gl_Position=vec4(v.xy*scale,-v.z*.032,1.-v.z*.034);
  }
`;
  const fragment = `
  precision highp float;
  varying vec3 point,n;
  varying vec4 tint;
  uniform vec3 eye;
  uniform float assembled,unloaded,travel;
  float soft(float a,float b,float v){return 1.-smoothstep(a,b,v);}
  void main(){
    if(tint.a<0.){
      vec2 p=point.xz;
      float r=length(p);
      vec2 line=abs(fract(p+.5-vec2(travel,0.))-.5);
      float grid=soft(.0,.023,min(line.x,line.y))*.16;
      float base=soft(4.,9.,r);
      float ring=soft(.0,.022,abs(r-5.35))*.53;
      float mark=soft(.0,.13,abs(fract(atan(p.y,p.x)*22.9183+.5)-.5));
      ring+=mark*soft(.018,.12,abs(r-5.5))*.7;
      float stroke=grid+ring+soft(.0,.016,abs(r-5.65))*.29;
      float shadow=soft(.24,1.27,length((p-vec2(.12,-.22))/vec2(4.9,2.3)));
      float edge=abs(abs(p.y)-(1.25+1.45*(1.-assembled)));
      float axle=min(abs(p.x+2.78),min(abs(p.x-1.32),abs(p.x-2.94)));
      float contact=soft(.08,.94,length(vec2(edge*1.35,axle)));
      float pile=soft(.45,1.32,length((p-vec2(5.98,0.))/vec2(2.54,2.14)));
      shadow=max(shadow,pile*unloaded);
      if(assembled<0.){
        edge=abs(abs(p.y)-1.75);
        contact=soft(.01,.95,length(vec2(edge*1.7,p.x-1.93)));
        shadow=soft(.17,1.15,length(p/vec2(4.,2.1)));
        stroke=grid*1.48;
      }
      vec3 surface=mix(vec3(.065,.16,.15),vec3(.64,.83,.71),min(stroke,1.));
      float alpha=max(base*(.19+stroke),max(shadow*.88,contact));
      gl_FragColor=vec4(surface*(1.-max(shadow*.88,contact*.99)),min(1.,alpha));
      return;
    }
    vec3 N=normalize(n),V=normalize(eye-point);
    vec3 L=normalize(vec3(-.49,.85,.55));
    vec3 fill=normalize(vec3(.7,.45,-.5));
    float diffuse=max(dot(L,N),0.);
    float rim=max(dot(fill,N),0.);
    float facing=max(dot(N,V),0.);
    float fresnel=pow(1.-facing,3.);
    vec3 R=reflect(-V,N);
    vec3 col=tint.rgb;
    float gloss=tint.a;
    vec3 light=vec3(.56,.61,.67)+vec3(.54,.51,.46)*diffuse+vec3(.25,.24,.21)*rim+.145*N.y;
    vec3 lit=col*light;
    float shine=smoothstep(.47,.66,R.y)*(1.-smoothstep(.67,.92,R.y));
    float highlight=pow(max(dot(normalize(V+L),N),0.),32.)*.52
                    +pow(max(dot(normalize(V+fill),N),0.),24.)*.62;
    float strip=.055*shine+soft(.0,.13,abs(R.y-.35))*.21+soft(.0,.24,abs(R.y-.82))*.15;
    lit+=vec3(.86,.96,1.)*gloss*(highlight+strip+fresnel*.28);
    if(gloss>1.65)lit=col*1.12;
    else if(gloss>1.){
      float reflection=smoothstep(-.25,.55,R.y);
      lit=mix(vec3(.028,.094,.115),vec3(.25,.46,.53),reflection);
      lit+=vec3(.18,.28,.29)*(strip+fresnel*.78+smoothstep(2.55,3.41,point.y)*.35);
      lit+=soft(.0,.034,abs(R.y+.38))*.095;
    }
    // Contact shading under the wheel arches and lower sill.
    float arch=soft(1.34,1.66,point.y)*smoothstep(.73,1.5,point.y);
    lit*=1.-.19*arch*max(assembled,0.);
    lit*=.73+.27*smoothstep(.00,.72,point.y);
    gl_FragColor=vec4(lit,1.);
  }
`;

  function transform(x = 0, y = 0, z = 0, a = 0) {
    const s = Math.sin(a),
      c = Math.cos(a);
    return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  }
  function camera(t, orbit, pitch, aspect) {
    const collect = ease(t, 0.15, 4.9),
      lift = ease(t, 5.2, 8.9),
      lower = ease(t, 10.6, 13.95);
    const high = lift - lower;
    const pan = ease(t, 4.7, 10.8);
    const yaw = (31 + 17 * collect - 74 * pan + 63 * lower) * rad + orbit;
    const elevation = (23 - 8 * collect + 6 * pan - 3 * lower) * rad + pitch;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      h = Math.cos(elevation),
      v = Math.sin(elevation);
    const cargo = ease(t, 6.52, 9.2);
    const mounting = ease(t, 1.05, 2.72) - ease(t, 2.9, 4.72);
    const cy = 1.71 + 0.42 * (1 - collect) + high * 1.016 + 0.24 * mounting;
    const cx = 0.12 + 1.14 * cargo + 0.35 * (pan - lower);
    const zoom = 1 + 0.28 * (1 - collect) + high * 0.24 + 0.105 * cargo;
    // Allow room for parts closer to the camera during a manual orbit.
    const manual = ease(Math.abs(Math.sin(orbit / 2)), 0, 0.54);
    const room = manual * (0.046 + 0.185 * cargo);
    const span = Math.max(
      7.39 * zoom * (1 + room + 0.055 * mounting),
      ((10.94 * zoom + 1.38 * cargo) * (1 + 0.052 * manual)) / aspect,
    );
    return {
      mat: [
        c,
        s * v,
        -s * h,
        0,
        0,
        h,
        v,
        0,
        s,
        -c * v,
        c * h,
        0,
        -c * cx,
        -cy * h - cx * s * v,
        -cy * v + cx * s * h,
        1,
      ],
      eye: [cx - s * h * 29.41, cy + v * 29.41, c * h * 29.41],
      scale: [2 / (span * aspect), 2 / span],
    };
  }

  function bedAngle(t) {
    return -39 * rad * (ease(t, 5.36, 8.66) - ease(t, 10.82, 13.48));
  }
  function pose(t, axles) {
    const angle = bedAngle(t),
      co = Math.cos(angle),
      si = Math.sin(angle);
    const incoming = 1 - ease(t, 2.54, 4.78),
      cab = 1 - ease(t, 1.29, 3.66);
    const px = 3.65,
      py = 1.66;
    const shiftX = px - co * px + si * py + incoming * 0.39;
    const shiftY = py - si * px - co * py + incoming * 1.81;
    const attached = (x, y) => [x * co - y * si + shiftX, x * si + y * co + shiftY];
    const [gx, gy] = attached(4.015, 3.302);
    const [endX, endY] = attached(-0.704, 1.646);
    const gateSwing =
      0.58 * (ease(t, 6.65, 7.74) - ease(t, 8.76, 9.86)) +
      Math.sin((t - 9.8) * 6) * 0.098 * ease(t, 9.55, 9.9) * (1 - ease(t, 10, 10.85));
    const gateX = gx - 4.015 * Math.cos(gateSwing) + 3.302 * Math.sin(gateSwing);
    const gateY = gy - 4.015 * Math.sin(gateSwing) - 3.302 * Math.cos(gateSwing);
    const list = [
      ["frame", transform()],
      ["cab", transform(-0.84 * cab, 1.43 * cab, 0)],
      ["bed", transform(shiftX, shiftY, 0, angle)],
      ["gate", transform(gateX, gateY, 0, gateSwing)],
    ];
    // A fixed base pin and a bed-mounted rod end determine extension and rotation.
    const x = 1.06,
      y = 1.21,
      dx = endX - x,
      dy = endY - y;
    const axis = Math.atan2(dy, dx),
      length = Math.hypot(dx, dy);
    for (const [part, d] of [
      ["barrel", 0],
      ["piston0", 0.5 * (length - 1.37) + 0.1],
      ["piston1", length - 1.37],
    ]) {
      list.push([part, transform(x + d * Math.cos(axis), y + d * Math.sin(axis), 0, axis)]);
    }
    axles.forEach((axle, i) => {
      const apart = 1 - ease(t, 0.33 + i * 0.32, 1.89 + i * 0.32);
      for (const sign of [-1, 1]) list.push(["wheel", transform(axle, 0.756, sign * (1.25 + 1.45 * apart))]);
    });
    return list;
  }
  function brushCamera(t, orbit, height, aspect) {
    const a = orbit,
      b = 0.35;
    const c = Math.cos(a),
      s = Math.sin(a),
      h = Math.cos(b),
      v = Math.sin(b);
    const center = 2.27 + height * 0.49;
    const span = Math.max(8.04 + Math.max(0, height) * 1.1, 10.13 / aspect);
    return {
      mat: [c, s * v, -s * h, 0, 0, h, v, 0, s, -c * v, c * h, 0, 0, -center * h, -center * v, 1],
      eye: [-s * h * 29.41, center + v * 29.41, c * h * 29.41],
      scale: [2 / (span * aspect), 2 / span],
    };
  }
  function brushPose(t, height) {
    const speed = 2.17,
      roll = speed * t;
    const parts = [
      ["frame", transform()],
      ["grip", transform(0, height)],
      ["roller", transform(-2.05, 0.979, 0, roll * 2.04)],
      ["drive", transform(-2.05, 2.365, 1.81, roll * 2.04)],
    ];
    for (const s of [-1, 1]) {
      parts.push(["wheel", transform(1.927, 1.093, s * 1.752, roll / 1.083)]);
      parts.push(["caster", transform(-3.117, 0.245, s * 1.35, roll / 0.244)]);
    }
    // Fixed camera frame on the machine. The floor travels backwards,
    // then the brush feeds particles into the inlet.
    for (let i = 0; i < 33; i++) {
      const d = (i * 3.8139 + roll) % 6.68;
      const pickup = ease(d, 4.76, 6.46),
        enter = ease(d, 0, 1.12);
      const z = 1.18 * Math.sin(5.837 * i);
      const x = -6.32 + d - 0.949 * pickup;
      const y = 0.063 + 0.19 * pickup + 0.69 * ease(d, 5.82, 6.68);
      const m = transform(x, y, z, d * 2 + i * 1.2);
      const scale = (0.52 + 0.45 * Math.cos(i * 0.84) ** 2) * enter * (1 - ease(d, 6.19, 6.68));
      for (let k = 0; k < 12; k++) m[k] *= scale;
      parts.push(["crumb", m]);
    }
    return parts;
  }

  async function renderer(canvas, sweeper = false) {
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniforms = {};
    for (const name of ["model", "view", "eye", "scale", "assembled", "unloaded", "travel"])
      uniforms[name] = gl.getUniformLocation(program, name);
    const geometry = buildGeometry(sweeper);
    const track = sweeper ? null : await stoneTrack();
    const stones = sweeper ? new Float32Array(0) : stoneMesh(track);
    const translation = new Float32Array(stones.length * 0.3);
    const stoneBuffer = gl.createBuffer();
    const poseId = gl.getAttribLocation(program, "pose");
    gl.bindBuffer(gl.ARRAY_BUFFER, stoneBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, translation.byteLength, gl.DYNAMIC_DRAW);
    const lookup = Object.fromEntries(geometry.pieces.map((p) => [p.name, p]));
    const ground = [];
    for (const [x, z] of [
      [-10, -10],
      [10, -10],
      [10, 10],
      [-10, -10],
      [10, 10],
      [-10, 10],
    ]) {
      ground.push(x, -0.008, z, 0, 1, 0, 0, 0, 0, -1);
    }
    const vertices = new Float32Array(geometry.vertices.length + ground.length + stones.length);
    vertices.set(geometry.vertices);
    vertices.set(ground, geometry.vertices.length);
    vertices.set(stones, geometry.vertices.length + ground.length);
    lookup.ground = { start: geometry.vertices.length / 10, count: 6 };
    const staticBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, staticBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    const attrs = ["position", "normal", "paint"].map((key) => gl.getAttribLocation(program, key));
    function layout(start) {
      gl.bindBuffer(gl.ARRAY_BUFFER, staticBuffer);
      for (let i = 0; i < 3; i++) {
        const id = attrs[i],
          size = i === 2 ? 4 : 3,
          offset = start + 12 * i;
        gl.enableVertexAttribArray(id);
        gl.vertexAttribPointer(id, size, gl.FLOAT, false, 40, offset);
      }
    }
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    return function draw(t, orbit = 0, pitch = 0) {
      const { width, height } = canvas;
      const { mat, eye, scale } = (sweeper ? brushCamera : camera)(t, orbit, pitch, width / height);
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uniforms.view, false, mat);
      gl.uniform2fv(uniforms.scale, scale);
      gl.uniform3fv(uniforms.eye, eye);
      gl.uniform1f(uniforms.travel, sweeper ? (t * 2.17) % 1 : 0);
      gl.uniform1f(uniforms.assembled, sweeper ? -1 : ease(t, 0.5, 2.3));
      gl.uniform1f(uniforms.unloaded, ease(t, 7, 8.78));
      const parts = sweeper ? brushPose(t, pitch) : pose(t, geometry.axles);
      parts.push(["ground", transform()]);
      layout(0);
      for (const [name, matrix] of parts) {
        const part = lookup[name];
        gl.uniformMatrix4fv(uniforms.model, false, matrix);
        gl.drawArrays(gl.TRIANGLES, part.start, part.count);
      }
      if (sweeper) return;
      // Stream one translation and spin for each grain, batched in one draw.
      const index = clamp((t - track.start) * 30, 0, track.frames.length - 2);
      const f = Math.floor(index),
        a = track.frames[f],
        b = track.frames[f + 1];
      for (let j = 0, k = 0; j < a.length; j += 3) {
        const x = a[j] + (b[j] - a[j]) * (index - f);
        const y = a[j + 1] + (b[j + 1] - a[j + 1]) * (index - f);
        const spin = a[j + 2] + (b[j + 2] - a[j + 2]) * (index - f);
        for (let v = 0; v < 60; v++) {
          translation[k++] = x;
          translation[k++] = y;
          translation[k++] = spin;
        }
      }
      layout(geometry.vertices.byteLength + ground.length * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, stoneBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, translation);
      gl.enableVertexAttribArray(poseId);
      gl.vertexAttribPointer(poseId, 3, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(uniforms.model, false, t < track.start ? parts[2][1] : transform());
      gl.drawArrays(gl.TRIANGLES, 0, stones.length / 10);
      gl.disableVertexAttribArray(poseId);
    };
  }
  const get = (id) => document.getElementById(id);
  function mountSweeper() {
    if (!("IntersectionObserver" in window)) return;
    const surface = get("sweeper"),
      panel = get("action-view");
    const bench = panel.parentElement,
      tabs = bench.querySelector(".bench-tabs");
    const action = get("show-action"),
      cad = get("show-cad"),
      original = bench.querySelector(".model");
    const movie = get("model-film"),
      height = get("extension"),
      play = get("brush-play");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const stopped = () => reduce.matches || document.documentElement.classList.contains("motion-paused");
    let timer = 0,
      angle = 0.79,
      grip = 0,
      drag = null,
      visible = false,
      pending = 0,
      last = 0,
      drawScene = null;
    let playing = !stopped() && !navigator.connection?.saveData,
      touched = false,
      interacted = false,
      slow = 0,
      lightweight = false;
    original.addEventListener("pointerdown", () => {
      interacted = true;
    });
    function schedule() {
      if (!pending && visible && !document.hidden && drawScene && !panel.hidden)
        pending = requestAnimationFrame(frame);
    }
    function frame(now) {
      pending = 0;
      if (!visible || document.hidden || !drawScene || panel.hidden) return;
      if (last && playing && now - last < 32) {
        schedule();
        return;
      }
      if (playing && last && !lightweight) {
        slow = now - last > 80 ? slow + 1 : 0;
        if (slow >= 4) {
          lightweight = true;
          size();
        }
      }
      if (playing && last) timer += Math.min(0.11, (now - last) / 1000);
      last = now;
      const view = touched ? angle : angle + 0.27 * Math.sin(timer * 0.58);
      drawScene(timer, view, grip);
      if (playing) schedule();
    }
    function size() {
      if (panel.hidden) return;
      const w = surface.clientWidth,
        h = surface.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(
        Math.max(devicePixelRatio || 1, 1.35),
        2,
        Math.sqrt((playing && lightweight ? 200000 : 720000) / (w * h)),
      );
      if (surface.width !== Math.round(w * scale)) surface.width = Math.round(w * scale);
      if (surface.height !== Math.round(h * scale)) surface.height = Math.round(h * scale);
      schedule();
    }
    function choose(show3D) {
      if (show3D) movie.pause();
      original.hidden = show3D;
      panel.hidden = !show3D;
      action.setAttribute("aria-pressed", String(show3D));
      cad.setAttribute("aria-pressed", String(!show3D));
      last = 0;
      size();
      if (!stopped())
        (show3D ? panel : original).animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 320 });
    }
    function state() {
      play.setAttribute("aria-label", playing ? "Pause brush" : "Run brush");
      play
        .querySelector("path")
        .setAttribute("d", playing ? "M5 4h3.3v12H5zM11.7 4H15v12h-3.3z" : "M5 3 16.5 10 5 17Z");
      last = 0;
      size();
    }
    function holdAngle() {
      if (touched) return;
      angle += 0.27 * Math.sin(timer * 0.58);
      touched = true;
    }
    surface.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      holdAngle();
      drag = { x: e.clientX, a: angle, id: e.pointerId };
      surface.setPointerCapture(e.pointerId);
    });
    surface.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId) return;
      angle = drag.a + ((e.clientX - drag.x) * Math.PI * 2) / surface.clientWidth;
      schedule();
    });
    surface.addEventListener("lostpointercapture", () => {
      drag = null;
    });
    surface.addEventListener("keydown", (e) => {
      if (!["Home", "ArrowRight", "ArrowLeft", " "].includes(e.key)) return;
      e.preventDefault();
      if (e.key === " ") {
        if (!e.repeat) play.click();
        return;
      }
      holdAngle();
      angle = e.key === "Home" ? 0.79 : angle + ((e.key === "ArrowLeft" ? -1 : 1) * Math.PI) / 12;
      schedule();
    });
    function extension() {
      grip = (height.valueAsNumber - 45) * 0.016;
      height.setAttribute("aria-valuetext", height.value + " percent extension");
      schedule();
    }
    height.addEventListener("input", extension);
    extension();
    play.addEventListener("click", () => {
      playing = !playing;
      state();
    });
    action.addEventListener("click", () => choose(true));
    cad.addEventListener("click", () => choose(false));
    const follow = () => {
      playing = !stopped();
      state();
    };
    document.querySelector(".motion-toggle").addEventListener("click", follow);
    reduce.addEventListener("change", follow);
    document.addEventListener("visibilitychange", () => {
      last = 0;
      schedule();
    });
    surface.addEventListener("webglcontextlost", () => {
      drawScene = null;
      tabs.hidden = true;
      choose(false);
    });
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(surface);
    else addEventListener("resize", size);
    const prepare = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        prepare.disconnect();
        try {
          drawScene = await renderer(surface, true);
          if (!drawScene) return;
          tabs.hidden = false;
          state();
          choose(!interacted && !original.contains(document.activeElement));
        } catch {
          drawScene = null;
          tabs.hidden = true;
          original.hidden = false;
          panel.hidden = true;
        }
      },
      { rootMargin: "450px 0px" },
    );
    prepare.observe(bench);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      schedule();
    }).observe(bench);
  }
  mountSweeper();

  const studio = get("truck-studio"),
    slot = studio.parentElement;
  const canvas = get("truck-view"),
    video = get("truck-film");
  const play = get("truck-play"),
    time = get("truck-time"),
    dialog = get("truck-full");
  const hud = studio.querySelector(".truck-hud"),
    ui = studio.querySelector(".truck-ui");
  const clock = studio.querySelector(".truck-clock"),
    angle = studio.querySelector("output");
  const stages = [...studio.querySelectorAll("[data-stage]")];
  const expand = studio.querySelector(".enlarge");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pause = document.querySelector(".motion-toggle");
  const motionOff = () => reduced.matches || document.documentElement.classList.contains("motion-paused");
  const autoAllowed = () => !motionOff() && !navigator.connection?.saveData;
  let draw = null,
    ready = false,
    visible = false,
    started = false,
    playing = false,
    requested = 0,
    previous = 0;
  let position = autoAllowed() ? 0 : 5.2,
    yaw = 0,
    drag = null,
    action = "";
  let slowFrames = 0,
    lightweight = false;
  const timestamp = (n) => "0:" + String(Math.floor(n)).padStart(2, "0");

  function controls() {
    const next = playing ? "pause" : position >= lengthSeconds ? "replay" : "play";
    if (next !== action) {
      action = next;
      play.dataset.action = action;
      const label = action[0].toUpperCase() + action.slice(1) + " truck animation";
      play.setAttribute("aria-label", label);
      play.title = label;
    }
    const value = timestamp(position) + " / 0:14";
    if (value !== clock.textContent) clock.textContent = value;
    const degrees = Math.round(Math.abs(bedAngle(position) / rad)) + "°";
    if (degrees !== angle.value) angle.value = degrees;
    time.value = position.toFixed(2);
    time.style.setProperty("--played", (position / lengthSeconds) * 100 + "%");
    time.setAttribute("aria-valuetext", position.toFixed(1) + " seconds of 14. Bed angle " + degrees);
    for (const button of stages) {
      const selected = !playing && Math.abs(position - Number(button.dataset.stage)) < 0.03;
      if (selected) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
  }
  const canSee = () => !document.hidden && (visible || dialog.open);
  function queueDraw() {
    if (draw && !requested && canSee()) requested = requestAnimationFrame(frame);
  }
  function frame(now) {
    requested = 0;
    if (!draw || !canSee()) return;
    if (playing && previous) {
      // Lower the pixel count only during playback on slow GPUs.
      if (!lightweight) {
        slowFrames = now - previous > 70 ? slowFrames + 1 : 0;
        if (slowFrames === 4) {
          lightweight = true;
          resize();
        }
      }
      position = Math.min(lengthSeconds, position + (now - previous) / 1000);
      if (position >= lengthSeconds) {
        playing = false;
        if (lightweight) resize();
      }
    }
    previous = playing ? now : 0;
    draw(position, yaw);
    controls();
    if (playing) queueDraw();
  }
  function resize() {
    if (!draw) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    // Keep the full-screen buffer bounded on high-density displays.
    const pixels = lightweight && playing ? 365000 : 1420000;
    const scale = Math.min(
      Math.max(devicePixelRatio || 1, 1.25),
      2,
      Math.sqrt(pixels / (w * h)),
      2000 / w,
      1800 / h,
    );
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    queueDraw();
  }
  function stop() {
    playing = false;
    previous = 0;
    if (draw) {
      controls();
      if (lightweight) resize();
    } else video.pause();
  }
  function seek(t, reset = false) {
    started = true;
    position = clamp(t, 0, lengthSeconds);
    if (reset) yaw = 0;
    stop();
    queueDraw();
  }
  function toggle() {
    started = true;
    if (playing) {
      stop();
      return;
    }
    if (position >= lengthSeconds) {
      position = 0;
      yaw = 0;
    }
    playing = true;
    if (lightweight) resize();
    previous = 0;
    controls();
    queueDraw();
  }
  function sync() {
    if (!ready) return;
    if (!canSee()) {
      previous = 0;
      if (!draw) video.pause();
      return;
    }
    if (!started && !document.querySelector("dialog[open]:not(#truck-full)")) {
      started = true;
      if (autoAllowed()) {
        if (draw) toggle();
        else video.play().catch(() => {});
      } else if (draw) {
        seek(5.2);
      }
    }
    queueDraw();
  }
  function pauseIfRequested() {
    if (motionOff()) stop();
  }
  pause.addEventListener("click", pauseIfRequested);
  reduced.addEventListener("change", pauseIfRequested);
  document.addEventListener("visibilitychange", sync);
  play.addEventListener("click", toggle);
  time.addEventListener("input", () => seek(time.valueAsNumber));
  for (const button of stages)
    button.addEventListener("click", () => seek(Number(button.dataset.stage), true));

  // Horizontal motion rotates around the vertical axis. A vertical swipe
  // stays with the page, including when the first touch lands on the model.
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, orbit: yaw, active: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.active = true;
      started = true;
      stop();
    }
    yaw = drag.orbit + (dx * 2 * Math.PI) / canvas.clientWidth;
    queueDraw();
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (drag?.id === e.pointerId) drag = null;
  });
  canvas.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft", "Home", " "].includes(e.key)) return;
    e.preventDefault();
    if (e.key === " ") {
      if (!e.repeat) toggle();
      return;
    }
    started = true;
    stop();
    yaw = e.key === "Home" ? 0 : yaw + (e.key === "ArrowLeft" ? -1 : 1) * 15 * rad;
    queueDraw();
  });
  function enlargeControl(isOpen) {
    expand.setAttribute("aria-label", isOpen ? "Close expanded view" : "Expand truck animation");
    expand
      .querySelector("path")
      .setAttribute("d", isOpen ? "M5 5l14 14M5 19 19 5" : "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6");
  }
  expand.addEventListener("click", () => {
    if (dialog.open) {
      dialog.close();
      return;
    }
    slot.style.height = studio.offsetHeight + "px";
    dialog.append(studio);
    enlargeControl(true);
    dialog.showModal();
    expand.focus({ preventScroll: true });
    resize();
  });
  dialog.addEventListener("close", () => {
    slot.append(studio);
    slot.style.height = "";
    enlargeControl(false);
    if (draw) expand.focus({ preventScroll: true });
    resize();
  });

  function fallback() {
    if (dialog.open) dialog.close();
    draw = null;
    ready = true;
    playing = false;
    canvas.hidden = hud.hidden = ui.hidden = true;
    video.hidden = false;
    video.controls = true;
    studio.classList.remove("preparing");
    sync();
  }
  canvas.addEventListener("webglcontextlost", fallback);
  async function prepare() {
    try {
      const render = await renderer(canvas);
      if (!render || ready) {
        fallback();
        return;
      }
      draw = render;
      ready = true;
      video.pause();
      video.hidden = true;
      canvas.hidden = hud.hidden = ui.hidden = false;
      expand.hidden = !dialog.showModal;
      studio.classList.remove("preparing");
      controls();
      if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
      else window.addEventListener("resize", resize);
      resize();
      sync();
    } catch {
      fallback();
    }
  }
  // Lazy initialization keeps the renderer off the landing screen.
  if ("IntersectionObserver" in window) {
    studio.classList.add("preparing");
    video.controls = false;
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        preload.disconnect();
        prepare();
      },
      { rootMargin: "700px 0px" },
    );
    preload.observe(slot);
    const watch = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.32;
        sync();
      },
      { threshold: [0, 0.32] },
    );
    watch.observe(slot);
  }
})();
