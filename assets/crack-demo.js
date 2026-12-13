/* Crack and Damage Detection card: three test photos. A sweep reveals the model's mask, the centreline grows along
   each crack while its length counts up, then the widest point gets a calliper.
   Data: assets/work/crack/data.js (window.CRACK). Masks are the project's DeepCrack U-Net; lengths and widths are in
   image pixels (no scale in the photos). See design/crack/README.md */
(() => {
  const C = window.CRACK;
  if (!C) return;
  const BG = "#0f1316", FONT = '"Archivo", system-ui, sans-serif', D = 9.2, SPEED = 1.15;
  const base = document.currentScript ? document.currentScript.src.replace(/crack-demo\.js.*$/, "") : "assets/";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const eio = (x) => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), eo = (x) => 1 - Math.pow(1 - x, 3);
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  C.forEach((c) => {
    const all = c.paths.flat(), mid = (k) => all.map((q) => q[k]).sort((a, b) => a - b)[all.length >> 1];
    c.ds = all.map((q) => q[2]).sort((a, b) => a - b); c.mx = mid(0); c.my = mid(1);   // middle of the crack, for cropping
  });
  const done = (c, front) => { let lo = 0, hi = c.ds.length; while (lo < hi) { const m = (lo + hi) >> 1; if (c.ds[m] <= front) lo = m + 1; else hi = m; } return lo / c.ds.length; };

  function mount(cv, opt = {}) {
    const ctx = cv.getContext("2d");
    const near = window.nearBuilds || Promise.resolve();
    const imgs = C.map((_, i) => ["c" + i + ".webp", "m" + i + ".png"].map((f) => { const im = new Image(); near.then(() => { im.src = base + "work/crack/" + f; }); return im; }));
    const still = opt.at ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? 7.5 : null);
    let w = 0, h = 0, u = 1, dpr = 1, raf = 0, vis = false, t0 = 0;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; u = Math.min(1.25, Math.max(.8, Math.min(h / 270, w / 330))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); draw(still ?? 0); };

    // where the three photos go: a row beside the card text, a stack on phones, one large and two small on a 16:10 still
    function boxes() {
      const g = 10 * u, desk = matchMedia("(min-width: 761px)").matches;
      if (w / h > 2.4) { const x0 = opt.x0 ?? (desk ? .27 : 0) * w, pw = (w - x0 - g * 3) / 3; return [0, 1, 2].map((i) => [x0 + i * (pw + g), g, pw, h - g * 2]); }
      if (w / h > 1.3) { const bw = (w - g * 3) * .62, sw = w - g * 3 - bw, sh = (h - g * 3) / 2; return [[g, g, bw, h - g * 2], [g * 2 + bw, g, sw, sh], [g * 2 + bw, g * 2 + sh, sw, sh]]; }
      const top = h * .74, ph = (top - g * 4) / 3; return [0, 1, 2].map((i) => [g, g + i * (ph + g), w - g * 2, ph]);
    }

    function panel(c, pics, [x, y, pw, ph], t) {
      const s = Math.max(pw / c.w, ph / c.h), ox = clamp(x + pw / 2 - c.mx * s, x + pw - c.w * s, x), oy = clamp(y + ph * .42 - c.my * s, y + ph - c.h * s, y);
      const X = (v) => ox + v * s, Y = (v) => oy + v * s;
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, pw, ph, 10 * u); ctx.clip();
      ctx.fillStyle = "#1a2026"; ctx.fillRect(x, y, pw, ph);
      if (pics[0].complete && pics[0].naturalWidth) ctx.drawImage(pics[0], ox, oy, c.w * s, c.h * s);
      const sweep = eio(seg(t, .5, 2.1)), trace = eio(seg(t, 2.3, 5.6)), wide = eo(seg(t, 5.7, 6.5));
      // mask, revealed behind the sweep line
      if (sweep > 0 && pics[1].complete && pics[1].naturalWidth) {
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw * sweep, ph); ctx.clip(); ctx.globalAlpha = .78 - .38 * trace; ctx.drawImage(pics[1], ox, oy, c.w * s, c.h * s); ctx.restore();
      }
      if (sweep > 0 && sweep < 1) { const sx = x + pw * sweep, g = ctx.createLinearGradient(sx - 60 * u, 0, sx, 0); g.addColorStop(0, "rgb(255 91 31 / 0)"); g.addColorStop(1, "rgb(255 91 31 / .45)"); ctx.fillStyle = g; ctx.fillRect(sx - 60 * u, y, 60 * u, ph); ctx.fillStyle = "#ff5b1f"; ctx.fillRect(sx - 1, y, 2 * u, ph); }
      // centreline growing along the crack, with a bright head on every branch that is still moving
      const front = c.reach * trace;
      if (trace > 0) {
        ctx.lineJoin = ctx.lineCap = "round"; ctx.beginPath(); const heads = [];
        c.paths.forEach((p) => { if (p[0][2] > front) return; ctx.moveTo(X(p[0][0]), Y(p[0][1])); let i = 1; for (; i < p.length && p[i][2] <= front; i++) ctx.lineTo(X(p[i][0]), Y(p[i][1])); if (i < p.length) heads.push(p[i - 1]); });
        ctx.strokeStyle = "rgb(0 0 0 / .55)"; ctx.lineWidth = 4 * u; ctx.stroke(); ctx.strokeStyle = "#ffe14d"; ctx.lineWidth = 1.9 * u; ctx.stroke();
        if (trace < 1) heads.forEach((q) => { ctx.fillStyle = "rgb(255 225 77 / .35)"; ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), 6 * u, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), 2.2 * u, 0, 7); ctx.fill(); });
      }
      // calliper across the widest point
      if (wide > 0) {
        const [wx, wy, wd, vx, vy] = c.wid, hw = Math.max(wd / 2 * s, 5 * u) * wide, cx = X(wx), cy = Y(wy), tx = -vy, ty = vx, k = 7 * u;
        const line = (col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(cx - vx * hw, cy - vy * hw); ctx.lineTo(cx + vx * hw, cy + vy * hw); [-1, 1].forEach((d) => { ctx.moveTo(cx + vx * hw * d - tx * k, cy + vy * hw * d - ty * k); ctx.lineTo(cx + vx * hw * d + tx * k, cy + vy * hw * d + ty * k); }); ctx.stroke(); };
        line("rgb(0 0 0 / .6)", 5 * u); line("#fff", 2.2 * u);
      }
      // read-out
      const shade = ctx.createLinearGradient(0, y + ph - 74 * u, 0, y + ph); shade.addColorStop(0, "rgb(10 13 16 / 0)"); shade.addColorStop(1, "rgb(10 13 16 / .88)");
      ctx.fillStyle = shade; ctx.fillRect(x, y + ph - 74 * u, pw, 74 * u);
      ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff"; ctx.font = `800 ${21 * u}px ${FONT}`;
      const label = trace > 0 ? fmt(c.len * done(c, front)) + " px" : sweep > 0 ? "Segmenting" : "Photo";
      ctx.fillText(label, x + 12 * u, y + ph - 24 * u);
      ctx.font = `600 ${10.5 * u}px ${FONT}`; ctx.fillStyle = "rgb(255 255 255 / .72)";
      ctx.fillText(trace > 0 ? "crack length" + (wide > 0 ? "  ·  widest " + c.wid[2] + " px" : "") : "concrete surface", x + 12 * u, y + ph - 9 * u);
      ctx.restore();
    }

    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
      const fade = 1 - seg(t, D - .45, D);
      boxes().forEach((b, i) => { const lt = still != null ? t : t - i * .35; ctx.globalAlpha = eo(seg(lt, 0, .4)) * fade; panel(C[i], imgs[i], b, lt); });
      ctx.globalAlpha = 1;
    }

    const loop = (now) => { raf = 0; if (!vis) return; draw(((now - t0) / 1000 * SPEED) % D); raf = requestAnimationFrame(loop); };
    const loaded = near.then(() => Promise.all(imgs.flat().map((im) => im.decode().catch(() => {}))));
    if (still != null) { size(); Promise.all([loaded, document.fonts.ready]).then(() => { size(); if (opt.onReady) opt.onReady(); }); return; }
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver((es) => {
      vis = es[0].isIntersecting;
      if (vis) { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: .2 }).observe(cv);
    size();
  }
  window.CrackDemo = { mount };
  document.querySelectorAll("canvas.cr").forEach((c) => mount(c));
})();
