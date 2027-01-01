import { crackImpact, seeded } from './ThreeJSCrackedScreen/cracks.js';

// Use a separate, already rendered source canvas. Coordinates are normalized from top left.
export function crackedScreen(width, height, hits) {
  const size = Math.min(width, height);
  const fractures = hits.map(({u, v, spread = 1, seed = 1}) =>
    crackImpact(u * width, v * height, size, spread, seeded(seed)));
  const trace = (ctx, points) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; ++i) ctx.lineTo(...points[i]);
  };
  return (ctx, source, shift = 0.008) => {
    if (ctx.canvas === source) throw Error('Use a separate source');
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
    for (const {cells} of fractures) for (const {poly, off} of cells) {
      ctx.save();
      trace(ctx, poly);
      ctx.clip();
      ctx.drawImage(source, off[0] * shift * size, off[1] * shift * size, width, height);
      ctx.restore();
    }
    ctx.lineJoin = 'round';
    for (const {lines} of fractures) for (const {pts, w, bright} of lines) {
      trace(ctx, pts);
      ctx.strokeStyle = 'rgba(4,14,24,.68)';
      ctx.lineWidth = w * size / 510;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,248,255,' + bright + ')';
      ctx.lineWidth *= .53;
      ctx.stroke();
    }
    ctx.restore();
  };
}
