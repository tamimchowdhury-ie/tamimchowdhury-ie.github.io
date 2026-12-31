(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const off = () => reduced.matches || document.documentElement.classList.contains("motion-paused");
  const $ = (q) => document.querySelector(q);
  const scenes = document.querySelectorAll(".animated-art, .viewfinder");
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) target.classList.toggle("in-frame", isIntersecting);
      },
      { threshold: 0.08 },
    );
    scenes.forEach((el) => watch.observe(el));
  } else scenes.forEach((el) => el.classList.add("in-frame"));
  const fan = $("#ventilate");
  fan.hidden = false;
  fan.addEventListener("click", () => {
    const on = $(".atelier-study").classList.toggle("vent-on");
    fan.setAttribute("aria-pressed", String(on));
    fan.querySelector("span").textContent = on ? "Fan on" : "Fan off";
  });
  // A paced line with one operator at each station and no downtime.
  const packing = $(".packing"),
    balance = $("#balance");
  balance.hidden = false;
  balance.addEventListener("click", () => {
    const optimized = packing.classList.toggle("balanced");
    const [pick, fold, pack] = optimized ? [8, 8, 8] : [12, 4, 8];
    const cycle = Math.max(pick, fold, pack);
    $("#pick-sec").textContent = pick + " s";
    $("#fold-sec").textContent = fold + " s";
    $("#task-sequence").textContent = optimized
      ? "Pick 8 seconds, check and fold 8 seconds, pack 8 seconds."
      : "Pick and check 12 seconds, fold 4 seconds, pack 8 seconds.";
    $("#cycle-sec").textContent = cycle + " s";
    $("#line-rate").textContent = 3600 / cycle + " / hr";
    balance.querySelector("span").textContent = optimized ? "Reset the line" : "Balance the line";
    $("#case-note").textContent = optimized
      ? "Checking the size before folding gives each station eight seconds of work. The team can now finish one jersey every eight seconds."
      : "The picker also checks the size. Can we pack more orders per hour by moving that check to the folding station?";
    if (!off())
      $(".line-results").animate?.(
        [
          { opacity: 0.42, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { id: "entrance", duration: 530, easing: "ease-out" },
      );
  });
})();
