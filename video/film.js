// The cut. seek(t) draws the frame at t seconds; call it with t going forward.
const TALL = location.hash.includes("tall");
const F = TALL
  ? { W: 1080, H: 1350, box: [40, 268, 1000, 960], aw: 660, side: 228, title: 92, ty: 62, sub: 38, sy: 178 }
  : { W: 1920, H: 1080, box: [150, 236, 1620, 776], aw: 880, side: 264, title: 104, ty: 40, sub: 36, sy: 162 };
const [BX, BY, BW, BH] = F.box;
const AH = Math.round((F.aw * BH) / BW), CHAT = F.aw - F.side;
const el = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out = (x) => 1 - (1 - clamp(x)) ** 4;
const io = (x) => { x = clamp(x); return x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2; };
const mix = (a, b, k) => a + (b - a) * k;
const S0 = new Date(2026, 11, 29, 9, 41).getTime();
const QUESTION = "Offline mode: can we ship it in the January release?";
window.DURATION = 27;

Object.assign(el("win").style, { left: `${BX}px`, top: `${BY}px`, width: `${BW}px`, height: `${BH}px` });
Object.assign(el("app").style, { width: `${F.aw}px`, height: `${AH}px` });
Object.assign(el("tag").style, { left: `${BX + 6}px`, top: `${BY + BH + 18}px`, fontSize: TALL ? "26px" : "22px" });
const net = el("net"); net.width = F.W; net.height = F.H; const cx = net.getContext("2d");

// ----- titles: words rise one after another -----
const TITLES = [
  [0, 3.35, "Ask *one agent*"],
  [3.55, 6.75, "It asks *the team*"],
  [6.95, 10.7, TALL ? "Three work *at once*" : "Three agents work *at once*", "Each agent can run on its own model"],
  [10.9, 14.5, "See *who said what*", "Every exchange opens in place"],
  [14.7, 19.15, "*One answer* comes back"],
  [19.35, 22.5, "You *only decide*"],
].map(([a, b, text, sub]) => {
  const d = document.createElement("div"); d.className = "t"; d.style.cssText = `top:${sub ? F.ty - 14 : F.ty + 14}px;font-size:${F.title}px`;
  let em = false; const spans = [];
  for (const part of text.split(/(\*)/)) { if (part === "*") { em = !em; continue; }
    for (const word of part.split(/(?<= )/)) { if (!word) continue; const s = document.createElement("span"); s.textContent = word; const w = em ? document.createElement("em") : d; w.append(s); if (em) d.append(w); spans.push(s); } }
  el("titles").append(d);
  let subEl = null;
  if (sub) { subEl = document.createElement("div"); subEl.className = "s"; subEl.style.cssText = `top:${F.sy - (TALL ? 8 : 6)}px;font-size:${F.sub}px`; subEl.textContent = sub; el("titles").append(subEl); }
  return { a, b, d, spans, subEl };
});
function drawTitles(t) {
  for (const { a, b, d, spans, subEl } of TITLES) {
    const gone = clamp((t - b + 0.22) / 0.22); const on = t >= a - 0.01 && t < b;
    d.style.display = on ? "" : "none"; if (subEl) subEl.style.display = on ? "" : "none"; if (!on) continue;
    d.style.opacity = 1 - gone; d.style.transform = `translateY(${-24 * gone}px)`;
    spans.forEach((s, i) => { const k = a === 0 ? 1 : out((t - a - i * 0.07) / 0.5); s.style.opacity = k; s.style.transform = `translateY(${(1 - k) * 46}px)`; });
    if (subEl) { const k = out((t - a - 0.4) / 0.5); subEl.style.opacity = k * (1 - gone); subEl.style.transform = `translateY(${(1 - k) * 18}px)`; }
  }
}

// ----- the story: what the plugin's screens are told, by time -----
function beat(t) {
  return { asked: t >= 3.3, asks: t < 4.05 ? 0 : t < 4.65 ? 1 : t < 5.25 ? 2 : 3, back: { cpo: t >= 8.5, designer: t >= 9.35, architect: t >= 10.1 }, answered: t >= 14.75, go: t >= 20.75, works: t >= 21.25 };
}
const minutes = (t) => t < 6.9 ? t / 60 : t < 10.2 ? mix(0.12, 9, (t - 6.9) / 3.3) : t < 14.75 ? 9.2 : t < 20.75 ? 10.2 : 11.2 + (t - 21.25) * 0.35;

