const { addonBuilder, serveHTTP } = require('stremio-addon-sdk');
const cheerio = require('cheerio');

const SITE = new URL('https://matchdekho.in/');
const PORT = Number(process.env.PORT || 7000);
const CACHE_MS = 120000;
let cache = { at: 0, metas: [] };

const manifest = {
  id: 'community.matchdekho.sports',
  version: '1.1.0',
  name: 'MatchDekho Sports',
  description: 'Browse public MatchDekho sports match listings and schedules.',
  resources: ['catalog', 'meta'],
  types: ['other'],
  catalogs: [{ type: 'other', id: 'matchdekho_matches', name: 'MatchDekho • Matches' }],
  idPrefixes: ['matchdekho:']
};

const clean = value => String(value || '').replace(/\s+/g, ' ').trim();

function safeUrl(href) {
  try {
    const url = new URL(href, SITE);
    return url.protocol === 'https:' && url.hostname === SITE.hostname ? url.href : null;
  } catch {
    return null;
  }
}

function makeId(url) {
  return 'matchdekho:' + Buffer.from(url).toString('base64url');
}

function decodeId(id) {
  try {
    if (!id.startsWith('matchdekho:')) return null;
    const url = Buffer.from(id.slice('matchdekho:'.length), 'base64url').toString();
    return safeUrl(url);
  } catch {
    return null;
  }
}

function findPoster($, element) {
  const image = $(element).find('img').first();
  const source = image.attr('src') || image.attr('data-src') ||
    image.attr('data-lazy-src') || image.attr('data-original');
  if (!source) return 'https://matchdekho.in/favicon.ico';
  try {
    const url = new URL(source, SITE);
    return url.protocol === 'https:' ? url.href : 'https://matchdekho.in/favicon.ico';
  } catch {
    return 'https://matchdekho.in/favicon.ico';
  }
}

async function fetchPage(url) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; MatchDekhoStremio/1.1)' },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`MatchDekho returned HTTP ${response.status}`);
  return response.text();
}

async function getMatches() {
  if (Date.now() - cache.at < CACHE_MS && cache.metas.length) return cache.metas;

  const $ = cheerio.load(await fetchPage(SITE.href));
  const found = new Map();

  $('a[href]').each((_, anchor) => {
    const url = safeUrl($(anchor).attr('href'));
    if (!url || url === SITE.href || found.has(url)) return;

    const pathname = new URL(url).pathname.toLowerCase();
    let container = $(anchor);
    let context = clean(container.text());

    // Walk up the DOM to capture the match card's teams, competition and status.
    for (let depth = 0; depth < 6 && container.length; depth++, container = container.parent()) {
      const candidate = clean(container.text());
      if (candidate.length > context.length && candidate.length < 1600) context = candidate;
      if (candidate.length > 20 && candidate.length < 1600 &&
          /(\bvs\b|\blive\b|cricket|football|soccer|formula 1|highlights?)/i.test(candidate)) {
        break;
      }
    }

    const label = clean($(anchor).text());
    const pathLooksRelevant = /^\/(live|cricket|football|schedule|match)(\/|$)/.test(pathname);
    const textLooksRelevant = /(\bvs\b|\blive\b|cricket|football|soccer|formula 1|highlights?)/i.test(context + ' ' + label);
    if (!pathLooksRelevant && !textLooksRelevant) return;

    let title = context || label || 'Sports match';
    title = title.replace(/\b(watch now|watch free|watch|live now)\b/ig, ' ')
      .replace(/\s+/g, ' ').trim();
    if (title.length < 4) title = label || 'Sports match';
    if (title.length > 150) title = title.slice(0, 147) + '...';

    found.set(url, {
      id: makeId(url),
      type: 'other',
      name: title,
      description: `${(context || title).slice(0, 850)}\n\nSource: MatchDekho\nMatch page: ${url}`,
      poster: findPoster($, anchor),
      posterShape: 'landscape',
      releaseInfo: 'MatchDekho'
    });
  });

  cache = { at: Date.now(), metas: [...found.values()].slice(0, 100) };
  return cache.metas;
}

const builder = new addonBuilder(manifest);

builder.defineCatalogHandler(async ({ type, id }) => {
  if (type !== 'other' || id !== 'matchdekho_matches') return { metas: [] };
  try {
    return { metas: await getMatches() };
  } catch (error) {
    console.error('MatchDekho catalog error:', error.message);
    return { metas: [] };
  }
});

builder.defineMetaHandler(async ({ type, id }) => {
  if (type !== 'other') return { meta: null };
  const url = decodeId(id);
  if (!url) return { meta: null };

  try {
    const $ = cheerio.load(await fetchPage(url));
    const name = clean(
      $('meta[property="og:title"]').attr('content') || $('title').text()
    ) || 'MatchDekho match';
    const description = clean(
      $('meta[property="og:description"]').attr('content') ||
      $('meta[name="description"]').attr('content')
    );
    const poster = safeUrl($('meta[property="og:image"]').attr('content')) ||
      'https://matchdekho.in/favicon.ico';

    return {
      meta: {
        id, type: 'other', name,
        description: `${description}\n\nSource: MatchDekho\nMatch page: ${url}`,
        poster, posterShape: 'landscape'
      }
    };
  } catch (error) {
    console.error('MatchDekho metadata error:', error.message);
    return { meta: null };
  }
});

serveHTTP(builder.getInterface(), { port: PORT, hostname: '0.0.0.0' });
console.log(`MatchDekho Sports add-on listening on port ${PORT}`);
