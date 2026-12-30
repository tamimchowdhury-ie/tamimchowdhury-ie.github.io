(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const motionButton = $(".motion-toggle");
  let paused = false;
  try {
    paused = localStorage.getItem("portfolio-motion") === "paused";
  } catch {
    /* Storage is optional. */
  }
  const motionOff = () => reducedMotion.matches || paused;
  function updateMotion() {
    const label = paused ? "Resume animations" : "Pause animations";
    motionButton.hidden = reducedMotion.matches;
    motionButton.setAttribute("aria-label", label);
    document.documentElement.classList.toggle("motion-paused", paused);
    if (motionOff()) {
      document.documentElement.classList.add("skip-intro");

      document.getAnimations?.().forEach((a) => {
        if (a.id === "entrance") a.finish();
      });
    }
  }
  motionButton.addEventListener("click", () => {
    paused = !paused;
    updateMotion();
    try {
      localStorage.setItem("portfolio-motion", paused ? "paused" : "running");
    } catch {}
  });
  reducedMotion.addEventListener("change", updateMotion);
  updateMotion();
  if ("IntersectionObserver" in window) {
    const visibility = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          target.classList.toggle("offstage", !isIntersecting);
      },
      { rootMargin: "60px" },
    );
    visibility.observe($(".portrait-wrap"));
    visibility.observe($(".conveyor"));
  }

  // A visitor may arrive at #research or #photography. Always share the home URL.
  const share = $("#share");
  const shareLabel = share.querySelector("span");
  const shareLink = $("#share-link");
  shareLink.value = $('link[rel="canonical"]').href;
  share.hidden = false;
  let shareReset;
  share.addEventListener("click", async () => {
    clearTimeout(shareReset);
    shareLabel.textContent = "Share portfolio";
    shareLink.hidden = true;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: shareLink.value });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareLink.value);
      shareLabel.textContent = "Link copied";
      shareReset = setTimeout(() => {
        shareLabel.textContent = "Share portfolio";
      }, 2700);
    } catch {
      shareLink.hidden = false;
      shareLink.focus();
      shareLink.select();
      shareLabel.textContent = "Copy this link";
    }
  });

  const menu = $(".menu");
  const nav = $("#nav");

  function setMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target) && nav.classList.contains("open")) setMenu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest(".header") && nav.classList.contains("open")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia("(max-width: 680px)").addEventListener("change", () => setMenu(false));

  const media = window.portfolioMedia;
  const box = $("#lightbox");
  const stage = $(".viewer-stage");
  const caption = $("#viewer-caption");
  const count = $("#viewer-count");
  const prev = $("#prev-photo");
  const next = $("#next-photo");
  const pad = (n) => String(n).padStart(2, "0");
  let album = [],
    index = 0;
  let revision = 0;

  // Keep the previous frame in place while the next one loads. Only the
  // latest selection may update the viewer after a rapid series of swipes.
  async function showFrame(step = 0) {
    const request = ++revision;
    const item = album[index];
    const image = new Image();
    image.alt = item.alt;
    image.draggable = false;
    image.src = item.src;
    count.textContent = pad(index + 1) + "  /  " + pad(album.length);
    stage.setAttribute("aria-busy", "true");
    try {
      await image.decode();
    } catch {
      if (request !== revision) return;
      stage.removeAttribute("aria-busy");
      stage.textContent = "This image could not be loaded.";
      caption.textContent = item.title;
      return;
    }
    if (request !== revision || !box.open) return;
    stage.removeAttribute("aria-busy");
    caption.textContent = item.title;
    const last = stage.querySelector("img:last-child");
    stage.replaceChildren(...(last ? [last, image] : [image]));
    if (motionOff() || !image.animate) {
      last?.remove();
      return;
    }
    const options = { duration: 320, easing: "cubic-bezier(.22,.7,.18,1)" };
    if (last) {
      last.alt = "";
      last.animate(
        [{ opacity: 1 }, { opacity: 0, transform: "translateX(" + -step * 16 + "px)" }],
        options,
      ).onfinish = () => last.remove();
    }
    image.animate(
      [
        { opacity: 0, transform: "translateX(" + step * 22 + "px) scale(.985)" },
        { opacity: 1, transform: "none" },
      ],
      options,
    );
  }

  function openViewer(items, start) {
    $("#model-film").pause();
    album = items;
    index = start;
    prev.hidden = next.hidden = album.length < 2;
    box.showModal();
    showFrame();
  }
  function move(step) {
    if (!box.open || album.length < 2) return;
    index = (index + step + album.length) % album.length;
    showFrame(step);
  }
  $(".close").addEventListener("click", () => box.close());
  box.addEventListener("close", () => {
    ++revision;
    stage.replaceChildren();
    caption.textContent = "";
  });
  box.addEventListener("click", (e) => {
    if (e.target === box || (e.target === stage && !e.sourceCapabilities?.firesTouchEvents)) box.close();
  });
  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  box.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    move(e.key === "ArrowLeft" ? -1 : 1);
  });
  let touchStart;
  stage.addEventListener(
    "touchstart",
    (e) => {
      touchStart = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener("touchcancel", () => {
    touchStart = null;
  });
  stage.addEventListener(
    "touchend",
    (e) => {
      if (!touchStart || !e.changedTouches.length) return;
      const x = e.changedTouches[0].clientX - touchStart.clientX;
      const y = e.changedTouches[0].clientY - touchStart.clientY;
      touchStart = null;
      if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.6) move(x < 0 ? 1 : -1);
    },
    { passive: true },
  );

  function renderAlbum(container, items, art = false) {
    items.forEach((item, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = art ? "photograph" : "media-tile";
      button.setAttribute("aria-haspopup", "dialog");
      button.setAttribute(
        "aria-label",
        "View " + item.title + (item.title === item.alt ? "" : ". " + item.alt),
      );
      const img = new Image();
      img.alt = item.alt;
      img.loading = "lazy";
      img.decoding = "async";
      img.src = item.src;
      const label = document.createElement("span");
      label.textContent = item.title;
      if (art) {
        const num = document.createElement("small");
        num.textContent = pad(i + 1);
        label.prepend(num);
        button.append($("#expand-icon").content.cloneNode(true));
      }
      button.append(img, label);
      button.addEventListener("click", () => openViewer(items, i));
      container.append(button);
    });
  }
  document.querySelectorAll("[data-media]").forEach((el) => renderAlbum(el, media[el.dataset.media]));
  renderAlbum($("#gallery"), media.photography, true);
  $(".open-series").addEventListener("click", () => openViewer(media.photography, 0));

  // Album cover buttons retain access to every original drawing.
  document.querySelectorAll("[data-open]").forEach((button) => {
    const set = media[button.dataset.open];
    button.addEventListener("click", () => openViewer(set, 0));
  });

  // An excerpt of the actual CAD recording, with the original linked below.
  const film = $("#model-film");
  const toggle = $("#toggle-film");
  const slider = $("#assembly");
  const controls = $(".model-controls");
  const filmLink = $("#film-link");
  const cinema = $("#cinema");
  const full = $("#cinema video");
  let desired = null,
    interacted = false,
    paint;
  const stepName = $("#step");
  function updateDisplay(percent) {
    const name =
      percent >= 98
        ? "Exploded"
        : percent > 85
          ? "Vacuum unit"
          : percent > 64
            ? "Handle"
            : percent > 43
              ? "Intake"
              : percent > 25
                ? "Brush"
                : percent > 2
                  ? "Wheels"
                  : "Assembled";
    if (stepName.textContent !== name) stepName.textContent = name;
    slider.value = percent;
    slider.setAttribute("aria-valuetext", name + ", " + Math.round(percent) + "%");
    slider.style.setProperty("--fill", percent + "%");
  }
  function sync() {
    if (desired === null && Number.isFinite(film.duration) && film.duration > 0) {
      updateDisplay(Math.round((100 * film.currentTime) / film.duration));
    }
    toggle.classList.toggle("playing", !film.paused);
    toggle.setAttribute(
      "aria-label",
      film.paused ? (film.ended ? "Replay exploded view" : "Play exploded view") : "Pause exploded view",
    );
    cancelAnimationFrame(paint);
    if (!film.paused && !film.ended) paint = requestAnimationFrame(sync);
  }
  // Some network caches serve the MP4 without byte ranges. On those
  // connections only, give the player a seekable local copy of the clip.
  let buffering = false;
  async function applyPosition() {
    if (desired === null || buffering || !Number.isFinite(film.duration)) return;
    const ranges = film.seekable;
    if (desired > 0 && (!ranges.length || ranges.end(ranges.length - 1) === 0) && /^https?:/.test(film.src)) {
      buffering = true;
      controls.setAttribute("aria-busy", "true");
      try {
        const response = await fetch(film.src);
        if (!response.ok) throw new Error("Preview unavailable");
        const copy = URL.createObjectURL(await response.blob());
        film.src = copy;
        film.preload = "auto";
        film.load();
      } catch {
        unavailable();
      } finally {
        buffering = false;
        controls.removeAttribute("aria-busy");
      }
      return;
    }
    film.currentTime = (desired / 100) * film.duration;
    desired = null;
  }
  function seek(percent) {
    interacted = true;
    film.pause();
    desired = percent;
    updateDisplay(percent);
    if (film.readyState > 0) applyPosition();
    else if (film.preload !== "auto") {
      film.preload = "auto";
      film.load();
    }
  }
  function startFilm() {
    if (film.ended || film.duration - film.currentTime < 0.06) film.currentTime = 0;
    film.play().catch(() => {
      if (film.error) unavailable();
      else sync();
    });
  }
  function unavailable() {
    controls.hidden = true;
    $(".model-error").hidden = false;
    stepName.textContent = "CAD";
  }
  motionButton.addEventListener("click", () => {
    if (paused) film.pause();
  });
  if (film.canPlayType('video/mp4; codecs="avc1.42E01E"')) {
    film.controls = false;
    controls.hidden = false;
    updateDisplay(0);
    toggle.addEventListener("click", () => {
      interacted = true;
      if (film.paused) startFilm();
      else film.pause();
    });
    slider.addEventListener("input", () => seek(slider.valueAsNumber));
    controls
      .querySelectorAll("[data-pos]")
      .forEach((b) => b.addEventListener("click", () => seek(+b.dataset.pos)));
    film.addEventListener("loadedmetadata", applyPosition);
    ["play", "pause", "ended", "seeked"].forEach((event) => film.addEventListener(event, sync));
    film.addEventListener("error", unavailable);
    if (film.error) unavailable();

    // Give one short demonstration when it is in view. Never take control
    // back after a visitor uses the player or chooses reduced motion.
    if ("IntersectionObserver" in window) {
      const watch = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            film.pause();
            return;
          }
          if (
            entry.intersectionRatio < 0.7 ||
            interacted ||
            motionOff() ||
            document.hidden ||
            navigator.connection?.saveData ||
            document.querySelector("dialog[open]")
          )
            return;
          interacted = true;
          startFilm();
        },
        { threshold: [0, 0.7] },
      );
      watch.observe(film);
    }
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) film.pause();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) film.pause();
    });
  } else unavailable();

  if (cinema.showModal && full.canPlayType('video/mp4; codecs="avc1.42E01E"')) {
    filmLink.setAttribute("aria-haspopup", "dialog");
    filmLink.addEventListener("click", (e) => {
      if (e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      film.pause();
      interacted = true;
      if (!full.hasAttribute("src")) full.src = filmLink.href;
      cinema.showModal();
      if (full.readyState > 0) full.currentTime = 0;
      full.play().catch(() => {
        /* Native playback controls remain accessible. */
      });
    });
    cinema.querySelector("button").addEventListener("click", () => cinema.close());
    cinema.addEventListener("click", (e) => {
      if (e.target === cinema) cinema.close();
    });
    cinema.addEventListener("close", () => full.pause());
    full.addEventListener("error", () => {
      $(".film-error").hidden = false;
    });
  }

  // Georgia and system serif fallbacks can differ substantially in width.
  // Only scale down the two-line heading if a line would be clipped.
  const nameBlock = $(".hero h1");
  const lines = Array.from(nameBlock.querySelectorAll(".name-line > *"));
  function fitName() {
    nameBlock.style.removeProperty("--name-size");
    const widest = Math.max(...lines.map((line) => line.offsetWidth));
    const limit = nameBlock.clientWidth - 5;
    if (limit > 0 && widest > limit) {
      const size = parseFloat(getComputedStyle(nameBlock).fontSize);
      nameBlock.style.setProperty("--name-size", Math.floor((size * limit) / widest) + "px");
    }
  }
  fitName();
  document.fonts?.ready.then(fitName);
  let resizeJob;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizeJob);
    resizeJob = requestAnimationFrame(fitName);
  });
  const copyButton = $(".copy-email");
  if (navigator.clipboard?.writeText) {
    copyButton.hidden = false;
    const feedback = $("#copy-status");
    const label = copyButton.querySelector("span");
    const address = $(".contact-links a[href^='mailto']").href.slice(7);
    let reset;
    copyButton.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(address);
        label.textContent = "Copied";
        feedback.textContent = "Email address copied.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents($(".contact-links a strong"));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        label.textContent = "Email selected";
        feedback.textContent = "Select Copy to copy the highlighted email address.";
      }
      reset = setTimeout(() => {
        label.textContent = "Copy email";
        feedback.textContent = "";
      }, 2600);
    });
  }

  // The same three drawings are laid out as a swipeable strip on narrow screens.
  const designs = $("#designs");
  const controlsRow = $(".study-controls");
  const cards = [...designs.children];
  const narrow = matchMedia("(max-width: 680px)");
  function position() {
    const stride = cards[1].offsetLeft - cards[0].offsetLeft;
    return stride ? Math.round(designs.scrollLeft / stride) : 0;
  }
  function updateDesigns() {
    controlsRow.hidden = !narrow.matches;
    if (!narrow.matches) return;
    const current = Math.min(cards.length - 1, Math.max(0, position()));
    const status = controlsRow.querySelector('[role="status"]');
    const summary =
      cards[current].querySelector(".study-name").textContent + ", " + (current + 1) + " of " + cards.length;
    if (status.textContent !== summary) status.textContent = summary;
    controlsRow.querySelector('[data-skip="-1"]').disabled = current === 0;
    controlsRow.querySelector('[data-skip="1"]').disabled = current === cards.length - 1;
  }
  for (const control of controlsRow.querySelectorAll("button")) {
    control.addEventListener("click", () => {
      const target = cards[position() + Number(control.dataset.skip)];
      if (target)
        designs.scrollTo({
          left: target.offsetLeft - cards[0].offsetLeft,
          behavior: motionOff() ? "instant" : "smooth",
        });
    });
  }
  designs.addEventListener("scroll", updateDesigns, { passive: true });
  narrow.addEventListener("change", updateDesigns);
  updateDesigns();

  // A tracing layer wipes away once each real CAD view is in sight.
  if ("IntersectionObserver" in window && Element.prototype.animate) {
    const trace = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.25) continue;
          const cover = entry.target;
          trace.unobserve(cover);
          if (motionOff()) continue;
          const drawing = cover.querySelector("img");
          const delay = order++ * 140;
          const reveal = () => {
            if (motionOff() || !drawing.naturalWidth) return;
            const sheet = document.createElement("span");
            sheet.className = "tracing";
            sheet.setAttribute("aria-hidden", "true");
            const lines = drawing.cloneNode();
            lines.alt = "";
            lines.loading = "eager";
            sheet.append(lines);
            cover.append(sheet);
            const options = {
              id: "entrance",
              duration: 1450,
              delay,
              easing: "cubic-bezier(.45,0,.2,1)",
              fill: "backwards",
            };
            const animation = sheet.animate(
              [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 100%)" }],
              options,
            );
            const beam = document.createElement("span");
            beam.className = "beam";
            cover.append(beam);
            beam.animate([{ transform: "translateX(-100%)" }, { transform: "none" }], options);
            animation.onfinish = animation.oncancel = () => {
              sheet.remove();
              beam.remove();
            };
          };
          if (drawing.complete) reveal();
          else drawing.addEventListener("load", reveal, { once: true });
        }
      },
      { threshold: 0.25 },
    );
    for (const card of cards) trace.observe(card.querySelector(".cover"));
  }

  // Entrance effects are progressive. Text remains visible even without
  // animation support, or when a visitor jumps directly to a section.
  if ("IntersectionObserver" in window && !reducedMotion.matches && Element.prototype.animate) {
    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const node = entry.target;
          observer.unobserve(node);
          if (motionOff() || node.matches(":focus-within")) continue;
          const photo = node.classList.contains("photograph");
          const start = photo
            ? { clipPath: "circle(9% at 50% 50%)", opacity: 0.1, transform: "translateY(14px)" }
            : { opacity: 0, transform: "translateY(12px)" };
          const end = { opacity: 1, transform: "translateY(0)" };
          if (photo) end.clipPath = "circle(75% at 50% 50%)";
          const anim = node.animate([start, end], {
            id: "entrance",
            duration: photo ? 760 : 600,
            delay: Math.min(order++, 3) * 65,
            easing: "cubic-bezier(.22,.74,.18,1)",
            fill: "backwards",
          });
          // Moving a pressed target between pointer down and pointer up can lose a click.
          node.addEventListener(
            "focusin",
            (event) => {
              if (event.target.matches(":focus-visible")) anim.finish();
            },
            { once: true },
          );
          anim.onfinish = () => node.classList.add("seen");
        }
      },
      { threshold: 0, rootMargin: "0px 0px 45px 0px" },
    );
    document
      .querySelectorAll(
        ".work-index a, .section-intro, .model, .research-method li, .study, .truck-head, .prose, .education, .timeline article, .experience-photos, .skill-grid article, .service-list article, .language, .photograph, .contact > div",
      )
      .forEach((node) => observer.observe(node));
  }

  const progress = $(".progress");
  const sections = Array.from(nav.querySelectorAll("a"), (link) => [link, $(link.hash)]);
  let frame, active;
  function updateNavigation() {
    frame = null;
    const length = document.documentElement.scrollHeight - innerHeight;
    const fraction = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 0;
    const target = Math.max(100, innerHeight * 0.33);
    const match = sections.find(([, section]) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= target && rect.bottom > target;
    });
    const current = fraction >= 0.999 ? sections[sections.length - 1][0] : match?.[0];
    if (current !== active) {
      active?.removeAttribute("aria-current");
      current?.setAttribute("aria-current", "location");
      active = current;
    }
    progress.style.transform = "scaleX(" + fraction + ")";
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(updateNavigation);
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  addEventListener("load", schedule);
  updateNavigation();
})();
