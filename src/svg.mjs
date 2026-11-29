// Small helpers for writing SVG and CSS by hand.

/** Number to a short string: at most `digits` decimals, no trailing zeros. */
export function num(value, digits = 2) {
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export function esc(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Build an @keyframes rule from stops given in seconds.
 * `stops` is a list of [seconds, "css declarations"]; `loop` is the length
 * of the whole animation in seconds.
 */
export function keyframes(name, loop, stops) {
  const body = stops
    .map(([seconds, declarations]) => {
      if (seconds < 0 || seconds > loop) {
        throw new RangeError(`${name}: stop at ${seconds}s is outside the ${loop}s loop`);
      }
      return `${num((seconds / loop) * 100, 3)}%{${declarations}}`;
    })
    .join('');
  return `@keyframes ${name}{${body}}`;
}

/** Stops that hold `off`, switch to `on` during each [start, end] window, and return. */
export function windows(loop, ranges, { on, off, ramp = 0.12 }) {
  const stops = [[0, off]];
  for (const [start, end] of ranges) {
    stops.push([Math.max(0, start - ramp), off], [start, on], [end, on], [Math.min(loop, end + ramp), off]);
  }
  stops.push([loop, off]);
  return stops;
}

export const points = (list) => list.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');
