// Confere a lista de modelos do jogo: node tools/kit/assets.mjs [lista, docs/game/05-assets.md] [pasta, public/models]
// Código de saída 1 = PARE. Falta arquivo, licença, material PBR ou o OK do usuário para gastar. Nada é baixado nem gerado aqui.
import { existsSync, readFileSync, statSync } from 'node:fs'; import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
const [,, lista = 'docs/game/05-assets.md', pasta = 'public/models'] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const celulas = (l) => l.split('|').slice(1, -1).map((c) => c.trim().replaceAll('`', ''));
const linhas = existsSync(lista) ? readFileSync(lista, 'utf8').split('\n').filter((l) => l.startsWith('|')).map(celulas) : [];
const titulo = linhas.find((l) => /^arquivo$/i.test(l[0])) ?? [], coluna = (l, nome) => l[titulo.findIndex((t) => t.toLowerCase() === nome)] ?? '';
const itens = linhas.filter((l) => /\.glb$/i.test(l[0])), pare = [];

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
for (const l of itens) {
  const nome = l[0], caminho = join(pasta, nome), erros = [], custo = coluna(l, 'custo');
  if (!existsSync(caminho)) erros.push('FALTA o arquivo');
  else try { erros.push(...await confere(caminho)); } catch (e) { erros.push(`não abre: ${e.message.split('\n')[0]}`); }
  if (!coluna(l, 'licença')) erros.push('sem licença anotada');
  if (!/^(0|gr[aá]tis)$/i.test(custo) && !/^sim$/i.test(coluna(l, 'ok'))) erros.push(`custo "${custo || 'não informado'}" sem o OK do usuário`);
  if (erros.length) pare.push(nome);
  console.log(`${erros.length ? 'PARE' : 'ok  '} ${nome.padEnd(32)} ${existsSync(caminho) ? `${(statSync(caminho).size / 1e6).toFixed(2)} MB` : '-'}${erros.length ? `  ${erros.join('; ')}` : ''}`);
}
console.log(!itens.length ? `PARE: ${lista} não lista nenhum .glb.` : pare.length ? `PARE: ${pare.length} de ${itens.length} com pendência. Mostre a lista ao usuário e não gaste nada sem o OK dele.` : `Tudo presente: ${itens.length} modelos com malha, material PBR e licença.`);
process.exitCode = !itens.length || pare.length ? 1 : 0;
