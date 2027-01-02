import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isGame, problems } from '../.claude/skills/prompt-first/scripts/lib.mjs';

const skill = join(import.meta.dirname, '../.claude/skills/prompt-first');
const good = `# wet-street
Request: the street looks dry after the rain
Skills: water-wet-surfaces
Reference: docs/street.png | lamps reflect only inside the puddles

## Files
- src/street.ts
- src/puddles.ts (new)

## Cause
Roughness is one constant, so the rain never changes the reflection.
- src/street.ts:1 \`asphalt.roughness = 0.9;\`

## Parameters
| What | Now | Change to |
| --- | --- | --- |
| roughness of the puddle | 0.9 | 0.05 |

## Acceptance
- [ ] Lamps reflect only in the puddles | capture beside the reference
- [ ] The frame costs the same as before | npm run perf

## Result
`;

function game(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'prompt-first-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, text) => { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), text); };
  put('package.json', '{"name":"my-game","dependencies":{"three":"1"}}');
  put('src/street.ts', 'asphalt.roughness = 0.9;\n');
  put('src/gun.ts', 'gun.kick = 1;\n');
  put('docs/street.png', 'picture');
  for (const [path, text] of Object.entries(files)) put(path, text);
  const git = (...args) => spawnSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=noreply@github.com', ...args]);
  git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'start');
  const env = { ...process.env, PROMPT_FIRST_STATE: join(root, '.git/state') };
  const node = (script, args, input) => spawnSync(process.execPath, [join(skill, 'scripts', script), ...args], { cwd: root, env, input, encoding: 'utf8' });
  const hook = (hook_event_name, more = {}, args = []) => {
    const run = node('guard.mjs', args, JSON.stringify({ session_id: 's', cwd: root, hook_event_name, ...more }));
    assert.equal(run.status, 0, run.stderr);
    return run.stdout ? JSON.parse(run.stdout) : null;
  };
  const tool = (tool_name, tool_input, args) => hook('PreToolUse', { tool_name, tool_input }, args)?.hookSpecificOutput.permissionDecision ?? 'free';
  return { root, put, hook, tool, edit: (path) => tool('Edit', { file_path: join(root, path) }), brief: (...args) => node('brief.mjs', args) };
}

test('a game file opens only through the brief that lists it, and a new message closes it', (t) => {
  const g = game(t);
  assert.match(g.hook('UserPromptSubmit').hookSpecificOutput.additionalContext, /do not edit from the message/);
  assert.equal(g.edit('src/street.ts'), 'deny');
  assert.equal(g.edit('docs/briefs/wet-street.md'), 'free');
  assert.equal(g.edit('.prompt-first-off'), 'deny');

  const made = g.brief('new', 'wet-street', 'the street looks dry after the rain');
  assert.match(made.stdout, /water-wet-surfaces/);
  assert.equal(g.brief('open', 'wet-street').status, 1, 'an empty brief must not open');
  assert.equal(g.edit('src/street.ts'), 'deny');

  g.put('docs/briefs/wet-street.md', good);
  assert.equal(g.brief('open', 'wet-street').status, 0);
  assert.equal(g.edit('src/street.ts'), 'free');
  assert.equal(g.edit('src/puddles.ts'), 'free');
  assert.equal(g.edit('src/gun.ts'), 'deny');

  g.put('src/street.ts', 'asphalt.roughness = wet;\n');
  g.hook('UserPromptSubmit');
  assert.equal(g.edit('src/street.ts'), 'deny', 'the next loose request cannot use the last brief');
  assert.equal(g.brief('open', 'wet-street').status, 0, 'the same item goes on after its quoted code changed');
  assert.equal(g.edit('src/street.ts'), 'free');
});

