#!/usr/bin/env node
// Builds one real, static HTML page per country from data/collection.json,
// so search engines and link previews see the coins without running app.js.
//
//   country/index.html          A–Z list of every country page
//   country/{slug}/index.html   one page per country, coins listed in the HTML
//   index.html                  the static country list between the
//                               <!-- country-list:start/end --> markers, and the
//                               title between <!-- home-title:start/end -->
//   sitemap.xml                 real URLs only (no #/ fragments)
//
// Run after build-data:  node scripts/build-country-pages.js
// The pages are GENERATED: edit this script or the data, never the output.

'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://samsm.vercel.app/coins/';
const PERSON = 'https://samsm.vercel.app/#person';
const WEBSITE = SITE + '#website';
const OG_IMAGE = SITE + 'assets/og-cover.png';
const CSS_VERSION = '58';

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/collection.json'), 'utf8'));

// Hand-built scroll stories that belong with a country. Titles only, no counts.
const STORIES = {
  in: [{ href: 'india.html', label: 'Three Metals: the India 5 rupee story' }],
  cn: [{ href: 'china.html', label: 'The Middle Kingdom: Lunar Zodiac and Sacred Mountains' }],
  gb: [{ href: 'timeline.html', label: 'The Round Pound timeline' }],
};

/* ---------------- helpers ---------------- */

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Readable URL slug from the country label: "Côte d’Ivoire" -> "cote-divoire".
function urlSlug(label) {
  return label.normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[’'`]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function years(a, b) {
  if (!a && !b) return '';
  if (!b || a === b) return String(a || b);
  return a + '–' + b;
}

// "from the United States", "from India"
const THE = /^(United |Netherlands$|Philippines$)/;
function theName(label) { return THE.test(label) ? 'the ' + label : label; }

function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

function allCoins(c) {
  const out = [];
  c.issuers.forEach(i => i.authorities.forEach(a => a.coins.forEach(coin => out.push({ coin, issuer: i, authority: a }))));
  return out;
}

// "2 Afghanis, 5 Afghanis and 10 Afghanis" style list of distinct denominations.
function denomList(c, max) {
  const seen = [];
  allCoins(c).forEach(({ coin }) => {
    // drop nicknames: 1 Cent "Lincoln Cent" -> 1 Cent
    const d = (coin.denomination || '').replace(/\s*["“].*$/, '').trim();
    if (d && seen.indexOf(d) < 0) seen.push(d);
  });
  const shown = seen.slice(0, max);
  const more = seen.length - shown.length;
  if (more > 0) return shown.join(', ') + ' and more';
  if (shown.length < 2) return shown.join('');
  return shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1];
}

function trimTo(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
}

function coinName(coin) {
  return coin.denomination + (coin.variant ? ' (' + coin.variant + ')' : '');
}

const countries = data.countries.map(c => Object.assign({}, c, { url: urlSlug(c.label) }));
const slugs = new Set();
countries.forEach(c => {
  if (!c.url || slugs.has(c.url)) throw new Error('Duplicate or empty URL slug for ' + c.label);
  slugs.add(c.url);
});

/* ---------------- shared page chrome ---------------- */

function head(o) {
  return `<!doctype html>
<html lang="en">
<head><script async src="https://samsm.vercel.app/assets/gtm.js"></script>
<meta charset="utf-8">
<meta name="author" content="Sameer Shreenivas Mittimani">
<meta name="copyright" content="© 2026-2027 Sameer Shreenivas Mittimani. All rights reserved. Photos, logos, quotes and work by other people belong to them.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${o.url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="World of Coins">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${o.url}">
<meta property="og:image" content="${esc(o.image || OG_IMAGE)}">
<meta name="twitter:card" content="${o.image ? 'summary' : 'summary_large_image'}">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.description)}">
<meta name="twitter:image" content="${esc(o.image || OG_IMAGE)}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2245%22 fill=%22%23e7e5e1%22 stroke=%22%23ff5a36%22 stroke-width=%226%22/></svg>">
<script>try{var t=localStorage.getItem('sameer-portfolio-theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}catch(e){}</script><script>try{if(sessionStorage.getItem('sameer-neon')){document.documentElement.dataset.theme='dark';document.documentElement.dataset.look='neon';document.write('<link rel="stylesheet" id="neon-css" href="https://samsm.vercel.app/assets/neon.css">')}}catch(e){}</script>
<link rel="stylesheet" href="https://samsm.vercel.app/assets/fonts.css">
<link rel="stylesheet" href="https://samsm.vercel.app/assets/soft.css">
<link rel="stylesheet" href="${o.base}assets/style.css?v=${CSS_VERSION}">
<link rel="stylesheet" href="${o.base}assets/country.css?v=${CSS_VERSION}">
<script type="application/ld+json">${JSON.stringify(o.jsonld)}</script>
</head>
<body class="static-page">

<script src="https://samsm.vercel.app/assets/frame.js" data-site="coins"></script>
`;
}

function foot() {
  return `
<footer class="site-footer">
  <div class="wrap">
    <p>A personal numismatic collection, catalogued with <a href="https://en.numista.com" target="_blank" rel="noopener">Numista</a>. Flags via <a href="https://flagcdn.com" target="_blank" rel="noopener">flagcdn</a>.</p>
  </div>
</footer>
</body>
</html>
`;
}

function crumbs(items) {
  return '<nav class="crumbs" aria-label="Breadcrumb">' + items.map((it, i) =>
    (i ? '<span class="crumb-sep" aria-hidden="true">/</span>' : '') +
    (it.href ? '<a href="' + it.href + '">' + esc(it.label) + '</a>' : '<span aria-current="page">' + esc(it.label) + '</span>')
  ).join('') + '</nav>';
}

function breadcrumbLd(id, items) {
  return {
    '@type': 'BreadcrumbList', '@id': id,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  };
}

function flagImg(c, base, size) {
  const h = Math.round(size * .75);
  if (c.iso2) return '<span class="cp-flag s-window"><img src="https://flagcdn.com/w160/' + esc(c.iso2) + '.png" alt="Flag of ' + esc(c.label) + '" width="' + size + '" height="' + h + '"></span>';
  if (c.localFlag) return '<span class="cp-flag s-window"><img src="' + base + esc(c.localFlag) + '" alt="Flag of ' + esc(c.label) + '" width="' + size + '" height="' + h + '"></span>';
  return '<span class="cp-badge" aria-hidden="true">' + esc(c.badge || (c.issuers[0] && c.issuers[0].badge) || c.label.slice(0, 2).toUpperCase()) + '</span>';
}

/* ---------------- country page ---------------- */

function coinRow(coin, c, base, eager) {
  const name = coinName(coin);
  const alt = c.label + ' ' + name + (coin.year ? ', ' + coin.year : '');
  const img = coin.hasImage
    ? '<img src="' + base + esc(coin.front) + '" alt="' + esc(alt) + '" width="72" height="72"' + (eager ? '' : ' loading="lazy"') + ' decoding="async">'
    : '<span class="cp-noimg" aria-hidden="true"></span>';
  const size = [coin.diameter && coin.diameter + ' mm', coin.weight && coin.weight + ' g'].filter(Boolean).join(' · ');
  return '<tr>' +
    '<td class="cp-img">' + img + '</td>' +
    '<td class="cp-name" data-label="Coin"><strong>' + esc(coin.denomination) + '</strong>' +
      (coin.variant ? '<span class="cp-variant">' + esc(coin.variant) + '</span>' : '') + '</td>' +
    '<td data-label="Year">' + esc(coin.year || '—') + '</td>' +
    '<td data-label="Metal">' + esc(coin.composition || '—') + '</td>' +
    '<td data-label="Size">' + esc(size || '—') + '</td>' +
    '<td data-label="Reference">' + esc(coin.reference || '—') + '</td>' +
    '<td class="cp-link">' + (coin.numistaUrl ? '<a href="' + esc(coin.numistaUrl) + '" target="_blank" rel="noopener">Numista<span class="sr-only"> record for ' + esc(alt) + '</span> ↗</a>' : '') + '</td>' +
    '</tr>';
}

function coinTable(authority, c, base, counter) {
  const sorted = authority.coins.slice().sort((a, b) =>
    (a.sortValue || 0) - (b.sortValue || 0) || (a.yearNum || 0) - (b.yearNum || 0));
  return '<div class="cp-table-wrap"><table class="cp-table">' +
    '<thead><tr><th scope="col"><span class="sr-only">Photo</span></th><th scope="col">Coin</th><th scope="col">Year</th><th scope="col">Metal</th><th scope="col">Size</th><th scope="col">Reference</th><th scope="col"><span class="sr-only">Link</span></th></tr></thead>' +
    '<tbody>' + sorted.map(coin => coinRow(coin, c, base, counter.n++ < 4)).join('') + '</tbody></table></div>';
}

// The heading is one step below what stands above it: the issuer's h2, or the page's h1.
function authorityBlock(a, c, base, counter, showHeading, tag) {
  const title = [a.label, a.era && '(' + a.era + ')'].filter(Boolean).join(' ');
  return '<section class="cp-authority">' +
    (showHeading ? '<' + tag + '>' + esc(title) + ' <span class="cp-count">' + plural(a.count, 'coin', 'coins') + '</span></' + tag + '>' : '') +
    coinTable(a, c, base, counter) + '</section>';
}

function issuerBlock(i, c, base, counter, multi) {
  const showAuth = i.authorities.length > 1 || !!(i.authorities[0] && i.authorities[0].label && i.authorities[0].label !== i.label);
  let html = '<section class="cp-issuer" id="' + esc(i.slug) + '">';
  if (multi) {
    html += '<h2>' + esc(i.label) + (i.era ? ' <span class="cp-era">' + esc(i.era) + '</span>' : '') + '</h2>';
    html += '<p class="cp-meta">' + plural(i.count, 'coin', 'coins') + (years(i.yearMin, i.yearMax) ? ', ' + years(i.yearMin, i.yearMax) : '') +
      (i.currencies && i.currencies.length ? ' · ' + esc(i.currencies.join(', ')) : '') + '</p>';
    if (i.note) html += '<p class="cp-note">' + esc(i.note) + '</p>';
  } else if (i.currencies && i.currencies.length) {
    html += '<p class="cp-meta">Currency: ' + esc(i.currencies.join(', ')) + '</p>';
  }
  html += i.authorities.map(a => authorityBlock(a, c, base, counter, showAuth, multi ? 'h3' : 'h2')).join('');
  return html + '</section>';
}

function countryPage(c) {
  const base = '../../';
  const url = SITE + 'country/' + c.url + '/';
  const span = years(c.yearMin, c.yearMax);
  const title = c.label + ' Coins' + (span ? ' (' + span + ')' : '') + ' — World of Coins';
  const intro = (c.speciality && c.speciality[0]) || '';
  const description = trimTo(
    plural(c.count, 'coin', 'coins') + ' from ' + theName(c.label) + (span ? ', ' + span : '') +
    ', in a personal collection: ' + denomList(c, 4) + '. Years, metals, sizes and catalogue references' +
    (intro ? '. ' + intro : '.'), 158);
  const coins = allCoins(c);
  const firstImg = coins.find(x => x.coin.hasImage);
  const image = firstImg ? SITE + firstImg.coin.front : null;

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url + '#webpage', url, name: title, description,
        inLanguage: 'en',
        isPartOf: { '@id': WEBSITE },
        author: { '@id': PERSON },
        about: { '@type': 'Country', name: c.label },
        breadcrumb: { '@id': url + '#breadcrumb' },
        mainEntity: { '@id': url + '#coins' },
        ...(image ? { primaryImageOfPage: { '@type': 'ImageObject', url: image } } : {}),
      },
      {
        '@type': 'ItemList', '@id': url + '#coins',
        name: c.label + ' coins in the collection', numberOfItems: coins.length,
        itemListElement: coins.map(({ coin }, n) => ({
          '@type': 'ListItem', position: n + 1,
          item: Object.assign({
            '@type': 'Thing',
            name: c.label + ' ' + coinName(coin) + (coin.year ? ' ' + coin.year : ''),
          }, coin.hasImage ? { image: SITE + coin.front } : {}, coin.numistaUrl ? { sameAs: coin.numistaUrl } : {}),
        })),
      },
      breadcrumbLd(url + '#breadcrumb', [
        { name: 'Home', url: 'https://samsm.vercel.app/' },
        { name: 'World of Coins', url: SITE },
        { name: 'Countries', url: SITE + 'country/' },
        { name: c.label, url },
      ]),
      { '@type': 'WebSite', '@id': WEBSITE, url: SITE, name: 'World of Coins', publisher: { '@id': PERSON } },
      { '@type': 'Person', '@id': PERSON, name: 'Sameer Shreenivas Mittimani', url: 'https://samsm.vercel.app/' },
    ],
  };

  const multi = c.issuers.length > 1;
  const counter = { n: 0 };
  const stories = STORIES[c.slug] || [];

  let body = '<main class="wrap cp-main">' +
    // no second path here: the buttons in the top bar show it, and Google reads it from the structured data
    '<header class="cp-head">' + flagImg(c, base, 96) +
      '<div><h1>' + esc(c.label) + ' coins</h1>' +
      '<p class="cp-sub">' + plural(c.count, 'coin', 'coins') + (span ? ' · ' + span : '') +
        (multi ? ' · ' + plural(c.issuers.length, 'issuer', 'issuers') : '') + (c.region ? ' · ' + esc(c.region) : '') + '</p></div>' +
    '</header>';
  if (c.speciality && c.speciality.length) {
    body += '<div class="cp-intro">' + c.speciality.map(p => '<p>' + esc(p) + '</p>').join('') + '</div>';
  }
  body += '<p class="cp-actions"><a class="s-btn s-btn-main" href="' + base + '#/c/' + esc(c.slug) + '">See the coins up close, front and back</a>' +
    stories.map(s => '<a class="s-btn" href="' + base + s.href + '">' + esc(s.label) + '</a>').join('') + '</p>';
  if (multi) {
    body += '<nav class="cp-toc" aria-label="Issuers"><h2 class="cp-toc-title">Issuers</h2><ul>' +
      c.issuers.map(i => '<li><a href="#' + esc(i.slug) + '">' + esc(i.label) + ' <span>' + i.count + '</span></a></li>').join('') +
      '</ul></nav>';
  }
  body += c.issuers.map(i => issuerBlock(i, c, base, counter, multi)).join('');

  // Neighbours in the same region, so every page links onward.
  const near = countries.filter(o => o.region === c.region && o.slug !== c.slug);
  if (near.length) {
    body += '<nav class="cp-more" aria-label="More countries"><h2>More from ' + esc(c.region) + '</h2><ul class="cp-country-list">' +
      near.map(o => '<li><a href="../' + o.url + '/">' + esc(o.label) + ' <span>' + o.count + '</span></a></li>').join('') +
      '</ul><p><a href="../">All countries</a></p></nav>';
  }
  body += '</main>';

  return head({ title, description, url, base, image, jsonld }) + body + foot();
}