// ----- camera: [time to arrive by, move length, x, y, width] in the app's own pixels -----
const S = F.side, tight = TALL ? CHAT * 0.98 : 440, bottom = (w) => AH - (w * BH) / BW;
const CAM = [
  [0, 0, S + 4, bottom(tight * 0.96) , tight * 0.96], [2.9, 2.9, S + 4, bottom(tight), tight], [3.9, 0.9, S, bottom(CHAT), CHAT], [6.8, 2.6, S + 6, bottom(CHAT - 14) - 4, CHAT - 14],
  [7.8, 1.0, 0, 0, F.aw], [10.7, 2.6, 8, 0, F.aw - 12], [11.7, 1.0, S + 4, "row", CHAT - 8], [14.6, 2.6, S + 10, "row", CHAT - 22],
  [15.7, 1.0, S, "answer", CHAT - 4], [19.2, 3.2, S + 4, "answer", CHAT - 20], [20.2, 0.9, S, bottom(CHAT), CHAT], [22.6, 2.2, S + 6, bottom(CHAT - 12), CHAT - 12],
];
const camY = (y, w) => { const h = (w * BH) / BW; if (y === "row") return clamp(AH - h - 92, 0, AH - h); if (y === "answer") return clamp(0.75 * (AH - h), 0, AH - h); return clamp(y, 0, AH - h); };
function camera(t) {
  let c = CAM[0];
  for (const k of CAM) { if (t >= k[0]) { c = k; continue; } const s = k[0] - k[1]; if (t <= s) break; const e = k[1] > 1.5 ? (t - s) / k[1] : io((t - s) / k[1]); return [mix(c[2], k[2], e), mix(camY(c[3], c[4]), camY(k[3], k[4]), e), mix(c[4], k[4], e)]; }
  return [c[2], camY(c[3], c[4]), c[4]];
}
let cam = [0, 0, F.aw];
const toFrame = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

// ----- typing through the plugin's own message box -----
function type(text) {
  const box = document.querySelector('#chat textarea'); if (!box || box.value === text) return;
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(box, text); box.dispatchEvent(new Event("input", { bubbles: true }));
}
const typed = (t) => t < 0.45 ? "" : t < 3.3 ? QUESTION.slice(0, Math.floor(clamp((t - 0.45) / 2.2) * QUESTION.length)) : t < 19.75 ? "" : t < 20.75 ? "Do it".slice(0, Math.floor(clamp((t - 19.75) / 0.45) * 5)) : "";

// ----- new rows ease in; the list glides instead of jumping -----
const born = new WeakMap(); let headY = null, lag = 0, lastTop = null, first = true, clicked = new Set();
const scroll = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
function scrollDown(list) { // the film alone moves the list: the chat's own scroll keeping would fight the camera
  if (!Object.hasOwn(list, "scrollTop")) { Object.defineProperty(list, "scrollTop", { get: () => scroll.get.call(list), set() {} }); list.scrollTo = list.scrollBy = () => {}; list.style.overflowAnchor = "none"; }
  scroll.set.call(list, list.scrollHeight);
}
function settle(t, dt) {
  const list = [...document.querySelectorAll("#chat *")].find((n) => /auto|scroll/.test(getComputedStyle(n).overflowY) && n.tagName !== "TEXTAREA" && n.clientHeight > 80);
  if (list) {
    const inner = list.firstElementChild; inner.style.transform = "";
    scrollDown(list);
    if (lastTop !== null) lag += list.scrollTop - lastTop; lastTop = list.scrollTop;
    const head = t > 11.9 && t < 14.6 ? row() : null; // the opened exchange glides to the top of the shot
    if (head) {
      const at = (head.getBoundingClientRect().top - BY) / (BW / cam[2]);
      headY = headY === null ? at + lag : headY + (16 - headY) * (1 - Math.exp(-dt * 7)); lag = headY - at;
    } else { headY = null; lag *= Math.exp(-dt * 9); if (Math.abs(lag) < 0.3) lag = 0; }
    inner.style.transform = lag ? `translateY(${lag}px)` : "";
  }
  for (const n of document.querySelectorAll("#chat [data-entry], #chat .xb-item, #chat .xb-body, #chat [data-work-row]")) {
    if (!born.has(n)) born.set(n, first ? -9 : t);
    const k = out((t - born.get(n)) / 0.45);
    if (n.classList.contains("xb-body")) { n.style.overflow = "hidden"; n.style.maxHeight = k < 1 ? `${k * 260}px` : ""; }
    else n.style.opacity = k < 1 ? k : "";
  }
  first = false;
}
const seen = new WeakMap();
function freeze(t) { for (const a of document.getAnimations()) { if (!seen.has(a)) seen.set(a, t); a.pause(); a.currentTime = (t - seen.get(a)) * 1000; } }

