// A miniature railway. The distant city, water, locomotive and steel bridge
// have separate depths, so the background moves more slowly than the sleepers.
(() => {
  "use strict";
  const root = document.querySelector("#education");
  const canvas = root.querySelector("#railway");
  const main = canvas.getContext("2d", { alpha: false });
  if (!main) return;
  const tau = Math.PI * 2,
    { sin, cos, PI } = Math;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  let c = main,
    H = 640,
    W = 1280,
    unit = 1,
    water = 416,
    mobile = false;
  const bank = new Map();
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(x, y, r, color) {
    if (r <= 0) return;
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function ring(x, y, r, color, w = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function stroke(coords, color, w = 1, close = false) {
    c.beginPath();
    c.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    if (close) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    } else {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
    }
  }
  const polygon = (points, color) => stroke(points, color, 1, true);
  const line = (a, b, d, e, color, w = 1) => stroke([a, b, d, e], color, w);
  function stops(g, colors) {
    colors.forEach((v, i) =>
      Array.isArray(v) ? g.addColorStop(...v) : g.addColorStop(i / (colors.length - 1), v),
    );
    return g;
  }
  function grad(y, h, ...colors) {
    return stops(c.createLinearGradient(0, y, 0, y + h), colors);
  }
  function glow(x, y, r, ...colors) {
    dot(x, y, r, stops(c.createRadialGradient(x, y, 0, x, y, r), colors));
  }
  function layer(key, w, h, fn, scale = unit) {
    if (!bank.has(key)) {
      const image = document.createElement("canvas");
      image.width = Math.ceil(w * scale);
      image.height = Math.ceil(h * scale);
      const prev = c;
      c = image.getContext("2d");
      c.scale(image.width / w, image.height / h);
      fn();
      c = prev;
      bank.set(key, image);
    }
    return bank.get(key);
  }
  const sky = [
    ["#092f39", "#265962", "#70958a", "#ffcc87", "#f59155"],
    ["#141f3c", "#554b70", "#c07b86", "#ffb283", "#ffe5b1"],
    ["#070f24", "#0f2442", "#20506d", "#4b929e", "#fda569"],
  ];
  const haze = ["#c78a5c", "#c37f7a", "#23516b"];
  const far = ["#986a51", "#92596a", "#16344e"];
  const mid = ["#554c42", "#554355", "#102c42"];
  const near = ["#243933", "#2c3342", "#0b2435"];
  const sunColor = ["#fff3b4", "#ffdf9c", "#fff2c5"];
  const light = ["#ffdda0", "#ffbd80", "#ffd695"];
  const river = ["#87a397", "#a6858b", "#174461"];
  // Wisps of cloud with a luminous edge catching the horizon.
  function cloud(x, y, w, h, col, edge, R) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    c.beginPath();
    c.moveTo(-0.55, 0);
    for (let j = 0; j < 10; j++) {
      const a = -0.5 + j * 0.1,
        b = -Math.sin((j + 1) * 0.28) * (0.2 + R() * 0.64);
      c.quadraticCurveTo(a - 0.01, b, a + 0.077, b * 0.64);
    }
    c.lineTo(0.58, 0.02);
    c.quadraticCurveTo(0.09, 0.11, -0.55, 0);
    c.fillStyle = col;
    c.fill();
    box(-0.33, 0.03, 0.71, 0.033, edge);
    box(-0.05, 0.14, 0.48, 0.012, edge);
    c.restore();
  }
  function alps(right, base, height, col, snow, R) {
    let points = [-120, base + 18],
      last = -120;
    while (last < right) {
      const x = last + 30 + R() * 116,
        peak = base - height * (0.63 + 0.45 * R());
      points.push(
        (last + x) * 0.5,
        peak + height * (0.25 + 0.26 * R()),
        x - 14,
        peak + 13,
        x - 10,
        peak + 14,
        x,
        peak,
        x + 16,
        peak + 24,
      );
      last = x;
    }
    polygon([...points, right + 200, base + 40, -120, base + 40], col);
    for (let i = 8; i < points.length - 2; i += 10) {
      const x = points[i],
        y = points[i + 1];
      polygon(
        [
          x,
          y,
          x - 10,
          y + 14,
          x - 14,
          y + 13,
          x - 23,
          y + 23,
          x - 18,
          y + 22,
          x - 27,
          y + 36,
          x - 5,
          y + 15,
          x - 9,
          y + 26,
          x + 1,
          y + 8,
          x + 14,
          y + 21,
        ],
        snow,
      );
    }
  }
  function palm(x, y, h, C, R) {
    c.save();
    c.translate(x, y);
    c.scale(h / 100, h / 100);
    const lean = R() * 18 - 9;
    polygon([-4, 1, lean * 0.4 - 1, -52, lean - 1.5, -99, lean + 2, -99, lean * 0.4 + 3, -55, 4, 1], C);
    c.translate(lean, -97);
    for (let i = 0; i < 11; i++) {
      const dx = (i % 2 === 0 ? 1 : -1) * (9 + R() * 38),
        dy = R() * 54 - 20;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(dx * 0.59, dy * 0.4 - 34, dx, dy + 9);
      c.quadraticCurveTo(dx * 0.63, dy * 0.45 - 20, 0, 0);
      c.fillStyle = C;
      c.fill();
      for (let j = 0; j < 12; j++) {
        const t = 0.06 + j * 0.073;
        const x = dx * t * (1.18 - 0.18 * t),
          y = 2 * (1 - t) * t * (dy * 0.4 - 33) + t * t * (dy + 9);
        line(x, y, x + dx * 0.085, y + (0.5 + R()) * (1 - t * 0.75) * 12, C, 1.25);
      }
    }
    c.restore();
  }
  function rooftops(width, base, scale, color, k, R) {
    for (let x = -110; x < width + 100;) {
      let w = (13 + R() * 44) * scale,
        h = (16 + R() * R() * 90) * scale;
      if (k === 1) h *= 0.56;
      const y = base - h;
      box(x, y, w, h, color);
      if (k === 1) polygon([x - 2, y, x + w * 0.23, y - 8, x + w * 0.82, y - 8, x + w + 2, y], color);
      else if (R() > 0.5) {
        box(x + w * 0.2, y - 6, w * 0.42, 7, color);
        box(x + w * 0.4, y - 9, 5, 6, color);
        if (R() > 0.55) {
          box(x + w * 0.23, y - 23, 1, 19, color);
          dot(x + w * 0.23, y - 23, 1.2, "#f8b277");
        }
      }
      box(x, y, 1.6, h, "#ffcc852c");
      for (let j = 3; j < w - 3; j += 6)
        for (let h1 = 5; h1 < h - 3; h1 += 7) {
          if (R() > 0.47) continue;
          c.globalAlpha = (0.12 + 0.74 * R()) * (k === 2 ? 1 : 0.36);
          box(x + j, y + h1, 3.2, 2.7, light[k]);
          c.globalAlpha = 1;
        }
      x += w - 1;
    }
  }
  function minaret(x, y, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(h / 100, h / 100);
    box(-4, -75, 8, 76, color);
    box(-5, -37, 10, 37, color);
    for (const y of [-75, -60, -39]) {
      box(-7, y, 14, 2.5, color);
      polygon([-7, y + 2, 7, y + 2, 4, y + 6, -4, y + 6], color);
    }
    dot(0, -79, 4, color);
    polygon([0, -91, 4, -79, -4, -79], color);
    box(-0.5, -98, 1, 22, color);
    c.restore();
  }
  function dhaka(x, y, zoom, R) {
    c.save();
    c.translate(x, y);
    c.scale(zoom, zoom);
    // A monumental geometric facade, a drum and two triangular openings.
    const wall = "#8a5b43",
      side = "#584635",
      window = "#383c33";
    box(-124, -65, 248, 66, wall);
    polygon([-69, -65, -69, -100, 0, -85, 68, -99, 68, -65], wall);
    polygon([0, -85, 68, -99, 68, 0, 0, 0], side);
    polygon([-92, -86, -69, -100, -69, 0, -92, 0], side);
    for (const i of [-1, 1]) {
      c.save();
      c.scale(i, 1);
      box(83, -75, 32, 75, side);
      box(81, -75, 15, 75, wall);
      box(117, -52, 23, 52, wall);
      box(117, -52, 4, 52, window);
      dot(62, -39, 18, window);
      box(61, -56, 2, 34, "#bc835f");
      box(40, -72, 2, 72, window);
      box(32, -72, 1, 72, window);
      box(103, -65, 3, 64, window);
      box(0, -72, 29, 72, wall);
      polygon([0, -63, 28, -24, 0, -24], window);
      box(3, -21, 24, 21, window);
      box(0, -63, 1.4, 63, side);
      c.restore();
    }
    box(-3, -130, 1.4, 43, side);
    polygon([-2, -128, 15, -124, 26, -128, 25, -113, 12, -111, -2, -114], "#215d48");
    dot(10, -120, 4.6, "#ce5d36");
    c.restore();
  }
  function torino(x, y, zoom) {
    c.save();
    c.translate(x, y);
    c.scale(zoom, zoom);
    // The stepped dome and spire of the Mole Antonelliana.
    const shadow = "#453044",
      lit = "#945762";
    box(-58, -63, 116, 65, shadow);
    box(-58, -63, 48, 65, lit);
    for (let i = 0; i < 15; i++) box(-54 + i * 7.3, -54, 3, 27, i % 3 ? "#da8972" : "#46283b");
    c.beginPath();
    c.moveTo(-64, -66);
    c.bezierCurveTo(-24, -91, -21, -136, -19, -148);
    c.lineTo(19, -148);
    c.bezierCurveTo(22, -136, 24, -91, 64, -66);
    c.closePath();
    c.fillStyle = shadow;
    c.fill();
    for (let j = -6; j <= 6; j++) {
      c.beginPath();
      c.moveTo(j * 3, -148);
      c.quadraticCurveTo(j * 4, -96, j * 10, -66);
      c.strokeStyle = j < 1 ? "#bd7466" : "#754954";
      c.lineWidth = 2;
      c.stroke();
    }
    box(-66, -66, 132, 4, shadow);
    box(-23, -151, 46, 5, shadow);
    box(-16, -174, 32, 25, shadow);
    box(-21, -175, 42, 4, shadow);
    for (let j = -2; j <= 2; j++) box(j * 6 - 1.6, -168, 3.2, 14, "#ffbb7e");
    polygon([-18, -175, -6, -193, -4, -221, 0, -260, 5, -221, 6, -193, 18, -175], shadow);
    box(-8, -196, 16, 4, shadow);
    box(-5, -221, 10, 3, shadow);
    line(0, -245, 0, -273, shadow, 1.3);
    dot(0, -269, 2, "#ffd595");
    c.restore();
  }
  function campus(x, y, zoom, R) {
    c.save();
    c.translate(x, y);
    c.scale(zoom, zoom);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      box(25, -128, 84, 128, "#442e37");
      box(101, -95, 32, 95, "#1b2b3b");
      box(27, -132, 86, 5, "#101f30");
      for (let j = 0; j < 9; j++) {
        for (let i = 0; i < 6; i++) {
          const a = 33 + i * 12,
            b = -121 + j * 13.5;
          box(a, b, 9, 10, "#0b1f2b");
          if (R() > 0.33) {
            box(a, b, 9, 9, R() > 0.33 ? "#fab562" : "#669ba4");
            box(a + 4, b, 1, 10, "#5c3934");
          }
          box(107, b + 22, 20, 7, "#13212a");
        }
        box(26, -111 + j * 13.5, 80, 1.8, "#84513e");
      }
      for (let n = 0; n < 4; n++) box(32 + n * 24, -136, 2.7, 136, "#95533b");
      box(16, -150, 14, 150, "#9b5335");
      box(27, -150, 4, 150, "#552c2c");
      c.restore();
    }
    box(-22, -166, 44, 166, "#6b3630");
    box(-19, -161, 38, 157, "#0a2730");
    for (let i = 0; i < 11; i++) {
      box(-17, -153 + 13 * i, 34, 9, i % 3 ? "#ffc479" : "#448385");
      box(-8, -153 + 13 * i, 2, 10, "#0a2731");
      box(8, -153 + 13 * i, 2, 10, "#0a2731");
    }
    box(-32, -159, 64, 23, "#392731");
    c.fillStyle = "#ffdb8d";
    c.font = "bold 17px sans-serif";
    c.textAlign = "center";
    c.fillText("AUST", 0, -142);
    box(-37, -29, 74, 30, "#251f29");
    box(-27, -22, 54, 22, "#cc8b58");
    for (let i = -3; i <= 3; i++) box(i * 9, -23, 2, 23, "#152029");
    c.restore();
  }
  function scenery(k, margin) {
    const R = random(1452 + 81 * k),
      width = W + margin * 2;
    const m = mobile,
      zoom = Math.min(1.13, W / 1020 + 0.18);
    const sun = margin + W * (m ? 0.775 : 0.677),
      rise = m ? 324 : 233;
    box(0, 0, width, H, grad(0, water + 5, ...sky[k]));
    if (k > 0)
      for (let i = 0; i < 470; i++) {
        const y = R() * water * 0.68;
        c.globalAlpha = (1 - y / (water * 0.75)) * R() * (k === 2 ? 1 : 0.28);
        dot(width * R(), y, 0.5 + R() * 0.92, "#fffee5");
      }
    c.globalAlpha = 1;
    const rad = (m ? 44 : 64) * (k === 2 ? 0.64 : 1);
    if (k === 2) glow(sun, rise, rad * 6, "#ffe6be6a", "#9cefff13", "#baddff00");
    else glow(sun, rise, rad * 5.2, "#fff9aeef", "#ffc36499", "#ff913626", "#ff933400");
    glow(sun, rise, rad * 1.64, "#fffff1", "#ffc9818f", "#ffde8700");
    dot(sun, rise, rad, sunColor[k]);
    if (k === 2) {
      for (let i = 0; i < 43; i++) {
        const a = R() * tau,
          d = rad * 0.77 * R();
        dot(sun + d * cos(a), rise + d * sin(a), 0.5 + R() * 4, "#c58a4b20");
      }
    }
    for (let i = 0; i < 78; i++) {
      const x = width * R(),
        y = 90 + R() * (water - 135);
      cloud(
        x,
        y,
        45 + R() * 370,
        R() * 20 + 1,
        k === 2 ? "#9ed9ff11" : y < rise ? "#ffdcb224" : "#ffeeaf66",
        k === 2 ? "#ffd19c27" : "#ffefd888",
        R,
      );
    }
    for (let i = 0; i < 30; i++)
      box(width * R(), rise + R() * 78, 42 + R() * 166, 0.6 + R() * 2, k === 2 ? "#f8dfee18" : "#fff1be73");
    if (k === 1) {
      alps(width + 120, water - 36, 130 * zoom, "#d69186", "#ffdbb6", R);
      alps(width + 140, water - 2, 108 * zoom, "#a86573", "#ffb18e", R);
    }
    rooftops(width, water - 17, zoom * 0.94, haze[k], k, R);
    rooftops(width, water - 5, zoom * 0.75, far[k], k, R);
    if (k === 0) {
      const x = margin + W * (m ? 0.29 : 0.52);
      for (const d of [-46, 46]) minaret(x + d * zoom, water - 10, 120 * zoom, far[k]);
      dot(x, water - 54 * zoom, 35 * zoom, far[k]);
      box(x - 37 * zoom, water - 57 * zoom, 74 * zoom, 48 * zoom, far[k]);
      box(x - 1, water - 99 * zoom, 2, 30, far[k]);
      dhaka(margin + W * (m ? 0.59 : 0.826), water - 4, zoom, R);
    } else if (k === 1) {
      torino(margin + W * (m ? 0.58 : 0.8), water + 6, zoom * 0.94);
      const x = margin + W * 0.35;
      dot(x, water - 66 * zoom, 37 * zoom, mid[k]);
      box(x - 44 * zoom, water - 63 * zoom, 88 * zoom, 67 * zoom, mid[k]);
      box(x - 6 * zoom, water - 117 * zoom, 12 * zoom, 24 * zoom, mid[k]);
    } else {
      campus(margin + W * (m ? 0.54 : 0.79), water + 8, zoom, R);
      for (const j of [0, 1, 2])
        minaret(margin + W * (0.38 + j * 0.07), water, zoom * (114 - (j % 2) * 31), mid[k]);
    }
    // Tree line and riverbank.
    for (let i = 0; i < width; i += 2 + R() * 5) {
      const y = water - R() * 9 - 3;
      dot(i, y, (3 + R() * 10) * zoom, mid[k]);
      dot(i + 4, y + 2, 5 + 8 * R(), near[k]);
    }
    if (k !== 1) {
      for (const f of [0.014, 0.1, 0.16, 0.39, 0.93, 0.97, 1.05])
        palm(margin + W * f, water, zoom * (R() * 53 + 53), near[k], R);
    } else
      for (let i = 0; i < 45; i++) {
        const x = width * R(),
          h = (R() * 39 + 20) * zoom;
        polygon(
          [x - 4, water, x - 6, water - h * 0.4, x, water - h, x + 6, water - h * 0.4, x + 4, water],
          near[k],
        );
      }
    box(0, water - 6, width, 7, near[k]);
    const orange = k === 2 ? "#ffb764" : "#ffeaaf";
    for (let i = 0; i < width / 25; i++) {
      const a = R() * width;
      dot(a, water - 6, 1.6, orange);
      glow(a, water - 6, 9, "#ffcb6b9f", "#ffe2aa00");
    }
    box(0, water, width, H - water, grad(water, H - water, river[k], near[k], "#061d26"));
    // Reversed bands of the actual skyline broken into small ripples.
    const strip = document.createElement("canvas");
    strip.width = c.canvas.width;
    strip.height = 123;
    strip
      .getContext("2d")
      .drawImage(
        c.canvas,
        0,
        ((water - 123) * c.canvas.height) / H,
        c.canvas.width,
        (c.canvas.height / H) * 123,
        0,
        0,
        strip.width,
        123,
      );
    for (let j = 0; j < 119; j += 2) {
      c.globalAlpha = 0.36 * (1 - smooth((j - 42) / 75));
      c.drawImage(strip, 0, 120 - j, strip.width, 2, R() * 6 - 3, water + j, width, 2);
    }
    for (let i = 0; i < 1400; i++) {
      const x = R() * width,
        y = water + R() * 132;
      c.globalAlpha = R() * 0.3;
      box(x, y, 2 + R() * 45, 0.4 + R() * 1.4, i % 2 ? "#fff2bd" : "#041e2c");
    }
    c.globalAlpha = 1;
    for (let q = 0; q < 22; q++) {
      const x = R() * width;
      for (let i = 0; i < 14; i++) {
        c.globalAlpha = R() * (k === 2 ? 0.75 : 0.33);
        box(x + R() * 9 - 5, water + R() * 58, R() * 13, 1, orange);
      }
    }
    c.globalAlpha = 1;
  }
  function background(progress, clock) {
    const left = Math.floor(progress),
      right = Math.min(2, left + 1),
      frac = progress - left;
    const margin = Math.min(200, W * 0.25),
      width = W + margin * 2;

    function paintCity(k, opacity) {
      if (opacity < 0.001) return;
      const off = progress - k;
      const image = layer(
        "city" + k,
        width,
        H,
        () => scenery(k, margin),
        Math.min(unit, Math.sqrt(1470000 / (width * H))),
      );
      c.globalAlpha = opacity;
      const dx = -margin - off * margin * 0.94;
      c.drawImage(image, dx, 0, width, H);
      c.globalAlpha = 1;
    }
    paintCity(left, 1);
    paintCity(right, smooth((frac - 0.1) / 0.8));
    const sx = W * (mobile ? 0.775 : 0.677) - margin * 0.94 * (frac - smooth((frac - 0.1) / 0.8));
    const R = random(189);
    for (let i = 0; i < 136; i++) {
      const y = R() * 130;
      const x = sx + (R() - 0.5) * (80 + y) + 5 * sin(clock + i * 5);
      c.globalAlpha = (0.52 + 0.35 * sin(clock * 2 + i)) * (1 - y / 154);
      box(x, water + 2 + y, 4 + R() * 19, 1.2, "#ffe3a1");
    }
    c.globalAlpha = 1;
    // A flock in the distance.
    for (let i = 0; i < 9; i++) {
      const x =
        W * (mobile ? 0.42 : 0.84) +
        Math.sin(i * 1.65) * 70 +
        ((clock * 10 - progress * 56 + W * 0.2) % (W + 430)) -
        W * 0.2;
      const y = (mobile ? 295 : 143) + Math.sin(i * 0.78) * 27 + Math.sin(clock * 0.83 + i) * 4;
      const wing = 5 * Math.sin(clock * 4 + i * 0.74),
        size = 5 + (i % 3) * 2;
      c.strokeStyle = progress > 1.5 ? "#80b2bf" : "#19323a";
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(x - size, y - wing);
      c.quadraticCurveTo(x - size * 0.45, y - wing * 0.8 - 2, x, y + 2);
      c.quadraticCurveTo(x + size * 0.45, y - wing * 0.8 - 2, x + size, y - wing);
      c.stroke();
    }
    if (progress < 1.5) {
      const y = water + 37 + sin(clock * 1.6) * 1.6;
      const x = W * 0.88 - progress * W * 0.42 - 28 + 38 * cos(clock * 0.15);
      c.save();
      c.translate(x, y);
      c.scale(mobile ? 0.61 : 1, mobile ? 0.61 : 1);
      polygon([-60, -11, -29, -4, 24, -5, 58, -14, 39, 2, 22, 5, -40, 4], "#102f32");
      box(-10, -67, 1.5, 64, "#132f30");
      polygon([-9, -64, 28, -13, -9, -11], "#ffe4a7");
      polygon([-14, -57, -38, -10, -14, -9], "#c97b49");
      box(-47, 8, 90, 1, "#0e2527a1");
      box(-34, 12, 59, 2, "#0e252794");
      c.restore();
    }
    if (progress > 1.46) {
      c.globalAlpha = smooth((progress - 1.46) * 2);
      const t = (clock * 0.18) % 1;
      if (t > 0.15 && t < 0.42) {
        const x = W * (0.85 - (t - 0.15) * 1.8),
          y = 70 + (t - 0.15) * 490;
        const g = c.createLinearGradient(x, y, x + 120, y - 48);
        g.addColorStop(0, "#fff3c4");
        g.addColorStop(1, "#fff3c400");
        line(x, y, x + 120, y - 48, g, 1.6);
        glow(x, y, 4, "#fffcef", "#ffecb300");
      }
      c.globalAlpha = 1;
    }
  }
  const black = "#051416",
    iron = "#23373a",
    brass = "#e5aa51",
    shine = "#ffeab2",
    red = "#ab432e";
  const bronze = (y, h) => grad(y, h, "#fff3cc", "#ffc676", "#96501f", "#d79e47");
  const metal = (y, h) => grad(y, h, "#f1f3dc", "#8eaaa8", "#314347", "#879792");
  const jade = (y, h) => grad(y, h, "#558477", "#115447", "#123834", "#062829");
  function wheel(x, rad, theta) {
    c.save();
    c.translate(x, -rad);
    dot(0, 0, rad, black);
    ring(0, 0, rad - 2, "#83918a", 2.3);
    c.rotate(theta / rad);
    if (rad > 22) {
      ring(0, 0, rad - 5, red, 3.4);
      for (let j = 0; j < 16; j++) {
        c.rotate(tau / 16);
        box(-1.45, -rad + 6, 3, rad - 7, "#b65732");
        box(-1.5, -rad + 6, 0.7, rad - 7, "#e68d47");
      }
      c.fillStyle = "#5f7978";
      c.beginPath();
      c.arc(0, 0, rad - 6, PI * 0.66, PI * 1.34);
      c.fill();
    } else {
      dot(0, 0, rad - 4, iron);
      for (let j = 0; j < 9; j++) {
        c.rotate(tau / 9);
        dot(0, rad * 0.49, rad * 0.13, black);
      }
    }
    dot(0, 0, rad * 0.218, "#939e91");
    dot(0, 0, rad * 0.14, "#3c4742");
    dot(0, 0, rad * 0.068, brass);
    c.restore();
  }
  function rivets(x, y, n, spacing, color = brass) {
    for (let i = 0; i < n; i++) dot(x + spacing * i, y, 1.12, color);
  }
  function carriage(x, y, type) {
    c.save();
    c.translate(x, y);
    const w = 305;
    box(0, -47, w + 14, 23, black);
    box(21, -30, 260, 10, iron);
    box(4, -121, w - 8, 86, jade(-121, 86));
    for (const j of [0, 1]) {
      const a = j === 0 ? 4 : w - 27;
      box(a, -111, 23, 73, "#092a2a");
      box(a + 3, -106, 17, 64, "#25504a");
      box(a + 5, -104, 13, 31, "#fcbe69");
      box(a + 3, -70, 17, 1, brass);
      box(a + 6, -65, 11, 19, iron);
      box(a + 18, -69, 1.5, 10, brass);
      box(a + 1, -41, 20, 2, brass);
      box(a + 1, -34, 20, 2, "#839693");
    }
    box(28, -107, w - 56, 37, "#b39b5c");
    for (let j = 0; j < 10; j++) {
      const a = 30 + 24.6 * j;
      box(a, -105, 23, 33, black);
      box(a + 2, -102, 19, 28, grad(-102, 28, "#db8241", "#ffe8a2", "#ffd180"));
      if ((j + type) % 3) {
        dot(a + 11, -87, 4.4, "#53483b");
        dot(a + 11, -77, 7, "#504238");
        box(a + 1, -78, 20, 6, black);
      }
      box(a + 1, -97, 21, 2, "#303a33");
      box(a + 16, -103, 3, 29, "#473c313d");
    }
    for (let j = 0; j < 8; j++) {
      box(32 + 30.3 * j, -62, 26, 17, "#092626");
      box(33 + 30.3 * j, -61, 24, 15, "#18453b");
    }
    box(2, -114, w - 4, 2, brass);
    box(3, -69, w - 6, 2.2, brass);
    box(3, -41, w - 6, 2.5, brass);
    box(1, -36, w - 2, 2, red);
    box(0, -124, w, 9, metal(-124, 9));
    polygon([-3, -120, 16, -132, w - 20, -132, w + 3, -120], iron);
    box(9, -127, 288, 1.6, "#99a69b");
    rivets(27, -117, 26, 10, "#ead099");
    for (let i = 0; i < 6; i++) box(32 + i * 42, -136, 18, 4, "#101f22");
    c.restore();
  }
  function paintEngine() {
    // Coal tender, brass-lined cab and the boiler.
    box(-493, -46, 456, 20, black);
    box(-488, -107, 148, 69, jade(-107, 69));
    const R = random(838);
    for (let i = 0; i < 75; i++)
      dot(-476 + 125 * R(), -111 - R() * 10, 3 + R() * 7, i % 3 ? "#0b181b" : "#30393a");
    box(-489, -114, 148, 8, iron);
    box(-489, -110, 150, 3, brass);
    box(-482, -101, 136, 56, brass);
    box(-480, -99, 132, 52, jade(-100, 54));
    rivets(-474, -94, 14, 9);
    rivets(-474, -53, 14, 9);
    c.font = "700 17px Georgia,serif";
    c.fillStyle = shine;
    c.textAlign = "center";
    c.fillText("T. C.", -414, -68);
    line(-461, -74, -445, -74, brass, 1.6);
    line(-383, -74, -367, -74, brass, 1.6);
    box(-489, -41, 154, 4, red);
    box(-334, -146, 98, 95, jade(-146, 72));
    box(-329, -140, 86, 49, brass);
    box(-327, -138, 82, 45, black);
    for (let j = 0; j < 3; j++) {
      const a = -324 + j * 26;
      box(a, -135, 23, 38, grad(-135, 38, "#e58a3d", "#fff4b2", "#f6bd62"));
      box(a, -127, 23, 2, iron);
      box(a, -103, 23, 6, "#7c461a5c");
    }
    dot(-261, -117, 6, "#34322a");
    box(-270, -110, 16, 14, "#323930");
    box(-267, -125, 11, 4, iron);
    box(-264, -123, 14, 2, iron);
    box(-329, -86, 78, 21, "#153633");
    box(-306, -83, 32, 15, brass);
    box(-304, -81, 28, 11, red);
    c.font = "bold 10px monospace";
    c.fillStyle = "#fff4cc";
    c.fillText("027", -290, -72);
    polygon([-348, -146, -335, -158, -242, -158, -228, -146], iron);
    box(-346, -148, 117, 5, bronze(-148, 5));
    line(-334, -157, -244, -157, "#a9ada0", 1.6);
    box(-342, -135, 4, 90, iron);
    box(-337, -135, 2, 90, brass);
    for (let i = 0; i < 3; i++) box(-341, -32 + i * 9, 21, 2.3, "#b2baa8");
    // Steam domes, whistle and flared smokestack.
    for (const x of [-205, -146]) {
      dot(x, -127, 13, brass);
      box(x - 13, -128, 26, 18, bronze(-128, 18));
      box(x - 16, -116, 32, 7, iron);
      box(x - 16, -116, 32, 2, brass);
      box(x - 9, -143, 18, 3, brass);
    }
    box(-233, -142, 4, 39, brass);
    box(-238, -140, 14, 4, brass);
    box(-228, -140, 3, 19, iron);
    polygon([-87, -113, -84, -146, -94, -161, -94, -168, -52, -168, -52, -161, -62, -146, -58, -113], black);
    box(-95, -166, 44, 4, bronze(-166, 4));
    box(-85, -149, 24, 3, brass);
    box(-82, -145, 4, 30, iron);
    box(-91, -122, 36, 11, iron);
    box(
      -250,
      -117,
      205,
      61,
      grad(-117, 61, "#0a262a", "#306451", "#77a18b", "#226451", "#114736", "#0b302c", "#071918"),
    );
    box(-98, -117, 57, 61, grad(-117, 61, "#0c2425", "#48605f", "#15262b", "#111b21"));
    for (const x of [-248, -220, -176, -119, -100, -49]) {
      box(x - 1, -118, 7, 62, black);
      box(x, -118, 4, 62, bronze(-118, 62));
    }
    box(-246, -92, 201, 2.3, "#191b16");
    box(-246, -93, 201, 1.6, shine);
    for (let i = 0; i < 10; i++) box(-241 + 20 * i, -95, 3, 6, "#b4904b");
    stroke([-243, -78, -172, -78, -166, -72, -59, -72], brass, 2.3);
    box(-44, -114, 7, 57, iron);
    box(-39, -107, 5, 43, black);
    box(-33, -97, 8, 24, bronze(-97, 24));
    // Headlamp and the pilot.
    box(-53, -123, 24, 7, black);
    box(-47, -142, 14, 21, brass);
    box(-45, -145, 11, 5, iron);
    box(-34, -140, 4, 15, shine);
    box(-335, -63, 315, 12, black);
    box(-334, -62, 315, 3, brass);
    box(-334, -59, 315, 4, red);
    rivets(-327, -57, 26, 11, shine);
    box(-37, -68, 7, 28, brass);
    box(-33, -47, 18, 10, red);
    box(-19, -47, 8, 12, black);
    polygon([-38, -35, -18, -35, 0, -5, -51, -5], red);
    box(-52, -8, 53, 5, black);
    for (let i = 0; i < 5; i++) line(-38 + i * 4, -34, -47 + i * 10, -7, black, 3.7);
    box(-128, -52, 51, 26, metal(-52, 26));
    box(-121, -51, 38, 25, iron);
    for (let i = 0; i < 6; i++) box(-118 + i * 6, -46, 2, 15, "#6a7d77");
    box(-225, -68, 111, 5, bronze(-68, 5));
  }
  function steam(x, y, t, s, density) {
    const R = random(29);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    for (let i = 0; i < 36; i++) {
      const p = (t * 0.294 + i / 36) % 1;
      const cx = -p * (284 + 105 * density) + 12 * p * sin(i * 2 + t * 0.47);
      const cy = -102 * (1 - Math.exp(-p * 4.2)) - 83 * p + sin(p * 8 + i) * 19 * p;
      const w = 10 + p * (20 + R() * 49);
      c.globalAlpha = (1 - p) ** 2 * 0.61;
      glow(cx, cy, w * 1.5, "#fcf9debc", "#ffefc472", "#edf2dc00");
      c.globalAlpha = (1 - p) ** 2 * 0.32;
      for (let j = 0; j < 4; j++)
        dot(cx + w * (R() - 0.5), cy + w * (R() - 0.5), w * (0.24 + R() * 0.42), "#fff4d6");
    }
    c.restore();
  }
  function engine(x, y, s, angle, t, speed) {
    steam(x - 73 * s, y - 167 * s, t, s, speed);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const lamp = stops(c.createLinearGradient(-31, -129, 221, -130), ["#fff4bfc7", "#ffe9a339", "#ffda8700"]);
    polygon([-33, -138, 210, -164, 210, -54, -33, -127], lamp);
    const parts = layer(
      "rolling-stock",
      1220,
      185,
      () => {
        c.translate(1212, 180);
        carriage(-1113, 0, 0);
        carriage(-802, 0, 1);
        paintEngine();
      },
      Math.min(2.1, Math.max(1, unit * s * 1.24)),
    );
    if (x / s > 1106) {
      const extra = layer("coach", 319, 146, () => carriage(0, 139, 0), Math.min(2, unit * s));
      for (let a = -1424; a >= -x / s - 317; a -= 311) {
        c.drawImage(extra, a, -139, 319, 146);
        for (const b of [32, 67, 233, 268]) wheel(a + b, 16, angle);
      }
    }
    c.drawImage(parts, -1212, -180 + sin(t * 8) * 0.45, 1220, 185);
    glow(-31, -133, 32, "#fffadc", "#ffd68173", "#ffc86300");
    dot(-31, -133, 6, "#ffffe0");
    for (const x of [-1081, -1046, -880, -845, -770, -735, -569, -534, -460, -419, -379, -55, -93, -310])
      wheel(x, 16, angle);
    for (const x of [-1101, -900, -790, -589, -479]) {
      box(x, -19, 77, 6, iron);
      rivets(x + 4, -16, 6, 13, "#acb0a5");
    }
    const rad = 30;
    for (const x of [-264, -200, -136]) wheel(x, rad, angle);
    const phi = angle / rad,
      dx = 15 * cos(phi),
      dy = 15 * sin(phi),
      pin = -30 + dy;
    const end = -136 + dx + Math.sqrt(58 * 58 - dy * dy);
    line(-264 + dx, pin, -136 + dx, pin, black, 8);
    line(-264 + dx, pin, -136 + dx, pin, "#a8b9b2", 5.6);
    line(-136 + dx, pin, end, -30, black, 8);
    line(-136 + dx, pin, end, -30, shine, 4.8);
    box(end, -33, -46 - end, 6, metal(-33, 6));
    box(-73, -42, 28, 18, metal(-42, 18));
    for (const a of [-264, -200, -136]) {
      dot(a + dx, pin, 6.3, "#394444");
      dot(a + dx, pin, 4.4, shine);
      dot(a + dx, pin, 2.1, red);
    }
    c.restore();
  }
  function viaduct(t) {
    box(0, 562, W, 78, "#0a2024");
    const tile = layer("span", 156, 78, () => {
      box(0, 0, 156, 78, "#06191d");
      for (let i = 0; i < 7; i++) {
        box(i * 26, 0, 12, 9, "#593b31");
        box(i * 26, 1, 11, 3, "#ac7346");
      }
      box(0, 0, 156, 3, metal(0, 3));
      box(0, 7, 156, 10, grad(7, 10, "#515e57", "#0d2022", "#263438"));
      rivets(6, 11, 8, 19, "#9c9581");
      for (const u of [0, 1]) {
        const x = u * 78;
        polygon([x + 9, 19, x + 69, 19, x + 39, 62], "#143035");
        line(x + 4, 19, x + 41, 73, "#283b3d", 8);
        line(x + 4, 17, x + 41, 71, "#756047", 1.4);
        line(x + 74, 19, x + 38, 73, "#233638", 8);
        line(x + 74, 17, x + 38, 71, "#62573e", 1.4);
        dot(x + 39, 70, 2.5, "#869388");
      }
      box(0, 17, 10, 61, iron);
      box(0, 18, 2, 59, "#806348");
      box(0, 69, 156, 9, black);
    });
    for (let x = (-t % 156) - 156; x < W; x += 156) c.drawImage(tile, x, 562, 156, 78);
    box(0, 585, W, 55, grad(585, 55, "#061b1d00", "#061b1df2"));
  }
  const frame = root.querySelector(".journey-frame");
  const route = root.querySelector(".route");
  const stopsUI = Array.from(route.querySelectorAll("button"));
  const panels = Array.from(root.querySelectorAll(".journey-copy article"));
  const player = root.querySelector("#journey-play");
  const globalPause = document.querySelector(".motion-toggle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const off = () => reduced.matches || document.documentElement.classList.contains("motion-paused");
  let visible = false,
    request = 0,
    last = 0,
    age = 0,
    progress = 0,
    target = 0,
    distance = 0,
    displayed = -1;
  let tour = null,
    manual = false,
    lastY = 0,
    gesture = null,
    track = 0;
  const go = () => {
    if (!request && visible && !document.hidden) request = requestAnimationFrame(draw);
  };
  function setStop(k) {
    if (k === displayed) return;
    displayed = k;
    panels.forEach((el, j) => {
      el.hidden = k !== j;
      stopsUI[j].setAttribute("aria-pressed", String(k === j));
    });
    root.querySelector("#stop-count").textContent = "0" + (k + 1);
    if (!off())
      panels[k].animate?.(
        [
          { opacity: 0.05, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 485, easing: "cubic-bezier(.2,.7,.2,1)", id: "entrance" },
      );
  }
  function transport(mode) {
    player.querySelector("span").textContent = mode;
    player
      .querySelector("path")
      .setAttribute("d", mode.startsWith("Pause") ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 3 17 10 5 17Z");
  }
  // Selecting a station while the scene is pinned aligns the document
  // with that stop. The scene stays in place and ordinary scrolling resumes.
  function align(k) {
    if (!root.classList.contains("sticky-route")) return;
    const top = parseFloat(getComputedStyle(frame).top);
    if (Math.abs(frame.getBoundingClientRect().top - top) > 10) return;
    const y =
      root.getBoundingClientRect().top +
      scrollY -
      top +
      (root.offsetHeight - frame.offsetHeight) * [0.015, 0.475, 0.98][k];
    lastY = y;
    window.scrollTo({ top: y, behavior: "instant" });
  }
  function select(k) {
    tour = null;
    manual = true;
    lastY = scrollY;
    transport("Play journey");
    target = clamp(k, 0, 2);
    align(target);
    go();
  }
  function tourFrame(step) {
    tour.time += step;
    const t = tour.time;
    if (t < 1.9) target = 0;
    else if (t < 4.4) target = smooth((t - 1.9) / 2.5);
    else if (t < 7.7) target = 1;
    else if (t < 10.2) target = 1 + smooth((t - 7.7) / 2.5);
    else target = 2;
    if (t >= 12.25) {
      tour = null;
      align(2);
      transport("Replay journey");
    }
  }
  function draw(now) {
    request = 0;
    if (!visible || document.hidden) return;
    const stopped = off() || tour?.paused;
    if (last && now - last < 31 && !stopped) {
      go();
      return;
    }
    const dt = last && !stopped ? Math.min(0.09, (now - last) / 1000) : 0;
    last = now;
    age += dt;
    if (tour && !stopped) tourFrame(dt);
    const before = progress;
    if (!tour?.paused) progress += (target - progress) * (stopped ? 1 : 1 - Math.exp(-(tour ? 9 : 5.2) * dt));
    if (Math.abs(progress - target) < 0.001) progress = target;
    setStop(Math.round(progress));
    if (progress !== before) route.style.setProperty("--distance", ((0.5 + progress) / 3) * 100 + "%");
    const speed = dt ? Math.min(Math.abs(progress - before) / dt, 1) : 0;
    // Integrate wheel travel at the rail, including station-to-station travel.

    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    background(progress, age);
    const scale = Math.min(1.16, W / (mobile ? 644 : 1050));
    const x = W * (mobile ? 0.64 + 0.118 * progress : 0.48 + 0.174 * progress);
    const travel = dt * 48 + 410 * (progress - before);
    track += travel * scale;
    distance += travel + ((progress - before) * W * (mobile ? 0.118 : 0.174)) / scale;
    engine(x, 562, scale, distance, age, speed);
    viaduct(track);
    if (!stopped) go();
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const oldW = W,
      oldU = unit;
    W = (H * width) / height;
    mobile = W < 850;
    water = mobile ? 453 : 412;
    unit = Math.min(1.9, (height / H) * Math.min(2, devicePixelRatio || 1), Math.sqrt(1710000 / (W * H)));
    if (W !== oldW || unit !== oldU || canvas.width !== Math.round(W * unit)) {
      canvas.width = Math.round(W * unit);
      canvas.height = Math.round(H * unit);
      bank.clear();
    }
    go();
  }
  function follow() {
    if (!visible || !root.classList.contains("sticky-route")) return;
    const rect = root.getBoundingClientRect(),
      top = parseFloat(getComputedStyle(frame).top);
    const y = clamp((top - rect.top) / Math.max(1, root.offsetHeight - frame.offsetHeight));
    if (manual) {
      if (Math.abs(scrollY - lastY) < 46 || y <= 0 || y >= 1) return;
      manual = false;
      tour = null;
      transport("Play journey");
    }
    if (off()) {
      target = Math.round(y * 2);
    } else target = smooth((y - 0.06) / 0.33) + smooth((y - 0.56) / 0.33);
    go();
  }
  function mode() {
    const locked = off();
    if (locked) {
      tour = null;
      target = Math.round(progress);
      transport("Play journey");
    }
    player.hidden = locked;
    const canPin = innerHeight >= frame.offsetHeight + document.querySelector(".header").offsetHeight - 1;
    root.classList.toggle("sticky-route", canPin && !reduced.matches);
    last = 0;
    resize();
    go();
  }
  player.addEventListener("click", () => {
    if (tour) {
      tour.paused = !tour.paused;
      last = 0;
      transport(tour.paused ? "Resume journey" : "Pause journey");
      go();
      return;
    }
    if (frame.getBoundingClientRect().top > document.querySelector(".header").offsetHeight + 12) {
      root.scrollIntoView({ behavior: "instant", block: "start" });
    }
    manual = true;
    lastY = scrollY;
    tour = { time: progress > 0.07 ? -0.25 : 0, paused: false };
    transport("Pause journey");
    go();
  });
  stopsUI.forEach((button, i) => {
    button.addEventListener("click", () => select(i));
    button.addEventListener("keydown", (event) => {
      const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: 2 }[event.key];
      if (j === undefined) return;
      event.preventDefault();
      const k = clamp(j, 0, 2);
      stopsUI[k].focus({ preventScroll: true });
      select(k);
    });
  });
  frame.addEventListener(
    "touchstart",
    (e) => {
      gesture = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  frame.addEventListener("touchcancel", () => (gesture = null), { passive: true });
  frame.addEventListener(
    "touchend",
    (e) => {
      if (!gesture || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - gesture.clientX,
        dy = e.changedTouches[0].clientY - gesture.clientY;
      gesture = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > 1.6 * Math.abs(dy)) select(displayed + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
  root.classList.add("railway-ready");
  root.querySelector(".journey-bar").hidden = false;
  route.style.setProperty("--distance", "16.6667%");
  setStop(0);
  mode();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  addEventListener("resize", mode);
  reduced.addEventListener("change", mode);
  globalPause.addEventListener("click", mode);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    go();
  });
  addEventListener("scroll", follow, { passive: true });
  if ("IntersectionObserver" in window)
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
        if (visible) {
          follow();
          go();
        } else {
          manual = false;
          tour = null;
          transport("Play journey");
        }
      },
      { rootMargin: "100px 0px" },
    ).observe(frame);
  else {
    visible = true;
    go();
  }
})();
