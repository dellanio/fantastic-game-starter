// Checks every visible text and control of the HTML overlay at the sizes people use.
export const SIZES = [
  ...[320, 375, 768, 1024, 1440].map((width) => ({ width, height: 900, touch: false })),
  ...[[393, 659], [375, 553], [360, 640], [844, 390], [667, 375]].map(([width, height]) => ({ width, height, touch: true })),
];

const lum = (rgb) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
const contrast = (a, b) => { const [lo, hi] = [lum(a), lum(b)].sort((x, y) => x - y); return (hi + 0.05) / (lo + 0.05); };
const rgb = (s) => { const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m && [Number(m[1]), Number(m[2]), Number(m[3])]; };
const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

export async function auditHud(page, { touch = false } = {}) {
  const nodes = await page.evaluate(() => {
    const CONTROL = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=slider], [role=switch]';
    const found = [...document.body.querySelectorAll('*')].filter((el) => {
      if (el.id === 'view' || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName)) return false;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
      // Only the element that owns the words: a panel is not a second copy of its buttons.
      return el.matches(CONTROL) || [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    });
    return found.map((el, i) => {
      const st = getComputedStyle(el), r = el.getBoundingClientRect();
      let walk = el, bg = st.backgroundColor, scrolls = false;
      while (walk && (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent')) { walk = walk.parentElement; bg = walk ? getComputedStyle(walk).backgroundColor : 'rgb(11, 13, 16)'; }
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) scrolls ||= /auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight;
      const text = (el.innerText || el.getAttribute('aria-label') || '').trim();
      return { text: text.slice(0, 40), label: text.slice(0, 40) || el.tagName.toLowerCase(), control: el.matches(CONTROL), size: parseFloat(st.fontSize), color: st.color, bg, scrolls,
        cut: st.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1, inside: found.map((o, j) => j !== i && o.contains(el) ? j : -1).filter((j) => j >= 0),
        box: { x: r.x, y: r.y, w: r.width, h: r.height }, view: { w: innerWidth, h: innerHeight } };
    });
  });
  const errors = [];
  for (const n of nodes) {
    if (n.text) {
      if (n.size < 14) errors.push(`type ${n.size}px under 14 px: "${n.label}"`);
      const a = rgb(n.color), b = rgb(n.bg);
      if (a && b && contrast(a, b) < 4.5) errors.push(`contrast under 4.5:1: "${n.label}"`);
      if (n.cut) errors.push(`text cut: "${n.label}"`);
    }
    const { box: b, view: v } = n;
    if (b.x < -1 || b.x + b.w > v.w + 1 || (!n.scrolls && (b.y < -1 || b.y + b.h > v.h + 1))) errors.push(`outside the screen: "${n.label}"`);
    if (touch && n.control && Math.min(b.w, b.h) < 43.5) errors.push(`target ${Math.round(b.w)}x${Math.round(b.h)} under 44 px: "${n.label}"`);
  }
  nodes.forEach((a, i) => nodes.forEach((b, j) => {
    if (j > i && !a.inside.includes(j) && !b.inside.includes(i) && overlap(a.box, b.box)) errors.push(`HUD overlap: "${a.label}" and "${b.label}"`);
  }));
  return { count: nodes.length, errors };
}

/** Repeats the audit at every size and puts the window back. */
export async function auditSizes(page) {
  const first = await auditHud(page), errors = [...first.errors];
  if (!first.count) return errors;
  const original = page.viewportSize();
  for (const { touch, ...size } of SIZES) {
    await page.setViewportSize(size);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    for (const e of (await auditHud(page, { touch })).errors) errors.push(`${size.width}x${size.height}: ${e}`);
  }
  await page.setViewportSize(original);
  return errors;
}
