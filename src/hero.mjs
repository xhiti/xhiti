// The hero: three sheets (interface, services, data) in an exploded
// axonometric view, turning slowly, while one request travels down the stack
// and its response travels back up.
//
// Each sheet is drawn flat in its own 240 x 240 coordinate system and placed
// with a single affine matrix, so turning the stack only animates three
// matrices. Everything that leaves a sheet (the vertical connectors and the
// request itself) is positioned from the same camera maths, sampled over the
// loop.

import { axon, rad } from './axon.mjs';
import { profile } from './content.mjs';
import { esc, keyframes, num, windows } from './svg.mjs';
import { FONT } from './theme.mjs';
import { wordmark } from './wordmark.mjs';

export const HERO = { width: 980, height: 380, loop: 14 };

const STACK = {
  cx: 650,
  cy: 190,
  gap: 150, // world distance between two sheets
  scale: 0.72,
  pitch: rad(30),
  yaw: rad(45),
  sway: rad(16),
};

/** Sheet heights, top to bottom: interface, services, data. */
const LEVELS = [STACK.gap, 0, -STACK.gap];

// Where the request touches the sheets, in sheet coordinates.
const A = [84, 76]; // the button, and the service straight below it
const B = [-72, 77]; // a second service, and the table row straight below it

// The request's timeline, in seconds from the start of the loop.
const AT = {
  click: 0.8,
  down1: [1.1, 1.9],
  across: [2.1, 3.1],
  down2: [3.3, 4.1],
  query: [4.1, 5.0],
  up2: [5.0, 5.8],
  back: [6.0, 7.0],
  up1: [7.2, 8.0],
  render: 8.0,
  clear: 12.8,
};

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const ease = (value) => value * value * (3 - 2 * value);

export function yawAt(seconds) {
  return STACK.yaw + STACK.sway * Math.sin((2 * Math.PI * seconds) / HERO.loop);
}

function cameraAt(seconds) {
  return axon({ yaw: yawAt(seconds), pitch: STACK.pitch, scale: STACK.scale });
}

function screenAt(seconds, [u, level, v]) {
  const [x, y] = cameraAt(seconds).project(u, level, v);
  return [STACK.cx + x, STACK.cy + y];
}

/** World position [u, height, v] of the request at a moment in the loop. */
export function requestAt(seconds) {
  const [top, middle, bottom] = LEVELS;
  const button = [A[0], top, A[1]];
  const gateway = [A[0], middle, A[1]];
  const service = [B[0], middle, B[1]];
  const row = [B[0], bottom, B[1]];
  const leg = ([start, end], from, to) => {
    const k = ease(clamp01((seconds - start) / (end - start)));
    return from.map((value, index) => value + (to[index] - value) * k);
  };
  if (seconds < AT.down1[1]) return leg(AT.down1, button, gateway);
  if (seconds < AT.across[1]) return leg(AT.across, gateway, service);
  if (seconds < AT.up2[0]) return leg(AT.down2, service, row);
  if (seconds < AT.up2[1]) return leg(AT.up2, row, service);
  if (seconds < AT.back[1]) return leg(AT.back, service, gateway);
  return leg(AT.up1, gateway, button);
}

const matrix = (values) => `matrix(${values.map((value) => num(value, 4)).join(',')})`;
const translate = ([x, y]) => `translate(${num(x)}px,${num(y)}px)`;

/** Evenly spaced sample times covering the loop, both ends included. */
function samples(step) {
  const count = Math.round(HERO.loop / step);
  return Array.from({ length: count + 1 }, (_, index) => (index * HERO.loop) / count);
}

/** A ring that expands and fades, starting at each of `times`. */
function rippleStops(times, duration = 0.9) {
  const rest = 'opacity:0;transform:scale(.2)';
  const stops = [[0, rest]];
  for (const start of times) {
    stops.push(
      [start - 0.01, rest],
      [start, 'opacity:.9;transform:scale(.2)'],
      [start + duration, 'opacity:0;transform:scale(1)'],
    );
  }
  stops.push([HERO.loop, 'opacity:0;transform:scale(1)']);
  return stops;
}

const SHOWN = { on: 'opacity:1', off: 'opacity:0' };

// ---------------------------------------------------------------------------
// Sheet artwork. All coordinates are local to a sheet: -120..120 both ways.
// ---------------------------------------------------------------------------

const frame = '<rect class="f" x="-120" y="-120" width="240" height="240" rx="12"/>';
const edge = '<rect class="e" x="-120" y="-120" width="240" height="240" rx="12"/>';
const EDGE = 5; // sheet thickness in screen pixels

/** The trend line on the dashboard card, drawn again in the accent colour on "render". */
const CHART = [
  [-34, 44],
  [-12, 30],
  [10, 36],
  [32, 16],
  [54, 22],
  [76, 6],
  [96, 10],
];

