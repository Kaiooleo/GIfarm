// Cloudflare Worker: busca a vitrine de um UID no Enka e devolve ao site.
// Só aceita UID e só responde ao GIfarm. Não guarda nada além do cache curto.
const SITE = "https://kaiooleo.github.io";

export default {
  async fetch(request) {
    const head = {
      "access-control-allow-origin": SITE,
      "content-type": "application/json; charset=utf-8",
      vary: "origin",
    };
    const fail = (status, error) =>
      new Response(JSON.stringify({ error }), { status, headers: head });
    if (request.headers.get("origin") !== SITE) return fail(403, "origem");
    if (request.method !== "GET") return fail(405, "método");
    const uid = new URL(request.url).pathname.slice(1);
    if (!/^\d{9,10}$/.test(uid)) return fail(400, "uid");
    const res = await fetch(`https://enka.network/api/uid/${uid}/`, {
      headers: { "user-agent": "GIfarm (github.com/Kaiooleo/GIfarm)" },
      cf: { cacheTtlByStatus: { "200-299": 60, "400-599": 0 } },
    });
    return new Response(res.body, { status: res.status, headers: head });
  },
};
