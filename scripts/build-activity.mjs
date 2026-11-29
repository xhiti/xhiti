// Renders the contribution skyline for both themes.
//
//   node scripts/build-activity.mjs [--out dist] [--login xhiti] [--from calendar.json]
//
// By default the calendar comes from GitHub's GraphQL API and needs a token
// in GITHUB_TOKEN (the token GitHub Actions provides is enough). With --from,
// it is read from a JSON file of [{ "date": "YYYY-MM-DD", "count": 3 }, ...]
// instead, which is how the tests and local previews work.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { flattenCalendar, normalizeDays, summarize } from '../src/calendar.mjs';
import { profile } from '../src/content.mjs';
import { renderSkyline } from '../src/skyline.mjs';
import { themes } from '../src/theme.mjs';

const QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`;

async function fetchCalendar(login, token) {
  if (!token) throw new Error('GITHUB_TOKEN is not set. Pass --from <file> to render from a saved calendar.');
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': `${login}-profile`,
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} ${response.statusText}`);
  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL: ${payload.errors.map((error) => error.message).join('; ')}`);
  }
  const calendar = payload.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar) throw new Error(`No contribution calendar for "${login}".`);
  return calendar;
}

const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'dist' },
    login: { type: 'string', default: profile.login },
    from: { type: 'string' },
  },
});

let days;
if (values.from) {
  days = normalizeDays(JSON.parse(await readFile(values.from, 'utf8')));
} else {
  const calendar = await fetchCalendar(values.login, process.env.GITHUB_TOKEN);
  days = flattenCalendar(calendar);
  const counted = summarize(days).total;
  if (counted !== calendar.totalContributions) {
    console.warn(`Days add up to ${counted}, GitHub reports ${calendar.totalContributions}.`);
  }
}
if (days.length === 0) throw new Error('The calendar is empty; refusing to publish a blank chart.');

await mkdir(values.out, { recursive: true });
for (const theme of Object.values(themes)) {
  const file = path.join(values.out, `activity-${theme.name}.svg`);
  await writeFile(file, renderSkyline(theme, days, { login: values.login }));
  console.log(`wrote ${file}`);
}
const { total, from, to } = summarize(days);
console.log(`${total} contributions, ${from} to ${to}`);
