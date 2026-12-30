# Night Sky

[![Sponsor](https://img.shields.io/badge/Sponsor-charles2ke-ea4aaa?logo=githubsponsors)](https://github.com/sponsors/charles2ke)

A small web app that reconstructs the night sky for **any date and any place**: the stars,
constellations, the naked-eye planets and the Moon (with its correct phase), drawn as a wide
panorama in the style described by the
[historical night sky generator skill](.github/skills/historical-night-sky-generator/SKILL.md).

<!-- live-site:start -->
**Live site:** <https://charles2ke.github.io/Night-Sky/>
<!-- live-site:end -->

## Using it

1. Enter a **place** — a city name (e.g. `Al Ain, UAE`) or raw coordinates (`-24.5, -69.25`).
2. Enter a **date** and the **local time** (defaults to midnight).
3. Pick the direction you are **facing** (defaults to South) and press *Show the night sky*.

You can toggle constellation lines and object names, adjust the light-pollution level, and
download the rendered panorama as a PNG.

The address bar keeps the current view, so a sky can be bookmarked or shared — for example
`index.html?place=Gurugram%2C+India&date=2024-01-25&time=23%3A00&facing=N`. Unrecognised values
in the query string are ignored and the defaults are used instead.

## Galaxies page

`galaxies.html` is an illustrated guide to the galaxies we know. It leads with our own **Milky
Way** — its structure, Sagittarius A*, and where to look for it — and then lists fifteen other
notable galaxies and deep-sky views, from Andromeda and the Magellanic Clouds to the Hubble
Ultra-Deep Field. Content lives in `data/galaxies.json` and is rendered by `src/galaxies.js`.

Every entry carries an openly licensed photograph (public-domain NASA/ESA Hubble releases and
Creative Commons imagery from ESO and others) served from Wikimedia Commons, with the author and
licence credited beneath each picture.

Two sub-sections hang off the galaxies:

- **Our planets** — a sub-section of the Milky Way (`galaxies.html#solar-system`) that draws the
  Solar System from `data/planets.json`: an SVG diagram of the eight planets to scale with each
  other and with the limb of the Sun, a second diagram of their average distances from the Sun on a
  square-root scale, and a photograph and fact sheet for every planet. Rendered by
  `src/solar-system.js`. In the 3D explorer, select a planet and use the slider to rotate it
  manually or press Play/Pause to control its spin. Rotation starts paused if you prefer reduced
  motion. The models use illustrative surfaces, sizes and speeds, not observational data.
- **Black holes** — see below.

## Black holes page

`black-holes.html`, linked from the sub-menu under *Galaxies* on every page, is a guide to the
black holes we know: stellar-mass remnants such as Cygnus X-1 and Gaia BH1, intermediate-mass
candidates such as HLX-1, and the supermassive giants Sagittarius A*, M87* and TON 618. Each entry
gives the mass, the size of the event horizon, the distance and how it was found, alongside an
openly licensed picture.

A logarithmic bar chart compares every event horizon on the page — from a few dozen kilometres for
a collapsed star to thousands of astronomical units for the largest quasar engines — and radio
buttons filter the catalogue by class. The data lives in `data/black-holes.json` and is rendered by
`src/black-holes.js`.

## Eclipses page

`eclipses.html` (linked from the header of every page) lists solar and lunar eclipses:

- **Upcoming** — events still ahead of today, soonest first, with a countdown in days.
- **Past** — events that have already happened, most recent first.

Radio buttons filter the catalogue to solar or lunar eclipses only. Each entry shows the type,
the instant of greatest eclipse in UTC, the duration and magnitude, where it was (or will be)
visible from, and a short note. The data lives in `data/eclipses.json` and follows the NASA/GSFC
[Five Millennium Catalog of Solar and Lunar Eclipses](https://eclipse.gsfc.nasa.gov/eclipse.html);
the past/upcoming split is computed from the current date in the browser.

## What is computed vs. illustrated

Celestial positions are computed, not invented:

- Star positions come from the Yale Bright Star / HYG catalogue (magnitude ≤ 6.0), precessed from
  J2000 to the equinox of the requested date.
- The Moon's position, distance, illuminated fraction and bright-limb angle use the main periodic
  terms of ELP-2000/82 (Meeus, *Astronomical Algorithms*, ch. 47).
- Planet positions use the JPL approximate elements for Mercury through Saturn.
- Local sidereal time is derived from the date, time and the resolved longitude; the local time is
  converted to UTC with the place's IANA time zone.

The horizon, the buildings and the sky glow are **illustrative**: they respond to the place and
era (denser and brighter for large, modern cities) but do not depict a real skyline. The Moon is
drawn at three times its apparent size so that its phase is visible at panorama scale.

## Running locally

Requires Node.js 22 or newer and npm.

```bash
npm ci
npm start          # serves the site on http://127.0.0.1:4173
```

The app is a static site — `index.html`, `styles.css`, `src/` and `data/` — with no build step.
The development server is for local use, not production hosting.

## MCP server

Use the Night Sky astronomy engine from an MCP client with
[`npx`](https://docs.npmjs.com/cli/using-npx):

```json
{
  "servers": {
    "night-sky": {
      "command": "npx",
      "args": ["-y", "@charles2ke/night-sky-mcp"]
    }
  }
}
```

The server uses the stdio transport. To run it from a local clone instead:

```bash
npm ci
npm run mcp
```

Tools:

| Tool | What it returns |
| --- | --- |
| `resolve_place` | Coordinates, time zone and population for a place name or `"lat, lon"` string |
| `moon_phase` | Phase name, illuminated fraction, age, distance and alt/az of the Moon |
| `sky_snapshot` | Moon, naked-eye planets and brightest named stars above the horizon, optionally limited to the 140° panorama for one compass direction |
| `visible_constellations` | Constellations above the horizon, with the altitude and azimuth of their centre |
| `eclipses` | Upcoming and past solar and lunar eclipses around a reference date, with dates, magnitudes and visibility regions |
| `on_this_day` | World events that share a month and day with a date and happened on or before it |
| `galaxies` | The galaxy guide: the full list, or the facts, summary and image credits for one galaxy |

The sky tools (`moon_phase`, `sky_snapshot`, `visible_constellations`) take a place (`place`, or
`latitude` and `longitude`, plus an optional IANA `timezone`) and a local `date` and `time`;
`eclipses`, `on_this_day` and `galaxies` read the bundled catalogues in `data/`. Every tool answers
with JSON. Provide either `place` or both `latitude` and `longitude`; if both are given, the explicit
coordinates take precedence and a supplied place name is not looked up for its time zone. Without an
explicit `timezone`, only a resolved place name can supply one; otherwise the offset is estimated from
longitude. Supply an explicit `timezone` when using coordinates, including when retrying a failed place lookup.
Every tool is registered with `readOnlyHint: true`, and each tool
description lists its parameter limits, recovery hints and the keys of the JSON it returns.

## Tests

Playwright covers rendering, Moon phases, direction changes, coordinate input and error handling:

```bash
npx playwright install --with-deps chromium
npm run lint       # JavaScript syntax checks
npm audit --audit-level=high
npm test
```

Screenshots are written to `test-results/screenshots/` and are uploaded as build artifacts by the
`Tests` workflow. The suite also exercises the MCP server over stdio.

## Automation

- `.github/workflows/tests.yml` checks the locked install, syntax, package contents, audit and
  Playwright suite on pushes and pull requests. `.github/workflows/codeql.yml` runs code scanning;
  Dependabot proposes npm and Actions updates weekly.
- `.github/workflows/publish-mcp.yml` tests before publishing a GitHub release to npm using the
  repository's `NPM_TOKEN` secret. Publishing fails if the token is not configured.

The site is published by GitHub Pages straight from the repository: set
**Settings → Pages → Build and deployment → Source** to *Deploy from a branch* and pick `main` /
`/ (root)`. Everything is plain HTML, CSS and ES modules with relative paths, so no build step is
needed; the `.nojekyll` marker keeps Pages from running the files through Jekyll.

For staging, deploy the same static files from a separate branch or hosting environment; production
is the Pages `main` branch. Neither the site nor the MCP server requires application environment
variables. CI uses `CI` for the Playwright reporter and `NPM_TOKEN` only for publishing. Never put
credentials in the site: all static files are public. Place-name searches are sent to Open-Meteo;
coordinates are processed locally and a small built-in place list is used when lookup fails.

### Readiness and operational boundaries

| Checklist area | Status / responsibility |
| --- | --- |
| Dependencies | Direct versions and Actions are pinned; `npm ci` uses the lockfile. Audit and Dependabot run in CI; transitive major upgrades depend on upstream compatibility. |
| Build, lint, tests | No site build is needed; CI checks JavaScript syntax, package contents and browser/MCP paths. CI results and branch protection must be verified in GitHub. Syntax checks are not a full style or semantic linter. |
| Secrets | Publishing uses a GitHub secret. A full-history secret scan and rotation of any findings remain a maintainer task; a shallow checkout cannot establish that history is clean. |
| Authentication and authorization | No user accounts or network MCP listener: the MCP process runs locally over stdio with the client's permissions. Do not expose it to untrusted clients without an authenticated, authorized gateway. |
| Input and scanning | MCP schemas bound coordinates and result sizes; place and galaxy queries are length-limited. CodeQL and dependency audit are configured; maintainers must enable/check GitHub security features and review alerts. |
| Observability | The static site and local stdio process have no central service or metrics endpoint. Production availability, request logs, metrics, health checks and error tracking are the hosting operator's responsibility; they are not configured here. |
| Environments | No runtime environment configuration or staging deployment is provided. A separate staging host and production access controls must be configured by the operator. |
| Release | Use semantic versions and update the changelog; `npm ci` and the lockfile make CI installs repeatable. A published GitHub release triggers the tested npm publish workflow. |
| Reliability | Geocoding times out after eight seconds and falls back to local places. Retries and graceful server shutdown are not applicable to the static site/local stdio transport; no production load test has been performed. |

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md),
[CHANGELOG.md](CHANGELOG.md), and [LICENSE](LICENSE).

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html`, `galaxies.html`, `eclipses.html`, `black-holes.html`, `styles.css` | Page shells and styling |
| `src/astro.js` | Time, precession, alt/az, Sun, Moon and planet calculations |
| `src/render.js` | Canvas panorama renderer, overlay and compass strip |
| `src/geocode.js` | Place lookup (Open-Meteo, with an offline fallback list) |
| `src/app.js` | Form handling and wiring |
| `src/eclipses.js` | Eclipse catalogue loading, past/upcoming split and rendering |
| `src/galaxies.js`, `src/solar-system.js` | Galaxy page, and the Solar System scale diagrams |
| `src/black-holes.js` | Black hole catalogue, event-horizon chart and class filter |
| `src/commons.js` | Wikimedia Commons image URLs and the shared figure/fact builders |
| `data/` | Star catalogue, constellation lines, galaxies, planets, black holes and eclipses |
| `mcp/server.js` | Model Context Protocol server over stdio |
| `tests/` | Playwright end-to-end tests |

## Credits

Star and constellation data from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3),
derived from the Yale Bright Star and HYG catalogues. Place lookup by
[Open-Meteo](https://open-meteo.com/).