/* ---------------- country index ---------------- */

function regionGroups() {
  const groups = {};
  countries.forEach(c => { (groups[c.region || 'Other'] = groups[c.region || 'Other'] || []).push(c); });
  return Object.keys(groups).sort().map(r => ({
    region: r, items: groups[r].slice().sort((a, b) => a.label.localeCompare(b.label)),
  }));
}

function countryIndex() {
  const base = '../';
  const url = SITE + 'country/';
  const title = 'Coins by Country — World of Coins';
  const description = 'Every country in a personal world-coin collection, grouped by region. Each page lists the coins held, with years, metals, sizes and catalogue references.';
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url + '#webpage', url, name: title, description, inLanguage: 'en',
        isPartOf: { '@id': WEBSITE }, author: { '@id': PERSON }, breadcrumb: { '@id': url + '#breadcrumb' },
        mainEntity: {
          '@type': 'ItemList', numberOfItems: countries.length,
          itemListElement: countries.map((c, n) => ({ '@type': 'ListItem', position: n + 1, name: c.label, url: SITE + 'country/' + c.url + '/' })),
        },
      },
      breadcrumbLd(url + '#breadcrumb', [
        { name: 'Home', url: 'https://samsm.vercel.app/' },
        { name: 'World of Coins', url: SITE },
        { name: 'Countries', url },
      ]),
      { '@type': 'WebSite', '@id': WEBSITE, url: SITE, name: 'World of Coins', publisher: { '@id': PERSON } },
      { '@type': 'Person', '@id': PERSON, name: 'Sameer Shreenivas Mittimani', url: 'https://samsm.vercel.app/' },
    ],
  };
  const body = '<main class="wrap cp-main">' +
    '<header class="cp-head"><div><h1>Coins by country</h1>' +
    '<p class="cp-sub">' + plural(countries.length, 'country', 'countries') + ', grouped by region</p></div></header>' +
    '<p class="cp-actions"><a class="s-btn s-btn-main" href="' + base + '">Explore them on the world map</a></p>' +
    regionGroups().map(g =>
      '<section class="cp-region"><h2>' + esc(g.region) + '</h2><ul class="cp-country-list">' +
      g.items.map(c => '<li><a href="' + c.url + '/">' + esc(c.label) + ' <span>' + c.count + '</span></a></li>').join('') +
      '</ul></section>').join('') +
    '</main>';
  return head({ title, description, url, base, jsonld }) + body + foot();
}

