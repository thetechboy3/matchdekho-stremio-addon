# MatchDekho Sports — Stremio add-on

A community add-on that lists publicly visible sports match pages from MatchDekho.

## Features
- Reads public match cards and event links from the MatchDekho homepage.
- Displays match listings in a Stremio catalog.
- Shows match-page metadata and artwork when available.
- Caches the homepage results for two minutes to reduce requests.

## Important limitation
This version is a match-listing/catalog add-on. It does **not** extract, proxy, or redistribute video streams. It is not an official MatchDekho product. Use the source website and its services only where you have permission.

## Run locally
Requires Node.js 18 or newer.

```bash
npm install
npm start
```

Add this manifest in Stremio:

`http://127.0.0.1:7000/manifest.json`

For another device on the same Wi-Fi, replace `127.0.0.1` with the computer's LAN IP address. For Fire TV and remote devices, deploy the project to a host with HTTPS and use the hosted manifest URL.

## Render deployment
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`

The scraper depends on MatchDekho's public HTML structure. If the site changes, the scraper may need updating.
