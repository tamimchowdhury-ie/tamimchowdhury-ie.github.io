(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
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
    if (reducedMotion.matches || !image.animate) {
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
      button.setAttribute("aria-label", "View " + item.title + ". " + item.alt);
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
          if (reducedMotion.matches || node.matches(":focus-within")) continue;
          const photo = node.classList.contains("photograph");
          const start = photo
            ? { clipPath: "inset(0 0 22% 0)", opacity: 0.1, transform: "translateY(14px)" }
            : { opacity: 0, transform: "translateY(20px)" };
          const end = { opacity: 1, transform: "translateY(0)" };
          if (photo) end.clipPath = "inset(0 0 0 0)";
          const anim = node.animate([start, end], {
            duration: photo ? 760 : 600,
            delay: Math.min(order++, 3) * 65,
            easing: "cubic-bezier(.22,.74,.18,1)",
            fill: "backwards",
          });
          node.addEventListener("focusin", () => anim.finish(), { once: true });
          anim.onfinish = () => node.classList.add("seen");
        }
      },
      { threshold: 0, rootMargin: "0px 0px 0px 0px" },
    );
    document
      .querySelectorAll(
        ".stats > div, .section-intro, .prose, .education, .timeline article, .experience-photos, .project, .skill-grid article, .service-list article, .language, .photograph, .contact > div",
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
