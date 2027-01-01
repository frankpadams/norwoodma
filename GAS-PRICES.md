# Gas-price refresh, shared inventory, and source coverage

The `refresh-gas-prices.yml` GitHub Actions workflow runs twice daily at 09:17 and 21:17 UTC, and after relevant importer changes. It refreshes station reports without ChatGPT, writes one `data/gas-prices.json` dataset, and publishes source diagnostics in `data/gas-price-status.json`. The gas-price page and Super Map read that same station inventory and price dataset.

## Sources checked on every scheduled run

1. **Google Places API (New):** search by station name/address and address-only when necessary. Examine up to five candidates per search. Require a gas-station listing (or an explicitly allowlisted known station name when Google omits its gas-station type) with the expected street number, normalized street, town and Massachusetts state component. Record chosen/rejected place IDs, names, addresses and outcomes. A changed brand must still match the exact physical location.
2. **GasWiser:** check the public Norwood city list by fuel grade (regular, midgrade, premium and diesel). Match exact station address and town against the shared inventory; accept only a per-row price with an explicit UTC report timestamp. No undated price or name-only match is imported.
3. **GasDip:** check curated public station pages with exact matching addresses. Preserve relative ages such as “seen 6 h ago” and store an explicitly approximate `estimated_reported_at` anchored to that retrieval. Identical relative price/age reports retain their original anchor; unanchored legacy reports are excluded from fresh counts until a distinct report arrives. Do not invent an exact timestamp. Only accept recognized grade prices with a clear report age no older than 30 days.
4. **GasBuddy:** use the free `py-gasbuddy==0.7.2` community feed as a best-effort lookup for all station ZIP codes, following at most three result pages per ZIP. Require exact address, town, state, USD/gallons, and the fuel's `last_updated`. Use credit pump prices, never `deal_price` or un-timestamped cash prices.
5. **Costco official warehouse pages:** check curated Dedham and Sharon warehouse URLs. Verify warehouse name/address before accepting. Costco does not provide a report timestamp on the inspected page; store the observation time and label it “Checked on source,” not a fabricated “Reported” date.

Each provider is checked during every scheduled refresh. The merge normally keeps the newest acceptable dated report for each fuel grade. Prefer explicitly dated GasWiser reports up to 72 hours old over GasDip's relative-age reports; GasDip cannot displace an exact recent GasWiser report (72 hours) or another exact recent report (48 hours). No login or paid GasBuddy API key is used. Community-source pages and feeds can fail or omit a station; record the failure and preserve the last known report and its original age.

## Free-source coverage

| Source | Verified use | Limitation |
|---|---|---|
| Google Places API (New) | Per-grade reports with station identity verification | Not every station or grade returns a current report |
| GasWiser | Norwood city list, matched by street address across the tracked stations | Public listings; unverified or undated reports are excluded |
| GasDip | Curated Norwood station pages with exact street addresses | Community prices use source-provided relative ages; some stations or grades have no recent report |
| GasBuddy | Community station/fuel records with report timestamps | Best effort; may be rate-limited or unavailable; no paid API access |
| Costco official pages | Dedham and Sharon direct warehouse pages | Prices are checked when fetched; page does not provide its own report timestamp |
| iExit | Norwood listings include Gulf Broadway, Mr. Frank's, Shell Walpole, Marathon/Rojo, and Costco Dedham | Human cross-check only; direct access returned 403 in the research environment and API access requires paid access |
| BJ's official Norwood club | Confirms club address and hours | Inspected page did not publish pump prices |
| Way | Norwood directory listings | Duplicate/conflicting records and no dependable report dates |

## Shared inventory and display behavior

- `scripts/gas_price_common.py` is the canonical inventory for all 14 listed stations, including the two nearby Costco locations. It supplies the page and map metadata in `data/gas-prices.json`.
- `gas-prices.js` and `map-test.js` derive station rows and map markers from that JSON; there is no second station list in either interface.
- `fuel_reports` stores each grade's own source, source URL/place ID, exact timestamp or source-reported age, and known payment requirement. Updating regular must not make old premium/diesel appear newly reported.
- Keep flat price fields for browser compatibility. The legacy row date follows regular rather than the newest unrelated grade.
- Reject missing/naive/future exact timestamps, non-USD Google prices, invalid values, and reports over 30 days old. Never overwrite a newer per-grade report with an older one. A failed lookup must not alter cached prices or their provenance.
- Keep older prices visible with the actual report date or source-reported age. Use exact or anchored approximate per-report times for the homepage headline and to sort reports from the past 48 hours first; keep older rows visible after them with their age labeled. Never present a relative age as an exact timestamp.
- Diagnostics distinguish failed matching, verified stations with no usable prices, provider failures, accepted grades, and stations still lacking a report from the past 48 hours.

GasBuddy's library accesses a free community feed and has no per-request fee or paid API key. Its availability is not guaranteed, so Google, GasWiser, GasDip and Costco remain alternate providers in the same automated refresh.

Google lists the Sharon fuel forecourt at 162 Old Post Road while Costco lists the warehouse at 160. Both are explicitly allowlisted for this station; unrelated street numbers remain rejected.