function interfaceSheet() {
  const navigation = [-60, -22, 16]
    .map((x) => `<rect class="s" x="${x}" y="-109" width="30" height="8" rx="4"/>`)
    .join('');
  const menu = [-66, -48, -30, -12, 6]
    .map((y) => `<rect class="s" x="-100" y="${y}" width="${y === -66 ? 34 : 26}" height="6" rx="3"/>`)
    .join('');
  const cards = [-46, 36]
    .map(
      (x) =>
        `<rect class="w" x="${x}" y="-78" width="72" height="56" rx="6"/>` +
        `<rect class="s" x="${x + 10}" y="-68" width="24" height="6" rx="3"/>` +
        `<rect class="s" x="${x + 10}" y="-52" width="40" height="14" rx="3"/>`,
    )
    .join('');
  const trend = CHART.map(([x, y]) => `${x},${y}`).join(' ');
  const fresh = CHART.slice(1)
    .map(([x, y], index) => {
      const [fromX, fromY] = CHART[index];
      return `<line class="a r${index}" x1="${fromX}" y1="${fromY}" x2="${x}" y2="${y}"/>`;
    })
    .join('');
  return (
    frame +
    '<line class="w" x1="-120" y1="-90" x2="120" y2="-90"/>' +
    '<rect class="s" x="-106" y="-112" width="14" height="14" rx="3"/>' +
    navigation +
    '<circle class="w" cx="100" cy="-105" r="7"/>' +
    '<rect class="w" x="-108" y="-78" width="50" height="186" rx="6"/>' +
    menu +
    cards +
    '<rect class="w" x="-46" y="-10" width="154" height="118" rx="6"/>' +
    '<line class="w" x1="-34" y1="52" x2="96" y2="52"/>' +
    `<polyline class="w" points="${trend}"/>` +
    fresh +
    `<circle class="af rdot" cx="${CHART.at(-1)[0]}" cy="${CHART.at(-1)[1]}" r="4"/>` +
    '<rect class="n" x="60" y="66" width="48" height="20" rx="10"/>' +
    '<rect class="af hbtn" x="60" y="66" width="48" height="20" rx="10"/>' +
    `<circle class="rp rpi" cx="${A[0]}" cy="${A[1]}" r="30"/>`
  );
}

const SERVICES = { gateway: A, service: B, worker: [-64, -54], store: [70, -50] };

function servicesSheet() {
  const edge = (from, to, extra = 'w') =>
    `<line class="${extra}" x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}"/>`;
  const node = ([x, y]) =>
    `<rect class="n" x="${x - 18}" y="${y - 18}" width="36" height="36" rx="8"/>` +
    `<rect class="s" x="${x - 9}" y="${y - 7}" width="18" height="5" rx="2.5"/>` +
    `<rect class="s" x="${x - 9}" y="${y + 3}" width="12" height="5" rx="2.5"/>`;
  const ring = ([x, y], name) =>
    `<rect class="a ${name}" x="${x - 18}" y="${y - 18}" width="36" height="36" rx="8"/>`;
  const { gateway, service, worker, store } = SERVICES;
  // Three jobs waiting on the line between the worker and the store.
  const queue = [-18, 0, 18]
    .map((offset) => {
      const x = (worker[0] + store[0]) / 2 + offset;
      const y = (worker[1] + store[1]) / 2 + (offset / 134) * 4;
      return `<rect class="n" x="${num(x - 5)}" y="${num(y - 5)}" width="10" height="10" rx="2"/>`;
    })
    .join('');
  return (
    frame +
    edge(gateway, service) +
    edge(gateway, store) +
    edge(service, worker) +
    edge(worker, store) +
    edge(gateway, service, 'a hedge') +
    queue +
    Object.values(SERVICES).map(node).join('') +
    ring(gateway, 'hgw') +
    ring(service, 'hsv')
  );
}

function dataSheet() {
  const table = (x, y, width, rows) => {
    const lines = Array.from({ length: rows }, (_, index) => {
      const lineY = y + 16 + index * 14;
      return `<line class="w" x1="${x}" y1="${lineY}" x2="${x + width}" y2="${lineY}"/>`;
    }).join('');
    return (
      `<rect class="n" x="${x}" y="${y}" width="${width}" height="${16 + rows * 14}" rx="5"/>` +
      `<rect class="s" x="${x + 8}" y="${y + 5}" width="${Math.round(width * 0.4)}" height="6" rx="3"/>` +
      lines
    );
  };
  return (
    frame +
    '<polyline class="w" points="-60,40 -60,-16"/>' +
    '<polyline class="w" points="6,-60 64,-60 64,-20"/>' +
    '<polyline class="w" points="-28,77 20,77"/>' +
    table(-108, 40, 80, 4) +
    table(-90, -100, 96, 5) +
    table(20, -20, 88, 6) +
    '<rect class="af hrow" x="-108" y="70" width="80" height="14"/>'
  );
}

