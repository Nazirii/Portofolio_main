// Builds opening: scroll drives the headline words in, then the covers out to their places. Transform and opacity only.
(() => {
  const bi = document.getElementById("bi");
  const words = [...bi.querySelectorAll("h2 span:not(:has(em))")], pics = [...bi.querySelectorAll("img")];
  const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - x) ** 3, still = matchMedia("(prefers-reduced-motion: reduce)");
  // where each cover ends up around the headline, as a share of the screen, and its tilt
  const spots = [[-.36,-.29,-8],[.34,-.31,7],[-.43,.02,5],[.43,-.01,-6],[-.28,.32,-4],[.29,.31,8],[-.06,-.37,3],[.05,.38,-3],[-.17,-.34,9],[.18,.34,-9]];
  // phones: two columns, two rows above the headline and two below, so nothing covers the words or each other
  const tall = [[-.235,-.3,-4],[.235,-.3,3],[-.235,-.155,3],[.235,-.155,-3],[-.235,.155,-3],[.235,.155,4],[-.235,.3,4],[.235,.3,-3]];
  let raf = 0, entered = 0, spread = 0;   // the opening only plays forward
  function paint() {
    raf = 0;
    const r = bi.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const enter = entered = still.matches ? 1 : Math.max(entered, clamp(1 - r.top / innerHeight)), p = spread = still.matches ? 1 : Math.max(spread, clamp(-r.top / (r.height - innerHeight * 2)));   // the last screen belongs to the card rising over this one
    const W = innerWidth, H = innerHeight;
    words.forEach((w, i) => { const t = out(clamp(enter * 1.8 - i * .14)); w.style.opacity = t; w.style.transform = `translateY(${(1 - t) * .6}em)`; });
    pics.forEach((im, i) => {
      const [x, y, a] = (W < 640 ? tall[i] : spots[i]) || spots[i], t = out(clamp(p * 1.7 - i * .05));
      im.style.opacity = clamp(t * 3);
      im.style.transform = `translate(-50%, -50%) translate(${x * W * t}px, ${y * H * t}px) rotate(${a * t}deg) scale(${.35 + .65 * t})`;
    });
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); paint();
})();
