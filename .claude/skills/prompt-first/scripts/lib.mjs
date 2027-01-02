// Shared by brief.mjs (the agent runs it) and guard.mjs (the hooks run it).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

export const FOLDER = 'docs/briefs';
export const OFF = '.prompt-first-off';
/** As a plugin the protection reaches every project of the user, so it only acts where this file is. */
export const ON = '.prompt-first-on';
const windows = process.platform === 'win32';
const slash = (p) => p.replaceAll('\\', '/');
const key = (p) => (windows ? slash(p).toLowerCase() : slash(p));
const read = (f) => { try { return readFileSync(f, 'utf8').replaceAll('\r\n', '\n'); } catch { return ''; } };
export const json = (f) => { try { return JSON.parse(read(f)); } catch { return {}; } };

/** Git Bash writes /c/folder for C:/folder. */
export const native = (p) => (windows ? p.replace(/^\/([a-z])\//i, '$1:/') : p);

/** A page that merely uses three is not a game: some other sign is needed. */
export function isGame(dir) {
  if (['docs/game', 'docs/GDD.md', 'GDD.md', FOLDER, '.claude/skills/game-director'].some((p) => existsSync(join(dir, p)))) return true;
  const pkg = json(join(dir, 'package.json')), deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  return deps.includes('three') && (deps.some((d) => /rapier|cannon|ammo|jolt|havok/.test(d)) ||
    /\b(games?|jogos?|players?|jogador(es)?)\b/i.test([pkg.name, pkg.description, ...(pkg.keywords ?? []),
      ...['README.md', 'CLAUDE.md', 'AGENTS.md'].map((f) => read(join(dir, f)).slice(0, 700))].join(' ').replace(/[-_]/g, ' ')));
}

/** A project that carries its own copy of this skill answers by its own hooks. */
export const ownCopy = (root) => existsSync(join(root, '.claude/skills/prompt-first/scripts/guard.mjs'));
const marked = (dir) => existsSync(join(dir, ON));

/** Nearest game above a path, or ''. The search ends at the repository. `plugin`: only a folder with the marker counts. */
export function findGame(start, plugin = false) {
  for (let dir = resolve(start); ; dir = dirname(dir)) {
    if (dir === homedir() || dir === dirname(dir)) return '';
    if (plugin ? marked(dir) : isGame(dir)) return existsSync(join(dir, OFF)) ? '' : dir;
    if (existsSync(join(dir, '.git'))) return '';
  }
}

/** The folder whose briefs count: the one the hooks protect when there is a marker, otherwise the nearest game. */
export function briefRoot(start) {
  const root = findGame(start, true);
  return root && !ownCopy(root) ? root : findGame(start) || resolve(start);
}

/** Path inside the game when a change there changes the game, otherwise ''. Notes, tests, tools and prototypes are free. */
export function guarded(root, file) {
  const path = slash(relative(root, resolve(root, native(file))));
  if (!path || path.startsWith('../') || isAbsolute(path)) return '';
  if (path === OFF) return path;
  if (/^(\.|docs\/|tests?\/|tools\/|prototype\/|dist\/|build\/)/.test(path) || /(^|\/)(node_modules|\.git)\//.test(path)) return '';
  return /\.(md|txt|log|lock)$|(^|\/)package-lock\.json$/i.test(path) ? '' : path;
}

const store = process.env.PROMPT_FIRST_STATE ?? join(tmpdir(), 'prompt-first');
const name = (text) => createHash('sha256').update(text).digest('hex').slice(0, 20) + '.json';
const real = (root) => { try { return key(realpathSync(root)); } catch { return key(resolve(root)); } };
export const gameState = (root) => join(store, 'game-' + name(real(root)));
export const sessionState = (id) => join(store, 'session-' + name(String(id)));
export function save(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  const draft = `${file}.${process.pid}`;
  writeFileSync(draft, JSON.stringify(data));
  renameSync(draft, file);
}

export const covers = (files, path) => files.some((f) => (f.endsWith('/') ? key(path).startsWith(key(f)) : key(f) === key(path)));

/** Changed files that matter, each with a mark that moves when the file is written again. */
export function changes(root) {
  const run = spawnSync('git', ['-C', root, 'status', '--porcelain', '-z', '-uall', '--no-renames', '--', '.'], { encoding: 'utf8', timeout: 8000, maxBuffer: 1 << 26 });
  if (run.status !== 0) return null;
  const top = spawnSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim();
  const out = {};
  for (const entry of run.stdout.split('\0').filter(Boolean)) {
    const file = join(top, entry.slice(3)), path = guarded(realpathSync(root), file);
    if (!path) continue;
    try { const s = statSync(file); out[path] = `${s.size}:${s.mtimeMs}`; } catch { out[path] = 'deleted'; }
  }
  return out;
}

// ---- the brief ----

export function parse(text) {
  const head = {}, sections = {};
  let current = '';
  for (const line of text.replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const title = /^## (.+)$/.exec(line), field = !current && /^(Request|Skills|Reference):\s*(.*)$/.exec(line);
    if (title) sections[current = title[1].trim()] = [];
    else if (field) head[field[1]] = field[2].trim();
    else if (current && line.trim()) sections[current].push(line.trim());
  }
  const files = (sections.Files ?? []).map((l) => /^- `?([^`(]+?)`?\s*(\(new\))?$/.exec(l)).filter(Boolean).map((m) => ({ path: slash(m[1].trim()).replace(/^\.\//, ''), isNew: !!m[2] }));
  return { head, sections, files };
}

const empty = (t) => !t || t.length < 12 || /\.\.\.|^(todo|tbd|placeholder)\b/i.test(t);
const split = (row) => row.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
/** "better" is a wish. A value is a number, a name in code or the exact text. */
const exact = (t) => /\d|`[^`]+`|"[^"]+"|“[^”]+”/.test(t);

/** Everything wrong with a brief. `seen` skips the quotes, which stop matching once the work has begun. */
export function problems(root, text, { seen = false } = {}) {
  const { head, sections, files } = parse(text), out = [];
  if (empty(head.Request)) out.push('Request: copy the words of the user for this one item');
  if (!head.Skills) out.push('Skills: name the skills you read, or "none" and why');
  const [picture, sight = ''] = (head.Reference ?? '').split(/\s+\|\s+/);
  if (empty(sight)) out.push('Reference: `<picture> | what it shows that the game does not`, or `none | why no picture applies`');
  else if (!/^none$/i.test(picture) && !(/\.(png|jpe?g|webp|gif|mp4)$/i.test(picture) && existsSync(resolve(root, native(picture))))) out.push(`Reference: picture not found: ${picture}`);

  if (!files.length) out.push('Files: list each file to change, `- path` or `- path (new)`');
  for (const { path, isNew } of files) {
    if (/[*?]/.test(path) || isAbsolute(path) || path.startsWith('..') || (path.endsWith('/') && path.split('/').length < 3)) { out.push(`Files: ${path} is too wide, name files or a folder at least two levels deep`); continue; }
    if (!isNew && !existsSync(join(root, path))) out.push(`Files: ${path} does not exist, mark it (new) or correct it`);
  }

  const cause = sections.Cause ?? [];
  if (empty(cause.filter((l) => !/^- `?[^\s`]+:\d+/.test(l)).join(' '))) out.push('Cause: say why it happens, or for something new, where it connects');
  const quotes = cause.map((l) => /^- `?([^\s`]+?):(\d+)`?\s+`(.+)`/.exec(l)).filter(Boolean);
  if (!quotes.length && files.some((f) => !f.isNew)) out.push('Cause: quote the code you read, `- path:line` followed by the code between backticks');
  if (!seen) for (const [, path, line, code] of quotes) {
    const near = read(join(root, path)).split('\n').slice(Math.max(0, line - 4), +line + 3).join('\n').replace(/\s+/g, '');
    if (code.trim().length < 6 || !near.includes(code.replace(/\s+/g, ''))) out.push(`Cause: ${path}:${line} does not contain \`${code}\`, open the file and quote it`);
  }

  const rows = (sections.Parameters ?? []).filter((l) => l.startsWith('|') && !/^\|[\s:|-]+\|$/.test(l)).slice(1).map(split);
  if (!rows.length) out.push('Parameters: one row per value, | What | Now | Change to |');
  for (const [what, now, to = ''] of rows) if (!what || !now || !exact(to) || now === to) out.push(`Parameters: "${what}" needs the value now and an exact new value (number, \`name\` or "text")`);

  const checks = (sections.Acceptance ?? []).filter((l) => /^- \[.\]/.test(l));
  if (checks.length < 2) out.push('Acceptance: at least two checks, `- [ ] what must be true | how it is proved`');
  for (const line of checks) { const [what, how = ''] = line.slice(5).split(/\s+\|\s+/); if (empty(what.trim()) || how.length < 5) out.push(`Acceptance: "${what.trim()}" does not say how it is proved`); }
  return out;
}

export function unfinished(text) {
  const { sections } = parse(text), out = [];
  for (const line of (sections.Acceptance ?? [])) if (/^- \[ \]/.test(line)) out.push(`Acceptance: mark ${line.slice(5).trim()} with [x] when seen to pass, or [!] when it failed or was not tested`);
  if (empty((sections.Result ?? []).join(' '))) out.push('Result: write what was observed, with the command or capture, and what was not tested');
  return out;
}

export const briefText = (root, slug) => read(join(root, FOLDER, slug + '.md'));
export const causeOf = (text) => createHash('sha256').update((parse(text).sections.Cause ?? []).join('\n')).digest('hex');
