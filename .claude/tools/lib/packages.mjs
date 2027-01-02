// npm packages for the scripts of the skills. A skill may live in a plugin, far from the game: the packages are those of the folder
// where the command runs, then those beside the skills. Nothing is installed here.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

let from;
registerHooks({ resolve: (name, context, next) => next(name, from && context.parentURL === import.meta.url ? { ...context, parentURL: from } : context) });

const nameOf = (path) => path.split('/').slice(0, path.startsWith('@') ? 2 : 1).join('/');

async function load(path) {
  for (const place of [pathToFileURL(join(process.cwd(), 'package.json')).href, undefined]) {
    from = place;
    try { return await import(path); } catch (error) {
      // Only an absent package is worth another place. One that is there and broken has to say so.
      if (error.code !== 'ERR_MODULE_NOT_FOUND' || !error.message.includes(`'${nameOf(path)}'`)) throw error;
    } finally { from = undefined; }
  }
}

/** The modules, in order. When one is missing it names all that are and ends with code 4. */
export async function need(...paths) {
  const found = [];
  for (const path of paths) found.push(await load(path)); // one at a time: `from` is shared
  const missing = [...new Set(paths.filter((_, i) => !found[i]).map(nameOf))];
  if (!missing.length) return found;
  const { dependencies, devDependencies } = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
  const wanted = missing.map((name) => name + ({ ...dependencies, ...devDependencies }[name] ? '@' + { ...dependencies, ...devDependencies }[name] : ''));
  console.error(`Missing in ${process.cwd()}: ${missing.join(', ')}.\nNothing was installed. Ask the user first, then run there: npm install --save-dev ${wanted.join(' ')}`);
  process.exit(4);
}
