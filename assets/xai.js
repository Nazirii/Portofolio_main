/* Exportise AI card: a marketplace page -> its reviews are picked up -> entities and sentiment per sentence ->
   rows in the database -> the report is pulled into a chat answer. Follows github.com/Nazirii/GDGOC_BE.
   Review texts and counts: Amazon Reviews 2023 (McAuley Lab), sun-hat reviews from a slice of Amazon_Fashion.
   The page is a generic mock-up and the chat reply is written for the cover. See design/ml-pop/README.md */
(() => {
  const D = 28.5, SCENES = [0, 7, 13.5, 19.5];
  const base = document.currentScript ? document.currentScript.src.replace(/xai\.js.*$/, "") : "assets/";
  const Q = "What do buyers say about sun hats?";
  const A = "In 53 sun-hat reviews, material and brim come up most. Brim: 23 mentions, 21 of them in 4–5 star reviews. Watch the lining: one buyer found flannel too hot.";
  const e = (type, text) => `<mark class="x-${type}" data-l="${type}">${text}</mark>`;
  const REV = [
    { stars: 5, title: "Great hat", full: "This hat feels really good quality I’m impressed. It’s a perfect size offers great sun protection and it’s not huge like the other ones. I really like the color too.",
      one: `It’s a ${e("size", "perfect size")} offers great ${e("use", "sun protection")} and it’s not huge like the other ones.`, pos: true },
    { stars: 4, title: "Didn't keep it ...", full: "I sent it back just because its brim was too wide for me; even with the front folded up, there was just too much brim. Otherwise a good quality sun hat.",
      one: `I sent it back just because its ${e("feature", "brim")} was ${e("size", "too wide")} for me.`, pos: false },
    { stars: 2, title: "Sunhat", full: "Cute sun hat, but lined with flannel material which will be to hot in the sun. I didn't not realize in description it was flannel. I would not recommend.",
      one: `Cute sun hat, but lined with ${e("material", "flannel material")} which will be to hot in the sun.`, pos: false },
  ];
  const stars = (n) => `<span class="x-stars">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;
  const ROWS = [["perfect size offers great sun protection…", "—", "—", "perfect size", "sun protection", 1], ["its brim was too wide for me", "—", "brim", "too wide", "—", 0], ["lined with flannel material…", "flannel", "—", "—", "—", 0]];
  const INS = [["material", 29, 24], ["brim", 23, 21], ["fit", 22, 17], ["sun protection", 17, 16]];
  const html = () => `
  <div class="x-stage">
    <ol class="x-steps"><li>Scrape reviews</li><li>Read each sentence</li><li>Save to database</li><li>Answer in chat</li></ol>
    <div class="x-win">
      <div class="x-bar"><i></i><i></i><i></i><span>marketplace.example / sun-hats</span></div>
      <div class="x-prod"><img src="${base}work/exportiseai/hat.webp" alt="" /><h4>Straw Sun Hat</h4><p>${stars(4)} 4.4 · 53 reviews</p></div>
      <b class="x-h">Customer reviews</b>
    </div>
    ${REV.map((r, i) => `<div class="x-rev x-rev${i}"><div class="x-top">${stars(r.stars)}<b>${r.title}</b></div><p class="x-full">${r.full}</p><p class="x-one">${r.one}</p><em class="x-sent ${r.pos ? "pos" : "neg"}">${r.pos ? "positive" : "negative"}</em></div>`).join("")}
    <div class="x-db">
      <div class="x-cap"><b>sentences</b><span>PostgreSQL table</span></div>
      <table><thead><tr><th>text</th><th>material</th><th>feature</th><th>size</th><th>use</th><th>sentiment</th></tr></thead>
      <tbody>${ROWS.map((r) => `<tr><td class="x-t">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td class="${r[5] ? "pos" : "neg"}">${r[5] ? "positive" : "negative"}</td></tr>`).join("")}</tbody></table>
      <div class="x-cap x-cap2"><b>insights</b><span>53 sun-hat reviews · mentions, green = in 4–5 star reviews</span></div>
      <ul class="x-ins">${INS.map((r) => `<li><span>${r[0]}</span><i style="--n:${r[1] / 29};--p:${r[2] / r[1]}"><u></u></i><b>${r[1]}</b></li>`).join("")}</ul>
    </div>
    <div class="x-ctx">
      <small>Pulled from the database</small>
      <div><b>Report summary</b>${INS.slice(0, 3).map((r) => `<p>${r[0]}<span>${r[1]} mentions</span></p>`).join("")}</div>
      <div><b>Last 8 messages</b><p>chat history</p></div>
      <small class="x-to">→ sent to Gemini with the question</small>
    </div>
    <div class="x-chat">
      <div class="x-chead"><i></i><b>Exportise assistant</b></div>
      <p class="x-q">${Q}</p>
      <p class="x-a"><span></span></p>
      <div class="x-input">Ask about your product<i>↑</i></div>
    </div>
  </div>`;

  function mount(el, opt = {}) {
    el.innerHTML = html();
    const st = el.firstElementChild, $ = (s) => [...st.querySelectorAll(s)];
    const steps = $(".x-steps li"), revs = $(".x-rev"), marks = $("mark"), sents = $(".x-sent"), rows = $("tbody tr"), ins = $(".x-ins li"), ans = st.querySelector(".x-a span");
    const still = opt.at ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? 26 : null);
    let raf = 0, vis = false, t0 = 0;
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight, narrow = w < 620;
      el.classList.toggle("is-narrow", narrow);
      const sw = narrow ? 440 : 960, sh = narrow ? 560 : 280;
      const left = narrow ? 0 : (opt.x0 ?? (matchMedia("(min-width: 761px)").matches ? .27 : 0)) * w;
      const top = narrow ? 56 : 0, ah = narrow ? h * .74 : h, aw = w - left;
      const s = Math.min(aw / sw, ah / sh);
      st.style.transform = `translate(${left + (aw - sw * s) / 2}px, ${top + (ah - sh * s) / 2}px) scale(${s})`;
    };
    const on = (n, v) => n.classList.toggle("on", v);
    const set = (t) => {
      const sc = SCENES.filter((s) => t >= s).length;
      st.dataset.s = sc;
      steps.forEach((n, i) => on(n, i === sc - 1));
      revs.forEach((n, i) => { on(n, t >= 1.2 + i * .9); on(sents[i], t >= 10.4 + i * .5); });
      marks.forEach((n, i) => on(n, t >= 8.4 + i * .35));
      rows.forEach((n, i) => on(n, t >= 14.3 + i * .45));
      ins.forEach((n, i) => on(n, t >= 16.2 + i * .25));
      on(st.querySelector(".x-ctx"), t >= 20.2);
      on(st.querySelector(".x-q"), t >= 20.8);
      on(st.querySelector(".x-a"), t >= 22);
      ans.textContent = A.slice(0, Math.max(0, Math.floor((t - 22.2) * 80)));
      el.classList.toggle("is-out", t > D - .5);
    };
    fit();
    if (still != null) { el.classList.add("is-still"); set(still); document.fonts.ready.then(() => { fit(); if (opt.onReady) opt.onReady(); }); return; }
    set(0);
    const loop = (now) => { raf = 0; if (!vis) return; set(((now - t0) / 1000 * 2.4) % D); raf = requestAnimationFrame(loop); };
    new ResizeObserver(fit).observe(el);
    new IntersectionObserver((es) => {
      vis = es[0].isIntersecting;
      if (vis) { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: .25 }).observe(el);
  }
  window.Xai = { mount };
  document.querySelectorAll(".xai").forEach((n) => mount(n));
})();
