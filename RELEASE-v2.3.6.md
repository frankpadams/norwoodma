# v2.3.6 — Owner-search guidance

Released December 2, 2026.

- Adds an animated hourglass and patient-wait message while the map queries public MassGIS assessor records for owner names. The animation respects reduced-motion preferences.
- Shows a scroll hint below owner results when multiple property addresses are returned.
- Owner search currently checks MassGIS’s `OWNER1` field; this lookup does not guarantee matches in any other ownership-related fields.
