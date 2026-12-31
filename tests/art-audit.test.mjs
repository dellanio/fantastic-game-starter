import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {chromium} from 'playwright-core';
import {generate} from '../.claude/skills/game-art-audit/scripts/report.mjs';
import {selectTask} from '../.claude/skills/game-director/scripts/plan.mjs';

test('art audit routing, provenance, offline report and decisions',async t=>{
  for(const task of ['Auditoria de qualidade visual','game art review'])
    assert.deepEqual(selectTask(task),['game-art-audit','visual-gate']);
  const dir=mkdtempSync(join(tmpdir(),'game-art-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'audit.json');
  const item={key:'a',id:'A',name:'Test </script>',phase:'1',category:'HUD',priority:'P0',
    diagnosis:'test',action:'adjust',effort:'low',proof:'corner',scores:{modeling:8},gap:'partial',images:[]};
  const audit={game:'Sample',build:'test',summary:'Synthetic',gate:'pending',phases:['1','2'],items:[item,
    {...item,key:'b',id:'B',phase:'2',scores:{},priority:'—',gap:'missing'}]};
  const run=()=>{writeFileSync(file,JSON.stringify(audit));return generate(file)};
  await assert.rejects(run(),/Missing current evidence/);
  await sharp({create:{width:16,height:16,channels:3,background:'red'}}).png().toFile(join(dir,'a.png'));
  item.images=[{file:'a.png',kind:'proposta',label:'test'}];
  await assert.rejects(run(),/Missing current evidence/);
  item.images[0].kind='atual';
  const html=await run();
  assert.match(readFileSync(html,'utf8'),/data:image\/png;base64/);
  if(!process.env.ART_AUDIT_BROWSER)return;
  const browser=await chromium.launch({executablePath:process.env.ART_AUDIT_BROWSER});
  try{
    const p=await browser.newPage({offline:true});
    p.setDefaultTimeout(20000);
    await p.goto(pathToFileURL(html).href);
    assert.equal(await p.locator('article').count(),2);
    assert.doesNotMatch(await p.innerText('body'),/\{\{/);
    assert.match(await p.innerText('header'),/parcial/);
    assert.match(await p.innerText('#alerts'),/P0/);
    await p.selectOption('nav select:first-of-type','1');
    assert.equal(await p.locator('article').count(),1);
    await p.click('figure img');
    await p.click('dialog button');
    await p.selectOption('article select','Aprovar melhoria');
    await p.fill('textarea','teste');
    await p.reload();
    assert.equal(await p.locator('textarea').first().inputValue(),'teste');
    const download=p.waitForEvent('download');
    await p.click('#save');
    const data=JSON.parse(readFileSync(await (await download).path(),'utf8'));
    assert.equal(data.decisions[0].choice,'Aprovar melhoria');
    assert.equal(data.hash.length,64);
  }finally{await browser.close()}
});