test('shell commands and Codex patches meet the same door, reading does not', (t) => {
  const g = game(t);
  g.hook('UserPromptSubmit');
  const src = join(g.root, 'src/street.ts').replaceAll('\\', '/');
  const bash = process.platform === 'win32' ? src.replace(/^([A-Z]):/i, (_, d) => '/' + d.toLowerCase()) : src;
  for (const command of ["sed -i 's/0.9/0.1/' src/street.ts", 'cat > src/new.ts <<EOF\nx > y\nEOF', `echo 1 >> "${bash}"`, 'cp /tmp/a.ts src/street.ts', 'cat a | tee src/street.ts', 'rm src/gun.ts', 'rtk sed -i s/a/b/ src/gun.ts', 'cd src && echo 1 > gun.ts'])
    assert.equal(g.tool('Bash', { command }), 'deny', command);
  for (const command of ['Set-Content -Path src/street.ts -Value "x"', 'Get-Content a | Out-File src/gun.ts -Encoding utf8', '"x" | Set-Content -Encoding utf8 src/gun.ts',
    'Out-File -Encoding utf8 -FilePath src/gun.ts', 'Remove-Item -ErrorAction SilentlyContinue src/gun.ts', 'Copy-Item a.ts -Destination src/gun.ts', 'New-Item -ItemType File src/new.ts'])
    assert.equal(g.tool('PowerShell', { command }), 'deny', command);
  // Seen in a real Codex session: the brief itself, written from PowerShell with code between the quotes.
  for (const command of ["@'\n# item\nProof | node -e \"if (a > src/gun.ts) b()\"\nrm src/gun.ts\n'@ | Set-Content -Encoding utf8 docs/briefs/item.md", 'New-Item -ItemType Directory -Force src/fx', 'Set-Content docs/a.md "x" -NoNewline', 'Get-Content src/gun.ts -Encoding utf8'])
    assert.equal(g.tool('Bash', { command }), 'free', command);
  for (const command of ['cat src/street.ts', 'npm run build 2>&1 | tail -5', 'grep -n "=> a" src/street.ts > /dev/null', 'sed -n 1,9p src/street.ts', "node -e 'if (a > b) c()'", 'cat > docs/notes.md <<EOF\n> src/gun.ts\nEOF', 'cp src/street.ts /tmp/copy.ts', 'cd /tmp && echo 1 > package.json', 'cd $W/game && echo 1 > src/gun.ts'])
    assert.equal(g.tool('Bash', { command }), 'free', command);
  assert.equal(g.tool('apply_patch', { command: '*** Begin Patch\n*** Update File: src/gun.ts\n@@\n-a\n+b\n*** End Patch' }), 'deny');
  assert.equal(g.tool('apply_patch', { command: '*** Begin Patch\n*** Add File: docs/briefs/a.md\n+b\n*** End Patch' }), 'free');
});

test('the turn does not end quietly with a change outside a brief or a brief left open', (t) => {
  const g = game(t);
  g.put('src/gun.ts', 'the user was already changing this\n');
  g.hook('UserPromptSubmit');
  assert.equal(g.hook('Stop'), null);
  g.put('src/street.ts', 'written by a script\n');
  const end = g.hook('Stop');
  assert.equal(end.decision, 'block');
  assert.match(end.reason, /src\/street\.ts/);
  assert.doesNotMatch(end.reason, /gun/);
  assert.equal(g.hook('Stop', { stop_hook_active: true }), null, 'it asks once');

  g.put('src/street.ts', 'asphalt.roughness = 0.9;\n');
  g.put('docs/briefs/wet-street.md', good);
  g.brief('open', 'wet-street');
  g.edit('src/street.ts');
  g.put('src/street.ts', 'asphalt.roughness = 0.05;\n');
  assert.match(g.hook('Stop').reason, /wet-street is still open/);
  assert.equal(g.brief('done', 'wet-street').status, 1);
  g.put('docs/briefs/wet-street.md', good.replace('[ ]', '[x]').replace('[ ]', '[!]') + 'Capture street.png: lamps only in puddles. Frame time not measured, no graphics card.\n');
  assert.match(g.brief('done', 'wet-street').stdout, /\[!\]/);
  assert.equal(g.hook('Stop'), null);
});

test('a brief with wishes, invented code or a missing picture is refused', (t) => {
  const { root } = game(t);
  assert.deepEqual(problems(root, good), []);
  for (const [from, to, field] of [
    ['| 0.05 |', '| more realistic |', /Parameters/], ['roughness = 0.9;`', 'roughness = 0.7;`', /Cause/], ['docs/street.png', 'docs/other.png', /Reference/],
    ['| lamps reflect only inside the puddles', '', /Reference/], ['- src/street.ts\n', '- src/road.ts\n', /Files/], ['- src/street.ts\n', '- src/\n', /too wide/], [' | npm run perf', '', /Acceptance/],
  ]) assert.match(problems(root, good.replace(from, to)).join('\n'), field, to);
});

test('only games are protected, and a project with its own copy answers once', (t) => {
  const site = mkdtempSync(join(tmpdir(), 'site-'));
  t.after(() => rmSync(site, { recursive: true, force: true }));
  writeFileSync(join(site, 'package.json'), '{"name":"shop","dependencies":{"three":"1"}}');
  assert.equal(isGame(site), false);
  writeFileSync(join(site, 'README.md'), '# Redwater\nA western game.');
  assert.equal(isGame(site), true);
  const g = game(t, { '.claude/skills/prompt-first/scripts/guard.mjs': '' });
  const input = { file_path: join(g.root, 'src/street.ts') };
  assert.equal(g.tool('Edit', input, ['--plugin']), 'free');
  assert.equal(g.tool('Edit', input), 'deny');
});

