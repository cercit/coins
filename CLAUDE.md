# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**World of Coins** — a personal numismatic collection site (674 coins, 102 countries, 121 issuing authorities). Browsable by interactive world map and flag grid. Hosted at **cercit.github.io/coins** via GitHub Pages. Owner: Sameer Shreenivas Mittimani (Numista handle: dhuryodhana).

**Repo is private** — never make public or push without explicit user approval.

## Commands

```bash
npm run serve              # static file server at http://localhost:4321
npm run build-data         # rebuild collection.json from Numista CSV (also runs check-prose)
npm run check-prose        # validate speciality.json against collection data
npm run build-pages        # regenerate country/*/index.html, the hub country list and sitemap.xml
npm run process-images     # background removal + resize + WebP → assets/coins/
npm run build-world-map    # regenerate world-map.svg from GeoJSON source
npm test                   # node --test assets/map-utils.test.js
```

The dev server is also in the parent workspace's `.claude/launch.json` as `coins-site` (port 4321).

## Folder structure

```
index.html                   Entry point — world map + flag grid + coin browser
timeline.html                Immersive Round Pound timeline (1983–2015), standalone scroll experience
                             Dark theme, gold (#edbc1d), EB Garamond + Cormorant Garamond fonts
                             Scroll-driven: parallax, floating coins, greyscale photo bg, particles, flip-to-reveal
                             Frosted-glass text panels, CSS scroll-snap scenes, fixed prev/next arrows
                             7 chapters, 38 coins, historical "Meanwhile" context per year
                             Replaces the old #/x/round-pound exhibition (app.js redirects here)
china.html                   "The Middle Kingdom" — immersive China scroll experience, standalone
                             Imperial red (#e0454a) + gold (#e8b64c) on near-black (#0d0708)
                             Noto Serif SC + Cormorant Garamond fonts, large Chinese character watermarks
                             Sepia-toned desaturated photo backgrounds, frosted-glass panels, scroll-snap, arrows
                             2 chapters, 15 coins: Lunar Zodiac (11) then Sacred Mountains (4)
                             Serves both #/x/china-lunar and #/x/china-mountains
india.html                   "Three Metals" — India 5 Rupee scroll experience, standalone
                             Indigo (#0b0916) with saffron (#f4a63c) + India green (#4aa876)
                             Cormorant Garamond + EB Garamond. English only, no Devanagari
                             Latin year watermark per scene (.scene-mark), big "5" on the hero
                             3 chapters by ALLOY, not by date: copper-nickel, stainless steel, nickel brass
                             31 coin types, 1985–2026. Coin rim tinted to its real metal via .era-* classes
                             Spec line carries real data from collection.json: diameter, weight, KM ref
                             Serves #/x/india-five-rupees
mockup-museum.html           Exhibition mockup page (design prototype)
country/                     GENERATED static pages, one per country (country/{name-slug}/index.html)
                             plus country/index.html (A-Z by region). Built by scripts/build-country-pages.js
                             from collection.json: coins listed in the HTML, unique title/description,
                             canonical, OG, JSON-LD (CollectionPage + ItemList, author = #person).
                             Never hand-edit; rerun `npm run build-pages`. The same script rewrites the
                             static country list in index.html (between country-list markers),
                             data/country-pages.json (slug -> page folder, read by app.js) and sitemap.xml.
                             World-map countries are real <a href="country/.../"> links; a plain click
                             is intercepted and opens the app's #/c/ view instead.
404.html                     GitHub Pages 404
llms.txt                     LLM-friendly site description for AI crawlers
robots.txt / sitemap.xml     SEO

assets/
  app.js                     Client-side routing, rendering, guilloché rosette, world map interaction
  style.css                  Design system (dark theme, gold accents, Cormorant Garamond + Inter)
  map-utils.js               Pure map helpers (country index, colour buckets, ARIA labels)
  map-utils.test.js          Unit tests for map-utils
  world-map.svg              Robinson projection, one <path> per country with data-iso attribute
  og-cover.png               Open Graph social share image
  history-cn/                36 royalty-free Unsplash background photos for china.html
  history-in/                36 royalty-free Unsplash background photos for india.html
  coins/                     1234 processed coin images: {nNumber}_front.webp, {nNumber}_back.webp
  flags/                     Country flag images

data/
  collection.json            GENERATED — full Country > Issuer > Authority > Coin tree (never hand-edit)
  speciality.json            HAND-WRITTEN — per-country prose write-ups, keyed by ISO2 slug
  annotations.json           HAND-WRITTEN — specimen-level corrections keyed by Numista N#
  exhibition.json            HAND-WRITTEN — curated exhibition/series definitions with match criteria

scripts/
  build-data.js              Reads Numista CSV export → builds collection.json
  registry.js                Country/issuer → ISO2, flag URL, badge, era, region metadata
  check-prose.js             Validates speciality.json claims against collection data
  process-images.js          Background removal + resize (sharp) → WebP coin images
  build-world-map.js         GeoJSON → SVG world map generator
  world-india-complete.geo.json  Natural Earth geometry with India's official borders

world-map-svg-india-complete/   Standalone reusable world map package (public domain)
  build-world-map.js            Generator script
  world-map.svg                 The SVG output
  world-india-complete.geo.json Source geometry
  index.html                   Demo/preview page
  README.md / LICENSE          Documentation and public domain license

deliverables/                Presentation decks and concept mockups
docs/superpowers/plans/      Planning documents
tmp/                         Scratch/temporary work (not committed)
```

