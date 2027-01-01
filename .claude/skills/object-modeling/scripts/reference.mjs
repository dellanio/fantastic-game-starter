#!/usr/bin/env node
// Makes the reference picture of one object with an image tool already on this machine, before anything is modelled.
//   node reference.mjs --check                                   what this machine can use
//   node reference.mjs barrel "old oak barrel" --size "0.9 m tall, 0.6 m wide" [--views object|character|scene] [--with codex|agy] [--again]
//   node reference.mjs barrel --use photo.jpg                     the user already has a picture: nothing is generated
//   node reference.mjs barrel --approve                           only after the user said yes
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

export const FOLDER = 'docs/referencias/objetos';
const IMAGE = /\.(png|jpe?g|webp)$/i;
const windows = process.platform === 'win32';

/** Full path of a command, or ''. */
export function which(name, env = process.env) {
  const endings = windows ? ['.exe', '.cmd', '.bat'] : [''];
  for (const dir of (env.PATH ?? env.Path ?? '').split(delimiter).filter(Boolean)) for (const end of endings) {
    const file = join(dir, name + end);
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return '';
}

export function findBlender(env = process.env) {
  const places = [env.BLENDER, which('blender', env), join(homedir(), 'blender/blender'), '/Applications/Blender.app/Contents/MacOS/Blender'];
  const root = windows && join(env.PROGRAMFILES ?? 'C:/Program Files', 'Blender Foundation');
  if (root && existsSync(root)) places.push(...readdirSync(root).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map((d) => join(root, d, 'blender.exe')));
  return places.find((p) => p && existsSync(p)) ?? '';
}

/** What exists here. Keys are reported as present or not and never printed. */
export function findTools(env = process.env) {
  const paid = (key, cli) => [env[key] && `${key} is set`, which(cli, env) && `${cli} command`].filter(Boolean).join(', ');
  return {
    image: { codex: which('codex', env), agy: which('agy', env) },
    model: { blender: findBlender(env), meshy: paid('MESHY_API_KEY', 'meshy'), tripo: paid('TRIPO_API_KEY', 'tripo') },
  };
}

const LAYOUT = {
  object: 'Four views of the same object in a 2x2 grid: top left the front; top right its left side, with the front facing the left edge of the picture; bottom left the back; bottom right seen from straight above, with the front facing the bottom edge. Straight orthographic views without perspective, the same scale in all four, the whole object visible with a margin around it. Every part stays in the same place in every view.',
  character: 'Four views of the same person in a 2x2 grid: top left the front, full body, arms slightly away from the body; top right the left side, full body, facing the left edge of the picture; bottom left the back, full body; bottom right the face from the front, close. Straight views without perspective, neutral expression, the same clothes in every view.',
  scene: 'One view of the place from the height of the eyes of the player, 1.65 m above the ground, 70 degree field of view. Believable sizes and one clear light direction.',
};

export function buildPrompt(description, { views = 'object', size = '' } = {}) {
  if (!LAYOUT[views]) throw new Error(`--views must be one of: ${Object.keys(LAYOUT).join(', ')}`);
  const sheet = views !== 'scene';
  return ['Use your built-in image generation tool exactly once.',
    'Do not draw with code and do not use an API key. If you have no image generation tool, reply exactly NO_IMAGE_TOOL.',
    `Picture: ${sheet ? '3D modelling reference sheet' : 'visual target for a 3D game'}. Subject: ${description.trim()}.`,
    size && `Real size: ${size}. Keep these proportions.`, LAYOUT[views],
    sheet && 'Flat even light, plain light grey background without shadows or gradient.',
    'Photorealistic materials with believable wear. No text, labels, logos, real brands or interface.'].filter(Boolean).join(' ');
}

export function pictures(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true }).map((f) => join(dir, String(f))).filter((f) => IMAGE.test(f) && statSync(f).isFile() && statSync(f).size > 10_000)
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
}

function stop(child) {
  if (windows) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
}

/** Runs a tool until it ends or the picture is there and no longer grows. Some CLIs stay open after the work is done. */
function run(command, args, { cwd, input = '', find, seconds }) {
  return new Promise((done) => {
    const shell = /\.(cmd|bat)$/i.test(command); // only fixed arguments may go through a shell
    const child = spawn(shell ? `"${command}"` : command, args, { cwd, shell, detached: !windows, windowsHide: true });
    let text = '', size = -1, over = false;
    const end = () => { if (over) return; over = true; clearInterval(look); clearTimeout(limit); done({ text, file: find(text) }); };
    const look = setInterval(() => {
      const file = find(text), now = file ? statSync(file).size : -1;
      if (file && now === size) { stop(child); end(); }
      size = now;
    }, 2000);
    const limit = setTimeout(() => { text += `\nstopped after ${seconds} s`; stop(child); end(); }, seconds * 1000);
    child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { text += d; });
    child.on('error', (e) => { text += e.message; end(); }); child.on('close', end);
    child.stdin.on('error', () => {}); child.stdin.end(input);
  });
}

