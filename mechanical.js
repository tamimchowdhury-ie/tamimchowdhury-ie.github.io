(() => {
  "use strict";
  const root = document.documentElement;
  const host = document.querySelector(".portrait-wrap");
  const canvas = host.querySelector("canvas");
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  const button = document.querySelector("#inside"),
    label = button.querySelector(".switch-label span");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const disabled = () => reduced.matches || root.classList.contains("motion-paused");
  const TAU = 2 * Math.PI,
    sin = Math.sin,
    cos = Math.cos;
  const range = (x, min, max) => Math.max(min, Math.min(max, x));
  const smooth = (x) => {
    x = range(x, 0, 1);
    return x * x * (3 - 2 * x);
  };
  // Work in a 600-unit square. Cache the turned parts, beveled teeth and
  // engraved scale at the device resolution instead of repainting every tick.
  let c = ctx,
    resolution = 1,
    dial,
    insidePlate,
    wheels;
  const metal = ["#684529", "#bb8347", "#f8dba0", "#99612f", "#e6ae65", "#ffe4af", "#a5743e"];
  const silver = ["#385353", "#a2b3ae", "#f2f5e9", "#778c88", "#d6e0d4", "#465c5a"];
  const dark = ["#122523", "#3c5451", "#172e2c", "#071916", "#364943", "#0f211e"];
  const yellow = "#f2c783";
  function gradient(colors, x1, y1, x2, y2) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  const vertical = (palette, y, r) => gradient(palette, 0, y - r, 0, y + r);
  const radial = (palette, r) => gradient(palette, -0.72 * r, -r, 0.66 * r, r);
  function ring(r, color, width = 1, from = 0, to = TAU) {
    c.beginPath();
    c.arc(0, 0, r, from, to);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  function disc(x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }
  function line(x1, y1, x2, y2, color, w = 1) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function ticks(r, count, long, short, color, w = 1, major = 5) {
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count,
        d = i % major === 0 ? long : short;
      line(cos(a) * r, sin(a) * r, cos(a) * (r - d), sin(a) * (r - d), color, i % major === 0 ? w * 1.65 : w);
    }
  }
  function bolt(x, y, r, angle = 0.7) {
    c.save();
    c.translate(x, y);
    disc(0, 0, r + 1.4, "#06130f");
    disc(0, 0, r, radial(silver, r));
    ring(r * 0.85, "#4d5f59", 0.65);
    c.rotate(angle);
    line(-r * 0.72, 0, r * 0.72, 0, "#253430", r * 0.34);
    c.restore();
  }
  function sprite(half, fn) {
    const previous = c,
      layer = document.createElement("canvas");
    layer.width = layer.height = Math.ceil(2 * half * resolution);
    c = layer.getContext("2d");
    c.translate(layer.width / 2, layer.width / 2);
    c.scale(resolution, resolution);
    fn();
    c = previous;
    return (x = 0, y = 0, a = 0) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.drawImage(layer, -half, -half, half * 2, half * 2);
      c.restore();
    };
  }
  function rim() {
    // Outer calibration marks and brushed brass bezel.
    const halo = c.createRadialGradient(0, 0, 217, 0, 0, 297);
    halo.addColorStop(0, "#000b");
    halo.addColorStop(0.63, "#02131177");
    halo.addColorStop(1, "#01120f00");
    ring(256, halo, 80);
    ring(282, "#abcfc332", 0.8);
    ring(267, "#a6bb9d6b", 0.7);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate((i * TAU) / 4);
      line(259, 0, 299, 0, "#cda36b99", 0.9);
      line(282, -5, 282, 5, "#e1bc7b99", 1.1);
      c.restore();
    }
    ticks(273, 180, 6, 2.5, "#efd7a989", 0.85);
    ring(253, "#020e0e", 18);
    ring(261, radial(metal, 251), 2.5);
    ring(258, radial(dark, 252), 3);
    ring(232, radial(["#091c1b", "#203734", "#041412", "#122a27"], 240), 49);
    ring(255, "#86683f", 1);
    ring(254, "#061413", 1);
    ticks(250, 240, 11, 4.5, "#f1d6a097", 1, 10);
    for (let j = 0; j < 24; j++) {
      const a = (TAU * j) / 24;
      c.save();
      c.rotate(a);
      if (j % 2 === 0) {
        c.fillStyle = "#e5ca9b";
        c.font = "500 9px monospace";
        c.textAlign = "center";
        c.fillText(String(j * 15).padStart(3, "0"), 0, -226);
      } else bolt(0, -229, 3.1, a + 1);
      c.restore();
    }
    ring(219, "#9c7f50", 0.8);
    ring(215, "#020909", 5);
    ring(212, radial(metal, 216), 5);
    ring(209, "#060f0e", 3);
    ring(207, radial(metal, 207), 1.6);
    const shadow = c.createRadialGradient(0, 0, 180, 0, 0, 208);
    shadow.addColorStop(0, "#020b0800");
    shadow.addColorStop(1, "#020b08b5");
    ring(193, shadow, 28);
  }
  // Spur gears with equal module have the same circular pitch. Mirror both
  // flanks of each tooth about its radial center line.
  function wheel(teeth, module, steel = false, spokes = 6) {
    const pitch = (module * teeth) / 2,
      tip = pitch + module,
      rootRadius = pitch - 1.25 * module;
    const colors = steel ? silver : metal;
    const pressure = Math.PI / 9,
      base = pitch * cos(pressure),
      step = TAU / teeth;
    return sprite(Math.ceil(tip + 10), () => {
      const path = new Path2D();
      const point = (r, a) => path.lineTo(cos(a) * r, sin(a) * r);
      for (let i = 0; i < teeth; i++) {
        for (const side of [-1, 1]) {
          const width = step * 0.247 + Math.tan(pressure) - pressure;
          const at = i * step;
          if (side === -1) point(rootRadius, at - width);
          for (let j = 0; j < 6; j++) {
            const r = base + ((tip - base) * (side < 0 ? j : 5 - j)) / 5,
              alpha = Math.acos(base / r);
            point(r, at + side * (width - Math.tan(alpha) + alpha));
          }
          if (side === 1) point(rootRadius, at + width);
        }
      }
      path.closePath();
      const r = rootRadius;
      for (let i = 0; i < spokes; i++) {
        const a = (i * TAU) / spokes,
          b = a + TAU / spokes;
        path.moveTo(cos(a + 0.18) * r * 0.44, sin(a + 0.18) * r * 0.44);
        path.arc(0, 0, r * 0.74, a + 0.09, b - 0.09);
        path.arc(0, 0, r * 0.44, b - 0.18, a + 0.18, true);
        path.closePath();
      }
      c.lineJoin = "round";
      c.save();
      c.translate(0, 2.1);
      c.shadowColor = "#000e";
      c.shadowBlur = 5 * resolution;
      c.fillStyle = "#030e0d";
      c.fill(path, "evenodd");
      c.restore();
      c.fillStyle = radial(colors, tip);
      c.fill(path, "evenodd");
      c.strokeStyle = steel ? "#e6f3ee8a" : "#ffdc918a";
      c.lineWidth = 1.1;
      c.stroke(path);
      ring(r * 0.91, "#2e251ba6", 0.9);
      ring(r * 0.88, "#ffffe5a0", 0.7);
      ring(r * 0.397, "#231f17", 1.1);
      disc(0, 0, r * 0.339, radial(dark, r * 0.34));
      ring(r * 0.316, radial(colors, r * 0.33), 1.5);
      for (let j = 0; j < spokes; j++) {
        const a = (j * TAU) / spokes;
        disc(cos(a) * r * 0.818, sin(a) * r * 0.818, Math.max(0.82, r * 0.026), "#091716");
      }
      bolt(0, 0, r * 0.2);
    });
  }
  function plate() {
    disc(0, 0, 210, radial(["#214440", "#081a19", "#1b3632"], 187));
    c.save();
    c.beginPath();
    c.arc(0, 0, 204, 0, TAU);
    c.clip();
    for (let i = -190; i <= 190; i += 19) {
      line(i, -205, i, 205, "#bad5a814", 0.8);
      line(-205, i, 205, i, "#bad5a814", 0.8);
    }
    ring(190, "#efc57666", 1);
    ticks(187, 108, 8, 3, "#e4bf7566", 0.9, 3);
    for (const x of [-98, 0, 98]) {
      const panel = gradient(["#121f1f", "#04110f", "#172a27"], x - 35, 0, x + 35, 0);
      rect(x - 36, -123, 72, 146, panel);
      for (const sign of [-1, 1]) {
        const q = x + sign * 34;
        rect(q - 3, -122, 6, 143, gradient(silver, q - 3, 0, q + 3, 0));
        for (let i = -111; i < 6; i += 8) line(q + sign * 4, i, q + sign * 7, i, "#d4c5a2", 0.75);
      }
      rect(x - 39, -126, 78, 10, vertical(metal, -121, 6));
      rect(x - 40, 12, 80, 10, vertical(silver, 17, 5));
      for (const j of [-1, 1]) bolt(x + j * 30, -121, 3.6);
      line(x, -111, x, 125, "#f0cc844c");
      disc(x, 65, 48, "#020b0a");
    }
    rect(-130, -141, 260, 8, vertical(silver, -137, 4));
    for (const x of [-98, 0, 98]) rect(x - 7, -140, 14, 14, gradient(metal, x - 7, 0, x + 7, 0));
    c.restore();
  }
  function engine(seconds) {
    insidePlate();
    const a = seconds * 2.15;
    for (const j of [-1, 0, 1]) {
      const x = 98 * j,
        gear = j === 0 ? a : Math.PI / 28 - a;
      wheels[3](x, 65, gear);
      const phase = gear + (j * TAU) / 3;
      // The crank pin traces a circle. Keep rod length constant while the
      // wrist pin is constrained to the vertical line through its cylinder.
      const dx = 32 * cos(phase),
        y = 65 + 32 * sin(phase);
      const py = y - Math.sqrt(121 * 121 - dx * dx);
      c.save();
      c.translate(x, py);
      c.rotate(-Math.asin(dx / 121));
      rect(-7, 0, 14, 121, gradient(metal, -7, 0, 7, 0));
      rect(-3, 17, 6, 83, "#795127");
      disc(0, 121, 12, radial(silver, 12));
      bolt(0, 121, 7, phase);
      c.restore();
      rect(x - 28, py - 22, 56, 40, gradient(silver, x - 28, 0, x + 28, 0));
      for (const yy of [-18, -13, 12]) rect(x - 28, py + yy, 56, 2.2, "#041b19");
      rect(x - 29, py - 24, 58, 4, "#f7d69b");
      bolt(x, py, 8, phase);
    }
    c.fillStyle = "#f3cf8a";
    c.textAlign = "center";
    c.font = "600 11px monospace";
    c.fillText("SLIDER–CRANK", 0, 145);
    line(-21, 157, 21, 157, yellow);
  }
  function shutter(open) {
    if (open >= 1) return;
    const count = 12,
      step = TAU / count,
      r = open * 223,
      shift = 0.8 - 0.55 * open;
    c.save();
    c.rotate(open * 0.61);
    for (let i = 0; i < count; i++) {
      const a = step * i,
        b = step * (i + 1),
        q = r + (216 - r) * 0.55;
      c.beginPath();
      c.moveTo(r * cos(a), r * sin(a));
      c.lineTo(r * cos(b), r * sin(b));
      c.quadraticCurveTo(q * cos(b + 0.12), q * sin(b + 0.12), 218 * cos(b + shift), 218 * sin(b + shift));
      c.arc(0, 0, 218, b + shift, a + shift, true);
      c.quadraticCurveTo(q * cos(a + 0.12), q * sin(a + 0.12), r * cos(a), r * sin(a));
      c.closePath();
      c.fillStyle = gradient(
        ["#0a1b19", "#365149", "#102522"],
        103 * cos(a),
        103 * sin(a),
        187 * cos(b + shift),
        187 * sin(b + shift),
      );
      c.fill();
      c.strokeStyle = "#745e3b";
      c.lineWidth = 1.35;
      c.stroke();
    }
    c.restore();
  }
  let requested = 0,
    visible = true,
    age = 0,
    last = 0,
    inMotion = null,
    cutaway = false;
  let look = 0,
    target = 0;
  function resize() {
    const pixels = Math.min(1240, Math.ceil(canvas.clientWidth * Math.min(2, devicePixelRatio || 1) * 1.16));
    if (!pixels || (pixels === canvas.width && dial)) return;
    resolution = pixels / 600;
    canvas.width = canvas.height = pixels;
    dial = sprite(300, rim);
    insidePlate = sprite(212, plate);
    wheels = [wheel(28, 4.5), wheel(16, 4.5, true, 4), wheel(12, 4.5, false, 3), wheel(28, 3.5, false, 5)];
    schedule();
  }
  function paint(open) {
    if (!dial) return;
    c.setTransform(resolution, 0, 0, resolution, canvas.width / 2, canvas.height / 2);
    c.clearRect(-300, -300, 600, 600);
    c.save();
    c.beginPath();
    c.arc(0, 0, 208, 0, TAU);
    c.clip();
    if (cutaway) engine(age);
    shutter(open);
    c.restore();
    dial();
    const sweep = age * 0.46 - 1.65 + look * 0.4;
    for (let i = 0; i < 2; i++) {
      const a = sweep + i * Math.PI;
      ring(266, "#ecc078", 2.3, a - 0.82, a);
      const x = 266 * cos(a),
        y = 266 * sin(a);
      disc(x, y, 8, "#f3c87535");
      disc(x, y, 3.8, "#ffde9b");
    }
    const pointer = look * 0.37 - 0.73;
    c.save();
    c.rotate(pointer);
    c.beginPath();
    c.moveTo(0, -247);
    c.lineTo(-6, -264);
    c.lineTo(6, -264);
    c.closePath();
    c.fillStyle = "#ffe3a3";
    c.fill();
    c.restore();
    // Pitch radii are 63, 36 and 27. Neighboring teeth share a common
    // pitch line, with the pinion offset half a tooth for clearance.
    const a = age * 0.36,
      axis = -2.47,
      x = -142,
      y = 165,
      b = axis + Math.PI + Math.PI / 16 - ((a - axis) * 28) / 16;
    const x2 = x + 99 * cos(axis),
      y2 = y + 99 * sin(axis),
      axis3 = 2.31;
    wheels[0](x, y, a);
    wheels[1](x2, y2, b);
    wheels[2](
      x2 + 63 * cos(axis3),
      y2 + 63 * sin(axis3),
      axis3 + Math.PI + Math.PI / 12 - ((b - axis3) * 16) / 12,
    );
  }
  function describe() {
    label.textContent = cutaway ? "Show portrait" : "See inside";
    button.setAttribute("aria-pressed", String(cutaway));
    button.setAttribute("aria-label", cutaway ? "Show portrait" : "See inside the mechanism");
  }
  function schedule() {
    if (visible && !document.hidden && !requested) requested = requestAnimationFrame(tick);
  }
  function tick(now) {
    requested = 0;
    if (!visible || document.hidden) return;
    const off = disabled();
    if (!off && last && now - last < 30) {
      schedule();
      return;
    }
    const step = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (!off) age += step;
    let open = 1;
    if (inMotion) {
      const ms = now - inMotion.start;
      const close = inMotion.intro ? 0 : 410;
      if (ms >= close || off) {
        if (cutaway !== inMotion.show) {
          cutaway = inMotion.show;
          describe();
        }
        open = off ? 1 : smooth((ms - close) / (inMotion.intro ? 1290 : 630));
        if (open >= 1) inMotion = null;
      } else open = 1 - smooth(ms / close);
    }
    if (!off) look += (target - look) * 0.1;
    paint(open);
    if (!off) schedule();
  }
  button.addEventListener("click", () => {
    if (inMotion && !inMotion.intro) return;
    inMotion = { start: performance.now(), show: !cutaway };
    schedule();
  });
  host.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || disabled()) return;
    const r = host.getBoundingClientRect();
    target = (2 * (e.clientX - r.left)) / r.width - 1;
  });
  host.addEventListener("pointerleave", () => (target = 0));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
        schedule();
      },
      { rootMargin: "40px" },
    ).observe(host);
  }
  document.addEventListener("visibilitychange", () => {
    last = 0;
    schedule();
  });
  document.querySelector(".motion-toggle").addEventListener("click", schedule);
  reduced.addEventListener("change", schedule);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener("resize", resize);
  resize();
  button.hidden = false;
  if (!disabled()) inMotion = { intro: true, start: performance.now(), show: false };
  paint(disabled() ? 1 : 0);
  schedule();
})();
