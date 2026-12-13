const { addonBuilder, serveHTTP } = require('stremio-addon-sdk');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const BASE = 'https://matchdekho.in/';
const PORT = Number(process.env.PORT || 7000);
const STREAMS_FILE = path.join(__dirname, 'data', 'authorized-streams.json');

const manifest = {
  id: 'community.matchdekho.matches',
  version: '1.0.0',
  name: 'MatchDekho • Matches',
  description: 'Browse publicly listed MatchDekho match pages. Playback links are included only when explicitly configured with authorized direct media URLs.',
  resources: ['catalog', 'meta', 'stream'],
  types: ['other'],
  catalogs: [{ type: 'other', id: 'matchdekho_matches', name: 'MatchDekho • Matches' }],
  idPrefixes: ['matchdekho:']
};

function readAuthorizedStreams() {
  try {
    const parsed = JSON.parse(fs.readFileSync(STREAMS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

async function getMatches() {
  const response = await fetch(BASE, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; MatchDekhoStremioAddon/1.0)' }
  });
  if (!response.ok) throw new Error(`MatchDekho returned HTTP ${response.status}`);
  const html = await response.text();
  const $ = cheerio.load(html);
  const found = new Map();

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    const title = cleanText($(el).text());
    if (!href || !title || title.length < 4) return;
    let url;
    try { url = new URL(href, BASE).href; } catch { return; }
    if (!url.startsWith(BASE) || url === BASE || found.has(url)) return;
    const context = cleanText($(el).closest('article, li, .card, .match, .event').text()) || title;
    if (!/match|live|cricket|football|soccer|score|vs|v\.|today|tomorrow/i.test(context + ' ' + title)) return;
    found.set(url, { url, title, description: context.slice(0, 700) });
  });

  return [...found.values()].slice(0, 100);
}

const builder = new addonBuilder(manifest);

builder.defineCatalogHandler(async ({ type, id }) => {
  if (type !== 'other' || id !== 'matchdekho_matches') return { metas: [] };
  try {
    const matches = await getMatches();
    return {
      metas: matches.map((match, index) => ({
        id: `matchdekho:${Buffer.from(match.url).toString('base64url')}`,
        type: 'other',
        name: match.title,
        description: `${match.description}\n\nMatchDekho page: ${match.url}`,
        poster: 'https://matchdekho.in/favicon.ico',
        releaseInfo: 'MatchDekho'
      }))
    };
  } catch (error) {
    console.error('Catalog scrape failed:', error.message);
    return { metas: [] };
  }
});

builder.defineMetaHandler(async ({ type, id }) => {
  if (type !== 'other' || !id.startsWith('matchdekho:')) return { meta: null };
  try {
    const url = Buffer.from(id.slice('matchdekho:'.length), 'base64url').toString();
    if (!url.startsWith(BASE)) return { meta: null };
    const matches = await getMatches();
    const match = matches.find(item => item.url === url);
    return { meta: match ? {
      id, type: 'other', name: match.title,
      description: `${match.description}\n\nOpen the MatchDekho page for details: ${match.url}`,
      poster: 'https://matchdekho.in/favicon.ico'
    } : null };
  } catch {
    return { meta: null };
  }
});

builder.defineStreamHandler(async ({ type, id }) => {
  if (type !== 'other') return { streams: [] };
  const configured = readAuthorizedStreams().filter(item =>
    item && item.id === id && typeof item.url === 'string' &&
    /^https:\/\//i.test(item.url)
  );
  const streams = configured.map(item => ({
    title: item.title || 'Authorized stream',
    url: item.url
  }));
  return { streams };
});

const addon = builder.getInterface();
serveHTTP(addon, { port: PORT });
console.log(`MatchDekho Stremio add-on running at http://127.0.0.1:${PORT}/manifest.json`);
