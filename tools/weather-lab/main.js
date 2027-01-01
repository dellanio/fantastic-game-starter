import * as T from 'three/webgpu';
import {reflector} from 'three/tsl';
import {createFire} from '../../.claude/skills/realistic-fire/assets/fireyjs/fire.js';
import {createMeadow} from '../../.claude/skills/realistic-vegetation/assets/meadow.js';
import {ultraWater,lakeShore} from '../../.claude/skills/realistic-water/assets/ultra-water.js';
import {createRain} from '../../.claude/skills/realistic-rain/assets/rain.js';
import {weatherAt,thunderBetween} from './forecast.js';
const $=q=>document.querySelector(q), views=[...document.querySelectorAll('canvas')];
const {PI,sin:S,cos:C,abs,pow,max,min,floor}=Math;
let seed=168;
const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const col=c=>new T.Color(c);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,16/9,.035,145);
scene.fog=new T.FogExp2(0xf6cf94,.014);
scene.background=col(0x5292b4);
const add=(o,x=0,y=0,z=0)=>{scene.add(o);o.position.set(x,y,z);return o};
const obj=(geo,mat,...xyz)=>add(new T.Mesh(geo,mat),...xyz);
const std=(color,opts={})=>new T.MeshStandardMaterial({color,...opts});
const basic=(map,opts={})=>new T.MeshBasicMaterial({map,...opts});
const box=(a,b,c,m,...p)=>obj(new T.BoxGeometry(a,b,c),m,...p);
const plane=(a,b,m,...p)=>obj(new T.PlaneGeometry(a,b),m,...p);
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d',{willReadFrequently:true}),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function gradient(g,h,list){let f=g.createLinearGradient(0,0,0,h);for(const [a,b] of list)f.addColorStop(a,b);return f}
function glow(g,x,y,size,color){
 const f=g.createRadialGradient(x,y,0,x,y,size);f.addColorStop(0,color);f.addColorStop(1,'transparent');
 g.fillStyle=f;g.fillRect(x-size,y-size,size*2,size*2)
}
const sky=plane(190,72,basic(texture(2048,1024,(g,w,h)=>{
 g.fillStyle=gradient(g,h,[[0,'#184365'],[.32,'#4283a4'],[.60,'#efaf78'],[.71,'#ffda92'],[1,'#68939a']]);g.fillRect(0,0,w,h);
 g.globalCompositeOperation='lighter';glow(g,1190,535,300,'#ff8231');glow(g,1190,535,88,'#ffd44c');
 g.fillStyle='#fffad3';g.beginPath();g.arc(1190,535,23,0,2*PI);g.fill();
}),{fog:false}),0,16,-67);
function noiseTex(){
 return texture(1024,512,(g,w,h)=>{
  const image=g.createImageData(w,h),data=image.data;
  for(let f=4;f<=256;f*=2){
   let a=Array.from({length:f*f},r),at=(i,j)=>a[(i%f)+(j%f)*f];
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let u=x*f/w,v=y*f/w,i=floor(u),j=floor(v);u-=i;v-=j;u*=u*(3-2*u);v*=v*(3-2*v);
    let n=(1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
    data[4*(x+w*y)]+=n*94*pow(4/f,.54);
   }
  }
  for(let i=0;i<data.length;i+=4){
   let n=data[i],v=i/4/w/h; data[i]=data[i+1]=data[i+2]=min(255,315-n*1.15);
   data[i+3]=max(0,min(255,(n-75)*4.6))*min(1,max(0,(.91-v)*6));
  }
  g.putImageData(image,0,0)
 });
}
const clouds=[0,1].map(i=>{
 const map=noiseTex();map.wrapS=T.RepeatWrapping;map.repeat.x=1.5+i*.8;
 const p=plane(182,47,basic(map,{transparent:true,depthWrite:false,fog:false}),0,18-i*3,-62+i);
 p.renderOrder=-8+i;return p
});
function pine(g,x,y,h,color){
 g.fillStyle=color;g.fillRect(x-h*.013,y-h,h*.026,h);
 for(let j=0;j<94;j++){
  const v=j/112,yy=y-h+v*h,dir=j%2?-1:1;
  const l=dir*h*(.014+.22*v)*(.31+.79*r());
  g.beginPath();g.moveTo(x,yy);
  for(let k=1;k<=7;k++)g.lineTo(x+l*k/7,yy+abs(l)*k*.085-r()*h*.024);
  for(let k=7;k>=0;k--)g.lineTo(x+l*k/7,yy+abs(l)*k*.085+h*(.013+r()*.082));
  g.fill();
 }
}
const spruces={};
function smallTree(g,x,y,h,color){
 if(!spruces[color])spruces[color]=texture(64,128,a=>pine(a,32,128,128,color)).image;
 g.drawImage(spruces[color],x-h*.25,y-h,h*.5,h);
}
const mountain=plane(140,27,basic(texture(3072,768,(g,w,h)=>{
 for(let k=0;k<4;k++){
  let n=0;const tone=['#917d82','#696779','#415567','#243e49'][k];
  for(let x=0;x<w;x++){
   const u=x/w; n=n*.93+6*(r()-.5);
   const y=330+93*k-180*abs(u-.55)+n+S(u*21+k*1.7)*75+S(u*48+k*7)*27+S(u*135+k)*9;
   g.fillStyle=tone;g.fillRect(x,y,1,h-y);
   if(k<2){
    g.fillStyle='rgba(255,219,183,'+(.08+r()*.17)+')';
    g.fillRect(x,y,1,max(0,(360-y)*(.3+.3*C(u*144)) + r()*8));
   }else if(r()>.35)smallTree(g,x,y+3,5+r()*22,tone);
  }
  g.fillStyle=gradient(g,h,[[0,'#ffdeaa00'],[.45+k*.1,'#ffdfb600'],[1,'#e4ae8660']]);g.fillRect(0,0,w,h)
 }
}),{alphaTest:.4}),0,7.2,-49);
const forest=plane(94,9,basic(texture(3072,420,(g,w,h)=>{
 for(let i=0;i<680;i++){
  const x=r()*w;smallTree(g,x,h,28+(0.4+abs(x/w-.58))*r()*145+34*S(x*.006),'#142f36')
 }
}),{alphaTest:.38}),0,4.32,-31);
const bolt=plane(11,13,basic(texture(512,768,(g,w,h)=>{
 function fork(x,y,dx,thick,depth){
  g.strokeStyle='#f7fbff';g.lineWidth=thick;g.shadowColor='#afcbff';g.shadowBlur=9;
  for(let i=0;i<65&&y<h;i++){
   g.beginPath();g.moveTo(x,y);x+=dx+(r()-.5)*36;y+=6+r()*17;g.lineTo(x,y);g.stroke();
   if(depth&&r()<.085)fork(x,y,(r()-.5)*16,1,0);
  }
 }
 fork(240,0,1,4,1)
}),{transparent:true,depthWrite:false,fog:false}),-7,7.9,-29);
bolt.renderOrder=-2;
const sun=add(new T.DirectionalLight(0xffce87,2),6,5,-6);
const fill=add(new T.HemisphereLight(0xffefd3,0x756150,1),0,1,0);
const groundY=(x,z)=>.27+.11*S(x*1.4)*C(z*2)+.07*S(z*4+x)+max(0,-x-2)*.16+max(0,x-2)*.12-min(1,max(0,.95-z))*.7;
const earth=new T.PlaneGeometry(26,12,180,110).rotateX(-PI/2).translate(0,0,5.6);
for(let i=0;i<earth.attributes.position.count;i++){
 let p=earth.attributes.position;p.setY(i,groundY(p.getX(i),p.getZ(i)));
}
earth.computeVertexNormals();
const soil=std(0x373321,{roughness:1});obj(earth,soil);
const mirror=reflector({resolutionScale:.8,bounces:false});
mirror.target.rotateX(-PI/2);scene.add(mirror.target);
const waterMat=new T.MeshStandardNodeMaterial({color:0x164857,roughness:.24});
const shore=lakeShore((x,z)=>z<-.4?-2:groundY(x,z),26);
const waves=ultraWater(waterMat,{mirror,shore});
const water=obj(new T.PlaneGeometry(62,40,320,240).rotateX(-PI/2),waterMat,0,0,-19);
const bark=std(0x34221b);
const foliage=[];
const treeMaps=Array.from({length:5},()=>texture(512,1024,(g,w,h)=>{
 pine(g,256,1024,1022,'#17291d');
 for(let i=0;i<180;i++){
  const v=r()*.83,side=r()<.5?-1:1,x=256+side*195*v*r();
  g.strokeStyle=side>0?'#43542c':'#233926';
  g.lineWidth=2;
  for(let n=0;n<80;n++){
   const u=r(),l=side*(12+v*90),h=55+v*1000+u*22;
   g.beginPath();g.moveTo(x+u*l,h);g.lineTo(x+u*l+side*(3+9*r()),h+2+17*r());g.stroke()
  }
 }
}));
for(let i=0;i<62;i++){
 const side=i%2?-1:1,px=side*(4.8+r()*10),pz=r()*4-3;
 let h=3+r()*5;
 let t=plane(h*.5,h,basic(treeMaps[i%5],{alphaTest:.43,side:T.DoubleSide}),px,h/2+max(0,groundY(px,pz))-.13,pz);
 foliage.push(t)
}
const meadow=createMeadow({count:29700,size:11,height:groundY,habitat:(x,z)=>z>.68&&
 Math.hypot(x+1.6,z-1.65)>.94 && (abs(x-1)>1.15||z>5)});
