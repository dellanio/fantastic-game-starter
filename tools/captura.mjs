// npm run captura -- [nome] [parâmetros]   ex. npm run captura -- largada "camera=largada"
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { runGraphics } from './graphics.mjs';

const args = process.argv.slice(2);
const [nome = 'inicio', extra] = args.filter(arg => arg !== '--motion');
const motion = args.includes('--motion');
if (!nome || /[/\\]/.test(nome)) throw new Error('Use um nome de captura sem pastas.');
const dir = 'docs/game/capturas';
mkdirSync(dir, { recursive: true });
const session = randomUUID();
const captures = [];
await runGraphics({ extra }, async (page, mode, frame) => {
  const query = new URL(page.url()).searchParams;
  query.delete('webgl');
  query.sort();
  const start = Date.now();
  const prefix = `${dir}/${nome}${mode === 'webgpu' ? '' : '-webgl'}`;
  for (let index = 0; index < (motion ? 6 : 1); index++) {
    if (index > 0) {
      await page.waitForTimeout(100);
      frame = await page.screenshot();
    }
    const file = motion ? `${prefix}-${index}.png` : `${prefix}.png`;
    const metadata = {
      session, mode, params: query.toString(), index, elapsedMs: Date.now() - start,
      sha256: createHash('sha256').update(frame).digest('hex'),
    };
    captures.push({ file, frame, metadata });
  }
  return motion ? `${prefix}-[0-5].png` : `${prefix}.png`;
});

// Only replace evidence after all required backends have completed without console errors.
for (const { file, frame, metadata } of captures) {
  writeFileSync(file, frame);
  writeFileSync(file + '.json', JSON.stringify(metadata) + '\n');
}
