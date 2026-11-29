# How this profile is built

The profile page is `README.md` plus two drawings. Both drawings are SVG files
written by the JavaScript in this repository. There are no dependencies and no
third-party widgets. The hero is served from `main` and the skyline from this
repository's `generated` branch. Neither file contains JavaScript: all motion
is CSS inside the SVG, and it switches off for anyone who has asked their
system for reduced motion.

## The hero

`src/hero.mjs` draws three sheets (interface, services, data) in an
axonometric projection and sends one request down through them and back.

Each sheet is drawn flat, in its own 240 x 240 coordinate system. Because the
projection is parallel, a flat drawing maps to the screen with a single affine
matrix, so turning the whole stack only animates three `matrix()` transforms.
The request and the two vertical connectors are positioned by the same camera
maths (`src/axon.mjs`), sampled along the loop.

The name is not text. An SVG shown through `<img>` cannot load fonts, so
`scripts/outline-wordmark.mjs` converts the name to outline paths once and
the result is committed as `src/wordmark.mjs`.

The two files in `assets/` are build output. CI fails if they do not match
the source.

## The skyline

`src/skyline.mjs` draws the last year of contributions as one block per day.
Every block is the same full-height column, pushed into the ground until only
its own height shows, with a clip that hides the part below ground. Block
height follows the square root of the daily count, so an ordinary day is still
visible next to an unusually busy one.

`.github/workflows/activity.yml` runs once a day. It reads the contribution
calendar from GitHub's GraphQL API, renders both themes, and force-pushes them
to the `generated` branch as a single commit. `main` never receives automated
commits.

The workflow's own token is enough. The calendar it returns is the one any
visitor sees, so work in private repositories is counted only while "Include
private contributions on my profile" is switched on in the profile settings.
The API can trail the profile page by a few contributions on a busy day.

GitHub pauses scheduled workflows in a repository that has had no activity
for 60 days. If the skyline stops updating, open the Actions tab and enable
the workflow again.

## Commands

Node.js 20 or newer. Nothing to install.

| Command | What it does |
| --- | --- |
| `npm run build` | Writes `assets/hero-light.svg` and `assets/hero-dark.svg` |
| `npm run check` | Fails if those files are out of date |
| `npm test` | Runs the tests |
| `npm run activity -- --from test/fixtures/calendar.json` | Renders the skyline from sample data into `dist/` |
| `GITHUB_TOKEN=... npm run activity` | Renders the skyline from the live calendar |

## Changing things

| To change | Edit |
| --- | --- |
| The words in the hero | `src/content.mjs`, then `npm run build` |
| Colours | `src/theme.mjs`, then `npm run build` |
| The name or its typeface | `scripts/outline-wordmark.mjs` (see the comment at the top), then `npm run build` |
| Everything else on the page | `README.md` |

## Credits

The name is set in [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk),
used under the SIL Open Font License 1.1. Colours come from GitHub's Primer
palette. The code is MIT licensed.
