// Static assets answer a Range request with the whole file, and Safari does not play such a video.
// This runs for /v/* only (wrangler.jsonc) and cuts the asked bytes out of the file.
export default {
  async fetch(request, env) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
    const whole = await env.ASSETS.fetch(new Request(request.url, { method: request.method }));
    if (whole.status !== 200) return whole;
    const headers = new Headers(whole.headers);
    headers.set("accept-ranges", "bytes");
    if (request.method !== "GET" || !range || (!range[1] && !range[2])) return new Response(whole.body, { headers });
    const body = await whole.arrayBuffer(), size = body.byteLength;
    const from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const to = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    headers.delete("content-length");
    if (from > to) {
      headers.set("content-range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("content-range", `bytes ${from}-${to}/${size}`);
    return new Response(body.slice(from, to + 1), { status: 206, headers });
  },
};
