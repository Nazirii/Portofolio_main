// Loading screen: every transition needs its pictures, so wait for them (and HEMATON's video) before showing the page.
// The top of the page (hero to Builds) is fetched first. It never traps anyone: after SOFT it opens as soon as that part
// is ready, after HARD no matter what; whatever is left keeps downloading behind the page.
(() => {
  const root = document.documentElement, ld = document.getElementById("ld"), pct = document.getElementById("ldPct");
  const bars = [...ld.querySelectorAll(".ld__bars i")];
  const MIN = 700, SOFT = 4500, HARD = 10000, start = Date.now();
  let total = 0, done = 0, topLeft = Infinity, shown = 0, finished = false, timer = 0, later = [];

  const paint = () => {
    const real = total ? Math.min(1, done / total) : 0;
    // creep a little before the list of files is known, so the screen never looks stuck
    shown = Math.max(shown, total ? .12 + real * .88 : Math.min(.12, (Date.now() - start) / 12000));
    pct.textContent = Math.round(shown * 100);
    ld.style.setProperty("--p", (shown * 100).toFixed(1) + "%");
    bars.forEach((b, i) => { b.style.setProperty("--h", Math.min(1, Math.max(0, shown * 5 - i)) * 13 + "vh"); });
  };

  const startRest = () => { later.forEach((img) => { img.loading = "eager"; }); later = []; };

  function open() {
    if (finished) return;
    finished = true; clearInterval(timer); startRest();
    shown = 1; total = done = 1; paint();
    setTimeout(() => {
      bars.forEach((b, i) => { b.style.setProperty("--d", i * .04 + "s"); });
      ld.classList.add("is-full");
      setTimeout(() => {
        root.classList.remove("loading");
        ld.classList.add("is-gone");
        window.loadBuildsNow?.();   // the card animations' pictures follow in the background
        setTimeout(() => ld.remove(), 700);
      }, 480);
    }, Math.max(150, MIN - (Date.now() - start)));
  }

  function wait(weight, isTop, run) {
    total += weight;
    if (isTop) topLeft++;
    let settled = false;
    const end = () => {
      if (settled) return;
      settled = true; done += weight;
      if (isTop && --topLeft === 0) startRest();
      if (!finished) paint();
      if (done >= total) open();
    };
    run(end);
  }
  const picture = (img, isTop) => wait(1, isTop, (end) => {
    if (isTop) img.loading = "eager"; else later.push(img);
    if (img.complete) return queueMicrotask(end);
    img.addEventListener("load", end, { once: true });
    img.addEventListener("error", end, { once: true });
  });

  addEventListener("DOMContentLoaded", () => {
    topLeft = 0;
    const seen = new Set();
    const images = [...document.images].filter((i) => {
      const key = i.getAttribute("src"), repeat = seen.has(key);
      seen.add(key);
      if (repeat) later.push(i);   // the same file shown twice: nothing more to wait for
      return !!key && !repeat;
    });
    // fonts first: nothing may finish the count before everything is on the list
    total += 1;
    images.forEach((img) => picture(img, !!img.closest("#top, #builds")));
    const video = document.querySelector(".wk-layer video");
    if (video && !matchMedia("(prefers-reduced-motion: reduce)").matches) wait(6, true, (end) => {
      // the same file hematon.js would pick, set early so it is already buffered when the slide rises
      video.src = `assets/work/hematon/${matchMedia("(max-aspect-ratio: 4/5)").matches ? "tall" : "wide"}.mp4`;
      video.preload = "auto"; video.load();
      video.addEventListener("canplay", end, { once: true });
      video.addEventListener("error", end, { once: true });
      setTimeout(end, 6000);   // some phones do not buffer a video before it plays
    });
    document.fonts.ready.then(() => { done += 1; paint(); if (done >= total) open(); });
  });

  timer = setInterval(() => {
    const t = Date.now() - start;
    if (t > HARD || (t > SOFT && topLeft <= 0)) open(); else paint();
  }, 120);
})();
