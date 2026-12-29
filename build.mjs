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
html = html.replace(/<x-player ([^>]*)><\/x-player>/g, (_, attrs) => {
  const a = Object.fromEntries([...attrs.matchAll(/data-([a-z]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? true]));
  const caps = (a.caps || "").split("|");
  // Desk frames are 2240x1330 (2x of the 1120 px stage); the onboarding crop is 1178x1748.
  const cw = a.n === "onboard" ? 1178 : 1792, ch = a.n === "onboard" ? 1748 : 1520;
  const fs = a.phone ? a.pn.split(",") : a.f.split(","), pfs = (a.pf || a.f || "").split(",");
  const pics = fs.map((f, i) => {
    const eager = a.eager && i === 0;
    const ts = (a.ts || "").split(",");
    const t = fs.length > 1 ? ` data-t="${ts[i] || (i === 0 ? 2000 : 4000)}"` : "";
    const img = a.phone
      ? `<img src="/f/${f}.webp" width="780" height="1688"`
      : `<source media="(max-width:900px)" srcset="/f/phone-${a.n}-${pfs[i]}.webp" width="780" height="1688"><img src="/f/desk-${a.n}-${f}${a.crop ? "-c" : ""}.webp" width="${a.crop ? cw : 2240}" height="${a.crop ? ch : 1330}"`;
    return `<picture${i === 0 ? ' class="on"' : ""}${t} data-cap="${caps[i] || ""}">${img} alt="${i === 0 ? a.alt : ""}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
  }).join("");
  const steps = fs.length > 1 ? '<div class="steps" role="group" aria-label="Steps"></div>' : "";
  return `<div class="player"${fs.length > 1 ? " data-player" : ""}><div class="win${a.phone ? " ph" : ""}${a.crop ? " crop" : ""}${a.n === "onboard" ? " tall" : ""}"${a.crop ? ` style="--ar:${cw}/${ch}"` : ""}><div class="scr">${pics}</div></div>${steps}</div>`;
});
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
