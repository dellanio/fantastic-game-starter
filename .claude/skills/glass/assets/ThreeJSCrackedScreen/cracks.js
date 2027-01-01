// Extracted from index.html. See LICENSE.
export function crackImpact(px, py, size, spread, rand) {
  const spokes = 9 + Math.floor(rand() * 7);
  const K = 4 + Math.floor(rand() * 3);
  const ringR = size * (0.07 + rand() * 0.08) * spread;
  const base = rand() * Math.PI * 2;
  const angles = [];
  for (let i = 0; i < spokes; i++) angles.push(base + ((i + (rand() - 0.5) * 0.6) / spokes) * Math.PI * 2);
  const seg = size * 0.025;
  const jag = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const n = Math.min(8, Math.floor(len / seg));
    const out = [a];
    for (let s = 1; s < n; s++) {
      const t = s / n, off = (rand() - 0.5) * (len / n) * 0.5;
      out.push([a[0] + dx * t - (dy / len) * off, a[1] + dy * t + (dx / len) * off]);
    }
    out.push(b);
    return out;
  };
  const pt = angles.map((a) => {
    const row = [[px, py]];
    for (let k = 1; k <= K; k++) {
      const r = ringR * Math.pow(k / K, 1.5) * (k === K ? 1 : 1 + (rand() - 0.5) * 0.15);
      row.push([px + Math.cos(a) * r, py + Math.sin(a) * r]);
    }
    return row;
  });
  const spokeEdge = [], ringEdge = [], ringKept = [];
  for (let i = 0; i < spokes; i++) {
    const j = (i + 1) % spokes;
    spokeEdge.push([]); ringEdge.push([null]); ringKept.push([false]);
    for (let k = 0; k < K; k++) spokeEdge[i].push(jag(pt[i][k], pt[i][k + 1]));
    for (let k = 1; k <= K; k++) {
      ringEdge[i].push(jag(pt[i][k], pt[j][k]));
      ringKept[i].push(k === 1 || k === K || rand() < 0.6);
    }
  }
  const follow = (poly, line) => { for (let s = 1; s < line.length; s++) poly.push(line[s]); };
  const rev = (line) => line.slice().reverse();
  const cells = [], lines = [];
  for (let i = 0; i < spokes; i++) {
    const j = (i + 1) % spokes;
    let k0 = 0;
    for (let k1 = 1; k1 <= K; k1++) {
      if (!ringKept[i][k1]) continue;
      const poly = [pt[i][k0]];
      for (let k = k0; k < k1; k++) follow(poly, spokeEdge[i][k]);
      follow(poly, ringEdge[i][k1]);
      for (let k = k1 - 1; k >= k0; k--) follow(poly, rev(spokeEdge[j][k]));
      if (k0 > 0) follow(poly, rev(ringEdge[i][k0]));
      poly.pop();
      const tilt = (1 - k1 / K) * (0.5 + rand() * 0.5);   // zero on the outermost pieces
      const dir = rand() * Math.PI * 2;
      cells.push({ poly, off: [Math.cos(dir) * tilt, Math.sin(dir) * tilt] });
      k0 = k1;
    }
    for (let k = 0; k < K; k++) lines.push({ pts: spokeEdge[i][k], w: 1.6, bright: 0.8 + rand() * 0.2 });
    for (let k = 1; k < K; k++) if (ringKept[i][k]) lines.push({ pts: ringEdge[i][k], w: 1.2, bright: 0.45 + rand() * 0.4 });
    if (rand() < 0.5) lines.push({ pts: ringEdge[i][K], w: 1.1, bright: 0.35 + rand() * 0.3 });
    // The spoke runs on past the rings, wandering a little, sometimes with a branch.
    let a = angles[i], p = pt[i][K];
    const length = size * (0.15 + rand() * 0.75) * spread;
    const run = [p];
    let branchAt = rand() < 0.5 ? 2 + Math.floor(rand() * 4) : -1;
    for (let s = 0; s < 8; s++) {
      a += (rand() - 0.5) * 0.35;
      p = [p[0] + Math.cos(a) * (length / 8), p[1] + Math.sin(a) * (length / 8)];
      run.push(p);
      if (s === branchAt) {
        const ba = a + (rand() < 0.5 ? -1 : 1) * (0.3 + rand() * 0.4);
        const bl = length * (0.15 + rand() * 0.3);
        lines.push({ pts: jag(p, [p[0] + Math.cos(ba) * bl, p[1] + Math.sin(ba) * bl]), w: 0.9, bright: 0.5 + rand() * 0.3 });
      }
    }
    lines.push({ pts: run, w: 1.2, bright: 0.65 + rand() * 0.3 });
  }
  const outline = [pt[0][K]];
  for (let i = 0; i < spokes; i++) follow(outline, ringEdge[i][K]);
  outline.pop();
  return { cells, lines, outline, ringR };
}
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
