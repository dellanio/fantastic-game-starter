// Fotografa o jogo compilado: npm run captura -- [nome] [endereço extra]     ex.: npm run captura -- largada "camera=largada"
// Salva em docs/game/capturas/<nome>.png, em 1920 × 1080. Código de saída 1 se a página der erro ou não ficar pronta.
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const [,, nome = 'inicio', extra = ''] = process.argv, arquivo = `docs/game/capturas/${nome}.png`, erros = [];
if (!existsSync('dist/index.html')) { console.error('Rode npm run build antes.'); process.exit(1); }
const navegador = [process.env.CHROME, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p)); // na nuvem o Chromium já vem instalado
const servidor = await preview({ logLevel: 'error', preview: { port: 0 } });
const chrome = await chromium.launch({ ...(navegador ? { executablePath: navegador } : { channel: 'chrome' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pagina = await chrome.newPage({ viewport: { width: 1920, height: 1080 } });
  pagina.on('pageerror', (e) => erros.push(e.message));
  pagina.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) erros.push(`${m.text()} ${m.location().url}`); });
  await pagina.goto(`http://localhost:${servidor.httpServer.address().port}/?webgl&${extra}`);
  await pagina.waitForSelector('body[data-ready]', { timeout: 90_000 });
  mkdirSync('docs/game/capturas', { recursive: true });
  await pagina.screenshot({ path: arquivo, timeout: 60_000 });
} catch (e) { erros.push(e.message.split('\n')[0]); } finally { await chrome.close(); await servidor.close(); }
console.log(erros.length ? `FALHOU ${nome}: ${erros.join(' | ')}` : `ok  ${arquivo}, console sem erros`);
process.exit(erros.length ? 1 : 0);
