// The last year of contributions as a row of buildings: one block per day,
// weeks running left to right, oldest at the back. Drawn in the same
// axonometric projection as the hero.
//
// Every block is the same full-height column, pushed into the ground until
// only its own height shows; a clip shaped like the block's footprint hides
// the part below ground. That keeps the file small (one shape, reused) and
// lets a block rise by sliding it upwards.

import { axon, rad } from './axon.mjs';
import { dayOfMonth, latestWeeks, layoutWeeks, monthName, summarize } from './calendar.mjs';
import { esc, num, points } from './svg.mjs';
import { FONT } from './theme.mjs';

const WIDTH = 980;
const MARGIN = 10;
const WEEKS = 53;
const FOOTPRINT = 0.74; // share of a cell that a block covers
const TALLEST = 84; // screen height of the busiest day
const CAPTION_WIDTH = 440; // room the two caption lines need, from the left edge
const camera = axon({ yaw: rad(18), pitch: rad(30) });

// One world unit is one day cell. Pick the scale that makes 53 weeks fill the width.
const span = WEEKS * camera.ux[0] - 7 * camera.uz[0];
const CELL = (WIDTH - 2 * MARGIN) / span;

const ground = (week, weekday) => {
  const [x, y] = camera.project(week * CELL, 0, weekday * CELL);
  return [x, y];
};

/** Screen height of a block. Square root, so quiet days stay visible next to the busiest. */
export function blockHeight(count, max) {
  if (count <= 0 || max <= 0) return 0;
  return Math.max(3, Math.sqrt(count / max) * TALLEST);
}

const formatCount = (value) => value.toLocaleString('en-US');

