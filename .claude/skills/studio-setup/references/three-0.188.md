# Names that changed by three 0.188

Read in the source of three 0.188.0. If the project uses another version, check `node_modules/three/src` again.

| Old habit | In 0.188 |
| --- | --- |
| `new WebGPURenderer({ trackTimestamp: true })` | removed; use `GPUTimer` |
| `renderer.resolveTimestampsAsync()` | removed; `const t = new GPUTimer(renderer); t.begin(); render(); const r = await t.end()`, `r.delta` in ms or `r === null` |
| `new PostProcessing(renderer)` | renamed `RenderPipeline`; the old name only warns |
| `renderer.renderAsync()`, `computeAsync()` | `await renderer.init()` once, then plain `render()` and `compute()` |
| `KTX2Loader.detectSupportAsync()` | deprecated; `detectSupport(renderer)` after `init()` |
| `PCFSoftShadowMap` | removed from `WebGPURenderer`; use `PCFShadowMap` or `VSMShadowMap` |
| `THREE.Clock` | `THREE.Timer`: `timer.update(now)`, `getDelta()`, `getElapsed()` |

## Counting work

`renderer.info.render.drawCalls` adds up every pass of a frame (shadows, reflection, post) and is cleared once
per frame by the animation loop. On the classic `WebGLRenderer` the counter is `info.render.calls` and is cleared
on every `render()` unless `info.autoReset = false`.

## Backend checks

- `renderer.backend.isWebGPUBackend` is `true` on WebGPU and `undefined` on the WebGL 2 fallback, after `init()`.
- Storage buffers in a vertex shader and real compute need WebGPU. The fallback emulates some compute with
  transform feedback; do not build a feature on it without testing with `?webgl`.
- `new WebGPURenderer({ forceWebGL: true })` is how the fallback is tested on a machine that has WebGPU.
