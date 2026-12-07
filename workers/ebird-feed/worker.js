const ALLOWED_ORIGINS = new Set(["https://norwood.ma", "https://www.norwood.ma"]);
const UPSTREAM = "https://api.ebird.org/v2/data/obs/geo/recent?lat=42.1945&lng=-71.1995&dist=10&back=14&maxResults=100";

function corsHeaders(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept",
    "Vary": "Origin"
  };
  if (ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405, headers: cors });
    }
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Origin not allowed", { status: 403, headers: cors });
    }
    if (url.pathname !== "/recent") {
      return new Response("Not found", { status: 404, headers: cors });
    }
    if (!env.EBIRD_API_KEY) {
      return Response.json({ error: "Bird sightings are not configured yet." }, {
        status: 503,
        headers: { ...cors, "Cache-Control": "no-store" }
      });
    }

    try {
      const response = await fetch(UPSTREAM, {
        headers: {
          "Accept": "application/json",
          "X-eBirdApiToken": env.EBIRD_API_KEY
        },
        cf: { cacheTtl: 900, cacheEverything: true }
      });
      if (!response.ok) throw new Error("eBird upstream returned " + response.status);
      const observations = await response.json();
      if (!Array.isArray(observations)) throw new Error("Invalid eBird response");

      const publicObservations = observations
        .filter(item =>
          item && item.locationPrivate !== true &&
          Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng)) &&
          item.comName && item.obsDt
        )
        .map(item => ({
          speciesCode: String(item.speciesCode || ""),
          commonName: String(item.comName),
          scientificName: String(item.sciName || ""),
          locationId: String(item.locId || ""),
          locationName: String(item.locName || "Reported location"),
          observedAt: String(item.obsDt),
          count: Number.isFinite(Number(item.howMany)) ? Number(item.howMany) : null,
          lat: Number(item.lat),
          lng: Number(item.lng),
          checklistId: String(item.subId || "")
        }));

      return Response.json({
        source: "eBird",
        fetchedAt: new Date().toISOString(),
        observations: publicObservations
      }, {
        headers: {
          ...cors,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=600, s-maxage=900"
        }
      });
    } catch {
      return Response.json({ error: "Bird sightings are temporarily unavailable." }, {
        status: 502,
        headers: { ...cors, "Cache-Control": "no-store" }
      });
    }
  }
};
