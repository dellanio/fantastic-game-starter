import { execFileSync } from 'node:child_process';

export const SKILLS = [
  'game-progression', 'performance-mobile', 'first-person-weapons',
  'glass', 'character-movements', 'cloud-atlas', 'dynamic-weather', 'realistic-rain', 'realistic-fire', 'realistic-vegetation', 'realistic-skin', 'ambient-occlusion', 'volumetric-atmosphere', 'realistic-water',
  'game-director', 'prompt-first', 'studio-setup', 'one-page-gdd', 'art-direction',
  'light-assets', 'object-modeling', 'realistic-humans', 'humanoit-character-modeling',
  'water-wet-surfaces', 'lighting-final-image', 'visual-gate', 'game-art-audit',
  'gameplay-feel', 'realistic-hud', 'sound-sources', 'game-audio', 'playtest-qa',
  'threejs-aaa-graphics-builder', 'threejs-aaa-vfx-builder',
  'threejs-materials', 'threejs-lighting', 'threejs-shaders', 'threejs-postprocessing',
];
export const DEPENDENCIES = ['three', 'vite', 'playwright-core', 'gltfpack', '@gltf-transform/cli'];
export const LICENSES = ['MIT', 'Apache-2.0', 'Zlib', 'CC0-1.0'];

export function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([\w-]+):\s*(.*)$/.exec(line);
    if (kv) out[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return out;
}

const PORTUGUESE = /[ãõ]|ção\b|\b(não|você|também|então|está|são)\b/i;

/** @param {string} name @param {Record<string,string>} files path inside the skill -> text */
export function checkSkill(name, files) {
  const problems = [];
  const main = files['SKILL.md'];
  if (main === undefined) return [`${name}: SKILL.md is missing`];
  const lines = main.replace(/\n$/, '').split('\n').length;
  if (lines > 200) problems.push(`${name}: SKILL.md has ${lines} lines, the limit is 200`);
  const meta = frontmatter(main);
  if (!meta) return [...problems, `${name}: SKILL.md has no frontmatter`];
  if (meta.name !== name) problems.push(`${name}: frontmatter name is "${meta.name}"`);
  if (!meta.description || meta.description.length > 1024) problems.push(`${name}: description must have 1 to 1024 characters`);
  for (const [path, text] of Object.entries(files)) {
    if (/\.(md|m?js|html|css|json)$/.test(path) && PORTUGUESE.test(text)) problems.push(`${name}/${path}: text must be in English`);
    if (!path.endsWith('.md')) continue;
    const base = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    const refs = new Set();
    for (const m of text.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)/g)) refs.add(new URL(base + m[1], 'x://s/').pathname.slice(1));
    for (const m of text.matchAll(/(?<![\w/.-])((?:scripts|assets|references)\/[\w./-]+\.\w+)/g)) refs.add(m[1]);
    for (const m of text.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w./-]+\.\w+)/g)) refs.add(m[1]);
    for (const ref of refs) if (!ref.startsWith('../') && !(ref in files)) problems.push(`${name}/${path}: refers to ${ref}, which does not exist`);
  }
  return problems;
}

/** Every "Adapted from [owner/repo](...)" needs a row in the notices with an allowed licence. */
export function checkNotices(skills, notices) {
  const problems = [];
  const rows = notices.split('\n').filter((l) => l.startsWith('|'));
  for (const [name, files] of Object.entries(skills)) {
    for (const [path, text] of Object.entries(files)) {
      for (const m of text.matchAll(/Adapted from \[([\w.-]+\/[\w.-]+)\]/g)) {
        const row = rows.find((r) => r.includes(`[${m[1]}]`));
        if (!row) problems.push(`${name}/${path}: ${m[1]} is not in THIRD_PARTY_NOTICES.md`);
        else if (!row.includes(name)) problems.push(`THIRD_PARTY_NOTICES.md: the row for ${m[1]} does not mention ${name}`);
      }
    }
  }
  for (const row of rows) {
    if (!/github\.com|polyhaven/.test(row)) continue;
    const licence = row.split('|')[3]?.trim();
    if (!LICENSES.includes(licence)) problems.push(`THIRD_PARTY_NOTICES.md: licence "${licence}" is not allowed`);
  }
  return problems;
}

/** Direct dependencies are held to the list. Transitive ones are reported, not refused. */
export function checkLicenses(pkg, lock) {
  const problems = [];
  const direct = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies });
  for (const dep of direct) {
    if (!DEPENDENCIES.includes(dep)) problems.push(`package.json: ${dep} is not one of the agreed dependencies`);
    const licence = lock.packages?.[`node_modules/${dep}`]?.license;
    if (!LICENSES.includes(licence)) problems.push(`package.json: ${dep} has licence "${licence}"`);
  }
  const transitive = new Map();
  for (const [path, info] of Object.entries(lock.packages ?? {})) {
    if (path && !LICENSES.includes(info.license)) transitive.set(path.replace(/^.*node_modules\//, ''), info.license);
  }
  return { problems, transitive };
}

const PERSONAL = [
  ['e-mail', /(?<![\w.+-])[\w.+-]+@(?:[\w-]+\.)+[a-z]{2,}\b/gi, (m) => /@(users\.noreply\.github\.com|noreply\.github\.com)$/i.test(m) || /^noreply@/i.test(m)],
  ['home folder path', /[A-Z]:[\\/]+Users[\\/]+[^\\/\s"'`<%$]+/gi],
  ['home folder path', /(?<![\w.])(?:\/mnt)?(?:\/[a-z])?\/(?:home|Users)\/[a-z][\w.-]*/gi],
  ['secret', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-(?:ant|proj)-[\w-]{20,}|(?:msy|tsk)_[\w-]{16,}|AKIA[A-Z0-9]{16}|xox[abpr]-[\w-]{10,}|AIza[\w-]{35})/g],
  ['private key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g],
  ['password', /(?:\b|_)(?:password|passwd|senha|secret|api[_-]?key)\b["']?\s*[:=]\s*["'][^"'\s]{8,}["']/gi],
  ['password', /(?:\b|_)(?:password|passwd|senha|secret|api[_-]?key)[ \t]*[:=][ \t]*(?=[^\s"'`]*\d)[\w!@#$%&*+-]{8,}/gi],
];

export function findPersonalData(text) {
  const found = [];
  for (const [kind, re, allowed] of PERSONAL)
    for (const [m] of text.matchAll(re)) if (!allowed?.(m)) found.push(`${kind}: ${m.slice(0, 6)}…`);
  return [...new Set(found)];
}

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });

/** Authors, messages and every line ever added, on every ref. The lock file holds only registry data. */
export function checkHistory(cwd) {
  const problems = [];
  const log = git(cwd, 'log', '--all', '-p', '-m', '--no-color', '--no-ext-diff', '--format=%x00%h%n%an <%ae>%n%cn <%ce>%n%B', '--', '.', ':(exclude)package-lock.json');
  for (const commit of log.split('\0').slice(1)) {
    const hash = commit.slice(0, commit.indexOf('\n'));
    for (const p of findPersonalData(commit)) problems.push(`commit ${hash}: ${p}`);
  }
  return problems;
}