// ---------------------------------------------------------------------------

function css(theme) {
  const { loop } = HERO;
  const plane = (index) =>
    keyframes(
      `p${index}`,
      loop,
      samples(0.25).map((seconds) => [
        seconds,
        `transform:${matrix(cameraAt(seconds).planeMatrix(STACK.cx, STACK.cy, LEVELS[index]))}`,
      ]),
    );
  const connector = (name, point, level) =>
    keyframes(
      name,
      loop,
      samples(0.25).map((seconds) => [
        seconds,
        `transform:${translate(screenAt(seconds, [point[0], level, point[1]]))}`,
      ]),
    );
  const request = keyframes(
    'rq',
    loop,
    samples(0.1).map((seconds) => [
      seconds,
      `transform:${translate(screenAt(seconds, requestAt(seconds)))}`,
    ]),
  );

  // The request is drawn twice, once per gap in the paint order, so it
  // passes behind the sheet above it. Only one copy is visible at a time.
  const ramp = { ...SHOWN, ramp: 0.06 };
  const visible = {
    upper: [
      [AT.down1[0], AT.down2[0]],
      [AT.up2[1], AT.up1[1]],
    ],
    lower: [[AT.down2[0], AT.up2[1]]],
  };

  const drawn = CHART.slice(1)
    .map((_, index) => {
      const start = AT.render + index * 0.13;
      return (
        keyframes(`r${index}`, loop, windows(loop, [[start, AT.clear]], { ...SHOWN, ramp: 0.1 })) +
        `.r${index}{animation-name:r${index}}`
      );
    })
    .join('');
  const dotStart = AT.render + (CHART.length - 1) * 0.13;

  const run = `${loop}s linear infinite both`;
  return [
    `text{font-family:${FONT}}`,
    `.nm{fill:${theme.ink}}`,
    `.ro{fill:${theme.ink};font-size:22px;font-weight:600}`,
    `.pi{fill:${theme.muted};font-size:17px}`,
    `.fa{fill:${theme.muted};font-size:15px}`,
    `.lt{fill:${theme.ink};font-size:15px;font-weight:600}`,
    `.lb{fill:${theme.muted};font-size:13px}`,
    `.tk{stroke:${theme.line};stroke-width:1}`,
    // Sheet artwork. Strokes keep their width while the sheet turns.
    `.sh *{vector-effect:non-scaling-stroke}`,
    `.f{fill:${theme.sheet};fill-opacity:.94;stroke:${theme.muted};stroke-width:1.25}`,
    `.w{fill:none;stroke:${theme.line};stroke-width:1;stroke-linecap:round;stroke-linejoin:round}`,
    `.s{fill:${theme.ink};fill-opacity:.1}`,
    `.n{fill:${theme.sheet};stroke:${theme.muted};stroke-width:1}`,
    `.a{fill:none;stroke:${theme.accent};stroke-width:2;stroke-linecap:round;opacity:0}`,
    `.af{fill:${theme.accent};opacity:0}`,
    `.rp{fill:none;stroke:${theme.accent};stroke-width:1.5;opacity:0;transform-box:fill-box;transform-origin:center}`,
    `.c{stroke:${theme.muted};stroke-width:1;stroke-dasharray:2 4}`,
    `.k{stroke:${theme.accent};stroke-width:1.5;opacity:0}`,
    `.e{fill:${theme.sheet};stroke:${theme.muted};stroke-width:1.25}`,
    `.rq{fill:${theme.accent};stroke:${theme.sheet};stroke-width:2;opacity:0}`,
    // Motion.
    `.p0,.p1,.p2,.c1,.c2,.rq,.a,.af,.rp,.k{animation:${run}}`,
    plane(0) + plane(1) + plane(2),
    '.p0{animation-name:p0}.p1{animation-name:p1}.p2{animation-name:p2}',
    connector('c1', A, LEVELS[0]) + connector('c2', B, LEVELS[1]),
    '.c1{animation-name:c1}.c2{animation-name:c2}',
    request,
    keyframes('qu', loop, windows(loop, visible.upper, ramp)),
    keyframes('ql', loop, windows(loop, visible.lower, ramp)),
    '.qu{animation-name:rq,qu}.ql{animation-name:rq,ql}',
    keyframes('k1', loop, windows(loop, [AT.down1, AT.up1], SHOWN)),
    keyframes('k2', loop, windows(loop, [AT.down2, AT.up2], SHOWN)),
    '.k1{animation-name:k1}.k2{animation-name:k2}',
    keyframes('rpi', loop, rippleStops([AT.click])),
    '.rpi{animation-name:rpi}',
    keyframes('hbtn', loop, windows(loop, [[AT.click, AT.click + 0.5]], SHOWN)),
    keyframes(
      'hgw',
      loop,
      windows(
        loop,
        [
          [AT.down1[1], AT.across[0] + 0.2],
          [AT.back[1] - 0.2, AT.up1[0] + 0.2],
        ],
        SHOWN,
      ),
    ),
    keyframes(
      'hsv',
      loop,
      windows(
        loop,
        [
          [AT.across[1] - 0.2, AT.down2[0] + 0.2],
          [AT.up2[1] - 0.2, AT.back[0] + 0.2],
        ],
        SHOWN,
      ),
    ),
    keyframes('hedge', loop, windows(loop, [AT.across, AT.back], SHOWN)),
    keyframes(
      'hrow',
      loop,
      windows(loop, [AT.query], { on: 'opacity:.45', off: 'opacity:0' }),
    ),
    '.hbtn{animation-name:hbtn}.hgw{animation-name:hgw}.hsv{animation-name:hsv}.hedge{animation-name:hedge}.hrow{animation-name:hrow}',
    drawn,
    keyframes('rdot', loop, windows(loop, [[dotStart, AT.clear]], { ...SHOWN, ramp: 0.1 })),
    '.rdot{animation-name:rdot}',
    // People who ask for less motion get the still drawing.
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('');
}

function labels() {
  const x = 808;
  return profile.layers
    .map((layer, index) => {
      const y = STACK.cy + cameraAt(0).project(0, LEVELS[index], 0)[1];
      const tech = layer.tech
        .map((line, row) => `<text class="lb" x="${x}" y="${num(y + 16 + row * 17)}">${esc(line)}</text>`)
        .join('');
      return (
        `<line class="tk" x1="${x - 30}" y1="${num(y - 9)}" x2="${x - 10}" y2="${num(y - 9)}"/>` +
        `<text class="lt" x="${x}" y="${num(y - 4)}">${esc(layer.title)}</text>` +
        tech
      );
    })
    .join('');
}

function statement() {
  const size = 76;
  const scale = size / wordmark.unitsPerEm;
  const pitch = profile.pitch
    .map((line, index) => `<text class="pi" x="6" y="${238 + index * 25}">${esc(line)}</text>`)
    .join('');
  return (
    `<path class="nm" transform="translate(4 150) scale(${num(scale, 3)})" d="${wordmark.d}"/>` +
    `<text class="ro" x="6" y="194">${esc(profile.role)}</text>` +
    pitch +
    `<text class="fa" x="6" y="${238 + profile.pitch.length * 25 + 14}">${esc(profile.facts)}</text>`
  );
}

export function renderHero(theme) {
  const { width, height } = HERO;
  const rest = cameraAt(0);
  const place = (index) => matrix(rest.planeMatrix(STACK.cx, STACK.cy, LEVELS[index]));
  const drop = num(STACK.gap * STACK.scale * Math.cos(STACK.pitch));
  const at = (point, level) => {
    const [x, y] = screenAt(0, [point[0], level, point[1]]);
    return `translate(${num(x)} ${num(y)})`;
  };
  // Each sheet sits on an offset copy of its own outline, which reads as an edge.
  const sheet = (index, art) =>
    `<g transform="translate(0 ${EDGE})"><g class="sh p${index}" transform="${place(index)}">${edge}</g></g>` +
    `<g class="sh p${index}" transform="${place(index)}">${art}</g>`;
  const connector = (name, glow, position) =>
    `<g class="${name}" transform="${position}">` +
    `<line class="c" x1="0" y1="0" x2="0" y2="${drop}"/>` +
    `<line class="k ${glow}" x1="0" y1="0" x2="0" y2="${drop}"/></g>`;
  const description =
    `${profile.name}, ${profile.role.toLowerCase()}. ` +
    'Three stacked sheets, interface, services and data, turn slowly while a request ' +
    'travels from a button down to a database row and the response travels back up.';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="t d">` +
    `<title id="t">${esc(profile.name)}</title>` +
    `<desc id="d">${esc(description)}</desc>` +
    `<style>${css(theme)}</style>` +
    statement() +
    // Painted bottom to top, so each sheet covers what is beneath it.
    sheet(2, dataSheet()) +
    connector('c2', 'k2', at(B, LEVELS[1])) +
    '<circle class="rq ql" r="4.5"/>' +
    sheet(1, servicesSheet()) +
    connector('c1', 'k1', at(A, LEVELS[0])) +
    '<circle class="rq qu" r="4.5"/>' +
    sheet(0, interfaceSheet()) +
    labels() +
    '</svg>\n'
  );
}