test('as a plugin it touches nothing until the user asks for the lock in that game', (t) => {
  const g = game(t, { 'README.md': '# A game', 'docs/GDD.md': 'x', 'docs/briefs/old.md': 'x' }), plugin = ['--plugin'];
  const edit = (path) => g.tool('Edit', { file_path: join(g.root, path) }, plugin);
  assert.equal(g.hook('UserPromptSubmit', {}, plugin), null);
  assert.equal(edit('src/street.ts'), 'free');
  g.put('src/street.ts', 'changed by a script\n');
  assert.equal(g.hook('Stop', {}, plugin), null);
  g.put('src/street.ts', 'asphalt.roughness = 0.9;\n');

  assert.equal(g.brief('on').status, 0);
  assert.ok(existsSync(join(g.root, '.prompt-first-on')));
  assert.match(g.hook('UserPromptSubmit', {}, plugin).hookSpecificOutput.additionalContext, /do not edit from the message/);
  assert.equal(edit('src/street.ts'), 'deny');
  assert.equal(edit('.prompt-first-on'), 'deny', 'only the user removes the lock');
  assert.equal(g.tool('Bash', { command: 'rm .prompt-first-on' }, plugin), 'deny');
  g.put('docs/briefs/wet-street.md', good);
  assert.equal(g.brief('open', 'wet-street').status, 0);
  assert.equal(edit('src/street.ts'), 'free');
  assert.equal(edit('src/gun.ts'), 'deny');
  g.put('.prompt-first-off', '');
  assert.equal(edit('src/gun.ts'), 'free');
});

test('the lock follows the folder of the marker, also above a package that looks like a game', (t) => {
  const g = game(t, { 'packages/play/package.json': '{"name":"my-game","dependencies":{"three":"1"}}', 'packages/play/README.md': 'a game', 'packages/play/src/a.ts': 'speed = 1.5;\n', '.prompt-first-on': '' });
  const edit = () => g.tool('Edit', { file_path: join(g.root, 'packages/play/src/a.ts') }, ['--plugin']);
  assert.equal(edit(), 'deny');
  g.put('docs/briefs/speed.md', good.replace('- src/street.ts\n', '- packages/play/src/a.ts\n').replace('- src/street.ts:1 `asphalt.roughness = 0.9;`', '- packages/play/src/a.ts:1 `speed = 1.5;`'));
  const open = spawnSync(process.execPath, [join(skill, 'scripts/brief.mjs'), 'open', 'speed'], { cwd: join(g.root, 'packages/play'), env: { ...process.env, PROMPT_FIRST_STATE: join(g.root, '.git/state') }, encoding: 'utf8' });
  assert.equal(open.status, 0, open.stderr);
  assert.equal(edit(), 'free');
});

test('the hook commands of Claude Code and Codex really start the guard, in the shell each one uses', (t) => {
  const g = game(t, { '.prompt-first-on': '' }), root = join(import.meta.dirname, '..'), plain = { ...process.env, CLAUDE_PLUGIN_ROOT: root, CLAUDE_PROJECT_DIR: root, PLUGIN_ROOT: root, PROMPT_FIRST_STATE: join(g.root, '.git/state') };
  const input = JSON.stringify({ session_id: 'h', cwd: g.root, hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: join(g.root, 'src/street.ts') } });
  const windows = process.platform === 'win32';
  for (const [file, shells] of [
    ['.claude/settings.json', ['bash']], ['.claude/skills/prompt-first/hooks/claude.json', ['bash']],
    ['.codex/hooks.json', windows ? ['powershell'] : ['sh']], ['.claude/skills/prompt-first/hooks/codex.json', windows ? ['powershell', 'cmd'] : ['sh']],
  ]) {
    const { hooks } = JSON.parse(readFileSync(join(root, file), 'utf8'));
    assert.deepEqual(Object.keys(hooks), ['UserPromptSubmit', 'PreToolUse', 'Stop'], file);
    const commands = new Set(Object.values(hooks).flatMap(([h]) => h.hooks.map((x) => x.command)));
    assert.equal(commands.size, 1, file);
    for (const shell of shells) for (const command of commands) {
      const line = file.startsWith('.codex') || file.endsWith('codex.json') ? command : command.replace(/\$\{(\w+)\}/g, (_, v) => plain[v].replaceAll('\\', '/'));
      const run = shell === 'powershell' ? spawnSync('powershell', ['-NoProfile', '-Command', line], { cwd: root, env: plain, input, encoding: 'utf8' })
        : shell === 'cmd' ? spawnSync(line, { shell: true, cwd: root, env: plain, input, encoding: 'utf8' })
          : spawnSync(windows ? gitBash() : shell, ['-c', line], { cwd: root, env: plain, input, encoding: 'utf8' });
      assert.match(run.stdout ?? '', /"deny"/, `${file} in ${shell}: ${run.stderr || run.error}`);
    }
  }
});

/** Plain "bash" on Windows may be the one of WSL. */
function gitBash() {
  const git = spawnSync('git', ['--exec-path'], { encoding: 'utf8' }).stdout.trim();
  return [join(git, '../../../bin/bash.exe'), join(git, '../../../usr/bin/bash.exe')].find((p) => existsSync(p)) ?? 'bash';
}