const GENERATORS = {
  // The personal configuration is left out: its servers and hooks add minutes. Codex keeps the picture in a folder named after the session.
  codex: (command, prompt, cwd, seconds) => run(command, ['exec', '--ignore-user-config', '--skip-git-repo-check', '--ephemeral', '-s', 'read-only', '--color', 'never', '-'], {
    cwd, seconds, input: prompt + ' Then stop: do not copy the file and do not run commands.',
    find: (text) => { const id = /session id: ([\w-]+)/.exec(text)?.[1]; return id && pictures(join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'generated_images', id))[0]; },
  }),
  agy: (command, prompt, cwd, seconds) => /\.(cmd|bat)$/i.test(command) ? { text: 'agy is a script here; the prompt cannot be passed safely' }
    : run(command, ['--mode', 'accept-edits', '-p', prompt + ' Save the picture as reference.png in the current folder.'], { cwd, seconds, find: () => pictures(cwd)[0] }),
};

/** The line that explains a failure, without the whole log. */
export function why(text) {
  if (/^\W*NO_IMAGE_TOOL\W*$/m.test(text)) return 'it has no image tool';
  if (/quota|RESOURCE_EXHAUSTED|usage limit|rate limit/i.test(text)) return `quota is over${/Resets in [\w ]+/.exec(text)?.[0].replace('Resets in', ', back in') ?? ''}`;
  if (/not logged in|unauthorized|login required|sign in/i.test(text)) return 'it is not logged in';
  return text.trim().split(/\r?\n/).filter(Boolean).at(-1)?.slice(0, 200) ?? 'no answer';
}

function main() {
  const { values: v, positionals: [name, ...words] } = parseArgs({ allowPositionals: true, options: { check: { type: 'boolean' }, size: { type: 'string', default: '' }, views: { type: 'string', default: 'object' },
    with: { type: 'string' }, use: { type: 'string' }, approve: { type: 'boolean' }, again: { type: 'boolean' }, seconds: { type: 'string', default: '240' } } });
  const tools = findTools();
  if (v.check) {
    const line = (id, found, note) => console.log(`${found ? 'ok  ' : 'no  '} ${id.padEnd(8)} ${found || 'not found'}${note ? `   ${note}` : ''}`);
    console.log('Reference picture, in this order:'); line('codex', tools.image.codex); line('agy', tools.image.agy);
    console.log('Model, in this order:'); line('blender', tools.model.blender, 'free');
    for (const id of ['meshy', 'tripo']) line(id, tools.model[id], 'paid: price and the user\'s yes first');
    console.log('Meshy or Tripo may also be connected as a plugin, skill or MCP server: look at the tools of this session.');
    return;
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) throw new Error('Give the object a short name in lower case, such as water-barrel');
  mkdirSync(FOLDER, { recursive: true });
  const record = join(FOLDER, name + '.json');
  const old = existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')) : null;
  const save = (data) => writeFileSync(record, JSON.stringify(data, null, 2) + '\n');
  if (v.approve) {
    if (!old || !existsSync(join(FOLDER, old.file))) throw new Error(`There is no reference called ${name}`);
    save({ ...old, approved: true }); console.log(`Approved: ${join(FOLDER, old.file)}`); return;
  }
  if (old && !v.again) throw new Error(`${join(FOLDER, old.file)} already exists. Use it, or pass --again to make another one (the old one is kept)`);
  const keep = (source, data) => {
    if (old && existsSync(join(FOLDER, old.file))) {
      let n = 1; while (existsSync(join(FOLDER, `${name}-old${n}${extname(old.file)}`))) n++;
      renameSync(join(FOLDER, old.file), join(FOLDER, `${name}-old${n}${extname(old.file)}`));
    }
    const file = name + extname(source).toLowerCase(); copyFileSync(source, join(FOLDER, file));
    save({ file, views: v.views, size: v.size, ...data, approved: false });
    console.log(`${join(FOLDER, file)}\nShow it to the user. Model only after a yes, recorded with --approve.`);
  };
  if (v.use) {
    if (!IMAGE.test(v.use) || !existsSync(v.use)) throw new Error(`Not a PNG, JPG or WebP picture: ${v.use}`);
    return keep(v.use, { origin: 'given by the user' });
  }
  if (!words.length) throw new Error('Describe the object: material, age, parts and where each part is');
  if (v.with && !GENERATORS[v.with]) throw new Error('--with must be codex or agy');
  const prompt = buildPrompt(words.join(' '), v), seconds = Number(v.seconds);
  if (!(seconds > 0)) throw new Error('--seconds must be a positive number');
  return (async () => {
    for (const id of v.with ? [v.with] : Object.keys(GENERATORS)) {
      if (!tools.image[id]) { console.log(`${id}: not on this machine`); continue; }
      const cwd = mkdtempSync(join(tmpdir(), 'reference-'));
      try {
        console.log(`${id}: making the picture, about a minute...`);
        const { file, text } = await GENERATORS[id](tools.image[id], prompt, cwd, seconds);
        if (file) return keep(file, { origin: `generated with ${id}`, prompt });
        console.log(`${id}: no picture, ${why(text)}`);
      } finally { try { rmSync(cwd, { recursive: true, force: true }); } catch { /* still held by the tool */ } }
    }
    throw new Error('No image tool worked. Ask the user for a picture and pass it with --use. Do not model from the text alone');
  })();
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { await main(); } catch (e) { console.error(`STOP: ${e.message}`); process.exitCode = 1; }
}
