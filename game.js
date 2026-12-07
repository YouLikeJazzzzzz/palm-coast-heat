'use strict';
// Palm Coast Heat: Cops & Robbers. See README.md for how the multiplayer works.
// ---- reused: setup+utils ----
// ================= setup =================
const FX={low:false};
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let VW=800,VH=600,DPR=1;
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
function resize(){DPR=FX.low?1:Math.min(2,window.devicePixelRatio||1);VW=window.innerWidth;VH=window.innerHeight;cv.width=VW*DPR;cv.height=VH*DPR;cv.style.width=VW+'px';cv.style.height=VH+'px';}
window.addEventListener('resize',resize);resize();

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hyp=Math.hypot;
function angDiff(a,b){let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}
let seed=90210;function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
const R=Math.random, ri=n=>Math.random()*n|0, pick=a=>a[Math.random()*a.length|0];
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=amt<0?0:255,p=Math.abs(amt);r=Math.round(r+(t-r)*p);g=Math.round(g+(t-g)*p);b=Math.round(b+(t-b)*p);return `rgb(${r},${g},${b})`}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function circ(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
// ---- reused: world+graph ----
// ================= world =================
const T=64,NB=20,W=NB*10,H=NB*10;
const ROAD=0,SW=1,BLD=2,PARK=3,SAND=4,WATER=5,LOT=6;
const map=new Uint8Array(W*H);
const buildings=[],blocks=[],zones=[];
const treeB=[];for(let i=0;i<NB*NB;i++)treeB.push([]);
const PAL=['#f7a8c4','#7fe0d6','#ffd27f','#c9a8ff','#ff9f80','#9fd8ff','#efeadb','#b5e48c','#ffb3a7','#a0f0c8'];
const PAL_DOWN=['#9fd8ff','#c9a8ff','#7fe0d6','#efeadb','#b8c4d6','#f7a8c4'];
const PAL_IND=['#9aa0a8','#b0a89a','#8f9aa3','#c2b8a3','#a3a8a0'];
const NEON=['#ff3df0','#00f0ff','#ffe600','#7cff4f','#ff6a00'];
const isDown=(bx,by)=>bx>=7&&bx<=12&&by>=6&&by<=11;
const isInd=(bx,by)=>bx>=14&&by>=13;
const isBay=(bx,by)=>bx>=15&&by>=1&&by<=5;
const isCanal=(bx,by)=>by===12&&bx>=3&&bx<=13;
for(let by=0;by<NB;by++)for(let bx=0;bx<NB;bx++){const r=rnd();let k,z='sub';
  if(bx===0){k='beach';z='beach'}
  else if(isBay(bx,by)){k='water';z='bay'}
  else if(isCanal(bx,by)){k='water';z='canal'}
  else if(isDown(bx,by)){z='down';k=r<0.07?'park':r<0.13?'lot':'tower'}
  else if(isInd(bx,by)){z='ind';k=r<0.05?'park':r<0.33?'lot':'ware'}
  else k=r<0.16?'park':r<0.26?'lot':'b';
  blocks[by*NB+bx]=k;zones[by*NB+bx]=z}
const SPECIAL={pd:[[2,1],[16,10],[8,16]],hosp:[[5,5],[13,8],[17,17],[3,17]],garage:[[6,2],[12,14]]};
for(const kind in SPECIAL)for(const[bx,by]of SPECIAL[kind])blocks[by*NB+bx]=kind;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const lx=x%10,ly=y%10,k=blocks[(y/10|0)*NB+(x/10|0)];let t;
  if(x<5)t=WATER;else if(x<9)t=SAND;
  else if(lx<2||ly<2)t=ROAD;
  else{const edge=lx===2||lx===9||ly===2||ly===9;t=edge?SW:k==='water'?WATER:k==='park'?PARK:k==='lot'?LOT:BLD}
  map[y*W+x]=t;
}
const tileAt=(px,py)=>{const x=Math.floor(px/T),y=Math.floor(py/T);if(x<0||y<0||x>=W||y>=H)return WATER;return map[y*W+x]};
const solid=(px,py)=>{const t=tileAt(px,py);return t===BLD||t===WATER};
const pedWalk=(px,py)=>{const t=tileAt(px,py);return t===SW||t===PARK||t===SAND||t===LOT};
const isSW=(px,py)=>tileAt(px,py)===SW;

function addBld(tx,ty,tw,th,kind,zone){
  const col=kind==='pd'?'#2d4f8a':kind==='hosp'?'#f2f2f2':kind==='garage'?'#7c818c':(zone==='down'?PAL_DOWN:zone==='ind'?PAL_IND:PAL)[rnd()*(zone==='down'?PAL_DOWN:zone==='ind'?PAL_IND:PAL).length|0];
  const hgt=kind?70:zone==='down'?130+rnd()*260:zone==='ind'?30+rnd()*40:28+rnd()*(rnd()<0.12?160:80);
  const b={x:tx*T+4,y:ty*T+4,w:tw*T-8,h:th*T-8,col,wall:shade(col,-0.32),wall2:shade(col,-0.5),rim:shade(col,-0.14),hgt,kind,
    floors:Math.max(1,Math.round(hgt/26)),neon:NEON[rnd()*NEON.length|0],ac:[],pad:hgt>200&&rnd()<0.6};
  const nac=rnd()*4|0;for(let i=0;i<nac;i++)b.ac.push([rnd()*(b.w-34)+10,rnd()*(b.h-30)+10]);
  buildings.push(b);
}
for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++){
  const k=blocks[by*NB+bx],z=zones[by*NB+bx],ox=bx*10+3,oy=by*10+3;
  if(k==='park'||k==='lot'||k==='water')continue;
  if(k==='pd'||k==='hosp'||k==='garage'){addBld(ox,oy,6,6,k,z);continue}
  const r=rnd();
  if(k==='tower'){if(r<0.5)addBld(ox,oy,6,6,null,z);else{addBld(ox,oy,3,6,null,z);addBld(ox+3,oy,3,6,null,z)}continue}
  if(k==='ware'){if(r<0.5)addBld(ox,oy,6,6,null,z);else{addBld(ox,oy,6,3,null,z);addBld(ox,oy+3,6,3,null,z)}continue}
  if(r<0.3)addBld(ox,oy,6,6,null,z);
  else if(r<0.5){addBld(ox,oy,3,6,null,z);addBld(ox+3,oy,3,6,null,z)}
  else if(r<0.68){addBld(ox,oy,6,3,null,z);addBld(ox,oy+3,6,3,null,z)}
  else{addBld(ox,oy,3,3,null,z);addBld(ox+3,oy,3,3,null,z);addBld(ox,oy+3,3,3,null,z);addBld(ox+3,oy+3,3,3,null,z)}
}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=map[y*W+x],r=rnd();
  if((t===SAND&&x>=6&&r<0.28)||(t===PARK&&r<0.3)||(t===SW&&x>9&&r<0.035))treeB[(y/10|0)*NB+(x/10|0)].push({x:(x+0.2+rnd()*0.6)*T,y:(y+0.2+rnd()*0.6)*T,s:0.8+rnd()*0.5,r:rnd()*6});
}
const door=(bx,by)=>({x:(bx*10+5.5)*T,y:(by*10+9.5)*T});
const HOSPS=SPECIAL.hosp.map(b=>door(b[0],b[1])),PDS=SPECIAL.pd.map(b=>door(b[0],b[1])),GARAGES=SPECIAL.garage.map(b=>door(b[0],b[1]));
const nearest=(list,x,y)=>{let b=list[0],bd=1e18;for(const p of list){const d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;b=p}}return b};
const POIS={get garage(){const P=pPos();return nearest(GARAGES,P.x,P.y)}};
const AREA_NAMES=[['Coral Heights','Pelican Point','Flamingo Flats','Bayview'],['Palmetto Gardens','Neon Row','Vista Mar','Marina Isle'],['Sunset Hills','Ocean Terrace','Gulfside','Coquina Keys'],['Old Harbor','Mangrove Flats','Rail Yards','Dockside']];
function areaName(x,y){const bx=Math.floor(x/T/10),by=Math.floor(y/T/10);if(x/T<10)return'Saltwater Beach';if(isBay(bx,by))return'Biscayne Blue Bay';if(isCanal(bx,by))return'Grand Canal';if(isDown(bx,by))return'Downtown Solara';if(isInd(bx,by))return'Rail Yards';return AREA_NAMES[clamp(by/5|0,0,3)][clamp(bx/5|0,0,3)]}

// ================= road graph =================
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
const NC=(gi,gj)=>({x:(gi*10+1)*T,y:(gj*10+1)*T});
const validNode=(gi,gj)=>gi>=1&&gi<=NB-1&&gj>=0&&gj<=NB-1;
const nodeNear=(x,y)=>({gi:clamp(Math.round((x/T-1)/10),1,NB-1),gj:clamp(Math.round((y/T-1)/10),0,NB-1)});
function lanePoint(gi,gj,d,e){
  const n=NC(gi,gj),D=DIRS[d],E=DIRS[e];
  if(d===e||(d+2)%4===e)return{x:n.x-D[1]*T/2,y:n.y+D[0]*T/2};
  if(D[0]!==0)return{x:n.x-E[1]*T/2,y:n.y+D[0]*T/2};
  return{x:n.x-D[1]*T/2,y:n.y+E[0]*T/2};
}
function chooseDir(gi,gj,dir,tx,ty){
  const opts=[];for(let e=0;e<4;e++){if(e===(dir+2)%4)continue;if(validNode(gi+DIRS[e][0],gj+DIRS[e][1]))opts.push(e)}
  if(!opts.length)return(dir+2)%4;
  if(tx!==undefined){let best=opts[0],bd=1e9;for(const e of opts){const n=NC(gi+DIRS[e][0],gj+DIRS[e][1]);const d=hyp(n.x-tx,n.y-ty)+R()*220;if(d<bd){bd=d;best=e}}return best}
  if(opts.includes(dir)&&R()<0.5)return dir;
  return pick(opts);
}

// ---- reused: models ----
const MODELS=[
  {n:'Vesper Coupe',max:10.5,L:52,W:25,cols:['#e63946','#f1faee','#457b9d','#1d3557','#ffb703']},
  {n:'Marlin GT',max:12.8,L:56,W:26,sport:1,cols:['#ff006e','#3a86ff','#fb5607','#111111']},
  {n:'Tortuga Van',max:8.6,L:62,W:30,van:1,cols:['#f4f1de','#81b29a','#e07a5f','#3d405b']},
  {n:'Breeze Cab',max:10,L:54,W:26,taxi:1,cols:['#ffd60a']},
  {n:'Gator Pickup',max:9.6,L:58,W:27,pick:1,cols:['#6a994e','#bc4749','#386641','#a68a64']},
  {n:'Solara PD Interceptor',max:10.4,L:56,W:26,cop:1,cols:['#f5f5f5']},
];
const RADIO=['SUNSET FM 98.7','BASS COAST 104.1','LA PALMA 91.3','TALK SOLARA AM','RETROWAVE 88.8','GULF STREAM JAZZ'];
let cid=0;
function makeCar(mi,x,y,a,col){const m=MODELS[mi];const c={id:++cid,x,y,a,spd:0,vx:0,vy:0,m:mi,L:m.L,Wd:m.W,max:m.max,col:col||pick(m.cols),hp:100,ai:null,cop:!!m.cop,dead:0,wreck:0,stuck:0,rev:0,fireCd:60,gi:0,gj:0,dir:0,ndir:0,mode:'graph',parked:false,lastPH:-9999,blockT:0,cruise:2.3+R()*1.2};c.roof=shade(c.col.length===7?c.col:'#888888',0.22);return c}
// ---- reused: helpers ----
function pPos(){return player.car?player.car:player}
function pSpeed(){return player.car?hyp(player.car.vx,player.car.vy):0}
function viewR(){return hyp(VW,VH)/2/cam.z}
function los(x0,y0,x1,y1){const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/24);for(let i=1;i<n;i++){const t=i/n;if(solid(x0+(x1-x0)*t,y0+(y1-y0)*t))return false}return true}
function randSpot(fn,minD,maxD,ox,oy){for(let i=0;i<220;i++){const a=R()*6.283,d=minD+R()*(maxD-minD);let x=ox+Math.cos(a)*d,y=oy+Math.sin(a)*d;x=(Math.floor(x/T)+0.5)*T;y=(Math.floor(y/T)+0.5)*T;if(x>0&&y>0&&x<W*T&&y<H*T&&fn(x,y))return{x,y}}return null}
// ---- reused: audio ----
// ================= audio =================
let AC=null,mGain,engO,engG,engF,sirO,sirG,nbuf;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();mGain=AC.createGain();mGain.gain.value=muted?0:0.45;mGain.connect(AC.destination);
  engO=AC.createOscillator();engO.type='sawtooth';engF=AC.createBiquadFilter();engF.type='lowpass';engF.frequency.value=380;engG=AC.createGain();engG.gain.value=0;engO.connect(engF);engF.connect(engG);engG.connect(mGain);engO.start();
  sirO=AC.createOscillator();sirO.type='triangle';sirG=AC.createGain();sirG.gain.value=0;sirO.connect(sirG);sirG.connect(mGain);sirO.start();
  nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null}}
function noise(dur,vol,freq){if(!AC)return;try{const s=AC.createBufferSource();s.buffer=nbuf;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;const g=AC.createGain();const t=AC.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(f);f.connect(g);g.connect(mGain);s.start(t);s.stop(t+dur+0.05)}catch(e){}}
function tone(fr,dur,type,vol){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.value=fr;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(g);g.connect(mGain);o.start(t);o.stop(t+dur+0.05)}catch(e){}}
function horn(){tone(392,0.35,'square',0.07);tone(494,0.35,'square',0.05)}
function chaching(){tone(1318,0.12,'square',0.05);setTimeout(()=>tone(1760,0.25,'square',0.05),90)}
// ---- reused: particles ----
// ================= particles =================
function part(x,y,vx,vy,life,r,col,kind){if(parts.length>700)return;parts.push({x,y,vx,vy,life,max:life,r,col,kind})}
function sparks(x,y,n){for(let i=0;i<n;i++)part(x,y,(R()-.5)*7,(R()-.5)*7,12+R()*12,2,'#ffd166','spark')}
// ---- reused: spawnCiv ----
// ================= spawning =================
function spawnCiv(){
  const P=pPos(),vr=viewR();
  const nn=nodeNear(P.x,P.y);
  for(let i=0;i<30;i++){const gi=clamp(nn.gi+ri(11)-5,1,NB-1),gj=clamp(nn.gj+ri(11)-5,0,NB-1);const d=ri(4),D=DIRS[d];const ng=gi+D[0],nj=gj+D[1];if(!validNode(ng,nj))continue;
    const p=lanePoint(gi,gj,d,d);const f=T*(2+R()*6);const x=p.x+D[0]*f,y=p.y+D[1]*f;const dd=hyp(x-P.x,y-P.y);if(dd<vr+60||dd>vr+800)continue;
    let tooClose=false;for(const c of cars)if(Math.abs(c.x-x)<80&&Math.abs(c.y-y)<80){tooClose=true;break}if(tooClose)continue;
    const c=makeCar(ri(5),x,y,Math.atan2(D[1],D[0]));c.ai='civ';c.gi=ng;c.gj=nj;c.dir=d;c.ndir=chooseDir(ng,nj,d);c.spd=c.cruise;cars.push(c);return}
}
// ---- reused: peds ----
const SHIRTS=['#e63946','#2a9d8f','#e9c46a','#f4a261','#8338ec','#06d6a0','#ffffff','#118ab2','#ff70a6','#3d405b'];
const SKINS=['#f1c27d','#c68642','#8d5524','#ffdbac','#e0ac69'];const HAIR=['#2b1a10','#111','#6b4226','#d4a85a','#9e9e9e','#b5442c'];
function makePed(x,y){return{x,y,a:R()*6.283,spd:0.7+R()*0.5,shirt:pick(SHIRTS),skin:pick(SKINS),hair:pick(HAIR),t:ri(120),flee:0,fx:0,fy:0,dead:0,ph:R()*6}}
function spawnPed(){const P=pPos(),vr=viewR();const s=randSpot(pedWalk,vr+30,vr+500,P.x,P.y);if(s)peds.push(makePed(s.x+(R()-.5)*30,s.y+(R()-.5)*30))}
// ---- reused: cars ----
// ================= cars =================
function carHits(c,x,y){const ca=Math.cos(c.a),sa=Math.sin(c.a),hl=c.L/2-2,hw=c.Wd/2-2;
  for(const[lx,ly]of[[hl,hw],[hl,-hw],[-hl,hw],[-hl,-hw],[hl,0],[-hl,0],[0,hw],[0,-hw]])if(solid(x+ca*lx-sa*ly,y+sa*lx+ca*ly))return true;return false}
