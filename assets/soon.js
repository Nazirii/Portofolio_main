/* Pressing a card shows "Coming soon!" for now. The full project page (album.js + album.css) is only commented out
   in porto.html: put those two lines back and remove this script to restore it. */
(() => {
  const slots = [...document.querySelectorAll("#wkShow .wk-slot")];
  if (!slots.length) return;
  const d = document.createElement("dialog");
  d.className = "soon";
  d.setAttribute("aria-labelledby", "soonTitle");
  d.innerHTML = `<p class="soon__name mono"></p><h2 class="cond" id="soonTitle">Coming soon!</h2><form method="dialog"><button type="submit">Close</button></form>`;
  document.body.append(d);
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });   // a press on the backdrop
  const open = (sl) => { d.querySelector(".soon__name").textContent = sl.querySelector("h3").textContent; d.showModal(); };
  slots.forEach((sl) => {
    sl.tabIndex = 0; sl.setAttribute("role", "button"); sl.setAttribute("aria-label", `Open ${sl.querySelector("h3").textContent}`);
    sl.addEventListener("click", () => open(sl));
    sl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(sl); } });
  });
})();