scene.add(meadow.mesh);
// Meadow edges: seeded patches of yellow and white flowers with thin stems.
const stem=new T.InstancedMesh(new T.CylinderGeometry(.0025,.004,1,4),std(0x496224),400);
const flowers=new T.InstancedMesh(new T.SphereGeometry(1,6,4),std(0xffffff,{emissive:0x382000}),400);
const stalk=new T.Object3D();let count=0;
for(let i=0;i<38;i++){
 const px=(i%2?-1:1)*(2.7+2.4*r()),pz=.95+3.1*r(),tint=col(i%3?0xf6b229:0xfffce0);
 for(let j=0;j<10;j++){
  const x=px+r()*.65-.325,z=pz+r()*.55-.275,h=.25+r()*.29,y=groundY(x,z);
  if(z<.91||Math.hypot(x+1.6,z-1.65)<1.2)continue;
  stalk.position.set(x,y+h*.5,z);stalk.scale.set(1,h,1);stalk.updateMatrix();stem.setMatrixAt(count,stalk.matrix);
  stalk.position.y+=h*.5;stalk.scale.set(.016+r()*.02,.012,.024);stalk.updateMatrix();
  flowers.setMatrixAt(count,stalk.matrix);flowers.setColorAt(count++,tint)
 }
}
flowers.count=stem.count=count;scene.add(stem,flowers);
const rockGeo=new T.DodecahedronGeometry(1,1);
for(let i=0;i<rockGeo.attributes.position.count;i++){
 const a=rockGeo.attributes.position,x=a.getX(i),y=a.getY(i),z=a.getZ(i);
 const f=1+.112*S(5*x+8*y)*C(8*z-3*y);a.setXYZ(i,x*f,y*f,z*f)
}
const stones=[0x645446,0x554837,0x756356,0x382f2c,0x837667].map(c=>std(c,{flatShading:true}));
function rock(x,y,z,s){
 let o=obj(rockGeo,stones[floor(r()*5)],x,y,z);
 o.rotation.set(r()*.7,r()*6,r()*.4);o.scale.set(s,s*(.4+r()*.5),s*(.55+r()));return o;
}
for(let i=0;i<138;i++){
 const x=r()*17-8.5,z=.33+r()*.6;
 rock(x,groundY(x,z),z,.06+r()*.33);
}
const boards=texture(512,96,(g,w,h)=>{
 g.fillStyle='#a07752';g.fillRect(0,0,w,h);
 for(let i=0;i<2100;i++){
  g.fillStyle=r()>.5?'#24130f20':'#ffd88414';g.fillRect(r()*w,r()*h,3+r()*120,r()*2)
 }
});
const wood=std(0xffffff,{map:boards});
const dryMap=texture(512,96,(g,w,h)=>{
 g.fillStyle='#999';g.fillRect(0,0,w,h);
 for(let i=0;i<160;i++){
  const x=r()*w,y=r()*h;
  g.save();g.translate(x,y);g.scale(4,1);
  glow(g,0,0,4+r()*18,i%2?'#ffffffb0':'#00000075');g.restore()
 }
});
dryMap.colorSpace=T.NoColorSpace;wood.roughnessMap=dryMap;
const pierX=1;
for(let i=0;i<32;i++)box(1.96,.09,.276,wood,pierX,.405,4.8-i*.29).rotation.y=(r()-.5)*.008;
for(let side of [-1,1])for(let j=0;j<5;j++){
 const x=pierX+side*.94,z=4.35-2*j;
 obj(new T.CylinderGeometry(.073,.09,1.45,12),bark,x,.34,z);
 if(j===4){
  const gold=std(0xffcb81,{emissive:0xff8d2c,emissiveIntensity:2});
  box(.13,.22,.13,gold,x,1.17,z);box(.19,.04,.19,bark,x,1.30,z);
  add(new T.PointLight(0xffad55,1.6,3.5),x,1.15,z)
 }
}
const fireGroup=add(new T.Group(),-1.6,.315,1.65);
for(let i=0;i<19;i++){
 const a=i*2*PI/19;
 rock(-1.6+C(a)*.72,.327,1.65+S(a)*.72,.135+r()*.08)
}
for(let i=0;i<7;i++){
 const a=i*2*PI/7;
 let log=obj(new T.CylinderGeometry(.063,.085,.94,11),bark,-1.6+C(a)*.16,.47,1.65+S(a)*.16);
 log.rotation.set(0,-a,1.36,'YXZ');
}
let fire;
const rain=createRain({width:16,top:8,bands:[[2.45,6,440,.34,13,.27],[6,14,1200,.30,11,.31],[14,29,1350,.23,9,.22]],
 surfaceAt:(x,z)=>abs(x-1)<1&&z> -10.55?.45:max(0,groundY(x,z+6.5)),
 puddleAt:(x,z)=>z< -6.5&&abs(x-1)>1});