## Architecture

### No build step for viewing

`index.html` loads `assets/app.js` which renders everything client-side from `data/collection.json`. No bundler, no framework, no transpilation. The build scripts only run when regenerating data from a fresh Numista CSV export or processing new coin photos.

### Data pipeline

```
Numista CSV export  →  scripts/build-data.js  →  data/collection.json
                       ├── scripts/registry.js      (country/issuer → ISO2, flags, era)
                       ├── data/speciality.json      (hand-written country prose, merged at build)
                       └── data/annotations.json     (specimen corrections by N#)

Raw photos (../Numesta/images/)  →  scripts/process-images.js  →  assets/coins/*.webp
GeoJSON source                   →  scripts/build-world-map.js →  assets/world-map.svg
```

`build-data` reads the CSV path from `$COINS_CSV` env var, defaulting to `~/Downloads/dhuryodhana_export (2).csv`. The CSV has duplicate column names (Grade, Weight, Size appear twice — coin vs slab grading), so it is parsed **positionally**, not by header name.

### Collection hierarchy

Coins are organised **Country → Issuer → Ruling authority**. A country with multiple issuers (e.g. India: Chola, British India, five princely states, Republic) shows issuers first. Single-issuer countries go straight to coins. Within a tray, coins sort by **denomination** (smallest to largest), grouped by ruler.

### Client-side rendering (assets/app.js)

- Hash-based routing:
  - `#/` — home (world map + flag grid)
  - `#/c/{countrySlug}` — country view (issuers or coins)
  - `#/c/{countrySlug}/{issuerSlug}` — issuer coins
  - `#/x` — exhibition hall (all curated series)
  - `#/x/{seriesSlug}` — single exhibition. Standalone pages are listed in `STANDALONE_EXHIBITIONS` in app.js: `round-pound` → timeline.html, `china-lunar` / `china-mountains` → china.html, `india-five-rupees` → india.html
  - `#/countries` — full country list
- World map: SVG paths with `data-iso` attributes, coloured copper-to-gold by coin count
- Continent selector zooms the map frame
- Guilloché rosette: live-drawn hypotrochoid in the hero section
- Reeded edge header decoration
- Coin cards show front image, denomination, year; coins without photos show outline + "Photo to come"

### Exhibition system

`data/exhibition.json` defines curated sub-collections (Round Pound, China Lunar Zodiac, etc.). Each entry has:
- `match` criteria (countrySlug, issuerSlug, denomination, shape, yearMax)
- `designs` metadata with designer, nation, edge inscription
- Narrative intro/closing text
- Theme identifier for styling

**Round Pound** (`#/x/round-pound`) redirects to `timeline.html` — an immersive standalone scroll experience with all 38 UK round pound coins (1983–2015), organised in 7 chapters. Features: parallax hero, floating coin animations, greyscale photo scene backgrounds, frosted-glass text panels, CSS scroll-snap scenes with fixed prev/next arrow buttons, scroll progress bar, gold particle effects, click-to-flip on every coin, and "Meanwhile" historical context for each year.

**China** — both `#/x/china-lunar` and `#/x/china-mountains` redirect to `china.html` ("The Middle Kingdom"), which runs the two series back to back in one scroll, 15 coins across 2 chapters:

- **Lunar Zodiac** — 11 coins, 10 Yuan bimetallic, 2016–2026. The 2015 Goat is missing from the collection.
- **Sacred Mountains** — 4 coins, 5 Yuan brass, 2019–2022, all UNESCO sites. Struck on square blanks with rounded corners, so these coins render with a squared-off frame (`border-radius: 16%`) rather than the usual circle.

