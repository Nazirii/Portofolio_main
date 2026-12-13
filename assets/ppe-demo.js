/* Safety Gear card: a warehouse camera frame. Detections show over the whole frame first, then the camera pushes into one worker;
   head / body / feet boxes are wired to helmet / vest / boots panels that end in a check or a cross.
   Data: assets/work/ppe/det.js (window.PPE_DET, boxes in image pixels). Image: Ultralytics Construction-PPE (CC BY 4.0), see design/ml-pop/README.md */
(() => {
  const DET = window.PPE_DET;
  if (!DET) return;
  const PASS = "#34c759", FAIL = "#ff453a", BG = "#0f1316", MONO = '"Geist Mono", ui-monospace, monospace', D = 12;
  const ITEMS = [
    { k: "helmet", label: "Helmet", part: "HEAD", at: 6.6, bad: "no_helmet", good: "helmet" },
    { k: "vest", label: "Safety vest", part: "BODY", at: 7.1, bad: "no_vest", good: "vest" },
    { k: "boots", label: "Safety boots", part: "FEET", at: 7.6, bad: "no_boots", good: "boots" },
  ];
  const ICON = {   // 24x24 outline icons
    helmet: ["M4 16a8 8 0 0 1 16 0z", "M2.5 16h19v2.5h-19z", "M11 8V5h2v3"],
    vest: ["M8 3l4 3 4-3 4 4-2 14H6L4 7z", "M12 6v15", "M6.6 13h3.2M14.2 13h3.2"],
    boots: ["M6 3h6v7l6 3c2 1 3 2 3 4v2H4V12z", "M4 19h17", "M8 7h4"],
  };
  const paths = {}; for (const k in ICON) paths[k] = ICON[k].map((d) => new Path2D(d));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const eo = (x) => 1 - Math.pow(1 - x, 3), eio = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const back = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
  const base = document.currentScript ? document.currentScript.src.replace(/ppe-demo\.js.*$/, "") : "assets/";

  // the worker we zoom into: the right-most person in the lower half; his gear boxes are the ones inside his person box
  const inside = (d, p) => { const cx = d[1] + d[3] / 2, cy = d[2] + d[4] / 2; return cx > p[1] && cx < p[1] + p[3] && cy > p[2] && cy < p[2] + p[4]; };
  const P = DET.d.filter((d) => d[0] === "Person" && d[2] > 500).sort((a, b) => b[1] - a[1])[0];
  const part = {};
  ITEMS.forEach((it) => { const f = DET.d.find((d) => (d[0] === it.bad || d[0] === it.good) && inside(d, P)); part[it.k] = f ? { ok: f[0] === it.good, r: [f[1], f[2], f[3], f[4]] } : null; });

  function mount(cv, opt = {}) {
    const ctx = cv.getContext("2d");
    const img = new Image(); (window.nearBuilds || Promise.resolve()).then(() => { img.src = base + "work/ppe/scene.webp"; });
    const still = opt.at ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? 9 : null);
    let w = 0, h = 0, u = 1, dpr = 1, raf = 0, vis = false, t0 = 0, ready = false;

    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; u = Math.min(h / 270, w / 440);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      if (ready) draw(still ?? 0);
    };
    const rr = (x, y, ww, hh, r) => { ctx.beginPath(); ctx.roundRect(x, y, ww, hh, r); };

    // camera: s = screen px per image px, (cx, cy) = image point at the middle of the frame
    function camera(t) {
      const s0 = Math.max(w / DET.w, h / DET.h), cx0 = DET.w / 2, cy0 = DET.h / 2;
      const s1 = h / 372, k = eio(seg(t, 3.3, 5)) * (1 - eio(seg(t, D - 1.3, D - .3)));
      const tx = P[1] + P[3] / 2, ty = P[2] + P[4] / 2;
      const s = s0 * Math.pow(s1 / s0, k);
      // the worker sits right of centre once zoomed, so the panels have room on the left
      const cx1 = tx - (.2 * w) / s1, cx = cx0 + (cx1 - cx0) * k, cy = cy0 + (ty - cy0) * k;
      const X = clamp(cx, w / 2 / s, DET.w - w / 2 / s), Y = clamp(cy, h / 2 / s, DET.h - h / 2 / s);
      return { s, ox: w / 2 - X * s, oy: h / 2 - Y * s, k };
    }

    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
      const C = camera(t), X = (x) => C.ox + x * C.s, Y = (y) => C.oy + y * C.s;
      ctx.drawImage(img, C.ox, C.oy, DET.w * C.s, DET.h * C.s);
      const fade = 1 - seg(t, D - .8, D - .2), zoomed = seg(t, 3.3, 5);
      // shade the left so panels read, and dim a little once we are zoomed
      ctx.globalAlpha = fade * zoomed; ctx.fillStyle = "rgb(15 19 22 / .28)"; ctx.fillRect(0, 0, w, h);
      const compact = w < 330 * u, PW = compact ? 44 * u : 150 * u, PH = compact ? 36 * u : 38 * u, GAP = 7 * u, px = 10 * u, py = (i) => 14 * u + i * (PH + GAP);
      const g = ctx.createLinearGradient(0, 0, px + PW + 50 * u, 0); g.addColorStop(0, "rgb(15 19 22 / .86)"); g.addColorStop(.7, "rgb(15 19 22 / .6)"); g.addColorStop(1, "rgb(15 19 22 / 0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, px + PW + 50 * u, h);
      ctx.globalAlpha = fade;

      // scan line over the whole frame
      const sc = seg(t, .35, 1.7);
      if (sc > 0 && sc < 1) { const x = sc * w; ctx.fillStyle = "rgb(255 91 31 / .9)"; ctx.fillRect(x, 0, 1.6 * u, h); const sg = ctx.createLinearGradient(x - 70 * u, 0, x, 0); sg.addColorStop(0, "rgb(255 91 31 / 0)"); sg.addColorStop(1, "rgb(255 91 31 / .22)"); ctx.fillStyle = sg; ctx.fillRect(x - 70 * u, 0, 70 * u, h); }

      // 1 detections over the whole frame, far to near
      const others = 1 - seg(t, 3.4, 4.6);
      DET.d.forEach((d, i) => {
        const [n, bx, by, bw, bh] = d, isP = n === "Person", bad = n.startsWith("no_");
        const mine = isP ? d === P : inside(d, P);
        const a = eo(seg(t, .9 + i * .06, 1.35 + i * .06)); if (a <= 0) return;
        let al = a * (mine ? 1 : others);
        if (isP && mine) al *= 1 - seg(t, 4.7, 5.3);                                          // person box splits into parts
        if (al <= .01) return;
        const col = isP ? "#fff" : bad ? FAIL : PASS, big = mine && C.k > .5;
        ctx.globalAlpha = fade * al; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.1, (big ? 2.2 : 1.2) * u);
        if (bad) ctx.setLineDash([4 * u, 2.5 * u]);
        ctx.strokeRect(X(bx), Y(by), bw * C.s, bh * C.s); ctx.setLineDash([]);
        // labels: persons everywhere, red ones too; parts get HEAD / BODY / FEET once the person box has split
        let tag = isP ? "PERSON" : bad ? n.replace("_", " ").toUpperCase() : "";
        if (mine && !isP) { const it = ITEMS.find((q) => q.bad === n || q.good === n); tag = it ? it.part : tag; }
        if (tag && (C.k < .5 || mine)) {
          const fs = (mine && C.k > .5 ? 7 : 5.6) * u; ctx.font = `700 ${fs}px ${MONO}`; const tw = ctx.measureText(tag).width + 5 * u;
          ctx.fillStyle = mine && !isP && seg(t, 5.2, 5.5) > 0 ? "#fff" : col; ctx.fillRect(X(bx), Y(by) - fs - 3 * u, tw, fs + 3 * u);
          ctx.fillStyle = BG; ctx.textBaseline = "middle"; ctx.fillText(tag, X(bx) + 2.5 * u, Y(by) - fs / 2 - 1.5 * u);
        }
      });

      // 2 panels slide in, wires run from the worker's boxes to them, then each panel resolves
      ITEMS.forEach((it, i) => {
        const pt = part[it.k]; if (!pt) return;
        const a = eo(seg(t, 5.4 + i * .25, 6 + i * .25)); if (a <= 0) return;
        const done = seg(t, it.at, it.at + .35), ok = pt.ok, col = ok ? PASS : FAIL, y = py(i);
        const bx = X(pt.r[0]) - 2 * u, by = Y(pt.r[1] + pt.r[3] / 2), ex = px + PW, ey = y + PH / 2;
        const wa = eo(seg(t, 5.6 + i * .25, 6.4 + i * .25));
        if (wa > 0) {
          ctx.save(); ctx.globalAlpha = fade * .95; ctx.strokeStyle = done > 0 ? col : "rgb(255 255 255 / .8)"; ctx.lineWidth = 1.5 * u;
          const L = Math.hypot(bx - ex, by - ey) * 1.5; ctx.setLineDash([L * wa, L * 2]);
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.bezierCurveTo(bx - 50 * u, by, ex + 50 * u, ey, ex, ey); ctx.stroke(); ctx.setLineDash([]);
          if (wa > .98) { ctx.fillStyle = done > 0 ? col : "#fff"; ctx.beginPath(); ctx.arc(bx, by, 2.6 * u, 0, 7); ctx.fill(); }
          ctx.restore();
        }
        ctx.save(); ctx.globalAlpha = fade * a; ctx.translate(-(1 - a) * 26 * u, 0);
        rr(px, y, PW, PH, 7 * u); ctx.fillStyle = done > 0 ? (ok ? "rgb(20 60 32 / .9)" : "rgb(70 22 20 / .9)") : "rgb(24 29 33 / .9)"; ctx.fill();
        ctx.strokeStyle = done > 0 ? col : "rgb(255 255 255 / .25)"; ctx.lineWidth = 1.2 * u; ctx.stroke();
        const IS = PH - 10 * u, ix = px + 5 * u, iy = y + 5 * u;
        rr(ix, iy, IS, IS, 5 * u); ctx.fillStyle = "rgb(255 255 255 / .1)"; ctx.fill();
        ctx.save(); ctx.translate(ix + IS * .17, iy + IS * .17); ctx.scale(IS * .66 / 24, IS * .66 / 24); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.7 * 24 / (IS * .66) * u * .75; ctx.lineJoin = ctx.lineCap = "round";
        paths[it.k].forEach((q) => ctx.stroke(q)); ctx.restore();
        if (!compact) {
          ctx.fillStyle = "rgb(255 255 255 / .62)"; ctx.font = `500 ${7 * u}px ${MONO}`; ctx.textBaseline = "alphabetic"; ctx.fillText(it.label.toUpperCase(), ix + IS + 8 * u, y + 15 * u);
          ctx.font = `700 ${10 * u}px ${MONO}`;
          if (done > 0) { ctx.fillStyle = col; ctx.fillText(ok ? "WORN" : it.k === "boots" ? "NOT FOUND" : "MISSING", ix + IS + 8 * u, y + 29 * u); }
          else { ctx.fillStyle = "rgb(255 255 255 / .55)"; ctx.fillText("CHECKING" + ".".repeat(1 + Math.floor(t * 4) % 3), ix + IS + 8 * u, y + 29 * u); }
        }
        if (done > 0) { const s = back(done); mark(px + PW - 15 * u, y + PH / 2 + (ok ? 0 : Math.sin(done * 30) * (1 - done) * 3 * u), 10 * u * s, ok); }
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
    function mark(x, y, r, ok) {                              // a round check or cross
      if (r <= 0) return;
      ctx.save(); ctx.fillStyle = ok ? PASS : FAIL; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.4, r * .22); ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath();
      if (ok) { ctx.moveTo(x - r * .42, y + r * .02); ctx.lineTo(x - r * .1, y + r * .34); ctx.lineTo(x + r * .46, y - r * .32); }
      else { ctx.moveTo(x - r * .34, y - r * .34); ctx.lineTo(x + r * .34, y + r * .34); ctx.moveTo(x + r * .34, y - r * .34); ctx.lineTo(x - r * .34, y + r * .34); }
      ctx.stroke(); ctx.restore();
    }

    const loop = (now) => { raf = 0; if (!vis) return; draw(((now - t0) / 1000 * 1.6) % D); raf = requestAnimationFrame(loop); };
    img.onload = () => { ready = true; size(); if (still != null) { draw(still); if (opt.onReady) opt.onReady(); } };
    if (still != null) { size(); return; }
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver((es) => {
      vis = es[0].isIntersecting;
      if (vis) { t0 = performance.now(); if (!raf && ready) raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf), raf = 0;
    }).observe(cv);
    img.addEventListener("load", () => { if (vis && !raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } });
    size();
  }
  window.PpeDemo = { mount };
  document.querySelectorAll("canvas.pp").forEach((c) => mount(c));
})();