function moveCar(c,dt){
  const nx=c.x+c.vx*dt,ny=c.y+c.vy*dt;
  if(!carHits(c,nx,ny)){c.x=nx;c.y=ny;return false}
  const sp=hyp(c.vx,c.vy);let slid=false;
  if(!carHits(c,nx,c.y)){c.x=nx;c.vy*=c.easy?0:-0.25;slid=true}else if(!carHits(c,c.x,ny)){c.y=ny;c.vx*=c.easy?0:-0.25;slid=true}else{c.vx*=-0.3;c.vy*=-0.3;
    if(carHits(c,c.x,c.y)){for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!carHits(c,c.x+Math.cos(a)*6,c.y+Math.sin(a)*6)){c.x+=Math.cos(a)*6;c.y+=Math.sin(a)*6;break}}}}
  if(c.easy&&slid){
    // glancing hit: turn the nose along the wall and keep most of the speed
    const va=Math.atan2(c.vy,c.vx),oa=c.a,flip=Math.cos(angDiff(c.a,va))<0?Math.PI:0;
    c.a+=angDiff(c.a,va+flip)*0.35;if(carHits(c,c.x,c.y))c.a=oa;
    const keep=Math.abs(Math.cos(angDiff(oa,va+flip)));c.spd*=0.55+0.4*keep;
  }else c.spd*=0.35;
  const dmgAt=c.easy?(slid?8:6):4.5;
  if(sp>dmgAt){c.hp-=(sp-dmgAt)*(c.easy?(slid?1.2:3):4);sparks(c.x+Math.cos(c.a)*c.L/2,c.y+Math.sin(c.a)*c.L/2,6);if(c===player.car){cam.shake+=sp*0.8;noise(0.2,0.4,600)}}
  return true;
}
function drive(c,th,st,hb,dt,turn){
  turn=turn||0.055;
  if(th>0)c.spd+=(c.spd<0?0.5:(c.easy?0.24:0.2)*(c.max/10))*th*dt;
  else if(th<0)c.spd+=(c.spd>0?(c.easy?-0.55:-0.38):-0.14)*(-th)*dt;
  else c.spd*=Math.pow(0.975,dt);
  if(hb)c.spd*=Math.pow(0.965,dt);
  if(c.dead)c.spd*=Math.pow(0.9,dt);
  c.spd=clamp(c.spd,-3.5,c.max*(c.hp<25?0.6:1));
  const sf=clamp(Math.abs(c.spd)/2.5,0,1)*(c.spd<0?-1:1);
  c.a+=st*turn*sf*dt*(hb?1.5:1);
  if(c.easy){
    // lift off the gas a little when cornering hard at speed, so turns don't run wide
    if(st!==0&&!hb&&c.spd>8)c.spd*=Math.pow(0.992,dt);
    // straighten out along the street when you let go of the wheel
    if(st===0&&!hb&&Math.abs(c.spd)>1.5){const card=Math.round(c.a/(Math.PI/2))*(Math.PI/2),df=angDiff(c.a,card);if(Math.abs(df)<0.4)c.a+=df*Math.min(1,0.14*dt)}
  }
  const hx=Math.cos(c.a),hy=Math.sin(c.a);
  const g=1-Math.pow(1-(hb?0.05:(c.easy?0.34:0.24)),dt);
  c.vx+=(hx*c.spd-c.vx)*g;c.vy+=(hy*c.spd-c.vy)*g;
  const slip=Math.abs(-c.vx*hy+c.vy*hx);
  c.skid=slip>1.8||(hb&&Math.abs(c.spd)>3);
  moveCar(c,dt);
}
function skidMark(c){
  if(!c.skid){c.lsk=null;return}
  const ca=Math.cos(c.a),sa=Math.sin(c.a),bx=-c.L*0.32,w=c.Wd*0.38;
  const p1={x:c.x+ca*bx-sa*w,y:c.y+sa*bx+ca*w},p2={x:c.x+ca*bx+sa*w,y:c.y+sa*bx-ca*w};
  if(c.lsk){skids.push({a:c.lsk[0],b:p1,life:900},{a:c.lsk[1],b:p2,life:900});if(skids.length>800)skids.splice(0,2)}
  c.lsk=[p1,p2];
}
function blocked(c){
  const hx=Math.cos(c.a),hy=Math.sin(c.a);
  for(const o of cars){if(o===c)continue;const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)>90||Math.abs(dy)>90)continue;
    const f=dx*hx+dy*hy,s=Math.abs(-dx*hy+dy*hx);if(f>0&&f<78&&s<26){const same=Math.cos(o.a)*hx+Math.sin(o.a)*hy;if(same>0.3||hyp(o.vx,o.vy)<0.6||o.dead)return true}}
  for(const o of (typeof myCar!=='undefined'&&myCar?[myCar,...rcars]:rcars)){const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)>90||Math.abs(dy)>90)continue;const f=dx*hx+dy*hy,s=Math.abs(-dx*hy+dy*hx);if(f>0&&f<78&&s<28)return true}
  return false;
}
function civUpdate(c,dt){
  const tp=lanePoint(c.gi,c.gj,c.dir,c.ndir);const dx=tp.x-c.x,dy=tp.y-c.y,dd=hyp(dx,dy);
  let want=c.cruise;
  if(blocked(c)){c.blockT+=dt;if(c.blockT<240)want=0;else if(c.blockT>300)c.blockT=0;if(c.blockT>100&&c.blockT<102&&R()<0.3)horn()}else c.blockT=0;
  c.spd+=(want-c.spd)*0.12*dt;if(c.spd<0.02)c.spd=0;
  if(dd<=c.spd*dt+1.5){c.x=tp.x;c.y=tp.y;c.dir=c.ndir;c.gi+=DIRS[c.dir][0];c.gj+=DIRS[c.dir][1];c.ndir=chooseDir(c.gi,c.gj,c.dir)}
  else{const tx=c.vx,ty=c.vy;c.vx=dx/dd*c.spd;c.vy=dy/dd*c.spd;c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=angDiff(c.a,Math.atan2(dy,dx))*Math.min(1,0.22*dt)}
}
// ---- reused: draw ----
// ================= drawing =================
function nightLevel(){const h=gameMin/60;const c=Math.cos(h/24*Math.PI*2)*0.5+0.5;return clamp((c-0.3)/0.45,0,1)}
function sunsetLevel(){const h=gameMin/60;return Math.max(0,1-Math.abs(h-18.5)/1.8,1-Math.abs(h-6)/1.5)}
function drawGround(x0,y0,x1,y1){
  ctx.fillStyle='#1d8fbf';ctx.fillRect(x0,y0,x1-x0,y1-y0);
  const tx0=Math.max(0,Math.floor(x0/T)),ty0=Math.max(0,Math.floor(y0/T)),tx1=Math.min(W-1,Math.floor(x1/T)),ty1=Math.min(H-1,Math.floor(y1/T));
  const time=frame*0.02;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const t=map[ty*W+tx],x=tx*T,y=ty*T,lx=tx%10,ly=ty%10;
    if(t===WATER){ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=2;ctx.beginPath();const o=Math.sin(time+tx*0.7+ty*0.3)*8;ctx.moveTo(x+10+o,y+20);ctx.quadraticCurveTo(x+22+o,y+14,x+34+o,y+20);ctx.moveTo(x+30-o,y+48);ctx.quadraticCurveTo(x+42-o,y+42,x+54-o,y+48);ctx.stroke();continue}
    if(t===ROAD){ctx.fillStyle='#3b3b45';ctx.fillRect(x,y,T+.5,T+.5);
      ctx.fillStyle='rgba(255,214,90,.85)';
      if(ly===0&&lx>=2)ctx.fillRect(x+10,y+T-2,30,4);
      if(lx===0&&ly>=2)ctx.fillRect(x+T-2,y+10,4,30);
      ctx.fillStyle='rgba(255,255,255,.75)';
      if(ly<2&&(lx===2||lx===9))for(let i=0;i<4;i++)ctx.fillRect(x+(lx===2?6:44),y+4+i*16,14,9);
      if(lx<2&&(ly===2||ly===9))for(let i=0;i<4;i++)ctx.fillRect(x+4+i*16,y+(ly===2?6:44),9,14);
      continue}
    if(t===SW){ctx.fillStyle='#cfc6b6';ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='#bdb4a3';ctx.fillRect(x,y,T,2);ctx.fillRect(x,y,2,T);ctx.fillRect(x+T/2,y,1,T);continue}
    if(t===SAND){ctx.fillStyle=tx===5?'#e9cf8f':'#f2dca2';ctx.fillRect(x,y,T+.5,T+.5);if(tx===5){ctx.fillStyle='rgba(255,255,255,.7)';const o=Math.sin(time*2+ty)*4;ctx.fillRect(x-4+o,y,6,T)}continue}
    if(t===PARK){ctx.fillStyle=(tx+ty)%2?'#5cae52':'#62b558';ctx.fillRect(x,y,T+.5,T+.5);continue}
    if(t===LOT){ctx.fillStyle='#50505a';ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='rgba(255,255,255,.6)';if(ly===4||ly===7){ctx.fillRect(x,y+(ly===4?0:24),2,40)}continue}
    if(t===BLD){ctx.fillStyle='#8e8778';ctx.fillRect(x,y,T+.5,T+.5)}
  }
  // curbs along roads
}
function drawBuildingShadows(list){ctx.fillStyle='rgba(0,0,0,.22)';for(const b of list){const s=b.hgt*0.12;ctx.beginPath();ctx.moveTo(b.x+b.w,b.y);ctx.lineTo(b.x+b.w+s,b.y+s);ctx.lineTo(b.x+b.w+s,b.y+b.h+s);ctx.lineTo(b.x+s,b.y+b.h+s);ctx.lineTo(b.x,b.y+b.h);ctx.lineTo(b.x+b.w,b.y+b.h);ctx.fill()}}
function quad(a,b,c,d,e,f,g,h){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineTo(e,f);ctx.lineTo(g,h);ctx.closePath();ctx.fill()}
function drawBuilding(b,night){
  const k=b.hgt*0.0006,cx=b.x+b.w/2,cy=b.y+b.h/2,ox=(cx-cam.x)*k,oy=(cy-cam.y)*k;
  const x0=b.x,y0=b.y,x1=b.x+b.w,y1=b.y+b.h;
  ctx.fillStyle=b.wall;
  if(ox>0)quad(x0,y0,x0+ox,y0+oy,x0+ox,y1+oy,x0,y1);else quad(x1,y0,x1+ox,y0+oy,x1+ox,y1+oy,x1,y1);
  ctx.fillStyle=b.wall2;
  if(oy>0)quad(x0,y0,x1,y0,x1+ox,y0+oy,x0+ox,y0+oy);else quad(x0,y1,x1,y1,x1+ox,y1+oy,x0+ox,y1+oy);
  // floor lines / windows
  if(b.floors>1&&(Math.abs(ox)>6||Math.abs(oy)>6)){
    ctx.strokeStyle=night>0.3?`rgba(255,226,140,${0.25+night*0.45})`:'rgba(0,0,0,.18)';ctx.lineWidth=2;ctx.beginPath();
    for(let f=1;f<=b.floors;f++){const t=f/(b.floors+1);const ex=ox>0?x0:x1,ey=oy>0?y0:y1;
      ctx.moveTo(ex+ox*t,y0+oy*t+3);ctx.lineTo(ex+ox*t,y1+oy*t-3);ctx.moveTo(x0+ox*t+3,ey+oy*t);ctx.lineTo(x1+ox*t-3,ey+oy*t)}
    ctx.stroke()}
  const rx=x0+ox,ry=y0+oy;
  ctx.fillStyle=b.rim;ctx.fillRect(rx,ry,b.w,b.h);ctx.fillStyle=b.col;ctx.fillRect(rx+5,ry+5,b.w-10,b.h-10);
  for(const[a,c]of b.ac){ctx.fillStyle='#9aa0a6';ctx.fillRect(rx+a,ry+c,18,14);ctx.fillStyle='#6c7177';circ(rx+a+9,ry+c+7,4)}
  if(b.pad){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(rx+b.w/2,ry+b.h/2,26,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='bold 26px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('H',rx+b.w/2,ry+b.h/2+1)}
  if(b.kind){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='32px Bungee,Impact,sans-serif';
    if(b.kind==='pd'){ctx.fillStyle='#fff';ctx.fillText('SOLARA PD',rx+b.w/2,ry+b.h/2)}
    if(b.kind==='hosp'){ctx.fillStyle='#e63946';ctx.fillRect(rx+b.w/2-14,ry+b.h/2-48,28,96);ctx.fillRect(rx+b.w/2-48,ry+b.h/2-14,96,28)}
    if(b.kind==='garage'){ctx.fillStyle='#ffd166';ctx.fillText('DOCKSIDE',rx+b.w/2,ry+b.h/2-20);ctx.fillText('GARAGE',rx+b.w/2,ry+b.h/2+20)}}
  if(night>0.2){ctx.strokeStyle=b.neon;ctx.globalAlpha=night*0.9;ctx.lineWidth=3;ctx.shadowColor=b.neon;ctx.shadowBlur=FX.low?0:14;ctx.strokeRect(rx+3,ry+3,b.w-6,b.h-6);ctx.shadowBlur=0;ctx.globalAlpha=1}
}
function drawTree(t){
  if(FX.low){ctx.fillStyle='#35984d';circ(t.x,t.y,16*t.s);return}
  const k=0.03*t.s,ox=(t.x-cam.x)*k,oy=(t.y-cam.y)*k;
  ctx.strokeStyle='#7a5a3a';ctx.lineWidth=5*t.s;ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(t.x+ox,t.y+oy);ctx.stroke();
  const cx=t.x+ox,cy=t.y+oy;
  ctx.fillStyle='rgba(0,0,0,.18)';circ(t.x+10,t.y+10,20*t.s);
  for(let i=0;i<7;i++){const a=t.r+i*0.9+Math.sin(frame*0.02+t.r)*0.05;ctx.fillStyle=i%2?'#2f8f46':'#3fa857';ctx.save();ctx.translate(cx,cy);ctx.rotate(a);ctx.beginPath();ctx.ellipse(13*t.s,0,15*t.s,5.5*t.s,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  ctx.fillStyle='#6b4f2a';circ(cx,cy,4*t.s);
}
function drawCar(c){
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
  const L=c.L,w=c.Wd,m=MODELS[c.m];
  ctx.fillStyle='rgba(0,0,0,.35)';rr(-L/2+3,-w/2+5,L,w,8);ctx.fill();
  ctx.fillStyle='#111';for(const sx of[L*0.3,-L*0.3])for(const sy of[-w/2-1,w/2-5])ctx.fillRect(sx-6,sy,12,6);
  ctx.fillStyle=c.dead?'#2a2a2a':c.col;rr(-L/2,-w/2,L,w,8);ctx.fill();
  if(!c.dead){
    if(c.cop){ctx.fillStyle='#14213d';ctx.fillRect(L*0.22,-w/2+1,L*0.27,w-2);ctx.fillRect(-L/2+2,-w/2+1,L*0.16,w-2)}
    if(m.sport){ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(-L/2+2,-3,L-4,2);ctx.fillRect(-L/2+2,2,L-4,2)}
    ctx.fillStyle='rgba(18,28,48,.9)';
    if(m.pick){rr(L*0.02,-w/2+3,L*0.14,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L*0.12,-w/2+3,L*0.16,w-6,3);ctx.fill();ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-L/2+3,-w/2+4,L*0.33,w-8)}
    else if(m.van){rr(L*0.24,-w/2+3,L*0.12,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L/2+3,-w/2+3,L*0.72,w-6,3);ctx.fill()}
    else{rr(L*0.06,-w/2+3,L*0.16,w-6,3);ctx.fill();rr(-L*0.34,-w/2+3,L*0.11,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L*0.22,-w/2+3,L*0.28,w-6,3);ctx.fill()}
    if(m.taxi){ctx.fillStyle='#222';ctx.fillRect(-L*0.1,-4,8,8)}
    if(c.cop){const f=(frame>>3)%2;ctx.fillStyle=f?'#ff2d55':'#550011';ctx.fillRect(-4,-w/2+3,7,(w-6)/2);ctx.fillStyle=f?'#001a55':'#2d7dff';ctx.fillRect(-4,0,7,(w-6)/2)}
    ctx.fillStyle='#fff7c2';ctx.fillRect(L/2-3,-w/2+3,3,6);ctx.fillRect(L/2-3,w/2-9,3,6);
    ctx.fillStyle=c.spd<0||(c===player.car&&K('KeyS'))?'#ff4d6d':'#b0001e';ctx.fillRect(-L/2,-w/2+3,2,6);ctx.fillRect(-L/2,w/2-9,2,6);
    if(c.mis){ctx.strokeStyle=`rgba(255,209,102,${0.5+Math.sin(frame*0.15)*0.5})`;ctx.lineWidth=3;rr(-L/2-5,-w/2-5,L+10,w+10,10);ctx.stroke()}
  }else{ctx.fillStyle='#111';rr(-L*0.25,-w/2+3,L*0.4,w-6,3);ctx.fill()}
  ctx.restore();
}
function drawPed(p,isPlayer){
  ctx.save();ctx.translate(p.x,p.y);
  if(p.dead){ctx.rotate(p.a);ctx.fillStyle=p.shirt;ctx.beginPath();ctx.ellipse(0,0,12,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.skin;circ(13,0,5);ctx.restore();
    if(p.dead>500){for(let i=0;i<3;i++){const a=frame*0.12+i*2.09;ctx.fillStyle='#ffd60a';circ(p.x+Math.cos(a)*12,p.y-10+Math.sin(a)*4,2.5)}}return}
  ctx.fillStyle='rgba(0,0,0,.25)';circ(3,4,9);
  ctx.rotate(p.a);
  const sw=Math.sin(p.ph)*5;ctx.fillStyle='#222';circ(sw,-4,2.6);circ(-sw,4,2.6);
  ctx.fillStyle=p.shirt;ctx.beginPath();ctx.ellipse(0,0,6.5,9.5,0,0,Math.PI*2);ctx.fill();
  if(isPlayer){ctx.fillStyle='#333';ctx.fillRect(4,3,12,3.5);ctx.fillStyle=p.skin;circ(5,5,2.5)}
  ctx.fillStyle=p.skin;circ(1.5,0,5);ctx.fillStyle=p.hair;ctx.beginPath();ctx.arc(0.5,0,5,Math.PI*0.5,Math.PI*1.5);ctx.fill();
  if(isPlayer){ctx.fillStyle='#111';ctx.fillRect(4,-3,2,6)}
  ctx.restore();
}
const PLAYER_LOOK={shirt:'#ff4fa3',skin:'#d9a066',hair:'#1b1b1b'};
function drawMarker(x,y,col,label){
  const p=Math.sin(frame*0.1)*0.5+0.5;
  ctx.fillStyle=col;ctx.globalAlpha=0.25+p*0.15;circ(x,y,30+p*6);ctx.globalAlpha=1;
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.stroke();
  const g=ctx.createLinearGradient(x,y-160,x,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,col);ctx.fillStyle=g;ctx.globalAlpha=0.45;ctx.fillRect(x-9,y-160,18,160);ctx.globalAlpha=1;
  if(label){ctx.fillStyle='#fff';ctx.font='22px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y-2-p*4)}
}
function star(x,y,r,fill){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr2=i%2?r*0.45:r;ctx.lineTo(x+Math.cos(a)*rr2,y+Math.sin(a)*rr2)}ctx.closePath();if(fill)ctx.fill();ctx.stroke()}

// minimap prerender
const MS=3;const mm=document.createElement('canvas');mm.width=W*MS;mm.height=H*MS;{const m=mm.getContext('2d');
  const C=[[74,74,85],[154,148,136],[217,207,192],[79,158,74],[232,207,143],[27,127,176],[90,90,100]];
  const im=m.createImageData(W*MS,H*MS),d=im.data;
  C[5]=[64,178,222];const ZB={down:[148,158,200],ind:[176,156,128]};
  for(let y=0;y<H*MS;y++)for(let x=0;x<W*MS;x++){const tx=(x/MS)|0,ty=(y/MS)|0,t=map[ty*W+tx];let c=C[t];if(t===BLD){const z=zones[((ty/10)|0)*NB+((tx/10)|0)];if(ZB[z])c=ZB[z]}const o=(y*W*MS+x)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255}
  m.putImageData(im,0,0);
  const mark=(list,col)=>{m.fillStyle=col;for(const[bx,by]of list)m.fillRect((bx*10+3)*MS,(by*10+3)*MS,6*MS,6*MS)};
  mark(SPECIAL.pd,'#1f2f8f');mark(SPECIAL.hosp,'#e63946');mark(SPECIAL.garage,'#ffd166')}
// =====================================================================
//  PALM COAST HEAT: COPS & ROBBERS  (multiplayer, host-run over WebRTC)
// =====================================================================
const VERSION='1.0';
const FPS=60;
// ---------------- tuning ----------------
const TUNE={
  copMax:12.2, robMax:12.8, lootSlow:0.92,           // top speeds (px/frame); loot makes robbers 8% slower
  boostMul:1.55, boostAcc:2.2, boostDrain:0.4,        // boost: x1.55 top speed, drains in 2.5 s
  regenCop:0.15, regenRob:0.12, regenLoot:0.08,       // boost refill per second
  arrestR:78, arrestT:1.15,                           // cuffing: stay within 78px for ~1.15 s
  jailT:20, ghostT:4, jailR:150,                      // jail sentence, spawn protection, jailbreak radius
  zoneR:150, zoneMove:120, pickupR:60,                // delivery zone radius, seconds between moves
  lootActive:5, revealR:900,                          // loot bags on map, cops see empty-handed robbers within this
};
// ---------------- shared state ----------------
let mode='menu';                // menu | lobby | play | end
let frame=0,muted=false,paused=false,mapOpen=false,showBoard=false;
let gameMin=15*60;
const player={x:0,y:0,a:0,car:null};
let cars=[],peds=[],parts=[],skids=[];
const cam={x:60*T,y:100*T,z:1,shake:0};
let feed=[],bigMsg=null;
const me={id:null,name:'',team:'rob'};
let myCar=null,boost=1,boosting=false,boostLock=false;
let jailedLocal=false,ghostLocalUntil=0;
let roster=[];                  // [{id,name,team,bot}]
let G=null;                     // latest match view (from host)
const remote=new Map();         // id -> {buf:[],car:{...render car}}
let rcars=[];                   // remote render cars this frame (for collisions/traffic)
let settings={len:360,bots:0};
let endInfo=null;
function nowS(){return performance.now()/1000}
function say(text,col){feed.unshift({text,col:col||'#fff',t:300});if(feed.length>5)feed.pop()}
function big(text,sub,col){bigMsg={text,sub:sub||'',t:200,col:col||'#ff4fa3'}}
function teamOf(id){const r=roster.find(p=>p.id===id);return r?r.team:null}
function nameOf(id){const r=roster.find(p=>p.id===id);return r?r.name:'?'}

// ---------------- map points ----------------
const JAIL=PDS[1];                                    // the central police station holds the jail
const HIDEOUT={x:7*T,y:100*T};                        // robbers start on Saltwater Beach
const ZONE_SPOTS=[];                                  // parking lots far from the beach work as drop-off zones
for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++){if(blocks[by*NB+bx]!=='lot')continue;const p={x:(bx*10+5.5)*T,y:(by*10+5.5)*T};if(hyp(p.x-HIDEOUT.x,p.y-HIDEOUT.y)>2600&&hyp(p.x-JAIL.x,p.y-JAIL.y)>1500)ZONE_SPOTS.push(p)}
for(const g of GARAGES)ZONE_SPOTS.push({x:g.x,y:g.y});
const LOOT_SPOTS=[];                                  // sidewalks in front of shops
for(let y=0;y<H;y++)for(let x=10;x<W;x++){if(map[y*W+x]!==SW)continue;const lx=x%10,ly=y%10;if((lx===5&&(ly===2||ly===9))||(ly===5&&(lx===2||lx===9))){const bk=blocks[((y/10)|0)*NB+((x/10)|0)];if(bk==='b'||bk==='tower'||bk==='ware')LOOT_SPOTS.push({x:(x+0.5)*T,y:(y+0.5)*T})}}
function copSpawn(i){const p=PDS[i%PDS.length];return{x:p.x+((i/PDS.length|0)%3-1)*90,y:p.y+1.2*T,a:0}}
function robSpawn(i){return{x:HIDEOUT.x,y:HIDEOUT.y+(i%6-2.5)*120,a:-Math.PI/2}}
function jailSpot(i){return{x:JAIL.x+((i%4)-1.5)*70,y:JAIL.y+1.2*T,a:0}}

// ---------------- my car ----------------
const ROB_COLS=['#ff4fa3','#ff7b00','#9b5cff','#22e07a','#ffd60a','#ff3b3b'];
function colorFor(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))|0;return ROB_COLS[Math.abs(h)%ROB_COLS.length]}
function makeTeamCar(team,id,x,y,a){
  const c=team==='cop'?makeCar(5,x,y,a):makeCar(1,x,y,a,colorFor(id));
  c.cop=team==='cop';c.max=team==='cop'?TUNE.copMax:TUNE.robMax;c.easy=true;c.hp=1e9;c.roof=shade(c.col,0.22);return c}
function placeMe(p){
  myCar=makeTeamCar(me.team,me.id,p.x,p.y,p.a||0);player.car=myCar;player.x=p.x;player.y=p.y;
  cam.x=p.x;cam.y=p.y;boost=1;
}

// =====================================================================
//  NETWORK  (PeerJS: free public broker, data goes browser-to-browser)
// =====================================================================
const NET={peer:null,isHost:false,offline:false,code:null,conns:new Map(),uconns:new Map(),relayConns:new Map(),relayClis:null,relayReady:false,hostWaiting:false,
  via:'direct',joinDone:false,directOpen:false,relayTried:false,relayFailed:false,directTimer:null,hostConn:null,hostU:null,joinTimer:null,lastSt:0,
  ping:0,lastHostMsg:0,lastPing:0,hostOff:clockSync(),snapTs:0};
// Two channels per player: a reliable one for things that must arrive (joins, arrests, start/end),
// and a "fast" one for car positions, where a lost packet is simply skipped instead of holding up the rest.
function clockSync(){return{off:null,s:[]}}
function syncSample(o,srcT){const d=nowS()-srcT;o.s.push(d);if(o.s.length>40)o.s.shift();let m=1e9;for(const v of o.s)if(v<m)m=v;o.off=m}
function srcNow(o){return o.off===null?0:nowS()-o.off}
const PREFIX='pch-cnr-';
function genCode(){const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=A[Math.random()*A.length|0];return s}
function netAvailable(){return typeof Peer!=='undefined'}
function sendHost(msg){if(NET.hostConn&&NET.hostConn.open)try{NET.hostConn.send(msg)}catch(e){}}
function sendHostFast(msg){const u=NET.hostU;if(u&&u.open){try{u.send(msg);return}catch(e){}}sendHost(msg)}
function broadcast(msg){for(const[,c]of NET.conns)if(c.conn.open)try{c.conn.send(msg)}catch(e){}}
function broadcastFast(msg,relayToo){
  const shared=new Set();
  for(const[k,c]of NET.conns){
    if(c.conn.relay){if(c.conn.open)shared.add(c.conn.cli);continue}
    const u=NET.uconns.get(k);if(u&&u.open){try{u.send(msg);continue}catch(e){}}if(c.conn.open)try{c.conn.send(msg)}catch(e){}}
  // everyone on the relay reads the same snapshot from one shared topic (fewer messages = no throttling)
  if(relayToo){const txt=JSON.stringify({f:'H',d:msg});for(const cli of shared)try{cli.publish(relayTopic(NET.code)+'/all',txt)}catch(e){}}
}
function sendTo(id,msg){for(const[,c]of NET.conns)if(c.id===id&&c.conn.open)try{c.conn.send(msg)}catch(e){}}
function leaveNet(){
  try{if(NET.hostConn&&NET.hostConn.relay)NET.hostConn.close()}catch(e){}
  for(const[,c]of NET.relayConns)try{c.close()}catch(e){}
  NET.relayConns.clear();const cl=NET.relayClis;NET.relayClis=null;setTimeout(()=>endClients(cl),300);
  clearTimeout(NET.directTimer);NET.via='direct';NET.joinDone=false;NET.directOpen=false;NET.relayTried=false;NET.relayFailed=false;NET.relayReady=false;NET.hostWaiting=false;
  try{if(NET.peer)NET.peer.destroy()}catch(e){}NET.peer=null;NET.conns.clear();NET.uconns.clear();NET.hostConn=null;NET.hostU=null;NET.isHost=false;NET.offline=false;NET.ping=0;NET.hostOff=clockSync();NET.snapTs=0;clearTimeout(NET.joinTimer)}

function hostRoom(offline){
  leaveNet();NET.isHost=true;NET.offline=!!offline;me.id='H';
  initHost();
  if(offline){NET.code='SOLO';me.team='rob';HS.players.get('H').team='rob';settings.bots=3;HS.settings.bots=3;rebuildRoster();enterLobby();return}
  if(!netAvailable()&&!relayAvailable()){menuError('Could not load the multiplayer libraries. Check your connection and reload.');return}
  NET.code=genCode();NET.hostWaiting=true;
  hostRelayStart();
  setTimeout(()=>{if(NET.isHost&&NET.hostWaiting&&mode==='menu'){NET.hostWaiting=false;menuError('Could not open a room. Your network may be blocking games; try another network.');leaveNet()}},12000);
  if(!netAvailable())return;
  const tryOpen=(n)=>{
    if(n>0)NET.code=genCode();
    const peer=new Peer(PREFIX+NET.code,{debug:1,config:ICE});NET.peer=peer;
    peer.on('open',()=>{if(NET.hostWaiting){NET.hostWaiting=false;rebuildRoster();enterLobby()}});
    peer.on('connection',conn=>{
      if(conn.metadata&&conn.metadata.ch==='u'){   // a player's fast channel
        NET.uconns.set(conn.peer,conn);
        conn.on('data',d=>{const c=NET.conns.get(conn.peer);if(c)hostRecv(c.conn,d)});
        conn.on('close',()=>{if(NET.uconns.get(conn.peer)===conn)NET.uconns.delete(conn.peer)});
        conn.on('error',()=>{});
        return;
      }
      conn.on('data',d=>hostRecv(conn,d));
      conn.on('close',()=>hostDrop(conn));
      conn.on('error',()=>hostDrop(conn));
    });
    peer.on('error',e=>{
      if(e.type==='unavailable-id'&&n<4&&NET.hostWaiting){peer.destroy();endClients(NET.relayClis);tryOpen(n+1);hostRelayStart();return}
      if(mode!=='menu')say('Direct links unavailable ('+(e.type||'error')+'); players will join through the relay','#ffb3b3');
    });
    peer.on('disconnected',()=>{try{peer.reconnect()}catch(e){}});
  };
  tryOpen(0);
}
function joinRoom(code){
  leaveNet();code=code.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(code)){menuError('Room codes are 5 letters/numbers.');return}
  if(!netAvailable()&&!relayAvailable()){menuError('Could not load the multiplayer libraries. Check your connection and reload.');return}
  NET.code=code;NET.joinDone=false;menuStatus('Connecting to room '+code+'…');
  const fallback=()=>{
    if(NET.joinDone||NET.relayTried||NET.directOpen)return;NET.relayTried=true;
    const p=NET.peer;NET.peer=null;NET.hostConn=null;NET.hostU=null;try{if(p)p.destroy()}catch(e){}
    relayJoin(code);
  };
  NET.directTimer=setTimeout(fallback,6000);
  NET.joinTimer=setTimeout(()=>{if(mode==='menu'&&!NET.joinDone){
    const cl=NET.relayClis||[];const up=cl.filter(c=>c.connected).length;
    const why=!NET.relayTried?'':cl.length===0?' (relay not available in this browser)':up===0?' (this network blocked all relay servers)':' (reached '+up+' relay server'+(up>1?'s':'')+', but no host answered)';
    menuError('Could not reach room '+code+why+'. Check the code is right and the host is still in the lobby.');leaveNet()}},24000);
  if(!netAvailable()){fallback();return}
  const peer=new Peer({debug:1,config:ICE});NET.peer=peer;
  peer.on('open',()=>{
    if(NET.peer!==peer)return;
    const conn=peer.connect(PREFIX+code,{reliable:true,serialization:'json'});NET.hostConn=conn;
    conn.on('open',()=>{if(NET.peer!==peer)return;NET.directOpen=true;NET.via='direct';sendHost({t:'hello',name:me.name,team:me.team,v:VERSION});NET.lastHostMsg=nowS();
      // second, unreliable channel for positions
      try{const u=peer.connect(PREFIX+code,{reliable:false,serialization:'json',metadata:{ch:'u'}});NET.hostU=u;u.on('data',d=>clientRecv(d));u.on('error',()=>{});u.on('close',()=>{if(NET.hostU===u)NET.hostU=null})}catch(e){}
    });
    conn.on('data',d=>{if(NET.peer===peer)clientRecv(d)});
    conn.on('close',()=>{if(NET.peer===peer&&mode!=='menu'){toMenu('The host left the game.')}});
    conn.on('error',()=>{});
  });
  peer.on('error',e=>{if(NET.peer!==peer)return;
    // the room isn't on the direct-link service, or this network blocks it: try the relay straight away
    if(mode==='menu'&&!NET.joinDone){clearTimeout(NET.directTimer);fallback()}
  });
}

