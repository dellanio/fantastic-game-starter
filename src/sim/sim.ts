/**
 * The game without the picture. Nothing here knows three or the browser (src/sim/tsconfig.json has no DOM, and a test checks the imports),
 * so `npm run sim` plays whole matches in Node. Replace this example with the rules of docs/GDD.md.
 */
export const STEP = 1 / 60; // seconds; always the same, whatever the screen does
const SPEED = 4; // metres per second

export interface Input { x: number; z: number }
export interface State { time: number; player: { x: number; z: number } }

export const createState = (): State => ({ time: 0, player: { x: 0, z: 0 } });

/** Advances the state by one STEP. Same state and same input, same result. */
export function step(state: State, input: Input): void {
  const length = Math.max(1, Math.hypot(input.x, input.z));
  state.player.x += (input.x / length) * SPEED * STEP;
  state.player.z += (input.z / length) * SPEED * STEP;
  state.time += STEP;
}
