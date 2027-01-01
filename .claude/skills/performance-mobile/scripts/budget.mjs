// Pure parts of measure.mjs, so that they can be tested without a browser.
export const BUDGETS = {
  desktop: { p95: 18, drawCalls: 500, triangles: 7e6, megabytes: 95 },
  phone: { p95: 34, drawCalls: 150, triangles: 7e5, megabytes: 30 },
};
/** An unknown card counts as software: no evidence, no number. */
export const isSoftware = (card) => !card || /swiftshader|llvmpipe|lavapipe|basic render|software/i.test(card);

export function summary(gaps) {
  if (gaps.length < 30) throw new Error(`Only ${gaps.length} frames were recorded`);
  const sorted = [...gaps].sort((a, b) => a - b), at = (k) => +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * k))].toFixed(1);
  return { frames: gaps.length, p50: at(0.5), p95: at(0.95), worst: at(1) };
}

export function compareBudget(result, name, own) {
  if (!Object.hasOwn(BUDGETS, name) && !own) throw new Error(`Unknown budget ${name}`);
  const limits = { ...BUDGETS[name], ...own }, seen = { ...result, p95: result.frame?.p95 };
  return Object.entries(limits).filter(([k, max]) => typeof seen[k] === 'number' && seen[k] > max).map(([k, max]) => `${k} ${seen[k]}, limit ${max}`);
}
