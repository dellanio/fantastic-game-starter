import type { Input } from './sim/sim.ts';

/** Keyboard to simulation input. */
export function createKeyboard(): () => Input {
  const keys = new Set<string>();
  addEventListener('keydown', (e) => keys.add(e.code));
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const held = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
  return () => ({ x: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), z: held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') });
}
