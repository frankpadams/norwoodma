const ALLOWED = new Set(["https://norwood.ma", "https://www.norwood.ma"]);
const UPSTREAM = "https://api.adsb.lol/v2/point/42.1945/-71.1990/250";
const AIRCRAFT_LOOKUP = "https://api.adsbdb.com/v0/aircraft/";
const ROUTE_LOOKUP = "https://api.adsbdb.com/v0/callsign/";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED.has(origin) ? origin : "https://norwood.ma",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

async function lookup(url) {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      cf: { cacheTtl: 3600, cacheEverything: true }
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.response || null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });

    if (url.pathname === "/aircraft") {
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
          headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }
    }

    if (url.pathname === "/details") {
      const hex = (url.searchParams.get("hex") || "").trim().toUpperCase();
      const callsign = (url.searchParams.get("callsign") || "").trim().toUpperCase();
      if (!/^[0-9A-F]{6}$/.test(hex) || (callsign && !/^[A-Z0-9.-]{1,12}$/.test(callsign))) {
        return new Response(JSON.stringify({ error: "Invalid aircraft identifier." }), {
          status: 400,
          headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }
      const [aircraft, route] = await Promise.all([
        lookup(AIRCRAFT_LOOKUP + encodeURIComponent(hex)),
        callsign ? lookup(ROUTE_LOOKUP + encodeURIComponent(callsign)) : null
      ]);
      return new Response(JSON.stringify({
        aircraft: aircraft?.aircraft || null,
        route: route?.flightroute || null
      }), {
        headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600" }
      });
    }

    return new Response("Not found", { status: 404, headers: cors });
  }
};
