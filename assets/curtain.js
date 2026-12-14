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
    // one sweep run by the browser itself; scrolling only decides when it starts, and going back up resets it
    let shown = false, timer = 0;
    const check = () => {
      const s = -wrap.getBoundingClientRect().top, vh = innerHeight;
      if (!shown && s > vh * .4) {
        shown = true;
        bars.forEach((bar, i) => bar.animate([{ transform: "translateY(101%)" }, { transform: "translateY(0)", offset: .42 }, { transform: "translateY(0)", offset: .55 }, { transform: "translateY(-101%)" }], { duration: 1000, delay: i * 60, easing: "cubic-bezier(.6, 0, .3, 1)" }));
        timer = setTimeout(() => about.classList.add("is-on", "is-in"), 620);
      } else if (shown && s < vh * .2) {
        shown = false; clearTimeout(timer); about.classList.remove("is-on", "is-in");
      }
    };
    addEventListener("scroll", check, { passive: true });
    check();
    return;
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  paint();
})();
