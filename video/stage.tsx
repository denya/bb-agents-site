import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { AgentHeaderActions, AgentHeaderTitle, AgentsPage } from "@plugin/ui/AgentsApp.tsx";
import { AgentList } from "@plugin/ui/Sidebar.tsx";
import { type Beat, setStory } from "./story.ts";

// The plugin reads the clock for its timers: the film sets it.
const RealDate = Date;
let now = RealDate.now();
class FilmDate extends RealDate { constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(now); } static now() { return now; } }
(window as unknown as { Date: unknown }).Date = FilmDate;

// So do the counters it ticks: every frame is a tick.
const ticks = new Map<number, () => void>();
let tick = 0;
window.setInterval = ((f: () => void) => { ticks.set(++tick, f); return tick; }) as typeof window.setInterval;
window.clearInterval = ((id: number) => { ticks.delete(id); }) as typeof window.clearInterval;

function App() {
  return (
    <>
      <aside id="side"><div style={{ padding: "10px 8px" }}><AgentList subPath="cto" /></div></aside>
      <section id="main"><header id="bar"><AgentHeaderTitle subPath="cto" /><AgentHeaderActions subPath="cto" /></header><div id="chat"><AgentsPage subPath="cto" /></div></section>
    </>
  );
}
const root = createRoot(document.getElementById("app") as HTMLElement);
const w = window as unknown as Record<string, unknown>;
w.story = (b: Beat, at: number) => { now = at; flushSync(() => { setStory(b, at); for (const f of [...ticks.values()]) f(); }); };
w.mount = () => flushSync(() => root.render(<App />));
