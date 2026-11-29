import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flattenCalendar, latestWeeks, layoutWeeks, normalizeDays, summarize } from '../src/calendar.mjs';

test('flattens the GraphQL shape and sorts by date', () => {
  const days = flattenCalendar({
    weeks: [
      { contributionDays: [{ date: '2026-01-04', contributionCount: 2 }] },
      { contributionDays: [{ date: '2026-01-03', contributionCount: 5 }] },
    ],
  });
  assert.deepEqual(days, [
    { date: '2026-01-03', count: 5 },
    { date: '2026-01-04', count: 2 },
  ]);
});

test('rejects dates and counts it cannot trust', () => {
  assert.throws(() => normalizeDays([{ date: '2026-13-40', count: 1 }]), TypeError);
  assert.throws(() => normalizeDays([{ date: '2026-02-30', count: 1 }]), TypeError);
  assert.throws(() => normalizeDays([{ date: '03/01/2026', count: 1 }]), TypeError);
  assert.throws(() => normalizeDays([{ date: 20260103, count: 1 }]), TypeError);
  assert.throws(() => normalizeDays([{ date: '2026-01-03', count: -1 }]), TypeError);
  assert.throws(() => normalizeDays([{ date: '2026-01-03', count: 1.5 }]), TypeError);
});

test('weeks start on Sunday, like the GitHub graph', () => {
  // 2026-01-01 is a Thursday.
  const cells = layoutWeeks(
    normalizeDays([
      { date: '2026-01-01', count: 0 },
      { date: '2026-01-03', count: 0 },
      { date: '2026-01-04', count: 0 },
      { date: '2026-01-12', count: 0 },
    ]),
  );
  assert.deepEqual(
    cells.map(({ week, weekday }) => [week, weekday]),
    [[0, 4], [0, 6], [1, 0], [2, 1]],
  );
});

test('summary counts totals, active days and the longest run', () => {
  const stats = summarize(
    normalizeDays([
      { date: '2026-03-01', count: 4 },
      { date: '2026-03-02', count: 1 },
      { date: '2026-03-03', count: 0 },
      { date: '2026-03-04', count: 9 },
      { date: '2026-03-05', count: 9 },
      { date: '2026-03-06', count: 2 },
    ]),
  );
  assert.equal(stats.total, 25);
  assert.equal(stats.activeDays, 5);
  assert.equal(stats.longestStreak, 3);
  assert.deepEqual(stats.busiest, { date: '2026-03-05', count: 9 });
  assert.equal(stats.from, '2026-03-01');
  assert.equal(stats.to, '2026-03-06');
});

test('an empty calendar summarises to zeros', () => {
  assert.deepEqual(summarize([]), {
    total: 0, activeDays: 0, longestStreak: 0, busiest: null, from: null, to: null,
  });
});

test('when the calendar is a week too long, the oldest week goes', () => {
  const cells = layoutWeeks(
    normalizeDays([
      { date: '2026-01-03', count: 1 }, // Saturday, week 0
      { date: '2026-01-04', count: 2 }, // Sunday, week 1
      { date: '2026-01-11', count: 3 }, // Sunday, week 2
    ]),
  );
  const kept = latestWeeks(cells, 2);
  assert.deepEqual(kept.map(({ date, week }) => [date, week]), [
    ['2026-01-04', 0],
    ['2026-01-11', 1],
  ]);
  assert.deepEqual(latestWeeks(cells, 5), cells);
  assert.deepEqual(latestWeeks([], 5), []);
});
