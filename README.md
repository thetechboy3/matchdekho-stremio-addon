# MatchDekho Stremio Add-on

A community Stremio add-on that lists publicly visible match pages from https://matchdekho.in/.

## Features
- Reads publicly visible page titles and match-card text.
- Shows those entries in a Stremio catalog.
- Adds a link to the relevant MatchDekho page in each item's description.
- Supports direct playback only for HTTPS media URLs that you are authorized to use and explicitly configure in `data/authorized-streams.json`.

It does not extract hidden player URLs, bypass access controls, or provide unauthorized streams. MatchDekho may change its website layout, which can require scraper updates.

## Requirements
- Node.js 18 or newer
- Stremio on the device where you want to use the add-on

## Run locally
```bash
npm install
npm start
```
Install this manifest in Stremio:
`http://127.0.0.1:7000/manifest.json`

For another device on the same Wi-Fi, use the computer's LAN IP instead of `127.0.0.1`, for example:
`http://192.168.1.20:7000/manifest.json`

The server must remain running. For use outside your home network, deploy it to a host with HTTPS and use its manifest URL.

## Authorized streams
`data/authorized-streams.json` is empty by default. Add only direct HTTPS media URLs you own or have permission to distribute. Each entry must use the exact catalog item ID, a title, and the authorized URL.

## Fire TV, Android and PC
Install the add-on using its reachable LAN or hosted HTTPS manifest URL on each Stremio device. A `127.0.0.1` URL works only on the device running the server.

## Limitations
- This is an initial community integration, not an official MatchDekho product.
- Parsing depends on MatchDekho's public HTML structure.
- It has not been verified against every MatchDekho page or Stremio client.
- A catalog entry does not guarantee a playable stream.
