/* Satria Data card: one e-waste photo is detected (SAM 3 box), then dropped into a map of 1,901 e-waste pictures
   that were clustered without labels (SigLIP 2 embeddings, t-SNE, k-means). Every picture is on screen: the camera pulls
   back from the hero to a wall of all of them, they fly into their ten islands, and it dives into the hero's island.
   Data: assets/work/satria/map.js (window.SAT_MAP). Illustration, see design/ml-pop/README.md. */
(() => {
  const M = window.SAT_MAP;
  if (!M) return;
  const COL = ["#4f8bff", "#ff7a45", "#1fc9a0", "#ffb020", "#b57bff", "#ff5b8a", "#7bd96b", "#4fd1ff", "#e3e04a", "#ff9d9d"];
  const BOX = [0.193, 0.153, 0.587, 0.627];                  // SAM 3 box for the phone photo, fraction of the picture
  const T = 15, Z = 3.6, AT = 48, AC = 44;                // AT/AC: tile size and columns of atlas.webp
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const eo = (x) => 1 - Math.pow(1 - x, 3), eio = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  const hc = M.pts[M.hero][2];                              // the hero photo's cluster
  const byC = COL.map((_, c) => []);
  M.pts.forEach((p, i) => byC[p[2]].push(i));
  const N = M.pts.length, rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const order = [...Array(N).keys()].sort((a, b) => rnd(a) - rnd(b));
  const slotOf = new Int32Array(N); order.forEach((i, k) => (slotOf[i] = k));
  // islands for display: each cluster a round disc (sunflower spiral, nearest to its centre first), discs pushed apart
  const rank = new Int32Array(M.pts.length);
  byC.forEach((ids, c) => ids.slice().sort((a, b) => Math.hypot(M.pts[a][0] - M.cl[c].x, M.pts[a][1] - M.cl[c].y) - Math.hypot(M.pts[b][0] - M.cl[c].x, M.pts[b][1] - M.cl[c].y)).forEach((i, k) => (rank[i] = k)));
  function islands(R) {
    const rad = byC.map((ids) => Math.sqrt(ids.length)), C = M.cl.map((c) => [R.x + c.x * R.w, R.y + c.y * R.h]);
    let step = Math.sqrt(R.w * R.h * .52 / (Math.PI * M.pts.length));         // spacing that fills about half of the area
    for (let it = 0; it < 400; it++) {
      for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) {
        const dx = C[b][0] - C[a][0], dy = C[b][1] - C[a][1], d = Math.hypot(dx, dy) || 1, need = (rad[a] + rad[b]) * step * 1.08;
        if (d < need) { const m = (need - d) / d * .25; C[a][0] -= dx * m; C[a][1] -= dy * m; C[b][0] += dx * m; C[b][1] += dy * m; }
      }
      C.forEach((c, i) => { const r = rad[i] * step; c[0] = clamp(c[0], R.x + r, R.x + R.w - r); c[1] = clamp(c[1], R.y + r, R.y + R.h - r); });
      if (it > 200) step *= .9995;
    }
    return { C, step };
  }
  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const base = document.currentScript ? document.currentScript.src.replace(/satria-map\.js.*$/, "") : "assets/";
  const imgs = (window.nearBuilds || Promise.resolve()).then(() => Promise.all([load(base + "work/satria/hero.webp"), load(base + "work/satria/atlas.webp")]));

  function mount(cv, opt = {}) {
    const ctx = cv.getContext("2d"), pad = opt.pad || [.03, .13, .03, .2];
    let layout = null, w = 0, h = 0, u = 1, dpr = 1, hero = null, atlas = null, raf = 0, t0 = 0, vis = false;
    const size = () => {
      dpr = Math.min(1.5, devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight; u = Math.min(h / 270, w / 440);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      if (hero) frame(still ?? ((performance.now() - t0) / 1000 * 1.6) % T);
    };
    const still = opt.at ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? 13.4 : null);
    let mini = null;                                             // 16 px copy of the atlas for pictures drawn small
    const tile = (i, x, y, S) => {
      if (S * dpr > 18) return ctx.drawImage(atlas, (i % AC) * AT, Math.floor(i / AC) * AT, AT, AT, x - S / 2, y - S / 2, S, S);
      if (!mini) { mini = document.createElement("canvas"); mini.width = AC * 16; mini.height = Math.ceil(N / AC) * 16; mini.getContext("2d").drawImage(atlas, 0, 0, mini.width, mini.height); }
      ctx.drawImage(mini, (i % AC) * 16, Math.floor(i / AC) * 16, 16, 16, x - S / 2, y - S / 2, S, S);
    };
    const off = (cw, ch, k) => { const o = document.createElement("canvas"); o.width = Math.max(1, Math.round(cw * k)); o.height = Math.max(1, Math.round(ch * k)); const x = o.getContext("2d"); x.scale(k, k); return [o, x]; };
    function prerender(L, g, cell, spot) {
      const [wall, wx] = off(w, h, dpr);
      for (let i = 0; i < N; i++) { const q = cell(i), S = g * .94; wx.drawImage(atlas, (i % AC) * AT, Math.floor(i / AC) * AT, AT, AT, q[0] - S / 2, q[1] - S / 2, S, S); }
      const S = L.step * 2.1, discs = byC.map((ids, c) => {
        const half = Math.sqrt(ids.length) * L.step + S, [o, x] = off(half * 2, half * 2, dpr * 1.25), at = (i) => { const q = spot(i); return [q[0] - L.C[c][0] + half, q[1] - L.C[c][1] + half]; };
        x.fillStyle = COL[c]; x.beginPath(); for (const i of ids) { const q = at(i), e = S + 2 * u; x.rect(q[0] - e / 2, q[1] - e / 2, e, e); } x.fill();
        for (const i of ids) if (i !== M.hero) { const q = at(i); x.drawImage(atlas, (i % AC) * AT, Math.floor(i / AC) * AT, AT, AT, q[0] - S / 2, q[1] - S / 2, S, S); }
        return { o, half };
      });
      return { wall, discs };
    }
    function frame(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0f1316"; ctx.fillRect(0, 0, w, h);
      const R = { x: w * pad[0], y: h * pad[1], w: w * (1 - pad[0] - pad[2]), h: h * (1 - pad[1] - pad[3]) };
      const mp = (p) => [R.x + p[0] * R.w, R.y + p[1] * R.h];                  // a point on the finished map
      const fade = 1 - seg(t, T - .8, T - .1);
      const key = w + "x" + h; if (!layout || layout.key !== key) layout = { key, ...islands(R) };
      const { C, step: gap } = layout;
      const spot = (i) => { const c = M.pts[i][2], k = rank[i], r = gap * Math.sqrt(k + .3), a = k * 2.39996; return i === M.hero ? C[c] : [C[c][0] + r * Math.cos(a), C[c][1] + r * Math.sin(a)]; };
      // the wall: every picture in one grid that fills the card, the hero's square in the middle
      const cols = Math.ceil(Math.sqrt(N * w / h)), rows = Math.ceil(N / cols), g = Math.max(w / cols, h / rows);
      const gx = (w - cols * g) / 2, gy = (h - rows * g) / 2;
      const hk = Math.floor(rows / 2) * cols + Math.floor(cols / 2), swap = order[hk];
      const cell = (i) => { const k = i === M.hero ? hk : i === swap ? slotOf[M.hero] : slotOf[i]; return [gx + (k % cols + .5) * g, gy + (Math.floor(k / cols) + .5) * g]; };
      const hg = cell(M.hero);

      // camera 1: from close on the hero's square back to the whole wall
      const back = eio(seg(t, 2.4, 4.6)), z1 = Math.pow(h * .42 / g, 1 - back);
      const wx = lerp(hg[0], w / 2, back), wy = lerp(hg[1], h / 2, back);
      const onWall = (q) => [(q[0] - wx) * z1 + w / 2, (q[1] - wy) * z1 + lerp(h * .43, h / 2, back)];
      // camera 2: dive into the hero's island, then pull out again
      const hcen = C[hc], mid = [w / 2, h / 2];
      const zf = eio(seg(t, 7.4, 8.9)) * (1 - eio(seg(t, 10.6, 11.9))), z = 1 + zf * (Z - 1);
      const cx = lerp(mid[0], hcen[0], zf), cy = lerp(mid[1], hcen[1], zf);
      const onMap = (q) => [(q[0] - cx) * z + w / 2, (q[1] - cy) * z + h / 2];

      // pictures
      if (!layout.pre) layout.pre = prerender(layout, g, cell, spot);
      const pre = layout.pre, flying = seg(t, 5.0, 7.2);
      if (t > 2.3 && flying === 0 && z1 < 2.4) {                 // the whole wall as one picture
        const o = onWall([0, 0]); ctx.globalAlpha = fade * seg(t, 2.3, 2.8); ctx.drawImage(pre.wall, o[0], o[1], w * z1, h * z1); ctx.globalAlpha = fade;
      } else if (flying === 1) {                                 // islands: ten pictures, the hero's one tile by tile while zoomed
        for (let c = 0; c < COL.length; c++) {
          if (c === hc && zf > .02) continue;
          const d = pre.discs[c], q = onMap(C[c]); ctx.globalAlpha = fade * (c === hc ? 1 : 1 - .72 * zf); ctx.drawImage(d.o, q[0] - d.half * z, q[1] - d.half * z, d.half * 2 * z, d.half * 2 * z);
        }
        ctx.globalAlpha = fade;
      }
      if (t > 2.3 && !(flying === 0 && z1 < 2.4)) {
        const only = flying === 1;
        const fly = seg(t, 5.0, 7.2), frames = [], tint = eo(seg(t, 6.2, 7.2));
        for (const i of only ? (zf > .02 ? byC[hc] : []) : order) {
          const q = spot(i), d = rnd(i + 7) * .45, k = eio(clamp((fly - d) / .55)), a = onWall(cell(i)), b = onMap(q);
          const S = lerp(g * z1 * .94, gap * 2.1 * Math.pow(z, .97), k);
          const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 26 * u * (rnd(i + 3) - .5) * 2;
          if (x < -S || x > w + S || y < -S || y > h + S) continue;
          frames.push(i, x, y, S);
        }
        const appear = seg(t, 2.3, 2.8);
        // a coloured edge behind each picture once it has found its island
        if (tint > 0) for (let c = 0; c < COL.length; c++) {
          ctx.globalAlpha = fade * tint * (c === hc ? 1 : 1 - .8 * zf); ctx.fillStyle = COL[c]; ctx.beginPath();
          for (let n = 0; n < frames.length; n += 4) { const i = frames[n]; if (M.pts[i][2] !== c) continue; const S = frames[n + 3] + 2 * u * Math.sqrt(z); ctx.rect(frames[n + 1] - S / 2, frames[n + 2] - S / 2, S, S); }
          ctx.fill();
        }
        for (let n = 0; n < frames.length; n += 4) {
          const i = frames[n];
          ctx.globalAlpha = fade * appear * (M.pts[i][2] === hc ? 1 : 1 - .72 * zf);
          tile(i, frames[n + 1], frames[n + 2], frames[n + 3]);
        }
        ctx.globalAlpha = fade;
        // the hero's picture keeps an orange ring so it can be followed
        const hb = onMap(spot(M.hero)), ha = onWall(hg), k = eio(clamp((fly - rnd(M.hero + 7) * .45) / .55));
        const hx = lerp(ha[0], hb[0], k), hy = lerp(ha[1], hb[1], k), HS = lerp(g * z1, 9 * u * Math.pow(z, .92), k);
        if (t > 3) { tile(M.hero, hx, hy, HS * 1.15); ctx.strokeStyle = "#ff5b1f"; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(hx, hy, Math.max(7 * u, HS * .95) * (1 + .15 * Math.sin(t * 6)), 0, 7); ctx.stroke(); }
      }

      // 1 detect: the photo, a scan line, then the SAM 3 box; it then shrinks into its square on the wall
      const shrink = eio(seg(t, 2.2, 3.0));
      if (shrink < 1) {
        const S0 = h * .52, target = onWall(hg), S = lerp(S0, g * z1, shrink), k = eo(seg(t, 0, .5));
        ctx.save(); ctx.globalAlpha = fade * k;
        ctx.translate(lerp(w / 2, target[0], shrink), lerp(h * .43, target[1], shrink));
        ctx.shadowColor = "rgb(0 0 0 / .55)"; ctx.shadowBlur = 24 * u; ctx.shadowOffsetY = 8 * u;
        ctx.fillStyle = "#fff"; ctx.fillRect(-S / 2 - 2 * u, -S / 2 - 2 * u, S + 4 * u, S + 4 * u); ctx.shadowColor = "transparent";
        ctx.drawImage(hero, -S / 2, -S / 2, S, S);
        const sw = seg(t, .35, 1.1);
        if (sw > 0 && sw < 1) { ctx.fillStyle = "#ff5b1f"; ctx.shadowColor = "#ff5b1f"; ctx.shadowBlur = 14 * u; ctx.fillRect(-S / 2 + sw * S, -S / 2, 2 * u, S); ctx.shadowBlur = 0; }
        const bx = seg(t, 1.0, 1.5) * (1 - seg(t, 2.1, 2.4));
        if (bx > 0) {
          const bb = [-S / 2 + BOX[0] * S, -S / 2 + BOX[1] * S, BOX[2] * S, BOX[3] * S], gr = (1 - eo(bx)) * 10 * u;
          ctx.globalAlpha *= clamp(bx * 2); ctx.strokeStyle = COL[0]; ctx.lineWidth = 2.4 * u;
          ctx.strokeRect(bb[0] - gr, bb[1] - gr, bb[2] + gr * 2, bb[3] + gr * 2);
          ctx.fillStyle = COL[0]; ctx.font = `700 ${10 * u}px "Archivo", system-ui, sans-serif`;
          const lab = "ELECTRONIC", lw = ctx.measureText(lab).width + 10 * u;
          ctx.fillRect(bb[0] - gr - 1.2 * u, bb[1] - gr - 15 * u, lw, 15 * u);
          ctx.fillStyle = "#0e1417"; ctx.textBaseline = "middle"; ctx.fillText(lab, bb[0] - gr + 4 * u, bb[1] - gr - 7.5 * u);
        }
        ctx.restore();
      }

      // the count, while the wall opens up
      const cnt = seg(t, 2.8, 3.2) * (1 - seg(t, 5.0, 5.5));
      if (cnt > 0) {
        const n = Math.round(lerp(1, N, eo(seg(t, 2.8, 4.6)))).toLocaleString("en-US"), x = w / 2, y = h / 2;
        ctx.save(); ctx.globalAlpha = fade * cnt; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = "rgb(10 13 16 / .82)"; ctx.beginPath(); ctx.roundRect(x - 86 * u, y - 30 * u, 172 * u, 58 * u, 10 * u); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = `800 ${28 * u}px "Archivo", system-ui, sans-serif`; ctx.fillText(n, x, y - 7 * u);
        ctx.fillStyle = "rgb(255 255 255 / .7)"; ctx.font = `600 ${9.5 * u}px "Archivo", system-ui, sans-serif`; ctx.fillText("pictures, no labels", x, y + 16 * u);
        ctx.restore();
      }

      // names: the hero's island first, the rest as the camera pulls back
      ctx.font = `700 ${10 * u}px "Archivo", system-ui, sans-serif`; ctx.textBaseline = "middle";
      M.cl.forEach((c, i) => {
        const isH = i === hc;
        const on = isH ? eo(seg(t, 8.3, 8.8)) : eo(seg(t, 11.6 + ((i * 3) % 10) * .09, 12.1 + ((i * 3) % 10) * .09));
        const s = onMap(C[i]);
        if (on <= .01 || s[0] < 0 || s[0] > w || s[1] < 0 || s[1] > h) return;
        const big = isH && zf > .5, txt = big ? `${c.name} · ${c.n} pictures` : c.name, tw = ctx.measureText(txt).width + 14 * u;
        const lx = clamp(s[0] - tw / 2, 4 * u, w - tw - 4 * u), ly = big ? h * .2 : Math.min(h - 10 * u, s[1] + Math.sqrt(byC[i].length) * gap * z - 3 * u);
        ctx.globalAlpha = fade * on; ctx.fillStyle = "rgb(10 13 16 / .9)"; ctx.fillRect(lx, ly - 9 * u, tw, 18 * u);
        ctx.fillStyle = COL[i]; ctx.fillRect(lx, ly - 9 * u, 3 * u, 18 * u);
        ctx.fillStyle = "#fff"; ctx.fillText(txt, lx + 8 * u, ly);
      });
      ctx.globalAlpha = fade;

      // step ticks (top right) and a one-line caption
      const step = t < 2.4 ? 0 : t < 5.0 ? 1 : t < 7.4 ? 2 : 3, names = ["Detect", "Embed", "Cluster", "Read"];
      ctx.font = `500 ${7.5 * u}px "Geist Mono", ui-monospace, monospace`; ctx.textBaseline = "alphabetic";
      const tw0 = w * .42, x0 = w - tw0 - 12 * u;
      if (!opt.noSteps) { const sh = ctx.createLinearGradient(0, 0, 0, 34 * u); sh.addColorStop(0, "rgb(10 13 16 / .85)"); sh.addColorStop(1, "rgb(10 13 16 / 0)"); ctx.fillStyle = sh; ctx.fillRect(0, 0, w, 34 * u); }
      if (!opt.noSteps) names.forEach((n, i) => {
        const sx = x0 + i * (tw0 / 4);
        ctx.fillStyle = i === step ? "#ff5b1f" : "rgb(255 255 255 / .35)"; ctx.fillRect(sx, 11 * u, tw0 / 4 - 4 * u, 2 * u);
        ctx.fillStyle = i === step ? "#ff5b1f" : "rgb(255 255 255 / .6)"; ctx.fillText(n.toUpperCase(), sx, 11 * u + 11 * u);
      });
      ctx.globalAlpha = 1;
    }

    const loop = (now) => { raf = 0; if (!vis) return; frame(((now - t0) / 1000 * 1.6) % T); raf = requestAnimationFrame(loop); };
    imgs.then(([hi, at]) => {
      hero = hi; atlas = at; if (!hero || !atlas) return;
      size();
      if (opt.onReady) opt.onReady(frame, () => { w = cv.clientWidth; h = cv.clientHeight; u = Math.min(h / 270, w / 440); });
      if (still != null) return;
      new ResizeObserver(size).observe(cv);
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis && !raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } }).observe(cv);
    });
  }
  window.SatMap = { mount };
  document.querySelectorAll("canvas.cl").forEach((c) => mount(c));
})();
