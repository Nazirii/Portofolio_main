/* hero scene: layout, parallax, hover highlight, and the scroll-driven dawn sweep. Needs data.js (SKYMASK, HIT_*). */
(function () {
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const inOut = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = $("khStage"), scene = $("khScene"), wrap = document.querySelector(".kh-wrap");
  const planes = [...scene.querySelectorAll(".kh-plane")];
  const corners = [...stage.querySelectorAll(".kh-corner")];

  const names = [...stage.querySelectorAll(".kh-name")];
  for (const p of names) p.innerHTML = [..."NAZIRI"].map((c, i) => `<span><i style="--i:${i}">${c}</i></span>`).join("");
  $("khSkymask").style.webkitMaskImage = $("khSkymask").style.maskImage = `url(${SKYMASK})`;

  /* ---------- layout: the 16:9 scene covers the screen ---------- */
  let W = 0, H = 0, offX = 0, offY = 0;
  function layout() {
    const vw = stage.clientWidth, vh = stage.clientHeight, portrait = vh > vw;
    stage.classList.toggle("kh-portrait", portrait);
    const gut = clamp(vw * 0.04, 16, 48);
    W = Math.max(vw, vh * 16 / 9); H = W * 9 / 16;
    offX = clamp(vw * (portrait ? 0.5 : 0.34) - W * 0.33, vw - W, 0);
    offY = (vh - H) / 2;
    Object.assign(scene.style, { width: W + "px", height: H + "px", transform: `translate(${offX}px, ${offY}px)` });
    Object.assign($("khScrim").style, { left: -offX + "px", width: vw * 1.04 + "px" });

    // size the name in picture coordinates: it starts behind his back and ends at the right margin
    const ref = names[0];
    names.forEach((p) => (p.style.fontSize = "100px"));
    const total = ref.scrollWidth / 100, first = ref.firstElementChild.offsetWidth / 100;
    // the planes are drawn slightly larger than the screen (overscan + dolly) around 36% / 55%
    const aim = (screenX) => W * 0.36 + (screenX - W * 0.36) / 1.062;
    let size, x, baseline;
    if (portrait) {
      const l = aim(-offX + gut), r = aim(-offX + vw - gut);
      size = (r - l) / total; x = l; baseline = H * 0.2833 + size * 0.74 * 0.16;   // only the top of his hair reaches in
    } else {
      const BACK = W * 0.43, HIDE = 0.28, right = aim(Math.min(W, -offX + vw) - gut);
      size = Math.min((right - BACK) / (total - first * HIDE), H * 0.43);
      x = right - size * total; baseline = H * 0.56;
    }
    names.forEach((p) => Object.assign(p.style, { fontSize: size + "px", left: x + "px", top: baseline - size * 0.74 + "px" }));

    const base = offY + baseline, panel = $("khPanel");
    $("khKicker").style.top = Math.max(12, offY + H * 0.55 + (baseline - size * 0.74 - H * 0.55) * 1.062 - 28) + "px";
    panel.style.transform = "none";
    panel.style.top = portrait ? "" : base + 30 + "px";
    if (!portrait) panel.style.transform = `scale(${Math.min(1, (vh - base - 30 - 16) / panel.offsetHeight).toFixed(3)})`;
  }

  /* ---------- pointer / tilt parallax ---------- */
  let tx = 0, ty = 0, x = 0, y = 0, dolly = 0, raf = 0;
  function paintPlanes() {
    x += (tx - x) * 0.07; y += (ty - y) * 0.07;
    const done = Math.abs(tx - x) < 0.002 && Math.abs(ty - y) < 0.002;
    if (done) { x = tx; y = ty; }
    const k = W / 3840;
    for (const p of planes) {
      p.cur = { dx: x * p.dataset.shift * k, dy: y * p.dataset.shift * k * 0.5, scale: 1.04 * (1 + dolly * p.dataset.dolly) };
      p.style.transform = `translate3d(${p.cur.dx.toFixed(2)}px, ${p.cur.dy.toFixed(2)}px, 0) scale(${p.cur.scale.toFixed(4)})`;
    }
    raf = done ? 0 : requestAnimationFrame(paintPlanes);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(paintPlanes); };
  if (!reduce) {
    const tilt = (e) => { if (e.gamma == null) return; tx = clamp(e.gamma / 20, -1, 1); ty = clamp((e.beta - 55) / 20, -1, 1); kick(); };
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") {
      // iOS only hands out the gyroscope after a tap
      stage.addEventListener("click", () => DeviceOrientationEvent.requestPermission().then((r) => { if (r === "granted") addEventListener("deviceorientation", tilt); }).catch(() => {}), { once: true });
    } else addEventListener("deviceorientation", tilt);
  }

  /* ---------- what is under the pointer? bit 1 building, bit 2 person, bit 4 broom ---------- */
  const hit = Uint8Array.from(atob(HIT_B64), (c) => c.charCodeAt(0));
  function cell(plane, px, py) {
    const c = plane.cur || { dx: 0, dy: 0, scale: 1.04 }, ox = W * 0.36, oy = H * 0.55;
    const u = ((px - offX - ox - c.dx) / c.scale + ox) / W, v = ((py - offY - oy - c.dy) / c.scale + oy) / H;
    return u < 0 || v < 0 || u >= 1 || v >= 1 ? 0 : hit[(v * HIT_H | 0) * HIT_W + (u * HIT_W | 0)];
  }
  function whatIsAt(px, py) {
    if (cell($("khBroom"), px, py) & 4) return "sapu";
    if (cell($("khMan"), px, py) & 2) return "orang";
    return cell($("khBg"), px, py) & 1 ? "gedung" : null;
  }
  let hover = null;
  function setHover(target) {
    if (target === hover) return;
    for (const n of ["orang", "gedung", "sapu"]) stage.classList.toggle("h-" + n, n === target);
    hover = target;
    stage.style.cursor = target ? "pointer" : "";
  }
  const pick = (e) => (e.target.closest(".kh-panel") || heroP > 0.04 ? null : whatIsAt(e.clientX, e.clientY));
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    setHover(pick(e));
    if (!reduce) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; kick(); }
  });
  stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "touch") return; tx = 0; ty = 0; kick(); setHover(null); });
  // touch: a tap highlights, a second tap (or tapping elsewhere) clears; a scroll swipe never fires click
  stage.addEventListener("click", (e) => {
    if (matchMedia("(hover: hover)").matches) return;
    const t = pick(e);
    setHover(t === hover ? null : t);
  });

  /* ---------- scroll: the name fills, then the scene dollies in and shrinks into a card ---------- */
  let heroP = 0, sweep = 0, heroRaf = 0;
  const scrolled = () => -wrap.getBoundingClientRect().top;
  const heroTarget = () => clamp((scrolled() - innerHeight * 0.55) / (innerHeight * 1.65), 0, 1);
  const sweepTarget = () => window.LITE ? 1 : clamp((scrolled() - 8) / (innerHeight * 0.6), 0, 1);
  const ease = (from, goal) => (reduce || Math.abs(goal - from) < 0.0008 ? goal : from + (goal - from) * 0.14);
  // one vertical front travels across the word: orange first, white a quarter of the word behind
  function paintSweep() {
    for (const [p, lag] of [[names[2], 0], [names[3], 0.28]]) {
      const wordW = p.offsetWidth, front = (sweep * 1.3 - lag) * wordW;
      for (const c of p.children) {
        const f = clamp((front - c.offsetLeft) / c.offsetWidth, 0, 1);
        c.style.clipPath = f >= 1 ? "inset(-20% -4% -20% -4%)" : `inset(-20% ${((1 - f) * 100).toFixed(2)}% -20% ${f > 0 ? "-4%" : "0"})`;
      }
    }
  }
  function heroPaint() {
    const goal = heroTarget(), sweepGoal = sweepTarget();
    heroP = ease(heroP, goal);
    sweep = ease(sweep, sweepGoal);
    paintSweep();
    dolly = reduce || window.LITE ? 0 : inOut(clamp(heroP / 0.45, 0, 1));
    const e = inOut(clamp((heroP - 0.3) / 0.7, 0, 1));
    stage.style.transform = `scale(${(1 - 0.54 * e).toFixed(4)})`;
    stage.style.clipPath = e > 0 ? "inset(2px)" : "";   // trims the bright hairline the scaled layers leave on the card edge
    const co = clamp((e - 0.05) / 0.5, 0, 1).toFixed(3);
    corners.forEach((c) => { c.style.opacity = co; });
    $("khDim").style.opacity = (0.66 * clamp((heroP - 0.45) / 0.5, 0, 1)).toFixed(3);
    if (heroP > 0.04) setHover(null);
    if (!window.LITE) kick();
    heroRaf = heroP !== goal || sweep !== sweepGoal ? requestAnimationFrame(heroPaint) : 0;
  }
  const heroKick = () => { if (!heroRaf) heroRaf = requestAnimationFrame(heroPaint); };
  addEventListener("scroll", heroKick, { passive: true });
  addEventListener("resize", () => { layout(); kick(); heroKick(); });

  layout();
  heroP = heroTarget(); sweep = sweepTarget(); heroPaint();   // a reload halfway down starts where it is
  const ready = () => { layout(); paintSweep(); };
  Promise.race([
    Promise.all([document.fonts.load('850 100px Archivo'), document.fonts.ready, ...[...scene.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))]),
    new Promise((r) => setTimeout(r, 3000)),
  ]).then(() => { ready(); requestAnimationFrame(() => stage.classList.add("kh-loaded")); stage.closest(".kh-hero").classList.add("kh-loaded"); });
  document.fonts.addEventListener("loadingdone", ready);
})();
