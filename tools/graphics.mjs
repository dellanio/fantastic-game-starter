import { existsSync } from 'node:fs';
import { webProfile } from '../.claude/skills/game-director/scripts/rendering.mjs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { createServer, preview } from 'vite';

export function graphicsURL(base, mode, extra = '') {
  const url = new URL(base);
  url.search = extra;
  url.searchParams.delete('webgl');
  if (mode === 'webgl2') url.searchParams.set('webgl', '');
  return url;
}

export function checkBackend(expected, actual) {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual ?? 'no active context'}`);
}

export async function checkFrame(png) {
  // Per-channel variance also catches a solid non-grey image.
  const { channels } = await sharp(png).removeAlpha().stats();
  if (channels.every((c) => c.stdev ** 2 < 8)) throw new Error('Picture is blank or a single colour');
}

async function checkPage(page, url, mode, run, profile) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text());
  });
  try {
    // Observe contexts created by the game. Probing getContext on an unused canvas would create one.
    await page.addInitScript(() => {
      const contexts = new WeakMap();
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const context = original.apply(this, args);
        if (context) contexts.set(this, { mode: args[0], context });
        return context;
      };
      window.__starterContext = canvas => contexts.get(canvas);
    });
    await page.goto(url.href);
    await page.waitForSelector('body[data-ready]', { timeout: 90_000 });
    // Inspect the initialized canvas. The default URL alone does not prove WebGPU ran.
    const actual = await page.locator('#view').evaluate(canvas => {
      const record = window.__starterContext(canvas);
      if (!record) return null;
      const { mode, context } = record;
      const gpu = mode === 'webgpu' && context.getConfiguration();
      if (gpu) {
        gpu.device.addEventListener('uncapturederror', (event) => console.error(event.error.message));
        return 'webgpu';
      }
      return mode.startsWith('webgl') && !context.isContextLost() ? mode : null;
    });
    checkBackend(mode, actual);
    const frame = await page.screenshot({ timeout: 60_000 });
    await checkFrame(frame);
    if (errors.length) throw new Error('Page failed during initialization');
    const result = await run(page, mode, frame, profile);
    if (!errors.length) return result;
  } catch (error) {
    errors.push(error.message);
  }
  throw new Error(errors.join(' | '));
}

// Serve the production build for smoke and capture. Only the isolated skill test needs source modules.
export async function runGraphics({ extra, fixture = false, hardware = false, viewport = { width: 1920, height: 1080 } }, run) {
  const profile = webProfile();
  if (profile.modes.includes('webgl') || (profile.renderer?.includes('WebGPU') &&
      profile.modes.includes('webgl2') && !profile.selector && profile.detected.includes('webgpu'))) {
    throw Error('This starter harness cannot force the requested backend. Use the target game adapter.');
  }
  if (!fixture && !existsSync('dist/index.html')) throw new Error('Run npm run build first.');
  const address = { host: '127.0.0.1', port: 0 };
  const server = fixture
    ? await createServer({ configFile: false, logLevel: 'error', server: { ...address, hmr: false, watch: null } })
    : await preview({ logLevel: 'error', preview: address });
  const failures = [];
  let browser;
  try {
    if (fixture) await server.listen();
    const base = `http://127.0.0.1:${server.httpServer.address().port}/${fixture ? 'tests/graphics/' : ''}`;
    const executablePath = [process.env.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/local/bin/google-chrome'].find((p) => p && existsSync(p));
    browser = await chromium.launch({
      ...(executablePath ? { executablePath } : { channel: 'chrome' }),
      // hardware: let the browser use the graphics card. Every other check keeps the software renderer, which repeats on any machine.
      args: hardware ? [profile.modes.includes('webgpu') ? '--enable-unsafe-webgpu' : '--disable-webgpu', '--ignore-gpu-blocklist', '--force-high-performance-gpu']
        : [profile.modes.includes('webgpu') ? '--enable-unsafe-webgpu' : '--disable-webgpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader',
        ...(process.platform === 'linux' ? ['--enable-features=Vulkan', '--use-vulkan=swiftshader'] : [])],
    });
    for (const mode of profile.modes) {
      const page = await browser.newPage({ viewport });
      // Close the page to cancel pending evaluate() calls on a frozen application.
      const timer = setTimeout(() => page.close().catch(() => {}), 150_000);
      try {
        const result = await checkPage(page, graphicsURL(base, mode, extra), mode, run, profile);
        console.log(`ok  ${mode}  ${result}`);
      } catch (error) {
        failures.push(`${mode}: ${error.message}`);
      } finally {
        clearTimeout(timer);
        await page.close();
      }
    }
  } finally {
    try { await browser?.close(); } finally { await server.close(); }
  }
  if (failures.length) throw new Error(failures.join('\n'));
}
