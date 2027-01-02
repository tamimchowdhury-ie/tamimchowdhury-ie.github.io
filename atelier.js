// Small, independent scenes for the portfolio. The site's motion preference
// also applies to changes made while a scene is running.
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const pref = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => pref.matches || document.documentElement.classList.contains("motion-paused");
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
  const changes = [];
  const motionChanged = () => changes.forEach((f) => f());
  pref.addEventListener("change", motionChanged);
  $(".motion-toggle").addEventListener("click", motionChanged);
  function observe(el, callback, threshold = 0.15) {
    if (!("IntersectionObserver" in window)) {
      callback(true);
      return;
    }
    new IntersectionObserver(([e]) => callback(e.isIntersecting && e.intersectionRatio >= threshold), {
      threshold: [0, threshold],
    }).observe(el);
  }
  // A short animation, interruptible without leaving content hidden.
  function animateFor(el, duration, paint, end = () => {}) {
    let frame, start;
    function done() {
      if (!frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
      end();
    }
    function step(t) {
      if (still() || document.hidden || !el.isConnected || !el.getClientRects().length) {
        done();
        return;
      }
      if (!start) start = t;
      const progress = clamp((t - start) / duration);
      paint(progress);
      if (progress === 1) done();
      else frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return done;
  }

  function signature() {
    const word = $(".hero h1 em");
    if (!word || still() || !CSS.supports("mask-image", "url(#ink)") || !document.fonts) return;
    const line = word.parentElement;
    const strokes = [
      "M66 54 Q75 19 52 22 C13 18 -5 120 32 120 Q49 122 56 92",
      "M75 25 L90 21 L67 119 C79 71 100 48 111 53 C125 59 89 123 108 118 Q119 119 124 94",
      "M164 52 C132 43 118 120 143 120 C168 122 186 51 160 51",
      "M184 76 Q193 47 202 54 C214 60 176 125 200 118 Q223 108 234 50 Q211 127 234 118 C249 116 265 78 256 50",
      "M310 59 C296 31 251 100 272 117 C286 127 307 78 312 53 L320 20 L301 111 Q299 133 321 96",
      "M333 26 L350 20 L327 121 C343 72 359 44 371 54 C385 61 348 123 368 117 Q377 118 383 94",
      "M389 76 Q394 48 406 54 C418 62 380 127 408 118 Q425 106 444 50 Q418 126 438 117 Q444 117 452 92",
      "M456 75 Q466 42 477 56 L464 119 C477 73 490 34 504 64",
      "M506 76 Q517 38 526 61 L530 124 M552 50 Q566 78 521 124 C510 148 496 154 492 137",
      "M565 113 L565 117",
    ];
    const layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    layer.setAttribute("class", "signature-tool");
    layer.setAttribute("aria-hidden", "true");
    layer.setAttribute("viewBox", "0 0 600 163");
    layer.setAttribute("preserveAspectRatio", "none");
    layer.innerHTML =
      '<defs><linearGradient id="nibGold"><stop stop-color="#ae6529"/><stop offset=".46" stop-color="#fff1bc"/><stop offset="1" stop-color="#c28b41"/></linearGradient><radialGradient id="inkGlow"><stop stop-color="#fff5c3"/><stop offset=".18" stop-color="#ffcd79" stop-opacity=".6"/><stop offset="1" stop-color="#ffaf4c" stop-opacity="0"/></radialGradient><mask id="autograph" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox" x="0" y="0" width="1" height="1" style="mask-type:alpha"><rect width="1" height="1" fill="white" opacity=".47"/><g transform="scale(.00166667 .00613497)" fill="none" stroke="white" stroke-width="21" stroke-linejoin="round" stroke-linecap="round">' +
      strokes.map((d) => '<path d="' + d + '"/>').join("") +
      '</g></mask></defs><g class="nib"><circle r="19" fill="url(#inkGlow)"/><g transform="rotate(34)"><path d="M0 0L-8 -15Q-5 -22 -6 -26H6Q5 -22 8 -15Z" fill="url(#nibGold)" stroke="#805523"/><path d="M0 -1V-16" stroke="#5d411f"/><circle cy="-16" r="2" fill="#173a37"/><rect x="-8" y="-42" width="16" height="18" rx="3" fill="#143633" stroke="#bc884a"/><path d="M-8 -27H8M-7 -38H7" stroke="#f5d18e" stroke-width="2"/></g></g>';
    const nib = layer.querySelector(".nib");
    let running = false,
      stop,
      played = false;
    function write() {
      if (running || still() || document.hidden) return;
      const r = word.getBoundingClientRect();
      if (!r.width || r.top > innerHeight || r.bottom < 0) return;
      const em = parseFloat(getComputedStyle(word).fontSize);
      if (Math.abs(r.width / em - 4.31) > 0.12) return;
      played = true;
      running = true;
      line.classList.add("signed", "writing");
      line.append(layer);
      const paths = [...layer.querySelectorAll("mask path")];
      const lengths = paths.map((p) => p.getTotalLength());
      paths.forEach((p, i) => {
        p.style.strokeDasharray = lengths[i] + 1;
        p.style.strokeDashoffset = lengths[i] + 1;
        p.style.opacity = 0;
      });
      layer.style.width = r.width + "px";
      layer.style.height = r.height + "px";
      layer.style.left = word.offsetLeft + "px";
      layer.style.top = word.offsetTop + "px";
      word.style.maskImage = "url(#autograph)";
      nib.style.opacity = 0;
      const total = lengths.reduce((a, b) => a + b, 0);
      let last = -1;
      stop = animateFor(
        word,
        2720,
        (v) => {
          const t = clamp((v - 0.045) / 0.9);
          let rest = total * (0.88 * t + 0.12 * ease(t)),
            i = 0;
          while (i < lengths.length - 1 && rest > lengths[i]) rest -= lengths[i++];
          if (i !== last) {
            for (let j = 0; j < i; j++) {
              paths[j].style.strokeDashoffset = 0;
              paths[j].style.opacity = 1;
            }
            paths[i].style.opacity = 1;
            last = i;
          }
          paths[i].style.strokeDashoffset = lengths[i] - rest;
          const point = paths[i].getPointAtLength(rest);
          nib.setAttribute("transform", "translate(" + point.x + " " + point.y + ")");
          nib.style.opacity = Math.min(ease(v / 0.05), 1 - ease((v - 0.93) / 0.07));
        },
        () => {
          word.style.removeProperty("mask-image");
          layer.remove();
          line.classList.remove("writing");
          running = false;
        },
      );
    }
    const finish = () => stop?.();
    window.addEventListener("resize", finish);
    changes.push(finish);
    observe(word, (visible) => {
      if (!visible) {
        finish();
        return;
      }
      if (!played) document.fonts.ready.then(write);
    });
  }
  signature();

  // A travelling inspection lens over the original drawings. The lens uses
  // the same object-fit and crop as the image beneath it at any viewport size.
  function inspection() {
    const locations = [
      [
        [0.56, 0.19],
        [0.42, 0.4],
        [0.46, 0.77],
      ],
      [
        [0.37, 0.5],
        [0.71, 0.65],
        [0.49, 0.31],
      ],
      [
        [0.39, 0.72],
        [0.52, 0.48],
        [0.68, 0.24],
      ],
    ];
    all("#designs .cover").forEach((cover, i) => {
      const source = cover.querySelector("img");
      const glass = document.createElement("span");
      glass.className = "inspection";
      glass.setAttribute("aria-hidden", "true");
      const zoom = source.cloneNode();
      zoom.alt = "";
      zoom.loading = "lazy";
      glass.append(zoom);
      cover.append(glass);
      let played = false,
        stop,
        manual = false,
        size;
      function measure() {
        const dim = cover.clientWidth * 0.319;
        size = { w: cover.clientWidth, h: cover.clientHeight, dim };
        Object.assign(zoom.style, {
          width: source.clientWidth * 2.04 + "px",
          height: source.clientHeight * 2.04 + "px",
        });
      }
      function move(x, y) {
        const { w, h, dim } = size;
        const cx = x * w,
          cy = y * h;
        glass.style.transform = "translate(" + (cx - dim * 0.5) + "px," + (cy - dim * 0.5) + "px)";
        zoom.style.transform =
          "translate(" +
          (dim * 0.5 - 2.04 * (cx - source.offsetLeft)) +
          "px," +
          (dim * 0.5 - 2.04 * (cy - source.offsetTop)) +
          "px)";
      }
      function close() {
        manual = false;
        stop?.();
        glass.style.opacity = 0;
      }
      function show() {
        if (still() || manual || played || !source.naturalWidth) return;
        played = true;
        measure();
        stop = animateFor(
          cover,
          5950 + i * 470,
          (t) => {
            const v = clamp((t * (5950 + i * 470) - 1580 - i * 470) / 4370);
            const u = ease((v - 0.13) / 0.25) + ease((v - 0.53) / 0.28);
            const j = u < 1 ? 0 : 1,
              a = locations[i][j],
              b = locations[i][j + 1];
            move(a[0] + (b[0] - a[0]) * (u - j), a[1] + (b[1] - a[1]) * (u - j));
            glass.style.opacity = Math.min(ease(v / 0.08), 1 - ease((v - 0.89) / 0.11));
          },
          () => (glass.style.opacity = 0),
        );
      }
      observe(
        cover,
        (on) => {
          if (!on) {
            close();
            return;
          }
          if (source.complete) show();
          else source.addEventListener("load", show, { once: true });
        },
        0.43,
      );
      cover.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch" || !source.naturalWidth) return;
        if (!manual) {
          stop?.();
          played = true;
          manual = true;
          measure();
        }
        const r = cover.getBoundingClientRect();
        move((e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height);
        glass.style.opacity = 1;
      });
      cover.addEventListener("pointerleave", close);
      cover.addEventListener("click", close);
      changes.push(close);
      window.addEventListener("resize", close);
    });
  }
  inspection();

  // Three concurrent workstations on a paced line. One simulated second
  // takes 450 ms, matching the original capacity example.
  function factory() {
    const unit = $(".packing"),
      needle = $(".packing .marker"),
      lamps = all(".station-captions span");
    const parts = Object.fromEntries(all(".jersey-cell [id]").map((n) => [n.id, n]));
    const attr = (key, name, v) => parts[key].setAttribute(name, v);
    const pose = (key, t) => attr(key, "transform", t);
    const show = (key, v) => attr(key, "opacity", clamp(v));
    const offset = (x, y) => "translate(" + x + " " + y + ")";
    let visible = false,
      frame = 0,
      last = 0,
      seconds = 0;
    function draw(t) {
      const balanced = unit.classList.contains("balanced");
      const f = (a, b) => ease((t - a) / (b - a));
      const T = balanced ? 8 : 12;
      const checking = balanced ? t < 4 : t >= 8;
      const fold = balanced ? t - 4 : t;
      const lift = f(0, 1.9) - f(5, 7.55);
      const x = 1 + 52 * f(1.4, 5.9),
        angle = 4 * Math.sin(t * 2.5) * lift;
      pose("picker", offset(x, 0));
      pose("picked", offset(x, 47 - 8 * lift) + " rotate(" + angle + ")");
      show("picked", f(0, 0.53) - f(T - 0.73, T));
      // Each panel pivots on a separate hinge. A negative projection
      // puts the far edge on the opposite side of that hinge.
      function hinge(name, edge, vertical, b) {
        const k = Math.cos(Math.PI * b);
        if (vertical) pose(name, offset(0, 87) + " scale(1 " + k + ")");
        else pose(name, offset(edge, 0) + " scale(" + k + " 1)" + offset(-edge, 0));
      }
      const swing = (n) => ease(n / 0.59) - ease((n - 0.59) / 0.54);
      hinge("left-wing", -32, false, swing(fold - 0.04));
      hinge("right-wing", 32, false, swing(fold - 1.03));
      hinge("bottom-wing", 87, true, swing(fold - 2.12));
      const left = -55 + 26 * ease((fold - 0.1) / 0.26),
        right = 55 - 26 * ease((fold - 1.09) / 0.26);
      attr("garment-mask", "x", left);
      attr("garment-mask", "width", right - left);
      show("top-left", swing(fold - 0.04) > 0.5 ? 1 : 0);
      show("top-right", swing(fold - 1.03) > 0.5 ? 1 : 0);
      show("bottom-wing", ease((fold - 2.05) / 0.36) - ease((fold - 2.78) / 0.41));
      const folded = ease((fold - 2.26) / 0.36);
      show("flat", 1 - folded);
      show("folded", folded * (1 - f(T - 0.62, T)));
      pose("folded", offset(0, 40 + 8 * (1 - folded)));
      pose("checking", offset(balanced ? 480 : 213, 46 + (t % 4) * 20));
      show("checking", checking ? Math.min(ease((t % 4) / 0.37), ease((4 - (t % 4)) / 0.45)) : 0);
      // Close both top flaps and press the seal after the bundle drops.
      pose("load", offset(0, 26 + 63 * f(0.4, 2.5)));
      show("load", 1 - f(2.21, 2.48));
      const k = f(2.42, 4.05);
      for (const side of [-1, 1]) {
        const a = side * (84 - 84 * k),
          b = 35 + 22 * k,
          c = side * (108 - 108 * k),
          d = 60 + 24 * k;
        attr(
          side < 0 ? "lid-L" : "lid-R",
          "d",
          "M" + side * 69 + " 84L" + side * 53 + " 57 " + a + " " + b + " " + c + " " + d + "Z",
        );
      }
      pose("stamp", offset(0, 13 + 43 * (f(4.1, 5.63) - f(5.85, 6.74))));
      show("sealed", f(5.44, 5.66));
      show("box-slips", f(5.63, 6.12));
      const leave = f(T - 0.85, T),
        enter = 1 - f(0, 0.46);
      pose("ship-box", offset(49 * leave - 34 * enter, 0));
      show("ship-box", 1 - leave - enter);
      for (const [i, time] of (balanced ? [8, 8, 8] : [12, 4, 8]).entries()) {
        lamps[i].classList.toggle("busy", t < time);
        lamps[i].classList.toggle("check-size", checking && i === (balanced ? 1 : 0));
      }
      needle.style.left = (t * 100) / 12 + "%";
    }
    function schedule() {
      if (visible && !document.hidden && !still() && !frame && !document.querySelector("dialog[open]"))
        frame = requestAnimationFrame(step);
    }
    function step(now) {
      frame = 0;
      if (!visible || still() || document.hidden || document.querySelector("dialog[open]")) {
        last = 0;
        return;
      }
      if (!last || now - last >= 32) {
        seconds =
          (seconds + (last ? Math.min(now - last, 200) : 0) / 450) %
          (unit.classList.contains("balanced") ? 8 : 12);
        draw(seconds);
        last = now;
      }
      schedule();
    }
    function reset() {
      seconds = still() ? 2 : 1.13;
      last = 0;
      draw(seconds);
      schedule();
    }
    unit.classList.add("running");
    $("#balance").addEventListener("click", reset);
    changes.push(() => {
      last = 0;
      schedule();
    });
    document.addEventListener("visibilitychange", () => {
      last = 0;
      schedule();
    });
    document.addEventListener("close", schedule, true);
    observe(
      unit,
      (on) => {
        visible = on;
        last = 0;
        schedule();
      },
      0.08,
    );
    reset();
  }
  factory();

  // A single paper carrier leaves the slot, swings onto the desk and develops.
  // All photos remain available independently in their full-size albums.
  function camera() {
    const host = $(".instant-studio"),
      button = $(".print-next"),
      paper = $(".paper-print"),
      holder = $(".paper-print .about-photo");
    const led = $("#record-led"),
      flare = $(".shutter-light"),
      ring = $(".aperture-ring"),
      iris = $(".iris-core");
    const collection = window.portfolioMedia.photography;
    const plates = [holder.querySelector("button")];
    if (!plates[0]) return;
    const buttons = all("#gallery .photograph");
    let first = true,
      serial = 0,
      current = 0,
      stop;
    const labels = ["Outside engineering", ...collection.map((item) => item.title)];
    function tray(i) {
      if (!plates[i]) {
        const photo = collection[i - 1];
        const print = document.createElement("button");
        print.type = "button";
        print.className = "media-tile print-scene" + (i > 4 ? " sky" : "");
        print.setAttribute("aria-label", "View " + photo.title + " at full size");
        print.setAttribute("aria-haspopup", "dialog");
        const img = new Image();
        img.alt = photo.alt;
        img.src = photo.src;
        print.append(img);
        print.hidden = true;
        holder.append(print);
        print.addEventListener("click", () => buttons[i - 1].click());
        plates[i] = print;
      }
      return plates[i];
    }
    function expose(i) {
      plates.forEach((p, k) => (p.hidden = i !== k));
      $(".print-title").textContent = labels[i];
      $("#print-count").textContent = "0" + (i + 1);
    }
    function finish() {
      paper.removeAttribute("style");
      led.setAttribute("fill", "#9affb7");
      flare.setAttribute("opacity", 0);
      ring.removeAttribute("transform");
      iris.setAttribute("r", 20);
      button.removeAttribute("aria-busy");
    }
    async function print(i) {
      first = false;
      current = i;
      const id = ++serial,
        plate = tray(i);
      if (i) {
        try {
          await plate.querySelector("img").decode();
        } catch {
          if (id === serial) {
            stop?.();
            expose(0);
            current = 0;
          }
          return;
        }
      }
      if (serial !== id) return;
      stop?.();
      if (still()) {
        expose(i);
        finish();
        return;
      }
      button.setAttribute("aria-busy", "true");
      let swapped = false;
      stop = animateFor(
        host,
        2320,
        (t) => {
          const a = ease((t - 0.12) / 0.39),
            b = ease((t - 0.45) / 0.34);
          led.setAttribute("fill", t < 0.68 ? "#ffb44f" : "#9affb7");
          ring.setAttribute("transform", "rotate(" + 108 * ease(t / 0.64) + ")");
          iris.setAttribute("r", 20 - 16 * Math.sin(Math.PI * clamp(t / 0.24)));
          flare.setAttribute("opacity", 0.82 * Math.sin(Math.PI * clamp((t - 0.07) / 0.16)));
          if (t < 0.12) {
            paper.style.opacity = 1 - ease(t / 0.12);
            paper.style.transform = "translate(0," + t * 78 + "%) rotate(" + (6 + 64 * t) + "deg)";
            return;
          }
          if (!swapped) {
            swapped = true;
            expose(i);
          }
          // With the camera rotated, the slot is around (149, 283)
          // in the 600 x 452 composition. The lower edge feeds out first.
          const feed = 0.61,
            travel = feed * (a - 0.5);
          const x = (-80 + 8.5 * a) * (1 - b),
            y = (16 + 100 * travel) * (1 - b);
          paper.style.opacity = 1;
          paper.style.transform =
            "translate(" +
            x +
            "%," +
            y +
            "%) rotate(" +
            (-7 + 13 * b + 5 * Math.sin(Math.PI * b)) +
            "deg) scale(" +
            (feed + (1 - feed) * b) +
            ")";
          paper.style.clipPath = a < 1 ? "inset(" + (1 - a) * 100 + "% 0 0 0)" : "none";
          paper.style.setProperty("--develop", 0.99 * (1 - ease((t - 0.38) / 0.56)));
          paper.style.zIndex = b < 0.67 ? 4 : 2;
          paper.style.pointerEvents = b < 0.95 ? "none" : "";
        },
        () => {
          if (!swapped) expose(i);
          finish();
        },
      );
    }
    button.hidden = false;
    button.addEventListener("click", () => print((current + 1) % labels.length));
    changes.push(() => {
      if (still()) stop?.();
    });
    observe(
      host,
      (on) => {
        if (!on) {
          stop?.();
          return;
        }
        if (first) print(0);
      },
      0.33,
    );
  }
  camera();

  // The rolling gear has 30 teeth inside the fixed ring's 78. Its pen
  // returns to the starting point after five laps, tracing 13 petals.
  function geometry() {
    const pen = $("#math-trace"),
      wheel = $("#spiro-wheel"),
      canvas = pen.ownerSVGElement;
    const full = Math.PI * 10;
    const point = (t) => [
      48 * Math.cos(t) + 24 * Math.cos(1.6 * t),
      48 * Math.sin(t) - 24 * Math.sin(1.6 * t),
    ];
    const trace = [];
    for (let j = 0; j <= 780; j++) {
      const p = point((full * j) / 780);
      trace.push(p[0].toFixed(2) + " " + p[1].toFixed(2));
    }
    function pose(q) {
      const t = q * full;
      pen.setAttribute(
        "d",
        "M" + trace.slice(0, 1 + Math.floor(780 * q)).join("L") + "L" + point(t).join(" "),
      );
      wheel.setAttribute(
        "transform",
        "translate(" +
          48 * Math.cos(t) +
          " " +
          48 * Math.sin(t) +
          ") rotate(" +
          (-1.6 * t * 180) / Math.PI +
          ")",
      );
    }
    let active = false,
      frame = 0,
      last = 0,
      time = 4.5;
    function schedule() {
      if (!frame && active && !document.hidden && !still() && !document.querySelector("dialog[open]"))
        frame = requestAnimationFrame(draw);
    }
    function draw(now) {
      frame = 0;
      if (still() || document.hidden || !active || document.querySelector("dialog[open]")) {
        last = 0;
        return;
      }
      if (!last || now - last > 32) {
        time = (time + (last ? Math.min(now - last, 200) / 1000 : 0)) % 14;
        last = now;
        pose(Math.min(1, time / 12.7));
      }
      schedule();
    }
    pose(still() ? 1 : 0.36);
    observe(canvas, (on) => {
      last = 0;
      active = on;
      schedule();
    });
    changes.push(() => {
      last = 0;
      if (still()) pose(1);
      else schedule();
    });
    document.addEventListener("visibilitychange", () => {
      last = 0;
      schedule();
    });
    document.addEventListener("close", schedule, true);
  }
  geometry();

  // Reuse the portfolio's photo viewer so that pinch, swipe, captions,
  // full-size sources, keyboard navigation and close still work normally.
  function screening() {
    const dialog = $("#lightbox"),
      stage = $(".viewer-stage"),
      panel = $(".screen-controls");
    const start = $(".show-film"),
      toggle = $("#film-toggle"),
      back = $("#prev-photo"),
      forward = $("#next-photo");
    const bars = all(".film-time span");
    const duration = 4900;
    let active = false,
      running = false,
      elapsed = 0,
      last = 0,
      frame = 0,
      index = 0,
      internal = false;
    function icon() {
      const label = running ? "Pause slideshow" : elapsed >= duration ? "Replay slideshow" : "Play slideshow";
      toggle.title = label;
      toggle.setAttribute("aria-label", label);
      toggle.querySelector("path").setAttribute("d", running ? "M6 4v12M14 4v12" : "M5 3L16 10 5 17Z");
    }
    function pause() {
      running = false;
      last = 0;
      cancelAnimationFrame(frame);
      frame = 0;
      icon();
    }
    function schedule() {
      if (running && active && dialog.open && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    }
    function meter() {
      bars.forEach((line, i) =>
        line.style.setProperty("--advance", i < index ? 1 : i > index ? 0 : elapsed / duration),
      );
    }
    function reset() {
      const n = parseInt($("#viewer-count").textContent, 10);
      if (!n) return;
      index = n - 1;
      elapsed = 0;
      last = 0;
      meter();
      icon();
    }
    function advance() {
      internal = true;
      forward.click();
      internal = false;
      reset();
    }
    function tick(now) {
      frame = 0;
      if (!running || !active || !dialog.open || document.hidden) return;
      if (stage.getAttribute("aria-busy") === "true") {
        last = 0;
        schedule();
        return;
      }
      if (last && now - last < 33) {
        schedule();
        return;
      }
      if (last) elapsed = Math.min(duration, elapsed + now - last);
      last = now;
      meter();
      const picture = stage.querySelector("img:last-child");
      if (picture && !still()) picture.style.scale = String(0.963 + 0.037 * ease(elapsed / duration));
      if (elapsed >= duration) {
        if (index + 1 === bars.length) {
          pause();
          return;
        }
        advance();
      }
      schedule();
    }
    function begin() {
      if (elapsed >= duration) advance();
      running = true;
      last = 0;
      icon();
      schedule();
    }
    function enter() {
      active = true;
      panel.hidden = false;
      dialog.classList.add("film-show");
      reset();
    }
    function interrupt() {
      if (active && !internal) pause();
    }
    function exit() {
      const returnFocus = active && start.dataset.launch === "projector";
      delete start.dataset.launch;
      pause();
      active = false;
      panel.hidden = true;
      dialog.classList.remove("film-show");
      if (returnFocus) start.focus({ preventScroll: true });
    }
    start.hidden = false;
    // Keep the existing opener available as the fallback when scripting
    // isn't installed, and call it to open the photography album.
    const opener = $(".open-series");
    opener.hidden = true;
    start.addEventListener("click", () => {
      start.dataset.launch = "projector";
      opener.click();
      enter();
      begin();
    });
    $("#gallery").addEventListener("click", (e) => {
      if (e.target.closest(".photograph") && dialog.open) enter();
    });
    toggle.addEventListener("click", () => (running ? pause() : begin()));
    for (const b of [back, forward])
      b.addEventListener("click", () => {
        if (active && !internal) {
          interrupt();
          reset();
        }
      });
    dialog.addEventListener("close", exit);
    dialog.addEventListener("keydown", (e) => {
      if (!active) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        interrupt();
        reset();
      }
      if (e.code === "Space" && e.target === dialog) {
        e.preventDefault();
        toggle.click();
      }
    });
    new MutationObserver(() => {
      if (active && parseInt($("#viewer-count").textContent, 10) !== index + 1) {
        interrupt();
        reset();
      }
    }).observe($("#viewer-count"), { childList: true });
    document.addEventListener("visibilitychange", () => {
      last = 0;
      schedule();
    });
    changes.push(() => {
      if (still()) pause();
    });
  }
  screening();
})();