/* ---------------- hub title and list (inside index.html) ---------------- */

// The same title app.js draws in renderHome(), so the page has its h1 before any script runs.
function hubTitle() {
  return '<!-- home-title:start (generated by scripts/build-country-pages.js) -->\n' +
    '<section class="hero">\n' +
    '  <div class="s-dial hero-dial" aria-hidden="true"><div class="s-dial-disc"></div></div>\n' +
    '  <h1>A cabinet of <em>' + data.totalCoins + '</em> coins</h1>\n' +
    '  <p>Collected by hand and catalogued one at a time, from ' + data.countryCount + ' countries and ' + data.issuerCount + ' separate issuing authorities. Open a drawer to begin.</p>\n' +
    '</section>\n<!-- home-title:end -->';
}

function hubList() {
  return '<!-- country-list:start (generated by scripts/build-country-pages.js) -->\n' +
    '<nav class="wrap static-countries" aria-labelledby="static-countries-title">\n' +
    '  <h2 id="static-countries-title">Country pages</h2>\n' +
    '  <p class="static-stories">Scroll stories: <a href="india.html">Three Metals (India)</a> · <a href="china.html">The Middle Kingdom (China)</a> · <a href="timeline.html">The Round Pound (UK)</a> · <a href="country/">All countries by region</a></p>\n' +
    '  <ul class="cp-country-list">\n' +
    countries.slice().sort((a, b) => a.label.localeCompare(b.label))
      .map(c => '    <li><a href="country/' + c.url + '/">' + esc(c.label) + ' <span>' + c.count + '</span></a></li>').join('\n') +
    '\n  </ul>\n</nav>\n<!-- country-list:end -->';
}

