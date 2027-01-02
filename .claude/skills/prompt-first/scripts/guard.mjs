#!/usr/bin/env node
// Hook for Claude Code and Codex. In a game, a file only opens for writing through the brief that lists it.
// UserPromptSubmit: notes the time and the state of the files. PreToolUse: refuses. Stop: catches what came in through a script.
import { readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFF, ON, briefText, changes, covers, findGame, gameState, guarded, json, native, ownCopy, parse, save, sessionState, unfinished } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const event = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
const cwd = event.cwd ?? process.cwd();
const script = `node "${join(here, 'brief.mjs').replaceAll('\\', '/')}"`;
const answer = (data) => { process.stdout.write(JSON.stringify(data)); process.exit(0); };

/** As a plugin: only where the user put the marker, and never in a project that carries its own copy, so that nobody is asked twice. */
const plugin = process.argv.includes('--plugin');
const protectedGame = (start) => { const root = findGame(start, plugin); return plugin && root && ownCopy(root) ? '' : root; };

/** Files a shell command visibly writes, from the folder it is in by then. Scripts that write by themselves are seen at the end of the turn. */
function shellTargets(command) {
  const found = [], text = command.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, ' $3\n').replace(/@(['"])\r?\n[\s\S]*?\n\1@/g, '_');
  // Same length, so that positions still match.
  const quoted = (by) => text.replace(/(>\s*)?("[^"]*"|'[^']*')/g, (all, arrow) => (arrow ? all : all.replace(by, ' ')));
  const moves = [...text.matchAll(/(?:^|[\n;&|(])\s*(?:cd|pushd|Set-Location)\s+(?:-\w+\s+)?("[^"]+"|'[^']+'|[^\s;&|)]+)/g)];
  const add = (at, ...paths) => {
    let dir = cwd;
    for (const move of moves) if (move.index < at) dir = /[$`~]/.test(move[1]) ? '' : dir && resolve(dir, native(bare(move[1])));
    for (const path of paths.map(bare)) if (!/[$*`]|^\/dev\/|^nul$/i.test(path) && (dir || isAbsolute(native(path)))) found.push(resolve(dir || cwd, native(path)));
  };
  for (const m of quoted(/[<>]/g).matchAll(/(?<![-=<>&])(?:\d|&)?>{1,2}\|?\s*(?!&)("[^"]+"|'[^']+'|[^\s;|&<>()]+)/g)) add(m.index, m[1]);
  for (const part of quoted(/[\n;|&]/g).matchAll(/[^\n;|&]+/g)) {
    const words = [...part[0].matchAll(/"[^"]+"|'[^']+'|\S+/g)].map((m) => m[0]);
    if (words[0] === 'rtk') words.splice(0, words[1] === 'proxy' ? 2 : 1);
    const name = words[0] ?? '', rest = operands(words.slice(1)), put = (...paths) => add(part.index, ...paths);
    if (/^(sed|perl)$/.test(name) && words.some((w) => /^-[a-z]*i/.test(w))) put(...rest.slice(words.includes('-e') ? 0 : 1));
    else if (/^(tee|rm|del|Remove-Item|truncate|touch|unlink|mv|move|Move-Item)$/i.test(name)) put(...rest);
    else if (/^(Set-Content|Add-Content|Out-File|New-Item)$/i.test(name) && !/\s-(ItemType|Type)\s+Directory\b/i.test(part[0])) put(...rest.slice(0, 1));
    else if (/^(cp|copy|Copy-Item)$/i.test(name)) put(...rest.slice(-1));
  }
  for (const m of command.matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm)) add(Math.min(m.index, text.length), m[1].trim());
  return found;
}
/** What a command acts on: without switches, the values of options that are not paths, and redirections. A named path comes first. */
function operands(words) {
  const named = [], plain = [];
  for (let i = 0; i < words.length; i++) {
    if (/^-(Literal|File)?Path$/i.test(words[i])) named.push(words[++i] ?? '');
    else if (/^-(Encoding|Value|ItemType|Type|Width|Filter|Include|Exclude|Delimiter|Stream|ErrorAction|EA|InputObject)$/i.test(words[i])) i++;
    else if (/^(\d|&)?>{1,2}$/.test(words[i])) i++;
    else if (!/^-|^(\d|&)?>/.test(words[i])) plain.push(words[i]);
  }
  return [...named, ...plain].filter(Boolean);
}
const bare = (word) => word.replace(/^(['"])(.*)\1$/, '$2');
const patchTargets = (text) => [...text.matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm)].map((m) => m[1].trim());

function targets() {
  const input = event.tool_input ?? {}, text = typeof input === 'string' ? input : input.command ?? input.patch ?? input.input ?? '';
  if (event.tool_name === 'apply_patch') return patchTargets(text);
  if (/^(Bash|PowerShell|shell|exec_command)$/i.test(event.tool_name)) return shellTargets(String(text || input.cmd || ''));
  return [input.file_path ?? input.notebook_path].filter(Boolean);
}

const session = sessionState(event.session_id ?? 'none');

if (event.hook_event_name === 'UserPromptSubmit') {
  const root = protectedGame(cwd);
  save(session, { at: Date.now(), root, before: root ? changes(root) : null, used: [] });
  if (root) answer({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext:
    `Prompt first (skill prompt-first). If this message asks for changes in the game, do not edit from the message itself. Split it into items. For each one: read the code and look at the reference picture, then \`${script} new <item> "request"\`, fill docs/briefs/<item>.md (files, root cause with quoted code, exact PBR, physics or gameplay values, acceptance), show the user a short version and run \`open <item>\`. Only the files listed there open for writing. Finish with \`done <item>\`. Same item as before: just \`open\` again. A question needs no brief.` } });
} else if (event.hook_event_name === 'PreToolUse') {
  const refused = [], state = json(session);
  for (const target of targets()) {
    const file = resolve(cwd, native(target)), root = protectedGame(dirname(file));
    if (plugin && root && file === join(root, ON)) { refused.push(`${ON} keeps this protection on and only the user removes it`); continue; }
    const path = root && guarded(root, file);
    if (!path) continue;
    if (path === OFF) { refused.push(`${OFF} turns this protection off and only the user creates it`); continue; }
    const open = Object.entries(json(gameState(root))), match = open.filter(([, b]) => covers(b.files, path));
    const ready = match.find(([, b]) => b.at >= (state.at ?? 0));
    if (!ready) refused.push(match.length ? `${path}: brief ${match[0][0]} belongs to an earlier message. Same item: \`open ${match[0][0]}\` again. Another request: write a new brief`
      : `${path}: no open brief lists it`);
    else if (!state.used?.some(([r, s]) => r === root && s === ready[0])) { (state.used ??= []).push([root, ready[0]]); save(session, state); }
  }
  if (refused.length) answer({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason:
    `Prompt first: nothing was written.\n- ${refused.join('\n- ')}\nInspect the code and the reference picture, then ${script} new <item> "request", fill docs/briefs/<item>.md and run ${script} open <item>. Do not write through another tool to get around this.` } });
} else if (event.hook_event_name === 'Stop' && !event.stop_hook_active) {
  const { at = 0, root, before, used = [] } = json(session), notes = [];
  const now = root && before && changes(root);
  if (now) {
    const open = Object.values(json(gameState(root))).filter((b) => b.at >= at).flatMap((b) => b.files);
    const closed = used.filter(([r]) => r === root).flatMap(([, s]) => parse(briefText(root, s)).files.map((f) => f.path));
    const loose = Object.keys(now).filter((p) => now[p] !== before[p] && !covers([...open, ...closed], p));
    if (loose.length) notes.push(`Changed without a brief: ${loose.slice(0, 12).join(', ')}. If you changed them, write the brief now, compare the change with it and correct what differs. If you did not, leave them alone and tell the user.`);
  }
  for (const [r, slug] of used) if (json(gameState(r))[slug]) notes.push(`Brief ${slug} is still open. Check its acceptance and run ${script} done ${slug}. If the work continues later, say what is missing: ${unfinished(briefText(r, slug)).length} point(s) open.`);
  if (notes.length) answer({ decision: 'block', reason: `Prompt first:\n- ${notes.join('\n- ')}` });
}