rain.group.position.z=6.5;scene.add(rain.group);
const positions=[
 [-1.21,1.24,4.08,-1.6,.94,1.65],
 [-.78,.97,.38,-1.25,.77,-7],
 [-3.1,1.15,4.9,-3.38,.49,.5],
 [.25,1.93,5.3,.25,1.74,-4]
];
const labels={clear:'Céu aberto',front:'Chegada da frente',rain:'Chuva crescente',storm:'Tempestade',passing:'Chuva em retirada',drying:'Secagem'};
function draw(renderer,i,time){
 const w=weatherAt(i===3?time:0),t=time,night=i===0;
 const strength=i===2?1.35+S(t*1.6)*.72:w.wind;
 const storm=w.cloud, flash=i===3&&!quiet?w.flash:0;
 const [a,b,c,d,e,f]=positions[i];
 camera.position.set(a+.055*S(t*.34),b,c);camera.lookAt(d,e,f);
 const lumin=night?.16:1-storm*.74;
 scene.fog.density=.009+.023*w.fog;
 scene.fog.color.set(night?0x243246:0xffcf95).lerp(col(0x728797),storm);
 sky.material.color.setRGB(lumin,lumin*(1+storm*.7),lumin*(1+storm*1.4)).addScalar(flash*.55);
 clouds.forEach((o,j)=>{
  o.material.map.offset.x=-t*(.002+j*.001);
  o.material.opacity=.21+.72*storm;
  o.material.color.setRGB(.95-.84*storm,.9-.75*storm,.85-.63*storm).multiplyScalar(night?.22:1).addScalar(flash*.65)
 });
 mountain.material.color.setScalar(lumin);forest.material.color.setScalar(lumin);
 bolt.visible=flash>.04;bolt.material.opacity=min(1,flash*3);
 bolt.position.x=w.t<27?-7:w.t<35?9:-1;
 sun.intensity=night?.18:3.6*w.sunlight+flash*3;
 fill.intensity=night?.44:1.48-.72*storm+flash*1.9;
 fill.color.set(night?0x93c8ff:0xfff0ce).lerp(col(0x98bade),storm);
 wood.color.setScalar(1-w.wet*.72);wood.roughness=1-.55*w.wet-.28*w.pools;
 wood.metalness=.02;soil.color.set(0x373321).multiplyScalar(1-.57*w.wet);
 stones.forEach(m=>m.roughness=.87-.65*w.wet);
 waves.update(t,.65+.32*strength);
 waterMat.roughness=.19+w.rain*.35;
 meadow.update(t,.55+strength*.51);
 foliage.forEach((o,j)=>{o.rotation.z=-strength*.009*(1+.4*S(t*2+j));o.material.color.setScalar(lumin)});
 rain.group.visible=w.rain>.002;
 if(rain.group.visible)rain.update(t,w.rain,strength);
 fireGroup.visible = i === 0;
 if (fireGroup.visible) {
  fire.set({wind: [strength,0]});
  fire.update(t);
 }
 renderer.render(scene,camera)
}
let ac,master,rainBus,windBus,enabled=false,paused=false,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
let elapsed=0,other=0,active=-1;
function noise(seconds,frequency,type,loop){
 const buf=ac.createBuffer(1,Math.floor(ac.sampleRate*seconds),ac.sampleRate);
 const data=buf.getChannelData(0);for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
 src.buffer=buf;src.loop=loop;filter.type=type;filter.frequency.value=frequency;
 src.connect(filter).connect(gain).connect(master);gain.gain.value=0;src.start();return gain.gain
}
function sound(on,w,last){
 if(!ac)return;
 const now=ac.currentTime;
 master.gain.setTargetAtTime(on&&enabled?.68:0,now,.055);
 rainBus.setTargetAtTime(w.rain*.23,now,.14);
 windBus.setTargetAtTime(.032*w.wind,now,.23);
 if(on&&enabled)for(const strike of thunderBetween(last,elapsed)){
  for(let i=0;i<4;i++){
   const g=noise(6,i?100+i*45:660,'lowpass',false),at=now+i*.23;
   g.setValueAtTime(.0001,at);g.linearRampToValueAtTime((i?.94:.42)*520/strike.metres,at+.034);
   g.exponentialRampToValueAtTime(.0001,at+(i?4.7:.85))
  }
 }
}
$('#audio').onclick=async()=>{
 if(!ac){
  ac=new AudioContext();master=ac.createGain();master.gain.value=0;
  master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
  rainBus=noise(5,5400,'lowpass',true);windBus=noise(7,370,'bandpass',true);
 }
 await ac.resume();enabled=!enabled;$('#audio').textContent=enabled?'Silenciar':'Ativar som';$('#audio').classList.toggle('on',enabled)
};
function flashLabel(){$('#flash').textContent=quiet?'Permitir clarões':'Reduzir clarões'}
flashLabel();$('#flash').onclick=()=>{quiet=!quiet;flashLabel()};
$('#pause').onclick=()=>{paused=!paused;$('#pause').textContent=paused?'Continuar':'Pausar'};
function seek(t){elapsed=Number(t);show();active=-1; if(ac)master.gain.setTargetAtTime(0,ac.currentTime,.02)}
$('#seek').oninput=e=>seek(e.target.value);
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>seek(b.dataset.t));
function show(){
 const w=weatherAt(elapsed);
 $('#phase').textContent=labels[w.phase];$('#clock').textContent=Math.floor(w.t)+' / 72 s';
 $('#seek').value=w.t;
 $('#metrics').innerHTML=['Chuva','Vento','Nuvens','Umidade do piso'].map((s,i)=>'<div><small>'+s+'</small><b>'+(i===1?w.speed.toFixed(1)+' m/s':Math.round([w.rain,0,w.cloud,w.wet][i]*100)+'%')+'</b></div>').join('')
}
show();
async function main(){
 const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:location.search.includes('webgl')});
 await renderer.init();
 fire = await createFire({renderer, preset:'campfire', seed:12, width:0.9, height:1.2});
 fire.object.position.y = 0.13;
 fireGroup.add(fire.object);
 const mode=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
 renderer.setSize(960,540,false);
 const outputs=views.map(c=>{c.width=960;c.height=540;return c.getContext('2d')});
 function paint(i,t){
   draw(renderer,i,t);
   outputs[i].drawImage(renderer.domElement,0,0);
   views[i].dataset.rendered=mode;
 }
 $('#status').textContent=mode+'  /  04 estudos em tempo real';
 let last=performance.now(),lastUI=0;
 function tick(now){
  const dt=max(0,min(.65,(now-last)/1000));last=now;
  const scores=views.map(c=>{let b=c.getBoundingClientRect();return min(innerHeight,b.bottom)-max(0,b.top)});
  const i=scores.indexOf(max(...scores)),before=elapsed,changed=active!==i;
  if(i===3&&!paused&&scores[i]>0)elapsed+=dt;else if(i!==3)other+=dt;
  const audible=i===3&&scores[i]>0&&!paused&&!document.hidden;
  sound(audible,weatherAt(elapsed),before);
  if(i===3&&now-lastUI>100){show();lastUI=now}
  if(scores[i]>0&&(changed||!paused||i!==3))paint(i,i===3?elapsed:other);
  active=i;
  for(let j=0;j<4;j++)if(j!==i&&scores[j]>0&&!views[j].dataset.rendered)paint(j,j===3?elapsed:other);
  requestAnimationFrame(tick)
 }
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden&&ac){master.gain.cancelScheduledValues(ac.currentTime);master.gain.value=0}});
 requestAnimationFrame(tick)
}
function fail(e){$('#error').textContent='Falha gráfica: '+e+' · Tente abrir no Chrome ou Edge com aceleração gráfica.'}
window.addEventListener('error',e=>fail(e.message));main().catch(fail);
