// Read the target project only. Never import its code or start a browser.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';

export const backends = ['webgpu', 'webgl2', 'webgl'];
export function localProfile(root) {
  const path = realpathSync(root);
  const id = createHash('sha256').update(process.platform === 'win32' ? path.toLowerCase() : path).digest('hex');
  return join(homedir(), '.config', 'fantastic-game-starter', id + '.json');
}

export function discover(root = '.') {
  const has = path => existsSync(join(root, path));
  const read = path => readFileSync(join(root, path), 'utf8');
  const json = path => JSON.parse(read(path).replace(/^\uFEFF/, ''));
  const config = 'docs/rendering-profile.json';
  const pkg = has('package.json') ? json('package.json') : {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const native = [
    has('ProjectSettings/ProjectVersion.txt') && 'Unity',
    has('project.godot') && 'Godot',
    readdirSync(root).some(f => f.endsWith('.uproject')) && 'Unreal'
  ].filter(Boolean);
  const info = { engine: native.join('/') || (deps.three ? 'Three.js ' + deps.three : 'Web'),
    commands: Object.keys(pkg.scripts ?? {}), sources: [], profile: has(config) ? config : null };
  if (native.length) return { ...info, native: true, instruction: 'Inspect native graphics settings and runtime logs. Do not run web probes.' };
  const renderers = new Set(), contexts = new Set();
  let selector = false, forced = false, dynamic = false;
  function scan(dir) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory() && !['dist','node_modules','build','test','tests','vendor'].includes(entry.name)
          && (dir || ['src','app','js','lib','client'].includes(entry.name))) scan(path);
      if (!entry.isFile() || !/\.(?:[cm]?[jt]sx?|html|vue|svelte)$/.test(path)) continue;
      const code = read(path).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
      const renderer = [...code.matchAll(/new\s+(?:\w+\.)?(WebGPU|WebGL)Renderer\s*\(/g)];
      const gl = [...code.matchAll(/\.getContext\(\s*['"](webgpu|webgl2|webgl)['"]/g)];
      const flag = /\.has\(\s*['"]webgl['"]\s*\)/.test(code);
      if (renderer.length || gl.length || flag) info.sources.push(path);
      selector ||= flag;
      for (const match of renderer) renderers.add(match[1]);
      for (const match of gl) contexts.add(match[1]);
      if (renderer.some(m => m[1] === 'WebGPU')) {
        forced ||= /forceWebGL\s*:\s*true\b/.test(code);
        dynamic ||= /\bforceWebGL\b/.test(code) && !/forceWebGL\s*:\s*true\b/.test(code);
      }
    }
  }
  scan('');
  if (renderers.size) info.renderer = [...renderers].join('/');
  const modern = Number(deps.three?.match(/0\.(\d+)/)?.[1]) >= 163;
  const detected = renderers.has('WebGPU')
    ? (forced && !dynamic ? ['webgl2'] : ['webgpu','webgl2'])
    : renderers.has('WebGL') ? (modern ? ['webgl2'] : ['webgl2','webgl'])
    : [...contexts];
  const local = localProfile(root);
  const override = existsSync(local);
  const explicit = has(config) || override;
  if (override && has(config)) throw Error('Reconcile local and project rendering profiles before testing: ' + local);
  if (override) info.profile = local;
  const profile = override ? JSON.parse(readFileSync(local,'utf8')) : has(config) ? json(config) : {
    primary: detected[0], allowed: detected, compareBackends: detected.length > 1
  };
  const { primary, allowed, compareBackends } = profile;
  const result = { ...info, detected, primary, allowed, compareBackends, selector: selector && dynamic ? '?webgl' : null };
  if (!detected.length || (!explicit && (renderers.size > 1 ||
      (renderers.has('WebGPU') && !forced && !dynamic) ||
      (renderers.has('WebGL') && !modern) || (!renderers.size && contexts.size > 1)))) {
    return { ...result, blocked: 'Ambiguous renderer. Trace the active entry point and device branches before testing.' };
  }
  if (!Array.isArray(allowed) || !allowed.length || !allowed.includes(primary) ||
      new Set(allowed).size !== allowed.length || allowed.some(m => !backends.includes(m) || !detected.includes(m)) ||
      typeof compareBackends !== 'boolean' || (compareBackends && allowed.length < 2)) {
    throw Error('Invalid or conflicting docs/rendering-profile.json. Check active renderer and allowed backends.');
  }
  return { ...result, modes: [primary, ...allowed.filter(m => m !== primary)] };
}

export function webProfile(root = '.') {
  const info = discover(root);
  if (!info.modes) throw Error(info.blocked || info.instruction);
  return info;
}

if (import.meta.main) {
  const info = discover(resolve(process.argv[2] || '.'));
  console.log(JSON.stringify(info, null, 2));
  if (info.blocked) process.exitCode = 2;
}
