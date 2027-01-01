// Levels, medals and saved progress. Plain data: no three, no browser globals.

/** @param {{ id: string, cost: number, goals: { id: string, text: string, met: (result: any) => boolean }[] }[]} levels */
export function createProgress(levels) {
  const ids = new Set(levels.map((l) => l.id));
  if (!levels.length || ids.size !== levels.length) throw new Error('Levels need unique ids');
  for (const l of levels) if (!l.goals.length || new Set(l.goals.map((g) => g.id)).size !== l.goals.length) throw new Error(`Level ${l.id} needs goals with unique ids`);
  const find = (id) => levels.find((l) => l.id === id) ?? fail(`Unknown level ${id}`);
  const has = (data, level, goal) => (data.earned[level] ?? []).includes(goal);
  const points = (data) => Object.values(data.earned).reduce((n, list) => n + list.length, 0);
  // `opened` is stored, so a later change of cost cannot close a level somebody already has.
  const isOpen = (data, level) => data.opened.includes(level.id) || level.cost <= points(data);
  const open = (data) => levels.filter((l) => isOpen(data, l)).map((l) => l.id);

  const fresh = () => ({ earned: {}, opened: levels.filter((l) => l.cost <= 0).map((l) => l.id) });

  /** Everything either side has. Medals of levels that were removed are kept too. */
  function merge(a, b) {
    const earned = {};
    for (const id of new Set([...Object.keys(a.earned), ...Object.keys(b.earned)])) earned[id] = [...new Set([...(a.earned[id] ?? []), ...(b.earned[id] ?? [])])];
    return { earned, opened: [...new Set([...a.opened, ...b.opened])] };
  }

  /** The next thing within reach: finish what is open first, then the remaining medals, then the next level to open. */
  function next(data) {
    const available = levels.filter((l) => isOpen(data, l));
    for (const pick of [(l) => l.goals.slice(0, 1), (l) => l.goals]) {
      for (const l of available) { const g = pick(l).find((x) => !has(data, l.id, x.id)); if (g) return { level: l.id, goal: g.id, text: g.text }; }
    }
    const shut = levels.filter((l) => !isOpen(data, l)).sort((a, b) => a.cost - b.cost)[0];
    return shut ? { level: shut.id, points: shut.cost - points(data) } : null;
  }

  function record(data, levelId, result) {
    const level = find(levelId);
    if (!isOpen(data, level)) throw new Error(`Level ${levelId} is not open`);
    const met = level.goals.filter((g) => g.met(result)).map((g) => g.id);
    const earned = met.filter((g) => !has(data, levelId, g));
    const after = merge(data, { earned: earned.length ? { [levelId]: earned } : {}, opened: open(data) });
    after.opened = [...new Set([...after.opened, ...open(after)])];
    return {
      data: after, earned, opened: after.opened.filter((id) => !open(data).includes(id)), next: next(after),
      missing: level.goals.filter((g) => !met.includes(g.id)).map(({ id, text }) => ({ id, text })),
    };
  }

  /** Levels that never open for a player who earns only the first `steps` goals of each level. */
  function audit(steps = 2) {
    const reached = new Set(); let sum = 0, grew = true;
    while (grew) {
      grew = false;
      for (const l of levels) if (!reached.has(l.id) && l.cost <= sum) { reached.add(l.id); sum += Math.min(steps, l.goals.length); grew = true; }
    }
    return levels.filter((l) => !reached.has(l.id)).map((l) => l.id);
  }

  const valid = (d) => !!d && typeof d.earned === 'object' && d.earned !== null && Object.values(d.earned).every(Array.isArray) && Array.isArray(d.opened);
  return { fresh, merge, next, record, audit, points, open, valid };
}

/**
 * @param {{ storage: Pick<Storage, 'getItem' | 'setItem'>, key: string, progress: ReturnType<typeof createProgress>,
 *   version?: number, migrate?: (data: any, from: number) => any }} options
 */
export function createSave({ storage, key, progress, version = 1, migrate }) {
  /** status: new, ok, broken (a copy was kept), newer (read only) or blocked */
  function load() {
    let raw;
    try { raw = storage.getItem(key); } catch { return { data: progress.fresh(), status: 'blocked' }; }
    if (raw === null) return { data: progress.fresh(), status: 'new' };
    try {
      const saved = JSON.parse(raw);
      if (saved.version > version) return { data: progress.fresh(), status: 'newer' };
      const data = saved.version < version ? migrate(saved.data, saved.version) : saved.data;
      if (!progress.valid(data)) throw new Error('Unexpected shape');
      return { data: progress.merge(progress.fresh(), data), status: 'ok' };
    } catch {
      try { storage.setItem(`${key}.broken`, raw); } catch { return { data: progress.fresh(), status: 'blocked' }; }
      return { data: progress.fresh(), status: 'broken' };
    }
  }
  /** Joins with what is stored, because another tab may have earned something. False when nothing was saved. */
  function write(data) {
    const stored = load();
    if (stored.status === 'newer' || stored.status === 'blocked') return false;
    try { storage.setItem(key, JSON.stringify({ version, data: progress.merge(stored.data, data) })); return true; } catch { return false; }
  }
  return { load, write };
}

function fail(message) { throw new Error(message); }