// =====================================================================
//  RELAY FALLBACK
//  Direct browser-to-browser links fail on many home routers, phone carriers and school networks.
//  When that happens players talk through free public MQTT servers over secure WebSockets instead
//  (ordinary web traffic that almost every network allows). The host listens on all of them.
// =====================================================================
const BROKERS=(typeof window!=='undefined'&&window.PCH_BROKERS)||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}],sdpSemantics:'unified-plan'};
// Minimal MQTT 3.1.1 over WebSocket: connect, subscribe, publish (QoS 0), keepalive. About 100 lines instead of a 300 KB library.
const TE=new TextEncoder(),TD=new TextDecoder();
function mqStr(s){const b=TE.encode(s);const o=new Uint8Array(2+b.length);o[0]=b.length>>8;o[1]=b.length&255;o.set(b,2);return o}
function mqPkt(type,parts){let len=0;for(const p of parts)len+=p.length;const hd=[type];let x=len;do{let d=x%128;x=Math.floor(x/128);if(x>0)d|=128;hd.push(d)}while(x>0);
  const o=new Uint8Array(hd.length+len);o.set(hd,0);let k=hd.length;for(const p of parts){o.set(p,k);k+=p.length}return o}
class MiniMQTT{
  constructor(url,opts){this.url=url;this.cid=(opts&&opts.clientId)||('pch_'+rid());this.ka=(opts&&opts.keepalive)||25;this.h={};this.connected=false;this.closed=false;this.subs=new Map();this.pid=1;this.buf=new Uint8Array(0);this.tries=0;this.open_()}
  on(ev,fn){(this.h[ev]=this.h[ev]||[]).push(fn)}
  emit(ev,...a){for(const f of this.h[ev]||[])try{f(...a)}catch(e){console.error(e)}}
  open_(){
    let ws;try{ws=new WebSocket(this.url,['mqtt'])}catch(e){this.emit('error',e);this.retry_();return}
    ws.binaryType='arraybuffer';this.ws=ws;this.buf=new Uint8Array(0);
    const to=setTimeout(()=>{if(!this.connected)try{ws.close()}catch(e){}},8000);
    ws.onopen=()=>{const vh=new Uint8Array([0,4,77,81,84,84,4,2,this.ka>>8,this.ka&255]);this.raw_(mqPkt(0x10,[vh,mqStr(this.cid)]))};
    ws.onmessage=e=>{clearTimeout(to);this.data_(new Uint8Array(e.data))};
    ws.onerror=()=>{this.emit('error',new Error('socket error'))};
    ws.onclose=()=>{clearTimeout(to);clearInterval(this.kaT);const was=this.connected;this.connected=false;if(was)this.emit('offline');this.retry_()};
  }
  retry_(){if(this.closed)return;this.tries++;setTimeout(()=>{if(!this.closed)this.open_()},Math.min(8000,1500*this.tries))}
  raw_(u8){try{if(this.ws&&this.ws.readyState===1)this.ws.send(u8)}catch(e){}}
  data_(chunk){
    const b=new Uint8Array(this.buf.length+chunk.length);b.set(this.buf,0);b.set(chunk,this.buf.length);let i=0;
    while(i<b.length){
      let mul=1,len=0,j=i+1,d;do{if(j>=b.length){this.buf=b.slice(i);return}d=b[j++];len+=(d&127)*mul;mul*=128}while(d&128);
      if(j+len>b.length){this.buf=b.slice(i);return}
      this.pkt_(b[i],b.subarray(j,j+len));i=j+len;
    }
    this.buf=new Uint8Array(0);
  }
  pkt_(h,p){
    const type=h>>4;
    if(type===2){if(p[1]!==0){this.emit('error',new Error('refused '+p[1]));try{this.ws.close()}catch(e){}return}
      this.connected=true;this.tries=0;clearInterval(this.kaT);this.kaT=setInterval(()=>this.raw_(new Uint8Array([0xC0,0])),this.ka*700);
      for(const[t]of this.subs)this.sub_(t,null);this.emit('connect');return}
    if(type===3){const qos=(h>>1)&3;const tl=(p[0]<<8)|p[1];const topic=TD.decode(p.subarray(2,2+tl));let k=2+tl;
      if(qos>0){const id=p.subarray(k,k+2);k+=2;this.raw_(mqPkt(0x40,[id]))}  // PUBACK if the broker upgraded it
      this.emit('message',topic,TD.decode(p.subarray(k)));return}
    if(type===9){const id=(p[0]<<8)|p[1];const cb=this.subCb&&this.subCb[id];if(cb){delete this.subCb[id];cb()}}
  }
  sub_(topic,cb){const id=this.pid++&0xffff||1;if(cb){this.subCb=this.subCb||{};this.subCb[id]=cb}this.raw_(mqPkt(0x82,[new Uint8Array([id>>8,id&255]),mqStr(topic),new Uint8Array([0])]))}
  subscribe(topic,opts,cb){this.subs.set(topic,1);if(this.connected)this.sub_(topic,cb||null)}
  publish(topic,str){if(!this.connected)return;this.raw_(mqPkt(0x30,[mqStr(topic),TE.encode(str)]))}
  end(){this.closed=true;clearInterval(this.kaT);if(this.connected)this.raw_(new Uint8Array([0xE0,0]));try{this.ws&&this.ws.close()}catch(e){}}
}
function relayAvailable(){return typeof WebSocket!=='undefined'}
function relayTopic(code){return 'pchcnr/v1/'+code}
function rid(){return Math.random().toString(36).slice(2,10)}
class RelayConn{
  constructor(cli,pub,peer,from){this.cli=cli;this.pub=pub;this.peer=peer;this.from=from;this.h={};this.open=false;this.metadata=null;this.relay=true}
  on(ev,fn){(this.h[ev]=this.h[ev]||[]).push(fn)}
  emit(ev,a){for(const f of this.h[ev]||[])try{f(a)}catch(e){console.error(e)}}
  send(msg){if(!this.open)return;try{this.cli.publish(this.pub,JSON.stringify({f:this.from,d:msg}))}catch(e){}}
  close(){if(!this.open)return;this.open=false;try{this.cli.publish(this.pub,JSON.stringify({f:this.from,k:'bye'}))}catch(e){}this.emit('close')}
}
function relayClients(onConnect,onMessage){
  const out=[];if(!relayAvailable())return out;
  for(const url of BROKERS){
    try{const c=new MiniMQTT(url,{clientId:'pch_'+rid(),keepalive:25});c.url=url;
      c.on('connect',()=>onConnect(c,url));c.on('message',(topic,txt)=>{let m;try{m=JSON.parse(txt)}catch(e){return}if(m&&typeof m==='object')onMessage(c,topic,m)});c.on('error',e=>{c.lastErr=String(e&&e.message||e)});out.push(c)}catch(e){}
  }
  return out;
}
function endClients(list){for(const c of list||[])try{c.end(true)}catch(e){}}
// host side
function hostRelayStart(){
  const base=relayTopic(NET.code);NET.relayReady=false;
  NET.relayClis=relayClients((c)=>{c.subscribe(base+'/h');NET.relayReady=true;if(mode==='menu'&&NET.isHost&&!NET.offline&&NET.hostWaiting){NET.hostWaiting=false;rebuildRoster();enterLobby()}},
    (c,topic,m)=>{
      if(topic!==base+'/h'||typeof m.f!=='string')return;
      const key='mq-'+m.f;let conn=NET.relayConns.get(key);
      if(m.k==='hi'){
        if(!conn){conn=new RelayConn(c,base+'/c/'+m.f,key,'H');conn.open=true;NET.relayConns.set(key,conn);
          conn.on('data',d=>hostRecv(conn,d));conn.on('close',()=>{NET.relayConns.delete(key);hostDrop(conn)})}
        try{c.publish(base+'/c/'+m.f,JSON.stringify({f:'H',k:'ok'}))}catch(e){}
        return;
      }
      if(!conn)return;
      if(m.k==='bye'){conn.open=false;conn.emit('close');return}
      if(m.d)conn.emit('data',m.d);
    });
}
// player side
function relayJoin(code){
  if(!relayAvailable()){NET.relayFailed=true;return}
  const base=relayTopic(code),me_=rid();let won=null;
  menuStatus('Direct link blocked. Connecting through the relay…');
  NET.relayClis=relayClients((c)=>{
    c.subscribe(base+'/all');
    c.subscribe(base+'/c/'+me_,{},()=>{
      const hi=()=>{if(won||NET.joinDone)return;try{c.publish(base+'/h',JSON.stringify({f:me_,k:'hi'}))}catch(e){}};
      hi();const iv=setInterval(()=>{if(won||NET.joinDone||!NET.relayClis){clearInterval(iv);return}hi()},1500);
    });
  },(c,topic,m)=>{
    if((topic!==base+'/c/'+me_&&topic!==base+'/all')||m.f!=='H')return;
    if(topic===base+'/all'&&won!==c)return;
    if(m.k==='ok'&&!won){
      won=c;endClients(NET.relayClis.filter(x=>x!==c));NET.relayClis=[c];
      const conn=new RelayConn(c,base+'/h','host',me_);conn.open=true;NET.hostConn=conn;NET.hostU=null;NET.via='relay';
      conn.on('data',d=>clientRecv(d));conn.on('close',()=>{if(mode!=='menu')toMenu('The host left the game.')});
      sendHost({t:'hello',name:me.name,team:me.team,v:VERSION});NET.lastHostMsg=nowS();return;
    }
    if(won!==c||!NET.hostConn||!NET.hostConn.relay)return;
    if(m.k==='bye'){NET.hostConn.open=false;NET.hostConn.emit('close');return}
    if(m.d)NET.hostConn.emit('data',m.d);
  });
}

