// Contribution calendar helpers. A "day" is { date: 'YYYY-MM-DD', count }.

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const toTime = (date) => Date.parse(`${date}T00:00:00Z`);

/** True for dates that exist: 2026-02-30 parses in some engines but is not a day. */
function isRealDate(date) {
  const time = toTime(date);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date;
}

/** Flatten GitHub's GraphQL `contributionCalendar` into sorted days. */
export function flattenCalendar(calendar) {
  const days = [];
  for (const week of calendar?.weeks ?? []) {
    for (const day of week.contributionDays ?? []) {
      days.push({ date: day.date, count: day.contributionCount });
    }
  }
  return normalizeDays(days);
}

/** Validate, sort and de-duplicate a list of days. */
export function normalizeDays(days) {
  const byDate = new Map();
  for (const { date, count } of days) {
    if (typeof date !== 'string' || !ISO_DATE.test(date) || !isRealDate(date)) {
      throw new TypeError(`Invalid calendar date: ${JSON.stringify(date)}`);
    }
    if (!Number.isInteger(count) || count < 0) {
      throw new TypeError(`Invalid contribution count on ${date}: ${JSON.stringify(count)}`);
    }
    byDate.set(date, count);
  }
  return [...byDate]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

/**
 * Arrange days into Sunday-first weeks, the way the GitHub graph does.
 * Returns [{ week, weekday, date, count }] with `week` counted from the
 * week that holds the first day.
 */
export function layoutWeeks(days) {
  if (days.length === 0) return [];
  const first = toTime(days[0].date);
  const firstSunday = first - new Date(first).getUTCDay() * DAY_MS;
  return days.map((day) => {
    const offset = Math.round((toTime(day.date) - firstSunday) / DAY_MS);
    return { ...day, week: Math.floor(offset / 7), weekday: offset % 7 };
  });
}

/**
 * Keep the most recent `count` weeks of a layout and renumber them from 0.
 * A calendar can span one week more than the chart has room for; when it
 * does, the oldest week is the one to drop.
 */
export function latestWeeks(cells, count) {
  const last = cells.reduce((max, cell) => Math.max(max, cell.week), -1);
  const first = Math.max(0, last - count + 1);
  return cells
    .filter((cell) => cell.week >= first)
    .map((cell) => ({ ...cell, week: cell.week - first }));
}

export function summarize(days) {
  let total = 0;
  let activeDays = 0;
  let busiest = null;
  let streak = 0;
  let longestStreak = 0;
  let previous = null;
  for (const day of days) {
    total += day.count;
    if (day.count > 0) {
      activeDays += 1;
      const consecutive = previous !== null && toTime(day.date) - previous === DAY_MS;
      streak = consecutive ? streak + 1 : 1;
      longestStreak = Math.max(longestStreak, streak);
      previous = toTime(day.date);
      // Ties go to the most recent day.
      if (busiest === null || day.count >= busiest.count) busiest = day;
    }
  }
  return {
    total,
    activeDays,
    longestStreak,
    busiest,
    from: days[0]?.date ?? null,
    to: days.at(-1)?.date ?? null,
  };
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const monthName = (date) => MONTHS[new Date(toTime(date)).getUTCMonth()];
export const dayOfMonth = (date) => new Date(toTime(date)).getUTCDate();
