export const TECHNIQUES = [
  'proceduralNoise', 'normalMapping', 'roughnessMap', 'ambientOcclusion',
  'softShadows', 'subsurfaceScattering', 'planarReflection', 'waterCaustics',
  'fresnelRim', 'volumetricFog', 'emissiveBloom', 'acesToneMapping',
];

export function readTechniques(markdown, reasons = {}) {
  const plan = {};
  const exclusions = new Set();
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) continue;
    const [, key, choice, reason] = line.split('|').map(cell => cell.trim().replaceAll('`', ''));
    if (!TECHNIQUES.includes(key)) continue;
    if (plan[key] || !['required', 'na'].includes(choice) || !reason || reason.length < 15) {
      throw new Error(`${key}: expected one row with required or na and a specific scene reason`);
    }
    if (choice === 'na') {
      const normalized = reason.toLowerCase().replace(/\s+/g, ' ');
      if (exclusions.has(normalized)) throw new Error(`${key}: explain each exclusion separately`);
      exclusions.add(normalized);
    }
    plan[key] = choice;
    reasons[key] = reason;
  }
  const missing = TECHNIQUES.filter(key => !plan[key]);
  if (missing.length) throw new Error(`Missing realism decisions: ${missing.join(', ')}`);
  if (!Object.values(plan).includes('required')) throw new Error('Choose at least one applicable technique');
  return plan;
}
