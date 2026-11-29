// Writes assets/hero-light.svg and assets/hero-dark.svg.
// With --check, writes nothing and fails if the committed files are stale.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { renderHero } from '../src/hero.mjs';
import { themes } from '../src/theme.mjs';

const check = process.argv.includes('--check');
const directory = new URL('../assets/', import.meta.url);
if (!check) await mkdir(directory, { recursive: true });

let stale = 0;
for (const theme of Object.values(themes)) {
  const file = new URL(`hero-${theme.name}.svg`, directory);
  const svg = renderHero(theme);
  if (check) {
    const current = await readFile(file, 'utf8').catch(() => '');
    if (current !== svg) {
      stale += 1;
      console.error(`stale: ${fileURLToPath(file)}`);
    }
  } else {
    await writeFile(file, svg);
    console.log(`wrote ${fileURLToPath(file)} (${(svg.length / 1024).toFixed(1)} kB)`);
  }
}

if (stale > 0) {
  console.error('Run `npm run build` and commit the result.');
  process.exit(1);
}
