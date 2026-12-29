(() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const press = (buttons, on) => { for (const b of buttons) b.setAttribute("aria-pressed", String(b === on)); };

  // Films play muted while they are on screen. Without motion or on a data saver, only when asked.
  const quiet = RM || navigator.connection?.saveData;
  for (const box of $$("[data-film]")) {
    const v = $("video", box), play = $("[data-play]", box), sound = $("[data-sound]", box);
    let want = !quiet;
    v.controls = false;
    $(".ctl", box).hidden = false;
    const label = () => { play.textContent = v.paused ? "Play" : "Pause"; };
    const start = () => v.play().catch(label);
    v.addEventListener("play", label);
    v.addEventListener("pause", label);
    label();
    play.addEventListener("click", () => { want = v.paused; if (want) start(); else v.pause(); });
    sound?.addEventListener("click", () => {
      v.muted = !v.muted;
      sound.setAttribute("aria-pressed", String(!v.muted));
      sound.textContent = v.muted ? "Play with sound" : "Sound off";
      if (!v.muted) { v.currentTime = 0; want = true; start(); }
    });
    let seen = false;
    const sync = () => { if (!seen) v.pause(); else if (want && !document.hidden) start(); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.3 }).observe(box);
    document.addEventListener("visibilitychange", sync); // browsers pause a muted film in a hidden tab
  }

  // The chat: rows wait for a reply, then the answer comes. The page holds the finished chat, so it reads the same without this script.
  const chats = $$(".chat");
  let timers = [];
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const settle = (row) => { row.classList.remove("busy"); const st = $(".st", row); st.textContent = st.dataset.done; };
  const finish = (chat) => {
    $$(".x", chat).forEach(settle);
    $(".ans", chat).classList.remove("wait");
    $(".doit", chat).hidden = !!$(".started", chat).childElementCount;
  };
  const run = (chat) => {
    stop();
    $(".started", chat).replaceChildren();
    if (RM) { finish(chat); return; }
    const rows = $$(".x", chat), end = 1000 + 650 * rows.length;
    $(".doit", chat).hidden = true;
    $(".ans", chat).classList.add("wait");
    rows.forEach((row, k) => {
      row.classList.add("busy");
      row.open = false;
      $(".st", row).textContent = "Working";
      timers.push(setTimeout(settle, 1000 + 650 * ((k + 1) % rows.length), row));
    });
    timers.push(setTimeout(finish, end, chat));
    timers.push(setTimeout(() => { if (!rows.some((r) => r.open)) rows[0].open = true; }, end + 500));
  };
  const show = (chat) => {
    for (const c of chats) c.hidden = c !== chat;
    const tabs = $$("[data-panel]");
    press(tabs, tabs.find((b) => chat.id === `p-${b.dataset.panel}`));
  };
  if (chats.length) {
    let played = false;
    $("#explore .seg").hidden = false;
    for (const b of $$("[data-panel]")) b.addEventListener("click", () => { played = true; const c = $(`#p-${b.dataset.panel}`); show(c); run(c); });
    for (const c of chats) {
      finish(c);
      $(".doit", c).addEventListener("click", () => {
        const work = el("div", "work"), text = el("div", "", $(".started", c).dataset.work);
        text.append(el("small", "", "Running in the background"));
        work.append(el("i"), text);
        $(".started", c).append(el("p", "you", "Do it"), work);
        $(".doit", c).hidden = true;
      });
    }
    show(chats[0]);
    // A link to an agent or an exchange opens it, in the right team.
    const jump = () => {
      const to = /^#[xp]-[a-z]+$/.test(location.hash) && $(location.hash);
      if (!to) return;
      const chat = to.closest(".chat");
      played = true;
      stop(); show(chat); finish(chat);
      if (to !== chat) to.open = true;
      to.scrollIntoView();
      if (to !== chat) $("summary", to).focus({ preventScroll: true });
    };
    addEventListener("hashchange", jump);
    document.addEventListener("click", (e) => { if (location.hash && e.target.closest("a")?.getAttribute("href") === location.hash) jump(); });
    jump();
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!played) run(chats[0]);
    }, { threshold: 0.3 }).observe($(".demo"));
  }

  // The team request: roles and models in, one message to Floquet out.
  const pick = $(".pick");
  if (pick) {
    const list = $(".roles", pick), out = $("#team-prompt"), models = list.dataset.models.split("|");
    // name, job, model, chosen
    const TEAMS = {
      product: [["CTO", "architecture and what ships when", 0, true], ["CPO", "what goes into each release", 1, true], ["Product Manager", "release notes and the store page", 2, false], ["Code Architect", "estimates and code reviews", 4, true], ["UX Designer", "screens, checked on a phone", 1, true]],
      personal: [["Money", "budget, bills and subscriptions", 1, true], ["Family", "trips, school and birthdays", 2, true], ["Home", "repairs, energy and suppliers", 4, true], ["Health", "appointments and training", 1, false], ["Groceries", "menus and the weekly shop", 2, false]],
    };
    let team = "product";
    const write = (changed) => {
      const parts = $$("li", list).flatMap((li, k) => {
        if (!$("input", li).checked) return [];
        const [name, job] = TEAMS[team][k];
        return [el(k === changed ? "mark" : "span", "", `${name}: ${job}, on ${$("select", li).value}.`), " "];
      });
      if (parts.length) out.replaceChildren(`Make me a ${team} team. `, ...parts, "Let them ask each other before they ask me. Show me the plan before you create anything.");
      else out.textContent = "Choose at least one agent.";
      $('[data-copy="#team-prompt"]').disabled = !parts.length;
    };
    const fill = () => {
      list.replaceChildren(...TEAMS[team].map(([name, job, model, on], k) => {
        const li = el("li"), label = el("label"), box = el("input"), text = el("span"), sel = el("select");
        box.type = "checkbox";
        box.checked = on;
        text.append(el("b", "", name), el("small", "", job));
        label.append(box, text);
        sel.append(...models.map((m) => new Option(m)));
        sel.selectedIndex = model;
        sel.disabled = !on;
        sel.setAttribute("aria-label", `Model for ${name}`);
        box.addEventListener("change", () => { sel.disabled = !box.checked; write(k); });
        sel.addEventListener("change", () => write(k));
        li.append(label, sel);
        return li;
      }));
      write();
    };
    const presets = $$("[data-preset]", pick);
    for (const b of presets) b.addEventListener("click", () => { team = b.dataset.preset; press(presets, b); fill(); });
    pick.addEventListener("submit", (e) => e.preventDefault());
    fill();
    pick.hidden = false;
  }

  addEventListener("scroll", () => { $(".top").classList.toggle("scrolled", scrollY > 8); }, { passive: true });

  for (const b of $$("[data-copy]")) {
    const label = $("small", b) || b, was = label.textContent;
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); label.textContent = "Copied"; } catch { label.textContent = "Select the text"; }
      setTimeout(() => { label.textContent = was; }, 1800);
    });
  }

  // Cmd+K on the page: jump to an agent, an exchange or a section, or copy a command
  const dlg = $("dialog.k");
  if (!dlg) return;
  const inp = $("input", dlg), items = $$("li", dlg), none = $(".none", dlg);
  let sel = 0;
  const visible = () => items.filter((li) => !li.hidden);
  const mark = () => {
    visible().forEach((li, k) => {
      $("a", li).classList.toggle("sel", k === sel);
      if (k === sel) li.scrollIntoView({ block: "nearest" });
    });
  };
  const filter = () => {
    const q = inp.value.trim().toLowerCase();
    for (const li of items) li.hidden = !!q && !li.textContent.toLowerCase().includes(q) && !li.dataset.k.includes(q);
    none.hidden = visible().length > 0;
    sel = 0;
    mark();
  };
  const open = () => { inp.value = ""; dlg.showModal(); filter(); inp.focus(); };
  inp.addEventListener("input", filter);
  inp.addEventListener("keydown", (e) => {
    const v = visible();
    if (e.key === "ArrowDown") { sel = Math.min(sel + 1, v.length - 1); mark(); e.preventDefault(); }
    if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); mark(); e.preventDefault(); }
    if (e.key === "Enter" && v[sel]) { e.preventDefault(); $("a", v[sel]).click(); }
  });
  dlg.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a?.dataset.copy) { e.preventDefault(); setTimeout(() => dlg.close(), 900); } else if (a || e.target === dlg) dlg.close();
  });
  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? dlg.close() : open(); }
  });
  for (const b of $$("[data-openk]")) b.addEventListener("click", open);
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) for (const n of $$(".modk")) n.textContent = "Ctrl";
})();
