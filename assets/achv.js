// Achievements: the cards drift sideways; hover, focus or tap stops them and widens one card. Dragging moves the belt.
(() => {
  const belt = document.querySelector(".ach-belt"), track = belt.querySelector(".ach-track");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const set = [...track.children], N = set.length;
  set.forEach((c) => c.querySelectorAll("img").forEach((i) => i.style.setProperty("--r", i.getAttribute("width") / i.getAttribute("height"))));
  // two more copies, so there is always a card on both sides of the screen
  for (let k = 0; k < 2; k++) set.forEach((c) => { const d = c.cloneNode(true); d.setAttribute("aria-hidden", "true"); d.tabIndex = -1; track.append(d); });
  const cards = [...track.children];
  let x = 0, goal = null, loop = 0, open = null, over = false, drag = null, raf = 0, last = 0, timer = 0;

  function frame(now) {
    const dt = Math.min(50, now - (last || now)); last = now;
    loop = cards[N].offsetLeft - cards[0].offsetLeft;
    if (!x && !open) x = -loop;
    if (goal !== null) { x += (goal - x) * Math.min(1, dt / 130); if (Math.abs(goal - x) < .5) { x = goal; goal = null; } }
    else if (!over && !open && !drag && !still.matches) x -= dt * .045;
    if (!open) { while (x <= -loop * 2) x += loop; while (x > -loop) x -= loop; }   // never jump while a card is being read
    track.style.transform = `translate3d(${x}px, 0, 0)`;
    raf = requestAnimationFrame(frame);
  }
  // open height: on wide screens the prints shrink just enough for all of them to be seen at once
  const measure = (card) => {
    const imgs = [...card.querySelectorAll("img")], shot = card.querySelector(".ach-shots").clientHeight;
    const sum = imgs.reduce((s, i) => s + +i.style.getPropertyValue("--r"), 0), gaps = 8 * (imgs.length - 1);
    const h = innerWidth > 760 ? Math.min(shot, (innerWidth - 56 - gaps) / sum) : shot;
    return { h, width: h * sum + gaps + 24, closed: shot * Math.min(1.15, Math.max(.707, imgs[0].style.getPropertyValue("--r"))) };
  };
  function show(card) {
    if (open === card) return;
    // a card before this one is about to close, which pulls this one to the left
    const shrink = card && open && (open.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING)
      ? open.querySelector(".ach-shots").offsetWidth - measure(open).closed : 0;
    open?.classList.remove("is-open");
    open = card; goal = null;
    if (!card) return;
    const m = measure(card), left = card.getBoundingClientRect().left - shrink, pad = 16;
    card.style.setProperty("--h", m.h + "px");
    card.classList.add("is-open");
    goal = x + Math.max(pad - left, Math.min(0, innerWidth - pad - left - m.width));   // bring the whole card on screen
    setTimeout(() => {   // settle once more on the real size, after it has finished widening
      if (open !== card || drag) return;
      const r = card.getBoundingClientRect();
      goal = x + Math.max(pad - r.left, Math.min(0, innerWidth - pad - r.right));
    }, 650);
  }

  cards.forEach((card) => {
    card.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !drag) { clearTimeout(timer); timer = setTimeout(() => show(card), 130); } });
    card.addEventListener("focus", () => { if (card.matches(":focus-visible")) show(card); });
  });
  belt.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") over = true; });
  belt.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { over = false; clearTimeout(timer); show(null); } });
  belt.addEventListener("pointerdown", (e) => { drag = { at: e.clientX, x, moved: false, card: e.target.closest(".ach-card") }; });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const d = e.clientX - drag.at;
    if (!drag.moved && Math.abs(d) < 6) return;
    drag.moved = true; goal = null; clearTimeout(timer); belt.classList.add("is-drag");
    x = drag.x + d;
  });
  addEventListener("pointerup", (e) => {
    if (drag && !drag.moved && e.pointerType !== "mouse") show(drag.card === open ? null : drag.card);
    drag = null; belt.classList.remove("is-drag");
  });
  addEventListener("pointercancel", () => { drag = null; belt.classList.remove("is-drag"); });

  // the prints stay unloaded until the section is near, then all come at once, so none pops in while the belt moves
  new IntersectionObserver(([en], io) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    track.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
  }, { rootMargin: "150% 0px" }).observe(document.getElementById("results"));

  // only move while the belt is on screen
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    else if (!en.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; show(null); }
  }).observe(belt);
})();
