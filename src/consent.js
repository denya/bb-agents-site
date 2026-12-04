// GA4 with Google Consent Mode v2 and a minimal consent banner.
// build.mjs ships this file and its <script> tag only when GA_ID is set.
// gtag.js loads only after "Accept"; ads signals always stay denied.
(() => {
  const id = document.currentScript?.dataset.ga;
  if (!id) return;
  const KEY = "bb-analytics-consent";
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode: ask again next visit */ } };

  window.dataLayer = window.dataLayer || [];
  // gtag needs the Arguments object itself, not an array.
  // biome-ignore lint/complexity/noArguments: gtag.js reads the Arguments object
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  const { gtag } = window;
  gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });

  let loaded = false;
  const grant = () => {
    gtag("consent", "update", { analytics_storage: "granted" });
    if (loaded) return;
    loaded = true;
    gtag("js", new Date());
    gtag("config", id);
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.append(s);
  };
  const deny = () => {
    gtag("consent", "update", { analytics_storage: "denied" });
    // drop GA cookies set before a change of mind
    for (const c of document.cookie.split(";")) {
      const name = c.split("=")[0].trim();
      if (!name.startsWith("_ga")) continue;
      for (const d of ["", `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) {
        // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not in every browser
        document.cookie = `${name}=; Max-Age=0; path=/${d}`;
      }
    }
  };

  const css = `.ck{position:fixed;z-index:50;left:16px;right:16px;bottom:16px;margin-inline:auto;max-width:520px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 14px;border:1px solid var(--border,#323232);border-radius:10px;background:var(--surface,#1e1e1e);color:var(--ink,#c4c4c4);font:14px/1.45 var(--font-sans,system-ui,sans-serif);box-shadow:0 8px 28px rgba(0,0,0,.45)}
.ck[hidden]{display:none}
.ck p{margin:0;flex:1 1 220px}
.ck div{display:flex;gap:8px;margin-left:auto}
.ck button{font:600 14px var(--font-sans,system-ui,sans-serif);min-height:36px;padding:0 14px;border-radius:8px;cursor:pointer;border:1px solid var(--border,#323232);background:transparent;color:var(--heading,#ececec)}
.ck button:hover{background:var(--recessed,#222)}
.ck .ck-ok{background:var(--heading,#ececec);border-color:var(--heading,#ececec);color:#141414}
.ck .ck-ok:hover{background:#fff}
@media (max-width:420px){.ck{left:12px;right:12px;bottom:12px}}`;

  let bar = null;
  const show = () => {
    if (!bar) {
      const st = document.createElement("style");
      st.textContent = css;
      document.head.append(st);
      bar = document.createElement("div");
      bar.className = "ck";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Cookie consent");
      bar.innerHTML = '<p>We use cookies for anonymous visit statistics.</p><div><button type="button" class="ck-no">Decline</button><button type="button" class="ck-ok">Accept</button></div>';
      bar.querySelector(".ck-ok").addEventListener("click", () => { save("granted"); grant(); hide(); });
      bar.querySelector(".ck-no").addEventListener("click", () => { save("denied"); deny(); hide(); });
      document.body.append(bar);
    }
    bar.hidden = false;
    // keep the footer links reachable while the banner is open
    document.body.style.paddingBottom = `${bar.offsetHeight + 32}px`;
  };
  const hide = () => {
    bar.hidden = true;
    document.body.style.paddingBottom = "";
  };

  const choice = read();
  if (choice === "granted") grant();
  const start = () => {
    if (choice !== "granted" && choice !== "denied") show();
    for (const a of document.querySelectorAll("[data-cookies]")) {
      a.addEventListener("click", (e) => { e.preventDefault(); show(); });
    }
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
