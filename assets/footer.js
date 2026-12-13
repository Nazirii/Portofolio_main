// footer: split the headline into letters, and let the characters' eyes follow the pointer
(() => {
  const foot = document.getElementById("contact"), big = foot.querySelector(".foot__big"), pals = [...foot.querySelectorAll(".pal")];
  big.setAttribute("aria-label", "Keep it running.");
  let n = 0;
  const split = (node) => [...node.childNodes].forEach((child) => {
    if (child.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const letter of child.textContent) {
        if (letter === " ") { frag.append(" "); continue; }
        const span = document.createElement("span");
        span.className = "ch"; span.textContent = letter; span.setAttribute("aria-hidden", "true"); span.style.setProperty("--i", n++);
        span.addEventListener("pointerenter", () => span.classList.add("hop"));
        span.addEventListener("animationend", () => span.classList.remove("hop"));
        frag.append(span);
      }
      child.replaceWith(frag);
    } else if (child.nodeName !== "BR" && child.nodeName !== "WBR") split(child);
  });
  split(big);
  const mail = foot.querySelector(".foot__mail");
  mail.setAttribute("aria-label", "Email naziri.work@gmail.com");
  n = 0; split(mail);
  const copy = document.getElementById("copyMail");
  copy.addEventListener("click", () => {
    const done = (text) => { copy.textContent = text; setTimeout(() => { copy.textContent = "Copy email"; }, 1800); };
    navigator.clipboard?.writeText("naziri.work@gmail.com").then(() => done("Copied!"), () => done("Press Ctrl+C")) ?? done("naziri.work@gmail.com");
  });
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }).observe(foot);
  new IntersectionObserver(([e]) => { big.classList.toggle("in", e.isIntersecting); }, { threshold: .9 }).observe(big);
  let raf = 0, px = 0, py = 0;
  const look = () => {
    raf = 0;
    for (const eye of foot.querySelectorAll(".pal i")) {
      const r = eye.getBoundingClientRect(), a = Math.atan2(py - r.top - r.height / 2, px - r.left - r.width / 2);
      eye.style.setProperty("--ex", Math.cos(a) * r.width * .18 + "px"); eye.style.setProperty("--ey", Math.sin(a) * r.width * .18 + "px");
    }
  };
  addEventListener("pointermove", (e) => { if (!visible) return; px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(look); }, { passive: true });
  pals.forEach((pal) => {
    pal.addEventListener("click", () => pal.classList.add("boing"));
    pal.addEventListener("animationend", (e) => { if (e.animationName === "pal-boing") pal.classList.remove("boing"); });
  });
})();
