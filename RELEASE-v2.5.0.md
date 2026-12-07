# v2.5.0 — Recent bird sightings on the Super Map

Released December 7, 2026.

- Added an optional eBird layer to the Norwood Super Map, showing recent public observations within 10 miles of Norwood with species, observation time, count when reported, and a link to the eBird checklist.
- Added a Cloudflare Worker proxy for eBird's recent-observation API. The proxy is fixed to the Norwood search area, omits observer names, filters private locations, caches requests for 15 minutes, and leaves the API key server-side.
- The map refreshes sightings at most every 15 minutes while enabled. eBird applies its sensitive-species visibility controls.
- Activation requires the Cloudflare Worker secret `EBIRD_API_KEY`. The worker is deployed; map sightings appear after the key is saved as a secret on `norwood-ebird-feed`.
