import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { SKILLS } from '../../../tools/lib/rules.mjs';
import { readTechniques } from '../../visual-gate/scripts/techniques.mjs';

export const coreStages = {
  'game-director': 1, 'studio-setup': 1, 'one-page-gdd': 1, 'art-direction': 2,
  'gameplay-feel': 4, 'light-assets': 5, 'threejs-aaa-graphics-builder': 6,
  'threejs-lighting': 6, 'threejs-materials': 6, 'lighting-final-image': 6,
  'threejs-postprocessing': 6, 'visual-gate': 7, 'playtest-qa': 8,
};
const byTechnique = {
  proceduralNoise: 'threejs-shaders', fresnelRim: 'threejs-shaders',
  ambientOcclusion: 'ambient-occlusion', subsurfaceScattering: 'realistic-skin',
  planarReflection: 'water-wet-surfaces', waterCaustics: 'realistic-water',
  volumetricFog: 'volumetric-atmosphere',
};

// Keywords nominate specialists. The art direction locks required techniques.
const topics = [
  [/\b(glass|glass-break|threejscrackedscreen|cracked screen|shattered visor|bottles?|vidros?|garrafas?|estilhacos?|(?:tela|visor) (?:quebrad|rachad|trincad)\w*)\b/, 'glass', 'threejs-materials', 'threejs-aaa-vfx-builder'],
  [/cloud[- ]?atlas|\b(clouds?|nuvens|nuvem|cumulus|cirrus|skyscape|hdri)\b|ceu volumetrico/, 'cloud-atlas'],
  [/character[- ]movements?|movimentos? (dos? |de )?personagens?|ajian|\bbvh\b|root motion|retarget|mocap|locomocao|locomotion|body (motion|movement|animation)|movimentos? (do corpo|de corpos?|corporais?|corporal)|gestos?|gestures?|foot sliding|deslizamento dos pes|animacao (corporal|esqueletica|de (personage|human))|(?:animar|fazer).*(personage|humano|andar|correr|pular)|character animation|skeletal animation|walk cycle|ciclo de (caminhada|corrida)/, 'character-movements', 'realistic-humans'],
  [/allweather(js)?|dynamic.weather|weather cycle|clima dinamico|sistema climatico|tempestade|thunderstorm|relampago|trovoes|lightning|secagem progressiva/, 'dynamic-weather','cloud-atlas','realistic-rain','water-wet-surfaces','realistic-vegetation','lighting-final-image','game-audio'],
  [/rendering.profile|arquitetura (grafica|do jogo)|rendering architecture|detectar backend|discover backend/, 'game-director', 'playtest-qa'],
  [/game-art-audit|auditor.*(visual|artistic)|revis.*(qualidade visual|artistic|visual completa)|visual (quality )?(audit|review)|game art (audit|review)/, 'game-art-audit', 'visual-gate'],
  [/\bgdd\b|core loop|documento de design/, 'one-page-gdd'],
  [/art direction|direcao de arte|referencia visual/, 'art-direction'],
  [/setup|configurar ambiente|dependencias|preparar ambiente/, 'studio-setup'],
  [/composicao|scene composition|montar cena|build scene/, 'threejs-aaa-graphics-builder'],
  [/\b(ultra[- ]?water|jonswap|water|agua|river|rio|ocean|oceano|lake|lago|mar|cachoeira|waterfall|waves?|ondas?|espuma|foam|underwater|caustic\w*)\b/, 'realistic-water', 'water-wet-surfaces'],
  [/\b(rain|rainfall|rainy|raindrops?|drizzle|downpour|chuvas?|garoa|temporal|tempestade|chovendo)\b/, 'realistic-rain', 'threejs-aaa-vfx-builder', 'water-wet-surfaces'],
  [/perspectiva atmosferica|atmospheric perspective|aerial perspective|distance haze/, 'lighting-final-image'],
  [/planar reflection|reflex(?:o|ao|oes).*planar|reflexos? planares/, 'water-wet-surfaces', 'realistic-water'],
  [/wet|puddle|molhad|poca|asfalto/, 'water-wet-surfaces'],
  [/\b(fireyjs|fogo|fogueiras?|chamas?|incendios?|brasas?|fire|wildfire|campfire|flames?|embers?)\b/, 'realistic-fire', 'threejs-aaa-vfx-builder', 'threejs-shaders'],
  [/\b(vegetacao|grama|capim|folhagem|arvores?|mato|arbustos?|floresta|cactos?|vegetation|grass|foliage|trees?|forest|meadow|plants?|bushes)\b/, 'realistic-vegetation', 'threejs-aaa-graphics-builder'],
  [/\bfog\b|mist|nevoa|neblina|volumetr|feixes? de luz|god rays|light shaft/, 'volumetric-atmosphere'],
  [/oclusao|occlusion|gtao|contact shadow/, 'ambient-occlusion'],
  [/\b(skin|pele|cera|waxy|rosto|face|subsurface)\b/, 'realistic-skin', 'realistic-humans'],
  [/human|multidao|crowd|npc|pedestrian|pedestre|personage|character/, 'realistic-humans'],
  [/humanoit|sob medida|custom human|custom character|modelar.*(personagem|human)/, 'humanoit-character-modeling', 'realistic-humans'],
  [/hud|interface|menu|paus|placar|scoreboard|gamepad|joystick|acessibilidade|accessibility|legendas?\b|subtitles?|reduced motion|remap|tela de (opcoes|configurac)|settings screen/, 'realistic-hud'],
  [/game-progression|progressao|progression|medalhas?|medals?|desbloque|unlock|\bfases?\b|\bniveis do jogo|\blevels\b|\bmiss(ao|oes)\b|\bmissions?\b|dificuldade|difficulty|checkpoint|salvar (o )?(jogo|progresso)|saved? (game|progress)|progresso salvo|objetivos? do jogo|sem objetivo|fase impossivel/, 'game-progression'],
  [/performance-mobile|desempenho|performance|\bfps\b|\bp95\b|frame ?(time|rate)|\blento\b|\blag\b|stutter|engasg|celular|\bmobile\b|smartphone|niveis? graficos?|graphics (levels?|settings?|quality)|qualidade grafica|compileasync|draw calls/, 'performance-mobile'],
  [/audio|sound|\bso(m|ns)\b|passos|footstep|sfx|musica|trilha|earshot/, 'sound-sources', 'game-audio'],
  [/impact|vfx|explos|particul|particle|combate|hitstop/, 'threejs-aaa-vfx-builder', 'gameplay-feel'],
  [/shader|fresnel|tsl|ruido|noise/, 'threejs-shaders'],
  [/glb|gltf|ktx2|meshopt/, 'light-assets'],
  [/luz|lighting|sombra|shadow|ilumina/, 'lighting-final-image', 'threejs-lighting'],
  [/\bdof\b|depth of field|profundidade de campo|bokeh|bloom|\baces\b|agx|tone mapping|pos.process/, 'threejs-postprocessing'],
  [/\bpbr\b|metallic|metalicidade|material|materiais|roughness|rugosidade|normal map/, 'threejs-materials'],
  [/playtest|smoke|travamento/, 'playtest-qa', 'performance-mobile'],
  [/visual gate|avaliacao visual|revisao visual/, 'visual-gate'],
  [/gameplay|controles|movimento|jump|pulo/, 'gameplay-feel'],
];