// ----- pointer -----
const sendBtn = () => [...document.querySelectorAll('#chat button')].filter((b) => /send/i.test(b.getAttribute("aria-label") ?? "")).pop();
const row = () => document.querySelector('#chat .xb-item .xb-head');
const CLICKS = [[3.2, sendBtn], [11.95, row], [14.35, row], [20.65, sendBtn]];
let pos = { x: F.W * 0.7, y: F.H * 0.97 };
function pointer(t) {
  const next = CLICKS.find(([c]) => t < c + 0.45); const cur = el("cur"), rip = el("rip");
  let show = 0; rip.style.opacity = 0;
  if (next) {
    const [c, find] = next, target = find(); show = clamp((t - c + 1) / 0.25) * clamp((c + 0.45 - t) / 0.2);
    if (target && t > c - 1) { const p = toFrame(target.getBoundingClientRect()); if (target.className.includes?.("xb-head")) p.x = BX + BW * 0.62; const k = io((t - c + 1) / 0.85); const from = { x: BX + BW * 0.78, y: BY + BH * 1.02 }; pos = { x: mix(from.x, p.x, k), y: mix(from.y, p.y, k) }; }
    if (t >= c) { const k = out((t - c) / 0.4), r = 16 + 60 * k; rip.style.cssText = `left:${pos.x - r}px;top:${pos.y - r}px;width:${2 * r - 8}px;height:${2 * r - 8}px;opacity:${(1 - k) * 0.9}`; }
    const press = 1 - 0.18 * clamp(1 - Math.abs(t - c) / 0.1); cur.style.transform = `translate(${pos.x - 8}px,${pos.y - 4}px) scale(${(TALL ? 1.15 : 1.25) * press})`; cur.style.transformOrigin = "8px 4px";
  }
  cur.style.opacity = show;
}
function clicks(t) { for (const c of [11.95, 14.35]) if (t >= c && !clicked.has(c)) { clicked.add(c); row()?.click(); } }

// ----- end card: the agents gather on one line -----
const FACES = ["🧠", "📐", "🎯", "🎨", "📋", "💶", "🧭", "🏠"];
const faces = FACES.map((e) => { const d = document.createElement("div"); d.className = "face"; d.textContent = e; el("faces").append(d); return d; });
const END = [["Agents for BB", TALL ? 132 : 150, TALL ? 610 : 480, 0, "t"], ["One chat runs the whole team", TALL ? 54 : 58, TALL ? 776 : 660, 0.35, "t blue"], ["Free and open source · bb-agents.denyamsk.com", TALL ? 34 : 34, TALL ? 880 : 768, 0.7, "s"]].map(([text, size, y, at, c]) => {
  const d = document.createElement("div"); d.className = c.split(" ")[0]; d.style.cssText = `top:${y}px;font-size:${size}px;${c.includes("blue") ? "color:#8dbcf5" : ""}`; d.textContent = text; el("titles").append(d); return { d, at };
});
function endCard(t) {
  const T = 22.55, on = t >= T; cx.clearRect(0, 0, F.W, F.H);
  const n = faces.length, size = TALL ? 88 : 112, gap = TALL ? 118 : 168, y = TALL ? 470 : 330;
  const pts = faces.map((f, i) => { const k = out((t - T - 0.1 - Math.abs(i - 3.5) * 0.05) / 0.9), a = (i / n) * 6.283 + 0.4; const x = mix(F.W / 2 + Math.cos(a) * F.W * 0.7, F.W / 2 + (i - (n - 1) / 2) * gap, k), yy = mix(y + Math.sin(a) * F.H * 0.8, y, k);
    f.style.cssText = `display:${on ? "grid" : "none"};left:${x - size / 2}px;top:${yy - size / 2}px;width:${size}px;height:${size}px;font-size:${size * 0.5}px;opacity:${clamp(k * 1.5)}`; return [x, yy]; });
  if (on) { const k = clamp((t - T - 0.7) / 0.6); cx.lineWidth = 4; cx.strokeStyle = `rgba(141,188,245,${0.55 * k})`; for (let i = 1; i < n; i++) { cx.beginPath(); cx.moveTo(pts[i - 1][0] + size / 2 + 6, pts[i - 1][1]); cx.lineTo(pts[i][0] - size / 2 - 6, pts[i][1]); cx.stroke(); }
    const p = ((t - T) * 0.55) % 1; if (k > 0) { cx.fillStyle = `rgba(190,218,255,${k})`; for (let i = 1; i < n; i++) { const q = (p * 3 + i * 0.31) % 1; cx.beginPath(); cx.arc(mix(pts[i - 1][0] + size / 2 + 6, pts[i][0] - size / 2 - 6, q), pts[i][1], 6, 0, 7); cx.fill(); } } }
  for (const { d, at } of END) { const k = out((t - T - 0.45 - at) / 0.6); d.style.display = on ? "" : "none"; d.style.opacity = k; d.style.transform = `translateY(${(1 - k) * 40}px)`; }
  const g = io((t - T + 0.25) / 0.6); el("win").style.opacity = 1 - g; el("win").style.transform = `scale(${1 - 0.1 * g})`; el("tag").style.opacity = 1 - g; el("win").style.visibility = g >= 1 ? "hidden" : "";
}

let last = 0;
window.start = () => { document.querySelector("#app").style.setProperty("--x", 1); mount(); story(beat(0), S0); document.querySelector("#side").style.width = `${F.side}px`; };
window.seek = async (t) => {
  type(typed(t)); story(beat(t), S0 + minutes(t) * 60000); clicks(t);
  await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  cam = camera(t); const k = BW / cam[2]; el("app").style.transform = `translate(${-cam[0] * k}px,${-cam[1] * k}px) scale(${k})`;
  settle(t, Math.max(0, t - last)); last = t; drawTitles(t); pointer(t); endCard(t); freeze(t);
  const g = el("glow").style; g.transform = `scale(${1.1 + 0.08 * Math.sin(t * 0.9)}) translateY(${20 * Math.sin(t * 0.5)}px)`;
};
