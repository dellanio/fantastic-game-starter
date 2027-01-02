import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { need } from '../../../tools/lib/packages.mjs';
import { readTechniques } from './techniques.mjs';

const [{ default: sharp }] = await need('sharp');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function verifyEvidence(folder, sheet, profile) {
  const root = realpathSync(folder);
  function read(name) {
    const path = realpathSync(resolve(root, name));
    if (!path.startsWith(root + sep)) throw new Error(`Evidence outside docs/game: ${name}`);
    return readFileSync(path);
  }

  for (const role of ['author', 'reviewer']) {
    if (typeof sheet[role] !== 'string' || !sheet[role].trim()) throw new Error(`Identify the ${role}`);
  }
  if (sheet.author.trim().toLowerCase() === sheet.reviewer.trim().toLowerCase()) {
    throw new Error('A different reviewer must judge the captures');
  }
  const art = read('02-art-direction.md').toString('utf8').replaceAll('\r\n', '\n');
  const reasons = {};
  const plan = readTechniques(art, reasons);
  const records = new Map();
  async function image(name, reference = false) {
    const bytes = read(name);
    const decoder = sharp(bytes, { failOn: 'warning' });
    const info = await decoder.metadata();
    if (!reference && (info.format !== 'png' || info.width !== 1920 || info.height !== 1080)) {
      throw new Error(`${name}: expected a 1920 x 1080 PNG`);
    }
    const pixels = await decoder.flatten().toColourspace('srgb').raw().toBuffer();
    if (pixels.every((value, i) => value === pixels[i % 3])) throw new Error(`${name}: blank image`);
    return { sha256: digest(bytes), pixels: digest(pixels) };
  }
  const reference = await image(sheet.reference, true);

  async function capture(name) {
    if (records.has(name)) return records.get(name);
    const data = JSON.parse(read(name + '.json'));
    const file = await image(name);
    const query = new URLSearchParams(data.params);
    const camera = query.get('camera');
    if (file.pixels === reference.pixels || file.sha256 !== data.sha256 ||
        !camera?.trim() || !profile.modes.includes(data.mode) ||
        typeof data.session !== 'string' || !data.session || !Number.isInteger(data.index) ||
        !Number.isFinite(data.elapsedMs)) {
      throw new Error(`${name}: inconsistent capture or missing camera, recapture with npm run captura`);
    }
    const record = { data, camera, query, pixels: file.pixels };
    records.set(name, record);
    return record;
  }

  if (!Array.isArray(sheet.views) || sheet.views.length < 3) throw new Error('Supply three gameplay views');
  const views = [];
  for (const path of sheet.views) views.push(await capture(path));
  if (new Set(views.map(v => v.camera)).size < 3 || new Set(views.map(v => v.pixels)).size < 3) {
    throw new Error('Supply three distinct gameplay cameras and images');
  }
  for (const score of Object.values(sheet.scores)) await capture(score.capture);

  if (!Array.isArray(sheet.motion) || sheet.motion.length !== 6) throw new Error('Supply six motion frames');
  const sequence = [];
  for (const [index, path] of sheet.motion.entries()) {
    const frame = await capture(path);
    const first = sequence[0]?.data;
    const current = frame.data;
    if (current.index !== index || (first && (current.session !== first.session || current.mode !== first.mode ||
        current.params !== first.params || current.elapsedMs - sequence[index - 1].data.elapsedMs < 95))) {
      throw new Error('Expected six ordered frames from one motion capture');
    }
    sequence.push(frame);
  }
  if (new Set(sequence.map(v => v.pixels)).size < 2) throw new Error('No visible motion');

  for (const [key, review] of Object.entries(sheet.realism)) {
    if (review.status === 'na') {
      if (plan[key] !== 'na' || review.evidence.trim() !== reasons[key]) {
        throw new Error(`${key}: exclusion differs from art direction`);
      }
      continue;
    }
    if (plan[key] !== 'required') throw new Error(`${key}: resolve applicability in art direction`);
    let controls;
    const sessions = [];
    for (const mode of profile.modes) {
      if (!profile.compareBackends) controls = undefined;
      const [before, after] = review[mode];
      const baseline = await capture(before);
      const final = await capture(after);
      if (baseline.pixels === final.pixels && review.status === 'pass') {
        throw new Error(`${key}: duplicate pixels in ${mode}`);
      }
      for (const [index, frame] of [baseline, final].entries()) {
        const params = new URLSearchParams(frame.query);
        if (frame.data.mode !== mode || params.get('technique') !== key ||
            params.get('variant') !== ['before', 'after'][index]) {
          throw new Error(`${key}: wrong backend or variant for ${mode}`);
        }
        params.delete('variant');
        controls ??= params.toString();
        sessions[index] ??= frame.data.session;
        if (params.toString() !== controls || (profile.compareBackends && frame.data.session !== sessions[index])) {
          throw new Error(`${key}: mismatched camera, parameters or capture sessions`);
        }
      }
    }
  }
  // Bind approval to the review, plan, reference and every verified file, including motion.
  return digest(JSON.stringify({ primary: profile.primary, modes: profile.modes, compare: profile.compareBackends, sheet, plan, reasons, reference, captures: [...records].map(([name, frame]) => [name, frame.data]) }));
}
