# v2.6.0 — Nature, radar, and river readings on the Super Map

Released December 7, 2026.

- Added NOAA/NWS quality-controlled MRMS composite radar as an optional map overlay, refreshing on the service's five-minute update cadence.
- Added USGS readings from the Neponset River gauges at Norwood and Greenlodge Street near Canton, with gage height, streamflow, timestamps, approval status, and station links. Stale readings are called out; gage heights are explained as station-specific.
- Added iNaturalist observation sub-layers for plants, fungi, birds, fish, amphibians, reptiles, mammals, insects, arachnids, and mollusks. The map queries public observations within 10 miles from the prior five years, shows up to 100 recent records per group, links to each observation, omits observer names/photos, and respects iNaturalist location privacy.
- All new overlays remain off until selected and fetch data only when enabled.

Known limitations: coverage depends on community reports and station telemetry. A blank iNaturalist category means no public geolocated observations were returned for the selected area and period; it does not mean the organism is absent. USGS readings can be delayed or provisional. NOAA radar is a current composite overlay, not an animated storm forecast.
