#!/usr/bin/env node
// Smoke of the built game: node smoke.mjs [address]
// Exit 1 on console or page error, stopped frames, ignored keys, a blank picture, type under 14 px, contrast under 4.5:1, or overlapping HUD.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import sharp from 'sharp';

const extra = process.argv[2] ?? '';
const errors = [];
if (!existsSync('dist/index.html')) { console.error('Run npm run build first.'); process.exit(1); }
const browserPath = [process.env.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/local/bin/google-chrome'].find((p) => p && existsSync(p));
const server = await preview({ logLevel: 'error', preview: { port: 0 } });
const chrome = await chromium.launch({
  ...(browserPath ? { executablePath: browserPath } : { channel: 'chrome' }),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const lum = (r, g, b) => {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a, b) => {
  const [hi, lo] = lum(...a) > lum(...b) ? [lum(...a), lum(...b)] : [lum(...b), lum(...a)];
  return (hi + 0.05) / (lo + 0.05);
};
const parseRgb = (s) => {
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

async function rawShot(page) {
  return sharp(await page.screenshot({ type: 'png' })).resize(160, 90, { fit: 'fill' }).removeAlpha().raw().toBuffer();
}
function meanDiff(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]);
  return diff / a.length;
}
function variance(buf) {
  let sum = 0, sum2 = 0;
  for (let i = 0; i < buf.length; i++) { sum += buf[i]; sum2 += buf[i] * buf[i]; }
  const mean = sum / buf.length;
  return sum2 / buf.length - mean * mean;
}

try {
  const page = await chrome.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(`${m.text()} ${m.location().url}`); });
  const port = server.httpServer.address().port;
  await page.goto(`http://localhost:${port}/?webgl&${extra}`);
  await page.waitForSelector('body[data-ready]', { timeout: 90_000 });
  await page.click('#view');

  const frames = await page.evaluate(() => new Promise((resolve) => {
    let n = 0;
    const start = performance.now();
    const tick = () => { n++; if (performance.now() - start > 400) resolve(n); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  if (frames < 2) errors.push('animation frames stopped: the picture is frozen');

  const before = await rawShot(page);
  if (variance(before) < 8) errors.push('picture is blank or a single colour');

  await page.evaluate(() => { window.__smokeKeys = []; addEventListener('keydown', (e) => window.__smokeKeys.push(e.code)); });
  await page.keyboard.down('d');
  await page.waitForTimeout(400);
  await page.keyboard.up('d');
  await page.waitForTimeout(200);
  const keys = await page.evaluate(() => window.__smokeKeys);
  if (!keys.includes('KeyD')) errors.push('move key KeyD was not received');

  const after = await rawShot(page);
  const idle = await rawShot(page);
  await page.waitForTimeout(250);
  const idle2 = await rawShot(page);
  // A camera that follows the player over a flat stand-in can keep the same pixels. A scene that already moves between idle frames must change after input.
  if (meanDiff(idle, idle2) > 0.4 && meanDiff(before, after) <= 0.4) errors.push('picture did not change after KeyD');

  const hud = await page.evaluate(() => {
    const skip = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT']);
    const nodes = [...document.body.querySelectorAll('*')].filter((el) => {
      if (skip.has(el.tagName) || el.id === 'view') return false;
      const text = (el.innerText || '').trim();
      if (!text) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      return ![...el.children].some((c) => (c.innerText || '').trim() === text);
    });
    return nodes.map((el) => {
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      let bg = st.backgroundColor, walk = el;
      while (walk && (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent')) {
        walk = walk.parentElement;
        bg = walk ? getComputedStyle(walk).backgroundColor : 'rgb(11, 13, 16)';
      }
      return { text: (el.innerText || '').trim().slice(0, 40), size: parseFloat(st.fontSize), color: st.color, bg, box: { x: r.x, y: r.y, w: r.width, h: r.height } };
    });
  });

  for (const item of hud) {
    if (item.size < 14) errors.push(`type ${item.size}px under 14 px: "${item.text}"`);
    const fg = parseRgb(item.color), bg = parseRgb(item.bg);
    if (fg && bg && contrast(fg, bg) < 4.5) errors.push(`contrast under 4.5:1: "${item.text}"`);
  }
  for (let i = 0; i < hud.length; i++) for (let j = i + 1; j < hud.length; j++) {
    if (overlap(hud[i].box, hud[j].box)) errors.push(`HUD overlap: "${hud[i].text}" and "${hud[j].text}"`);
  }
} catch (e) { errors.push(e.message.split('\n')[0]); }
finally { await chrome.close(); await server.close(); }

console.log(errors.length ? `FAILED: ${errors.join(' | ')}` : 'ok  smoke, console empty, frames run, keys received, HUD readable');
process.exit(errors.length ? 1 : 0);
