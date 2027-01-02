#!/usr/bin/env node
// npm run perf -- [name] [params] [--seconds 8] [--hold KeyW] [--budget desktop|phone]
// Exit: 0 within budget, 1 over budget, 3 no graphics card, so the times are withheld.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { runGraphics } from '../../../../tools/graphics.mjs';
import { compareBudget, isSoftware, summary } from './budget.mjs';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  seconds: { type: 'string', default: '8' }, hold: { type: 'string' }, budget: { type: 'string' },
} });
const [name = 'start', extra] = positionals, seconds = Number(values.seconds);
if (/[/\\]/.test(name) || !(seconds >= 2 && seconds <= 60)) throw new Error('Use a name without folders and 2 to 60 seconds.');
const file = 'docs/game/budgets.json', limits = values.budget && { ...(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}) };
let over = false, withheld = false;

await runGraphics({ extra, hardware: true }, async (page, mode) => {
  const card = await page.evaluate(() => {
    const { context } = window.__starterContext(window.__gameCanvas()), device = context.getConfiguration?.()?.device;
    if (device) { const i = device.adapterInfo; return [i?.vendor, i?.architecture, i?.device, i?.description, i?.isFallbackAdapter && 'software'].filter(Boolean).join(' '); }
    const ext = context.getExtension('WEBGL_debug_renderer_info');
    return String(context.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : context.RENDERER));
  });
  await (await page.evaluateHandle(() => window.__gameCanvas())).click();
  await page.waitForTimeout(1000);
  if (values.hold) await page.keyboard.down(values.hold);
  const gaps = await page.evaluate((ms) => new Promise((done) => {
    const list = []; let last, end;
    requestAnimationFrame(function f(now) {
      if (last === undefined) end = now + ms; else list.push(now - last);
      last = now;
      if (now < end) requestAnimationFrame(f); else done(list);
    });
  }), seconds * 1000);
  if (values.hold) await page.keyboard.up(values.hold);
  const counts = await page.evaluate(() => window.__perf?.() ?? null);
  const megabytes = await page.evaluate(() => performance.getEntries().reduce((n, e) => n + (e.transferSize ?? 0), 0) / 1e6);
  const software = isSoftware(card);
  const result = { name, params: extra ?? '', mode, card: card || 'unknown', date: new Date().toISOString(),
    frame: software ? null : summary(gaps), ...counts, megabytes: +megabytes.toFixed(2) };
  mkdirSync('docs/game/perf', { recursive: true });
  writeFileSync(`docs/game/perf/${name}${mode === 'webgpu' ? '' : '-webgl'}.json`, JSON.stringify(result, null, 2) + '\n');
  if (software) withheld = true;
  if (limits) for (const line of compareBudget(result, values.budget, limits[values.budget])) { over = true; console.error(`over budget, ${mode}: ${line}`); }
  const time = software ? 'times withheld: software renderer' : `p50 ${result.frame.p50} ms, p95 ${result.frame.p95} ms, worst ${result.frame.worst} ms`;
  return `${time}; ${counts ? `${counts.drawCalls} draws, ${counts.triangles} triangles` : 'no window.__perf'}; ${result.megabytes} MB; ${result.card}`;
});
process.exitCode = over ? 1 : withheld ? 3 : 0;
