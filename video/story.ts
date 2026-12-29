// The film's one story, as the plugin's own chat data. Everything here is made up.
type Any = Record<string, unknown>;
export interface Beat { asked: boolean; asks: number; back: Record<string, boolean>; answered: boolean; go: boolean; works: boolean; }
export const START = Date.parse("2026-12-29T09:41:00");
let state: { beat: Beat; now: number } = { beat: { asked: false, asks: 0, back: {}, answered: false, go: false, works: false }, now: START };
const subs = new Set<() => void>();
export const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const getState = () => state;
export function setStory(beat: Beat, now: number) { state = { beat, now }; for (const f of subs) f(); }

export const QUESTION = "Offline mode: can we ship it in the January release?";
export const PEERS = [
  { slug: "architect", name: "Code Architect", emoji: "📐", ask: "How big is offline sync for habits and streaks? An estimate and the main risk.", title: "Offline sync estimate", reply: "About 8 working days: a local queue and one merge rule per habit. Main risk: a streak counted twice after a merge.", at: 9 },
  { slug: "cpo", name: "CPO", emoji: "🎯", ask: "Is offline mode in the January scope, and what would it push out?", title: "January scope", reply: "Yes, it is the top request: 41 of 120 interviews. It pushes the widgets redesign to February.", at: 5 },
  { slug: "designer", name: "UX Designer", emoji: "🎨", ask: "What does the user see while the app is offline?", title: "Offline banner", reply: "One thin line under the header with the last sync time. Ready, checked at 390 px.", at: 7 },
];
export const ANSWER = `**Yes, in January, with one cut.**

- **Size:** about 8 working days. The release has 11 left.
- **Scope:** it is the top request. Widgets move to February.
- **Cut:** no offline edits of past days. That is where streaks break.`;

const iso = (min: number) => new Date(START + min * 60_000).toISOString();
const model = { providerId: "claude-code", model: "claude-opus-5-6", reasoningLevel: "medium" };
const agent = (slug: string, name: string, emoji: string, sectionId: string, order: number, lastLine: string, min: number, extra: Any = {}) => ({
  slug, name, lastLine, previewFrom: "agent", lastAt: iso(min), lastWorkCompletedAt: null, running: 0, needsYou: 0, waiting: [], asks: 0, askLine: null, unread: false, unreadCount: 0,
  archived: false, paused: false, working: false, hasFrontDesk: true, sectionId, order, avatar: { kind: "emoji", value: emoji }, defaultModel: model, ownModel: false, defaultModelWhy: null,
  workerModel: model, maxWorkers: null, workerLimit: 5, ownWorkerModel: false, hindsightSync: false, hindsightTags: [], activity: { thinking: 0, working: 0, waiting: 0, needsYou: 0 },
  mayAsk: true, mayBeAsked: true, testAgent: false, delegates: [], superDelegates: [], role: "", bindings: [], routines: 0, skills: [], ...extra,
});
const busy = { activity: { thinking: 1, working: 1, waiting: 0, needsYou: 0 }, working: true, running: 1 };