// =====================================================================
//  HOST: the host's browser runs the match rules
// =====================================================================
let HS=null;
const BOT_NAMES=['Officer Diaz','Sgt. Moss','Deputy Kane','Officer Ruiz'];
function initHost(){
  HS={players:new Map(),bots:[],settings:{len:settings.len,bots:settings.bots},phase:'lobby',
      time:0,bank:0,goal:0,loot:[],lootId:0,zone:null,zoneT:0,meters:{},nextId:1,snapT:0,rosterDirty:true,winner:null,clock:0};
  HS.players.set('H',{id:'H',name:me.name,team:me.team,x:0,y:0,a:0,s:0,b:0,loot:0,jailUntil:0,ghostUntil:0,dollars:0,arrests:0,busts:0,seen:nowS(),conn:null,buf:[]});
}
function humans(){return[...HS.players.values()]}
function teamCounts(excl){let c=0,r=0;for(const p of HS.players.values()){if(p.id===excl)continue;if(p.team==='cop')c++;else r++}return{c,r}}
function canJoinTeam(id,team){const t=teamCounts(id);if(team==='cop')t.c++;else t.r++;return Math.abs(t.c-t.r)<=1||NET.offline}
function smallerTeam(){const t=teamCounts(null);return t.c<t.r?'cop':'rob'}
function rebuildRoster(){
  roster=[...HS.players.values()].map(p=>({id:p.id,name:p.name,team:p.team,bot:false,$:p.dollars,ar:p.arrests,bu:p.busts,ping:p.ping||0,via:p.via||''}));
  if(HS.phase==='play'||HS.phase==='end')for(const b of HS.bots)roster.push({id:b.id,name:b.name,team:'cop',bot:true,$:0,ar:b.arrests,bu:0});
  else for(let i=0;i<HS.settings.bots;i++)roster.push({id:'B'+i,name:BOT_NAMES[i%4],team:'cop',bot:true,$:0,ar:0,bu:0});
  const msg={t:'roster',ps:roster,set:HS.settings,phase:HS.phase,code:NET.code};
  if(!NET.offline)broadcast(msg);
  settings={...HS.settings};
  if(mode==='lobby')renderLobby();
}
function hostRecv(conn,d){
  if(!d||typeof d!=='object')return;
  let p=null;for(const[,c]of NET.conns)if(c.conn===conn)p=HS.players.get(c.id);
  if(d.t==='hello'){
    if(p)return;
    if(HS.players.size>=12){try{conn.send({t:'full'})}catch(e){}setTimeout(()=>conn.close(),300);return}
    const id='P'+(HS.nextId++);
    const want=d.team==='cop'?'cop':'rob';
    const team=canJoinTeam(id,want)?want:(want==='cop'?'rob':'cop');
    const np={id,name:String(d.name||'Player').slice(0,14),team,x:0,y:0,a:0,s:0,b:0,loot:0,jailUntil:0,ghostUntil:0,dollars:0,arrests:0,busts:0,seen:nowS(),conn,buf:[]};
    HS.players.set(id,np);NET.conns.set(conn.peer,{id,conn});
    conn.send({t:'welcome',id,team,code:NET.code});
    say(np.name+' joined as '+(team==='cop'?'a cop':'a robber'),'#7ff6ff');
    if(HS.phase==='play'){const i=[...HS.players.values()].filter(q=>q.team===team).length;const sp=team==='cop'?copSpawn(i):robSpawn(i);conn.send({t:'start',spawn:sp,len:HS.settings.len});np.ghostUntil=HS.clock+TUNE.ghostT}
    rebuildRoster();return;
  }
  if(!p)return;
  p.seen=nowS();
  if(d.t==='ping'){try{conn.send({t:'pong',c:d.c,h:nowS()})}catch(e){}if(d.p!==undefined){const np=+d.p||0,via=conn.relay?'relay':'direct';if(np!==p.ping||via!==p.via){p.ping=np;p.via=via;if(HS.phase!=='play')rebuildRoster()}}return}
  if(d.t==='st'){
    const ct=+d.ct||0;if(ct&&p.lastCt&&ct<=p.lastCt)return;   // late/out-of-order packet: skip it
    p.lastCt=ct;p.x=+d.x||0;p.y=+d.y||0;p.a=+d.a||0;p.s=+d.s||0;p.b=d.b?1:0;
    if(!p.sync)p.sync=clockSync();if(ct)syncSample(p.sync,ct);
    p.buf.push({t:ct||nowS(),x:p.x,y:p.y,a:p.a,s:p.s});if(p.buf.length>16)p.buf.shift();return}
  if(d.t==='team'&&HS.phase!=='play'){const want=d.team==='cop'?'cop':'rob';if(canJoinTeam(p.id,want)){p.team=want;rebuildRoster()}else sendTo(p.id,{t:'note',text:'Teams would be uneven. Ask someone to switch.'});return}
  if(d.t==='name'){p.name=String(d.name||p.name).slice(0,14);rebuildRoster();return}
}
function hostDrop(conn){
  const c=NET.conns.get(conn.peer);if(!c)return;NET.conns.delete(conn.peer);
  const p=HS.players.get(c.id);if(p){say(p.name+' left','#aaa');if(p.loot)dropLoot(p);HS.players.delete(c.id)}
  rebuildRoster();
}
function hostSetTeam(team){const p=HS.players.get('H');if(HS.phase==='play')return;if(canJoinTeam('H',team)){p.team=team;me.team=team;rebuildRoster()}else say('Teams would be uneven. Someone else has to switch first.','#ffb3b3')}
function hostShuffle(){const ps=humans();for(let i=ps.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[ps[i],ps[j]]=[ps[j],ps[i]]}ps.forEach((p,i)=>p.team=i%2?'cop':'rob');me.team=HS.players.get('H').team;rebuildRoster()}
function hostSettings(k,v){HS.settings[k]=v;rebuildRoster()}
function hostCanStart(){const t=teamCounts(null);return t.r>=1&&(t.c+HS.settings.bots)>=1}
function hostStart(){
  if(!hostCanStart()){say('Need at least 1 robber and 1 cop (or an AI cop).','#ffb3b3');return}
  HS.phase='play';HS.clock=0;HS.time=HS.settings.len;HS.bank=0;HS.winner=null;HS.meters={};HS.loot=[];
  const robs=humans().filter(p=>p.team==='rob').length;
  HS.goal=4000+robs*2500;
  for(const p of HS.players.values()){p.loot=0;p.jailUntil=0;p.ghostUntil=0;p.dollars=0;p.arrests=0;p.busts=0;p.seen=nowS();p.buf=[];p.lastCt=0}
  HS.bots=[];for(let i=0;i<HS.settings.bots;i++){const sp=copSpawn(humans().filter(p=>p.team==='cop').length+i);const c=makeTeamCar('cop','B'+i,sp.x,sp.y,0);c.easy=false;c.max=TUNE.copMax*0.86;c.ai='bot';c.mode='start';HS.bots.push({id:'B'+i,name:BOT_NAMES[i%4],car:c,arrests:0,boost:1,bst:0})}
  moveZone(true);
  while(HS.loot.length<TUNE.lootActive)spawnLoot();
  let ci=0,ri2=0;
  for(const p of HS.players.values()){const sp=p.team==='cop'?copSpawn(ci++):robSpawn(ri2++);p.x=sp.x;p.y=sp.y;
    if(p.id==='H')startLocal(sp,HS.settings.len);else sendTo(p.id,{t:'start',spawn:sp,len:HS.settings.len})}
  rebuildRoster();
}
function moveZone(first){
  let best=null;for(let i=0;i<30;i++){const s=pick(ZONE_SPOTS);if(!HS.zone||hyp(s.x-HS.zone.x,s.y-HS.zone.y)>2500){best=s;break}best=s}
  HS.zone={x:best.x,y:best.y};HS.zoneT=TUNE.zoneMove;
  hostEvent({k:'zone',first:!!first});
}
function spawnLoot(){
  for(let i=0;i<60;i++){
    const s=pick(LOOT_SPOTS);
    if(HS.zone&&hyp(s.x-HS.zone.x,s.y-HS.zone.y)<1600)continue;
    if(hyp(s.x-JAIL.x,s.y-JAIL.y)<900)continue;
    let ok=true;for(const l of HS.loot)if(hyp(s.x-l.x,s.y-l.y)<1200){ok=false;break}if(!ok)continue;
    // riskier (further from the drop zone) = bigger payout
    const far=HS.zone?hyp(s.x-HS.zone.x,s.y-HS.zone.y):3000;
    HS.loot.push({id:++HS.lootId,x:s.x,y:s.y,v:Math.round(clamp(700+far/8,800,2200)/50)*50});return;
  }
}
function dropLoot(p){if(!p.loot)return;p.loot=0}
function hostEvent(e){applyEvent(e);if(!NET.offline)broadcast({t:'ev',e})}
function copsList(){
  const out=[];for(const p of HS.players.values())if(p.team==='cop')out.push({id:p.id,x:p.x,y:p.y,ref:p,bot:false});
  for(const b of HS.bots)out.push({id:b.id,x:b.car.x,y:b.car.y,ref:b,bot:true});return out}
