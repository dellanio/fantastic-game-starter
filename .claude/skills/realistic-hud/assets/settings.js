// Options that are remembered, can be reset one by one and explain themselves. No DOM: the menu draws `list()`.

/**
 * @typedef {{ group: string, label: string, effect: string, cost?: string, default: any, options?: any[], min?: number, max?: number,
 *   reload?: boolean, unavailable?: () => string | null }} Option
 * @param {Record<string, Option>} schema
 * @param {{ storage?: Pick<Storage, 'getItem' | 'setItem'>, key?: string }} [where]
 */
export function createSettings(schema, { storage, key = 'settings' } = {}) {
  const accepts = (o, v) => o.options ? o.options.includes(v)
    : typeof o.default === 'number' ? Number.isFinite(v) && v >= (o.min ?? -Infinity) && v <= (o.max ?? Infinity) : typeof v === typeof o.default;
  for (const [id, o] of Object.entries(schema)) {
    if (!accepts(o, o.default)) throw new Error(`${id}: the default is not an accepted value`);
    if (!o.label || !o.effect || !o.group) throw new Error(`${id} needs a group, a label and a sentence about its effect`);
  }
  const values = {}, listeners = new Set();
  let stored = {};
  try { stored = JSON.parse(storage?.getItem(key) ?? '{}') ?? {}; } catch { /* unreadable or blocked: defaults */ }
  for (const [id, o] of Object.entries(schema)) if (Object.hasOwn(stored, id) && accepts(o, stored[id])) values[id] = stored[id];

  const option = (id) => Object.hasOwn(schema, id) ? schema[id] : (() => { throw new Error(`Unknown option ${id}`); })();
  const get = (id) => values[id] ?? option(id).default;
  function changed(id) {
    let saved = true;
    try { storage?.setItem(key, JSON.stringify(values)); } catch { saved = false; }
    for (const f of listeners) f(id, get(id));
    return saved;
  }
  return {
    get,
    /** False when the value works now but could not be stored. */
    set(id, value) {
      const reason = option(id).unavailable?.();
      if (reason) throw new Error(`${id} is not available: ${reason}`);
      if (!accepts(option(id), value)) throw new Error(`${id} does not accept ${value}`);
      values[id] = value;
      return changed(id);
    },
    reset(id) { option(id); delete values[id]; return changed(id); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    /** One row per option, in order. An unavailable one stays in the list with its reason. */
    list: () => Object.entries(schema).map(([id, o]) => ({ id, ...o, value: get(id), isDefault: get(id) === o.default, reason: o.unavailable?.() ?? null })),
  };
}
