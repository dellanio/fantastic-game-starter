// Keys that can be changed, and a gamepad that speaks the same language as the keyboard.

/** @param {Record<string, string[]>} defaults action -> KeyboardEvent.code list */
export function createBindings(defaults, saved = {}) {
  const map = {};
  for (const [action, codes] of Object.entries(defaults)) {
    map[action] = Array.isArray(saved?.[action]) && saved[action].length && saved[action].every((c) => typeof c === 'string') ? [...saved[action]] : [...codes];
  }
  const ownerOf = (code) => Object.keys(map).find((a) => map[a].includes(code)) ?? null;
  return {
    codes: (action) => [...map[action]],
    action: ownerOf,
    /** Refuses a key in use and names the action that has it, so no action is left without a key. */
    rebind(action, code) {
      if (!Object.hasOwn(map, action)) throw new Error(`Unknown action ${action}`);
      const owner = ownerOf(code);
      if (owner && owner !== action) return { ok: false, conflict: owner };
      map[action] = [code];
      return { ok: true };
    },
    reset() { for (const [a, codes] of Object.entries(defaults)) map[a] = [...codes]; },
    toJSON: () => structuredClone(map),
  };
}

/**
 * Call read() once per simulation step. `pressed` holds only the buttons that went down since the last read.
 * @param {{ buttons: Record<string, number>, deadzone?: number, pads?: () => ArrayLike<Gamepad | null> }} options
 */
export function createGamepad({ buttons, deadzone = 0.15, pads = () => navigator.getGamepads() }) {
  let before = new Set();
  return {
    read() {
      const pad = Array.from(pads()).find((p) => p?.connected && p.mapping === 'standard');
      if (!pad) { before = new Set(); return { connected: false, x: 0, z: 0, held: before, pressed: new Set() }; }
      const [ax = 0, ay = 0] = pad.axes, size = Math.hypot(ax, ay);
      // Round dead zone, then back to the full 0 to 1 range, so a slow walk is still possible.
      const scale = size > deadzone ? Math.min(1, (size - deadzone) / (1 - deadzone)) / size : 0;
      const held = new Set(Object.keys(buttons).filter((a) => pad.buttons[buttons[a]]?.pressed));
      const pressed = new Set([...held].filter((a) => !before.has(a)));
      before = held;
      return { connected: true, x: ax * scale, z: ay * scale, held, pressed };
    },
  };
}