function hostTick(dt){
  if(HS.phase!=='play')return;
  const sec=dt/FPS;HS.clock+=sec;
  // the host's own car
  const hp=HS.players.get('H');if(myCar){hp.x=myCar.x;hp.y=myCar.y;hp.a=myCar.a;hp.s=myCar.spd;hp.b=boosting?1:0}
  // drop players who stopped talking
  for(const p of [...HS.players.values()])if(p.id!=='H'&&nowS()-p.seen>30){say(p.name+' timed out','#aaa');for(const[k,c]of NET.conns)if(c.id===p.id){try{c.conn.close()}catch(e){}NET.conns.delete(k)}HS.players.delete(p.id);rebuildRoster()}
  const robs=[...HS.players.values()].filter(p=>p.team==='rob');
  const cops=copsList();
  // AI cops
  for(const b of HS.bots)botUpdate(b,robs,dt);
  // timers
  HS.time-=sec;HS.zoneT-=sec;
  if(HS.zoneT<=0)moveZone(false);
  // cuffing
  const nC=cops.length||1,nR=robs.length||1;
  const needT=TUNE.arrestT*clamp(nC/nR,0.7,1.35);       // outnumbered cops cuff a bit faster, crowds of cops a bit slower
  for(const r of robs){
    if(r.jailUntil>HS.clock||r.ghostUntil>HS.clock){HS.meters[r.id]=0;continue}
    let near=null;for(const c of cops){if(hyp(c.x-r.x,c.y-r.y)<TUNE.arrestR){near=c;break}}
    let m=HS.meters[r.id]||0;
    if(near)m+=sec/needT;else m=Math.max(0,m-sec*0.8);
    HS.meters[r.id]=m;
    if(m>=1){
      HS.meters[r.id]=0;r.jailUntil=HS.clock+TUNE.jailT;r.busts++;
      const lost=r.loot;r.loot=0;
      if(near.bot)near.ref.arrests++;else near.ref.arrests++;
      hostEvent({k:'bust',rob:r.id,cop:near.id,lost});
      rebuildRoster();
    }
  }
  // release
  for(const r of robs)if(r.jailUntil>0&&r.jailUntil<=HS.clock){r.jailUntil=0;r.ghostUntil=HS.clock+TUNE.ghostT;r.x=HIDEOUT.x;r.y=HIDEOUT.y;r.buf=[];hostEvent({k:'free',ids:[r.id],by:null})}
  // jailbreak: a free robber reaching the jail frees everyone inside
  const jailed=robs.filter(r=>r.jailUntil>HS.clock);
  if(jailed.length){for(const r of robs){if(r.jailUntil>HS.clock||r.ghostUntil>HS.clock)continue;if(hyp(r.x-JAIL.x,r.y-JAIL.y)<TUNE.jailR){for(const j of jailed){j.jailUntil=0;j.ghostUntil=HS.clock+TUNE.ghostT}hostEvent({k:'free',ids:jailed.map(j=>j.id),by:r.id});break}}}
  // loot pickup
  for(const r of robs){
    if(r.loot||r.jailUntil>HS.clock)continue;
    for(let i=0;i<HS.loot.length;i++){const l=HS.loot[i];if(hyp(l.x-r.x,l.y-r.y)<TUNE.pickupR){r.loot=l.v;HS.loot.splice(i,1);hostEvent({k:'grab',id:r.id,v:l.v});break}}
  }
  while(HS.loot.length<TUNE.lootActive)spawnLoot();
  // delivery
  for(const r of robs){
    if(!r.loot||r.jailUntil>HS.clock)continue;
    if(hyp(HS.zone.x-r.x,HS.zone.y-r.y)<TUNE.zoneR){HS.bank+=r.loot;r.dollars+=r.loot;hostEvent({k:'deliver',id:r.id,v:r.loot});r.loot=0;rebuildRoster()}
  }
  // win check
  if(HS.bank>=HS.goal)hostEnd('rob');
  else if(HS.time<=0)hostEnd('cop');
  // snapshot
  HS.lastTickAt=nowS();
  HS.snapT-=dt;if(HS.snapT<=0){HS.snapT=4;HS.snapN=(HS.snapN||0)+1;const s=makeSnap();applySnap(s);if(!NET.offline)broadcastFast(s,HS.snapN%3!==0)} // direct: 15/s, relay: 10/s
}
function makeSnap(){
  const ps=[];
  for(const p of HS.players.values()){
    const f=(p.b?1:0)|(p.loot?2:0)|(p.ghostUntil>HS.clock?4:0)|(p.jailUntil>HS.clock?8:0);
    // pt = when this position was really recorded, on the host's clock (not when the snapshot went out)
    const pt=(p.id!=='H'&&p.sync&&p.sync.off!==null&&p.lastCt)?p.lastCt+p.sync.off:nowS();
    ps.push([p.id,Math.round(p.x),Math.round(p.y),+p.a.toFixed(2),+(+p.s).toFixed(1),f,p.loot||0,p.jailUntil>HS.clock?Math.ceil(p.jailUntil-HS.clock):0,+pt.toFixed(3)])}
  for(const b of HS.bots){const c=b.car;ps.push([b.id,Math.round(c.x),Math.round(c.y),+c.a.toFixed(2),+c.spd.toFixed(1),b.bst>0?1:0,0,0,+nowS().toFixed(3)])}
  const m={};for(const k in HS.meters)if(HS.meters[k]>0.02)m[k]=+HS.meters[k].toFixed(2);
  return{t:'s',ts:+nowS().toFixed(3),ps,L:HS.loot.map(l=>[l.id,Math.round(l.x),Math.round(l.y),l.v]),z:[Math.round(HS.zone.x),Math.round(HS.zone.y),Math.ceil(HS.zoneT)],tl:Math.max(0,Math.ceil(HS.time)),bk:HS.bank,gl:HS.goal,m}
}
function hostEnd(winner){
  if(HS.phase!=='play')return;HS.phase='end';HS.winner=winner;rebuildRoster();
  const e={t:'end',winner,bank:HS.bank,goal:HS.goal,ps:roster};
  if(!NET.offline)broadcast(e);clientRecv(e,true);
}
function hostBackToLobby(){HS.phase='lobby';HS.bots=[];rebuildRoster();const m={t:'lobby'};if(!NET.offline)broadcast(m);clientRecv(m,true)}

// ---------------- AI cops (host only) ----------------
function botUpdate(b,robs,dt){
  const c=b.car;let tgt=null,bd=1e9;
  for(const r of robs){if(r.jailUntil>HS.clock||r.ghostUntil>HS.clock)continue;let d=hyp(r.x-c.x,r.y-c.y);if(r.loot)d*=0.55;if(d<bd){bd=d;tgt=r}}
  if(!tgt){const z=HS.zone||JAIL;tgt={x:z.x+Math.cos(HS.clock*0.2+c.id)*400,y:z.y+Math.sin(HS.clock*0.2+c.id)*400,s:0}} // nobody to chase: patrol the drop-off
  const d=hyp(tgt.x-c.x,tgt.y-c.y);let th=1,st=0;
  if(d<460&&los(c.x,c.y,tgt.x,tgt.y)){
    c.mode='direct';const want=Math.atan2(tgt.y-c.y,tgt.x-c.x),df=angDiff(c.a,want);st=clamp(df*2.2,-1,1);
    if(Math.abs(df)>1.4&&c.spd>4)th=-0.6;
    if(d<60&&Math.abs(tgt.s||0)<2)th=c.spd>1?-1:0;
  }else{
    if(c.mode!=='graph'){c.mode='graph';const nn=nodeNear(c.x,c.y);c.gi=nn.gi;c.gj=nn.gj;const n=NC(c.gi,c.gj);const ax=n.x-c.x,ay=n.y-c.y;c.dir=Math.abs(ax)>Math.abs(ay)?(ax>0?0:2):(ay>0?1:3);c.ndir=chooseDir(c.gi,c.gj,c.dir,tgt.x,tgt.y)}
    const tp=lanePoint(c.gi,c.gj,c.dir,c.ndir),dd=hyp(tp.x-c.x,tp.y-c.y);
    if(dd<52){c.dir=c.ndir;c.gi+=DIRS[c.dir][0];c.gj+=DIRS[c.dir][1];if(!validNode(c.gi,c.gj)){c.gi=clamp(c.gi,1,NB-1);c.gj=clamp(c.gj,0,NB-1)}c.ndir=chooseDir(c.gi,c.gj,c.dir,tgt.x,tgt.y)}
    const want=Math.atan2(tp.y-c.y,tp.x-c.x),df=angDiff(c.a,want);st=clamp(df*2.6,-1,1);
    const turning=c.dir!==c.ndir;if((turning&&dd<230&&c.spd>4.2)||(Math.abs(df)>0.7&&c.spd>3))th=-0.6;
  }
  if(c.rev>0){c.rev-=dt;th=-1;st=c.revSt}
  else if(hyp(c.vx,c.vy)<0.7&&th>0){c.stuck+=dt;if(c.stuck>70){c.rev=45;c.revSt=-st||(R()<.5?1:-1);c.stuck=0}}else c.stuck=Math.max(0,c.stuck-dt);
  // bots boost on straights when a robber with loot is close
  b.bst=Math.max(0,b.bst-dt/FPS);
  if(b.bst<=0)b.boost=Math.min(1,b.boost+TUNE.regenCop*dt/FPS);
  if(b.boost>0.6&&tgt.loot&&d<700&&d>200&&Math.abs(st)<0.3){b.bst=1.2;b.boost-=0.5}
  const base=c.max;if(b.bst>0)c.max=base*1.3;
  drive(c,th,st,false,dt,0.08);c.max=base;c.hp=1e9;
}

// =====================================================================
//  CLIENT: everybody (including the host) handles these
// =====================================================================
function clientRecv(d,local){
  if(!d||typeof d!=='object')return;
  if(!local)NET.lastHostMsg=nowS();
  if(d.t==='pong'){NET.ping=Math.round((nowS()-d.c)*1000);return}
  if(d.t==='welcome'){clearTimeout(NET.joinTimer);clearTimeout(NET.directTimer);NET.joinDone=true;me.id=d.id;me.team=d.team;NET.code=d.code;enterLobby();return}
  if(d.t==='full'){menuError('That room is full (12 players).');leaveNet();return}
  if(d.t==='note'){say(d.text,'#ffb3b3');return}
  if(d.t==='roster'){roster=d.ps;settings=d.set||settings;const mine=roster.find(p=>p.id===me.id);if(mine)me.team=mine.team;if(mode==='lobby')renderLobby();if(d.phase==='play'&&mode==='lobby'&&!NET.isHost){/* wait for start */}return}
  if(d.t==='start'){startLocal(d.spawn,d.len);return}
  if(d.t==='s'){if(NET.isHost&&!local)return;if(!local){if(d.ts<=NET.snapTs)return;
      const now=nowS();if(NET.lastSnapAt){const gap=now-NET.lastSnapAt;NET.gapAvg=NET.gapAvg?NET.gapAvg+(Math.min(gap,0.5)-NET.gapAvg)*0.1:gap;NET.gapMax=Math.max(gap,(NET.gapMax||0)*0.995)}NET.lastSnapAt=now;
      NET.snapTs=d.ts;syncSample(NET.hostOff,d.ts)}applySnap(d);return}
  if(d.t==='ev'){if(!NET.isHost)applyEvent(d.e);return}
  if(d.t==='end'){endInfo=d;mode='end';showEnd();return}
  if(d.t==='lobby'){endInfo=null;enterLobby();return}
}
function startLocal(spawn,len){
  hideAll();mode='play';G=null;jailedLocal=false;ghostLocalUntil=nowS()+TUNE.ghostT;remote.clear();feed=[];
  placeMe(spawn);
  cars=cars.filter(c=>c.parked);
  big(me.team==='cop'?'YOU ARE A COP':'YOU ARE A ROBBER',me.team==='cop'?'Cuff robbers. Stop the money.':'Grab loot. Drive it to the green zone.',me.team==='cop'?'#4da3ff':'#ff4fa3');
}
function applySnap(s){
  const t=nowS(),st=s.ts||t;
  const seen=new Set();
  for(const p of s.ps){
    const [id,x,y,a,sp,f,loot,j,pt]=p;seen.add(id);
    if(NET.isHost&&id!==me.id)continue; // the host draws other players straight from their own reports
    if(id===me.id){
      const wasJail=jailedLocal;
      if(j>0&&!jailedLocal){jailedLocal=true;const i=roster.findIndex(q=>q.id===me.id);const js=jailSpot(i<0?0:i);myCar.x=js.x;myCar.y=js.y;myCar.a=js.a;myCar.vx=myCar.vy=myCar.spd=0;cam.x=js.x;cam.y=js.y}
      if(j===0&&wasJail){jailedLocal=false;ghostLocalUntil=t+TUNE.ghostT;boost=1}
      if(f&4)ghostLocalUntil=Math.max(ghostLocalUntil,t+0.3);
      me.loot=loot;me.jail=j;
      continue;
    }
    let r=remote.get(id);
    if(!r){const team=teamOf(id)||(String(id)[0]==='B'?'cop':'rob');r={id,team,buf:[],car:makeTeamCar(team,id,x,y,a)};r.car.ai='remote';remote.set(id,r)}
    r.team=teamOf(id)||r.team;r.flags=f;r.loot=loot;r.jail=j;
    const smp=pt||st;const lastS=r.buf[r.buf.length-1];
    if(!lastS||smp>lastS.t){r.buf.push({t:smp,x,y,a,s:sp});if(r.buf.length>16)r.buf.shift()}   // same sample sent twice: keep one
  }
  if(!NET.isHost)for(const id of [...remote.keys()])if(!seen.has(id))remote.delete(id);
  G={loot:s.L.map(l=>({id:l[0],x:l[1],y:l[2],v:l[3]})),zone:{x:s.z[0],y:s.z[1],t:s.z[2]},time:s.tl,bank:s.bk,goal:s.gl,meters:s.m||{}};
}
function applyEvent(e){
  const mine=id=>id===me.id;
  if(e.k==='zone'){if(!e.first){say('The drop-off zone moved!','#5dff8f');tone(660,0.15,'square',0.05)}}
  else if(e.k==='bust'){
    if(mine(e.rob)){big('CUFFED',(e.lost?'Lost $'+e.lost.toLocaleString()+'. ':'')+'A teammate can bust you out.','#4da3ff');noise(0.3,0.4,900)}
    else if(mine(e.cop)){big('ARREST!',nameOf(e.rob)+' is going to jail','#4da3ff');chaching()}
    say(nameOf(e.cop)+' cuffed '+nameOf(e.rob)+(e.lost?' (-$'+e.lost+')':''),'#7fb8ff');
  }
  else if(e.k==='free'){
    if(e.by){say(nameOf(e.by)+' broke '+e.ids.length+' out of jail!','#ff9fd0');if(e.ids.includes(me.id))big('JAILBREAK!','Get out of here!','#ff4fa3')}
    else if(e.ids.includes(me.id)){say('You served your time. Back at the hideout.','#ff9fd0');jailedLocal=false;const i=roster.filter(q=>q.team==='rob').findIndex(q=>q.id===me.id);placeMe(robSpawn(Math.max(0,i)));ghostLocalUntil=nowS()+TUNE.ghostT}
  }
  else if(e.k==='grab'){if(mine(e.id)){say('Grabbed $'+e.v.toLocaleString()+'! Get it to the green zone.','#5dff8f');chaching()}else say(nameOf(e.id)+' grabbed $'+e.v.toLocaleString(),teamOf(e.id)==='cop'?'#fff':'#ffd166')}
  else if(e.k==='deliver'){if(mine(e.id)){big('DELIVERED','+$'+e.v.toLocaleString(),'#5dff8f');chaching()}say(nameOf(e.id)+' delivered $'+e.v.toLocaleString(),'#5dff8f')}
}

