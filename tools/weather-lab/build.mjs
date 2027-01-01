import {rolldown} from 'rolldown';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base='tools/weather-lab/';
const bundle=await rolldown({input:base+'main.js'});
const {output}=await bundle.generate({format:'iife',minify:true});
if(output.length!==1)throw Error('Expected one offline bundle');
const source=output[0].code.replace(/<\/script/gi,'<\\/script');
const license=readFileSync('node_modules/three/LICENSE','utf8')+'\nFireyJS\n'+
  readFileSync('.claude/skills/realistic-fire/assets/fireyjs/LICENSE','utf8')+ '\nUltra-Water\n'+readFileSync('.claude/skills/realistic-water/assets/ultra-water/LICENSE','utf8')+'\nAllWeatherJS\n'+readFileSync('.claude/skills/dynamic-weather/assets/allweatherjs/LICENSE','utf8');
const html=readFileSync(base+'demo.html','utf8').replace('/*BUNDLE*/',()=>source)+'\n<!-- Three.js\n'+license+'\n-->';
const out=join(process.argv[2]||'dist','Lago-Norte.html');
writeFileSync(out,html);console.log(out,html.length);
await bundle.close();