export function renderSkyline(theme, days, { login = '' } = {}) {
  // Draw, and count, only the weeks that fit.
  const cells = latestWeeks(layoutWeeks(days), WEEKS);
  const stats = summarize(cells);
  const max = stats.busiest?.count ?? 0;

  // Footprint of one block, relative to its back corner.
  const side = FOOTPRINT * CELL;
  const right = [side * camera.ux[0], side * camera.ux[1]];
  const left = [side * camera.uz[0], side * camera.uz[1]];
  const front = [right[0] + left[0], right[1] + left[1]];
  const up = ([x, y]) => [x, y - TALLEST];

  const blocks = cells.map((cell) => {
    const [x, y] = ground(cell.week, cell.weekday);
    return { ...cell, x, y, height: blockHeight(cell.count, max) };
  });

  // Leave room above the row for its tallest block, then place everything.
  const originX = MARGIN - 7 * CELL * camera.uz[0];
  const originY = 12 + Math.max(24, ...blocks.map((block) => block.height - block.y));

  const tile = points([[0, 0], right, front, left]);
  const column =
    `<polygon class="bl" points="${points([left, front, up(front), up(left)])}"/>` +
    `<polygon class="br" points="${points([front, right, up(right), up(front)])}"/>` +
    `<polygon class="bt" points="${points([[0, 0], right, front, left].map(up))}"/>`;
  const clip = points([left, front, right, [right[0], -400], [left[0], -400]]);

  const paintOrder = (a, b) =>
    camera.depth(a.week, a.weekday) - camera.depth(b.week, b.weekday);

  const tiles = blocks
    .map((block) => `<use href="#tile" x="${num(originX + block.x)}" y="${num(originY + block.y)}"/>`)
    .join('');

  const columns = blocks
    .filter((block) => block.height > 0)
    .sort(paintOrder)
    .map((block) => {
      const rise = num(0.15 + block.week * 0.022 + block.weekday * 0.012);
      const glint = num(2.5 + (block.week / WEEKS) * 3.2);
      return (
        `<g transform="translate(${num(originX + block.x)} ${num(originY + block.y)})" clip-path="url(#ground)">` +
        `<use href="#column" class="b" y="${num(TALLEST - block.height)}" color="${theme.bar.top}" ` +
        `style="--h:${num(block.height, 1)}px;animation-delay:${rise}s,${glint}s"/></g>`
      );
    })
    .join('');

  // Month names along the front edge, at the first week that starts in each month.
  const starts = [];
  let lastMonth = null;
  for (const cell of cells) {
    if (cell.weekday !== 0) continue;
    const month = monthName(cell.date);
    if (month !== lastMonth) starts.push({ week: cell.week, month });
    lastMonth = month;
  }
  const labels = starts
    // A partial month at either end has no room for its name.
    .filter(({ week }, index) => {
      const next = starts[index + 1]?.week ?? WEEKS;
      return next - week >= 3;
    })
    .map(({ week, month }) => {
      const [x, y] = ground(week, 7.25);
      return { x: originX + x, y: originY + y + 13, text: month.slice(0, 3) };
    });
  const months = labels.map(
    ({ x, y, text }) => `<text class="mo" x="${num(x)}" y="${num(y)}">${text}</text>`,
  );

  const headline = `${formatCount(stats.total)} contributions in the last year`;
  const detail = stats.from
    ? `${dayOfMonth(stats.from)} ${monthName(stats.from)} ${stats.from.slice(0, 4)} to ${dayOfMonth(stats.to)} ${monthName(stats.to)} ${stats.to.slice(0, 4)}. One block per day.`
    : 'No activity in this period.';

  // The caption sits in the empty corner under the row's left end. Size the
  // drawing from everything in it (tiles and month names), and keep the
  // caption clear of whatever shares its width, however short the calendar.
  const footprints = blocks.map((block) => ({ x: originX + block.x + left[0], y: originY + block.y + front[1] }));
  const drawn = [...footprints, ...labels.map(({ x, y }) => ({ x, y: y + 4 }))];
  const lowest = (items) => Math.max(originY, ...items.map((item) => item.y));
  const captionY = Math.max(lowest(drawn), lowest(drawn.filter((item) => item.x < CAPTION_WIDTH)) + 30);
  const height = Math.ceil(captionY + 34);

  const style = [
    `text{font-family:${FONT}}`,
    `.hd{fill:${theme.ink};font-size:20px;font-weight:600}`,
    `.dt{fill:${theme.muted};font-size:14px}`,
    `.mo{fill:${theme.muted};font-size:11px}`,
    `.ti{fill:${theme.ink};fill-opacity:.05;stroke:${theme.line};stroke-width:.75}`,
    `.bt{fill:currentColor}.bl{fill:${theme.bar.left}}.br{fill:${theme.bar.right}}`,
    '.b{animation:up .9s cubic-bezier(.2,.7,.2,1) backwards,gl 11s linear infinite}',
    '@keyframes up{from{transform:translateY(var(--h))}to{transform:translateY(0)}}',
    `@keyframes gl{0%,7%,100%{color:${theme.bar.top}}3%{color:${theme.bar.glint}}}`,
    '@media (prefers-reduced-motion:reduce){.b{animation:none}}',
  ].join('');

  const who = login ? `${login}'s` : 'GitHub';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" role="img" aria-labelledby="t d">` +
    `<title id="t">${esc(`${who} contributions, ${stats.from} to ${stats.to}`)}</title>` +
    `<desc id="d">${esc(`${headline}. ${detail} Block height follows the square root of the daily count.`)}</desc>` +
    `<style>${style}</style>` +
    `<defs><polygon id="tile" class="ti" points="${tile}"/><g id="column">${column}</g>` +
    `<clipPath id="ground"><polygon points="${clip}"/></clipPath></defs>` +
    tiles +
    columns +
    months.join('') +
    `<text class="hd" x="${MARGIN}" y="${captionY}">${esc(headline)}</text>` +
    `<text class="dt" x="${MARGIN}" y="${captionY + 24}">${esc(detail)}</text>` +
    '</svg>\n'
  );
}
