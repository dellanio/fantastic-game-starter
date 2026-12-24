// Small zip reader, enough for release archives. Refuses entries that would land outside the folder.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, sep } from 'node:path';
import { inflateRawSync } from 'node:zlib';

export function* zipEntries(buf) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a zip file');
  let at = buf.readUInt32LE(end + 16);
  for (let i = buf.readUInt16LE(end + 10); i > 0; i--) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error('Damaged zip file');
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20);
    const nameLength = buf.readUInt16LE(at + 28), local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nameLength);
    at += 46 + nameLength + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    yield { name, data: () => {
      const raw = buf.subarray(start, start + size);
      if (method === 0) return raw;
      if (method === 8) return inflateRawSync(raw);
      throw new Error(`${name}: compression method ${method} is not supported`);
    } };
  }
}

export function unzip(buf, dir, wanted = () => true) {
  const written = [];
  for (const { name, data } of zipEntries(buf)) {
    if (name.endsWith('/') || !wanted(name)) continue;
    const path = normalize(name.replaceAll('\\', '/'));
    if (isAbsolute(path) || /^[a-z]:/i.test(path) || path.split(sep).includes('..')) throw new Error(`Unsafe path in zip: ${name}`);
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), data());
    written.push(path);
  }
  return written;
}