export function selectTask(text) {
  const clean = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return [...new Set(topics.filter(([pattern]) => pattern.test(clean)).flatMap(([, ...names]) => names))];
}

const skillRoot = fileURLToPath(new URL('../../', import.meta.url));
const digest = text => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex');
const read = file => readFileSync(file, 'utf8');
const planFile = 'skills-plan.json';

function inputs(folder) {
  const docs = ['01-gdd.md', '02-art-direction.md', '03-scenes.md'].map(file =>
    read(join(folder, file)).replace(/^Status:.*$/gm, '').split(/^## Self-review/m)[0].trim());
  const techniques = readTechniques(docs[1]);
  const required = new Set(Object.keys(coreStages));
  for (const [key, name] of Object.entries(byTechnique)) {
    if (techniques[key] === 'required') required.add(name);
  }
  if (required.has('realistic-water')) required.add('water-wet-surfaces');
  const context = docs[0].split(/^## /m).filter(part => !/^Out of scope/i.test(part)).join('\n') + '\n' + docs[2];
  const candidates = new Set(selectTask(context));
  const skills = {};
  for (const name of SKILLS) {
    const version = digest(read(join(skillRoot, name, 'SKILL.md')));
    const stage = coreStages[name] ?? (name === 'game-art-audit' ? 7 : 6);
    skills[name] = { stage, version, required: required.has(name), use: required.has(name) || candidates.has(name),
      reason: '', artifact: '', test: '' };
  }
  return { source: digest(JSON.stringify(docs)), skills };
}

function artifactExists(root, path) {
  if (typeof path !== 'string' || !path || isAbsolute(path)) return false;
  const file = resolve(root, path);
  if (!existsSync(file)) return false;
  const local = relative(realpathSync(root), realpathSync(file));
  const stat = statSync(file);
  return !isAbsolute(local) && !local.startsWith('..') && stat.isFile() && stat.size > 0 &&
    !local.endsWith(planFile) && !local.endsWith('SKILL.md');
}

const detailed = value => typeof value === 'string' && value.trim().length >= 15 &&
  !/^(placeholder|todo\b|not applicable$)/i.test(value.trim());

export function verifyPlan(root, through) {
  const folder = join(root, 'docs/game');
  const expected = inputs(folder);
  const plan = JSON.parse(read(join(folder, planFile)));
  if (plan.source !== expected.source) throw new Error('Design changed. Refresh the skill plan.');
  const errors = [];
  const exclusions = new Set();
  const proofs = new Set();
  for (const name of Object.keys(plan.skills ?? {})) {
    if (!SKILLS.includes(name)) errors.push('Unknown specialist ' + name);
  }
  for (const [name, rule] of Object.entries(expected.skills)) {
    const entry = plan.skills?.[name];
    if (!entry || entry.stage !== rule.stage || entry.version !== rule.version ||
        entry.required !== rule.required || typeof entry.use !== 'boolean' || (rule.required && !entry.use)) {
      errors.push(name + ' missing, outdated or disabled against the design');
      continue;
    }
    if (!detailed(entry.reason)) errors.push(name + ' needs a scene-specific reason');
    if (!entry.use && detailed(entry.reason)) {
      const reason = entry.reason.trim().toLowerCase();
      if (exclusions.has(reason)) errors.push(name + ' repeats another exclusion');
      exclusions.add(reason);
    }
    if (!entry.use || through < rule.stage) continue;
    if (!artifactExists(root, entry.artifact) || !detailed(entry.test)) {
      errors.push(name + ' needs an existing artifact and an observed test result');
      continue;
    }
    const proof = JSON.stringify([entry.artifact, entry.test.trim().toLowerCase()]);
    if (proofs.has(proof)) errors.push(name + ' needs a distinct observation');
    proofs.add(proof);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  return plan.skills;
}

function main() {
  const { values } = parseArgs({ options: { dir: { type: 'string', default: '.' }, task: { type: 'string' } } });
  if (values.task !== undefined) {
    const names = selectTask(values.task);
    console.log(names.map(name => '.claude/skills/' + name + '/SKILL.md').join('\n') || 'No specialist suggested');
  } else {
    const folder = join(resolve(values.dir), 'docs/game');
    const file = join(folder, planFile);
    const next = inputs(folder);
    if (existsSync(file)) {
      const old = JSON.parse(read(file));
      if (old.source !== next.source) throw new Error('Archive the previous skills-plan.json and review the changed design first.');
      for (const [name, rule] of Object.entries(next.skills)) {
        const previous = old.skills?.[name];
        if (!previous) continue;
        if (!rule.required && typeof previous.use === 'boolean') rule.use = previous.use;
        rule.reason = previous.reason ?? '';
        if (previous.version === rule.version) {
          rule.artifact = previous.artifact ?? '';
          rule.test = previous.test ?? '';
        }
      }
    }
    writeFileSync(file, JSON.stringify(next, null, 2) + '\n');
    console.log('Review ' + file);
    for (const [name, item] of Object.entries(next.skills)) {
      if (item.use) console.log(item.stage, '.claude/skills/' + name + '/SKILL.md');
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error('Cannot plan skills: ' + error.message);
    process.exitCode = 1;
  }
}
