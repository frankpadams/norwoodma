# eBird Super Map feed

This Worker keeps the eBird API key out of public browser code. The public endpoint is fixed to recent observations within 10 miles of Norwood and caches upstream responses for 15 minutes.

## Deploy

Create a Cloudflare Worker named `norwood-ebird-feed` and deploy `worker.js`. Then add a Worker secret named `EBIRD_API_KEY` in **Settings → Variables and Secrets → Add → Secret**, and deploy the updated Worker. Never put the key in this repository or in `map.html`.

The map uses `https://norwood-ebird-feed.frankpadams.workers.dev/recent`. If the deployed Worker uses a different subdomain, update `FEED` in `map-ebird-layer.js`.

## Data handling

The proxy requests eBird's recent-observation endpoint for Norwood and returns only public observation fields needed by the map. It omits observer names, filters private locations, and relies on eBird's own sensitive-species restrictions. The map refreshes at most every 15 minutes while enabled.
