const ALLOWED = new Set(["https://norwood.ma", "https://www.norwood.ma"]);
const UPSTREAM = "https://api.adsb.lol/v2/point/42.1945/-71.1990/250";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED.has(origin) ? origin : "https://norwood.ma",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    if (url.pathname !== "/aircraft") return new Response("Not found", { status: 404 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });

    try {
      const response = await fetch(UPSTREAM, {
        headers: { Accept: "application/json" },
        cf: { cacheTtl: 240, cacheEverything: true }
      });
      if (!response.ok) throw new Error("Aircraft source unavailable");

      const data = await response.json();
      if (!Array.isArray(data.ac)) throw new Error("Invalid aircraft response");

      return new Response(JSON.stringify(data), {
        headers: {
          ...cors,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=30, s-maxage=240"
        }
      });
    } catch {
      return new Response(JSON.stringify({ error: "Aircraft positions are temporarily unavailable." }), {
        status: 502,
        headers: {
          ...cors,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }
  }
};
