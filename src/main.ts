import { createKeyboard } from './input.ts';
import { createProvisorio } from './render/provisorio.ts';
import { createRenderer, fitToWindow } from './render/renderer.ts';
import { createState, step, STEP } from './sim/sim.ts';

const renderer = await createRenderer(document.querySelector<HTMLCanvasElement>('#view')!);
const view = createProvisorio();
fitToWindow(renderer, view.camera);
const read = createKeyboard();

// npm run perf reads what the last frame cost.
Object.assign(window, { __perf: () => ({ drawCalls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles }) });

const now = createState();
let before = structuredClone(now), last = performance.now(), debt = 0, frames = 0;
renderer.setAnimationLoop((time) => {
  debt += Math.min((time - last) / 1000, 0.25); // after a hidden tab, do not try to catch up minutes
  last = time;
  for (; debt >= STEP; debt -= STEP) { before = structuredClone(now); step(now, read()); }
  view.update(before, now, Math.max(0, debt) / STEP);
  renderer.render(view.scene, view.camera);
  if (++frames === 3) document.body.dataset.ready = ''; // the first scene is on screen: tools/captura.mjs waits for this
});
