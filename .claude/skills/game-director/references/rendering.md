# Rendering discovery

Run `npm run skills:architecture` from the target root before any audit (`node "<absolute game-director folder>/scripts/rendering.mjs" "<target root>"` is the same). Discovery reads source and manifests without running the game. Never scan the installed skill checkout as a substitute for the target. In a monorepo select the application root. If Node is unavailable perform the following inspection manually.

1. Read project instructions, GDD, platform constraints, lockfile, build and launch commands. Trace HTML or engine entry to the active scene, actual canvas, renderer initialization, shaders, postprocessing, quality switches, device overrides, fallback and device loss. Check source files listed by discovery. Text matches can include unused branches or miss aliases, workers, bundles and custom wrappers. A dependency, capability probe, renderer class or URL is insufficient. Record file and line evidence. If unresolved, report the blocker and continue inventory only.
2. Check optional docs/rendering-profile.json and any local restriction reported by discovery. Owner restrictions take precedence. Stop on conflicts and reconcile before launching. Do not edit profiles during audit or downgrade requirements to obtain a pass. Without a profile use verified source paths. If a profile narrows the scope, state exclusions. A per-checkout override can be placed outside the repo at the path returned by localProfile(root) in the discovery module. Do not combine it with a project file.
3. Validate the actual runtime on every allowed backend. Use `npm run smoke` and `npm run captura` on the production build of a Vite game. Where they cannot run, use the game's own controls and diagnostic hooks. Verify the main initialized context or renderer backend after first draw and again after recovery. Never create a test context and call it evidence. Record build, device, adapter, URL, requested versus actual mode, fallback cause and capture per mode. Treat unexpected fallback as missing coverage. Do not run unsupported suites.
4. Use native tooling for Unity (Player graphics APIs and SystemInfo.graphicsDeviceType), Unreal (targeted RHIs and active RHI log) or Godot (project renderer, driver and startup log). Inspect exports separately. Never assume a browser build. If no compatible evidence adapter exists, give findings without a starter gate pass.
5. For WebGPU inspect WGSL/TSL compilation, validation and device errors, shadow and light quality, reflections, materials, fog, postprocessing and artifacts. Compare matching camera, seed, time, preset and device across modes when requested. Report fallback losses, missing features, frame time and memory where measurable on representative hardware. Separate software rendering and emulation. No invented metrics.

## Profile contract

Example for dual support:

```json
{"primary":"webgpu","allowed":["webgpu","webgl2"],"compareBackends":true}
```

For a single mode use that mode as primary and sole allowed entry and set compareBackends to false. Keys are webgpu, webgl2 and webgl (WebGL 1 only). Verify which version a generic WebGL request refers to. All allowed modes need evidence, even when cross-backend comparisons are disabled. Capture matching before/after controls per mode. The Three.js r188 starter supports WebGPU and WebGL 2. WebGL 1 requires the target's own compatible harness and real captures. Smoke and capture take `#view`, or else the largest canvas, and wait for `data-ready` on `body`, or else for the network to rest. `?webgl` only works in a game that reads it, and the graphics fixture is the starter's. A new game with no renderer yet can plan a target but cannot receive a runtime verdict.
