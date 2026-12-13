/* HEMATON slide and card: a pre-rendered loop of the scroll scene in design/hematon (no WebGL at view time).
   Picks the wide or tall file, loads it only when it comes on screen, and pauses it off screen. */
(() => {
  const tall = matchMedia("(max-aspect-ratio: 4/5)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.src) v.src = `assets/work/hematon/${!v.closest(".wk-layer") || tall ? "tall" : "wide"}.mp4`;   // the card shows it in a narrow column
    v.play().catch(() => {});
  }), { threshold: .05 });
  document.querySelectorAll("video[data-hm]").forEach((v) => {
    v.muted = true;
    if (v.closest(".wk-layer") && tall) v.poster = "assets/work/hematon/poster-tall.webp";
    if (!calm) io.observe(v);
  });
})();
