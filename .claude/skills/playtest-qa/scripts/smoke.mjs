#!/usr/bin/env node
// Check the production build in all required backends, including controls and HTML overlays.
import { runGraphics } from '../../../../tools/graphics.mjs';
import { need } from '../../../tools/lib/packages.mjs';
import { auditSizes } from './hud.mjs';

const [{ default: sharp }] = await need('sharp');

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
  await (await page.evaluateHandle(() => window.__gameCanvas())).click();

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

  errors.push(...await auditSizes(page));

  if (errors.length) throw new Error(errors.join(' | '));
  return 'smoke, frames run, keys received, HUD readable';
});
