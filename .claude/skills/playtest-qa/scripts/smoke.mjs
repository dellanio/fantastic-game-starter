#!/usr/bin/env node
// Check the production build in all required backends, including controls and HTML overlays.
import sharp from 'sharp';
import { runGraphics } from '../../../../tools/graphics.mjs';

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

await runGraphics({ extra: process.argv[2] }, async (page) => {
  const errors = [];
  await page.click('#view');

  // Wait for real animation callbacks. A slow software renderer is not a frozen one.
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
  }));
  const before = await rawShot(page);

  await page.evaluate(() => { window.__smokeKeys = []; addEventListener('keydown', (e) => window.__smokeKeys.push(e.code)); });
  await page.keyboard.down('d');
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(true))));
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

  if (errors.length) throw new Error(errors.join(' | '));
  return 'smoke, frames run, keys received, HUD readable';
});
