(() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let acts = 0, decs = 0;
  const pill = $(".counter");
  const show = () => {
    for (const n of $$("[data-n=acts]")) n.textContent = acts;
    for (const n of $$("[data-n=decs]")) n.textContent = decs;
  };

  function demo(el) {
    const steps = $$("[data-at]", el).sort((a, b) => a.dataset.at - b.dataset.at);
    const snap = new Map($$("*", el).map((n) => [n, n.className]));
    const order = new Map($$("[data-order]", el).map((p) => [p, [...p.children]]));
    const typed = $$("[data-type]", el);
    let i = 0, timer = 0, live = false, waiting = null, choice = null;
    const reset = () => {
      for (const [n, c] of snap) n.className = c;
      for (const [p, kids] of order) for (const k of kids) { p.append(k); k.style.transform = ""; }
      for (const t of typed) t.textContent = "";
      i = 0;
    };
    const type = (t) => {
      const full = t.dataset.type;
      if (RM) { t.textContent = full; return; }
      let k = 0;
      const tick = () => { t.textContent = full.slice(0, ++k); if (k < full.length) setTimeout(tick, 38); };
      tick();
    };
    const flip = (node) => {
      const p = node.parentElement, kids = [...p.children];
      const first = new Map(kids.map((k) => [k, k.getBoundingClientRect().top]));
      p.prepend(node);
      if (RM) return;
      for (const k of kids) {
        const d = first.get(k) - k.getBoundingClientRect().top;
        if (!d) continue;
        k.style.transition = "none"; k.style.transform = `translateY(${d}px)`;
        requestAnimationFrame(() => requestAnimationFrame(() => { k.style.transition = "transform .5s cubic-bezier(.2,.7,.2,1)"; k.style.transform = ""; }));
      }
    };
    const exec = (n) => {
      n.classList.add("on");
      if (n.dataset.do) for (const pair of n.dataset.do.split(",")) {
        const [sel, cls] = pair.split("|");
        for (const t of $$(sel, el)) cls[0] === "-" ? t.classList.remove(cls.slice(1)) : t.classList.add(cls);
      }
      if (n.dataset.top) flip($(n.dataset.top, el));
      for (const t of $$("[data-type]", n)) type(t);
      if (n.matches("[data-type]")) type(n);
      if (n.hasAttribute("data-count")) { acts++; show(); }
      if (n.classList.contains("ask")) {
        if (choice !== null) { answer(n, choice, false); return true; }
        waiting = n; return false;
      }
      return true;
    };
    const answer = (n, b, user) => {
      n.classList.add("answered");
      $(".said", n).textContent = "You: " + b.textContent + ". " + (b.dataset.then || "");
      if (user) { decs++; show(); }
    };
    const next = () => {
      clearTimeout(timer);
      if (!live || waiting) return;
      if (i >= steps.length) {
        if (el.dataset.loop === "0" || RM) return;
        timer = setTimeout(() => {
          el.style.transition = "opacity .4s"; el.style.opacity = "0";
          timer = setTimeout(() => { reset(); el.style.opacity = "1"; timer = setTimeout(next, 500); }, 420);
        }, 3600);
        return;
      }
      const n = steps[i++];
      if (!exec(n)) return;
      const gap = i < steps.length ? steps[i].dataset.at - n.dataset.at : 0;
      if (RM) next(); else timer = setTimeout(next, gap);
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".ask button");
      if (!b || !waiting) return;
      choice = b; answer(waiting, b, true); waiting = null; next();
    });
    reset();
    if (RM) { live = true; next(); return; }
    new IntersectionObserver(([e]) => {
      live = e.isIntersecting;
      if (live) timer = setTimeout(next, i ? 300 : 500); else clearTimeout(timer);
    }, { threshold: 0.4 }).observe(el);
  }
  $$("[data-demo]").forEach(demo);

  // header border and the counter pill
  const hero = $(".hero");
  const onScroll = () => {
    $(".top").classList.toggle("scrolled", scrollY > 8);
    pill.classList.toggle("show", hero.getBoundingClientRect().bottom < 0 && $("#tally").getBoundingClientRect().top > innerHeight);
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // copy buttons
  for (const b of $$("[data-copy]")) b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); b.textContent = "Copied"; } catch { b.textContent = "Select it"; }
    setTimeout(() => (b.textContent = "Copy"), 1800);
  });

  // a real Cmd+K on the page: jump to a scene by agent or topic
  const dlg = $("dialog.k"), inp = $("input", dlg), items = $$("li", dlg);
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