/* ---------------- sitemap ---------------- */

function sitemap() {
  const urls = [
    SITE,
    SITE + 'country/',
    ...countries.slice().sort((a, b) => a.url.localeCompare(b.url)).map(c => SITE + 'country/' + c.url + '/'),
    SITE + 'india.html',
    SITE + 'china.html',
    SITE + 'timeline.html',
    SITE + 'world-map-svg-india-complete/',
  ];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url><loc>' + u + '</loc></url>').join('\n') + '\n</urlset>\n';
}

/* ---------------- write ---------------- */

// Line endings like the ones of this file, so a rebuild changes nothing else.
const EOL = fs.readFileSync(__filename, 'utf8').includes('\r\n') ? '\r\n' : '\n';
function write(file, text) { fs.writeFileSync(file, text.replace(/\r?\n/g, EOL)); }

const outDir = path.join(ROOT, 'country');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
write(path.join(outDir, 'index.html'), countryIndex());
countries.forEach(c => {
  fs.mkdirSync(path.join(outDir, c.url), { recursive: true });
  write(path.join(outDir, c.url, 'index.html'), countryPage(c));
});

// slug map for app.js (ISO2/site slug -> page folder)
write(path.join(ROOT, 'data/country-pages.json'),
  JSON.stringify(Object.fromEntries(countries.map(c => [c.slug, c.url])), null, 0) + '\n');

const indexPath = path.join(ROOT, 'index.html');
let index = fs.readFileSync(indexPath, 'utf8');
[['country-list', hubList()], ['home-title', hubTitle()]].forEach(([mark, html]) => {
  const re = new RegExp('<!-- ' + mark + ':start[\\s\\S]*?<!-- ' + mark + ':end -->');
  if (!re.test(index)) throw new Error('index.html is missing the ' + mark + ' markers');
  index = index.replace(re, () => html);
});
write(indexPath, index);

write(path.join(ROOT, 'sitemap.xml'), sitemap());

console.log('Wrote ' + countries.length + ' country pages + country/index.html, updated index.html and sitemap.xml');
