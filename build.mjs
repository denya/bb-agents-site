import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
// Google Analytics 4 Measurement ID ("G-XXXXXXXXXX"). Empty: no gtag, no banner, no GA hosts in the CSP.
const GA_ID = "G-BNSBYPSJL2";
// Cloudflare Web Analytics manual beacon token (cookieless). Set via CF_BEACON_TOKEN env or inline.
const CF_BEACON_TOKEN = process.env.CF_BEACON_TOKEN || "";
if (GA_ID && !/^G-[A-Z0-9]+$/.test(GA_ID)) throw new Error(`GA_ID looks wrong: ${GA_ID}`);
const gaTag = `<script src="/consent.js" data-ga="${GA_ID}" defer></script>`;
const cfTag = CF_BEACON_TOKEN ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: CF_BEACON_TOKEN })}'></script>` : "";
const src = new URL("./src/", import.meta.url).pathname, dist = new URL("./dist/", import.meta.url).pathname;
await rm(dist, { recursive: true, force: true }); await mkdir(dist, { recursive: true });
const css = (await readFile(src + "styles.css", "utf8")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").replace(/\s*([{};:,>])\s*/g, "$1").replace(/;}/g, "}");
for (const page of ["index", "releases"]) {
let html = await readFile(`${src}${page}.html`, "utf8");
// <x-film>: a muted film with its own still picture per layout; app.js plays it when it is on screen.
html = html.replace(/<x-film ([^>]*)><\/x-film>/g, (_, attrs) => {
  const a = Object.fromEntries([...attrs.matchAll(/data-([a-z]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? true]));
  const load = a.eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<div class="film" data-film style="--ar:${a.w}/${a.h};--tar:${a.tw}/${a.th}"><div class="scr">`
    + `<picture><source media="(max-width:700px)" srcset="/f/${a.n}-tall.webp" width="${a.tw}" height="${a.th}"><img src="/f/${a.n}.webp" width="${a.w}" height="${a.h}" alt="${a.alt}" ${load} decoding="async"></picture>`
    + `<video muted loop playsinline controls preload="none" aria-label="${a.alt}"><source media="(max-width:700px)" src="/v/${a.n}-tall.mp4" type="video/mp4"><source src="/v/${a.n}.mp4" type="video/mp4"></video></div>`
    + `<div class="ctl" hidden><button type="button" data-play>Pause</button>${a.sound ? '<button type="button" data-sound aria-pressed="false">Play with sound</button>' : ""}</div></div>`;
});
// The home page shows the three main updates: a new one pushes the oldest out.
const ups = html.split('<li class="up">').length - 1;
if (page === "index" && ups !== 3) throw new Error(`The home page must show exactly 3 updates, found ${ups}`);
html = html.replace("/*CSS*/", css).replace(/<!--[\s\S]*?-->\n?/g, "");
if (GA_ID) {
  html = html.replace("</head>", `${gaTag}\n</head>`)
    .replace(/(<nav aria-label="Footer">[\s\S]*?)(\n\s*<\/nav>)/, '$1\n      <a href="#" data-cookies>Cookie settings</a>$2');
}
if (cfTag) {
  html = html.replace("</head>", `${cfTag}\n</head>`);
}
await writeFile(`${dist}${page}.html`, html);
console.log("built", page, html.length, "bytes html");
}
await cp(src + "app.js", dist + "app.js");
await cp(src + "f", dist + "f", { recursive: true });
await cp(src + "v", dist + "v", { recursive: true });
await cp(src + "fonts", dist + "fonts", { recursive: true });
await cp(src + "static", dist, { recursive: true });
await writeFile(
  `${dist}_redirects`,
  [
    `/go/x /?utm_source=x&utm_medium=social 302`,
    `/go/li /?utm_source=linkedin&utm_medium=social 302`,
    `/go/hn /?utm_source=hackernews&utm_medium=community 302`,
    `/go/tg /?utm_source=telegram&utm_medium=social 302`,
    `/go/yt /?utm_source=youtube&utm_medium=video 302`,
    "",
  ].join("\n")
);
if (GA_ID || CF_BEACON_TOKEN) {
  if (GA_ID) {
    await cp(`${src}consent.js`, `${dist}consent.js`);
    const p404 = `${dist}404.html`;
    await writeFile(p404, (await readFile(p404, "utf8")).replace("</html>", `${gaTag}</html>`));
  }
  const extra = {
    "script-src": [GA_ID ? "https://www.googletagmanager.com" : "", CF_BEACON_TOKEN ? "https://static.cloudflareinsights.com" : ""].filter(Boolean).join(" "),
    "img-src": GA_ID ? "https://*.google-analytics.com https://*.googletagmanager.com" : "",
    "connect-src": [GA_ID ? "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com" : "", CF_BEACON_TOKEN ? "https://cloudflareinsights.com" : ""].filter(Boolean).join(" "),
  };
  const ph = `${dist}_headers`;
  await writeFile(ph, (await readFile(ph, "utf8")).replace(/^(\s*Content-Security-Policy:)(.*)$/m, (_, k, v) => `${k}${v.replace(/(script-src|img-src|connect-src) ([^;]*)/g, (_, d, list) => extra[d] ? `${d} ${list} ${extra[d]}` : `${d} ${list}`)}`));
  if (GA_ID) console.log("GA4 on:", GA_ID);
  if (CF_BEACON_TOKEN) console.log("Cloudflare Web Analytics on");
}