Same architecture as timeline.html but a distinct Chinese theme: imperial red (#e0454a) and gold (#e8b64c) on near-black (#0d0708), Noto Serif SC + Cormorant Garamond, and a large Chinese character watermark behind each scene (猴 鸡 狗 猪 鼠 牛 虎 兔 龙 蛇 马 for the zodiac, 泰山 武夷山 峨眉山 黄山 for the mountains). Backgrounds come from `assets/history-cn/` and are rendered desaturated with a warm sepia cast — not the flat greyscale used on timeline.html.

**India** — `#/x/india-five-rupees` redirects to `india.html` ("Three Metals"), 31 coin types across 1985–2026. Organised by **alloy rather than by date**, which is the point of the page: copper-nickel (1985–2006, 10 coins), stainless steel (2004–2007, 8), nickel brass (2009–2026, 13). India kept changing the alloy because the metal in the coin came to be worth more than its face value, and coins were being melted down. Each coin's rim is tinted to the metal it was actually struck in via `.era-cuni` / `.era-steel` / `.era-brass`, which set a `--metal` custom property. Indigo (#0b0916) with saffron (#f4a63c) and India green (#4aa876). The page is English only — no Devanagari — with the year as a Latin watermark behind each scene.

Instead of a "That year" history block, each coin ends with a spec line built from real `collection.json` fields: denomination, composition, diameter, weight, KM reference. That makes the shrinking visible in the data, 31.1 mm and 12.6 g in 1985 down to 25 mm and 6.74 g in 2025.

**There is no mint field in the Numista export.** Do not add per-coin mint attributions unless the data arrives from somewhere real. India struck these at four mints (Mumbai, Kolkata, Hyderabad, Noida) identified by a mark under the year, and a single coin type is often struck at several, so it cannot be inferred from the type alone.

Note the count vocabulary: the collection holds **39 physical 5-rupee coins**, **31 distinct N numbers** (what the page shows as scenes, called "types"), and **27 distinct variant strings** (what the foyer card computes as "designs", since the four base types share the variant name "(base type)"). Say "types" for the 31.

All three pages are self-contained HTML (not rendered by app.js); other exhibitions still use the app.js exhibition renderer.

### The foyer (exhibits vs series)

`exhibition.json` has two layers. **`exhibits`** is what the foyer puts on show, one card per destination, and an exhibit may gather several series (`series: ["china-lunar","china-mountains"]`) and name its own `heroCoin` by N number. **`series`** stays the coin-matching layer with the `match` criteria. Adding a new gallery means one entry in each, plus a `STANDALONE_EXHIBITIONS` line in app.js and a `[data-series-theme="..."]` block in style.css. If `exhibits` is absent the foyer falls back to one card per series.

Cards are gathered by **object identity, not N number** — the collection holds several specimens of the same catalogue type (N# 5630 appears six times), and each is its own object on show.

### Image processing methodology

`scripts/process-images.js` uses two strategies:

1. **Circular mask** (primary): `sharp.trim()` crops to the coin silhouette. For round coins (bounding box aspect ratio within ±7% of 1:1), a centered circle alpha mask cuts the background cleanly — sidesteps the contrast problem where bright silver/nickel coins blend into white paper.

2. **Flood fill** (fallback): For non-round coins (diamond, scalloped, square-cut), tolerance-chained flood fill from the image border with a central-leak safety check that retries at stricter tolerances rather than risk eating into the coin face.

Output: 420px WebP images with 8px padding, transparent background.

Source images live outside the repo at `../../Numesta/images/`, mapped via `../../Numesta/Coin_Image_Input.xlsx`.

### World map (India's official borders)

The SVG is generated from Natural Earth public-domain geometry with India's polygon corrected to include Aksai Chin, Pakistan-occupied Kashmir, Arunachal Pradesh, Andaman & Nicobar Islands, and Lakshadweep. If regenerated, `data-iso` attributes on country paths must be preserved — the site keys collection to map by them.

Also published as a standalone reusable resource in `world-map-svg-india-complete/`.

## Key conventions

- **Coin image naming**: `{nNumber}_front.webp` / `{nNumber}_back.webp` — nNumber is the Numista catalogue ID
- **collection.json is generated** — modify build-data.js, registry.js, or source data, never the JSON directly
- **speciality.json is hand-written** — per-country write-ups keyed by ISO2 slug; the only place a claim can be wrong independently of the export
- **annotations.json** corrects specimen vs type mismatches (restrikes, replicas, alloy overrides) keyed by N#. Fields: `restrike`, `replica`, `note`, `composition`, `compositionUnknown`
- **registry.js** is the authority for how countries and issuers map to ISO2 codes, flag URLs, badges, era labels, and regional grouping
- **check-prose** validates speciality.json against collection data: catches wrong materials, stale coin counts, orphaned country slugs. It knows mint alloy trade names (e.g. "bronzital" = aluminium bronze)
- **Fonts**: Cormorant Garamond (display) + Inter (UI) on main site; EB Garamond + Cormorant Garamond on timeline; Noto Serif SC + Cormorant Garamond on china
- **Design theme**: dark background (#161310 / #0a0a0c), gold accents (#c9a15a / #edbc1d), cream text (#f0e6d2)
- **Dependencies**: csv-parse, sharp (image processing), xlsx (reading image mapping spreadsheet) — all Node.js, no frontend dependencies
