import { test } from 'node:test';
import { execFileSync } from 'node:child_process';

test('Codex entry points match the project skills without relying on symlinks', () => {
  execFileSync(process.execPath, ['tools/sync-skills.mjs', '--check'], { stdio: 'inherit' });
});
