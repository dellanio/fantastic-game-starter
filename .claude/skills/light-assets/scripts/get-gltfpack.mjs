#!/usr/bin/env node
// The npm build of gltfpack cannot write KTX2 or WebP. This fetches the official native build (MIT) from the
// meshoptimizer releases, checks its fingerprint and puts it in tools/bin/ of the current project.
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { unzip } from '../../../tools/lib/unzip.mjs';

const VERSION = 'v1.3';
const BUILDS = {
  win32: ['windows', 'f6e9c09d66af23da3da71b86f0652d2413e81c734e0aecd1cd3d0e6e6e8645c0'],
  linux: ['ubuntu', '0666d9dc40d60fe5b9a45f3fc24f8e6ca87112974bd5de9ca57152aa13d06017'],
  darwin: ['macos', '1002fe6a437aa005eca541502c27b8d2b184f91f4ad0c6d282e3614a1e35e75a'],
};

const build = BUILDS[process.platform];
if (!build) { console.error(`No official build for ${process.platform}`); process.exit(1); }
const url = `https://github.com/zeux/meshoptimizer/releases/download/${VERSION}/gltfpack-${build[0]}.zip`;
const res = await fetch(url).catch((e) => ({ ok: false, status: e.cause?.code ?? e.message }));
if (!res.ok) { console.error(`Could not download ${url} (${res.status})`); process.exit(1); }
const zip = Buffer.from(await res.arrayBuffer());
if (createHash('sha256').update(zip).digest('hex') !== build[1]) { console.error('The download does not match the expected fingerprint. Nothing was installed.'); process.exit(1); }
const dir = join(process.cwd(), 'tools/bin');
mkdirSync(dir, { recursive: true });
const [file] = unzip(zip, dir);
chmodSync(join(dir, file), 0o755);
console.log(`gltfpack ${VERSION} is in tools/bin/${file}`);