// =====================================================================
//  INPUT
// =====================================================================
const keys={};
const joy={id:null,ox:0,oy:0,x:0,y:0},tbtn={boost:false,brake:false};
const typing=()=>{const a=document.activeElement;return a&&(a.tagName==='INPUT'||a.tagName==='SELECT')};
window.addEventListener('keydown',e=>{
  if(typing())return;
  keys[e.code]=true;
  if(mode==='play'){
    if(e.code==='KeyH')horn();
    if(e.code==='KeyN'){mapOpen=!mapOpen;e.preventDefault()}
    if(e.code==='Tab'){showBoard=true;e.preventDefault()}
    if(e.code==='KeyP'&&NET.offline)paused=!paused;
    if(e.code==='Escape'){mapOpen=false}
  }
  if(e.code==='KeyM'){muted=!muted;if(mGain)mGain.gain.value=muted?0:0.45}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault()});
window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Tab')showBoard=false});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function btnLayout(){const s=Math.min(1.2,Math.max(0.8,Math.min(VW,VH)/420));return{boost:{x:VW-72*s,y:VH-88*s,r:42*s},brake:{x:VW-170*s,y:VH-62*s,r:30*s},map:{x:VW-34,y:150,r:20},board:{x:VW-34,y:200,r:20}}}
function handleTouch(e,type){e.preventDefault();initAudio();if(mode!=='play')return;const B=btnLayout();
  for(const t of e.changedTouches){const x=t.clientX,y=t.clientY;
    if(type==='start'){
      if(hyp(x-B.map.x,y-B.map.y)<B.map.r+10){mapOpen=!mapOpen;continue}
      if(hyp(x-B.board.x,y-B.board.y)<B.board.r+10){showBoard=!showBoard;continue}
      if(mapOpen)continue;
      if(hyp(x-B.boost.x,y-B.boost.y)<B.boost.r+14){tbtn.boost=t.identifier;continue}
      if(hyp(x-B.brake.x,y-B.brake.y)<B.brake.r+12){tbtn.brake=t.identifier;continue}
      if(x<VW*0.55&&joy.id===null){joy.id=t.identifier;joy.ox=x;joy.oy=y;joy.x=0;joy.y=0}
    }else if(type==='move'){if(t.identifier===joy.id){let dx=(x-joy.ox)/55,dy=(y-joy.oy)/55;const m=hyp(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy}}
    else{if(t.identifier===joy.id){joy.id=null;joy.x=0;joy.y=0}if(t.identifier===tbtn.boost)tbtn.boost=false;if(t.identifier===tbtn.brake)tbtn.brake=false}
  }}
cv.addEventListener('touchstart',e=>handleTouch(e,'start'),{passive:false});
cv.addEventListener('touchmove',e=>handleTouch(e,'move'),{passive:false});
cv.addEventListener('touchend',e=>handleTouch(e,'end'),{passive:false});
cv.addEventListener('touchcancel',e=>handleTouch(e,'end'),{passive:false});
const K=c=>!!keys[c];
function axes(){let x=(K('KeyD')||K('ArrowRight')?1:0)-(K('KeyA')||K('ArrowLeft')?1:0)+joy.x;let y=(K('KeyS')||K('ArrowDown')?1:0)-(K('KeyW')||K('ArrowUp')?1:0)+joy.y;return{x:clamp(x,-1,1),y:clamp(y,-1,1)}}

// =====================================================================
//  UPDATE
// =====================================================================
function interp(r,t){
  const b=r.buf||r;if(!b.length)return null;
  if(b.length===1||t<=b[0].t)return b[0];
  for(let i=b.length-1;i>0;i--){const a=b[i-1],c=b[i];if(t>=a.t){if(t>=c.t){const k=Math.min(0.25,t-c.t);return{x:c.x+Math.cos(c.a)*c.s*k*FPS,y:c.y+Math.sin(c.a)*c.s*k*FPS,a:c.a,s:c.s}}const u=(t-a.t)/Math.max(1e-3,c.t-a.t);return{x:a.x+(c.x-a.x)*u,y:a.y+(c.y-a.y)*u,a:a.a+angDiff(a.a,c.a)*u,s:a.s+(c.s-a.s)*u}}}
  return b[b.length-1];
}
function update(dt){
  frame++;gameMin=(gameMin+dt/90)%1440;
  feed.forEach(f=>f.t-=dt);feed=feed.filter(f=>f.t>0);if(bigMsg){bigMsg.t-=dt;if(bigMsg.t<=0)bigMsg=null}
  if(mode!=='play'||!myCar)return;
  const t=nowS();
  // other players are drawn ~120 ms in the past on the sender's own clock, so uneven packet timing doesn't make them jerk
  rcars=[];
  if(NET.isHost&&HS){
    for(const p of HS.players.values()){if(p.id==='H')continue;let r=remote.get(p.id);
      if(!r){r={id:p.id,team:p.team,buf:p.buf,car:makeTeamCar(p.team,p.id,p.x,p.y,p.a)};r.car.ai='remote';remote.set(p.id,r)}
      r.buf=p.buf;r.team=p.team;r.flags=(p.b?1:0)|(p.loot?2:0)|(p.ghostUntil>HS.clock?4:0)|(p.jailUntil>HS.clock?8:0);r.at=p.sync?srcNow(p.sync):t}
    for(const id of [...remote.keys()])if(!HS.players.has(id))remote.delete(id);
  }
  const delay=NET.isHost?0.13:clamp((NET.gapAvg||0.07)*1.5+Math.min(0.15,(NET.gapMax||0.1)*0.5),0.1,0.3);
  for(const[,r]of remote){const s=interp(r,NET.isHost?r.at-0.13:srcNow(NET.hostOff)-delay);if(!s)continue;const c=r.car;c.x=s.x;c.y=s.y;c.a=s.a;c.spd=s.s;c.vx=Math.cos(s.a)*s.s;c.vy=Math.sin(s.a)*s.s;c.boosting=!!(r.flags&1);c.hasLoot=!!(r.flags&2);c.ghost=!!(r.flags&4);c.jailed=!!(r.flags&8);c.pid=r.id;c.team=r.team;rcars.push(c);
    if(c.boosting&&R()<0.6)boostFlame(c)}
  // host-side bots are drawn from their real cars on the host
  if(NET.isHost&&HS)for(const b of HS.bots){const c=b.car;c.pid=b.id;c.team='cop';c.boosting=b.bst>0;if(!rcars.includes(c))rcars.push(c);remote.delete(b.id)}
  // my car
  const ax=axes();
  const hb=K('Space')||tbtn.brake!==false;
  const wantBoost=(K('ShiftLeft')||K('ShiftRight')||tbtn.boost!==false)&&!jailedLocal;
  const regen=me.team==='cop'?TUNE.regenCop:(me.loot?TUNE.regenLoot:TUNE.regenRob);
  if(wantBoost&&boost>0.02&&!boostLock){boosting=true;boost=Math.max(0,boost-TUNE.boostDrain*dt/FPS);if(boost<=0.02)boostLock=true}
  else{boosting=false;boost=Math.min(1,boost+regen*dt/FPS)}
  if(boostLock&&!wantBoost)boostLock=false;
  const baseMax=(me.team==='cop'?TUNE.copMax:TUNE.robMax)*(me.loot?TUNE.lootSlow:1);
  // boost raises the top speed; when it ends, speed eases back down instead of snapping
  myCar.max=boosting?baseMax*TUNE.boostMul:Math.max(baseMax,Math.min(myCar.spd,baseMax*TUNE.boostMul)-0.06*dt);
  if(jailedLocal){myCar.spd=0;myCar.vx=myCar.vy=0}
  else{
    let th=-ax.y;if(boosting)th=Math.max(th,1)*TUNE.boostAcc;
    drive(myCar,th,ax.x,hb,dt,0.07);
  }
  myCar.hp=1e9;
  if(boosting){if(R()<0.8)boostFlame(myCar);cam.shake=Math.max(cam.shake,1.2)}
  // bump other players (only my car moves; no damage between players)
  for(const o of rcars){const dx=myCar.x-o.x,dy=myCar.y-o.y,d=hyp(dx,dy);if(d>0.1&&d<44){const k=(44-d);const nx=myCar.x+dx/d*k,ny=myCar.y+dy/d*k;if(!carHits(myCar,nx,ny)){myCar.x=nx;myCar.y=ny}const vn=myCar.vx*dx/d+myCar.vy*dy/d;if(vn<0){myCar.vx-=dx/d*vn*1.3;myCar.vy-=dy/d*vn*1.3;myCar.spd*=0.7}}}
  player.x=myCar.x;player.y=myCar.y;
  // local traffic
  for(const c of cars){if(c.ai==='civ')civUpdate(c,dt);else if(c.spd!==0||c.vx!==0||c.vy!==0){drive(c,0,0,true,dt);if(Math.abs(c.spd)<0.02&&Math.abs(c.vx)<0.02&&Math.abs(c.vy)<0.02){c.spd=0;c.vx=0;c.vy=0}}c.hp=1e9;skidMark(c)}
  skidMark(myCar);
  const all=[myCar,...cars];
  for(let i=0;i<all.length;i++){const a=all[i];for(let j=i+1;j<all.length;j++){const b=all[j];
    const dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)>64||Math.abs(dy)>64)continue;
    const ra=(a.L+a.Wd)/4.2,rb=(b.L+b.Wd)/4.2,d=hyp(dx,dy)||1;if(d>=ra+rb)continue;
    const ov=ra+rb-d,nx=dx/d,ny=dy/d;const ma=a.ai==='civ'?3:a.parked?2:1,mb=b.ai==='civ'?3:b.parked?2:1,tot=ma+mb;
    const ax2=a.x-nx*ov*mb/tot,ay2=a.y-ny*ov*mb/tot,bx2=b.x+nx*ov*ma/tot,by2=b.y+ny*ov*ma/tot;
    if(!carHits(a,ax2,ay2)){a.x=ax2;a.y=ay2}if(!carHits(b,bx2,by2)){b.x=bx2;b.y=by2}
    const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(rv<0){const jj=-1.4*rv;a.vx-=nx*jj*mb/tot;a.vy-=ny*jj*mb/tot;b.vx+=nx*jj*ma/tot;b.vy+=ny*jj*ma/tot;
      if(-rv>3&&(a===myCar||b===myCar)){sparks((a.x+b.x)/2,(a.y+b.y)/2,6);cam.shake+=-rv*0.6;noise(0.2,0.35,700)}
      for(const c of[a,b])if(c.ai!=='civ')c.spd=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
    }}}
  // peds (just scenery; they dive out of the way)
  for(const p of peds){
    if(p.dead){p.dead-=dt;continue}
    let sp=p.spd;
    const dme=hyp(p.x-myCar.x,p.y-myCar.y);if(dme<140&&hyp(myCar.vx,myCar.vy)>3){p.flee=60;p.fx=myCar.x;p.fy=myCar.y}
    if(p.flee>0){p.flee-=dt;sp=2.6;p.a=Math.atan2(p.y-p.fy,p.x-p.fx)}
    else{p.t-=dt;if(p.t<=0){p.t=60+ri(200);p.a=R()<0.7?Math.round(R()*4)*Math.PI/2:R()*6.283}}
    const nx=p.x+Math.cos(p.a)*sp*dt,ny=p.y+Math.sin(p.a)*sp*dt;
    if(p.flee>0?!solid(nx,ny):pedWalk(nx,ny)){p.x=nx;p.y=ny;p.ph+=0.2*dt*sp}else p.a+=Math.PI*(0.5+R());
    if(dme<24&&hyp(myCar.vx,myCar.vy)>4){p.dead=400;noise(0.12,0.2,900)}
  }
  // particles & skids
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.94;p.vy*=0.94;p.life-=dt;if(p.kind==='smoke')p.r+=0.12*dt}
  parts=parts.filter(p=>p.life>0);
  for(const s of skids)s.life-=dt;if(frame%60===0)skids=skids.filter(s=>s.life>0);
  // spawn/despawn scenery
  const vr=viewR();
  if(cars.filter(c=>c.ai==='civ').length<18)spawnCiv();
  if(peds.length<30)spawnPed();
  cars=cars.filter(c=>{if(c.parked)return true;const d=hyp(c.x-myCar.x,c.y-myCar.y);return d<vr+1000});
  peds=peds.filter(p=>hyp(p.x-myCar.x,p.y-myCar.y)<vr+900&&!(p.dead<0));
  // send my state to the host
  if(!NET.isHost&&t-NET.lastSt>(NET.hostConn&&NET.hostConn.relay?0.083:0.05)){NET.lastSt=t;sendHostFast({t:'st',ct:+t.toFixed(3),x:Math.round(myCar.x),y:Math.round(myCar.y),a:+myCar.a.toFixed(3),s:+myCar.spd.toFixed(2),b:boosting?1:0})}
  // camera
  const sp=hyp(myCar.vx,myCar.vy);
  const tz=Math.max(0.55,Math.min(1.15,Math.min(VW,VH)/720))*clamp(0.95-sp*0.03,0.5,1);
  cam.z+=(tz-cam.z)*0.04*dt;
  cam.x+=(myCar.x+myCar.vx*26-cam.x)*Math.min(1,0.1*dt);cam.y+=(myCar.y+myCar.vy*26-cam.y)*Math.min(1,0.1*dt);
  cam.shake*=Math.pow(0.88,dt);
  // audio
  if(AC){const at=AC.currentTime;
    engG.gain.setTargetAtTime(boosting?0.07:0.045,at,0.1);engO.frequency.setTargetAtTime(38+Math.abs(myCar.spd)*10,at,0.08);engF.frequency.setTargetAtTime(300+Math.abs(myCar.spd)*60+(boosting?900:0),at,0.1);
    let nd=1e9;if(me.team==='rob')for(const c of rcars)if(c.team==='cop')nd=Math.min(nd,hyp(c.x-myCar.x,c.y-myCar.y));
    sirG.gain.setTargetAtTime(nd<900?0.03*(1-nd/900):0,at,0.1);sirO.frequency.setTargetAtTime(Math.sin(frame*0.07)>0?740:980,at,0.02)}
}
function boostFlame(c){const ca=Math.cos(c.a),sa=Math.sin(c.a),bx=c.x-ca*c.L/2,by=c.y-sa*c.L/2;part(bx+(R()-.5)*8,by+(R()-.5)*8,-ca*(3+R()*3)+c.vx*0.5,-sa*(3+R()*3)+c.vy*0.5,10+R()*8,5+R()*4,R()<0.5?'#7ff6ff':'#ffd166','fire')}

