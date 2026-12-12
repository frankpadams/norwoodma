# Norwood.ma TV — Roku prototype
Development branch only. Package the contents of roku/ (manifest at ZIP root) and sideload through the Roku developer installer. No credentials are needed in this repository.

The app fetches https://www.norwood.ma/tv/channel-feed.json and refreshes every five minutes, retaining its last successful slide list while running. The feed is generated from existing website data; configuration lives in tv/channel-config.json.

Prototype limitations: no physical Roku test yet; native wheel artwork, Mustang, QR, current weather, certification assets, robust layout and web configuration integration remain to be implemented. The dinner selection currently animates restaurant names rather than a graphic wheel. Disabled slide types are configuration placeholders, not completed native features. The feed must be deployed and regenerated automatically before this app can display live content.