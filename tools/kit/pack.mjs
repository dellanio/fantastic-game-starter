// node pack.mjs in.glb out.glb [--max 1024] [--etc1s]     textures to KTX2, geometry to meshopt. Names stay, empty nodes too.
// Nothing visible is lost by default: textures keep their size and use UASTC, positions move at most 0.05 mm, animation is kept exact.
// The two options do cut quality, so they need the user's yes: --max shrinks textures, --etc1s makes colour about 6 times lighter and visibly rougher.
import { mkdirSync, statSync } from 'node:fs'; import { dirname } from 'node:path'; import { parseArgs } from 'node:util';
import { need } from '../../.claude/tools/lib/packages.mjs';
const [{ NodeIO, getBounds }, { ALL_EXTENSIONS, EXTMeshoptCompression }, { dedup, prune, textureCompress, reorder, quantize }, { MeshoptEncoder, MeshoptDecoder }, { ktx2 }, { default: sharp }] =
  await need('@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'meshoptimizer', 'ktx2-encoder/gltf-transform', 'sharp');
const { values: { max, etc1s }, positionals: [src, out] } = parseArgs({ allowPositionals: true, options: { max: { type: 'string' }, etc1s: { type: 'boolean', default: false } } });
if (!src || !out) { console.error('node pack.mjs in.glb out.glb [--max 1024] [--etc1s]'); process.exit(2); }
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), before = new Map(root.listTextures().map((t) => [t, t.getSize()]));
const imageDecoder = async (b) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
for (const m of root.listMaterials()) if (/opacity|hair|leaf|leaves/i.test(m.getName())) m.setAlphaMode('MASK').setAlphaCutoff(.5); // blended hair and leaves sort wrongly

// 16 bits split a mesh into 65,536 steps. Up to 6.5 m that is 0.1 mm a step. On a 2 km road it would be 30 mm and flatten every bump: there positions stay exact.
const longest = Math.max(0, ...root.listNodes().filter((n) => n.getMesh()).map((n) => { const { min, max } = getBounds(n); return Math.max(...max.map((v, i) => v - min[i])); }));
const exact = longest > 6.5, uastc = { isUASTC: true, needSupercompression: true, uastcLDRQualityLevel: 1, generateMipmap: true, imageDecoder };
const quiet = console.log; console.log = () => {}; // the encoder prints a page for every texture
await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true, keepSolidTextures: true }), // named empty nodes are places the code looks for
  textureCompress({ encoder: sharp, targetFormat: 'png', ...(max && { resize: [+max, +max] }) }),
  // Relief and roughness are numbers, not colours: linear. The rest is colour.
  ktx2({ ...uastc, slots: /^normalTexture$/, isNormalMap: true, isPerceptual: false, isSetKTX2SRGBTransferFunc: false }),
  ktx2({ ...uastc, slots: /^(metallicRoughness|occlusion)Texture$/, isPerceptual: false, isSetKTX2SRGBTransferFunc: false }),
  ktx2({ ...uastc, ...(etc1s && { isUASTC: false, qualityLevel: 220, needSupercompression: false }), isPerceptual: true, isSetKTX2SRGBTransferFunc: true }),
  reorder({ encoder: MeshoptEncoder, target: 'size' }),
  quantize({ pattern: exact ? /^(?!POSITION)/ : /.*/, quantizePosition: 16, quantizeNormal: 16, quantizeTexcoord: 16, quantizeColor: 16, quantizeWeight: 16, quantizeGeneric: 16 }));
console.log = quiet;
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); // no filters: they round normals to 8 bits and animation to 12
mkdirSync(dirname(out), { recursive: true }); await io.write(out, doc);

const mb = (b) => (b / 1e6).toFixed(2) + ' MB';
for (const t of root.listTextures()) { const was = before.get(t)?.join('x'), is = t.getSize()?.join('x'); console.log(t.getName() || '-', is, mb(t.getImage().byteLength), was && was !== is ? `REDUCED from ${was}` : ''); }
console.log(`${out}: ${mb(statSync(out).size)}, was ${mb(statSync(src).size)}. Positions ${exact ? `exact (${longest.toFixed(0)} m long)` : 'within 0.05 mm'}${etc1s ? '. Colour cut to ETC1S' : ''}`);
