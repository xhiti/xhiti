// A year of made-up contributions that is the same on every run.
export function sampleYear(start = '2025-11-30', length = 365) {
  const first = Date.parse(`${start}T00:00:00Z`);
  let seed = 7;
  const next = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length }, (_, index) => {
    const roll = next();
    const count = roll < 0.55 ? 0 : Math.floor(next() * next() * 40) + 1;
    return { date: new Date(first + index * 86_400_000).toISOString().slice(0, 10), count };
  });
}

/**
 * Minimal well-formedness check: every tag closes in order and attribute
 * values are quoted. Enough to catch a broken template string.
 */
export function assertWellFormed(svg) {
  const stack = [];
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/gy;
  let position = 0;
  while (position < svg.length) {
    const open = svg.indexOf('<', position);
    if (open === -1) break;
    tag.lastIndex = open;
    const match = tag.exec(svg);
    if (!match) throw new Error(`Malformed tag near: ${svg.slice(open, open + 60)}`);
    const [, closing, name, , selfClosing] = match;
    if (closing) {
      const expected = stack.pop();
      if (expected !== name) throw new Error(`</${name}> closes <${expected}>`);
    } else if (!selfClosing) {
      stack.push(name);
    }
    position = tag.lastIndex;
  }
  if (stack.length > 0) throw new Error(`Unclosed: ${stack.join(', ')}`);
}

export function ids(svg) {
  return [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
}