function agents() {
  const b = state.beat;
  const peer = (i: number, order: number, idle: string) => {
    const p = PEERS[i];
    const on = b.asks > i && !b.back[p.slug];
    return agent(p.slug, p.name, p.emoji, "team", order, on ? "Working on the CTO's question" : b.back[p.slug] ? p.reply : idle, b.back[p.slug] ? p.at : -30 - order, on ? busy : {});
  };
  return [
    agent("cto", "CTO", "🧠", "team", 0, b.answered ? "Yes, in January, with one cut." : b.asked ? "Asking the team" : "2.3 is out. No open bugs.", 0, b.asked && !b.answered ? busy : {}),
    peer(0, 1, "The sync queue is reviewed."), peer(1, 2, "Interviews are sorted by theme."), peer(2, 3, "The streak screen is ready."),
    agent("pm", "Product Manager", "📋", "team", 4, "Release notes 2.3 are published.", -80),
    agent("money", "Money", "💶", "home", 5, "November: €1,074 of €1,080.", -120),
    agent("family", "Family", "🧭", "home", 6, "Lisbon: €961 for two.", -140),
    agent("home", "Home", "🏠", "home", 7, "246 kWh this month, up 21%.", -190),
  ];
}
function entries() {
  const b = state.beat;
  let n = 0;
  const id = () => `c_${String(++n).padStart(6, "0")}`;
  const you = (min: number, text: string) => ({ id: id(), ts: iso(min), kind: "user", text, clientKey: `k${n}`, sender: { kind: "user" }, replyTo: null, attachments: [], delivery: "sent", queuedMessageId: null, messageSequence: n, intentSeq: null, stateRange: null, historyFor: null, tasksHash: null });
  const out: Any[] = [you(-118, "Any crash reports this week?"), { id: id(), ts: iso(-117), kind: "agent", text: "Two, from one old Android phone. **Both fixed in 2.3.**", eventKey: "e00" }, you(-95, "How did the 2.3 release go?"), { id: id(), ts: iso(-94), kind: "agent", text: "**2.3 is out.** No open bugs, and the app opens in under a second.", eventKey: "e0" }];
  if (b.asked) out.push(you(0, QUESTION));
  PEERS.forEach((p, i) => { if (b.asks > i) out.push({ id: `c_00010${i}`, ts: iso(0.2), kind: "relay", dir: "out", peer: p.slug, text: p.ask, title: null, exchange: `x_${p.slug}`, exchangeMeta: { state: b.back[p.slug] ? "resolved" : "accepted" } }); });
  for (const p of [...PEERS].sort((a, z) => a.at - z.at)) if (b.back[p.slug]) out.push({ id: `c_00020${PEERS.indexOf(p)}`, ts: iso(p.at), kind: "relay", dir: "in", peer: p.slug, text: p.reply, title: p.title, exchange: `x_${p.slug}` });
  if (b.answered) out.push({ id: "c_000300", ts: iso(10), kind: "agent", text: ANSWER, eventKey: "e3" });
  if (b.go) out.push({ ...you(11, "Do it"), id: "c_000400" });
  return out;
}
const task = () => ({ ref: "t1", title: "Offline sync: the local queue", state: "running", kind: "code", modelLabel: "Opus 5.6", recoveryNote: null, whereLabel: "", createdAt: iso(11), startedAt: iso(11.2), finishedAt: null, needsType: null, needsText: null, needsDismissed: false, threadId: "thr_demo", interactionId: null, open: true, routed: null });

export function answer(method: string, _input: unknown): unknown {
  switch (method) {
    case "agents.list": return { agents: agents(), diagnostics: false, listOrder: "manual", personalProjectId: null, primaryHostId: "demo", frontDeskProvider: "claude-code", hindsight: "off", sections: [{ id: "team", name: "Product team", collapsed: false }, { id: "home", name: "Personal", collapsed: false }], housePaused: null, probesStopped: false, activeProbes: 0 };
    case "chat.list": { const e = entries(); return { entries: e, hasMore: false, hasNewer: false, working: false, deskPending: null, starred: [], read: { cursor: e.at(-1)?.id ?? null, ahead: [] }, unread: { count: 0, firstId: null, firstTs: null } }; }
    case "tasks.list": return { tasks: state.beat.works ? [task()] : [], maxWorkers: 5 };
    case "tasks.live": return state.beat.works ? { t1: { step: null, tokens: null, activity: { phase: "working", label: "Writing code", detail: null, sig: "a", shownAt: state.now } } } : {};
    case "works.list": return { waits: [], late: [], running: [], done: [], routineRunsDone: 0 };
    case "circles.list": return { mode: "log-only", personalBot: "", sections: [], agents: [] };
    default: return { items: [], tasks: [], agents: [], choices: [], sections: [] };
  }
}
