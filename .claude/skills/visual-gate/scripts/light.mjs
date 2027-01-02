#!/usr/bin/env node
// Light and colour of a capture against its reference: node light.mjs reference.png capture.png [more pairs] [--sheet out.jpg]
// It reports and never approves. Values go from 0 to 255; saturation is a percentage.
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { need } from '../../../tools/lib/packages.mjs';

const [{ default: sharp }] = await need('sharp');

const MEASURES = {
  shadows: [12, 'shadows too light', 'shadows too dark'],
  midtones: [15, 'picture too light', 'picture too dark'],
  highlights: [18, 'highlights too bright', 'highlights dull'],
  contrast: [20, 'contrast too hard', 'washed out'],
  saturation: [8, 'colour too strong', 'colour faded'],
  warmth: [12, 'too warm', 'too cold'],
};

export async function measure(image) {
  const { data, info } = await sharp(image).flatten({ background: '#000' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height, bins = new Uint32Array(256);
  let red = 0, blue = 0, saturation = 0;
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2], max = Math.max(r, g, b);
    bins[Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)]++;
    red += r; blue += b; saturation += (max - Math.min(r, g, b)) / Math.max(max, 1);
  }
  const at = (k) => { let seen = 0; for (let v = 0; v < 256; v++) if ((seen += bins[v]) >= k * n) return v; return 255; };
  const shadows = at(0.05), highlights = at(0.95);
  return { shadows, midtones: at(0.5), highlights, contrast: highlights - shadows, saturation: (100 * saturation) / n, warmth: (red - blue) / n };
}

export function compareLight(reference, capture) {
  return Object.entries(MEASURES).map(([name, [limit, above, below]]) => {
    const difference = capture[name] - reference[name];
    return { name, reference: Math.round(reference[name]), capture: Math.round(capture[name]), difference: Math.round(difference), note: Math.abs(difference) <= limit ? '' : difference > 0 ? above : below };
  });
}

/** Reference on the left, game on the right, one row per pair. */
async function sheet(pairs, out) {
  const rows = [];
  for (const pair of pairs) rows.push(await Promise.all(pair.map((f) => sharp(f).resize({ height: 540 }).flatten().png().toBuffer({ resolveWithObject: true }))));
  const width = Math.max(...rows.map(([a, b]) => a.info.width + b.info.width + 12));
  await sharp({ create: { width, height: rows.length * 552, channels: 3, background: '#141414' } })
    .composite(rows.flatMap(([a, b], i) => [{ input: a.data, left: 0, top: i * 552 }, { input: b.data, left: a.info.width + 12, top: i * 552 }])).toFile(out);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { values, positionals: files } = parseArgs({ allowPositionals: true, options: { sheet: { type: 'string' } } });
  if (!files.length || files.length % 2) { console.error('Use: light.mjs reference.png capture.png [more pairs] [--sheet out.jpg]'); process.exit(2); }
  const pairs = Array.from({ length: files.length / 2 }, (_, i) => files.slice(i * 2, i * 2 + 2));
  for (const [a, b] of pairs) { console.log(`${a}  x  ${b}`); console.table(compareLight(await measure(a), await measure(b))); }
  if (values.sheet) { await sheet(pairs, values.sheet); console.log(`${values.sheet}: reference on the left, game on the right. Open it: close numbers do not mean a good picture.`); }
}
