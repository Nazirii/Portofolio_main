// hero → about: the bars cover the photo, then carry on upwards and leave the prints; all driven by the scroll
(() => {
  const wrap = document.getElementById("top"), about = document.querySelector(".ab"), bars = [...document.querySelectorAll(".ab-curtain i")];
  const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (t) => t * t * (3 - 2 * t);
  let raf = 0;
  const paint = () => {
    raf = 0;
    const s = -wrap.getBoundingClientRect().top, vh = innerHeight;
    const up = clamp((s - vh * .6) / (vh * .55)), away = clamp((s - vh * 1.35) / (vh * .55));
    bars.forEach((bar, i) => { bar.style.transform = `translateY(${((1 - ease(clamp(up * 1.4 - i * .1)) - ease(clamp(away * 1.4 - i * .1))) * 101).toFixed(2)}%)`; });
    about.classList.toggle("is-on", up >= 1);
    about.classList.toggle("is-in", away > .2);
  };
  if (window.LITE) {
    // on phones About is an ordinary section under the hero; its prints come in once and stay
    document.querySelector(".ab-anchor").removeAttribute("id");
    about.id = "about";
    wrap.after(about);
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { about.classList.add("is-in"); io.disconnect(); } }, { threshold: .25 }).observe(about);
    return;
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  paint();
})();
