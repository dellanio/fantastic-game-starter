// node tools/kit/assets.mjs [--plan | --first-scene] [lista] [pasta de modelos]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { need } from '../../.claude/tools/lib/packages.mjs';

const [{ NodeIO }, { ALL_EXTENSIONS }, { MeshoptDecoder }] = await need('@gltf-transform/core', '@gltf-transform/extensions', 'meshoptimizer');

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { plan: { type: 'boolean' }, 'first-scene': { type: 'boolean' } },
});
const [lista = 'docs/game/05-assets.md', pasta = 'public/models'] = positionals;
const primeira = values['first-scene'];
if ((primeira && values.plan) || positionals.length > 2) {
  console.error('Uso: node tools/kit/assets.mjs [--plan | --first-scene] [lista] [pasta de modelos]');
  process.exit(2);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const problemas = [];

function tabela(arquivo) {
  if (!existsSync(arquivo)) return [];
  const linhas = readFileSync(arquivo, 'utf8').split(/\r?\n/).map(linha => linha.trim());
  const inicio = linhas.findIndex(linha => /^\|\s*arquivo\s*\|/i.test(linha));
  if (inicio < 0) return [];
  const celulas = linha => linha.replace(/^\||\|$/g, '').split('|').map(c => c.trim().replaceAll('`', ''));
  const nomes = celulas(linhas[inicio]).map(nome => nome.toLowerCase());
  const itens = [];
  for (const linha of linhas.slice(inicio + 1)) {
    if (!linha.startsWith('|')) break;
    const campos = celulas(linha);
    if (/^:?-+:?$/.test(campos[0])) continue;
    const item = Object.fromEntries(nomes.map((nome, i) => [nome, campos[i] ?? '']));
    itens.push(item);
  }
  return itens;
}

function procedencia(item) {
  const erros = [];
  for (const chave of ['origem', 'autor', 'licença']) {
    if (/^(?:|-+|pendente|tbd|n\/a|\?+)$/i.test(item[chave] ?? '')) erros.push(`sem ${chave}`);
  }
  return erros;
}

const creditos = new Map();
if (!values.plan) {
  for (const item of tabela('CREDITS.md')) {
    if (creditos.has(item.arquivo)) problemas.push(`Crédito duplicado: ${item.arquivo}`);
    creditos.set(item.arquivo, item);
  }
  const audios = existsSync('public/audio') ? readdirSync('public/audio', { recursive: true }) : [];
  for (const caminho of audios) {
    const nome = 'public/audio/' + caminho.replaceAll('\\', '/');
    if (!statSync(nome).isFile() || !/\.(wav|ogg|oga|opus|flac|aac|mp3|m4a|webm|mp4|aiff?)$/i.test(nome)) continue;
    const credito = creditos.get(nome);
    if (!credito) {
      problemas.push(`${nome} sem crédito em CREDITS.md`);
      continue;
    }
    const erros = procedencia(credito);
    if (!/^CC0(?:[- ]1\.0)?$/i.test(credito.licença)) erros.push('licença de áudio deve ser CC0');
    if (!statSync(nome).size) erros.push('arquivo vazio');
    if (erros.length) problemas.push(`${nome}: ${erros.join(', ')}`);
  }
}

/** O que impede o modelo de entrar no jogo, ou uma lista vazia. */
async function confere(caminho) {
  const doc = await io.read(caminho), erros = [], partes = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
  if (!partes.length) erros.push('não tem malha');
  if (partes.some((p) => !p.getMaterial())) erros.push('tem parte sem material');
  if (partes.some((p) => !p.getAttribute('NORMAL'))) erros.push('tem parte sem normais');
  for (const m of new Set(partes.map((p) => p.getMaterial()).filter(Boolean))) {
    if (m.getExtension('KHR_materials_unlit')) erros.push(`material "${m.getName()}" não reage à luz (unlit)`);
    else if (!m.getBaseColorTexture() && !m.getMetallicRoughnessTexture() && m.getRoughnessFactor() === 1 && m.getMetallicFactor() === 1) erros.push(`material "${m.getName()}" está no padrão, sem PBR definido`);
  }
  return erros;
}
const itens = tabela(lista);
// Listas avulsas antigas só tinham as quatro colunas de arquivo, licença, custo e OK.
const avulsa = positionals.length === 2 && !primeira && !values.plan &&
  !Object.hasOwn(itens[0] ?? {}, 'autor') && !Object.hasOwn(itens[0] ?? {}, 'origem');
const vistos = new Set();
let total = 0;
for (const item of itens) {
  const { arquivo: nome, custo } = item;
  if (!/\.glb$/i.test(nome) || /(^[A-Za-z]:|^\/|\\|(?:^|\/)\.\.(?:\/|$))/.test(nome)) {
    problemas.push(`Nome de GLB inválido em ${lista}: ${nome}`);
    continue;
  }
  if (vistos.has(nome)) problemas.push(`Modelo duplicado: ${nome}`);
  vistos.add(nome);
  const cena = item['primeira cena']?.toLowerCase();
  if ((primeira || values.plan) && !['sim', 'depois'].includes(cena)) {
    problemas.push(`${nome}: informe sim ou depois em Primeira cena`);
    continue;
  }
  if (primeira && cena === 'depois') continue;

  total++;
  const erros = avulsa ? [] : procedencia(item);
  if (avulsa && !item.licença) erros.push('sem licença anotada');
  if (!custo || (!values.plan && !/^(0|gr[aá]tis)$/i.test(custo) && !/^sim$/i.test(item.ok))) {
    erros.push(`custo "${custo || 'não informado'}" sem o OK do usuário`);
  }
  let tamanho = '';
  if (!values.plan) {
    const caminho = join(pasta, nome);
    if (!existsSync(caminho)) erros.push('FALTA o arquivo');
    else {
      tamanho = ` ${(statSync(caminho).size / 1e6).toFixed(2)} MB`;
      try {
        erros.push(...await confere(caminho));
      } catch (e) {
        erros.push(`não abre: ${e.message.split('\n')[0]}`);
      }
    }
    if (!avulsa) {
      const credito = creditos.get('public/models/' + nome);
      if (!credito) erros.push('sem crédito em CREDITS.md');
      else if (['autor', 'origem', 'licença'].some(chave => credito[chave] !== item[chave])) {
        erros.push('crédito diferente de CREDITS.md');
      }
    }
  }
  if (erros.length) problemas.push(`${nome} ${tamanho} ${erros.join('; ')}`);
  else console.log(`ok   ${nome}${tamanho}`);
}

if (!total) problemas.push(`${lista} não lista nenhum .glb no escopo.`);
if (values.plan && total && !itens.some(item => /^sim$/i.test(item['primeira cena']))) {
  problemas.push('Marque pelo menos um modelo da primeira cena.');
}
if (problemas.length) {
  for (const problema of problemas) console.error(`PARE: ${problema}`);
  process.exitCode = 1;
} else {
  console.log(values.plan ? `Plano: ${total} modelos. Arquivos e gastos ainda não liberados.` : `Tudo presente: ${total} modelos no escopo.`);
}
