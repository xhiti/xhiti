import assert from 'node:assert/strict';
import { test } from 'node:test';
import { profile } from '../src/content.mjs';
import { HERO, renderHero, requestAt, yawAt } from '../src/hero.mjs';
import { blockHeight, renderSkyline } from '../src/skyline.mjs';
import { keyframes, num } from '../src/svg.mjs';
import { themes } from '../src/theme.mjs';
import { assertWellFormed, ids, sampleYear } from './helpers.mjs';

const everyTheme = Object.values(themes);

test('hero: well-formed, self-contained and flat', () => {
  for (const theme of everyTheme) {
    const svg = renderHero(theme);
    assertWellFormed(svg);
    assert.equal(new Set(ids(svg)).size, ids(svg).length, 'ids are unique');
    assert.doesNotMatch(svg, /Gradient|<script|<image|url\(https?:|@import|<foreignObject/);
    assert.ok(svg.includes(theme.accent));
    for (const layer of profile.layers) assert.ok(svg.includes(`>${layer.title}<`));
  }
});

test('hero: light and dark differ only in colour', () => {
  const strip = (svg) => svg.replace(/#[0-9a-f]{6}/g, '#');
  assert.equal(strip(renderHero(themes.light)), strip(renderHero(themes.dark)));
});

test('hero: the loop closes without a jump', () => {
  assert.ok(Math.abs(yawAt(0) - yawAt(HERO.loop)) < 1e-9);
  assert.deepEqual(requestAt(0), requestAt(HERO.loop));
});

test('hero: the request never teleports', () => {
  const step = 0.02;
  for (let seconds = 0; seconds < HERO.loop; seconds += step) {
    const [u0, y0, v0] = requestAt(seconds);
    const [u1, y1, v1] = requestAt(seconds + step);
    assert.ok(Math.hypot(u1 - u0, y1 - y0, v1 - v0) < 8, `jump at ${seconds.toFixed(2)}s`);
  }
});

test('skyline: one block per active day, well-formed in both themes', () => {
  const days = sampleYear();
  const active = days.filter((day) => day.count > 0).length;
  for (const theme of everyTheme) {
    const svg = renderSkyline(theme, days, { login: 'octocat' });
    assertWellFormed(svg);
    assert.equal(new Set(ids(svg)).size, ids(svg).length, 'ids are unique');
    assert.doesNotMatch(svg, /Gradient|<script|<image|url\(https?:/);
    assert.equal(svg.match(/href="#column"/g).length, active);
    assert.equal(svg.match(/href="#tile"/g).length, days.length);
    const total = days.reduce((sum, day) => sum + day.count, 0).toLocaleString('en-US');
    assert.ok(svg.includes(`${total} contributions in the last year`));
  }
});

test('skyline: a 54-week calendar keeps today and counts only what it draws', () => {
  const days = sampleYear('2025-11-23', 372); // Sunday start, 54 weeks ending on a Sunday
  const svg = renderSkyline(themes.dark, days);
  const drawn = days.slice(7);
  assert.equal(svg.match(/href="#tile"/g).length, drawn.length);
  const total = drawn.reduce((sum, day) => sum + day.count, 0).toLocaleString('en-US');
  assert.ok(svg.includes(`${total} contributions in the last year`));
  assert.ok(svg.includes(`to ${days.at(-1).date}`), 'the title names the latest day');
});

test('skyline: nothing is drawn outside the picture, however short the calendar', () => {
  for (const length of [3, 20, 75, 200, 365]) {
    const svg = renderSkyline(themes.light, sampleYear('2026-01-04', length));
    const [, , , height] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const texts = [...svg.matchAll(/<text class="(\w+)" x="([\d.]+)" y="([\d.]+)"/g)].map(
      ([, kind, x, y]) => ({ kind, x: Number(x), y: Number(y) }),
    );
    const caption = texts.filter((text) => text.kind === 'hd' || text.kind === 'dt');
    const months = texts.filter((text) => text.kind === 'mo');
    assert.equal(caption.length, 2);
    for (const text of texts) assert.ok(text.y + 4 <= height, `${length} days: text below the edge`);
    // Month names that share the caption's width sit clear above it.
    for (const month of months.filter((text) => text.x < 440)) {
      assert.ok(month.y + 20 <= caption[0].y, `${length} days: caption overlaps ${month.x},${month.y}`);
    }
  }
});

test('skyline: the same calendar always renders the same file', () => {
  const days = sampleYear();
  assert.equal(renderSkyline(themes.dark, days), renderSkyline(themes.dark, days));
});

test('skyline: survives a year with nothing in it', () => {
  const quiet = sampleYear().map((day) => ({ ...day, count: 0 }));
  const svg = renderSkyline(themes.light, quiet);
  assertWellFormed(svg);
  assert.doesNotMatch(svg, /href="#column"/);
  assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
});

test('skyline: block height grows with the count and is never invisible', () => {
  assert.equal(blockHeight(0, 50), 0);
  assert.ok(blockHeight(1, 400) >= 3);
  assert.ok(blockHeight(10, 50) < blockHeight(20, 50));
  assert.ok(blockHeight(50, 50) > blockHeight(49, 50));
  assert.equal(blockHeight(5, 0), 0);
});

test('svg helpers', () => {
  assert.equal(num(1.005), '1');
  assert.equal(num(-0.0001), '0');
  assert.equal(num(12.3456, 1), '12.3');
  assert.equal(keyframes('k', 10, [[0, 'opacity:0'], [2.5, 'opacity:1']]), '@keyframes k{0%{opacity:0}25%{opacity:1}}');
  assert.throws(() => keyframes('k', 10, [[11, 'opacity:0']]), RangeError);
});
