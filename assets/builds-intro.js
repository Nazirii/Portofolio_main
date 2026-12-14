// Builds opening: scroll drives the headline words in, then the covers out to their places. Transform and opacity only.
(() => {
  const bi = document.getElementById("bi");
  const words = [...bi.querySelectorAll("h2 span:not(:has(em))")], pics = [...bi.querySelectorAll("img")];
  const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - x) ** 3, still = matchMedia("(prefers-reduced-motion: reduce)");
  // where each cover ends up around the headline, as a share of the screen, and its tilt
  const spots = [[-.36,-.29,-8],[.34,-.31,7],[-.43,.02,5],[.43,-.01,-6],[-.28,.32,-4],[.29,.31,8],[-.06,-.37,3],[.05,.38,-3],[-.17,-.34,9],[.18,.34,-9]];
  if (window.LITE) {
    const stage = bi.querySelector(".bi__stage");
    const place = (on) => {
      words.forEach((w, i) => { w.style.transition = `opacity .5s ${i * .08}s, transform .7s var(--ease-out) ${i * .08}s`; w.style.opacity = on; w.style.transform = on ? "none" : "translateY(.6em)"; });
      pics.forEach((im, i) => {
        const [x, y, a] = spots[i], stretch = innerWidth < 640 ? (Math.abs(y) < .2 ? 1.55 : 1.15) : 1;
        im.style.transition = `opacity .4s ${i * .05}s, transform .9s var(--ease-out) ${i * .05}s`; im.style.opacity = on;
        im.style.transform = on ? `translate(-50%, -50%) translate(${x * innerWidth}px, ${y * innerHeight * stretch}px) rotate(${a}deg)` : "translate(-50%, -50%) scale(.35)";
      });
    };
    place(0);
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { place(1); io.disconnect(); } }, { threshold: .55 }).observe(stage);
    return;
  }
  let raf = 0;
  function paint() {
    raf = 0;
    const r = bi.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const enter = still.matches ? 1 : clamp(1 - r.top / innerHeight), p = still.matches ? 1 : clamp(-r.top / (r.height - innerHeight * 2));   // the last screen belongs to the card rising over this one
    const W = innerWidth, H = innerHeight;
    words.forEach((w, i) => { const t = out(clamp(enter * 1.8 - i * .14)); w.style.opacity = t; w.style.transform = `translateY(${(1 - t) * .6}em)`; });
    pics.forEach((im, i) => {
      const [x, y, a] = spots[i], t = out(clamp(p * 1.7 - i * .05)), stretch = W < 640 ? (Math.abs(y) < .2 ? 1.55 : 1.15) : 1;
      im.style.opacity = clamp(t * 3);
      im.style.transform = `translate(-50%, -50%) translate(${x * W * t}px, ${y * H * t * stretch}px) rotate(${a * t}deg) scale(${.35 + .65 * t})`;
    });
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); paint();
})();
