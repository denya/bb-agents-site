// The few BB host functions the plugin's screens call, answered from the film's state.
// The screens themselves are the plugin's own React components, unchanged.
import { type CSSProperties, forwardRef, type ReactNode, useSyncExternalStore } from "react";
import { AGENT_ICONS } from "@plugin/ui/icons.tsx";
import { answer, getState, subscribe } from "./story.ts";

const useStage = () => useSyncExternalStore(subscribe, getState);
export function experimental_useRpcQuery(o: { method: string; input: unknown; enabled?: boolean }) {
  useStage();
  const data = o.enabled === false ? undefined : answer(o.method, o.input);
  return { data, isLoading: false, isFetching: false, error: null, refetch: async () => ({ data }) } as never;
}
export const experimental_useRpcKeyedQuery = experimental_useRpcQuery;
const rpc = { call: async (m: string, i: unknown) => answer(m, i) ?? {} };
export const useRpc = () => rpc as never;
const nav = new Proxy({}, { get: () => () => false });
export const useBbNavigate = () => nav as never;
const panel = { openTab: () => false, close() {}, isOpen: false, activeTab: null, tabs: [], open: false };
export const experimental_useAppPanel = () => panel as never;
const sdk = { providers: { models: async () => ({ models: [] }) }, threads: { get: async () => null, list: async () => [] } };
export const useSdk = () => sdk as never;
export const useSettings = () => ({ data: {}, settings: {}, values: {} }) as never;
export const experimental_useSidebarThreads = () => ({ threads: [], sections: [], data: [] }) as never;
export const experimental_useSidebarNavigation = () => ({ isOpen: true, close() {}, open() {} }) as never;
export const experimental_usePluginId = () => "agents";
export const experimental_useCanOpenFileExternally = () => false;
export const experimental_copyToClipboard = async () => true;
export const definePluginApp = (f: unknown) => f;
export const ThreadChat = () => null;
export const experimental_ThreadStatusGlyph = () => null;
export const experimental_DetailRow = () => null;
export const experimental_FileLink = ({ children, className }: { children: ReactNode; className?: string }) => <span className={className}>{children}</span>;
export const UrlLink = experimental_FileLink;

const P: Record<string, string> = {
  ChevronRight: "m9 18 6-6-6-6", ChevronDown: "m6 9 6 6 6-6", ChevronUp: "m18 15-6-6-6 6", ArrowUp: "m5 12 7-7 7 7M12 19V5", ArrowDown: "M12 5v14m7-7-7 7-7-7",
  Plus: "M5 12h14M12 5v14", Check: "M20 6 9 17l-5-5", X: "M18 6 6 18M6 6l12 12", Mic: "M12 19v3M19 10v2a7 7 0 0 1-14 0v-2M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z",
  MoreHorizontal: "M12 12h.01M19 12h.01M5 12h.01", Ellipsis: "M12 12h.01M19 12h.01M5 12h.01", Search: "m21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  Star: "M12 2.5 15 9l7 .8-5.200 4.700 1.500 7L12 18l-6.300 3.500 1.500-7L2 9.800 9 9Z", File: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v5h6",
  CornerDownLeft: "M20 4v7a4 4 0 0 1-4 4H4m5-5-5 5 5 5", Clock: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z", Spinner: "M21 12a9 9 0 1 1-6.200-8.560",
  CalendarClock: "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", Layers: "m12 2 10 5-10 5L2 7Zm10 10-10 5-10-5m20 5-10 5-10-5",
};
export const experimental_Icon = ({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) => { const Own = own.get(name); return Own ? <Own className={className} /> : (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={name.includes("Hor") || name === "Ellipsis" ? 3 : 1.75} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} data-icon={name} aria-hidden="true"><path d={P[name] ?? "M12 12h.01"} /></svg>
); };

const own = new Map(AGENT_ICONS.map((i) => [i.name, i.component]));
const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") ? <strong key={i} style={{ color: "oklch(95% 0 0)", fontWeight: 650 }}>{p.slice(2, -2)}</strong> : p));
export const Markdown = ({ content }: { content: string }) => (
  <div style={{ display: "grid", gap: 8 }}>
    {content.trim().split(/\n\n+/).map((b, i) => b.startsWith("- ") ? <ul key={i} style={{ margin: 0, paddingLeft: 20, listStyle: "disc", display: "grid", gap: 5 }}>{b.split("\n").map((l) => <li key={l}>{inline(l.slice(2))}</li>)}</ul> : <p key={i} style={{ margin: 0 }}>{inline(b)}</p>)}
  </div>
);

export const experimental_VoiceInputTextarea = forwardRef<HTMLTextAreaElement, Record<string, unknown>>(function Input(props, ref) {
  const { value, onValueChange, onVoiceInputActiveChange, ...rest } = props as { value: string; onValueChange: (s: string) => void; onVoiceInputActiveChange: unknown };
  const keep = Object.fromEntries(Object.entries(rest).filter(([k]) => /^(on|placeholder|rows|class|style|aria|data)/.test(k)));
  return <textarea ref={ref} {...keep} value={value} onChange={(e) => onValueChange(e.target.value)} />;
});
export const experimental_ProviderModelPicker = () => <span style={{ fontSize: 12, lineHeight: "16px", display: "block", padding: "0 10px 0 5px", color: "var(--muted-foreground)" }}>Opus 5.6</span>;
