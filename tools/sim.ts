// Joga partidas inteiras sem navegador: node tools/sim.ts [partidas, 200] [segundos de cada uma, 60]
// Código de saída 1 se a mesma semente der resultados diferentes ou se a simulação perder para o relógio.
import { createHash } from 'node:crypto';
import { createRandom } from '../src/sim/random.ts';
import { createState, step, STEP } from '../src/sim/sim.ts';

const partidas = Number(process.argv[2] ?? 200), segundos = Number(process.argv[3] ?? 60);

function joga(semente: number): string {
  const sorteio = createRandom(semente), estado = createState();
  let input = { x: 0, z: 0 };
  for (let i = 0; i < segundos / STEP; i++) {
    if (i % 30 === 0) input = { x: Math.round(sorteio() * 2 - 1), z: Math.round(sorteio() * 2 - 1) };
    step(estado, input);
  }
  return JSON.stringify(estado);
}
const todas = () => createHash('sha256').update(Array.from({ length: partidas }, (_, i) => joga(i + 1)).join()).digest('hex').slice(0, 12);

const inicio = performance.now(), a = todas(), gasto = (performance.now() - inicio) / 1000, b = todas();
const igual = a === b, rapida = gasto < partidas * segundos;
console.log(`${partidas} partidas de ${segundos} s sem navegador. Repetição: ${igual ? `idêntica (${a})` : `DIFERENTE (${a} e ${b})`}. ${rapida ? 'Mais rápida que o tempo real.' : 'MAIS LENTA que o tempo real.'}`);
process.exitCode = igual && rapida ? 0 : 1;