// =====================================================================
//  RENDER
// =====================================================================
function drawZone(z){
  const p=Math.sin(frame*0.08)*0.5+0.5;
  ctx.fillStyle=`rgba(60,255,140,${0.12+p*0.08})`;circ(z.x,z.y,TUNE.zoneR);
  ctx.strokeStyle='#5dff8f';ctx.lineWidth=6;ctx.setLineDash([22,14]);ctx.lineDashOffset=-frame;ctx.beginPath();ctx.arc(z.x,z.y,TUNE.zoneR,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  const g=ctx.createLinearGradient(z.x,z.y-260,z.x,z.y);g.addColorStop(0,'rgba(93,255,143,0)');g.addColorStop(1,'rgba(93,255,143,.55)');ctx.fillStyle=g;ctx.fillRect(z.x-16,z.y-260,32,260);
  ctx.fillStyle='#eafff1';ctx.font='26px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('DROP-OFF',z.x,z.y);
}
function drawJail(){
  ctx.fillStyle='rgba(77,163,255,.13)';circ(JAIL.x,JAIL.y,TUNE.jailR);
  ctx.strokeStyle='#4da3ff';ctx.lineWidth=4;ctx.setLineDash([10,10]);ctx.beginPath();ctx.arc(JAIL.x,JAIL.y,TUNE.jailR,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#cfe5ff';ctx.font='20px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('JAIL',JAIL.x,JAIL.y+6);
}
function drawLoot(l){
  const b=Math.sin(frame*0.1+l.id)*4;
  ctx.fillStyle='rgba(255,214,10,.25)';circ(l.x,l.y,34+b);
  ctx.fillStyle='#b8862b';ctx.beginPath();ctx.ellipse(l.x,l.y+4-b,16,14,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#8a6420';ctx.fillRect(l.x-6,l.y-14-b,12,7);
  ctx.fillStyle='#fff4c2';ctx.font='bold 16px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',l.x,l.y+5-b);
  ctx.fillStyle='#ffe27a';ctx.font='700 13px Inter,sans-serif';ctx.fillText('$'+l.v.toLocaleString(),l.x,l.y-30-b);
}
function drawTag(c,name,col){
  ctx.font='700 13px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';
  const w=ctx.measureText(name).width+12;ctx.fillStyle='rgba(10,5,30,.7)';rr(c.x-w/2,c.y-46,w,18,6);ctx.fill();
  ctx.fillStyle=col;ctx.fillText(name,c.x,c.y-30);
  if(c.hasLoot){ctx.fillStyle='#ffd60a';ctx.font='16px Bungee,sans-serif';ctx.fillText('$',c.x+w/2+8,c.y-29)}
}
function render(){
  const night=nightLevel(),sun=sunsetLevel();
  const sx=(R()-.5)*cam.shake,sy=(R()-.5)*cam.shake;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,VW,VH);
  const z=cam.z;ctx.setTransform(DPR*z,0,0,DPR*z,DPR*(VW/2-(cam.x+sx)*z),DPR*(VH/2-(cam.y+sy)*z));
  const x0=cam.x-VW/2/z-80,y0=cam.y-VH/2/z-80,x1=cam.x+VW/2/z+80,y1=cam.y+VH/2/z+80;
  const inView=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
  drawGround(x0,y0,x1,y1);
  ctx.lineWidth=4;ctx.lineCap='round';for(const s of skids){if(s.life<=0||!inView(s.a.x,s.a.y,0))continue;ctx.strokeStyle=`rgba(20,20,22,${Math.min(0.4,s.life/900*0.4)})`;ctx.beginPath();ctx.moveTo(s.a.x,s.a.y);ctx.lineTo(s.b.x,s.b.y);ctx.stroke()}
  if(mode==='play'){
    if(inView(JAIL.x,JAIL.y,200))drawJail();
    if(G){if(inView(G.zone.x,G.zone.y,300))drawZone(G.zone);for(const l of G.loot)if(inView(l.x,l.y,60))drawLoot(l)}
  }
  for(const p of peds)if(inView(p.x,p.y,20))drawPed(p);
  for(const c of cars)if(inView(c.x,c.y,40))drawCar(c);
  // other players
  for(const c of rcars){if(!inView(c.x,c.y,60))continue;ctx.globalAlpha=c.ghost?0.5:1;drawCar(c);ctx.globalAlpha=1}
  if(myCar&&mode==='play'){
    if(Date.now()%400<200||ghostLocalUntil<nowS())ctx.globalAlpha=ghostLocalUntil>nowS()?0.55:1;
    drawCar(myCar);ctx.globalAlpha=1;
    if(me.loot){ctx.fillStyle='#ffd60a';ctx.font='20px Bungee,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',myCar.x,myCar.y-34)}
  }
  for(const p of parts){if(p.kind==='smoke')continue;const a=p.life/p.max;ctx.globalAlpha=a;ctx.fillStyle=p.col;circ(p.x,p.y,p.kind==='fire'?p.r*(0.5+a*0.5):p.r)}ctx.globalAlpha=1;
  const vis=buildings.filter(b=>b.x+b.w>x0-250&&b.x<x1+250&&b.y+b.h>y0-250&&b.y<y1+250);
  drawBuildingShadows(vis);
  vis.sort((a,b)=>hyp(b.x+b.w/2-cam.x,b.y+b.h/2-cam.y)-hyp(a.x+a.w/2-cam.x,a.y+a.h/2-cam.y));
  for(const b of vis)drawBuilding(b,night);
  {const bx0=clamp(Math.floor(x0/T/10),0,NB-1),bx1=clamp(Math.floor(x1/T/10),0,NB-1),by0=clamp(Math.floor(y0/T/10),0,NB-1),by1=clamp(Math.floor(y1/T/10),0,NB-1);
    for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++)for(const t of treeB[by*NB+bx])if(inView(t.x,t.y,40))drawTree(t)}
  // name tags above the roofs so you can always find people
  for(const c of rcars){if(!inView(c.x,c.y,60))continue;const nm=nameOf(c.pid)+(c.jailed?' (jail)':'');drawTag(c,nm,c.team==='cop'?'#9cc8ff':'#ff9fd0')}
  if(sun>0){ctx.fillStyle=`rgba(255,110,70,${sun*0.13})`;ctx.fillRect(x0,y0,x1-x0,y1-y0)}
  if(night>0.02&&FX.low){ctx.fillStyle=`rgba(12,8,48,${night*0.4})`;ctx.fillRect(x0,y0,x1-x0,y1-y0)}
  else if(night>0.02){
    ctx.fillStyle=`rgba(12,8,48,${night*0.55})`;ctx.fillRect(x0,y0,x1-x0,y1-y0);
    ctx.globalCompositeOperation='lighter';
    const g0=nodeNear(x0,y0),g1=nodeNear(x1,y1);for(let gi=g0.gi;gi<=g1.gi;gi++)for(let gj=g0.gj;gj<=g1.gj;gj++){const n=NC(gi,gj);if(!inView(n.x,n.y,200))continue;for(const[dx,dy]of[[-1,-1],[1,1]]){const lx=n.x+dx*T*1.1,ly=n.y+dy*T*1.1;const g=ctx.createRadialGradient(lx,ly,0,lx,ly,150);g.addColorStop(0,`rgba(255,190,110,${0.28*night})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(lx-150,ly-150,300,300)}}
    const lit=[...(myCar?[myCar]:[]),...rcars,...cars.filter(c=>c.ai)];
    for(const c of lit){if(!inView(c.x,c.y,200))continue;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
      const g=ctx.createRadialGradient(c.L/2,0,0,c.L/2,0,190);g.addColorStop(0,`rgba(255,240,190,${0.4*night})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(c.L/2,-6);ctx.lineTo(c.L/2+190,-70);ctx.lineTo(c.L/2+190,70);ctx.lineTo(c.L/2,6);ctx.fill();
      if(c.cop){const f=(frame>>3)%2;const g2=ctx.createRadialGradient(0,0,0,0,0,90);g2.addColorStop(0,f?`rgba(255,40,80,${0.5*night+0.1})`:`rgba(40,110,255,${0.5*night+0.1})`);g2.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g2;ctx.fillRect(-90,-90,180,180)}
      ctx.restore()}
    for(const p of parts)if(p.kind==='fire'){const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);g.addColorStop(0,`rgba(120,220,255,${0.3*p.life/p.max})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(p.x-p.r*4,p.y-p.r*4,p.r*8,p.r*8)}
    ctx.globalCompositeOperation='source-over';
  }
  if(mode==='play'){drawHUD();if(mapOpen)drawBigMap();if(showBoard)drawBoard()}
}

// ---------------- what each team can see on the map ----------------
function visibleOnMap(c){
  if(c.team===me.team)return true;
  const d=myCar?hyp(c.x-myCar.x,c.y-myCar.y):1e9;
  if(me.team==='cop')return c.hasLoot||d<TUNE.revealR;    // loot carriers glow on every cop's radar
  return d<TUNE.revealR*1.2;                               // robbers hear nearby sirens
}
function objective(){
  if(!G||!myCar)return null;
  if(me.team==='rob'){
    if(jailedLocal)return null;
    if(me.loot)return{x:G.zone.x,y:G.zone.y,col:'#5dff8f',label:'DROP-OFF'};
    const jailedMate=rcars.find(c=>c.team==='rob'&&c.jailed);
    let best=null,bd=1e18;for(const l of G.loot){const d=hyp(l.x-myCar.x,l.y-myCar.y);if(d<bd){bd=d;best=l}}
    if(jailedMate&&(!best||hyp(JAIL.x-myCar.x,JAIL.y-myCar.y)<bd*0.8))return{x:JAIL.x,y:JAIL.y,col:'#ff9fd0',label:'JAILBREAK'};
    return best?{x:best.x,y:best.y,col:'#ffd60a',label:'LOOT'}:null;
  }
  let best=null,bd=1e18;for(const c of rcars){if(c.team!=='rob'||c.jailed||!visibleOnMap(c))continue;let d=hyp(c.x-myCar.x,c.y-myCar.y);if(c.hasLoot)d*=0.5;if(d<bd){bd=d;best=c}}
  if(best)return{x:best.x,y:best.y,col:best.hasLoot?'#ffd60a':'#ff9fd0',label:best.hasLoot?'LOOT CARRIER':'ROBBER'};
  return{x:G.zone.x,y:G.zone.y,col:'#5dff8f',label:'GUARD DROP-OFF'};
}
function drawHUD(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const sm=VW<640;
  ctx.shadowColor='#000';ctx.shadowBlur=4;
  // top centre: clock and the robbers' haul
  if(G){
    const mm=Math.floor(G.time/60),ss=G.time%60;
    ctx.textAlign='center';ctx.textBaseline='top';ctx.font=`${sm?22:30}px Bungee,Impact,sans-serif`;ctx.fillStyle=G.time<30&&frame%30<15?'#ff4d4d':'#fff';
    ctx.fillText(`${mm}:${String(ss).padStart(2,'0')}`,VW/2,10);
    const bw=Math.min(380,VW*0.6),bx=VW/2-bw/2,by=sm?40:48;
    ctx.shadowBlur=0;ctx.fillStyle='rgba(10,5,30,.7)';rr(bx,by,bw,20,10);ctx.fill();
    ctx.fillStyle='#5dff8f';const f=clamp(G.bank/G.goal,0,1);if(f>0){rr(bx+3,by+3,(bw-6)*f,14,7);ctx.fill()}
    ctx.fillStyle='#fff';ctx.font='700 12px Inter,sans-serif';ctx.textBaseline='middle';ctx.fillText(`ROBBERS $${G.bank.toLocaleString()} / $${G.goal.toLocaleString()}`,VW/2,by+10);
    ctx.font=`600 ${sm?11:12}px Inter,sans-serif`;ctx.fillStyle='#c9ffd9';ctx.textBaseline='top';ctx.fillText(`Drop-off moves in ${G.zone.t}s`,VW/2,by+24);
  }
  // team badge + boost
  ctx.shadowBlur=0;
  const cop=me.team==='cop';
  ctx.textAlign='right';ctx.textBaseline='top';ctx.font=`${sm?16:20}px Bungee,sans-serif`;ctx.fillStyle=cop?'#4da3ff':'#ff4fa3';ctx.fillText(cop?'COP':'ROBBER',VW-16,14);
  ctx.font='600 12px Inter,sans-serif';ctx.fillStyle='#ddd';ctx.fillText(me.name+(NET.offline?' · practice':' · room '+NET.code),VW-16,sm?34:40);
  {const pg=NET.isHost?'host':(NET.ping?NET.ping+'ms':'…')+(NET.hostConn&&NET.hostConn.relay?' via relay':'');ctx.font='600 11px Inter,sans-serif';ctx.fillStyle=!NET.isHost&&NET.ping>200?'#ff9a9a':'#9a8fb5';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText((NET.offline?'':'ping '+pg+' · ')+fpsShow+' fps',VW/2,sm?86:100);ctx.textAlign='right'}
  const mph=myCar?Math.round(Math.abs(myCar.spd)*9):0;
  ctx.font=`${sm?18:24}px Bungee,sans-serif`;ctx.fillStyle='#fff';ctx.fillText(mph+' MPH',VW-16,sm?52:60);
  {const bw=sm?120:170,bx=VW-16-bw,by=sm?78:92;ctx.fillStyle='rgba(10,5,30,.7)';rr(bx,by,bw,14,7);ctx.fill();
    ctx.fillStyle=boostLock?'#ff7070':boosting?'#ffffff':'#7ff6ff';if(boost>0.01){rr(bx+2,by+2,(bw-4)*boost,10,5);ctx.fill()}
    ctx.fillStyle='#fff';ctx.font='700 11px Inter,sans-serif';ctx.textAlign='right';ctx.fillText(isTouch?'BOOST':'BOOST [SHIFT]',VW-16,by+18)}
  if(me.loot){ctx.textAlign='right';ctx.font=`${sm?16:20}px Bungee,sans-serif`;ctx.fillStyle='#ffd60a';ctx.fillText('CARRYING $'+me.loot.toLocaleString(),VW-16,sm?112:130)}
  // cuff meter: shows when a cop is on you, or when you are cuffing someone
  if(G){
    let m=0,label='';
    if(me.team==='rob'&&G.meters[me.id]){m=G.meters[me.id];label='COP ON YOU! BOOST AWAY!'}
    else if(me.team==='cop'){for(const id in G.meters){const c=rcars.find(r=>r.pid===id);if(c&&myCar&&hyp(c.x-myCar.x,c.y-myCar.y)<TUNE.arrestR+30&&G.meters[id]>m){m=G.meters[id];label='CUFFING '+nameOf(id).toUpperCase()+'…'}}}
    if(m>0){const cx=VW/2,cy=VH*0.68;ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.arc(cx,cy,30,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#4da3ff';ctx.beginPath();ctx.arc(cx,cy,30,-Math.PI/2,-Math.PI/2+Math.PI*2*m);ctx.stroke();
      ctx.fillStyle='#fff';ctx.font='700 14px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.shadowBlur=4;ctx.fillText(label,cx,cy+40);ctx.shadowBlur=0}
  }
  if(jailedLocal){ctx.fillStyle='rgba(20,40,90,.35)';ctx.fillRect(0,0,VW,VH);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${Math.min(56,VW/9)}px Bungee,sans-serif`;ctx.fillStyle='#9cc8ff';ctx.fillText('IN JAIL '+(me.jail||0)+'s',VW/2,VH*0.32);ctx.font='600 15px Inter,sans-serif';ctx.fillStyle='#fff';ctx.fillText('A teammate can drive into the jail circle to break you out.',VW/2,VH*0.32+44)}
  else if(ghostLocalUntil>nowS()){ctx.textAlign='center';ctx.textBaseline='top';ctx.font='700 14px Inter,sans-serif';ctx.fillStyle='#fff';ctx.fillText('Spawn protection '+Math.ceil(ghostLocalUntil-nowS())+'s',VW/2,VH*0.22)}
  // feed (left)
  ctx.textAlign='left';ctx.textBaseline='top';
  const mmSize=sm?120:170,mmX=16,mmY=isTouch?16:VH-mmSize-16;
  let fy=isTouch?mmY+mmSize+12:16;
  for(const f of feed){ctx.globalAlpha=Math.min(1,f.t/40);ctx.font=`600 ${sm?12:13}px Inter,sans-serif`;const w=ctx.measureText(f.text).width+16;ctx.fillStyle='rgba(10,5,30,.65)';rr(16,fy,w,22,6);ctx.fill();ctx.fillStyle=f.col;ctx.fillText(f.text,24,fy+4);fy+=26}ctx.globalAlpha=1;
  // minimap
  ctx.save();ctx.beginPath();ctx.arc(mmX+mmSize/2,mmY+mmSize/2,mmSize/2,0,Math.PI*2);ctx.clip();
  ctx.fillStyle='#1b7fb0';ctx.fillRect(mmX,mmY,mmSize,mmSize);
  const P=myCar||cam,span=70*MS,sc=mmSize/span;const srcX=P.x/T*MS-span/2,srcY=P.y/T*MS-span/2;
  ctx.imageSmoothingEnabled=false;ctx.drawImage(mm,srcX,srcY,span,span,mmX,mmY,mmSize,mmSize);ctx.imageSmoothingEnabled=true;
  const toMM=(x,y)=>[mmX+(x/T*MS-srcX)*sc,mmY+(y/T*MS-srcY)*sc];
  const edge=(x,y,col,r)=>{let[a,b]=toMM(x,y);const cx=mmX+mmSize/2,cy=mmY+mmSize/2,dx=a-cx,dy=b-cy,d=hyp(dx,dy),mr=mmSize/2-7;if(d>mr){a=cx+dx/d*mr;b=cy+dy/d*mr}ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(a,b,r||5,0,Math.PI*2);ctx.fill();ctx.stroke()};
  if(G){edge(G.zone.x,G.zone.y,'#5dff8f',6);edge(JAIL.x,JAIL.y,'#4da3ff',5);if(me.team==='rob')for(const l of G.loot){const[a,b]=toMM(l.x,l.y);ctx.fillStyle='#ffd60a';ctx.fillRect(a-3,b-3,6,6)}}
  for(const c of rcars){if(!visibleOnMap(c))continue;const col=c.team==='cop'?((frame>>3)%2?'#2d7dff':'#ff2d55'):(c.hasLoot?'#ffd60a':'#ff4fa3');const[a,b]=toMM(c.x,c.y);if(c.team===me.team||c.hasLoot)edge(c.x,c.y,col,4);else{ctx.fillStyle=col;circ(a,b,3.5)}}
  ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(mmX+mmSize/2,mmY+mmSize/2,mmSize/2,0,Math.PI*2);ctx.stroke();
  if(myCar){const[a,b]=toMM(myCar.x,myCar.y);ctx.save();ctx.translate(a,b);ctx.rotate(myCar.a);ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-5);ctx.lineTo(-2,0);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
  // arrow to the objective
  const ob=objective();
  if(ob&&myCar){const z=cam.z,sx2=VW/2+(ob.x-cam.x)*z,sy2=VH/2+(ob.y-cam.y)*z;const dist=Math.round(hyp(ob.x-myCar.x,ob.y-myCar.y)/T*4);
    if(sx2<30||sy2<30||sx2>VW-30||sy2>VH-30){const a=Math.atan2(sy2-VH/2,sx2-VW/2);const m=56;const ex=clamp(VW/2+Math.cos(a)*VW,m,VW-m),ey=clamp(VH/2+Math.sin(a)*VH,(sm?150:170),VH-m);
      ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=ob.col;ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-10,-13);ctx.lineTo(-4,0);ctx.lineTo(-10,13);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
      ctx.fillStyle=ob.col;ctx.font='700 11px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.shadowBlur=4;ctx.fillText(ob.label+' '+dist+'m',clamp(ex,60,VW-60),clamp(ey+18,0,VH-14));ctx.shadowBlur=0}}
  // big centre messages
  if(bigMsg){const a=Math.min(1,bigMsg.t/30);ctx.globalAlpha=a;ctx.textAlign='center';ctx.textBaseline='middle';const fs=Math.min(72,VW/8);ctx.font=`${fs}px Bungee,Impact,sans-serif`;ctx.lineWidth=8;ctx.strokeStyle='#14002e';ctx.strokeText(bigMsg.text,VW/2,VH*0.4);ctx.fillStyle=bigMsg.col;ctx.fillText(bigMsg.text,VW/2,VH*0.4);
    ctx.font=`700 ${Math.min(20,VW/26)}px Inter,sans-serif`;ctx.fillStyle='#fff';ctx.lineWidth=4;ctx.strokeText(bigMsg.sub,VW/2,VH*0.4+fs*0.72);ctx.fillText(bigMsg.sub,VW/2,VH*0.4+fs*0.72);ctx.globalAlpha=1}
  // touch controls
  if(isTouch){const B=btnLayout();
    if(joy.id!==null){ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(joy.ox,joy.oy,55,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.5)';circ(joy.ox+joy.x*55,joy.oy+joy.y*55,24)}
    else{ctx.fillStyle='rgba(255,255,255,.35)';ctx.font='600 12px Inter,sans-serif';ctx.textAlign='left';ctx.textBaseline='bottom';ctx.fillText('Drag left side to drive',16,VH-16)}
    const btn=(b,label,col,on)=>{ctx.fillStyle=on?col:'rgba(10,5,30,.55)';circ(b.x,b.y,b.r);ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font=`${Math.round(b.r*0.36)}px Bungee,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,b.x,b.y+1)};
    btn(B.boost,'BOOST','#7ff6ff',boosting);btn(B.brake,'DRIFT','#ffd166',tbtn.brake!==false);btn(B.map,'MAP','#7ff6ff',mapOpen);btn(B.board,'TAB','#fff',showBoard)}
  else if(frame<60*20){ctx.globalAlpha=Math.min(1,(60*20-frame)/60);ctx.textAlign='center';ctx.textBaseline='bottom';ctx.font='600 13px Inter,sans-serif';ctx.fillStyle='rgba(255,255,255,.9)';ctx.shadowBlur=4;
    ['WASD drive · SHIFT boost · SPACE drift','N city map · TAB scoreboard · H horn · M mute'].forEach((t,i)=>ctx.fillText(t,VW/2,VH-16-(1-i)*18));ctx.shadowBlur=0;ctx.globalAlpha=1}
}
function drawBigMap(){
  const sz=Math.min(VW,VH)*0.86,ox=(VW-sz)/2,oy=(VH-sz)/2,sc=sz/(W*T);
  ctx.fillStyle='rgba(8,4,24,.82)';ctx.fillRect(0,0,VW,VH);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(mm,0,0,W*MS,H*MS,ox,oy,sz,sz);ctx.imageSmoothingEnabled=true;
  ctx.strokeStyle='#7ff6ff';ctx.lineWidth=2;ctx.strokeRect(ox,oy,sz,sz);
  const dot=(x,y,col,r)=>{ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(ox+x*sc,oy+y*sc,r,0,Math.PI*2);ctx.fill();ctx.stroke()};
  if(G){ctx.strokeStyle='#5dff8f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(ox+G.zone.x*sc,oy+G.zone.y*sc,10,0,Math.PI*2);ctx.stroke();dot(G.zone.x,G.zone.y,'#5dff8f',5);dot(JAIL.x,JAIL.y,'#4da3ff',6);if(me.team==='rob')for(const l of G.loot)dot(l.x,l.y,'#ffd60a',4)}
  dot(HIDEOUT.x,HIDEOUT.y,'#ff9fd0',5);
  for(const c of rcars)if(visibleOnMap(c))dot(c.x,c.y,c.team==='cop'?'#2d7dff':(c.hasLoot?'#ffd60a':'#ff4fa3'),4);
  if(myCar){ctx.save();ctx.translate(ox+myCar.x*sc,oy+myCar.y*sc);ctx.rotate(myCar.a);ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-7);ctx.lineTo(-3,0);ctx.lineTo(-7,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
  ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#fff';ctx.font='15px Bungee,sans-serif';ctx.fillText('PORT SOLARA',VW/2,Math.max(4,oy-24));
  ctx.font='600 12px Inter,sans-serif';ctx.fillStyle='#ccc';ctx.textBaseline='bottom';ctx.fillText('green = drop-off · blue = jail · gold = loot · pink = hideout · '+(isTouch?'tap MAP':'N')+' to close',VW/2,Math.min(VH-2,oy+sz+20));
}
function drawBoard(){
  const w=Math.min(520,VW-30),rows=roster.length,h=70+rows*26,x=(VW-w)/2,y=Math.max(10,(VH-h)/2);
  ctx.fillStyle='rgba(10,5,30,.88)';rr(x,y,w,h,12);ctx.fill();
  ctx.textAlign='left';ctx.textBaseline='top';ctx.font='18px Bungee,sans-serif';ctx.fillStyle='#fff';ctx.fillText('SCOREBOARD',x+16,y+14);
  ctx.font='700 12px Inter,sans-serif';ctx.fillStyle='#aaa';ctx.fillText('NAME',x+16,y+44);ctx.textAlign='right';ctx.fillText('DELIVERED',x+w-150,y+44);ctx.fillText('ARRESTS',x+w-80,y+44);ctx.fillText('JAILED',x+w-16,y+44);
  const sorted=[...roster].sort((a,b)=>(a.team===b.team?0:a.team==='rob'?-1:1));
  sorted.forEach((p,i)=>{const ry=y+66+i*26;ctx.textAlign='left';ctx.fillStyle=p.team==='cop'?'#9cc8ff':'#ff9fd0';ctx.font='700 14px Inter,sans-serif';ctx.fillText((p.team==='cop'?'🚓 ':'💰 ')+p.name+(p.bot?' (AI)':'')+(p.id===me.id?' (you)':''),x+16,ry);
    ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText(p.team==='rob'?'$'+(p.$||0).toLocaleString():'-',x+w-150,ry);ctx.fillText(p.team==='cop'?String(p.ar||0):'-',x+w-80,ry);ctx.fillText(p.team==='rob'?String(p.bu||0):'-',x+w-16,ry)});
}

// =====================================================================
//  MENUS (HTML overlays)
// =====================================================================
const $=id=>document.getElementById(id);
function hideAll(){for(const id of['menu','lobby','end'])$(id).style.display='none'}
function menuError(t){$('menuMsg').textContent=t;$('menuMsg').className='msg err'}
function menuStatus(t){$('menuMsg').textContent=t;$('menuMsg').className='msg'}
function toMenu(msg){leaveNet();mode='menu';myCar=null;player.car=null;G=null;roster=[];remote.clear();rcars=[];hideAll();$('menu').style.display='flex';if(msg)menuError(msg);else menuStatus('')}
function readName(){let n=$('name').value.trim().slice(0,14);if(!n)n='Player'+(100+ri(900));me.name=n;try{localStorage.setItem('pch_name',n)}catch(e){}return n}
function enterLobby(){mode='lobby';myCar=null;player.car=null;G=null;rcars=[];remote.clear();jailedLocal=false;hideAll();$('lobby').style.display='flex';renderLobby()}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderLobby(){
  $('code').textContent=NET.offline?'PRACTICE':NET.code||'…';
  $('invite').style.display=NET.offline?'none':'';
  const lag=p=>p.ping?` <i style="color:${p.ping>250?'#ff9a9a':p.ping>120?'#ffd166':'#9fffbf'}">${p.ping}ms${p.via==='relay'?' relay':''}</i>`:'';
  const list=team=>roster.filter(p=>p.team===team).map(p=>`<li>${esc(p.name)}${p.bot?' <i>AI</i>':''}${p.id===me.id?' <b>(you)</b>':''}${p.id==='H'?' <i>host</i>':''}${lag(p)}</li>`).join('')||'<li class="empty">nobody yet</li>';
  $('copList').innerHTML=list('cop');$('robList').innerHTML=list('rob');
  const host=NET.isHost;
  $('hostOpts').style.display=host?'':'none';$('waitHost').style.display=host?'none':'';
  $('start').style.display=host?'':'none';$('shuffle').style.display=host&&!NET.offline?'':'none';
  $('lenSel').value=String(settings.len);$('botSel').value=String(settings.bots);
  $('joinCop').disabled=NET.offline;$('joinCop').classList.toggle('on',me.team==='cop');$('joinRob').classList.toggle('on',me.team==='rob');
  if(host){const ok=hostCanStart();$('start').disabled=!ok;$('startHint').textContent=ok?'':'Need at least 1 robber and 1 cop (an AI cop counts).'}
  else $('startHint').textContent='';
}
function showEnd(){
  hideAll();$('end').style.display='flex';const e=endInfo;
  const robWin=e.winner==='rob';
  $('endTitle').textContent=robWin?'ROBBERS WIN':'COPS WIN';$('endTitle').style.color=robWin?'#ff4fa3':'#4da3ff';
  $('endSub').textContent=robWin?`They got away with $${e.bank.toLocaleString()}.`:`Time ran out. The robbers only got $${e.bank.toLocaleString()} of $${e.goal.toLocaleString()}.`;
  const rob=e.ps.filter(p=>p.team==='rob').sort((a,b)=>b.$-a.$),cop=e.ps.filter(p=>p.team==='cop').sort((a,b)=>b.ar-a.ar);
  $('endStats').innerHTML=`<div><h3>Robbers</h3>${rob.map(p=>`<p>${esc(p.name)} <span>$${(p.$||0).toLocaleString()} · jailed ${p.bu||0}x</span></p>`).join('')||'<p>-</p>'}</div><div><h3>Cops</h3>${cop.map(p=>`<p>${esc(p.name)}${p.bot?' (AI)':''} <span>${p.ar||0} arrests</span></p>`).join('')||'<p>-</p>'}</div>`;
  $('again').style.display=NET.isHost?'':'none';$('endWait').style.display=NET.isHost?'none':'';
}
function wireMenus(){
  try{$('name').value=localStorage.getItem('pch_name')||''}catch(e){}
  const q=new URLSearchParams(location.search).get('room');if(q)$('joinCode').value=q.toUpperCase();
  $('hostBtn').onclick=()=>{initAudio();readName();menuStatus('Opening a room…');hostRoom(false)};
  $('joinBtn').onclick=()=>{initAudio();readName();joinRoom($('joinCode').value)};
  $('soloBtn').onclick=()=>{initAudio();readName();hostRoom(true)};
  $('joinCode').addEventListener('keydown',e=>{if(e.key==='Enter')$('joinBtn').click()});
  $('joinCop').onclick=()=>{if(NET.isHost)hostSetTeam('cop');else sendHost({t:'team',team:'cop'})};
  $('joinRob').onclick=()=>{if(NET.isHost)hostSetTeam('rob');else sendHost({t:'team',team:'rob'})};
  $('lenSel').onchange=e=>hostSettings('len',+e.target.value);
  $('botSel').onchange=e=>hostSettings('bots',+e.target.value);
  $('shuffle').onclick=()=>hostShuffle();
  $('start').onclick=()=>hostStart();
  $('leave').onclick=()=>toMenu('');
  $('invite').onclick=()=>{const url=location.origin+location.pathname+'?room='+NET.code;const done=()=>{$('invite').textContent='Link copied!';setTimeout(()=>$('invite').textContent='Copy invite link',1600)};try{navigator.clipboard.writeText(url).then(done,()=>prompt('Invite link:',url))}catch(e){prompt('Invite link:',url)}};
  $('again').onclick=()=>hostBackToLobby();
  $('endLeave').onclick=()=>toMenu('');
}

// =====================================================================
//  KEEPALIVE + BACKGROUND TABS
//  Browsers pause animation in hidden tabs. A tiny worker timer keeps the host's match running
//  (and everyone's keepalive pings going) while the tab is in the background.
// =====================================================================
function bgTick(){
  const t=nowS();
  if(!NET.isHost&&NET.hostConn&&NET.hostConn.open&&t-NET.lastPing>1){NET.lastPing=t;sendHost({t:'ping',c:+t.toFixed(3),p:NET.ping})}
  if(!NET.isHost&&NET.hostConn&&mode!=='menu'&&NET.lastHostMsg&&t-NET.lastHostMsg>20)toMenu('Lost connection to the host.');
  if(NET.isHost&&HS&&HS.phase==='play'){const since=t-(HS.lastTickAt||t);if(since>0.15){let left=Math.min(since,5)*FPS;while(left>0){const d=Math.min(2.5,left);hostTick(d);left-=d}}}
}
try{const src='let iv=null;onmessage=e=>{clearInterval(iv);iv=setInterval(()=>postMessage(0),e.data)}';
  const wk=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));wk.onmessage=bgTick;wk.postMessage(100)}
catch(e){setInterval(bgTick,100)}

// =====================================================================
//  LOOP
// =====================================================================
let last=performance.now();
let ftAvg=16,lowT=0,fpsShow=60;
function loop(now){
  const ms=now-last;const dt=Math.min(2.5,ms/16.667);last=now;
  if(ms<250){ftAvg+=(ms-ftAvg)*0.05;fpsShow=Math.round(1000/Math.max(1,ftAvg))}
  if(!FX.low&&mode==='play'&&ftAvg>24){lowT+=ms;if(lowT>3000){FX.low=true;resize();say('Lowered graphics to keep the game smooth','#aaa')}}else lowT=0;
  try{
    if(!(paused&&NET.offline)&&!(mapOpen&&NET.offline)){if(NET.isHost&&HS)hostTick(dt);update(dt)}
    if(mode==='play'||mode==='end')render();else renderBackdrop(dt);
  }catch(e){console.error(e)}
  requestAnimationFrame(loop);
}
function renderBackdrop(dt){ // slow drone shot over the city behind the menus
  cam.x+=1.2*dt;if(cam.x>180*T)cam.x=20*T;cam.y=100*T+Math.sin(frame*0.002)*30*T;cam.z=0.7;frame++;
  for(const c of cars)if(c.ai==='civ')civUpdate(c,dt);
  if(cars.filter(c=>c.ai==='civ').length<14){player.x=cam.x;player.y=cam.y;spawnCiv()}
  cars=cars.filter(c=>c.parked||hyp(c.x-cam.x,c.y-cam.y)<3000);
  render();
}
for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++){if(blocks[by*NB+bx]!=='lot')continue;
  for(let lx=3;lx<=8;lx++)for(const ly of[4,7])if(rnd()<0.5){const c=makeCar(rnd()*5|0,(bx*10+lx+0.5)*T,(by*10+ly+0.5)*T,ly===4?Math.PI/2:-Math.PI/2);c.parked=true;cars.push(c)}}
wireMenus();
requestAnimationFrame(loop);
window.__game={get mode(){return mode},me,NET,get HS(){return HS},get G(){return G},get myCar(){return myCar},get roster(){return roster},remote,keys,hostRoom,joinRoom,hostStart,hostSetTeam,hostSettings,hostBackToLobby,update,hostTick,render,TUNE,JAIL,HIDEOUT,get rcars(){return rcars},get jailedLocal(){return jailedLocal},sendHost,clientRecv,ZONE_SPOTS,LOOT_SPOTS};
