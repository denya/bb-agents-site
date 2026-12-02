(() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Frame players: real BB screens shown one after another, with a step bar.
  for (const pl of $$("[data-player]")) {
    const frames = $$("picture", pl);
    const bar = $(".steps", pl);
    let i = 0, timer = 0, live = false, auto = !RM;
    const btns = frames.map((f, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = f.dataset.cap;
      b.addEventListener("click", () => { auto = false; pl.classList.add("paused"); show(k); });
      bar.append(b);
      return b;
    });
    const dur = (k) => +(frames[k].dataset.t || 3000);
    const show = (k) => {
      i = k;
      frames.forEach((f, n) => { f.classList.toggle("on", n === k); });
      btns.forEach((b, n) => {
        b.classList.toggle("on", n === k);
        b.setAttribute("aria-pressed", String(n === k));
      });
      btns[k].style.setProperty("--t", `${dur(k)}ms`);
      // restart the progress line
      btns[k].classList.remove("on"); void btns[k].offsetWidth; btns[k].classList.add("on");
      clearTimeout(timer);
      if (auto && live) timer = setTimeout(() => show((i + 1) % frames.length), dur(k));
    };
    if (RM) pl.classList.add("paused");
    pl.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && auto) { clearTimeout(timer); pl.classList.add("paused"); } });
    pl.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && auto) { pl.classList.remove("paused"); show(i); } });
    show(0);
    new IntersectionObserver(([e]) => {
      live = e.isIntersecting;
      if (live && auto) show(i); else clearTimeout(timer);
    }, { threshold: 0.35 }).observe(pl);
  }

  addEventListener("scroll", () => { $(".top").classList.toggle("scrolled", scrollY > 8); }, { passive: true });

  for (const b of $$("[data-copy]")) b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); b.textContent = "Copied"; } catch { b.textContent = "Select it"; }
    setTimeout(() => { b.textContent = "Copy"; }, 1800);
  });

  // Cmd+K on the page: jump to a section by agent or topic
  const dlg = $("dialog.k");
  if (!dlg) return;
  const inp = $("input", dlg), items = $$("li", dlg);
  let sel = 0;
  const visible = () => items.filter((li) => !li.hidden);
  const mark = () => { visible().forEach((li, k) => { $("a", li).classList.toggle("sel", k === sel); }); };
  const open = () => { inp.value = ""; for (const li of items) li.hidden = false; sel = 0; mark(); dlg.showModal(); inp.focus(); };
  inp.addEventListener("input", () => {
    const q = inp.value.trim().toLowerCase();
    for (const li of items) li.hidden = !!q && !li.textContent.toLowerCase().includes(q) && !(li.dataset.k || "").includes(q);
    sel = 0; mark();
  });
  inp.addEventListener("keydown", (e) => {
    const v = visible();
    if (e.key === "ArrowDown") { sel = Math.min(sel + 1, v.length - 1); mark(); e.preventDefault(); }
    if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); mark(); e.preventDefault(); }
    if (e.key === "Enter" && v[sel]) { e.preventDefault(); $("a", v[sel]).click(); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("a")) dlg.close(); });
  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? dlg.close() : open(); }
  });
  for (const b of $$("[data-openk]")) b.addEventListener("click", open);
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) for (const n of $$(".modk")) n.textContent = "Ctrl";
})();
