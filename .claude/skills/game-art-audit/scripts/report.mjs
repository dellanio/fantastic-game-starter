import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve,join,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {realpathSync} from 'node:fs';
import {need} from '../../../tools/lib/packages.mjs';
const [{default:sharp}]=await need('sharp');

const fields=['modeling','materials','coherence','lighting','animation','readability','finish','integration'];
const valid=s=>typeof s==='string' && s.trim();
const requireValue=(ok,msg)=>{if(!ok) throw Error(msg)};
export async function generate(file){
  const root=dirname(realpathSync(file));
  const audit=JSON.parse(readFileSync(file,'utf8'));
  const {game,build,summary,gate,phases,items}=audit;
  requireValue([game,build,summary,gate].every(valid) && Array.isArray(phases) && phases.length && phases.every(valid) &&
    new Set(phases).size===phases.length && Array.isArray(items),'Metadados incompletos');
  const images=Object.create(null), keys=new Set();
  for(const item of items){
    const {key,id,name,phase,category,priority,diagnosis,action,effort,proof,scores,images:views,gap}=item;
    requireValue([key,id,name,category,diagnosis,action,effort].every(valid) && !keys.has(key) && phases.includes(phase)
      && ['P0','P1','P2','P3','—'].includes(priority) && Array.isArray(views),'Ficha inválida ou duplicada: '+key);
    keys.add(key);
    for(const view of views){
      requireValue(valid(view.file)&&valid(view.label)&&['atual','proposta','antes','referência'].includes(view.kind),'Invalid view');
      if(images[view.file])continue;
      const path=realpathSync(resolve(root,view.file)), rel=relative(root,path);
      requireValue(!isAbsolute(rel)&&!rel.startsWith('..'),'Imagem fora da pasta');
      const img=sharp(path);
      const {format}=await img.metadata();
      requireValue(['png','jpeg','webp'].includes(format),'Formato inválido');
      images[view.file]='data:image/'+format+';base64,'+(await img.toBuffer()).toString('base64');
    }
    const values=Object.values(scores??{});
    const numeric=values.filter(Number.isFinite);
    requireValue(Object.keys(scores??{}).every(k=>fields.includes(k)) && values.every(v=>v==='N/A'||v==='pendente'||
      (Number.isFinite(v)&&v>=0&&v<=10&&Number.isInteger(v*10))),'Invalid score: '+key);
    if(numeric.length) requireValue(views.some(v=>v.kind==='atual')&&valid(proof),'Missing current evidence: '+key);
    if(!numeric.length||values.length!==fields.length||values.includes('pendente'))requireValue(valid(gap),'Explique a lacuna: '+key);
    item.grade=numeric.length?numeric.reduce((a,b)=>a+b,0)/numeric.length:null;
    item.critical=priority==='P0'||numeric.some(v=>v<4);
  }
  const data=JSON.stringify({audit,images}).replaceAll('<','\\u003c');
  const hash=createHash('sha256').update(data).digest('hex');
  const labels=JSON.parse(readFileSync(new URL('../assets/pt-BR.locale',import.meta.url),'utf8'));
  const html=readFileSync(new URL('../assets/report.html',import.meta.url),'utf8')
    .replace(/\{\{(label\d+|criteria)\}\}/g,(_,key)=>labels[key])
    .replace('AUDIT_HASH',hash).replace('AUDIT_DATA',()=>data);
  const out=join(root,'Revisao-Qualidade-Visual.html');
  writeFileSync(out,html,{flag:'wx'});
  return out;
}
if(import.meta.main) console.log(await generate(process.argv[2]));
