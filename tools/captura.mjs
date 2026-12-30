// npm run captura -- [nome] [parâmetros]   ex. npm run captura -- largada "camera=largada"
import { mkdirSync, writeFileSync } from 'node:fs';
import { runGraphics } from './graphics.mjs';

const [,, nome = 'inicio', extra] = process.argv;
if (!nome || /[/\\]/.test(nome)) throw new Error('Use um nome de captura sem pastas.');
const dir = 'docs/game/capturas';
mkdirSync(dir, { recursive: true });
await runGraphics({ extra }, async (page, mode, frame) => {
  const file = `${dir}/${nome}${mode === 'webgpu' ? '' : '-webgl'}.png`;
  writeFileSync(file, frame);
  return file;
});
