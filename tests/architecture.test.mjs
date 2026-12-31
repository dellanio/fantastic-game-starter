import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { discover, webProfile } from '../.claude/skills/game-director/scripts/rendering.mjs';

test('architecture discovery distinguishes targets, restrictions and conflicts', t => {
  const root = mkdtempSync(join(tmpdir(), 'architecture-'));
  t.after(() => rmSync(root, {recursive:true,force:true}));
  const put = (path, value) => writeFileSync(join(root,path), value);
  mkdirSync(join(root,'docs'));
  const restrict = (primary,allowed=[primary],compareBackends=false) =>
    put('docs/rendering-profile.json',JSON.stringify({primary,allowed,compareBackends}));
  assert.throws(() => webProfile(root), /Ambiguous/);
  for (const mode of ['webgl','webgl2','webgpu']) {
    put('main.js', "canvas.getContext('" + mode + "')");
    assert.deepEqual(webProfile(root).modes,[mode]);
  }
  put('main.js', "new WebGPURenderer({forceWebGL:true})");
  assert.deepEqual(webProfile(root).modes,['webgl2']);
  put('main.js', "new WebGPURenderer({forceWebGL: params.has('webgl')})");
  assert.deepEqual(webProfile(root).modes,['webgpu','webgl2']);
  restrict('webgpu');
  assert.deepEqual(webProfile(root).modes,['webgpu']);
  restrict('webgl2');
  assert.deepEqual(webProfile(root).modes,['webgl2']);
  restrict('webgl');
  assert.throws(() => webProfile(root),/conflicting/);
  restrict('webgpu',['webgpu'],true);
  assert.throws(() => webProfile(root),/conflicting/);
  put('project.godot','');
  assert.equal(discover(root).engine,'Godot');
  assert.throws(() => webProfile(root),/native/);
});
