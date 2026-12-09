'use strict';
// ---- reused: setup+utils ----
// ================= setup =================
const FX={low:false};
const cv=document.getElementById('c');let ctx=cv.getContext('2d');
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
// ---- world: five maps, generated from a seed so every player builds the identical city ----
// ================= world =================
const T=64,NB=20,W=NB*10,H=NB*10;
const ROAD=0,SW=1,BLD=2,PARK=3,SAND=4,WATER=5,LOT=6,PLAZA=7,PIER=8,ICE=9,ROCK=10,FOREST=11,RAIL=12;
const map=new Uint8Array(W*H);
const buildings=[],blocks=[],zones=[];
const treeB=[];for(let i=0;i<NB*NB;i++)treeB.push([]);
const PAL=['#f7a8c4','#7fe0d6','#ffd27f','#c9a8ff','#ff9f80','#9fd8ff','#efeadb','#b5e48c','#ffb3a7','#a0f0c8'];
const PAL_DOWN=['#9fd8ff','#c9a8ff','#7fe0d6','#efeadb','#b8c4d6','#f7a8c4'];
const PAL_IND=['#9aa0a8','#b0a89a','#8f9aa3','#c2b8a3','#a3a8a0'];
const NEON=['#ff3df0','#00f0ff','#ffe600','#7cff4f','#ff6a00'];
// ---- the maps ----
// col: ground colours. tree: palm | pine | snowpine | cactus | oak. edge: what fills the strip west of the first road.
const MAPS=[
  {id:0,name:'Port Solara',sub:'Neon beach city',seed:90210,tree:'palm',edge:'beach',close:0.2,
   col:{bg:'#1d8fbf',road:'#3b3b45',sw:'#cfc6b6',sw2:'#bdb4a3',park:['#5cae52','#62b558'],sand:'#f2dca2',lot:'#50505a',plaza:['#d9c9a8','#e3d4b3'],rock:'#8f8a80',forest:'#2f6b3a',ice:'#cfe9f5',lines:'rgba(255,214,90,.85)',curb:'#a69d8c'},
   pal:PAL,pdName:'SOLARA PD',gasName:'PALM GAS',garName:['DOCKSIDE','GARAGE'],
   special:{pd:[[2,1],[16,10],[8,16]],hosp:[[5,5],[13,8],[17,17],[3,17]],garage:[[6,2],[12,14]],gas:[[3,4],[11,3],[16,15],[7,14]]},
   mega:[{kind:'stadium',bx:3,by:9},{kind:'plaza',bx:9,by:8}],
   block(bx,by,r){if(bx===0)return['beach','beach'];if(bx>=15&&by>=1&&by<=5)return['water','bay'];if(by===12&&bx>=3&&bx<=13)return['water','canal'];
     if(bx>=7&&bx<=12&&by>=6&&by<=11)return[r<0.07?'park':r<0.13?'lot':'tower','down'];if(bx>=14&&by>=13)return[r<0.05?'park':r<0.33?'lot':'ware','ind'];
     return[r<0.16?'park':r<0.26?'lot':'b','sub']}},
  {id:1,name:'Altstadt',sub:'European old town',seed:41771,tree:'oak',edge:'wall',close:0.3,
   col:{bg:'#3f6f8f',road:'#6d665f',sw:'#b9ad9c',sw2:'#a79a88',park:['#6a9a4e','#729f55'],sand:'#d8c59a',lot:'#7a736b',plaza:['#c9b89a','#bfae8f'],rock:'#8d8577',forest:'#3e6b3a',ice:'#cfe9f5',lines:null,cobble:1,curb:'#8f8475'},
   pal:['#f1e3c6','#e8c27a','#d98b5f','#c96f4a','#efd9b4','#b9c7a3','#e6b8a2','#d4a373','#f4d58d'],gable:1,pdName:'POLIZEI',gasName:'TANKSTELLE',garName:['WERKSTATT',''],
   special:{church:[[11,6]],pd:[[3,3],[11,11],[17,16]],hosp:[[5,13],[12,4]],garage:[[8,2],[18,10]],gas:[[2,17],[17,7]],hide:[[2,9]],station:[[9,15]]},
   mega:[{kind:'square',bx:6,by:7},{kind:'castle',bx:15,by:2}],
   block(bx,by,r){if(bx===0)return['edge','edge'];if(bx===14)return['water','river'];if(bx>=5&&bx<=10&&by>=4&&by<=12)return[r<0.06?'park':r<0.1?'lot':'old','down'];
     return[r<0.14?'park':r<0.24?'lot':'old','sub']}},
  {id:2,name:'Frostpine',sub:'Snowy mountain town',seed:77003,tree:'snowpine',edge:'mount',close:0.25,
   col:{bg:'#9fb8c9',road:'#5b6170',sw:'#dde6ee',sw2:'#c7d3de',park:['#f4f8fb','#eef3f8'],sand:'#eef3f8',lot:'#6a7080',plaza:['#e3e9ef','#d9e1e8'],rock:'#7b8290',forest:'#2e5a46',ice:'#bfe3f2',lines:'rgba(255,214,90,.8)',snow:1,curb:'#b8c4cf'},
   pal:['#8b5a3c','#a0522d','#6f4e37','#c2a27a','#7a8b99','#b5651d','#9c6b4a'],gable:1,pdName:'FROSTPINE PD',gasName:'SUMMIT GAS',garName:['ALPINE','GARAGE'],
   special:{pd:[[2,9],[10,7],[17,17]],hosp:[[6,14],[13,3]],garage:[[5,4],[11,15]],gas:[[9,11],[18,8]],hide:[[2,18]]},
   mega:[{kind:'ski',bx:7,by:1}],
   block(bx,by,r){if(bx===0)return['edge','edge'];if(by===0)return['mount','mount'];
     if((bx>=3&&bx<=4&&by>=5&&by<=6)||(bx>=12&&bx<=13&&by>=9&&by<=10)||(bx>=15&&bx<=17&&by===14))return['mount','mount'];
     if(bx>=14&&bx<=16&&by>=4&&by<=6)return['lake','lake'];
     if(bx>=8&&bx<=12&&by>=11&&by<=15)return[r<0.1?'park':r<0.2?'lot':'b','down'];
     return[r<0.22?'park':r<0.32?'lot':r<0.6?'cabin':'b','sub']}},
  {id:3,name:'Dust Springs',sub:'Desert city',seed:51515,tree:'cactus',edge:'canyon',close:0.15,
   col:{bg:'#c98a5a',road:'#4a4642',sw:'#d8c3a0',sw2:'#c8b28c',park:['#d9b77c','#d4b176'],sand:'#e5c48f',lot:'#5c5650',plaza:['#d8bf94','#cfb489'],rock:'#b0643c',forest:'#5a7a3a',ice:'#cfe9f5',lines:'rgba(255,255,255,.8)',curb:'#b89f7a'},
   pal:['#e0a96d','#d4845a','#f2c894','#c97b4f','#e8d3b0','#9fc5c0','#d9a86c'],pdName:'SHERIFF',gasName:'ROUTE 66 GAS',garName:['DUSTY\'S','GARAGE'],
   special:{pd:[[2,12],[10,9],[17,2]],hosp:[[12,6],[7,16]],garage:[[5,10],[14,15]],gas:[[3,8],[11,4],[16,10]],motel:[[6,5],[13,13],[9,18]],hide:[[1,1]]},
   mega:[],
   block(bx,by,r){if(bx===0)return['edge','edge'];
     if((bx>=3&&bx<=4&&by>=2&&by<=3)||(bx>=15&&bx<=16&&by>=4&&by<=5)||(bx>=4&&bx<=5&&by>=14&&by<=15)||(bx===18&&by>=11&&by<=12))return['mesa','mesa'];
     if(bx>=8&&bx<=12&&by>=7&&by<=11)return[r<0.08?'lot':'b','down'];if(bx>=14&&by>=13)return[r<0.3?'lot':'ware','ind'];
     return[r<0.55?'dune':r<0.68?'lot':'b','sub']}},
  {id:4,name:'Timberline',sub:'Forest national park',seed:30333,tree:'pine',edge:'forest',close:0.35,
   col:{bg:'#2d6a8a',road:'#8a6a48',sw:'#7fa25a',sw2:'#76994f',park:['#6aa04e','#72a755'],sand:'#d8c59a',lot:'#7b6a55',plaza:['#9b8462','#937c5a'],rock:'#7d7468',forest:'#1f4a2c',ice:'#cfe9f5',lines:null,dirt:1,curb:'#6d8f4b'},
   pal:['#8b5a3c','#a0522d','#6f4e37','#b07a4f','#7f8f6a','#9c6b4a','#c2a27a'],gable:1,pdName:'RANGER STATION',gasName:'TRAIL GAS',garName:['TIMBER','GARAGE'],
   special:{pd:[[2,2],[10,10],[17,4]],hosp:[[13,13],[6,16]],garage:[[14,11],[3,13]],gas:[[11,16],[16,8]],hide:[[18,18]],camp:[[8,5],[3,7],[16,16],[9,3]]},
   mega:[],
   block(bx,by,r){if(bx===0)return['edge','edge'];if(bx>=4&&bx<=7&&by>=4&&by<=6)return['water','lake'];
     if(bx>=12&&bx<=15&&by>=12&&by<=15)return[r<0.15?'lot':'b','down'];
     return[r<0.5?'forest':r<0.62?'park':r<0.72?'lot':'cabin','sub']}}];
let MAPID=0,TH=MAPS[0];
let SPECIAL={},MEGA=[],HOSPS=[],PDS=[],GARAGES=[],HIDES=[],GAS=[];
const CLOSED=new Set(),REMOVED=new Set(),CURVES=new Map(),SOLIDS=[],solidB=[],ROUNDABOUTS=[],POI=[],BOATS=[],beachB=[],TUNNELS=[],PIERS=[],LIFEGUARDS=[],RAILS=[],CAMPS=[],LIFTS=[];
for(let i=0;i<NB*NB;i++)solidB.push([]);for(let i=0;i<NB;i++)beachB.push([]);
const CR=4*T;
const DIRS0=[[1,0],[0,1],[-1,0],[0,-1]];
const segKey=(gi,gj,d)=>d===0?'H'+gi+','+gj:d===2?'H'+(gi-1)+','+gj:d===1?'V'+gi+','+gj:'V'+gi+','+(gj-1);
const validNodeRaw=(gi,gj)=>gi>=1&&gi<=NB-1&&gj>=0&&gj<=NB-1&&!REMOVED.has(gi+','+gj);
function edgeOpen(gi,gj,d){const a=gi+DIRS0[d][0],b=gj+DIRS0[d][1];return validNodeRaw(gi,gj)&&validNodeRaw(a,b)&&!CLOSED.has(segKey(gi,gj,d))}
function nodeDeg(gi,gj){let n=0;for(let d=0;d<4;d++)if(edgeOpen(gi,gj,d))n++;return n}
function graphConnected(){const seen=new Set(['1,0']),q=[[1,0]];while(q.length){const[a,b]=q.pop();for(let d=0;d<4;d++)if(edgeOpen(a,b,d)){const k=(a+DIRS0[d][0])+','+(b+DIRS0[d][1]);if(!seen.has(k)){seen.add(k);q.push([a+DIRS0[d][0],b+DIRS0[d][1]])}}}return seen.size===(NB-1)*NB-REMOVED.size}
const segClosedAtTile=(x,y)=>{const lx=x%10,ly=y%10,gi=(x/10|0),gj=(y/10|0);
  if(ly<2&&lx>=2)return CLOSED.has('H'+gi+','+gj);
  if(lx<2&&ly>=2)return CLOSED.has('V'+gi+','+gj);
  if(lx<2&&ly<2)return REMOVED.has(gi+','+gj);
  return false};
function addSolid(o){SOLIDS.push(o);const R0=Math.max(o.rx,o.ry);const b0x=clamp(Math.floor((o.x-R0)/T/10),0,NB-1),b1x=clamp(Math.floor((o.x+R0)/T/10),0,NB-1),b0y=clamp(Math.floor((o.y-R0)/T/10),0,NB-1),b1y=clamp(Math.floor((o.y+R0)/T/10),0,NB-1);for(let by=b0y;by<=b1y;by++)for(let bx=b0x;bx<=b1x;bx++)solidB[by*NB+bx].push(o);return o}
const megaC=m=>({x:(m.bx*10+11)*T,y:(m.by*10+11)*T});
const blockC=(bx,by)=>({x:(bx*10+6)*T,y:(by*10+6)*T});
const tileAt=(px,py)=>{const x=Math.floor(px/T),y=Math.floor(py/T);if(x<0||y<0||x>=W||y>=H)return ROCK;return map[y*W+x]};
function inShape(o,px,py){const dx=(px-o.x)/o.rx,dy=(py-o.y)/o.ry;return o.rect?Math.abs(dx)<1&&Math.abs(dy)<1:dx*dx+dy*dy<1}
const solid=(px,py)=>{const t=tileAt(px,py);if(t===BLD||t===WATER||t===ROCK||t===FOREST)return true;
  const bx=Math.floor(px/T/10),by=Math.floor(py/T/10);if(bx<0||by<0||bx>=NB||by>=NB)return false;
  for(const o of solidB[by*NB+bx])if(inShape(o,px,py))return true;return false};
const pedWalk=(px,py)=>{const t=tileAt(px,py);return(t===SW||t===PARK||t===SAND||t===LOT||t===PLAZA||t===PIER)&&!solid(px,py)};
const isSW=(px,py)=>tileAt(px,py)===SW;
function addBld(tx,ty,tw,th,kind,zone){
  const pal=TH.id===0?(zone==='down'?PAL_DOWN:zone==='ind'?PAL_IND:PAL):zone==='ind'?PAL_IND:TH.pal;
  const col=kind==='pd'?(TH.id===4?'#5b4a32':'#2d4f8a'):kind==='hosp'?'#f2f2f2':kind==='garage'?'#7c818c':kind==='station'?'#b88a5a':kind==='lodge'?'#7a4a2a':kind==='motel'?'#f2c894':pal[rnd()*pal.length|0];
  const tall=TH.id===0?(zone==='down'?130+rnd()*260:zone==='ind'?30+rnd()*40:28+rnd()*(rnd()<0.12?160:80)):TH.id===1?(zone==='down'?70+rnd()*60:45+rnd()*45):TH.id===2?(kind==='cabin'?24:zone==='down'?50+rnd()*50:30+rnd()*30):TH.id===3?(zone==='down'?30+rnd()*50:zone==='ind'?30+rnd()*30:20+rnd()*20):(kind==='cabin'?22:30+rnd()*25);
  const hgt=kind&&kind!=='cabin'?70:tall;
  const b={x:tx*T+4,y:ty*T+4,w:tw*T-8,h:th*T-8,col,wall:shade(col,-0.32),wall2:shade(col,-0.5),rim:shade(col,-0.14),hgt,kind,
    floors:Math.max(1,Math.round(hgt/26)),neon:NEON[rnd()*NEON.length|0],ac:[],pad:TH.id===0&&hgt>200&&rnd()<0.6,gable:!!TH.gable&&!kind,snowy:!!TH.col.snow};
  const nac=TH.gable?0:rnd()*4|0;for(let i=0;i<nac;i++)b.ac.push([rnd()*(b.w-34)+10,rnd()*(b.h-30)+10]);
  for(let y=ty;y<ty+th;y++)for(let x=tx;x<tx+tw;x++)map[y*W+x]=BLD;
  buildings.push(b);return b;
}
function resetWorld(){
  map.fill(0);buildings.length=0;blocks.length=0;zones.length=0;for(const b of treeB)b.length=0;
  CLOSED.clear();REMOVED.clear();CURVES.clear();SOLIDS.length=0;for(const b of solidB)b.length=0;ROUNDABOUTS.length=0;POI.length=0;BOATS.length=0;for(const b of beachB)b.length=0;
  TUNNELS.length=0;PIERS.length=0;LIFEGUARDS.length=0;RAILS.length=0;CAMPS.length=0;LIFTS.length=0;
  RAMPS.length=0;PADS.length=0;PROPS.length=0;for(const b of propB)b.length=0;for(const b of lampB)b.length=0;ANIMALS.length=0;CHURCH=null;SQ_SPOT=null;
}
// ---- things that make the maps fun to drive: ramps, boost pads, props you can smash, animals, lamps ----
const RAMPS=[],PADS=[],PROPS=[],propB=[],lampB=[],ANIMALS=[];for(let i=0;i<NB*NB;i++){propB.push([]);lampB.push([])}
let CHURCH=null,SQ_SPOT=null;
const PROP_KINDS={1:['barrel','flower','cafe','crate'],2:['snowman','iceblock','barrier','snowman'],3:['oilbarrel','cone','tire','cactus'],4:['hay','logs','bin','mailbox']};
function placeFun(){
  const segs=[];
  for(let gj=0;gj<NB;gj++)for(let gi=1;gi<NB;gi++)for(const d of[0,1]){if(!edgeOpen(gi,gj,d))continue;const a=gi+DIRS0[d][0],b=gj+DIRS0[d][1];
    if(CURVES.has(gi+','+gj)||CURVES.has(a+','+b))continue;const n=NC(gi,gj),m=NC(a,b);const mx=(n.x+m.x)/2,my=(n.y+m.y)/2;
    if(TUNNELS.some(t=>mx>t.x-T&&mx<t.x+t.w+T&&my>t.y-T&&my<t.y+t.h+T))continue;if(TH.id===1&&Math.abs(my-151*T)<2*T)continue;segs.push({d,mx,my})}
  for(let i=segs.length-1;i>0;i--){const j=rnd()*(i+1)|0;[segs[i],segs[j]]=[segs[j],segs[i]]}
  const nR=TH.id===0?8:18,nP=TH.id===0?12:22;let k=0;
  for(;k<nR&&k<segs.length;k++){const s=segs[k];RAMPS.push({x:s.mx,y:s.my,a:s.d?Math.PI/2:0,w:2*T-14,l:70,pow:1})}
  for(let i=0;i<nP&&k<segs.length;i++,k++){const s=segs[k],dir=rnd()<0.5?1:-1;const D=s.d?[0,dir]:[dir,0];
    PADS.push({x:s.mx-D[1]*T/2+D[0]*T*1.6,y:s.my+D[0]*T/2+D[1]*T*1.6,a:Math.atan2(D[1],D[0])})}
  if(TH.id===0)return;
  // props along the streets
  const kinds=PROP_KINDS[TH.id];
  const road=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&map[y*W+x]===ROAD;
  for(let y=1;y<H-1;y++)for(let x=11;x<W-1;x++){const t=map[y*W+x];if(!(t===SW||t===PLAZA||(TH.id===4&&t===PARK)||(TH.id===3&&t===SAND)))continue;
    if(!(road(x+1,y)||road(x-1,y)||road(x,y+1)||road(x,y-1)))continue;if(rnd()>0.045)continue;
    const px=(x+0.5)*T,py=(y+0.5)*T;if(solid(px,py))continue;const p={kind:kinds[rnd()*kinds.length|0],x:px,y:py,x0:px,y0:py,a:rnd()*6,z:0,vz:0,vx:0,vy:0,spin:0,hit:0};
    PROPS.push(p);propB[(y/10|0)*NB+(x/10|0)].push(p)}
  // street lamps (old town and the snowy village)
  if(TH.id===1||TH.id===2)for(let y=0;y<H;y++)for(let x=10;x<W;x++){if(map[y*W+x]!==SW)continue;const lx=x%10,ly=y%10;if(!((lx===2||lx===9)&&ly%3===1||(ly===2||ly===9)&&lx%3===1))continue;lampB[(y/10|0)*NB+(x/10|0)].push({x:(x+0.5)*T+(lx===2?-18:lx===9?18:0),y:(y+0.5)*T+(ly===2?-18:ly===9?18:0)})}
  // animals in the park
  if(TH.id===4)for(let i=0;i<60&&ANIMALS.length<40;i++){const x=(12+rnd()*186)*T,y=(2+rnd()*196)*T;if(tileAt(x,y)!==PARK||solid(x,y))continue;ANIMALS.push({kind:rnd()<0.1?'bear':'deer',x,y,a:rnd()*6,sp:0,t:rnd()*5})}
  // off-road jumps
  if(TH.id===3){let n=0;for(let i=0;i<400&&n<10;i++){const x=(12+rnd()*186)*T,y=(2+rnd()*196)*T;if(tileAt(x,y)!==SAND||solid(x,y)||blocks[(y/T/10|0)*NB+(x/T/10|0)]!=='dune')continue;
    if(RAMPS.some(r=>hyp(r.x-x,r.y-y)<600))continue;RAMPS.push({x,y,a:rnd()<0.5?0:Math.PI/2,w:110,l:90,pow:1.3,dirt:1});n++}}
}
function nearestOpen(x,y,pred){const tx=Math.floor(x/T),ty=Math.floor(y/T);for(let r=0;r<12;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const X=tx+dx,Y=ty+dy;if(X<0||Y<0||X>=W||Y>=H)continue;
  const px=(X+0.5)*T,py=(Y+0.5)*T,t=map[Y*W+X];if(!solid(px,py)&&t!==ROAD&&(!pred||pred(t)))return{x:px,y:py}}return{x,y}}
const ROADLESS=new Set(['mount','mesa','forest','water','lake','edge']);
function buildWorld(id){
  TH=MAPS[id]||MAPS[0];MAPID=TH.id;seed=TH.seed;resetWorld();
  SPECIAL={pd:[],hosp:[],garage:[],gas:[],...JSON.parse(JSON.stringify(TH.special))};MEGA=TH.mega;
  // ---- blocks ----
  for(let by=0;by<NB;by++)for(let bx=0;bx<NB;bx++){const r=rnd();const[k,z]=TH.block(bx,by,r);blocks[by*NB+bx]=k;zones[by*NB+bx]=z}
  for(const kind in SPECIAL)for(const[bx,by]of SPECIAL[kind])blocks[by*NB+bx]=kind;
  for(const m of MEGA)for(let j=0;j<2;j++)for(let i=0;i<2;i++)blocks[(m.by+j)*NB+m.bx+i]=m.kind;
  // ---- streets: mega landmarks swallow the streets between their blocks; some segments become plazas ----
  for(const m of MEGA){const gi=m.bx+1,gj=m.by+1;REMOVED.add(gi+','+gj);CLOSED.add('H'+m.bx+','+gj);CLOSED.add('H'+(m.bx+1)+','+gj);CLOSED.add('V'+gi+','+m.by);CLOSED.add('V'+gi+','+(m.by+1))}
  if(TH.id===1)for(let gi=1;gi<NB;gi++)CLOSED.add('H'+gi+',15');   // the railway runs along this row (crossings stay open)
  {const ok=k=>k==='b'||k==='tower'||k==='ware'||k==='park'||k==='lot'||k==='old'||k==='cabin'||k==='dune'||k==='forest';
    const blkOK=(bx,by)=>bx>=1&&by>=0&&bx<NB&&by<NB&&ok(blocks[by*NB+bx]);
    const segs=[];for(let gj=1;gj<NB-1;gj++)for(let gi=2;gi<NB-1;gi++){segs.push([gi,gj,0]);segs.push([gi,gj,1])}
    for(const[gi,gj,d]of segs){
      if(rnd()>TH.close)continue;
      if(d===0&&!(blkOK(gi,gj-1)&&blkOK(gi,gj)))continue;
      if(d===1&&!(blkOK(gi-1,gj)&&blkOK(gi,gj)))continue;
      const k=segKey(gi,gj,d);if(CLOSED.has(k))continue;CLOSED.add(k);
      const a=gi+DIRS0[d][0],b=gj+DIRS0[d][1];
      if(nodeDeg(gi,gj)<2||nodeDeg(a,b)<2||!graphConnected())CLOSED.delete(k);
    }}
  // every L-bend becomes a wide sweeping curve (traffic and AI follow it too)
  for(let gj=0;gj<NB;gj++)for(let gi=1;gi<NB;gi++){if(!validNodeRaw(gi,gj)||nodeDeg(gi,gj)!==2)continue;const o=[];for(let d=0;d<4;d++)if(edgeOpen(gi,gj,d))o.push(d);
    if((o[0]+o[1])%2===1){const n={x:(gi*10+1)*T,y:(gj*10+1)*T},A=DIRS0[o[0]],B=DIRS0[o[1]];
    const ib=blocks[(gj+(A[1]+B[1]>0?0:-1))*NB+gi+(A[0]+B[0]>0?0:-1)];if(ib==='mount'||ib==='mesa')continue;   // no room to round the corner into a cliff
    CURVES.set(gi+','+gj,{gi,gj,o,n,q:{x:n.x+CR*(A[0]+B[0]),y:n.y+CR*(A[1]+B[1])}})}}
  // ---- tiles ----
  const interior=k=>k==='water'?WATER:k==='lake'?ICE:k==='mount'||k==='mesa'?ROCK:k==='forest'?FOREST:k==='park'||k==='camp'||k==='ski'||k==='castle'?PARK:k==='dune'?SAND:(k==='lot'||k==='gas'||k==='hide'||k==='motel')?LOT:(k==='square'||k==='plaza'||k==='stadium'||k==='station')?PLAZA:BLD;
  const edgeT=k=>k==='mount'||k==='mesa'?ROCK:k==='forest'||k==='camp'||k==='cabin'&&TH.id===4?PARK:k==='dune'?SAND:k==='lake'?ICE:SW;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const lx=x%10,ly=y%10,k=blocks[(y/10|0)*NB+(x/10|0)];let t;
    if(x<10&&TH.edge==='beach'){t=x<5?WATER:x<9?SAND:SW}
    else if(x<10){t=x<7?(TH.edge==='forest'?FOREST:ROCK):x<9?(TH.edge==='canyon'?SAND:PARK):(TH.id===4?PARK:SW)}
    else if(lx<2||ly<2)t=segClosedAtTile(x,y)?(TH.id===1&&ly<2&&(y/10|0)===15?RAIL:PLAZA):ROAD;
    else{const edge=lx===2||lx===9||ly===2||ly===9;t=edge?(TH.id===4&&k!=='b'&&k!=='hosp'&&k!=='pd'&&k!=='garage'&&k!=='gas'&&k!=='lot'?PARK:edgeT(k)):interior(k)}
    map[y*W+x]=t;
  }
  // roads that would run along a cliff on the outside of the map are fine; mountains/forest blocks keep no sidewalk
  for(const m of MEGA)for(let y=m.by*10+2;y<m.by*10+20;y++)for(let x=m.bx*10+2;x<m.bx*10+20;x++){const edge=x===m.bx*10+2||x===m.bx*10+19||y===m.by*10+2||y===m.by*10+19;map[y*W+x]=edge?SW:m.kind==='ski'||m.kind==='castle'?PARK:PLAZA}
  // ---- buildings ----
  const lootKinds=new Set(['b','tower','ware','old','cabin']);
  for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++){
    const k=blocks[by*NB+bx],z=zones[by*NB+bx],ox=bx*10+3,oy=by*10+3;
    if(k==='pd'||k==='hosp'||k==='garage'){addBld(ox,oy,6,6,k,z);continue}
    if(k==='station'){addBld(ox-1,oy,8,4,'station',z);continue}
    if(k==='church'){CHURCH=addBld(ox,oy,6,6,'church',z);continue}
    if(k==='motel'){addBld(ox,oy,6,2,'motel',z);addBld(ox,oy+2,2,4,'motel',z);for(let y=oy+3;y<oy+6;y++)for(let x=ox+3;x<ox+6;x++)map[y*W+x]=y===oy+3||x===ox+3?LOT:WATER;continue}
    if(!lootKinds.has(k))continue;
    const r=rnd();
    if(k==='tower'){if(r<0.5)addBld(ox,oy,6,6,null,z);else{addBld(ox,oy,3,6,null,z);addBld(ox+3,oy,3,6,null,z)}continue}
    if(k==='ware'){if(r<0.5)addBld(ox,oy,6,6,null,z);else{addBld(ox,oy,6,3,null,z);addBld(ox,oy+3,6,3,null,z)}continue}
    if(k==='cabin'){for(let y=oy;y<oy+6;y++)for(let x=ox;x<ox+6;x++)map[y*W+x]=TH.id===2?PARK:PARK;for(const[a,b]of[[0,0],[4,0],[0,4],[4,4]])if(rnd()<0.8)addBld(ox+a,oy+b,2,2,'cabin',z);continue}
    if(k==='old'){ // narrow alleys between old buildings
      for(let y=oy;y<oy+6;y++)for(let x=ox;x<ox+6;x++)map[y*W+x]=PLAZA;
      const vx=r<0.5?2:3,hy=rnd()<0.5?2:3;
      for(const[x0,w0]of[[0,vx],[vx+1,5-vx]])for(const[y0,h0]of[[0,hy],[hy+1,5-hy]])if(w0>0&&h0>0)addBld(ox+x0,oy+y0,w0,h0,null,z);continue}
    if(r<0.3)addBld(ox,oy,6,6,null,z);
    else if(r<0.5){addBld(ox,oy,3,6,null,z);addBld(ox+3,oy,3,6,null,z)}
    else if(r<0.68){addBld(ox,oy,6,3,null,z);addBld(ox,oy+3,6,3,null,z)}
    else{addBld(ox,oy,3,3,null,z);addBld(ox+3,oy,3,3,null,z);addBld(ox,oy+3,3,3,null,z);addBld(ox+3,oy+3,3,3,null,z)}
  }
  // ---- map-specific features ----
  if(TH.id===0)featuresSolara();
  if(TH.id===1)featuresAltstadt();
  if(TH.id===2)featuresFrost();
  if(TH.id===3)featuresDesert();
  if(TH.id===4)featuresForest();
  // tunnels / canyon passes: road segments with mountain or mesa blocks on both sides
  for(let gj=1;gj<NB;gj++)for(let gi=1;gi<NB;gi++){const k=(bx,by)=>bx>=0&&by>=0&&bx<NB&&by<NB?blocks[by*NB+bx]:'';
    const hard=s=>s==='mount'||s==='mesa';
    if(hard(k(gi,gj-1))&&hard(k(gi,gj)))TUNNELS.push({x:(gi*10+2)*T,y:gj*10*T,w:8*T,h:2*T,h0:1,kind:k(gi,gj)});
    if(hard(k(gi-1,gj))&&hard(k(gi,gj)))TUNNELS.push({x:gi*10*T,y:(gj*10+2)*T,w:2*T,h:8*T,h0:0,kind:k(gi,gj)});
    if(hard(k(gi-1,gj-1))&&hard(k(gi,gj-1))&&hard(k(gi-1,gj))&&hard(k(gi,gj)))TUNNELS.push({x:gi*10*T,y:gj*10*T,w:2*T,h:2*T,node:1,kind:k(gi,gj)})}
  // roundabouts
  for(let gj=1;gj<NB-1;gj++)for(let gi=2;gi<NB-1;gi++){
    if(rnd()>0.12||nodeDeg(gi,gj)!==4)continue;const bk=blocks[gj*NB+gi];if(ROADLESS.has(bk)||zones[gj*NB+gi]==='down')continue;
    const n={x:(gi*10+1)*T,y:(gj*10+1)*T};const o={kind:'island',x:n.x,y:n.y,rx:17,ry:17};addSolid(o);ROUNDABOUTS.push(o)}
  // gas stations
  GAS=SPECIAL.gas.map(([bx,by])=>({x:(bx*10+3)*T,y:(by*10+3)*T,w:6*T,h:6*T}));
  for(const[bx,by]of SPECIAL.gas)POI.push({name:TH.gasName,x:(bx*10+6)*T,y:(by*10+6)*T,ly:(by*10+2.3)*T,gas:1,col:'#7ff6ff',r:1.5});
  placeFun();
  // trees
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const t=map[y*W+x],r=rnd();const k=blocks[(y/10|0)*NB+(x/10|0)];
    const p=t===PARK?(k==='ski'?0.04:k==='castle'?0.08:TH.id===2?0.18:0.3):t===SAND?(TH.id===0?(x>=6?0.28:0):TH.id===3?0.05:0):t===SW?(x>9?0.035:0):0;
    if(r<p)treeB[(y/10|0)*NB+(x/10|0)].push({x:(x+0.2+rnd()*0.6)*T,y:(y+0.2+rnd()*0.6)*T,s:0.8+rnd()*0.5,r:rnd()*6})}
  for(const b of treeB)for(let i=b.length-1;i>=0;i--){const t=b[i];if(tileAt(t.x,t.y)===PLAZA||tileAt(t.x,t.y)===PIER||SOLIDS.some(o=>hyp(o.x-t.x,o.y-t.y)<Math.max(o.rx,o.ry)+40))b.splice(i,1)}
  // doors of the special buildings
  HOSPS=SPECIAL.hosp.map(b=>door(b[0],b[1]));PDS=SPECIAL.pd.map(b=>door(b[0],b[1]));GARAGES=SPECIAL.garage.map(b=>door(b[0],b[1]));
  HIDES=(SPECIAL.hide||[]).map(([bx,by])=>blockC(bx,by));
  renderMinimap();
}
const door=(bx,by)=>({x:(bx*10+5.5)*T,y:(by*10+9.5)*T});
// ---------------- Port Solara ----------------
function featuresSolara(){
  PIERS.push({y:56,h:6,name:'Pier 66'},{y:137,h:4,name:'Sunset Pier'});
  for(const p of PIERS)for(let y=p.y;y<p.y+p.h;y++)for(let x=0;x<5;x++)map[y*W+x]=PIER;
  for(let y=96;y<105;y++)for(let x=5;x<9;x++)map[y*W+x]=PIER;
  {const setP=(x,y)=>{if(map[y*W+x]===WATER)map[y*W+x]=PIER};for(let x=152;x<190;x++)setP(x,23);for(const fx of[154,157,163,166,173,176,183,186])for(let y=24;y<29;y++)setP(fx,y)}
  {const c=megaC(MEGA[1]);addSolid({kind:'fountain',x:c.x,y:c.y,rx:3*T,ry:3*T});
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])addSolid({kind:'planter',x:c.x+a*5.6*T,y:c.y+b*5.6*T,rx:40,ry:40});
    POI.push({name:'Fountain Plaza',x:c.x,y:c.y,ly:c.y-4.2*T,crowd:1,col:'#4fc3e8',r:3})}
  {const c=megaC(MEGA[0]);addSolid({kind:'stadium',x:c.x,y:c.y,rx:7.3*T,ry:6.1*T});
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])addSolid({kind:'tower',x:c.x+a*8.2*T,y:c.y+b*7.2*T,rx:22,ry:22});
    POI.push({name:'Solara Stadium',x:c.x,y:c.y,ly:c.y-7.6*T,crowd:1,col:'#c9ccd6',r:7})}
  {const o={kind:'lighthouse',x:6.9*T,y:4.6*T,rx:52,ry:52};addSolid(o);POI.push({name:'Lighthouse Point',x:o.x,y:o.y,ly:o.y+2.6*T,col:'#e63946',r:1.5})}
  addSolid({kind:'wheelhub',x:2.4*T,y:59*T,rx:26,ry:26});
  for(const p of PIERS)POI.push({name:p.name,x:2.5*T,y:(p.y+p.h/2)*T,ly:(p.y-1.2)*T,crowd:1,col:'#c8935a',r:1.5});
  for(const y of[30,78,118,170]){LIFEGUARDS.push({x:7.6*T,y:y*T});addSolid({kind:'lifeguard',x:7.6*T,y:y*T,rx:20,ry:20})}
  POI.push({name:'Saltwater Beach',x:7*T,y:100*T,ly:92*T,crowd:1,col:'#f2dca2',r:0});
  POI.push({name:'Solara Marina',x:170*T,y:26*T,ly:19.6*T,col:'#c8935a',r:2});
  for(const fx of[154,157,163,166,173,176,183,186])for(let i=0;i<2;i++)if(rnd()<0.85)BOATS.push({x:(fx+(i?1.5:-0.5))*T,y:26.5*T,c:['#457b9d','#e63946','#ffd166','#2a9d8f','#ff4fa3'][rnd()*5|0],ph:rnd()*6,big:rnd()<0.3});
  for(let i=0;i<20;i++){const bx=152+rnd()*36;if(bx%10<3||bx%10>8.5)continue;const by=34+rnd()*14;if(by%10<3)continue;BOATS.push({x:bx*T,y:by*T,c:['#457b9d','#e63946','#ffd166','#2a9d8f'][rnd()*4|0],ph:rnd()*6,a:rnd()*6,big:rnd()<0.4})}
  for(let y=2;y<H-2;y++)for(let k=0;k<2;k++){if(rnd()>0.5)continue;const py=(y+rnd())*T;let px=(5.2+rnd()*3.6)*T;if(tileAt(px,py)!==SAND||solid(px,py)||SOLIDS.some(o=>hyp(o.x-px,o.y-py)<o.rx+40))continue;
    beachB[(py/T/10)|0].push({x:px,y:py,c:['#ff4fa3','#ffd166','#7ff6ff','#5dff8f','#ff7b00','#9b5cff'][rnd()*6|0],r:rnd()*6,towel:rnd()<0.6})}
  HIDES_FIXED={x:7*T,y:100.5*T};
}
let HIDES_FIXED=null;
// ---------------- Altstadt ----------------
function featuresAltstadt(){
  HIDES_FIXED=null;
  // Marktplatz: a statue fountain, market stalls and a clock tower
  {const c=megaC(MEGA[0]);addSolid({kind:'fountain',x:c.x,y:c.y,rx:2*T,ry:2*T});
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const r=5.3*T;addSolid({kind:'stall',rect:1,x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r*0.85,rx:34,ry:24,c:['#e63946','#2a9d8f','#e9c46a','#457b9d','#f4a261'][i%5]})}
    addSolid({kind:'clocktower',rect:1,x:c.x,y:c.y-7.2*T,rx:52,ry:52});
    POI.push({name:'Marktplatz',x:c.x,y:c.y,ly:c.y+3.1*T,crowd:1,col:'#c9b89a',r:4})}
  // Burg: the castle on the hill
  {const c=megaC(MEGA[1]);const s=6.2*T;addSolid({kind:'keep',rect:1,x:c.x,y:c.y,rx:2.2*T,ry:2.2*T});
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])addSolid({kind:'ctower',x:c.x+a*s,y:c.y+b*s,rx:0.95*T,ry:0.95*T});
    // walls with a gate on the south side
    addSolid({kind:'cwall',rect:1,x:c.x,y:c.y-s,rx:s,ry:18});addSolid({kind:'cwall',rect:1,x:c.x-s,y:c.y,rx:18,ry:s});addSolid({kind:'cwall',rect:1,x:c.x+s,y:c.y,rx:18,ry:s});
    addSolid({kind:'cwall',rect:1,x:c.x-s*0.62,y:c.y+s,rx:s*0.38,ry:18});addSolid({kind:'cwall',rect:1,x:c.x+s*0.62,y:c.y+s,rx:s*0.38,ry:18});
    POI.push({name:'Burg Altstein',x:c.x,y:c.y,ly:c.y-s-1.6*T,col:'#8d8577',r:6})}
  // railway along row 15 with the station on its south side
  RAILS.push({y:150*T+T,x0:10*T,x1:W*T});
  {const[bx,by]=SPECIAL.station[0];POI.push({name:'Hauptbahnhof',x:(bx*10+6)*T,y:(by*10+5)*T,ly:(by*10+2.6)*T,col:'#b88a5a',r:2})}
  POI.push({name:'River Lauter',x:145*T,y:100*T,ly:100*T,col:'#3f6f8f',r:0});
  {const[bx,by]=SPECIAL.church[0];POI.push({name:'Dom St. Lauter',x:(bx*10+6)*T,y:(by*10+6)*T,ly:(by*10+1.4)*T,col:'#d9c7a0',r:2})}
  for(let by=0;by<NB;by++)if(rnd()<0.6)BOATS.push({x:(145.5+(rnd()-0.5)*3)*T,y:(by*10+5.5)*T,c:['#7f1d1d','#2a4d69','#e9c46a'][rnd()*3|0],ph:rnd()*6,a:Math.PI/2,big:rnd()<0.4});
}
// ---------------- Frostpine ----------------
function featuresFrost(){
  HIDES_FIXED=null;
  // ski resort: lodge at the bottom, lift up the slope, trail markers
  {const m=MEGA[0],c=megaC(m);addBld(m.bx*10+4,m.by*10+14,6,4,'lodge','sub');
    const l={x0:c.x+3.5*T,y0:c.y+3*T,x1:c.x+3.5*T,y1:c.y-7.5*T};LIFTS.push(l);
    for(let i=0;i<=4;i++)addSolid({kind:'pylon',x:l.x0,y:l.y0+(l.y1-l.y0)*i/4,rx:12,ry:12});
    for(let i=0;i<8;i++)addSolid({kind:'flag',x:c.x-3*T+Math.sin(i*1.3)*2*T,y:c.y-7*T+i*1.4*T,rx:6,ry:6,c:i%2?'#e63946':'#1d4f8a'});
    RAMPS.push({x:c.x-2*T,y:c.y-1*T,a:Math.PI/2,w:150,l:150,pow:2.1,ski:1});POI.push({name:'Ski Jump',x:c.x-2*T,y:c.y-1*T,ly:c.y-2.6*T,col:'#7ff6ff',r:1});
    POI.push({name:'Frostpine Ski Resort',x:c.x,y:c.y,ly:c.y-8*T,crowd:1,col:'#ffffff',r:6})}
  // frozen lake
  POI.push({name:'Frozen Lake',x:155*T,y:55*T,ly:55*T,col:'#bfe3f2',r:4});
  for(let i=0;i<6;i++)addSolid({kind:'icehut',x:(143+rnd()*24)*T,y:(43+rnd()*24)*T,rx:20,ry:20});
  // mountains and peaks: each mountain block draws peaks
  POI.push({name:'Mount Frost',x:35*T,y:55*T,ly:52*T,col:'#7b8290',r:0},{name:'Frostpine Village',x:100*T,y:130*T,ly:121*T,crowd:1,col:'#8b5a3c',r:0});
}
// ---------------- Dust Springs ----------------
function featuresDesert(){
  HIDES_FIXED=null;
  for(const[bx,by]of SPECIAL.motel){POI.push({name:'Motel',x:(bx*10+6)*T,y:(by*10+6)*T,ly:(by*10+2.2)*T,col:'#ff4fa3',r:1.5,motel:1})}
  addSolid({kind:'watertower',x:105*T,y:95*T,rx:40,ry:40});
  {const dunes=[];for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++)if(blocks[by*NB+bx]==='dune')dunes.push([bx,by]);
    let n=0;for(const[bx,by]of dunes){if(n>=12)break;if(rnd()<0.5)continue;addSolid({kind:'pump',x:(bx*10+4)*T,y:(by*10+6)*T,rx:30,ry:30,ph:rnd()*6});n++}
    const far=dunes.sort((a,b)=>hyp(b[0]-10,b[1]-10)-hyp(a[0]-10,a[1]-10))[0];if(far){const c=blockC(far[0],far[1]);addSolid({kind:'ufo',x:c.x+T,y:c.y,rx:70,ry:70});POI.push({name:'Crash Site',x:c.x,y:c.y,ly:c.y-2.4*T,col:'#5dff8f',r:1.5})}}
  POI.push({name:'Dust Springs',x:100*T,y:90*T,ly:84*T,crowd:1,col:'#e0a96d',r:0},{name:'Red Rock Canyon',x:40*T,y:30*T,ly:30*T,col:'#b0643c',r:0});
  for(let i=0;i<10;i++){const x=(15+rnd()*170)*T,y=(15+rnd()*170)*T;if(tileAt(x,y)===SAND&&!solid(x,y))addSolid({kind:'skull',x,y,rx:10,ry:10})}
}
// ---------------- Timberline ----------------
function featuresForest(){
  HIDES_FIXED=null;
  for(const[bx,by]of SPECIAL.camp){const c=blockC(bx,by);CAMPS.push(c);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2+0.4;addSolid({kind:'tent',x:c.x+Math.cos(a)*2.2*T,y:c.y+Math.sin(a)*2.2*T,rx:26,ry:22,c:['#e76f51','#2a9d8f','#e9c46a','#457b9d','#f4a261'][i]})}
    addSolid({kind:'campfire',x:c.x,y:c.y,rx:18,ry:18});POI.push({name:['Bear Creek Camp','Lakeside Camp','Ridge Camp','Fern Hollow Camp'][CAMPS.length-1],x:c.x,y:c.y,ly:c.y-3.2*T,crowd:1,col:'#e76f51',r:1.5})}
  // docks on the lake
  {const setP=(x,y)=>{if(map[y*W+x]===WATER)map[y*W+x]=PIER};for(let y=58;y<66;y++)setP(73,y);for(let x=70;x<77;x++)setP(x,64)}
  addSolid({kind:'firetower',x:115*T,y:35*T,rx:30,ry:30});
  // a narrow hidden trail into one of the forest blocks
  outer:for(let by=8;by<NB;by++)for(let bx=15;bx<NB;bx++)if(blocks[by*NB+bx]==='forest'){const ox=bx*10,oy=by*10;
    for(let y=oy+3;y<=oy+9;y++){const x=ox+5+(y%3===0?1:0);map[y*W+x]=PARK;map[y*W+x+1]=PARK}
    for(let y=oy+3;y<=oy+5;y++)for(let x=ox+4;x<=ox+7;x++)map[y*W+x]=PARK;SQ_SPOT={x:(ox+5.5)*T,y:(oy+4*1+0.5)*T};break outer}
  POI.push({name:'Timber Lake',x:60*T,y:55*T,ly:55*T,col:'#2d6a8a',r:0},{name:'Pine Hollow',x:140*T,y:140*T,ly:121*T,crowd:1,col:'#8b5a3c',r:0},{name:'Lookout Tower',x:115*T,y:35*T,ly:32*T,col:'#8b5a3c',r:1});
}
// what you're driving on: 'road', 'sand', 'grass', 'snow', 'ice', 'wood', 'rail'
function surfaceAt(px,py){const t=tileAt(px,py);
  if(t===SAND)return'sand';
  if(t===PARK)return TH.col.snow?'snow':'grass';
  if(t===ICE)return'ice';if(t===PIER)return'wood';if(t===RAIL)return'rail';return'road'}
function inGas(px,py){for(const g of GAS)if(px>g.x&&px<g.x+g.w&&py>g.y&&py<g.y+g.h)return true;return false}
const nearest=(list,x,y)=>{let b=list[0],bd=1e18;for(const p of list){const d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;b=p}}return b};
const POIS={get garage(){const P=pPos();return nearest(GARAGES,P.x,P.y)}};
function areaName(x,y){let best='',bd=1e18;for(const p of POI){if(!p.name)continue;const d=hyp(p.x-x,p.y-y);if(d<bd){bd=d;best=p.name}}return best||TH.name}
// train for Altstadt: position from the wall clock so everyone sees roughly the same train
function trainPos(){const L=W*T+3000,sp=520;return((Date.now()/1000*sp)%(L*2))}
function trainCars(){if(!RAILS.length)return[];const r=RAILS[0],s=trainPos(),L=W*T+3000;const dir=s<L?1:-1;const head=s<L?s-1500:L*2-s-1500;
  const out=[];for(let i=0;i<6;i++){const x=head-dir*i*150;out.push({x,y:r.y,dir,loco:i===0})}return out}

// ================= road graph =================
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
const NC=(gi,gj)=>({x:(gi*10+1)*T,y:(gj*10+1)*T});
const validNode=validNodeRaw;
function nodeNear(x,y){const gi=clamp(Math.round((x/T-1)/10),1,NB-1),gj=clamp(Math.round((y/T-1)/10),0,NB-1);if(validNodeRaw(gi,gj))return{gi,gj};
  let best=null,bd=1e18;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=gi+a,j=gj+b;if(!validNodeRaw(i,j))continue;const n=NC(i,j),d=hyp(n.x-x,n.y-y);if(d<bd){bd=d;best={gi:i,gj:j}}}return best||{gi:1,gj:0}}
// waypoints around a sweeping curve, in the right-hand lane: arriving while travelling d, leaving in direction e
function curvePts(gi,gj,d,e){const cv=CURVES.get(gi+','+gj),n=cv.n,q=cv.q,Ui=DIRS[(d+2)%4],Uo=DIRS[e],Dd=DIRS[d],De=DIRS[e];
  const s={x:n.x+CR*Ui[0]-Dd[1]*T/2,y:n.y+CR*Ui[1]+Dd[0]*T/2},f={x:n.x+CR*Uo[0]-De[1]*T/2,y:n.y+CR*Uo[1]+De[0]*T/2};
  const r=hyp(s.x-q.x,s.y-q.y),a0=Math.atan2(s.y-q.y,s.x-q.x),a1=a0+angDiff(a0,Math.atan2(f.y-q.y,f.x-q.x));
  const pts=[];for(let i=0;i<=7;i++){const a=a0+(a1-a0)*i/7;pts.push({x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r})}return pts}
function lanePoint(gi,gj,d,e){
  const n=NC(gi,gj),D=DIRS[d],E=DIRS[e];
  if(d===e||(d+2)%4===e)return{x:n.x-D[1]*T/2,y:n.y+D[0]*T/2};
  if(D[0]!==0)return{x:n.x-E[1]*T/2,y:n.y+D[0]*T/2};
  return{x:n.x-D[1]*T/2,y:n.y+E[0]*T/2};
}
function chooseDir(gi,gj,dir,tx,ty){
  const opts=[];for(let e=0;e<4;e++){if(e===(dir+2)%4)continue;if(edgeOpen(gi,gj,e))opts.push(e)}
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
  {n:'Zip Moped',max:9,L:36,W:15,bike:1,cols:['#ff4fa3']},
  {n:'Bruiser SUV',max:9.6,L:62,W:30,cop:1,suv:1,cols:['#f5f5f5']},
  {n:'Hornet Bike',max:10,L:38,W:15,cop:1,bike:1,cols:['#f5f5f5']},
  {n:'Hammer Armored',max:8.5,L:68,W:33,cop:1,armor:1,cols:['#2b2d42']},
  {n:'Diablo Muscle',max:10,L:60,W:28,muscle:1,cols:['#ff3b3b']},
  {n:'Undercover',max:10,L:54,W:25,under:1,cols:['#2b2d42']},
  {n:'Golden Phantom',max:10,L:60,W:27,phantom:1,cols:['#ffd166']},
  {n:'Shark Tank',max:10,L:72,W:31,shark:1,cols:['#8d99ae']},
  {n:'Rocket Kart',max:10,L:36,W:22,kart:1,cols:['#ff4fa3']},
  {n:'Kaiser Limo',max:10,L:84,W:28,sp:'limo',cols:['#111111']},
  {n:'Tram Car',max:10,L:92,W:30,sp:'tram',cols:['#e63946']},
  {n:'Yeti Plow',max:10,L:70,W:34,sp:'plow',cols:['#ffb703']},
  {n:'Snowmobile',max:10,L:40,W:20,sp:'sled',cols:['#3a86ff']},
  {n:'Scorpion Buggy',max:10,L:50,W:30,sp:'buggy',cols:['#ff7b00']},
  {n:'Roadrunner',max:10,L:58,W:26,sp:'runner',cols:['#7f5af0']},
  {n:'Sasquatch',max:10,L:72,W:40,sp:'squatch',cols:['#6b4423']},
  {n:'Ranger 4x4',max:10,L:56,W:30,sp:'jeep',cols:['#6a994e']},
  {n:'Rhino Tank',max:10,L:78,W:44,sp:'tank',cols:['#4b5320']},
  {n:'Warhound',max:10,L:64,W:34,sp:'humvee',cols:['#5a5a3c']},
];
const RADIO=['SUNSET FM 98.7','BASS COAST 104.1','LA PALMA 91.3','TALK SOLARA AM','RETROWAVE 88.8','GULF STREAM JAZZ'];
let cid=0;
function makeCar(mi,x,y,a,col){const m=MODELS[mi];const c={id:++cid,x,y,a,spd:0,vx:0,vy:0,m:mi,L:m.L,Wd:m.W,max:m.max,col:col||pick(m.cols),hp:100,ai:null,cop:!!m.cop,dead:0,wreck:0,stuck:0,rev:0,fireCd:60,gi:0,gj:0,dir:0,ndir:0,mode:'graph',parked:false,lastPH:-9999,blockT:0,cruise:2.3+R()*1.2};c.roof=shade(c.col.length===7?c.col:'#888888',0.22);return c}
// ---- reused: helpers ----
function pPos(){return player.car?player.car:player}
function pSpeed(){return player.car?hyp(player.car.vx,player.car.vy):0}
let camMode=0;   // 0 top-down, 1 chase, 2 first person (3D view needs a wider spawn ring)
function viewR(){return camMode?Math.max(1300,hyp(VW,VH)/2/cam.z):hyp(VW,VH)/2/cam.z}
function los(x0,y0,x1,y1){const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/24);for(let i=1;i<n;i++){const t=i/n;if(solid(x0+(x1-x0)*t,y0+(y1-y0)*t))return false}return true}
function randSpot(fn,minD,maxD,ox,oy){for(let i=0;i<220;i++){const a=R()*6.283,d=minD+R()*(maxD-minD);let x=ox+Math.cos(a)*d,y=oy+Math.sin(a)*d;x=(Math.floor(x/T)+0.5)*T;y=(Math.floor(y/T)+0.5)*T;if(x>0&&y>0&&x<W*T&&y<H*T&&fn(x,y))return{x,y}}return null}
// ---- reused: audio ----
// ================= audio =================
let AC=null,mGain,engO,engG,engF,sirO,sirG,nbuf;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();mGain=AC.createGain();mGain.gain.value=muted?0:(typeof PREFS!=='undefined'?PREFS.vol/100:0.45);mGain.connect(AC.destination);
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
  for(let i=0;i<30;i++){const gi=clamp(nn.gi+ri(11)-5,1,NB-1),gj=clamp(nn.gj+ri(11)-5,0,NB-1);const d=ri(4),D=DIRS[d];const ng=gi+D[0],nj=gj+D[1];if(!edgeOpen(gi,gj,d))continue;
    const p=lanePoint(gi,gj,d,d);const f=T*(4.3+R()*1.4);const x=p.x+D[0]*f,y=p.y+D[1]*f;const dd=hyp(x-P.x,y-P.y);if(dd<vr+60||dd>vr+800)continue;
    let tooClose=false;for(const c of cars)if(Math.abs(c.x-x)<80&&Math.abs(c.y-y)<80){tooClose=true;break}if(tooClose)continue;
    const c=makeCar(ri(5),x,y,Math.atan2(D[1],D[0]));c.ai='civ';c.gi=ng;c.gj=nj;c.dir=d;c.ndir=chooseDir(ng,nj,d);c.spd=c.cruise;cars.push(c);return}
}
// ---- reused: peds ----
const SHIRTS=['#e63946','#2a9d8f','#e9c46a','#f4a261','#8338ec','#06d6a0','#ffffff','#118ab2','#ff70a6','#3d405b'];
const SKINS=['#f1c27d','#c68642','#8d5524','#ffdbac','#e0ac69'];const HAIR=['#2b1a10','#111','#6b4226','#d4a85a','#9e9e9e','#b5442c'];
function makePed(x,y){return{x,y,a:R()*6.283,spd:0.7+R()*0.5,shirt:pick(SHIRTS),skin:pick(SKINS),hair:pick(HAIR),t:ri(120),flee:0,fx:0,fy:0,dead:0,ph:R()*6}}
function crowdNear(x,y){if(TH.id===0&&x<11*T)return 2;for(const p of POI)if(p.crowd&&hyp(p.x-x,p.y-y)<1800)return 1.5;return 1}
function spawnPed(){const P=pPos(),vr=viewR();
  // near the beach, piers and plazas, people mostly spawn on the sand/plaza itself
  const busy=(x,y)=>{const t=tileAt(x,y);return(t===SAND||t===PLAZA||t===PIER)&&!solid(x,y)};
  const s=(crowdNear(P.x,P.y)>1&&R()<0.75?randSpot(busy,vr*0.85,vr+400,P.x,P.y):null)||randSpot(pedWalk,vr+30,vr+500,P.x,P.y);
  if(s)peds.push(makePed(s.x+(R()-.5)*30,s.y+(R()-.5)*30))}
// ---- reused: cars ----
// ================= cars =================
function carHits(c,x,y){const ca=Math.cos(c.a),sa=Math.sin(c.a),hl=c.L/2-2,hw=c.Wd/2-2;
  for(const[lx,ly]of[[hl,hw],[hl,-hw],[-hl,hw],[-hl,-hw],[hl,0],[-hl,0],[0,hw],[0,-hw]])if(solid(x+ca*lx-sa*ly,y+sa*lx+ca*ly))return true;return false}
function moveCar(c,dt){
  const nx=c.x+c.vx*dt,ny=c.y+c.vy*dt;
  if(c.noclip){c.x=clamp(nx,10*T,W*T-20);c.y=clamp(ny,20,H*T-20);return false}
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
  if(th>0)c.spd+=(c.spd<0?0.5:(c.easy?0.24:0.2)*(c.max/10)*(c.accM||1))*th*dt;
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
  const g=1-Math.pow(1-(hb?0.05:(c.easy?0.34:0.24)*(c.gripM||1)),dt);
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
// the point a car on the road graph is driving toward: a lane point, or the next point around a sweeping curve
function nextWaypoint(c){
  if(c.dir!==c.ndir&&CURVES.has(c.gi+','+c.gj)){if(!c.wp||c.wpN!==c.gi+','+c.gj){c.wp=curvePts(c.gi,c.gj,c.dir,c.ndir);c.wpi=0;c.wpN=c.gi+','+c.gj}return c.wp[c.wpi]}
  c.wp=null;return lanePoint(c.gi,c.gj,c.dir,c.ndir)}
// true while there are more curve points before the node is done
function advanceWaypoint(c){if(c.wp&&c.wpi<c.wp.length-1){c.wpi++;return true}c.wp=null;return false}
function civUpdate(c,dt){
  // lx/ly = where the car is in its lane; x/y = where it's drawn (pulled toward the curb when a cop is near)
  if(c.lx===undefined){c.lx=c.x;c.ly=c.y;c.ex=c.x;c.ey=c.y;c.pull=0}
  c.lx+=c.x-c.ex;c.ly+=c.y-c.ey;   // a bump moved us: shift the lane position too
  c.pull=clamp(c.pull+(c.yield?0.035:-0.02)*dt,0,1);
  const tp=nextWaypoint(c);const dx=tp.x-c.lx,dy=tp.y-c.ly,dd=hyp(dx,dy);
  let want=c.yield?(c.pull>0.85?0:c.cruise*0.6):c.cruise;
  if(blocked(c)){c.blockT+=dt;if(c.blockT<240)want=0;else if(c.blockT>300)c.blockT=0;if(c.blockT>100&&c.blockT<102&&R()<0.3)horn()}else c.blockT=0;
  c.spd+=(want-c.spd)*0.12*dt;if(c.spd<0.02)c.spd=0;
  if(dd<=c.spd*dt+1.5){c.lx=tp.x;c.ly=tp.y;if(!advanceWaypoint(c)){c.dir=c.ndir;c.gi+=DIRS[c.dir][0];c.gj+=DIRS[c.dir][1];c.ndir=chooseDir(c.gi,c.gj,c.dir)}}
  else{c.vx=dx/dd*c.spd;c.vy=dy/dd*c.spd;c.lx+=c.vx*dt;c.ly+=c.vy*dt;c.a+=angDiff(c.a,Math.atan2(dy,dx))*Math.min(1,0.22*dt)}
  const off=c.pull*c.pull*(3-2*c.pull)*T*0.9;const D=DIRS[c.dir];
  c.x=c.lx-D[1]*off;c.y=c.ly+D[0]*off;c.ex=c.x;c.ey=c.y;
}
// ---- reused: draw ----
// ================= drawing =================
let todMode='cycle';
function nightLevel(){const h=gameMin/60;if(todMode!=='cycle')return todMode==='night'?1:todMode==='sunset'?0.35:0;const c=Math.cos(h/24*Math.PI*2)*0.5+0.5;return clamp((c-0.3)/0.45,0,1)}
function sunsetLevel(){const h=gameMin/60;if(todMode!=='cycle')return todMode==='sunset'?1:0;return Math.max(0,1-Math.abs(h-18.5)/1.8,1-Math.abs(h-6)/1.5)}
function hash2(x,y){let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
function drawGround(x0,y0,x1,y1){
  const C=TH.col;
  ctx.fillStyle=C.bg;ctx.fillRect(x0,y0,x1-x0,y1-y0);
  const tx0=Math.max(0,Math.floor(x0/T)),ty0=Math.max(0,Math.floor(y0/T)),tx1=Math.min(W-1,Math.floor(x1/T)),ty1=Math.min(H-1,Math.floor(y1/T));
  const time=frame*0.02;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const t=map[ty*W+tx],x=tx*T,y=ty*T,lx=tx%10,ly=ty%10;
    if(t===WATER){ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=2;ctx.beginPath();const o=Math.sin(time+tx*0.7+ty*0.3)*8;ctx.moveTo(x+10+o,y+20);ctx.quadraticCurveTo(x+22+o,y+14,x+34+o,y+20);ctx.moveTo(x+30-o,y+48);ctx.quadraticCurveTo(x+42-o,y+42,x+54-o,y+48);ctx.stroke();continue}
    if(t===ROAD){ctx.fillStyle=C.road;ctx.fillRect(x,y,T+.5,T+.5);
      if(C.cobble){ctx.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j+tx+ty)%2)ctx.fillRect(x+i*16+1,y+j*16+1,14,14)}
      if(C.dirt){ctx.fillStyle='rgba(60,40,20,.18)';if(ly<2&&lx>=2)ctx.fillRect(x,y+(ly===0?18:30),T,10);if(lx<2&&ly>=2)ctx.fillRect(x+(lx===0?18:30),y,10,T)}
      if(C.snow){ctx.fillStyle='rgba(255,255,255,.5)';if(ly<2&&lx>=2)ctx.fillRect(x,y+(ly===0?0:T-6),T,6);if(lx<2&&ly>=2)ctx.fillRect(x+(lx===0?0:T-6),y,6,T)}
      if(C.lines){ctx.fillStyle=C.lines;
        if(ly===0&&lx>=2)ctx.fillRect(x+10,y+T-2,30,4);
        if(lx===0&&ly>=2)ctx.fillRect(x+T-2,y+10,4,30)}
      if(!C.dirt){ctx.fillStyle='rgba(255,255,255,.75)';
        if(ly<2&&(lx===2||lx===9))for(let i=0;i<4;i++)ctx.fillRect(x+(lx===2?6:44),y+4+i*16,14,9);
        if(lx<2&&(ly===2||ly===9))for(let i=0;i<4;i++)ctx.fillRect(x+4+i*16,y+(ly===2?6:44),9,14)}
      continue}
    if(t===SW){ctx.fillStyle=C.sw;ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle=C.sw2;ctx.fillRect(x,y,T,2);ctx.fillRect(x,y,2,T);ctx.fillRect(x+T/2,y,1,T);continue}
    if(t===SAND){if(TH.id===0){ctx.fillStyle=tx===5?'#e9cf8f':C.sand;ctx.fillRect(x,y,T+.5,T+.5);if(tx===5){ctx.fillStyle='rgba(255,255,255,.7)';const o=Math.sin(time*2+ty)*4;ctx.fillRect(x-4+o,y,6,T)}}
      else{ctx.fillStyle=C.sand;ctx.fillRect(x,y,T+.5,T+.5);const h=hash2(tx,ty);ctx.fillStyle='rgba(160,110,60,.18)';ctx.beginPath();ctx.ellipse(x+h*T,y+(1-h)*T,22,6,0.3,0,Math.PI*2);ctx.fill()}continue}
    if(t===PARK){ctx.fillStyle=C.park[(tx+ty)%2];ctx.fillRect(x,y,T+.5,T+.5);if(C.snow){const h=hash2(tx,ty);if(h<0.3){ctx.fillStyle='rgba(180,200,220,.35)';ctx.beginPath();ctx.ellipse(x+h*3*T,y+T/2,20,7,0,0,Math.PI*2);ctx.fill()}}continue}
    if(t===LOT){ctx.fillStyle=C.lot;ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='rgba(255,255,255,.6)';if(ly===4||ly===7){ctx.fillRect(x,y+(ly===4?0:24),2,40)}continue}
    if(t===BLD){ctx.fillStyle='#8e8778';ctx.fillRect(x,y,T+.5,T+.5);continue}
    if(t===PLAZA){ctx.fillStyle=C.plaza[(tx+ty)%2];ctx.fillRect(x,y,T+.5,T+.5);ctx.strokeStyle='rgba(120,100,80,.22)';ctx.lineWidth=1;
      if(C.cobble){for(let i=0;i<4;i++)for(let j=0;j<4;j++)ctx.strokeRect(x+i*16+(j%2)*8,y+j*16,16,16)}else ctx.strokeRect(x+8,y+8,T-16,T-16);continue}
    if(t===PIER){ctx.fillStyle='#9a6b3f';ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='#82572f';for(let i=0;i<T;i+=9)ctx.fillRect(x+i,y,2,T);if(ty%3===0){ctx.fillStyle='#5b3b1e';ctx.fillRect(x,y,T,3)}continue}
    if(t===ICE){ctx.fillStyle=C.ice;ctx.fillRect(x,y,T+.5,T+.5);const h=hash2(tx,ty);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+h*T,y);ctx.lineTo(x+T*0.5,y+T*h);ctx.lineTo(x+T,y+T*(1-h));ctx.stroke();continue}
    if(t===ROCK){const h=hash2(tx,ty);ctx.fillStyle=shade(C.rock,(h-0.5)*0.25);ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='rgba(0,0,0,.12)';ctx.beginPath();ctx.ellipse(x+h*T,y+(1-h)*T,18,10,h*3,0,Math.PI*2);ctx.fill();
      if(C.snow&&h>0.55){ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(x+h*30,y+8,16,6)}continue}
    if(t===FOREST){ctx.fillStyle=C.forest;ctx.fillRect(x,y,T+.5,T+.5);continue}
    if(t===RAIL){ctx.fillStyle='#8a7d6b';ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='#5b4632';for(let i=0;i<T;i+=12)ctx.fillRect(x+i,y+(ty%2?4:0),7,T-4);ctx.fillStyle='#c0c4c8';ctx.fillRect(x,y+(ty%2?18:42),T,4);continue}
  }
  // rounded curbs: block corners and the outside of L-bends get curves instead of sharp squares
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const t=map[ty*W+tx],x=tx*T,y=ty*T,lx=tx%10,ly=ty%10;
    if(t===SW&&(lx===2||lx===9)&&(ly===2||ly===9)){
      const sx=lx===2?-1:1,sy=ly===2?-1:1;const nx=tx+sx,ny=ty+sy;
      if(nx<0||ny<0||nx>=W||ny>=H)continue;
      if(map[ty*W+nx]!==ROAD||map[ny*W+tx]!==ROAD)continue;
      const cx=x+(sx<0?T:0),cy=y+(sy<0?T:0),st=sx<0?(sy<0?Math.PI:Math.PI/2):(sy<0?-Math.PI/2:0);
      ctx.fillStyle=C.road;ctx.fillRect(x,y,T+.5,T+.5);
      ctx.fillStyle=C.sw;ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,T,st,st+Math.PI/2);ctx.closePath();ctx.fill();
      ctx.strokeStyle=C.curb;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,T-1.5,st,st+Math.PI/2);ctx.stroke();
    }
    if(t===ROAD&&lx<2&&ly<2){
      const sx=lx===0?-1:1,sy=ly===0?-1:1;const nx=tx+sx,ny=ty+sy;
      if(nx<0||ny<0||nx>=W||ny>=H)continue;
      const a=map[ty*W+nx],b=map[ny*W+tx];if(a===ROAD||b===ROAD||a===RAIL||b===RAIL)continue;
      const cx=x+(sx<0?T:0),cy=y+(sy<0?T:0);const st=sx<0?(sy<0?Math.PI:Math.PI/2):(sy<0?-Math.PI/2:0);
      ctx.fillStyle=a===PLAZA||b===PLAZA?C.plaza[1]:C.sw;ctx.fillRect(x,y,T+.5,T+.5);
      ctx.fillStyle=C.road;ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,T,st,st+Math.PI/2);ctx.closePath();ctx.fill();
    }
  }
  // sweeping curves at L-bends: cover the square corner, then lay a wide arc of road
  for(const cv of CURVES.values()){const n=cv.n;if(n.x+CR+T<x0||n.x-CR-T>x1||n.y+CR+T<y0||n.y-CR-T>y1)continue;
    ctx.fillStyle=TH.id===4?C.park[0]:C.sw;
    for(const d of cv.o){const D=DIRS0[d];const xs=[n.x-T,n.x+T,n.x+D[0]*CR],ys=[n.y-T,n.y+T,n.y+D[1]*CR];ctx.fillRect(Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))}
    const A=DIRS0[cv.o[0]],B=DIRS0[cv.o[1]],q=cv.q;const a0=Math.atan2(n.y+A[1]*CR-q.y,n.x+A[0]*CR-q.x),a1=Math.atan2(n.y+B[1]*CR-q.y,n.x+B[0]*CR-q.x),ccw=angDiff(a0,a1)<0;
    ctx.strokeStyle=C.curb;ctx.lineWidth=2*T+8;ctx.beginPath();ctx.arc(q.x,q.y,CR,a0,a1,ccw);ctx.stroke();
    ctx.strokeStyle=C.road;ctx.lineWidth=2*T;ctx.beginPath();ctx.arc(q.x,q.y,CR,a0,a1,ccw);ctx.stroke();
    if(C.lines){ctx.strokeStyle=C.lines;ctx.lineWidth=4;ctx.setLineDash([30,26]);ctx.beginPath();ctx.arc(q.x,q.y,CR,a0,a1,ccw);ctx.stroke();ctx.setLineDash([])}}
  const bx0=clamp(Math.floor(x0/T/10),0,NB-1),bx1=clamp(Math.floor(x1/T/10),0,NB-1),by0=clamp(Math.floor(y0/T/10),0,NB-1),by1=clamp(Math.floor(y1/T/10),0,NB-1);
  // beach umbrellas & towels
  for(let by=by0;by<=by1;by++)for(const u of beachB[by]){if(u.x<x0-40||u.x>x1+40||u.y<y0-40||u.y>y1+40)continue;
    if(u.towel){ctx.save();ctx.translate(u.x,u.y);ctx.rotate(u.r);ctx.fillStyle=u.c;ctx.fillRect(-9,-16,18,32);ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(-9,-4,18,4);ctx.restore()}
    else{ctx.fillStyle='rgba(0,0,0,.15)';circ(u.x+6,u.y+6,22);for(let i=0;i<8;i++){ctx.fillStyle=i%2?u.c:'#fff';ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.arc(u.x,u.y,22,i*Math.PI/4+u.r,(i+1)*Math.PI/4+u.r);ctx.fill()}}}
  // forest canopy (dense pines you can't drive through)
  if(TH.id===4||TH.edge==='forest'){for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(map[ty*W+tx]!==FOREST)continue;const h=hash2(tx,ty),x=tx*T,y=ty*T;
    ctx.fillStyle='#163a22';circ(x+T*0.3+h*10,y+T*0.35,26);ctx.fillStyle=h<0.5?'#2c6a3c':'#25603a';circ(x+T*0.7,y+T*0.6+h*8,24);ctx.fillStyle='#3a7d48';circ(x+T*0.45,y+T*0.7,16)}}
  // mountain peaks and mesa tops drawn inside their blocks
  for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++){const k=blocks[by*NB+bx];
    if(k==='mount'){const ox=(bx*10+6)*T,oy=(by*10+6)*T;ctx.save();ctx.beginPath();ctx.rect((bx*10+2)*T,(by*10+2)*T,8*T,8*T);ctx.clip();for(let i=0;i<3;i++){const h=hash2(bx*3+i,by);const px=ox+(i-1)*2.4*T,py=oy+(h-0.3)*1.6*T,s=2.1*T+h*0.7*T;
      ctx.fillStyle='#5f6672';ctx.beginPath();ctx.moveTo(px,py-s);ctx.lineTo(px+s,py+s*0.75);ctx.lineTo(px-s,py+s*0.75);ctx.fill();
      ctx.fillStyle='#4a505b';ctx.beginPath();ctx.moveTo(px,py-s);ctx.lineTo(px+s,py+s*0.75);ctx.lineTo(px,py+s*0.75);ctx.fill();
      ctx.fillStyle='#f4f8fb';ctx.beginPath();ctx.moveTo(px,py-s);ctx.lineTo(px+s*0.38,py-s*0.35);ctx.lineTo(px+s*0.1,py-s*0.45);ctx.lineTo(px-s*0.1,py-s*0.3);ctx.lineTo(px-s*0.38,py-s*0.35);ctx.fill()}ctx.restore()}
    if(k==='mesa'){const ox=(bx*10+2)*T,oy=(by*10+2)*T;ctx.fillStyle='#c4744a';ctx.fillRect(ox+20,oy+20,8*T-40,8*T-40);ctx.fillStyle='#d98c5f';ctx.fillRect(ox+50,oy+50,8*T-100,8*T-100);
      ctx.strokeStyle='rgba(90,40,20,.35)';ctx.lineWidth=4;for(let i=1;i<4;i++){ctx.strokeRect(ox+20+i*14,oy+20+i*14,8*T-40-i*28,8*T-40-i*28)}}}
  // gas station forecourts
  for(const g of GAS){if(g.x>x1||g.x+g.w<x0||g.y>y1||g.y+g.h<y0)continue;
    ctx.fillStyle='#5b5b66';ctx.fillRect(g.x,g.y,g.w,g.h);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=3;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(g.x+i*1.5*T,g.y+g.h-1.4*T);ctx.lineTo(g.x+i*1.5*T,g.y+g.h);ctx.stroke()}
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){const px=g.x+1.5*T+i*1.5*T,py=g.y+1.9*T+j*1.4*T;ctx.fillStyle='#ddd';ctx.fillRect(px-26,py-8,52,16);ctx.fillStyle='#e63946';ctx.fillRect(px-9,py-13,18,26);ctx.fillStyle='#fff';ctx.fillRect(px-6,py-9,12,7)}}
  // ramps and boost pads
  for(const r of RAMPS){if(r.x<x0-200||r.x>x1+200||r.y<y0-200||r.y>y1+200)continue;ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);const L=r.l,Wd=r.w;
    const base=r.ski?'#f4f8fb':r.dirt?'#b9773f':TH.id===2?'#e6eef5':TH.id===4?'#7a5233':TH.id===1?'#8d7b65':TH.id===3?'#c98a4a':'#ff4fa3';
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(-L/2+8,-Wd/2+8,L,Wd);
    const g=ctx.createLinearGradient(-L/2,0,L/2,0);g.addColorStop(0,shade(base.length===7?base:'#888888',-0.35));g.addColorStop(0.5,base);g.addColorStop(1,shade(base.length===7?base:'#888888',-0.35));ctx.fillStyle=g;ctx.fillRect(-L/2,-Wd/2,L,Wd);
    if(TH.id===4&&!r.dirt){ctx.strokeStyle='rgba(40,25,10,.6)';ctx.lineWidth=2;for(let i=-Wd/2+8;i<Wd/2;i+=12){ctx.beginPath();ctx.moveTo(-L/2,i);ctx.lineTo(L/2,i);ctx.stroke()}}
    ctx.fillStyle=r.ski?'#1d4f8a':'#ffd166';for(const s of[-1,1])for(let i=0;i<2;i++){ctx.beginPath();ctx.moveTo(s*(6+i*14),-10);ctx.lineTo(s*(14+i*14),0);ctx.lineTo(s*(6+i*14),10);ctx.lineTo(s*(2+i*14),10);ctx.lineTo(s*(10+i*14),0);ctx.lineTo(s*(2+i*14),-10);ctx.fill()}
    if(r.ski){ctx.fillStyle='#e63946';ctx.fillRect(-L/2,-Wd/2,L,6);ctx.fillRect(-L/2,Wd/2-6,L,6)}ctx.restore()}
  for(const p of PADS){if(p.x<x0-80||p.x>x1+80||p.y<y0-80||p.y>y1+80)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
    ctx.fillStyle='rgba(20,0,46,.75)';rr(-42,-24,84,48,8);ctx.fill();const ph=(frame*0.08)%1;
    for(let i=0;i<3;i++){const t=(i/3+ph)%1;ctx.fillStyle=`rgba(127,246,255,${0.35+t*0.6})`;const x=-30+t*48;ctx.beginPath();ctx.moveTo(x,-16);ctx.lineTo(x+14,0);ctx.lineTo(x,16);ctx.lineTo(x-8,16);ctx.lineTo(x+6,0);ctx.lineTo(x-8,-16);ctx.fill()}
    ctx.strokeStyle='#7ff6ff';ctx.lineWidth=2;rr(-42,-24,84,48,8);ctx.stroke();ctx.restore()}
  // wooden bridges where Timberline's dirt roads cross the lake
  if(TH.col.dirt)for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(map[ty*W+tx]!==ROAD)continue;const k=blocks[(ty/10|0)*NB+(tx/10|0)];if(k!=='water')continue;
    const x=tx*T,y=ty*T,h=ty%10<2;ctx.fillStyle='#8a6a48';ctx.fillRect(x,y,T+.5,T+.5);ctx.fillStyle='#6b4f32';for(let i=0;i<T;i+=10)h?ctx.fillRect(x+i,y,3,T):ctx.fillRect(x,y+i,T,3)}
  if(TH.id===3){const bx=3,by=2;const ox=(bx*10+2)*T,oy=(by*10+2)*T;if(ox<x1&&ox+18*T>x0&&oy<y1&&oy+18*T>y0){ctx.save();ctx.translate(ox+9*T,oy+9*T);ctx.rotate(-0.12);ctx.font='150px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(60,20,10,.35)';ctx.fillText('DUST',14,-120+14);ctx.fillText('SPRINGS',14,80+14);ctx.fillStyle='#fff8ec';ctx.fillText('DUST',0,-120);ctx.fillText('SPRINGS',0,80);ctx.restore()}}
  // railway
  for(const r of RAILS){if(r.y+T<y0||r.y-T>y1)continue;ctx.fillStyle='#d9d9d9';ctx.fillRect(Math.max(x0,r.x0),r.y-30,x1-Math.max(x0,r.x0),4);ctx.fillRect(Math.max(x0,r.x0),r.y+26,x1-Math.max(x0,r.x0),4)}
  // landmark bases (flat, under the cars)
  for(const o of SOLIDS){const R0=Math.max(o.rx,o.ry);if(o.x+R0+T<x0||o.x-R0-T>x1||o.y+R0+T<y0||o.y-R0-T>y1)continue;
    if(o.kind==='island'){ctx.fillStyle=C.sw;circ(o.x,o.y,o.rx+3);ctx.fillStyle=C.snow?'#f4f8fb':'#5cae52';circ(o.x,o.y,o.rx-2);ctx.fillStyle='#ff70a6';for(let i=0;i<5;i++)circ(o.x+Math.cos(i*1.26)*7,o.y+Math.sin(i*1.26)*7,3);
      ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=3;ctx.setLineDash([10,10]);ctx.beginPath();ctx.arc(o.x,o.y,44,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
    else if(o.kind==='fountain'){const r=o.rx;
      ctx.fillStyle='#c9b48a';circ(o.x,o.y,r+34);ctx.strokeStyle='#e8dcc4';ctx.lineWidth=6;for(let i=0;i<16;i++){const a=i*Math.PI/8;ctx.beginPath();ctx.moveTo(o.x+Math.cos(a)*(r+4),o.y+Math.sin(a)*(r+4));ctx.lineTo(o.x+Math.cos(a)*(r+34),o.y+Math.sin(a)*(r+34));ctx.stroke()}
      ctx.fillStyle='#b9a98a';circ(o.x,o.y,r+2);ctx.fillStyle='#2f9fd0';circ(o.x,o.y,r-14);ctx.fillStyle='#4fc3e8';circ(o.x,o.y,r-26);
      ctx.fillStyle='#b9a98a';circ(o.x,o.y,r*0.5);ctx.fillStyle='#4fc3e8';circ(o.x,o.y,r*0.5-14);
      for(let i=0;i<24;i++){const a=i*Math.PI/12+frame*0.01,rr=r*0.75+Math.sin(frame*0.08+i)*8;ctx.fillStyle='rgba(255,255,255,.75)';circ(o.x+Math.cos(a)*rr,o.y+Math.sin(a)*rr,6)}
      for(let i=0;i<12;i++){const a=i*Math.PI/6-frame*0.02;ctx.fillStyle='rgba(255,255,255,.85)';circ(o.x+Math.cos(a)*r*0.32,o.y+Math.sin(a)*r*0.32,5)}
      ctx.fillStyle='#e8c35a';circ(o.x,o.y,26);ctx.fillStyle='#ffd166';for(let i=0;i<5;i++){const a=i*1.2566-Math.PI/2;ctx.beginPath();ctx.ellipse(o.x+Math.cos(a)*22,o.y+Math.sin(a)*22,22,8,a,0,Math.PI*2);ctx.fill()}}
    else if(o.kind==='planter'){ctx.fillStyle='#9c8a66';circ(o.x,o.y,o.rx);ctx.fillStyle='#5a8f3c';circ(o.x,o.y,o.rx-8)}
    else if(o.kind==='lighthouse'){for(let i=0;i<9;i++){const rx=o.x+Math.cos(i*0.7)*(o.rx+20),ry=o.y+Math.sin(i*0.7)*(o.rx+16),r=16+(i%3)*5;ctx.fillStyle='#8f8a80';circ(rx+3,ry+3,r);ctx.fillStyle='#b5afa3';circ(rx,ry,r)}ctx.fillStyle='#d8d2c4';circ(o.x,o.y,o.rx+10)}
    else if(o.kind==='stadium'){ctx.fillStyle='#bfc3cc';ctx.beginPath();ctx.ellipse(o.x,o.y,o.rx+40,o.ry+40,0,0,Math.PI*2);ctx.fill()}
    else if(o.kind==='keep'){ctx.fillStyle='#7d7468';ctx.fillRect(o.x-o.rx-40,o.y-o.ry-40,o.rx*2+80,o.ry*2+80)}
    else if(o.kind==='icehut'){ctx.fillStyle='rgba(255,255,255,.6)';circ(o.x,o.y,o.rx+14)}
    else if(o.kind==='campfire'){ctx.fillStyle='#6b6b6b';for(let i=0;i<8;i++)circ(o.x+Math.cos(i*0.785)*o.rx,o.y+Math.sin(i*0.785)*o.rx,6);ctx.fillStyle='#5b3b1e';ctx.fillRect(o.x-12,o.y-3,24,6);ctx.fillRect(o.x-3,o.y-12,6,24);
      for(let i=0;i<5;i++){const f=Math.sin(frame*0.3+i*2)*4;ctx.fillStyle=i%2?'#ffd166':'#ff7b00';circ(o.x+Math.cos(i*1.25)*5,o.y+Math.sin(i*1.25)*5-f,7-i)}}
    else if(o.kind==='skull'){ctx.fillStyle='#efe6d4';circ(o.x,o.y,7);ctx.fillRect(o.x-12,o.y+4,24,3)}}
}
// tall things drawn over the cars
function drawLandmarks(x0,y0,x1,y1,night){
  const inV=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
  const par=(x,y,h)=>({x:x+(x-cam.x)*h*0.0006,y:y+(y-cam.y)*h*0.0006});   // fake height: tall things lean away from the camera
  const me0=pPos();
  // tunnels (mountains) and canyon walls (mesas)
  for(const t of TUNNELS){if(t.x>x1+50||t.x+t.w<x0-50||t.y>y1+50||t.y+t.h<y0-50)continue;
    const inside=me0.x>t.x-10&&me0.x<t.x+t.w+10&&me0.y>t.y-10&&me0.y<t.y+t.h+10;
    if(t.kind==='mount'){ctx.globalAlpha=inside?0.28:0.92;ctx.fillStyle='#5f6672';ctx.fillRect(t.x-6,t.y-6,t.w+12,t.h+12);ctx.fillStyle='#f4f8fb';ctx.globalAlpha*=0.6;for(let i=0;i<4;i++){const h=hash2(t.x/T+i,t.y/T);circ(t.x+t.w*h,t.y+t.h*(1-h),18)}ctx.globalAlpha=1;
      if(!t.node){ctx.fillStyle='#1b1e24';if(t.h0){ctx.fillRect(t.x-6,t.y-4,12,t.h+8);ctx.fillRect(t.x+t.w-6,t.y-4,12,t.h+8)}else{ctx.fillRect(t.x-4,t.y-6,t.w+8,12);ctx.fillRect(t.x-4,t.y+t.h-6,t.w+8,12)}}}
    else{ctx.fillStyle='rgba(90,40,20,.35)';if(t.h0){ctx.fillRect(t.x,t.y,t.w,10);ctx.fillRect(t.x,t.y+t.h-10,t.w,10)}else{ctx.fillRect(t.x,t.y,10,t.h);ctx.fillRect(t.x+t.w-10,t.y,10,t.h)}}}
  for(const o of SOLIDS){const R0=Math.max(o.rx,o.ry);if(!inV(o.x,o.y,R0+400))continue;
    if(o.kind==='stadium'){const{x,y,rx,ry}=o;
      ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x+30,y+30,rx,ry,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#e9ebf0';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
      const seat=['#ff4fa3','#4da3ff','#ffd166','#5dff8f'];
      for(let ring=0;ring<4;ring++){const k=18+ring*34;for(let i=0;i<32;i++){ctx.fillStyle=(i+ring)%2?seat[ring]:shade(seat[ring],-0.2);ctx.beginPath();ctx.ellipse(x,y,rx-k,ry-k,0,i*Math.PI/16,(i+1)*Math.PI/16);ctx.ellipse(x,y,rx-k-30,ry-k-30,0,(i+1)*Math.PI/16,i*Math.PI/16,true);ctx.fill()}}
      const fx=rx-170,fy=ry-170;ctx.fillStyle='#3fa857';ctx.beginPath();ctx.ellipse(x,y,fx,fy,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#4cb862';for(let i=-4;i<4;i+=2)ctx.fillRect(x+i*fx/5,y-fy*0.7,fx/5,fy*1.4);
      ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeRect(x-fx*0.78,y-fy*0.62,fx*1.56,fy*1.24);ctx.beginPath();ctx.moveTo(x,y-fy*0.62);ctx.lineTo(x,y+fy*0.62);ctx.stroke();ctx.beginPath();ctx.arc(x,y,fy*0.25,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='64px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('SOLARA',x,y);
      ctx.fillStyle='#111';ctx.fillRect(x-150,y-ry+8,300,70);ctx.fillStyle='#ff4fa3';ctx.font='26px Bungee,Impact,sans-serif';ctx.fillText('HOME 3 · 2 AWAY',x,y-ry+44)}
    else if(o.kind==='tower'){const p=par(o.x,o.y,420);ctx.strokeStyle='#8a8f99';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      ctx.fillStyle='#2b2d42';ctx.fillRect(p.x-36,p.y-22,72,44);ctx.fillStyle=night>0.2?'#fffbe0':'#c9ccd6';for(let i=0;i<4;i++)for(let j=0;j<2;j++)ctx.fillRect(p.x-32+i*17,p.y-18+j*19,13,15);
      if(night>0.2){ctx.fillStyle=`rgba(255,250,210,${night*0.18})`;circ(p.x,p.y,260)}}
    else if(o.kind==='lighthouse'){const base=o.rx;const top=par(o.x,o.y,700);
      ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(o.x+60,o.y+60,base,base*0.8,0.6,0,Math.PI*2);ctx.fill();
      for(let i=0;i<=10;i++){const t=i/10,px=o.x+(top.x-o.x)*t,py=o.y+(top.y-o.y)*t,r=base-(base-30)*t;ctx.fillStyle=(i>>1)%2?'#e63946':'#fafafa';circ(px,py,r)}
      ctx.fillStyle='#2b2d42';circ(top.x,top.y,40);ctx.fillStyle='#ffe066';circ(top.x,top.y,26);ctx.fillStyle='#e63946';circ(top.x,top.y,14);
      const a=frame*0.025;ctx.fillStyle=`rgba(255,240,160,${0.12+night*0.25})`;for(const s of[0,Math.PI]){ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.arc(top.x,top.y,1100,a+s-0.1,a+s+0.1);ctx.closePath();ctx.fill()}}
    else if(o.kind==='wheelhub'){const c=par(o.x,o.y,160),r=2.6*T;
      ctx.strokeStyle='#8a8f99';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(o.x-60,o.y+40);ctx.lineTo(c.x,c.y);ctx.lineTo(o.x+60,o.y+40);ctx.stroke();
      ctx.strokeStyle='#7ff6ff';ctx.lineWidth=7;ctx.beginPath();ctx.arc(c.x,c.y,r,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ff4fa3';ctx.lineWidth=4;ctx.beginPath();ctx.arc(c.x,c.y,r*0.7,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<16;i++){const a=i*Math.PI/8+frame*0.005;ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r);ctx.stroke();
        ctx.fillStyle=['#ff4fa3','#ffd166','#7ff6ff','#5dff8f'][i%4];rr(c.x+Math.cos(a)*r-14,c.y+Math.sin(a)*r-11,28,22,6);ctx.fill()}
      ctx.fillStyle='#fff';circ(c.x,c.y,18);ctx.fillStyle='#ff4fa3';circ(c.x,c.y,9)}
    else if(o.kind==='lifeguard'){const p=par(o.x,o.y,140);ctx.strokeStyle='#8a6a45';ctx.lineWidth=6;for(const[a,b]of[[-14,-14],[14,-14],[-14,14],[14,14]]){ctx.beginPath();ctx.moveTo(o.x+a,o.y+b);ctx.lineTo(p.x+a*0.8,p.y+b*0.8);ctx.stroke()}
      ctx.fillStyle='#e63946';ctx.fillRect(p.x-24,p.y-24,48,48);ctx.fillStyle='#fff';ctx.fillRect(p.x-24,p.y-5,48,10)}
    else if(o.kind==='planter'){drawTree({x:o.x,y:o.y,s:1.7,r:o.x})}
    // ---- Altstadt ----
    else if(o.kind==='stall'){ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(o.x-o.rx+8,o.y-o.ry+8,o.rx*2,o.ry*2);for(let i=0;i<6;i++){ctx.fillStyle=i%2?o.c:'#fff';ctx.fillRect(o.x-o.rx+i*o.rx/3,o.y-o.ry,o.rx/3,o.ry*2)}}
    else if(o.kind==='clocktower'){const p=par(o.x,o.y,380),r=o.rx;
      ctx.fillStyle='#8f8270';quad(o.x-r,o.y+r,p.x-r*0.8,p.y+r*0.8,p.x+r*0.8,p.y+r*0.8,o.x+r,o.y+r);ctx.fillStyle='#a39480';quad(o.x+r,o.y-r,p.x+r*0.8,p.y-r*0.8,p.x+r*0.8,p.y+r*0.8,o.x+r,o.y+r);
      const c=r*0.8;ctx.fillStyle='#9b2c2c';ctx.beginPath();ctx.moveTo(p.x-c,p.y-c);ctx.lineTo(p.x+c,p.y-c);ctx.lineTo(p.x,p.y);ctx.fill();ctx.fillStyle='#7f1d1d';ctx.beginPath();ctx.moveTo(p.x+c,p.y-c);ctx.lineTo(p.x+c,p.y+c);ctx.lineTo(p.x,p.y);ctx.fill();
      ctx.fillStyle='#b5423a';ctx.beginPath();ctx.moveTo(p.x-c,p.y+c);ctx.lineTo(p.x+c,p.y+c);ctx.lineTo(p.x,p.y);ctx.fill();ctx.fillStyle='#c0574d';ctx.beginPath();ctx.moveTo(p.x-c,p.y-c);ctx.lineTo(p.x-c,p.y+c);ctx.lineTo(p.x,p.y);ctx.fill();
      ctx.fillStyle='#ffd166';circ(p.x,p.y,6)}
    else if(o.kind==='keep'){const p=par(o.x,o.y,260);ctx.fillStyle='#8d8577';quad(o.x-o.rx,o.y-o.ry,p.x-o.rx,p.y-o.ry,p.x+o.rx,p.y-o.ry,o.x+o.rx,o.y-o.ry);quad(o.x-o.rx,o.y+o.ry,p.x-o.rx,p.y+o.ry,p.x+o.rx,p.y+o.ry,o.x+o.rx,o.y+o.ry);quad(o.x-o.rx,o.y-o.ry,p.x-o.rx,p.y-o.ry,p.x-o.rx,p.y+o.ry,o.x-o.rx,o.y+o.ry);quad(o.x+o.rx,o.y-o.ry,p.x+o.rx,p.y-o.ry,p.x+o.rx,p.y+o.ry,o.x+o.rx,o.y+o.ry);
      ctx.fillStyle='#a89f90';ctx.fillRect(p.x-o.rx,p.y-o.ry,o.rx*2,o.ry*2);ctx.fillStyle='#958c7d';for(let i=0;i<8;i++){ctx.fillRect(p.x-o.rx+i*o.rx/4,p.y-o.ry-10,o.rx/8,12);ctx.fillRect(p.x-o.rx+i*o.rx/4,p.y+o.ry-2,o.rx/8,12)}
      ctx.fillStyle='#e63946';ctx.fillRect(p.x-2,p.y-60,4,60);ctx.fillRect(p.x+2,p.y-60,36,22)}
    else if(o.kind==='ctower'){const p=par(o.x,o.y,320);for(let i=0;i<=6;i++){const t=i/6;ctx.fillStyle=i<6?'#8d8577':'#a89f90';circ(o.x+(p.x-o.x)*t,o.y+(p.y-o.y)*t,o.rx)}ctx.fillStyle='#7f1d1d';circ(p.x,p.y,o.rx*0.75);ctx.fillStyle='#9b2c2c';ctx.beginPath();ctx.moveTo(p.x,p.y-o.rx*0.75);ctx.arc(p.x,p.y,o.rx*0.75,-Math.PI/2,Math.PI/2);ctx.fill()}
    else if(o.kind==='cwall'){const p=par(o.x,o.y,120);ctx.fillStyle='#857c6e';ctx.fillRect(o.x-o.rx,o.y-o.ry,o.rx*2,o.ry*2);ctx.fillStyle='#a39a8b';ctx.fillRect(p.x-o.rx,p.y-o.ry,o.rx*2,o.ry*2);ctx.fillStyle='#7d7468';
      if(o.rx>o.ry){for(let x=-o.rx;x<o.rx;x+=24)ctx.fillRect(p.x+x,p.y-o.ry-6,12,8)}else{for(let y=-o.ry;y<o.ry;y+=24)ctx.fillRect(p.x-o.rx-6,p.y+y,8,12)}}
    // ---- Frostpine ----
    else if(o.kind==='pylon'){const p=par(o.x,o.y,220);ctx.strokeStyle='#666';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle='#444';ctx.fillRect(p.x-30,p.y-5,60,10)}
    else if(o.kind==='flag'){ctx.strokeStyle='#333';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x,o.y-30);ctx.stroke();ctx.fillStyle=o.c;ctx.fillRect(o.x,o.y-30,16,11)}
    else if(o.kind==='icehut'){ctx.fillStyle='#c0392b';ctx.fillRect(o.x-18,o.y-16,36,32);ctx.fillStyle='#f4f8fb';ctx.fillRect(o.x-20,o.y-18,40,10)}
    // ---- Dust Springs ----
    else if(o.kind==='watertower'){const p=par(o.x,o.y,420);ctx.strokeStyle='#6b4f2a';ctx.lineWidth=7;for(const[a,b]of[[-30,-30],[30,-30],[-30,30],[30,30]]){ctx.beginPath();ctx.moveTo(o.x+a,o.y+b);ctx.lineTo(p.x+a*0.6,p.y+b*0.6);ctx.stroke()}
      ctx.fillStyle='#9fb8c9';circ(p.x,p.y,52);ctx.fillStyle='#8aa4b6';circ(p.x+6,p.y+6,40);ctx.fillStyle='#b0643c';ctx.font='18px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('DUST SPRINGS',p.x,p.y)}
    // ---- Timberline ----
    else if(o.kind==='tent'){ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.moveTo(o.x+8,o.y-o.ry+8);ctx.lineTo(o.x+o.rx+8,o.y+o.ry+8);ctx.lineTo(o.x-o.rx+8,o.y+o.ry+8);ctx.fill();
      ctx.fillStyle=o.c;ctx.beginPath();ctx.moveTo(o.x,o.y-o.ry);ctx.lineTo(o.x+o.rx,o.y+o.ry);ctx.lineTo(o.x-o.rx,o.y+o.ry);ctx.fill();ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.moveTo(o.x,o.y-o.ry);ctx.lineTo(o.x+o.rx,o.y+o.ry);ctx.lineTo(o.x,o.y+o.ry);ctx.fill()}
    else if(o.kind==='firetower'){const p=par(o.x,o.y,600);ctx.strokeStyle='#6b4f2a';ctx.lineWidth=6;for(const[a,b]of[[-26,-26],[26,-26],[-26,26],[26,26]]){ctx.beginPath();ctx.moveTo(o.x+a,o.y+b);ctx.lineTo(p.x+a*0.5,p.y+b*0.5);ctx.stroke()}
      ctx.fillStyle='#8b5a3c';ctx.fillRect(p.x-30,p.y-30,60,60);ctx.fillStyle='#5b3b1e';ctx.beginPath();ctx.moveTo(p.x-38,p.y-38);ctx.lineTo(p.x+38,p.y-38);ctx.lineTo(p.x+38,p.y+38);ctx.lineTo(p.x-38,p.y+38);ctx.closePath();ctx.lineWidth=4;ctx.stroke()}
    else if(o.kind==='campfire'&&night>0.2){ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,220);g.addColorStop(0,`rgba(255,150,60,${0.45*night})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(o.x-220,o.y-220,440,440);ctx.globalCompositeOperation='source-over'}}
  // the cathedral: cross-shaped roof and a tall spire
  if(CHURCH&&inV(CHURCH.x+CHURCH.w/2,CHURCH.y+CHURCH.h/2,700)){const b=CHURCH,cx=b.x+b.w/2,cy=b.y+b.h/2,t=par(cx,cy,140),sp=par(cx,b.y+b.h*0.82,520);
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(b.x+20,b.y+20,b.w,b.h);ctx.fillStyle='#cdbb98';ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.fillStyle='#7d8a8f';ctx.fillRect(t.x-b.w*0.2,t.y-b.h/2,b.w*0.4,b.h);ctx.fillRect(t.x-b.w/2,t.y-b.h*0.32,b.w,b.h*0.22);ctx.fillStyle='#65737a';ctx.fillRect(t.x,t.y-b.h/2,b.w*0.2,b.h);ctx.fillRect(t.x-b.w/2,t.y-b.h*0.21,b.w,b.h*0.11);
    ctx.fillStyle='#e9c46a';for(let i=0;i<6;i++)circ(t.x-b.w*0.16+((i%2)*b.w*0.32),t.y-b.h*0.4+(i>>1)*b.h*0.3,7);
    ctx.strokeStyle='#5b6b70';ctx.lineWidth=26;ctx.beginPath();ctx.moveTo(cx,b.y+b.h*0.82);ctx.lineTo(sp.x,sp.y);ctx.stroke();ctx.fillStyle='#4a5a60';circ(sp.x,sp.y,22);ctx.fillStyle='#ffd166';ctx.fillRect(sp.x-3,sp.y-30,6,26);ctx.fillRect(sp.x-11,sp.y-22,22,6)}
  for(const o of SOLIDS){if(!inV(o.x,o.y,300))continue;
    if(o.kind==='pump'){const a=Math.sin(frame*0.05+o.ph)*0.35;const p=par(o.x,o.y,120);ctx.fillStyle='#333';ctx.fillRect(o.x-30,o.y-8,60,16);ctx.strokeStyle='#555';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(o.x-10,o.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);ctx.fillStyle='#e9c46a';ctx.fillRect(-46,-6,92,12);ctx.fillStyle='#333';ctx.beginPath();ctx.moveTo(46,-12);ctx.quadraticCurveTo(62,0,46,12);ctx.fill();ctx.restore()}
    if(o.kind==='ufo'){const p=par(o.x,o.y,60);ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(o.x+20,o.y+20,o.rx,o.ry*0.8,0.4,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(0.35);ctx.fillStyle='#9aa4b1';ctx.beginPath();ctx.ellipse(0,0,o.rx,o.ry*0.55,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#c8d0da';ctx.beginPath();ctx.ellipse(0,-6,o.rx*0.75,o.ry*0.38,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(127,255,170,.8)';circ(0,-10,22);for(let i=0;i<8;i++){ctx.fillStyle=(frame>>3)%2===i%2?'#5dff8f':'#ff4fa3';circ(Math.cos(i*0.785)*o.rx*0.85,Math.sin(i*0.785)*o.ry*0.45,5)}ctx.restore();
      if((frame%20)===0)part(o.x+(R()-.5)*60,o.y+(R()-.5)*40,0,-0.5,80,14,'#888','smoke')}}
  if(TH.id===1||TH.id===2){const bx0=clamp(Math.floor(x0/T/10),0,NB-1),bx1=clamp(Math.floor(x1/T/10),0,NB-1),by0=clamp(Math.floor(y0/T/10),0,NB-1),by1=clamp(Math.floor(y1/T/10),0,NB-1);
    for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++)for(const l of lampB[by*NB+bx]){if(!inV(l.x,l.y,40))continue;const p=par(l.x,l.y,70);ctx.strokeStyle='#2b2d42';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=night>0.2?'#fff2b3':'#2b2d42';circ(p.x,p.y,6)}
    if(night>0.2){ctx.globalCompositeOperation='lighter';for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++)for(const l of lampB[by*NB+bx]){if(!inV(l.x,l.y,120))continue;ctx.fillStyle=`rgba(255,210,120,${night*0.13})`;circ(l.x,l.y,90)}ctx.globalCompositeOperation='source-over'}}
  // ski lift cable and moving chairs
  for(const l of LIFTS){if(!inV(l.x0,(l.y0+l.y1)/2,Math.abs(l.y1-l.y0)))continue;const a=par(l.x0,l.y0,220),b=par(l.x1,l.y1,220);
    for(const off of[-22,22]){ctx.strokeStyle='#333';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.x+off,a.y);ctx.lineTo(b.x+off,b.y);ctx.stroke()}
    for(let i=0;i<10;i++){const t=((frame*0.0015+i/10)%1);const up=par(l.x0,l.y0+(l.y1-l.y0)*t,220),dn=par(l.x0,l.y1+(l.y0-l.y1)*t,220);ctx.fillStyle='#e63946';ctx.fillRect(up.x+16,up.y-6,14,12);ctx.fillStyle='#1d4f8a';ctx.fillRect(dn.x-30,dn.y-6,14,12)}}
  // the train
  for(const c of trainCars()){if(!inV(c.x,c.y,200))continue;const p=par(c.x,c.y,60);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(c.x-66,c.y-22,140,52);
    ctx.fillStyle=c.loco?'#7f1d1d':'#2a4d69';rr(p.x-68,p.y-26,136,52,10);ctx.fill();ctx.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<5;i++)ctx.fillRect(p.x-56+i*24,p.y-18,16,10),ctx.fillRect(p.x-56+i*24,p.y+8,16,10);
    if(c.loco){ctx.fillStyle='#ffd166';ctx.fillRect(p.x+c.dir*60-4,p.y-14,8,8);ctx.fillRect(p.x+c.dir*60-4,p.y+6,8,8)}}
  // Sunset Pier carousel and pier arches (Port Solara)
  if(TH.id===0){const cx=1.6*T,cy=139*T;if(inV(cx,cy,300)){const c=par(cx,cy,90);for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#ff4fa3':'#fff';ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.arc(c.x,c.y,90,i*Math.PI/6+frame*0.01,(i+1)*Math.PI/6+frame*0.01);ctx.fill()}ctx.fillStyle='#ffd166';circ(c.x,c.y,18)}}
  for(const p of PIERS){const ax=5.2*T,ay=(p.y+p.h/2)*T;if(!inV(ax,ay,300))continue;const t=par(ax,ay,120);
    ctx.strokeStyle='#ff4fa3';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(ax,ay-p.h*T/2+10);ctx.lineTo(t.x,t.y-p.h*T/2+10);ctx.moveTo(ax,ay+p.h*T/2-10);ctx.lineTo(t.x,t.y+p.h*T/2-10);ctx.stroke();
    ctx.fillStyle='#14002e';ctx.fillRect(t.x-26,t.y-p.h*T/2+4,52,p.h*T-8);ctx.save();ctx.translate(t.x,t.y);ctx.rotate(-Math.PI/2);ctx.fillStyle='#ffd166';ctx.font='26px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.name.toUpperCase(),0,0);ctx.restore()}
  // gas station canopies (see-through when you're under one)
  for(const g of GAS){if(!inV(g.x+g.w/2,g.y+g.h/2,g.w))continue;const under=me0.x>g.x&&me0.x<g.x+g.w&&me0.y>g.y&&me0.y<g.y+g.h;
    const p=par(g.x+g.w/2,g.y+2.6*T,90),w=g.w-1.4*T,h=2.6*T;ctx.globalAlpha=under?0.35:0.95;
    ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(p.x-w/2+20,p.y-h/2+20,w,h);ctx.fillStyle='#f7f7f7';ctx.fillRect(p.x-w/2,p.y-h/2,w,h);ctx.fillStyle='#e63946';ctx.fillRect(p.x-w/2,p.y-h/2,w,16);ctx.fillRect(p.x-w/2,p.y+h/2-16,w,16);
    ctx.fillStyle='#14213d';ctx.font=(TH.gasName.length>9?34:46)+'px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(TH.gasName,p.x,p.y-8);ctx.fillStyle='#e63946';ctx.font='18px Bungee,Impact,sans-serif';ctx.fillText('BOOST REFILL',p.x,p.y+30);ctx.globalAlpha=1;
    const s=par(g.x+g.w-0.4*T,g.y+0.4*T,260);ctx.strokeStyle='#666';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(g.x+g.w-0.4*T,g.y+0.4*T);ctx.lineTo(s.x,s.y);ctx.stroke();ctx.fillStyle='#e63946';rr(s.x-40,s.y-50,80,100,10);ctx.fill();ctx.fillStyle='#fff';ctx.font='20px Bungee,sans-serif';ctx.fillText('GAS',s.x,s.y-22);ctx.fillStyle='#ffd166';ctx.fillText('$3.29',s.x,s.y+14)}
  // motel signs
  for(const p of POI){if(!p.motel||!inV(p.x,p.y,500))continue;const sx=p.x+2.6*T,sy=p.y-2.6*T,s=par(sx,sy,300);ctx.strokeStyle='#666';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(s.x,s.y);ctx.stroke();
    ctx.fillStyle='#14002e';rr(s.x-70,s.y-30,140,60,10);ctx.fill();ctx.fillStyle=(frame>>4)%2||night<0.2?'#ff4fa3':'#7a1a4a';ctx.font='30px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('MOTEL',s.x,s.y-2);ctx.fillStyle='#7ff6ff';ctx.font='12px Bungee,sans-serif';ctx.fillText('VACANCY',s.x,s.y+20)}
  // marina boats
  for(const b of BOATS){if(!inV(b.x,b.y,120))continue;const L=b.big?80:48,Wd=b.big?26:18;
    ctx.save();ctx.translate(b.x,b.y+Math.sin(frame*0.03+b.ph)*2);ctx.rotate(b.a===undefined?Math.PI/2:b.a+Math.sin(frame*0.01+b.ph)*0.05);ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(6,6,L/2,Wd/2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(L/2,0);ctx.quadraticCurveTo(L/4,-Wd/2,-L/2,-Wd/2+2);ctx.lineTo(-L/2,Wd/2-2);ctx.quadraticCurveTo(L/4,Wd/2,L/2,0);ctx.fill();ctx.fillStyle=b.c;ctx.fillRect(-L/4,-Wd/4,L/3,Wd/2);if(b.big){ctx.fillStyle='#14213d';ctx.fillRect(-L/4+4,-Wd/4+3,L/6,Wd/2-6)}ctx.restore()}
  // big names over each landmark
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of POI){if(p.ly===undefined||!inV(p.x,p.ly,600))continue;const fs=p.gas||p.motel?0:p.r>=3?64:48;if(!fs)continue;
    ctx.font=fs+'px Bungee,Impact,sans-serif';ctx.lineWidth=10;ctx.strokeStyle='rgba(20,0,46,.85)';ctx.strokeText(p.name.toUpperCase(),p.x,p.ly);ctx.fillStyle='#fff';ctx.fillText(p.name.toUpperCase(),p.x,p.ly)}
}
function drawBuildingShadows(list){ctx.fillStyle='rgba(0,0,0,.22)';for(const b of list){const s=b.hgt*0.12;ctx.beginPath();ctx.moveTo(b.x+b.w,b.y);ctx.lineTo(b.x+b.w+s,b.y+s);ctx.lineTo(b.x+b.w+s,b.y+b.h+s);ctx.lineTo(b.x+s,b.y+b.h+s);ctx.lineTo(b.x,b.y+b.h);ctx.lineTo(b.x+b.w,b.y+b.h);ctx.fill()}}
function quad(a,b,c,d,e,f,g,h){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineTo(e,f);ctx.lineTo(g,h);ctx.closePath();ctx.fill()}
function drawBuilding(b,night){
  if(b.kind==='church')return;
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
  if(b.gable||b.kind==='cabin'||b.kind==='lodge'){const along=b.w>=b.h,roof=b.snowy?'#f4f8fb':TH.id===1?'#b5523b':shade(b.col,-0.25),roof2=b.snowy?'#d5dee6':TH.id===1?'#93412e':shade(b.col,-0.4);
    ctx.fillStyle=roof;ctx.fillRect(rx,ry,b.w,b.h);ctx.fillStyle=roof2;if(along)ctx.fillRect(rx,ry+b.h/2,b.w,b.h/2);else ctx.fillRect(rx+b.w/2,ry,b.w/2,b.h);
    ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=3;ctx.beginPath();if(along){ctx.moveTo(rx,ry+b.h/2);ctx.lineTo(rx+b.w,ry+b.h/2)}else{ctx.moveTo(rx+b.w/2,ry);ctx.lineTo(rx+b.w/2,ry+b.h)}ctx.stroke();
    if(!b.snowy){ctx.strokeStyle='rgba(0,0,0,.08)';ctx.lineWidth=2;ctx.beginPath();for(let i=8;i<(along?b.h:b.w);i+=10){if(along){ctx.moveTo(rx,ry+i);ctx.lineTo(rx+b.w,ry+i)}else{ctx.moveTo(rx+i,ry);ctx.lineTo(rx+i,ry+b.h)}}ctx.stroke()}
    ctx.fillStyle='#6b6b6b';ctx.fillRect(rx+b.w*0.7,ry+b.h*0.2,10,10);
    if(b.kind==='lodge'){ctx.fillStyle='#ffd166';ctx.font='26px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('SKI LODGE',rx+b.w/2,ry+b.h/2)}
    if(night>0.2&&TH.id!==0){ctx.fillStyle=`rgba(255,200,120,${night*0.25})`;circ(rx+b.w/2,ry+b.h+12,30)}
    return}
  ctx.fillStyle=b.rim;ctx.fillRect(rx,ry,b.w,b.h);ctx.fillStyle=b.col;ctx.fillRect(rx+5,ry+5,b.w-10,b.h-10);
  if(b.snowy){ctx.fillStyle='rgba(244,248,251,.85)';ctx.fillRect(rx+5,ry+5,b.w-10,b.h-10)}
  for(const[a,c]of b.ac){ctx.fillStyle='#9aa0a6';ctx.fillRect(rx+a,ry+c,18,14);ctx.fillStyle='#6c7177';circ(rx+a+9,ry+c+7,4)}
  if(b.pad){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(rx+b.w/2,ry+b.h/2,26,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='bold 26px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('H',rx+b.w/2,ry+b.h/2+1)}
  if(b.kind){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='32px Bungee,Impact,sans-serif';
    if(b.kind==='pd'){ctx.fillStyle=b.snowy?'#1d4f8a':'#fff';ctx.font=(TH.pdName.length>11?24:32)+'px Bungee,Impact,sans-serif';ctx.fillText(TH.pdName,rx+b.w/2,ry+b.h/2)}
    if(b.kind==='station'){ctx.fillStyle='#fff';ctx.fillText('BAHNHOF',rx+b.w/2,ry+b.h/2)}
    if(b.kind==='motel'&&b.w>b.h){ctx.fillStyle='#c0392b';ctx.fillText('MOTEL',rx+b.w/2,ry+b.h/2)}
    if(b.kind==='hosp'){ctx.fillStyle='#e63946';ctx.fillRect(rx+b.w/2-14,ry+b.h/2-48,28,96);ctx.fillRect(rx+b.w/2-48,ry+b.h/2-14,96,28)}
    if(b.kind==='garage'){ctx.fillStyle='#ffd166';ctx.fillText(TH.garName[0],rx+b.w/2,ry+b.h/2-(TH.garName[1]?20:0));if(TH.garName[1])ctx.fillText(TH.garName[1],rx+b.w/2,ry+b.h/2+20)}}
  if(night>0.2&&TH.id===0){ctx.strokeStyle=b.neon;ctx.globalAlpha=night*0.9;ctx.lineWidth=3;ctx.shadowColor=b.neon;ctx.shadowBlur=FX.low?0:14;ctx.strokeRect(rx+3,ry+3,b.w-6,b.h-6);ctx.shadowBlur=0;ctx.globalAlpha=1}
}
function drawTree(t){
  const kind=TH.tree;
  if(FX.low){ctx.fillStyle=kind==='cactus'?'#4f8a3c':kind==='snowpine'?'#e8eef3':'#35984d';circ(t.x,t.y,16*t.s);return}
  if(kind==='palm'){
    const k=0.03*t.s,ox=(t.x-cam.x)*k,oy=(t.y-cam.y)*k;
    ctx.strokeStyle='#7a5a3a';ctx.lineWidth=5*t.s;ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(t.x+ox,t.y+oy);ctx.stroke();
    const cx=t.x+ox,cy=t.y+oy;
    ctx.fillStyle='rgba(0,0,0,.18)';circ(t.x+10,t.y+10,20*t.s);
    for(let i=0;i<7;i++){const a=t.r+i*0.9+Math.sin(frame*0.02+t.r)*0.05;ctx.fillStyle=i%2?'#2f8f46':'#3fa857';ctx.save();ctx.translate(cx,cy);ctx.rotate(a);ctx.beginPath();ctx.ellipse(13*t.s,0,15*t.s,5.5*t.s,0,0,Math.PI*2);ctx.fill();ctx.restore()}
    ctx.fillStyle='#6b4f2a';circ(cx,cy,4*t.s);return}
  if(kind==='cactus'){const s=t.s;ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(t.x+8,t.y+8,10*s,22*s,0.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#4f8a3c';rr(t.x-6*s,t.y-22*s,12*s,40*s,6*s);ctx.fill();rr(t.x-18*s,t.y-10*s,8*s,18*s,4*s);ctx.fill();rr(t.x+10*s,t.y-16*s,8*s,16*s,4*s);ctx.fill();
    ctx.fillStyle='#5fa04a';ctx.fillRect(t.x-2*s,t.y-20*s,3*s,36*s);return}
  // pines and oaks seen from above: layered round canopies leaning away from the camera
  const k=0.025*t.s,ox=(t.x-cam.x)*k,oy=(t.y-cam.y)*k;
  ctx.fillStyle='rgba(0,0,0,.2)';circ(t.x+10,t.y+10,22*t.s);
  const cols=kind==='oak'?['#3f7d3a','#4c8f45','#5aa152']:['#1f5233','#2a6a40','#357d4c'];
  for(let i=0;i<3;i++){const f=i/2;ctx.fillStyle=cols[i];circ(t.x+ox*f,t.y+oy*f,(22-i*6)*t.s)}
  if(kind==='snowpine'){ctx.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<4;i++){const a=t.r+i*1.6;circ(t.x+ox*0.6+Math.cos(a)*9*t.s,t.y+oy*0.6+Math.sin(a)*9*t.s,5*t.s)}circ(t.x+ox,t.y+oy,4*t.s)}
}
function drawBike(c,m){
  const L=c.L,w=c.Wd;
  ctx.fillStyle='rgba(0,0,0,.35)';rr(-L/2+3,-w/2+4,L,w,6);ctx.fill();
  ctx.fillStyle='#111';ctx.fillRect(L/2-11,-3,11,6);ctx.fillRect(-L/2,-3,11,6);
  ctx.fillStyle=c.col;rr(-L/2+6,-w/2+2,L-12,w-4,6);ctx.fill();
  ctx.fillStyle='#222';ctx.fillRect(L/2-12,-w/2,3,w);
  ctx.fillStyle=m.cop?'#14213d':'#ffd166';circ(-2,0,5.5);
  if(m.cop){const f=(frame>>3)%2;ctx.fillStyle=f?'#ff2d55':'#2d7dff';ctx.fillRect(-L/2+4,-4,4,8)}
  ctx.fillStyle='#fff7c2';ctx.fillRect(L/2-2,-2,2,4);
}
// secret bodies from the map codes
function wheels4(L,w,fx,rx,big){ctx.fillStyle='#111';const ww=big?16:12,wh=big?9:6;for(const sx of[fx,rx])for(const sy of[-w/2-(big?4:1),w/2-(big?5:5)])ctx.fillRect(sx-ww/2,sy,ww,wh)}
function camo(L,w){ctx.save();ctx.beginPath();rr(-L/2,-w/2,L,w,8);ctx.clip();const cs=['#3b5323','#6b4f2a','#2f3b1f','#8a7a4f'];for(let i=0;i<14;i++){ctx.fillStyle=cs[i%4];ctx.beginPath();ctx.ellipse(-L/2+((i*37)%L),-w/2+((i*23)%w),9,5,i,0,Math.PI*2);ctx.fill()}ctx.restore()}
function drawSpecialBody(c,m,L,w,body){
  ctx.fillStyle='rgba(0,0,0,.35)';rr(-L/2+3,-w/2+5,L,w,8);ctx.fill();
  const lights=()=>{if(!c.cop)return;const f=(frame>>3)%2;ctx.fillStyle=f?'#ff2d55':'#550011';ctx.fillRect(-4,-w/2+4,7,(w-8)/2);ctx.fillStyle=f?'#001a55':'#2d7dff';ctx.fillRect(-4,0,7,(w-8)/2)};
  const win='#1b2b3a';
  if(m.sp==='limo'){wheels4(L,w,L*0.33,-L*0.33);ctx.fillStyle=body;rr(-L/2,-w/2,L,w,9);ctx.fill();if(c.paint==='camo')camo(L,w);ctx.fillStyle='#c0c0c0';ctx.fillRect(L/2-4,-w/2+4,4,w-8);
    ctx.fillStyle=win;rr(-L*0.3,-w/2+3,L*0.5,w-6,4);ctx.fill();ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(-L*0.28,-w/2+4,L*0.46,3);ctx.fillStyle='#ffd166';circ(L/2-6,0,3);lights()}
  else if(m.sp==='tram'){ctx.fillStyle=body;rr(-L/2,-w/2,L,w,12);ctx.fill();if(c.paint==='camo')camo(L,w);ctx.fillStyle='#f1faee';ctx.fillRect(-L/2+6,-w/2+2,L-12,6);ctx.fillRect(-L/2+6,w/2-8,L-12,6);
    ctx.fillStyle=win;for(let i=0;i<6;i++)ctx.fillRect(-L/2+10+i*13,-w/2+3,9,4),ctx.fillRect(-L/2+10+i*13,w/2-7,9,4);ctx.strokeStyle='#333';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(8,6);ctx.moveTo(-8,6);ctx.lineTo(8,-6);ctx.stroke();lights()}
  else if(m.sp==='plow'){wheels4(L,w,L*0.25,-L*0.3,1);ctx.fillStyle=body;rr(-L/2,-w/2+2,L*0.85,w-4,6);ctx.fill();if(c.paint==='camo')camo(L*0.85,w-4);ctx.fillStyle='#c9ccd6';ctx.beginPath();ctx.moveTo(L/2-4,-w/2-8);ctx.quadraticCurveTo(L/2+10,0,L/2-4,w/2+8);ctx.lineTo(L/2-12,w/2+6);ctx.quadraticCurveTo(L/2,0,L/2-12,-w/2-6);ctx.fill();
    ctx.fillStyle=win;rr(L*0.02,-w/2+5,L*0.16,w-10,3);ctx.fill();ctx.fillStyle='#ff9f1c';circ(-L*0.1,0,4);lights()}
  else if(m.sp==='sled'){ctx.fillStyle='#ccc';ctx.fillRect(L*0.05,-w/2-3,L*0.45,3);ctx.fillRect(L*0.05,w/2,L*0.45,3);ctx.fillStyle='#222';ctx.fillRect(-L/2,-w/2+3,L*0.45,w-6);ctx.fillStyle=body;rr(-L*0.2,-w/2+2,L*0.7,w-4,8);ctx.fill();ctx.fillStyle='#111';circ(-L*0.12,0,6);ctx.fillStyle='#7ff6ff';ctx.fillRect(L*0.25,-5,6,10);lights()}
  else if(m.sp==='buggy'){wheels4(L,w,L*0.32,-L*0.3,1);ctx.strokeStyle=body;ctx.lineWidth=4;ctx.strokeRect(-L*0.32,-w/2+4,L*0.62,w-8);ctx.beginPath();ctx.moveTo(-L*0.32,-w/2+4);ctx.lineTo(L*0.3,w/2-4);ctx.moveTo(-L*0.32,w/2-4);ctx.lineTo(L*0.3,-w/2+4);ctx.stroke();
    ctx.fillStyle='#333';rr(-L*0.15,-7,L*0.3,14,4);ctx.fill();ctx.fillStyle='#fff';circ(-L*0.05,0,5);ctx.fillStyle=body;ctx.fillRect(L*0.3,-w/2+6,L*0.18,w-12);ctx.fillStyle='#555';ctx.fillRect(-L/2,-6,8,12);lights()}
  else if(m.sp==='runner'){wheels4(L,w,L*0.3,-L*0.3);ctx.fillStyle=body;rr(-L/2,-w/2,L,w,10);ctx.fill();if(c.paint==='camo')camo(L,w);ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(-L/2+2,-3,L-4,6);
    ctx.fillStyle='#111';rr(L*0.1,-6,L*0.2,12,3);ctx.fill();ctx.fillStyle=win;rr(-L*0.22,-w/2+4,L*0.28,w-8,4);ctx.fill();ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(-L/2-2,-w/2+2);ctx.lineTo(-L/2-12,-w/2-6);ctx.lineTo(-L/2+6,-w/2+2);ctx.fill();lights()}
  else if(m.sp==='squatch'){wheels4(L,w,L*0.3,-L*0.3,1);ctx.fillStyle='#111';for(const sx of[L*0.3,-L*0.3])for(const sy of[-1,1])circ(sx,sy*(w/2+2),11);
    ctx.fillStyle=body;rr(-L/2+4,-w/2+4,L-8,w-8,12);ctx.fill();if(c.paint==='camo')camo(L-8,w-8);ctx.strokeStyle=shade(c.col.length===7?c.col:'#6b4423',-0.3);ctx.lineWidth=2;for(let i=0;i<22;i++){const x=-L/2+8+(i*13)%(L-16),y=-w/2+8+(i*7)%(w-16);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+5);ctx.stroke()}
    ctx.fillStyle='#2b1a0e';circ(L*0.28,0,10);ctx.fillStyle='#fff';circ(L*0.33,-4,2.5);circ(L*0.33,4,2.5);ctx.fillStyle='#fff';for(let i=0;i<4;i++)ctx.fillRect(L/2-6,-8+i*5,4,3);lights()}
  else if(m.sp==='tank'){const base=c.col.length===7?c.col:'#4b5320';ctx.fillStyle='#1b1b1b';ctx.fillRect(-L/2,-w/2-2,L,10);ctx.fillRect(-L/2,w/2-8,L,10);ctx.fillStyle='#3a3a3a';for(let i=0;i<9;i++){const o=((frame*Math.abs(c.spd||0)*0.4)+i*9)%L;ctx.fillRect(-L/2+o,-w/2-2,3,10);ctx.fillRect(-L/2+o,w/2-8,3,10)}
    ctx.fillStyle=body;rr(-L/2+4,-w/2+7,L-8,w-14,4);ctx.fill();if(c.paint==='camo')camo(L-8,w-14);ctx.fillStyle=shade(base,-0.25);ctx.fillRect(-L/2+6,-w/2+9,10,w-18);
    const ta=(c.turret===undefined?0:c.turret)-c.a;ctx.save();ctx.rotate(ta);ctx.fillStyle=shade(base,-0.12);ctx.fillRect(0,-4,L*0.62,8);ctx.fillStyle='#222';ctx.fillRect(L*0.6,-5,6,10);ctx.fillStyle=shade(base,0.08);circ(0,0,w*0.3);ctx.fillStyle=shade(base,-0.3);circ(-4,-5,4);ctx.restore();
    if(c.flash>0){ctx.save();ctx.rotate(ta);ctx.fillStyle='#ffd166';circ(L*0.7,0,10);ctx.restore()}lights()}
  else if(m.sp==='humvee'){wheels4(L,w,L*0.3,-L*0.32,1);ctx.fillStyle=body;rr(-L/2,-w/2,L,w,4);ctx.fill();if(c.paint==='camo')camo(L,w);ctx.fillStyle=shade(c.col.length===7?c.col:'#5a5a3c',-0.2);ctx.fillRect(L*0.1,-w/2+3,L*0.3,w-6);
    ctx.fillStyle='#1b2b3a';ctx.fillRect(L*0.02,-w/2+4,6,w-8);ctx.fillStyle='#333';circ(-L*0.12,0,8);ctx.fillRect(-L*0.12,-2,18,4);ctx.fillStyle='#222';for(let i=0;i<4;i++)ctx.fillRect(L/2-3,-w/2+5+i*(w-10)/4,4,3);lights()}
  else if(m.sp==='jeep'){wheels4(L,w,L*0.3,-L*0.3,1);ctx.fillStyle=body;rr(-L/2,-w/2,L,w,5);ctx.fill();if(c.paint==='camo')camo(L,w);ctx.fillStyle=shade(c.col.length===7?c.col:'#6a994e',-0.2);ctx.fillRect(-L*0.3,-w/2+3,L*0.45,w-6);
    ctx.fillStyle='#222';circ(-L/2-3,0,8);ctx.fillStyle='#444';circ(-L/2-3,0,4);ctx.fillStyle='#ffd166';circ(L/2-4,-w/2+5,3);circ(L/2-4,w/2-5,3);ctx.fillStyle='#333';for(let i=0;i<5;i++)ctx.fillRect(L/2-2,-w/2+5+i*(w-10)/5,3,2);lights()}
}
function drawCar(c){
  ctx.save();ctx.translate(c.x,c.y);
  if(c.z>0){ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(c.z*0.6,c.z*0.9,c.L/2,c.Wd/2,c.a,0,Math.PI*2);ctx.fill();const k=1+c.z/120;ctx.scale(k,k)}
  ctx.rotate(c.a);
  const L=c.L,w=c.Wd,m=MODELS[c.m];
  if(c.glow&&!c.dead){const g=ctx.createRadialGradient(0,0,4,0,0,L*0.85);g.addColorStop(0,c.glow);g.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha*=0.55;ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,L*0.85,w*1.4,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha/=0.55}
  const body=c.dead?'#2a2a2a':c.prism?`hsl(${(frame*4+c.id*40)%360},90%,62%)`:c.paint==='frost'?`hsl(195,75%,${80+Math.sin(frame*0.05+c.id)*8}%)`:c.paint==='sunset'?`hsl(${15+Math.sin(frame*0.03+c.id)*22},95%,58%)`:c.col;
  if(m.sp&&!c.dead){drawSpecialBody(c,m,L,w,body);ctx.restore();return}
  if(m.bike&&!c.dead){drawBike(c,m);ctx.restore();return}
  if(m.kart&&!c.dead){
    ctx.fillStyle='rgba(0,0,0,.35)';rr(-L/2+3,-w/2+4,L,w,6);ctx.fill();
    ctx.fillStyle='#111';for(const sx of[L*0.32,-L*0.32])for(const sy of[-w/2-2,w/2-4])ctx.fillRect(sx-6,sy,12,6);
    ctx.fillStyle=body;rr(-L/2+2,-w/2+3,L-4,w-6,6);ctx.fill();ctx.fillStyle='#222';rr(-L*0.15,-5,10,10,3);ctx.fill();ctx.fillStyle='#fff';circ(-L*0.18,0,6);ctx.fillStyle='#7ff6ff';ctx.fillRect(-L*0.18+1,-4,4,8);
    ctx.fillStyle='#555';ctx.fillRect(-L/2-6,-4,8,8);const fl=6+Math.random()*10;ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(-L/2-6,-4);ctx.lineTo(-L/2-6-fl,0);ctx.lineTo(-L/2-6,4);ctx.fill();
    if(c.cop){const f=(frame>>3)%2;ctx.fillStyle=f?'#ff2d55':'#2d7dff';ctx.fillRect(L*0.1,-3,5,6)}
    ctx.restore();return}
  ctx.fillStyle='rgba(0,0,0,.35)';rr(-L/2+3,-w/2+5,L,w,8);ctx.fill();
  ctx.fillStyle='#111';for(const sx of[L*0.3,-L*0.3])for(const sy of[-w/2-1,w/2-5])ctx.fillRect(sx-6,sy,12,6);
  ctx.fillStyle=body;
  if(m.shark&&!c.dead){ctx.beginPath();ctx.moveTo(L/2+6,0);ctx.quadraticCurveTo(L/2,-w/2,0,-w/2);ctx.lineTo(-L/2+6,-w/2);ctx.lineTo(-L/2,-w/2-6);ctx.lineTo(-L/2+4,0);ctx.lineTo(-L/2,w/2+6);ctx.lineTo(-L/2+6,w/2);ctx.lineTo(0,w/2);ctx.quadraticCurveTo(L/2,w/2,L/2+6,0);ctx.fill()}
  else rr(-L/2,-w/2,L,w,m.phantom?12:8),ctx.fill();
  if(c.paint==='camo'&&!c.dead&&!m.shark)camo(L,w);
  if(!c.dead){
    // livery
    if(c.liv){const lc=c.col==='#111111'||c.col==='#2b2d42'||c.col==='#14213d'?'rgba(255,255,255,.85)':'rgba(20,20,30,.75)';
      if(c.liv===1){ctx.fillStyle=lc;ctx.fillRect(-L/2+2,-5,L-4,3);ctx.fillRect(-L/2+2,2,L-4,3)}
      else if(c.liv===2){for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#ffd166':'#ff7b00';const y=-w/2+3+i*(w-6)/5;ctx.beginPath();ctx.moveTo(L/2-2,y);ctx.lineTo(L/2-2,y+(w-6)/5);ctx.lineTo(L*0.05-i%2*8,y+(w-6)/10);ctx.fill()}}
      else if(c.liv===3){for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2){ctx.fillStyle=lc;ctx.fillRect(L*0.22+i*5,-w/2+2+j*(w-4)/3,5,(w-4)/3)}}
      else if(c.liv===4){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-L/2+2,-w/2+1,L*0.45,w-2)}
      else if(c.liv===5){ctx.strokeStyle='#ffd166';ctx.lineWidth=3;for(const sy of[-1,1]){ctx.beginPath();ctx.moveTo(L/2-6,sy*(w/2-3));ctx.lineTo(L*0.15,sy*(w/2-7));ctx.lineTo(0,sy*(w/2-2));ctx.lineTo(-L*0.2,sy*(w/2-7));ctx.lineTo(-L/2+4,sy*(w/2-3));ctx.stroke()}}
      else if(c.liv===6){ctx.fillStyle='#fff';circ(L*0.3,0,w*0.3);ctx.fillStyle='#111';ctx.font=`bold ${Math.round(w*0.36)}px Inter,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(c.id%90+10),L*0.3,1)}}
    if(m.muscle){ctx.fillStyle='#111';rr(L*0.18,-5,L*0.2,10,3);ctx.fill();ctx.fillStyle='#222';ctx.fillRect(-L/2-2,-w/2+1,5,w-2)}
    if(m.phantom){ctx.fillStyle='#111';ctx.beginPath();ctx.moveTo(-L/2,-w/2);ctx.lineTo(-L/2-8,-w/2-5);ctx.lineTo(-L/2+10,-w/2+2);ctx.fill();ctx.beginPath();ctx.moveTo(-L/2,w/2);ctx.lineTo(-L/2-8,w/2+5);ctx.lineTo(-L/2+10,w/2-2);ctx.fill()}
    if(m.shark){ctx.fillStyle='#fff';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(L/2-4,-w/2+6+i*(w-12)/5);ctx.lineTo(L/2+3,-w/2+6+(i+0.5)*(w-12)/5);ctx.lineTo(L/2-4,-w/2+6+(i+1)*(w-12)/5);ctx.fill()}
      ctx.fillStyle='#111';circ(L*0.3,-w/2+5,2.5);circ(L*0.3,w/2-5,2.5)}
    if(c.cop&&!m.under&&!c.liv){ctx.fillStyle='#14213d';ctx.fillRect(L*0.22,-w/2+1,L*0.27,w-2);ctx.fillRect(-L/2+2,-w/2+1,L*0.16,w-2)}
    if(m.sport){ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(-L/2+2,-3,L-4,2);ctx.fillRect(-L/2+2,2,L-4,2)}
    ctx.fillStyle='rgba(18,28,48,.9)';
    if(m.pick){rr(L*0.02,-w/2+3,L*0.14,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L*0.12,-w/2+3,L*0.16,w-6,3);ctx.fill();ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-L/2+3,-w/2+4,L*0.33,w-8)}
    else if(m.van){rr(L*0.24,-w/2+3,L*0.12,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L/2+3,-w/2+3,L*0.72,w-6,3);ctx.fill()}
    else if(m.armor){ctx.fillStyle='#111';rr(L*0.18,-w/2+4,L*0.1,w-8,2);ctx.fill();ctx.fillStyle=c.roof;rr(-L/2+3,-w/2+3,L*0.66,w-6,3);ctx.fill();ctx.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<4;i++)ctx.fillRect(-L/2+8+i*L*0.15,-w/2+5,2,w-10)}
    else if(m.suv){rr(L*0.12,-w/2+3,L*0.14,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L*0.36,-w/2+3,L*0.48,w-6,3);ctx.fill();ctx.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<3;i++)ctx.fillRect(-L*0.3+i*L*0.14,-w/2+4,L*0.08,2)}
    else{rr(L*0.06,-w/2+3,L*0.16,w-6,3);ctx.fill();rr(-L*0.34,-w/2+3,L*0.11,w-6,3);ctx.fill();ctx.fillStyle=c.roof;rr(-L*0.22,-w/2+3,L*0.28,w-6,3);ctx.fill()}
    if(m.taxi){ctx.fillStyle='#222';ctx.fillRect(-L*0.1,-4,8,8)}
    if(m.shark){ctx.fillStyle=shade(c.col.length===7?c.col:'#888888',-0.35);ctx.beginPath();ctx.moveTo(L*0.05,0);ctx.lineTo(-L*0.25,-3);ctx.lineTo(-L*0.25,3);ctx.fill();ctx.beginPath();ctx.moveTo(-L*0.05,0);ctx.lineTo(-L*0.28,-1);ctx.lineTo(-L*0.24,0);ctx.lineTo(-L*0.28,1);ctx.fill()}
    if(c.cop&&!m.under){const f=(frame>>3)%2;ctx.fillStyle=f?'#ff2d55':'#550011';ctx.fillRect(-4,-w/2+3,7,(w-6)/2);ctx.fillStyle=f?'#001a55':'#2d7dff';ctx.fillRect(-4,0,7,(w-6)/2)}
    if(c.cop&&m.under){const f=(frame>>3)%2;ctx.fillStyle=f?'#ff2d55':'#2d7dff';ctx.fillRect(L*0.18,-w/2+4,3,4);ctx.fillRect(L*0.18,w/2-8,3,4)}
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

// minimap prerender (redrawn whenever the map changes)
const MS=3;const mm=document.createElement('canvas');mm.width=W*MS;mm.height=H*MS;
function renderMinimap(){const m=mm.getContext('2d');if(!m)return;
  const hx=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};const C0=TH.col;
  const C=[hx(C0.road),hx(C0.sw),[217,207,192],hx(C0.park[0]),hx(C0.sand),[64,178,222],hx(C0.lot),hx(C0.plaza[0]),[170,120,70],hx(C0.ice),hx(C0.rock),hx(C0.forest),[138,125,107]];
  if(TH.id!==0)C[5]=hx(C0.bg);
  const ZB={down:[148,158,200],ind:[176,156,128]};
  const im=m.createImageData(W*MS,H*MS),d=im.data;if(!d)return;
  for(let y=0;y<H*MS;y++)for(let x=0;x<W*MS;x++){const tx=(x/MS)|0,ty=(y/MS)|0,t=map[ty*W+tx];let c=C[t]||[0,0,0];if(t===BLD){const z=zones[((ty/10)|0)*NB+((tx/10)|0)];c=TH.id===0&&ZB[z]?ZB[z]:[150,135,120]}const o=(y*W*MS+x)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255}
  m.putImageData(im,0,0);
  m.strokeStyle=C0.road;
  for(const cv of CURVES.values()){const n=cv.n;m.fillStyle=C0.sw;for(const d0 of cv.o){const D=DIRS0[d0];const xs=[n.x-T,n.x+T,n.x+D[0]*CR],ys=[n.y-T,n.y+T,n.y+D[1]*CR];m.fillRect(Math.min(...xs)/T*MS,Math.min(...ys)/T*MS,(Math.max(...xs)-Math.min(...xs))/T*MS,(Math.max(...ys)-Math.min(...ys))/T*MS)}
    const A=DIRS0[cv.o[0]],B=DIRS0[cv.o[1]],q=cv.q;const a0=Math.atan2(n.y+A[1]*CR-q.y,n.x+A[0]*CR-q.x),a1=Math.atan2(n.y+B[1]*CR-q.y,n.x+B[0]*CR-q.x);m.lineWidth=2*MS;m.beginPath();m.arc(q.x/T*MS,q.y/T*MS,CR/T*MS,a0,a1,angDiff(a0,a1)<0);m.stroke()}
  for(const o of SOLIDS){if(o.kind==='flag'||o.kind==='skull'||o.kind==='pylon')continue;m.fillStyle=o.kind==='stadium'?'#e9ebf0':o.kind==='fountain'?'#4fc3e8':o.kind==='lighthouse'?'#e63946':o.kind==='wheelhub'?'#ff4fa3':o.kind==='island'||o.kind==='planter'?'#5cae52':o.kind==='tent'?o.c:'#8d8577';
    m.beginPath();if(o.rect)m.rect((o.x-o.rx)/T*MS,(o.y-o.ry)/T*MS,Math.max(2,o.rx*2/T*MS),Math.max(2,o.ry*2/T*MS));else m.ellipse(o.x/T*MS,o.y/T*MS,Math.max(1.5,o.rx/T*MS),Math.max(1.5,o.ry/T*MS),0,0,Math.PI*2);m.fill()}
  for(const r of RAILS){m.fillStyle='#5b4632';m.fillRect(r.x0/T*MS,r.y/T*MS-2,(W*T-r.x0)/T*MS,4)}
  m.fillStyle='#7ff6ff';for(const g of GAS)m.fillRect(g.x/T*MS+3,g.y/T*MS+3,g.w/T*MS-6,g.h/T*MS-6);
  const mark=(list,col)=>{m.fillStyle=col;for(const[bx,by]of list||[])m.fillRect((bx*10+3)*MS,(by*10+3)*MS,6*MS,6*MS)};
  mark(SPECIAL.pd,'#1f2f8f');mark(SPECIAL.hosp,'#e63946');mark(SPECIAL.garage,'#ffd166');mark(SPECIAL.hide,'#ff4fa3')}
buildWorld(0);

// =====================================================================
//  PALM COAST HEAT: COPS & ROBBERS  (multiplayer, host-run over WebRTC)
// =====================================================================
const VERSION='5.0';
const FPS=60;
// ---------------- tuning ----------------
const TUNE={
  copMax:12.8, robMax:12.6, lootSlow:0.92,           // top speeds (px/frame); loot makes robbers 8% slower
  boostMul:1.55, boostAcc:2.2, boostDrain:0.4,        // boost: x1.55 top speed, drains in 2.5 s
  regenCop:0.15, regenRob:0.12, regenLoot:0.08,       // boost refill per second
  arrestR:112, arrestT:0.8,                           // cuffing: stay within 112px for ~0.8 s (half that if the robber is stopped)
  jailT:20, ghostT:4, jailR:150,                      // jail sentence, spawn protection, jailbreak radius
  zoneR:150, zoneMove:120, pickupR:60,                // delivery zone radius, seconds between moves
  lootActive:5, revealR:900,                          // loot bags on map, cops see empty-handed robbers within this
};
// ---------------- shared state ----------------
let mode='menu';                // menu | lobby | play | end
// player settings (Settings page), saved in this browser
const PREFS={vol:45,zoom:100,gfx:'auto',units:'mph',shake:1,names:1,weather:1,hints:1,cam:0};
try{Object.assign(PREFS,JSON.parse(localStorage.getItem('pch_prefs')||'{}'))}catch(e){}
function savePrefs(){try{localStorage.setItem('pch_prefs',JSON.stringify(PREFS))}catch(e){}applyPrefs()}
function applyPrefs(){if(typeof mGain!=='undefined'&&mGain)mGain.gain.value=muted?0:PREFS.vol/100;if(PREFS.gfx==='low'&&!FX.low){FX.low=true;resize()}if(PREFS.gfx==='high'&&FX.low){FX.low=false;resize()}}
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
// server settings the admin panel can change (everyone else just plays with the defaults)
const SRV_DEF={goal:1,loot:1,arrest:1,jail:20,prot:4,zoneT:120,crates:1,regen:1,copSpd:1,robSpd:1,traffic:1,peds:1,tod:'cycle',grav:1,cheats:0,botSkill:1,rsp:'hideout',csp:'station'};
function srvFrom(o){const r={};for(const k in SRV_DEF)r[k]=o&&o[k]!==undefined?o[k]:SRV_DEF[k];return r}
let settings={len:360,bots:0,map:0,pub:1,name:'',...srvFrom(null)};
try{Object.assign(settings,srvFrom(JSON.parse(localStorage.getItem('pch_srv')||'null')))}catch(e){}
function sv(k){const o=(NET.isHost&&HS)?HS.settings:settings;const v=o&&o[k];return v===undefined?SRV_DEF[k]:v}
let endInfo=null;
function nowS(){return performance.now()/1000}
function say(text,col){feed.unshift({text,col:col||'#fff',t:300});if(feed.length>5)feed.pop()}
function big(text,sub,col){bigMsg={text,sub:sub||'',t:200,col:col||'#ff4fa3'}}
function teamOf(id){const r=roster.find(p=>p.id===id);return r?r.team:null}
function nameOf(id){const r=roster.find(p=>p.id===id);return r?r.name:'?'}

// ---------------- map points ----------------
let JAIL,HIDEOUT,ZONE_SPOTS=[],LOOT_SPOTS=[];
const LOOT_KINDS=new Set(['b','tower','ware','old','cabin']);
function worldSpots(){
  JAIL=PDS[1];                                                     // the central police / ranger station holds the jail
  HIDEOUT=HIDES_FIXED||HIDES[0]||{x:7*T,y:100.5*T};                // where robbers start
  ZONE_SPOTS=[];                                                   // parking lots far from the hideout work as drop-off zones
  for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++){if(blocks[by*NB+bx]!=='lot')continue;const p={x:(bx*10+5.5)*T,y:(by*10+5.5)*T};if(hyp(p.x-HIDEOUT.x,p.y-HIDEOUT.y)>2600&&hyp(p.x-JAIL.x,p.y-JAIL.y)>1500)ZONE_SPOTS.push(p)}
  for(const g of GARAGES)ZONE_SPOTS.push({x:g.x,y:g.y});
  LOOT_SPOTS=[];                                                   // the street side of shops and houses
  for(let y=0;y<H;y++)for(let x=10;x<W;x++){const lx=x%10,ly=y%10;if((lx===5&&(ly===2||ly===9))||(ly===5&&(lx===2||lx===9))){const bk=blocks[((y/10)|0)*NB+((x/10)|0)];const p={x:(x+0.5)*T,y:(y+0.5)*T};if(LOOT_KINDS.has(bk)&&!solid(p.x,p.y))LOOT_SPOTS.push(p)}}
  placeCodes();
}
function roadNear(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);for(let r=0;r<40;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
  const px=(tx+dx+0.5)*T,py=(ty+dy+0.5)*T;if(tileAt(px,py)===ROAD&&!solid(px,py))return{x:px,y:py,a:0}}return{x:HIDEOUT.x,y:HIDEOUT.y,a:0}}
function randRoad(){for(let k=0;k<500;k++){const x=(10+Math.floor(R()*(W-11))+0.5)*T,y=(1+Math.floor(R()*(H-2))+0.5)*T;if(tileAt(x,y)===ROAD&&!solid(x,y))return{x,y,a:Math.floor(R()*4)*Math.PI/2}}return{x:HIDEOUT.x,y:HIDEOUT.y,a:0}}
function centerSpawn(i){return roadNear(W*T/2+((i%3)-1)*3*T,H*T/2+(((i/3)|0)%3-1)*3*T)}
function copSpawn(i){const m=sv('csp');if(m==='random')return randRoad();if(m==='center')return centerSpawn(i);const p=PDS[i%PDS.length];return{x:p.x+((i/PDS.length|0)%3-1)*90,y:p.y+1.2*T,a:0}}
function robSpawn(i){const m=sv('rsp');if(m==='random')return randRoad();if(m==='center')return centerSpawn(i+5);return{x:HIDEOUT.x+((i%2)-0.5)*70,y:HIDEOUT.y+((i>>1)%3-1)*130,a:-Math.PI/2}}
function jailSpot(i){return{x:JAIL.x+((i%4)-1.5)*70,y:JAIL.y+1.2*T,a:0}}

// ---------------- my car ----------------
const ROB_COLS=['#ff4fa3','#ff7b00','#9b5cff','#22e07a','#ffd60a','#ff3b3b'];
function colorFor(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))|0;return ROB_COLS[Math.abs(h)%ROB_COLS.length]}
// ---------------- garage: body + wheels + kit, Mario Kart style ----------------
// Every body has the same stat budget (29). Wheels and kits trade one stat for another.
// Some exact combos are "tuned" and get +2 extra points. Secret parts (unlocked with codes hidden around the map) break the budget.
const SECRET_BODIES=[
  {n:'Golden Phantom',m:12,spd:11,acc:9,hnd:8,wgt:5,bst:8,d:'Secret hypercar',secret:'GOLDRUSH'},
  {n:'Shark Tank',m:13,spd:8,acc:7,hnd:6,wgt:12,bst:8,ram:1,d:'Secret armored shark with a built-in ram',secret:'JAWS'},
  {n:'Rocket Kart',m:14,spd:9,acc:12,hnd:12,wgt:2,bst:9,d:'Secret go-kart with a jet strapped on',secret:'ZOOMZOOM'},
  {n:'Kaiser Limo',m:15,spd:9,acc:6,hnd:6,wgt:11,bst:9,ram:1,d:'Altstadt secret: a royal limousine that shoves everything',secret:'KAISER'},
  {n:'Tram Car',m:16,spd:8,acc:5,hnd:4,wgt:13,bst:11,ram:1,d:'Altstadt secret: a whole tram. Nothing stops it',secret:'TRAM'},
  {n:'Yeti Plow',m:17,spd:7,acc:7,hnd:6,wgt:13,bst:8,ram:1,off:1,d:'Frostpine secret: snowplow, ignores snow, plows traffic',secret:'YETI'},
  {n:'Snowmobile',m:18,spd:10,acc:11,hnd:11,wgt:2,bst:8,off:1,d:'Frostpine secret: tiny, quick, flies over snow',secret:'SLEDDOG'},
  {n:'Scorpion Buggy',m:19,spd:11,acc:10,hnd:9,wgt:3,bst:8,off:1,d:'Dust Springs secret: dune buggy, no sand slowdown',secret:'SCORPION'},
  {n:'Roadrunner',m:20,spd:13,acc:9,hnd:6,wgt:5,bst:8,d:'Dust Springs secret: the fastest thing on four wheels',secret:'ROADRUNNER'},
  {n:'Sasquatch',m:21,spd:8,acc:8,hnd:5,wgt:13,bst:8,ram:1,off:1,d:'Timberline secret: big, furry and beefy. Plows through anything',secret:'SASQUATCH'},
  {n:'Ranger 4x4',m:22,spd:9,acc:9,hnd:9,wgt:7,bst:8,off:1,d:'Timberline secret: park ranger truck, goes anywhere',secret:'RANGER'}];
// military rides: only the admin panel hands these out
const MIL_BODIES=[
  {n:'Rhino Tank',m:23,spd:8,acc:7,hnd:5,wgt:15,bst:10,ram:1,off:1,mil:1,d:'MILITARY: tracked tank, plows everything. Press F to fire the cannon',secret:'RHINO'},
  {n:'Warhound',m:24,spd:12,acc:11,hnd:8,wgt:11,bst:10,ram:1,off:1,mil:1,d:'MILITARY: armored humvee, fast, heavy, goes anywhere',secret:'WARHOUND'}];
const GARAGE={
  rob:{bodies:[
    {n:'Marlin GT',m:1,spd:8,acc:6,hnd:6,wgt:4,bst:5,d:'Fast sports car'},
    {n:'Vesper Coupe',m:0,spd:6,acc:7,hnd:8,wgt:3,bst:5,d:'Nimble all-rounder'},
    {n:'Tortuga Van',m:2,spd:4,acc:5,hnd:4,wgt:10,bst:6,d:'Hard to push around'},
    {n:'Gator Pickup',m:4,spd:5,acc:6,hnd:5,wgt:7,bst:6,d:'Tough and steady'},
    {n:'Zip Moped',m:6,spd:5,acc:9,hnd:9,wgt:1,bst:5,d:'Tiny, twitchy, light'},
    {n:'Diablo Muscle',m:10,spd:9,acc:7,hnd:4,wgt:6,bst:3,d:'Big V8, small boost tank'},...SECRET_BODIES,...MIL_BODIES],
    cols:['#ff4fa3','#ff7b00','#9b5cff','#22e07a','#ffd60a','#ff3b3b','#111111','#7ff6ff','#f1faee','#2a9d8f','#8d5524','#c0c0c0','prism','velvet','frost','sunset','camo']},
  cop:{bodies:[
    {n:'Interceptor',m:5,spd:7,acc:6,hnd:6,wgt:5,bst:5,d:'Standard patrol car'},
    {n:'Bruiser SUV',m:7,spd:5,acc:5,hnd:5,wgt:9,bst:5,d:'Rams harder'},
    {n:'Hornet Bike',m:8,spd:7,acc:9,hnd:9,wgt:1,bst:3,d:'Quick, but bounces off'},
    {n:'Hammer Armored',m:9,spd:3,acc:4,hnd:3,wgt:10,bst:9,d:'Slow tank, huge boost tank'},
    {n:'Undercover',m:11,spd:7,acc:7,hnd:7,wgt:4,bst:4,d:'Unmarked: robbers only spot it up close'},...SECRET_BODIES,...MIL_BODIES],
    cols:['#f5f5f5','#14213d','#2b2d42','#3a86ff','#111111','#c0c0c0','#8d99ae','#e9c46a','#6a994e','#7f1d1d','prism','velvet','frost','sunset','camo']}};
const WHEELS=[
  {n:'Street',d:'Balanced'},
  {n:'Slicks',spd:2,hnd:-1,acc:-1,slick:1,d:'Fast on asphalt, awful on sand and grass'},
  {n:'Offroad',spd:-1,acc:1,off:1,d:'No slowdown on sand or grass'},
  {n:'Drift',hnd:2,spd:-1,wgt:-1,drift:1,d:'Slides through corners'},
  {n:'Monster',wgt:2,spd:-1,acc:-1,off:1,d:'Heavy, ignores sand and grass'},
  {n:'Hover Pads',spd:1,hnd:2,acc:1,off:1,d:'Secret: floats over sand and grass',secret:'HOVER'},
  {n:'Gold Rims',spd:2,acc:2,bst:1,d:'Secret: pure bling, pure speed',secret:'BLING'},
  {n:'Rocket Tires',acc:3,spd:2,bst:1,drift:1,d:'Secret: sparks everywhere',secret:'SPARKY'},
  {n:'Cobble Crushers',hnd:2,acc:2,wgt:1,d:'Altstadt secret: grippy, chunky tires',secret:'COBBLE'},
  {n:'Snow Chains',hnd:2,off:1,ice:1,d:'Frostpine secret: full grip on ice and snow',secret:'CHAINS'},
  {n:'Dune Paddles',spd:2,off:1,sand:1,d:'Dust Springs secret: faster on sand than on road',secret:'DUNE'},
  {n:'Log Rollers',wgt:3,acc:1,off:1,d:'Timberline secret: heavy wooden wheels, ignore terrain',secret:'TIMBER'}];
const SECRET_KITS=[
  {n:'Jet Engine',spd:3,bst:2,d:'Secret: a jet engine. Enough said',secret:'JETPACK'},
  {n:'Iron Hide',wgt:4,hnd:1,acc:1,ram:1,d:'Secret: armor plating with a ram',secret:'IRONHIDE'},
  {n:'Flux Core',bst:4,acc:2,flux:1,d:'Secret: boost refills twice as fast',secret:'FLUX88'},
  {n:'Espresso Shot',acc:4,hnd:1,d:'Altstadt secret: wired. Huge acceleration',secret:'ESPRESSO'},
  {n:'Avalanche',wgt:3,spd:2,ram:1,d:'Frostpine secret: heavy and unstoppable, with a ram',secret:'AVALANCHE'},
  {n:'Mirage',spd:2,bst:3,d:'Dust Springs secret: shimmering speed',secret:'MIRAGE'},
  {n:'Bear Claw',wgt:2,hnd:2,ram:1,d:'Timberline secret: claws out, with a ram',secret:'BEARCLAW'}];
const KITS={
  rob:[
    {n:'Nitro Tank',bst:3,acc:-1,spd:-1,d:'Bigger boost tank'},
    {n:'Turbo',acc:2,bst:-1,hnd:-1,d:'Launches off the line'},
    {n:'Ram Plate',wgt:2,hnd:-1,spd:-1,ram:1,d:'Push bar like the cops: plow traffic out of the way'},
    {n:'Spoiler',hnd:2,acc:-1,bst:-1,d:'Grips in corners'},
    {n:'Light Frame',wgt:-2,spd:1,acc:1,d:'Quicker, easier to shove'},...SECRET_KITS],
  cop:[
    {n:'Nitro Tank',bst:3,acc:-1,spd:-1,d:'Bigger boost tank'},
    {n:'Turbo',acc:2,bst:-1,hnd:-1,d:'Launches off the line'},
    {n:'Spoiler',hnd:2,acc:-1,bst:-1,d:'Grips in corners'},
    {n:'Light Frame',wgt:-2,spd:1,acc:1,d:'Quicker, easier to shove'},
    {n:'Pursuit Chip',acc:1,hnd:1,wgt:-1,bst:-1,d:'Tuned for chases'},...SECRET_KITS]};
const LIVERIES=['None','Racing Stripes','Flames','Checker','Two-Tone','Lightning','Race Number'];
const GLOWS=[null,'#ff4fa3','#7ff6ff','#5dff8f','#b48cff','#ffd166','#ff3b3b'];
const GLOW_NAMES=['Off','Pink','Cyan','Lime','Purple','Gold','Red'];
const COMBOS=[
  {team:'rob',b:0,w:1,k:1,n:'Street King',spd:1,acc:1},
  {team:'rob',b:1,w:3,k:3,n:'Drift Queen',hnd:1,acc:1},
  {team:'rob',b:2,w:4,k:2,n:'Battering Van',wgt:1,spd:1},
  {team:'rob',b:3,w:2,k:0,n:'Beach Bandit',bst:1,spd:1},
  {team:'rob',b:4,w:3,k:4,n:'Alley Cat',hnd:1,bst:1},
  {team:'rob',b:5,w:1,k:0,n:'Burnout',acc:1,bst:1},
  {team:'cop',b:0,w:1,k:1,n:'Pursuit Special',spd:1,acc:1},
  {team:'cop',b:1,w:2,k:0,n:'Bulldozer',wgt:1,spd:1},
  {team:'cop',b:2,w:3,k:3,n:'Swarm Rider',hnd:1,spd:1},
  {team:'cop',b:3,w:4,k:0,n:'Juggernaut',spd:1,acc:1},
  {team:'cop',b:4,w:0,k:4,n:'Ghost Unit',spd:1,hnd:1}];
const STATS=['spd','acc','hnd','wgt','bst'];
// ---- secret codes ----
const SECRETS={GOLDRUSH:'Golden Phantom (body)',JAWS:'Shark Tank (body)',ZOOMZOOM:'Rocket Kart (body)',HOVER:'Hover Pads (wheels)',BLING:'Gold Rims (wheels)',SPARKY:'Rocket Tires (wheels)',
  JETPACK:'Jet Engine (kit)',IRONHIDE:'Iron Hide (kit)',FLUX88:'Flux Core (kit)',PRISM:'Prism Paint (color)',
  KAISER:'Kaiser Limo (body)',TRAM:'Tram Car (body)',COBBLE:'Cobble Crushers (wheels)',ESPRESSO:'Espresso Shot (kit)',VELVET:'Royal Velvet (color)',
  YETI:'Yeti Plow (body)',SLEDDOG:'Snowmobile (body)',CHAINS:'Snow Chains (wheels)',AVALANCHE:'Avalanche (kit)',FROSTBITE:'Frostbite (color)',
  SCORPION:'Scorpion Buggy (body)',ROADRUNNER:'Roadrunner (body)',DUNE:'Dune Paddles (wheels)',MIRAGE:'Mirage (kit)',SUNSET:'Desert Sunset (color)',
  SASQUATCH:'Sasquatch (body)',RANGER:'Ranger 4x4 (body)',TIMBER:'Log Rollers (wheels)',BEARCLAW:'Bear Claw (kit)',CAMO:'Camo (color)'};
const PAINT_CODES={prism:'PRISM',velvet:'VELVET',frost:'FROSTBITE',sunset:'SUNSET',camo:'CAMO'};
const PAINT_SWATCH={prism:'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)',velvet:'linear-gradient(135deg,#5b1f7a,#2d0a40 60%,#e9c46a)',frost:'linear-gradient(135deg,#e6f7ff,#8fd3f4)',sunset:'linear-gradient(135deg,#ff7b00,#ff4fa3)',camo:'radial-gradient(circle at 30% 30%,#6b4f2a 20%,transparent 21%),radial-gradient(circle at 70% 60%,#2f3b1f 22%,transparent 23%),#556b2f'};
// where each code is spray-painted in the city. You only see it if you slow down nearby.
const CODE_SOLARA=[
  {code:'GOLDRUSH',x:0.7*T,y:57*T},{code:'JAWS',x:186.5*T,y:28.4*T},{code:'ZOOMZOOM',x:46*T,y:93.2*T},
  {code:'HOVER',x:8.4*T,y:2.6*T},{code:'BLING',x:93.6*T,y:83.6*T},{code:'SPARKY',x:199.5*T,y:195.5*T},
  {code:'JETPACK',x:4.3*T,y:140.4*T},{code:'IRONHIDE',x:165.5*T,y:102.5*T},{code:'FLUX88',x:168.4*T,y:158.5*T},{code:'PRISM',x:8.3*T,y:192*T}];
let CODE_SPOTS=[];
// Port Solara has the original ten; every other map hides five codes that fit the place
function placeCodes(){
  if(MAPID===0){CODE_SPOTS=CODE_SOLARA.map(s=>({...s}));return}
  const S=[];const at=(code,x,y,pred)=>{const p=nearestOpen(x,y,pred);S.push({code,x:p.x,y:p.y})};
  if(MAPID===1){const sq=megaC(MEGA[0]),ca=megaC(MEGA[1]);const[sx,sy]=SPECIAL.station[0];
    at('KAISER',ca.x,ca.y+4.2*T);at('TRAM',(sx*10+6)*T,(sy*10+8.5)*T);at('ESPRESSO',sq.x-2.5*T,sq.y-6*T);at('VELVET',142.5*T,105.5*T);
    let al=null;for(let by=NB-1;by>=0&&!al;by--)for(let bx=NB-1;bx>=10&&!al;bx--)if(blocks[by*NB+bx]==='old')for(let y=by*10+3;y<by*10+9&&!al;y++)for(let x=bx*10+3;x<bx*10+9&&!al;x++)if(map[y*W+x]===PLAZA)al={x:(x+0.5)*T,y:(y+0.5)*T};
    if(al)S.push({code:'COBBLE',...al})}
  if(MAPID===2){const sk=megaC(MEGA[0]);at('YETI',155*T,55*T,t=>t===ICE);at('SLEDDOG',sk.x-1*T,sk.y-7*T);
    const tn=TUNNELS.find(t=>!t.node&&t.kind==='mount');if(tn)S.push({code:'CHAINS',x:tn.x+tn.w/2,y:tn.y+tn.h/2});
    at('AVALANCHE',115*T,98*T);let cb=null;for(let by=0;by<NB&&!cb;by++)for(let bx=1;bx<NB&&!cb;bx++)if(blocks[by*NB+bx]==='cabin'&&by>12)cb=blockC(bx,by);if(cb)at('FROSTBITE',cb.x,cb.y)}
  if(MAPID===3){const tn=TUNNELS.find(t=>t.kind==='mesa'&&!t.node);if(tn)S.push({code:'SCORPION',x:tn.x+tn.w/2,y:tn.y+tn.h/2});
    S.push({code:'ROADRUNNER',x:190.5*T,y:195*T});
    let far=null,fd=0;for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++)if(blocks[by*NB+bx]==='dune'){const d=hyp(bx-10,by-10);if(d>fd){fd=d;far=blockC(bx,by)}}if(far)at('DUNE',far.x-1.5*T,far.y+1.5*T,t=>t===SAND);
    const[mx,my]=SPECIAL.motel[0];at('MIRAGE',(mx*10+3.5)*T,(my*10+5.5)*T);at('SUNSET',106.5*T,96.5*T)}
  if(MAPID===4){if(SQ_SPOT)S.push({code:'SASQUATCH',...SQ_SPOT});const r=SPECIAL.pd[2];at('RANGER',(r[0]*10+5.5)*T,(r[1]*10+2.5)*T);
    S.push({code:'TIMBER',x:73.5*T,y:58.5*T});if(CAMPS[1])at('BEARCLAW',CAMPS[1].x+1.2*T,CAMPS[1].y);at('CAMO',116.5*T,36.5*T)}
  CODE_SPOTS=S}
me.unlocks=new Set();try{for(const c of JSON.parse(localStorage.getItem('pch_unlocks')||'[]'))if(SECRETS[c])me.unlocks.add(c)}catch(e){}
const codeFound=new Set();
function unlockCode(raw){const c=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!SECRETS[c])return null;me.unlocks.add(c);try{localStorage.setItem('pch_unlocks',JSON.stringify([...me.unlocks]))}catch(e){}return c}
const isOpen=it=>!it||!it.secret||me.unlocks.has(it.secret);
function partLists(team){return{b:GARAGE[team].bodies,w:WHEELS,k:KITS[team],c:GARAGE[team].cols.map(c=>PAINT_CODES[c]?{secret:PAINT_CODES[c]}:{}),l:LIVERIES,g:GLOWS}}
function kitDefault(team){return{b:0,w:0,k:0,c:0,l:0,g:0}}
function kitClean(k,team){team=team==='cop'?'cop':'rob';const G=GARAGE[team];k=k&&typeof k==='object'?k:{};
  const i=(v,n)=>{v=Math.floor(+v);return v>=0&&v<n?v:0};return{b:i(k.b,G.bodies.length),w:i(k.w,WHEELS.length),k:i(k.k,KITS[team].length),c:i(k.c,G.cols.length),l:i(k.l,LIVERIES.length),g:i(k.g,GLOWS.length)}}
function comboOf(kit,team){return COMBOS.find(c=>c.team===team&&c.b===kit.b&&c.w===kit.w&&c.k===kit.k)||null}
function kitStats(kit,team){
  team=team==='cop'?'cop':'rob';kit=kitClean(kit,team);
  const B=GARAGE[team].bodies[kit.b],Wh=WHEELS[kit.w],Kt=KITS[team][kit.k],cb=comboOf(kit,team);const s={};
  const top=B.mil?15:(B.secret||Wh.secret||Kt.secret)?13:10;
  for(const k of STATS)s[k]=clamp((B[k]||0)+(Wh[k]||0)+(Kt[k]||0)+(cb&&cb[k]||0),1,top);
  s.off=!!(Wh.off||B.off);s.slick=!!Wh.slick;s.drift=!!Wh.drift;s.ice=!!Wh.ice;s.sand=!!Wh.sand;s.ram=!!(B.ram||Kt.ram);s.flux=!!Kt.flux;s.combo=cb?cb.n:'';s.secret=top>10;s.mil=!!B.mil;s.tank=B.m===23;return s}
function applyKit(c,team,kit){
  const s=kitStats(kit,team);c.st=s;
  c.baseMax=(team==='cop'?TUNE.copMax:TUNE.robMax)*(0.82+s.spd*0.03);c.max=c.baseMax;
  c.accM=0.6+s.acc*0.067;c.turnM=0.75+s.hnd*0.042;c.gripM=(0.8+s.hnd*0.033)*(s.drift?0.72:1);
  c.gripBase=c.gripM;c.mass=0.5+s.wgt*0.1;c.boostM=(0.7+s.bst*0.06)*(s.flux?1.6:1);return c}
function makeTeamCar(team,id,x,y,a,kit){
  team=team==='cop'?'cop':'rob';kit=kitClean(kit||kitDefault(team),team);const G=GARAGE[team];
  const col=G.cols[kit.c],prism=col==='prism',paint=PAINT_CODES[col]?col:'';
  const c=makeCar(G.bodies[kit.b].m,x,y,a,prism?'#ffffff':col==='velvet'?'#5b1f7a':col==='frost'?'#cfefff':col==='sunset'?'#ff7b00':col==='camo'?'#556b2f':col);
  c.prism=prism;c.paint=paint;c.liv=kit.l;c.glow=GLOWS[kit.g];
  c.cop=team==='cop';c.easy=true;c.hp=1e9;c.roof=shade(c.col,0.22);c.team0=team;c.kitKey=JSON.stringify(kit);applyKit(c,team,kit);return c}
function kitFor(id,team){const r=roster.find(p=>p.id===id);return r&&r.kit?r.kit:kitDefault(team)}
me.kits={rob:kitDefault('rob'),cop:kitDefault('cop')};
try{const k=JSON.parse(localStorage.getItem('pch_kits')||'null');if(k){me.kits.rob=kitClean(k.rob,'rob');me.kits.cop=kitClean(k.cop,'cop')}}catch(e){}
function saveKits(){try{localStorage.setItem('pch_kits',JSON.stringify(me.kits))}catch(e){}}
function placeMe(p){
  myCar=makeTeamCar(me.team,me.id,p.x,p.y,p.a||0,me.kits[me.team]);player.car=myCar;player.x=p.x;player.y=p.y;
  cam.x=p.x;cam.y=p.y;boost=1;
}
// ---------------- power-ups ----------------
const ITEMS={
  oil:{n:'OIL SLICK',team:'rob',col:'#ffd166',d:'Drops behind you. Cops spin out.'},
  smoke:{n:'SMOKE',team:'rob',col:'#cfcfcf',d:'Hides you from cop radar.'},
  ghost:{n:'GHOST',team:'rob',col:'#b48cff',d:"Can't be cuffed for 3.5 s."},
  spikes:{n:'SPIKE STRIP',team:'cop',col:'#ff6b6b',d:'Drops behind you. Robbers get flat tires.'},
  emp:{n:'EMP',team:'cop',col:'#7ff6ff',d:'Robbers near you slow down and lose boost.'},
  radar:{n:'RADAR',team:'cop',col:'#5dff8f',d:'Every robber shows on the map for 6 s.'},
  nitro:{n:'NITRO',team:'both',col:'#ff9f1c',d:'Huge boost, full tank.'}};
const HZK=['oil','spikes','smoke'];
let myItem=null,nitroT=0,slowT=0,spinT=0,spinDir=1,empT=0,radarUntil=0,ramCd=0;
const hzHit=new Set();let flashes=[];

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
function netAvailable(){return false}   // every game runs through a relay server now (faster to join, works on every network)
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
  if(NET.isHost&&!NET.offline&&annTimer)announceStop(true);
  try{if(NET.hostConn&&NET.hostConn.relay)NET.hostConn.close()}catch(e){}
  for(const[,c]of NET.relayConns)try{c.close()}catch(e){}
  NET.relayConns.clear();const cl=NET.relayClis;NET.relayClis=null;setTimeout(()=>endClients(cl),300);
  clearTimeout(NET.directTimer);NET.via='direct';NET.joinDone=false;NET.directOpen=false;NET.relayTried=false;NET.relayFailed=false;NET.relayReady=false;NET.hostWaiting=false;NET.helloSent=false;NET.pendingDirect=null;NET.tok=null;
  try{if(NET.peer)NET.peer.destroy()}catch(e){}NET.peer=null;NET.conns.clear();NET.uconns.clear();NET.hostConn=null;NET.hostU=null;NET.isHost=false;NET.offline=false;NET.ping=0;NET.hostOff=clockSync();NET.snapTs=0;clearTimeout(NET.joinTimer)}

function hostRoom(offline){
  leaveNet();NET.isHost=true;NET.offline=!!offline;me.id='H';
  initHost();
  if(offline){NET.code='SOLO';me.team='rob';HS.players.get('H').team='rob';settings.bots=3;HS.settings.bots=3;rebuildRoster();enterLobby();return}
  if(!netAvailable()&&!relayAvailable()){menuError('Could not load the multiplayer libraries. Check your connection and reload.');return}
  NET.code=genCode();NET.hostWaiting=true;
  hostRelayStart();announceStart();
  setTimeout(()=>{if(NET.isHost&&NET.hostWaiting&&mode==='menu'){NET.hostWaiting=false;menuError('Could not open a room. Your network may be blocking games; try another network.');leaveNet()}},12000);
  if(!netAvailable())return;
  const tryOpen=(n)=>{
    if(n>0)NET.code=genCode();
    const peer=new Peer(PREFIX+NET.code,{debug:1,config:ICE_SERVERS});NET.peer=peer;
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
  // Direct (lowest lag) and relay race each other. If the relay wins, we keep trying direct in the background
  // and quietly move over when it opens.
  const startRelay=()=>{if(NET.joinDone||NET.relayTried||NET.directOpen)return;NET.relayTried=true;relayJoin(code)};
  NET.directTimer=setTimeout(startRelay,2500);
  NET.joinTimer=setTimeout(()=>{if(mode==='menu'&&!NET.joinDone){
    const cl=NET.relayClis||[];const up=cl.filter(c=>c.connected).length;
    const why=!NET.relayTried?'':cl.length===0?' (relay not available in this browser)':up===0?' (this network blocked all relay servers)':' (reached '+up+' relay server'+(up>1?'s':'')+', but no host answered)';
    menuError('Could not reach room '+code+why+'. Check the code is right and the host is still in the lobby.');leaveNet()}},24000);
  if(!netAvailable()){startRelay();return}
  const peer=new Peer({debug:1,config:ICE_SERVERS});NET.peer=peer;let tries=0;
  const dial=()=>{
    if(NET.peer!==peer||NET.via==='direct'&&NET.joinDone)return;tries++;
    const conn=peer.connect(PREFIX+code,{reliable:true,serialization:'json'});
    conn.on('open',()=>{if(NET.peer!==peer)return;NET.directOpen=true;
      if(!NET.helloSent){NET.hostConn=conn;NET.via='direct';NET.helloSent=true;endClients(NET.relayClis);NET.relayClis=null;
        sendHost({t:'hello',name:me.name,team:me.team,v:VERSION,kits:me.kits});NET.lastHostMsg=nowS();openFast(peer,code)}
      else{NET.pendingDirect=conn;tryUpgrade()}});
    conn.on('data',d=>{if(NET.peer===peer&&NET.hostConn===conn)clientRecv(d)});
    conn.on('close',()=>{if(NET.peer===peer&&NET.hostConn===conn&&mode!=='menu')toMenu('The host left the game.');if(NET.pendingDirect===conn)NET.pendingDirect=null});
    conn.on('error',()=>{});
    // still on the relay? try the direct link again a little later
    setTimeout(()=>{if(NET.peer===peer&&NET.via==='relay'&&!NET.pendingDirect&&tries<4&&mode!=='menu')dial()},15000);
  };
  peer.on('open',()=>{if(NET.peer===peer)dial()});
  peer.on('error',e=>{if(NET.peer!==peer)return;
    // the room isn't on the direct-link service, or this network blocks it: try the relay straight away
    if(mode==='menu'&&!NET.joinDone){clearTimeout(NET.directTimer);startRelay()}
  });
}
function openFast(peer,code){try{const u=peer.connect(PREFIX+code,{reliable:false,serialization:'json',metadata:{ch:'u'}});NET.hostU=u;u.on('data',d=>{if(NET.hostConn&&!NET.hostConn.relay)clientRecv(d)});u.on('error',()=>{});u.on('close',()=>{if(NET.hostU===u)NET.hostU=null})}catch(e){}}
// we joined through the relay, and now a direct link opened: hand the player over to it
function tryUpgrade(){
  const d=NET.pendingDirect;if(!d||!d.open||!NET.joinDone||!NET.hostConn||!NET.hostConn.relay||!NET.tok||!me.id)return;
  NET.pendingDirect=null;try{d.send({t:'swap',id:me.id,tok:NET.tok,v:VERSION})}catch(e){return}
  const old=NET.relayClis;NET.hostConn=d;NET.via='direct';NET.lastHostMsg=nowS();openFast(NET.peer,NET.code);
  setTimeout(()=>{if(NET.hostConn===d){endClients(old);if(NET.relayClis===old)NET.relayClis=null}},3000);
  say('Switched to a direct link: lower lag','#9fffbf');
}

// =====================================================================
//  RELAY FALLBACK
//  Direct browser-to-browser links fail on many home routers, phone carriers and school networks.
//  When that happens players talk through free public MQTT servers over secure WebSockets instead
//  (ordinary web traffic that almost every network allows). The host listens on all of them.
// =====================================================================
// Relay servers. If you deployed your own Cloudflare relay (relay/ folder), set window.PCH_RELAY in index.html: it is used instead
// of the public ones and is much faster. Otherwise every player picks the quickest of the free public MQTT servers.
const PCH_RELAY=(typeof window!=='undefined'&&window.PCH_RELAY)||'';
const BROKERS=(typeof window!=='undefined'&&window.PCH_BROKERS)||(PCH_RELAY?[PCH_RELAY]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt','wss://test.mosquitto.org:8081/mqtt']);
const ICE_SERVERS={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'},
  {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}],sdpSemantics:'unified-plan'};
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
// Client for our own Cloudflare relay: same interface as MiniMQTT (connect / subscribe / publish), plain JSON over one WebSocket per room.
class WsRelay{
  constructor(url){this.url=url;this.h={};this.connected=false;this.closed=false;this.subs=new Set();this.tries=0;this.open_()}
  on(ev,fn){(this.h[ev]=this.h[ev]||[]).push(fn)}
  emit(ev,...a){for(const f of this.h[ev]||[])try{f(...a)}catch(e){console.error(e)}}
  open_(){let ws;try{ws=new WebSocket(this.url)}catch(e){this.emit('error',e);this.retry_();return}this.ws=ws;
    const to=setTimeout(()=>{if(!this.connected)try{ws.close()}catch(e){}},8000);
    ws.onopen=()=>{clearTimeout(to);this.connected=true;this.tries=0;for(const t of this.subs)this.raw_({s:t});this.emit('connect')};
    ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(x){return}if(d&&d.t)this.emit('message',d.t,d.m)};
    ws.onerror=()=>this.emit('error',new Error('socket error'));
    ws.onclose=()=>{clearTimeout(to);const was=this.connected;this.connected=false;if(was)this.emit('offline');this.retry_()}}
  retry_(){if(this.closed)return;this.tries++;setTimeout(()=>{if(!this.closed)this.open_()},Math.min(8000,1000*this.tries))}
  raw_(o){try{if(this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(o))}catch(e){}}
  subscribe(topic,opts,cb){this.subs.add(topic);if(this.connected){this.raw_({s:topic});if(cb)setTimeout(cb,0)}}
  publish(topic,str){if(this.connected)this.raw_({p:topic,m:str})}
  end(){this.closed=true;try{this.ws&&this.ws.close()}catch(e){}}
}
function relayAvailable(){return typeof WebSocket!=='undefined'}
function relayTopic(code){return 'pchcnr/v1/'+code}
const LOBBY_T='pchcnr/v4/lobbies';
function listClients(onMsg,onUp){ // one connection per relay server, on the shared lobby-list channel
  const out=[];if(!relayAvailable())return out;
  for(const url of BROKERS){try{const c=url===PCH_RELAY?new WsRelay(url.replace(/\/+$/,'')+'/room/LOBBIES'):new MiniMQTT(url,{clientId:'pchl_'+rid(),keepalive:25});
    c.on('connect',()=>{if(onMsg)c.subscribe(LOBBY_T);if(onUp)onUp(c)});c.on('message',(topic,txt)=>{if(topic!==LOBBY_T||!onMsg)return;let d;try{d=JSON.parse(txt)}catch(e){return}if(d&&typeof d==='object')onMsg(d)});c.on('error',()=>{});out.push(c)}catch(e){}}
  return out}
// ---- host: announce a public lobby every 2 seconds
let annClis=null,annTimer=0;
function roomInfo(){const n=HS?[...HS.players.values()].length:1;return{k:'room',c:NET.code,n:String(HS.settings.name||(me.name+"'s lobby")).slice(0,24),m:MAPID,p:n,b:HS.bots?HS.bots.length:0,ph:HS.phase,v:VERSION}}
function annSend(msg){const txt=JSON.stringify(msg);const cl=PCH_RELAY?annClis:NET.relayClis;for(const c of cl||[])try{if(c.connected)c.publish(LOBBY_T,txt)}catch(e){}}
function announceStart(){announceStop();if(PCH_RELAY)annClis=listClients(null,()=>{if(HS&&HS.settings.pub)annSend(roomInfo())});
  annTimer=setInterval(()=>{if(!NET.isHost||NET.offline||!HS){announceStop();return}if(HS.settings.pub)annSend(roomInfo())},2000)}
function announceStop(gone){if(gone&&NET.code)annSend({k:'gone',c:NET.code,v:VERSION});clearInterval(annTimer);annTimer=0;const a=annClis;annClis=null;setTimeout(()=>endClients(a),400)}
// ---- player: the list on the Play page
let browse=null;
function openBrowser(){closeBrowser();const rooms=new Map();browse={rooms,clis:listClients(d=>{
    if(d.v!==VERSION||typeof d.c!=='string'||!/^[A-Z0-9]{5}$/.test(d.c))return;
    if(d.k==='gone'){rooms.delete(d.c);return}
    if(d.k==='room')rooms.set(d.c,{...d,seen:nowS()})}),started:nowS()};
  browse.iv=setInterval(renderBrowser,1000);renderBrowser()}
function closeBrowser(){if(!browse)return;clearInterval(browse.iv);endClients(browse.clis);browse=null}
function renderBrowser(){if(!browse)return;const L=$('lobList');const now=nowS();
  const list=[...browse.rooms.values()].filter(r=>now-r.seen<7).sort((a,b)=>(a.ph==='lobby'?0:1)-(b.ph==='lobby'?0:1)||b.p-a.p);
  if(!list.length){L.innerHTML=`<div class="lobempty">${now-browse.started<4?'Looking for lobbies…':'No public lobbies right now. Create one!'}</div>`;return}
  L.innerHTML=list.map(r=>{const full=r.p>=12;const mp=(MAPS[r.m]||MAPS[0]).name;
    return`<div class="lobrow"><div class="ln"><b>${esc(r.n)}</b><small>${esc(mp)} · ${r.p}/12 players${r.b?' · '+r.b+' AI':''} · ${r.ph==='play'?'in a match':'in lobby'}</small></div><button class="blue" data-join="${r.c}" ${full?'disabled':''}>${full?'Full':'Join'}</button></div>`}).join('');
  for(const b of L.querySelectorAll?L.querySelectorAll('button[data-join]'):[])b.onclick=()=>{initAudio();readName();closeBrowser();joinRoom(b.dataset.join)}}
function showPage(p){for(const id of['pgMain','pgPlay','pgSet'])$(id).style.display=id===p?'block':'none';if(p==='pgPlay')openBrowser();else closeBrowser();menuStatus('')}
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
    try{const c=url===PCH_RELAY?new WsRelay(url.replace(/\/+$/,'')+'/room/'+NET.code):new MiniMQTT(url,{clientId:'pch_'+rid(),keepalive:25});c.url=url;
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
      if(m.k==='pg'){try{c.publish(base+'/c/'+m.f,JSON.stringify({f:'H',k:'po',t:m.t}))}catch(e){}return}
      if(m.k==='mv'){if(conn)conn.cli=c;return}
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
  const base=relayTopic(code),me_=rid();let won=null;const rtt=new Map();
  menuStatus('Connecting to room '+code+'…');
  const probe=c=>{const t=nowS();try{c.publish(base+'/h',JSON.stringify({f:me_,k:'pg',t}))}catch(e){}};
  NET.relayClis=relayClients((c)=>{
    c.subscribe(base+'/all');
    c.subscribe(base+'/c/'+me_,{},()=>{
      const hi=()=>{if(NET.directOpen&&!NET.helloSent)return;try{c.publish(base+'/h',JSON.stringify({f:me_,k:'hi'}))}catch(e){}};
      hi();const iv=setInterval(()=>{if(won||NET.joinDone||!NET.relayClis||!NET.relayClis.includes(c)){clearInterval(iv);return}hi()},1500);
      // measure every server that answers, a few times
      let n=0;const pv=setInterval(()=>{if(!NET.relayClis||!NET.relayClis.includes(c)||n++>=6){clearInterval(pv);return}probe(c)},350);
    });
  },(c,topic,m)=>{
    if((topic!==base+'/c/'+me_&&topic!==base+'/all')||m.f!=='H')return;
    if(m.k==='po'){const v=nowS()-(+m.t||0);if(v>=0&&v<5){const a=rtt.get(c)||[];a.push(v);rtt.set(c,a)}return}
    if(topic===base+'/all'&&won!==c)return;
    if(m.k==='ok'&&!won){
      if(NET.directOpen&&NET.helloSent){endClients(NET.relayClis);NET.relayClis=null;return}  // direct already won
      won=c;NET.relayC=c;
      const conn=new RelayConn(c,base+'/h','host',me_);conn.open=true;NET.hostConn=conn;NET.hostU=null;NET.via='relay';NET.helloSent=true;
      conn.on('data',d=>clientRecv(d));conn.on('close',()=>{if(mode!=='menu'&&NET.hostConn===conn)toMenu('The host left the game.')});
      sendHost({t:'hello',name:me.name,team:me.team,v:VERSION,kits:me.kits});NET.lastHostMsg=nowS();
      // after a few seconds, keep only the fastest relay server
      setTimeout(()=>{
        const med=a=>{if(!a||a.length<2)return 9;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
        let best=won,bv=med(rtt.get(won));for(const x of NET.relayClis||[])if(x.connected&&med(rtt.get(x))<bv*0.8){best=x;bv=med(rtt.get(x))}
        if(best!==won&&NET.hostConn===conn){try{best.publish(base+'/h',JSON.stringify({f:me_,k:'mv'}))}catch(e){}conn.cli=best;won=best;NET.relayC=best}
        const keep=NET.hostConn===conn?[won]:[];endClients((NET.relayClis||[]).filter(x=>!keep.includes(x)));if(NET.relayClis)NET.relayClis=keep;
      },3500);
      return;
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
  HS={players:new Map(),bots:[],settings:{len:settings.len,bots:settings.bots,map:settings.map||0,pub:settings.pub?1:0,name:settings.name||'',...srvFrom(settings)},phase:'lobby',
      time:0,bank:0,goal:0,loot:[],lootId:0,zone:null,zoneT:0,meters:{},nextId:1,snapT:0,rosterDirty:true,winner:null,clock:0,crates:[],crateId:0,crateT:0,hz:[],hzId:0};
  HS.players.set('H',{id:'H',name:me.name,team:me.team,kits:me.kits,x:0,y:0,a:0,s:0,b:0,loot:0,jailUntil:0,ghostUntil:0,dollars:0,arrests:0,busts:0,seen:nowS(),conn:null,buf:[]});
}
function humans(){return[...HS.players.values()]}
function teamCounts(excl){let c=0,r=0;for(const p of HS.players.values()){if(p.id===excl)continue;if(p.team==='cop')c++;else r++}return{c,r}}
function canJoinTeam(id,team){const t=teamCounts(id);if(team==='cop')t.c++;else t.r++;return Math.abs(t.c-t.r)<=1||NET.offline}
function smallerTeam(){const t=teamCounts(null);return t.c<t.r?'cop':'rob'}
function rebuildRoster(){
  roster=[...HS.players.values()].map(p=>({id:p.id,name:p.name,team:p.team,bot:false,$:p.dollars,ar:p.arrests,bu:p.busts,ping:p.ping||0,via:p.via||'',kit:p.kits?kitClean(p.kits[p.team],p.team):kitDefault(p.team)}));
  if(HS.phase==='play'||HS.phase==='end')for(const b of HS.bots)roster.push({id:b.id,name:b.name,team:'cop',bot:true,$:0,ar:b.arrests,bu:0,kit:b.kit});
  else for(let i=0;i<HS.settings.bots;i++)roster.push({id:'B'+i,name:botName(i),team:'cop',bot:true,$:0,ar:0,bu:0});
  const msg={t:'roster',ps:roster,set:HS.settings,phase:HS.phase,code:NET.code};
  if(!NET.offline)broadcast(msg);
  settings={...HS.settings};if((settings.map||0)!==MAPID)loadMap(settings.map||0);
  if(mode==='lobby')renderLobby();
}
function hostRecv(conn,d){
  if(!d||typeof d!=='object')return;
  let p=null;for(const[,c]of NET.conns)if(c.conn===conn)p=HS.players.get(c.id);
  if(d.t==='swap'){ // a relay player found a direct link: move them over without dropping them
    const q=HS.players.get(String(d.id));if(!q||q.tok!==d.tok||p)return;
    for(const[k,c]of NET.conns)if(c.id===q.id){NET.conns.delete(k);if(c.conn.relay){c.conn.open=false;for(const[rk,rc]of NET.relayConns)if(rc===c.conn)NET.relayConns.delete(rk)}}
    NET.conns.set(conn.peer,{id:q.id,conn});q.seen=nowS();q.via='direct';rebuildRoster();return}
  if(d.t==='hello'){
    if(p)return;
    if(d.v!==VERSION){try{conn.send({t:'old',v:VERSION})}catch(e){}setTimeout(()=>conn.close(),300);return}
    if(HS.players.size>=12){try{conn.send({t:'full'})}catch(e){}setTimeout(()=>conn.close(),300);return}
    const id='P'+(HS.nextId++);
    const want=d.team==='cop'?'cop':'rob';
    const team=canJoinTeam(id,want)?want:(want==='cop'?'rob':'cop');
    const np={id,name:String(d.name||'Player').slice(0,14),team,kits:d.kits?{rob:kitClean(d.kits.rob,'rob'),cop:kitClean(d.kits.cop,'cop')}:null,x:0,y:0,a:0,s:0,b:0,loot:0,jailUntil:0,ghostUntil:0,dollars:0,arrests:0,busts:0,seen:nowS(),conn,buf:[]};
    np.tok=rid()+rid();HS.players.set(id,np);NET.conns.set(conn.peer,{id,conn});
    conn.send({t:'welcome',id,team,code:NET.code,tok:np.tok});
    say(np.name+' joined as '+(team==='cop'?'a cop':'a robber'),'#7ff6ff');
    if(HS.phase==='play'){const i=[...HS.players.values()].filter(q=>q.team===team).length;const sp=team==='cop'?copSpawn(i):robSpawn(i);conn.send({t:'start',spawn:sp,len:HS.settings.len,map:MAPID});np.ghostUntil=HS.clock+sv('prot')}
    rebuildRoster();return;
  }
  if(!p)return;
  p.seen=nowS();
  if(d.t==='ping'){try{conn.send({t:'pong',c:d.c,h:nowS()})}catch(e){}if(d.p!==undefined){const np=+d.p||0,via=conn.relay?'relay':'direct';if(np!==p.ping||via!==p.via){p.ping=np;p.via=via;if(HS.phase!=='play')rebuildRoster()}}return}
  if(d.t==='st'){
    const ct=+d.ct||0;if(ct&&p.lastCt&&ct<=p.lastCt)return;   // late/out-of-order packet: skip it
    p.lastCt=ct;p.x=+d.x||0;p.y=+d.y||0;p.a=+d.a||0;p.s=+d.s||0;p.b=d.b?1:0;p.z=clamp(+d.z||0,0,400);
    if(!p.sync)p.sync=clockSync();if(ct)syncSample(p.sync,ct);
    p.buf.push({t:ct||nowS(),x:p.x,y:p.y,a:p.a,s:p.s});if(p.buf.length>16)p.buf.shift();return}
  if(d.t==='team'&&HS.phase!=='play'){const want=d.team==='cop'?'cop':'rob';if(canJoinTeam(p.id,want)){p.team=want;rebuildRoster()}else sendTo(p.id,{t:'note',text:'Teams would be uneven. Ask someone to switch.'});return}
  if(d.t==='name'){p.name=String(d.name||p.name).slice(0,14);rebuildRoster();return}
  if(d.t==='cheat'){hostCheat(p,d,false);return}
  if(d.t==='kits'&&(HS.phase!=='play'||sv('cheats'))&&d.kits){p.kits={rob:kitClean(d.kits.rob,'rob'),cop:kitClean(d.kits.cop,'cop')};rebuildRoster();return}
  if(d.t==='use'){hostUse(p,d);return}
  if(d.t==='ram'){hostRam(p,String(d.id));return}
}
function hostDrop(conn){
  const c=NET.conns.get(conn.peer);if(!c)return;NET.conns.delete(conn.peer);
  const p=HS.players.get(c.id);if(p){say(p.name+' left','#aaa');if(p.loot)dropLoot(p);HS.players.delete(c.id)}
  rebuildRoster();
}
function hostSetTeam(team){const p=HS.players.get('H');if(HS.phase==='play')return;if(canJoinTeam('H',team)){p.team=team;me.team=team;rebuildRoster()}else say('Teams would be uneven. Someone else has to switch first.','#ffb3b3')}
function hostShuffle(){const ps=humans();for(let i=ps.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[ps[i],ps[j]]=[ps[j],ps[i]]}ps.forEach((p,i)=>p.team=i%2?'cop':'rob');me.team=HS.players.get('H').team;rebuildRoster()}
const botName=n=>BOT_NAMES[n%4]+(n>=4?' '+(n+1):'');
function makeBot(sp){const n=HS.botSeq=(HS.botSeq||0)+1;const i=n-1,id='B'+i;const kit=[{b:0,w:0,k:4,c:0},{b:1,w:0,k:1,c:1},{b:0,w:1,k:1,c:0},{b:1,w:2,k:0,c:2}][i%4];
  const c=makeTeamCar('cop',id,sp.x,sp.y,sp.a||0,kit);c.easy=false;c.max=c.baseMax*0.86*sv('botSkill')*sv('copSpd');c.botMax=c.max;c.ai='bot';c.mode='start';
  const b={id,name:botName(i),car:c,arrests:0,boost:1,bst:0,kit,spinT:0};HS.bots.push(b);return b}
function hostSetBots(n){n=clamp(Math.floor(+n)||0,0,20);
  while(HS.bots.length<n)makeBot(copSpawn(HS.bots.length));
  while(HS.bots.length>n)HS.bots.pop()}
function hostSettings(k,v){HS.settings[k]=v;
  if(k==='cheats'&&!v)for(const p of HS.players.values())if(p.id!=='H')p.god=false;
  if(HS.phase==='play'){if(k==='bots')hostSetBots(v);if(k==='botSkill'||k==='copSpd')for(const b of HS.bots){b.car.max=b.car.baseMax*0.86*sv('botSkill')*sv('copSpd');b.car.botMax=b.car.max}}
  if(k in SRV_DEF){try{localStorage.setItem('pch_srv',JSON.stringify(srvFrom(HS.settings)))}catch(e){}}
  rebuildRoster()}
function hostCanStart(){const t=teamCounts(null);return t.r>=1&&(t.c+HS.settings.bots)>=1}
function hostStart(){
  if(!hostCanStart()){say('Need at least 1 robber and 1 cop (or an AI cop).','#ffb3b3');return}
  HS.phase='play';HS.clock=0;HS.time=HS.settings.len;HS.bank=0;HS.winner=null;HS.meters={};HS.loot=[];
  const robs=humans().filter(p=>p.team==='rob').length;
  HS.goal=Math.max(500,Math.round((4000+robs*2500)*sv('goal')/100)*100);HS.freeze=false;HS.botSeq=0;
  HS.players.get('H').kits=me.kits;
  for(const p of HS.players.values()){p.loot=0;p.jailUntil=0;p.ghostUntil=0;p.dollars=0;p.arrests=0;p.busts=0;p.seen=nowS();p.buf=[];p.lastCt=0;p.item=null}
  HS.crates=[];HS.hz=[];HS.crateT=0;
  HS.bots=[];for(let i=0;i<HS.settings.bots;i++)makeBot(copSpawn(humans().filter(p=>p.team==='cop').length+i));
  moveZone(true);
  while(HS.loot.length<TUNE.lootActive)spawnLoot();
  let ci=0,ri2=0;
  for(const p of HS.players.values()){const sp=p.team==='cop'?copSpawn(ci++):robSpawn(ri2++);p.x=sp.x;p.y=sp.y;
    if(p.id==='H')startLocal(sp,HS.settings.len);else sendTo(p.id,{t:'start',spawn:sp,len:HS.settings.len,map:MAPID})}
  rebuildRoster();
}
function moveZone(first){
  let best=null;for(let i=0;i<30;i++){const s=pick(ZONE_SPOTS);if(!HS.zone||hyp(s.x-HS.zone.x,s.y-HS.zone.y)>2500){best=s;break}best=s}
  HS.zone={x:best.x,y:best.y};HS.zoneT=sv('zoneT');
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
    HS.loot.push({id:++HS.lootId,x:s.x,y:s.y,v:Math.round(clamp(700+far/8,800,2200)*sv('loot')/50)*50});return;
  }
}
function dropLoot(p){if(!p.loot)return;p.loot=0}
// ---- power-up crates and hazards (host decides who gets what; everyone sees the same) ----
function rollItem(team,p){
  if(team==='cop')return R()<0.3?'spikes':R()<0.55?'emp':R()<0.75?'radar':'nitro';
  return R()<0.3?'oil':R()<0.55?'smoke':R()<0.75?'ghost':'nitro'}
function spawnCrate(){
  const ps=humans().filter(p=>!(p.jailUntil>HS.clock));if(!ps.length)return;const p=pick(ps);
  for(let i=0;i<40;i++){const a=R()*6.283,d=500+R()*1600;const x=(Math.floor((p.x+Math.cos(a)*d)/T)+0.5)*T,y=(Math.floor((p.y+Math.sin(a)*d)/T)+0.5)*T;
    if(tileAt(x,y)!==ROAD||solid(x,y))continue;if(HS.crates.some(c=>hyp(c.x-x,c.y-y)<500))continue;
    HS.crates.push({id:++HS.crateId,x,y});return}}
function hostItems(sec){
  HS.crateT-=sec;const want=Math.round(Math.min(16,4+humans().length*2)*sv('crates'));
  if(HS.crateT<=0&&HS.crates.length<want){spawnCrate();HS.crateT=1.2}
  // crates far from everyone drift back toward the action
  if(HS.crates.length&&R()<sec*0.2){const c=pick(HS.crates);if(!humans().some(p=>hyp(p.x-c.x,p.y-c.y)<2800))HS.crates.splice(HS.crates.indexOf(c),1)}
  for(const p of HS.players.values()){
    if(p.item||p.jailUntil>HS.clock)continue;
    for(let i=0;i<HS.crates.length;i++){const c=HS.crates[i];if(hyp(c.x-p.x,c.y-p.y)<58){HS.crates.splice(i,1);p.item=rollItem(p.team,p);hostEvent({k:'item',id:p.id,item:p.item});break}}}
  HS.hz=HS.hz.filter(h=>h.t>HS.clock);
  // AI cops spin on oil too
  for(const b of HS.bots){if(b.spinT>0){b.spinT-=sec;continue}for(const h of HS.hz)if(h.k==='oil'&&hyp(h.x-b.car.x,h.y-b.car.y)<46){b.spinT=1.3;hostEvent({k:'spun',id:b.id,x:h.x,y:h.y});break}}
}
function hostUse(p,d){
  if(!p||HS.phase!=='play'||!d.item||p.item!==d.item)return;p.item=null;
  const x=+d.x||p.x,y=+d.y||p.y,a=+d.a||0;
  if(d.item==='oil'||d.item==='spikes'||d.item==='smoke'){const bx=x-Math.cos(a)*(d.item==='smoke'?0:55),by=y-Math.sin(a)*(d.item==='smoke'?0:55);
    HS.hz.push({id:++HS.hzId,k:d.item,x:bx,y:by,a,t:HS.clock+(d.item==='smoke'?7:16),by:p.id})}
  if(d.item==='ghost')p.ghostUntil=HS.clock+3.5;
  let ids=[];
  if(d.item==='emp')for(const q of HS.players.values())if(q.team==='rob'&&!(q.jailUntil>HS.clock)&&hyp(q.x-x,q.y-y)<340)ids.push(q.id);
  hostEvent({k:'use',id:p.id,item:d.item,x:Math.round(x),y:Math.round(y),ids});
}
function hostEvent(e){applyEvent(e);if(!NET.offline)broadcast({t:'ev',e})}
// a cop slammed into a robber: a hard hit is worth a big chunk of the cuff meter
function hostRam(cop,robId){if(!cop||cop.team!=='cop'||HS.phase!=='play')return;const r=HS.players.get(robId);if(!r||r.team!=='rob'||r.jailUntil>HS.clock||r.ghostUntil>HS.clock)return;
  if(cop.lastRam>HS.clock-0.5||hyp(cop.x-r.x,cop.y-r.y)>TUNE.arrestR+80)return;cop.lastRam=HS.clock;HS.meters[r.id]=Math.min(1.5,(HS.meters[r.id]||0)+0.45)}
function copsList(){
  const out=[];for(const p of HS.players.values())if(p.team==='cop')out.push({id:p.id,x:p.x,y:p.y,ref:p,bot:false});
  for(const b of HS.bots)out.push({id:b.id,x:b.car.x,y:b.car.y,ref:b,bot:true});return out}
function hostTick(dt){
  if(HS.phase!=='play')return;
  const sec=dt/FPS;HS.clock+=sec;
  // the host's own car
  const hp=HS.players.get('H');if(myCar){hp.x=myCar.x;hp.y=myCar.y;hp.a=myCar.a;hp.s=myCar.spd;hp.b=boosting?1:0;hp.z=Math.round(myCar.z||0)}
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
  const needT=TUNE.arrestT*clamp(nC/nR,0.85,1.2)/sv('arrest');       // outnumbered cops cuff a bit faster, crowds of cops a bit slower
  for(const r of robs){
    if(r.jailUntil>HS.clock||r.ghostUntil>HS.clock||r.god){HS.meters[r.id]=0;continue}
    let near=null,nn=0;for(const c of cops){const d=hyp(c.x-r.x,c.y-r.y);if(d<TUNE.arrestR){if(!near)near=c;nn++;
      // AI cops ramming a robber fill the meter in chunks, like players do
      if(c.bot&&d<80&&Math.abs(c.ref.car.spd)>4&&!(c.ref.ramCd>HS.clock)){c.ref.ramCd=HS.clock+1;HS.meters[r.id]=(HS.meters[r.id]||0)+0.35}}}
    let m=HS.meters[r.id]||0;
    // faster when the robber is stopped or slow, and each extra cop nearby helps; the meter drains slowly when they get away
    if(near)m+=sec/needT*(Math.abs(+r.s||0)<2.5?2:1)*(1+(nn-1)*0.5);else m=Math.max(0,m-sec*0.4);
    HS.meters[r.id]=m;
    if(m>=1){
      HS.meters[r.id]=0;r.jailUntil=HS.clock+sv('jail');r.busts++;
      const lost=r.loot;r.loot=0;
      if(near.bot)near.ref.arrests++;else near.ref.arrests++;
      hostEvent({k:'bust',rob:r.id,cop:near.id,lost});
      rebuildRoster();
    }
  }
  // release
  for(const r of robs)if(r.jailUntil>0&&r.jailUntil<=HS.clock){r.jailUntil=0;r.ghostUntil=HS.clock+sv('prot');const rsp=robSpawn(0);r.x=rsp.x;r.y=rsp.y;r.buf=[];hostEvent({k:'free',ids:[r.id],by:null})}
  // jailbreak: a free robber reaching the jail frees everyone inside
  const jailed=robs.filter(r=>r.jailUntil>HS.clock);
  if(jailed.length){for(const r of robs){if(r.jailUntil>HS.clock||r.ghostUntil>HS.clock)continue;if(hyp(r.x-JAIL.x,r.y-JAIL.y)<TUNE.jailR){for(const j of jailed){j.jailUntil=0;j.ghostUntil=HS.clock+sv('prot')}hostEvent({k:'free',ids:jailed.map(j=>j.id),by:r.id});break}}}
  // loot pickup
  for(const r of robs){
    if(r.loot||r.jailUntil>HS.clock)continue;
    for(let i=0;i<HS.loot.length;i++){const l=HS.loot[i];if(hyp(l.x-r.x,l.y-r.y)<TUNE.pickupR){r.loot=l.v;HS.loot.splice(i,1);hostEvent({k:'grab',id:r.id,v:l.v});break}}
  }
  while(HS.loot.length<TUNE.lootActive)spawnLoot();
  hostItems(sec);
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
  HS.snapT-=dt;if(HS.snapT<=0){HS.snapT=4;HS.snapN=(HS.snapN||0)+1;const s=makeSnap();applySnap(s);if(!NET.offline)broadcastFast(s,true)} // 15 snapshots a second, direct and relay
}
function makeSnap(){
  const ps=[];
  for(const p of HS.players.values()){
    const f=(p.b?1:0)|(p.loot?2:0)|(p.ghostUntil>HS.clock?4:0)|(p.jailUntil>HS.clock?8:0);
    // pt = when this position was really recorded, on the host's clock (not when the snapshot went out)
    const pt=(p.id!=='H'&&p.sync&&p.sync.off!==null&&p.lastCt)?p.lastCt+p.sync.off:nowS();
    ps.push([p.id,Math.round(p.x),Math.round(p.y),+p.a.toFixed(2),+(+p.s).toFixed(1),f,p.loot||0,p.jailUntil>HS.clock?Math.ceil(p.jailUntil-HS.clock):0,+pt.toFixed(3),p.z||0])}
  for(const b of HS.bots){const c=b.car;ps.push([b.id,Math.round(c.x),Math.round(c.y),+c.a.toFixed(2),+c.spd.toFixed(1),b.bst>0?1:0,0,0,+nowS().toFixed(3)])}
  const m={};for(const k in HS.meters)if(HS.meters[k]>0.02)m[k]=+HS.meters[k].toFixed(2);
  return{t:'s',ts:+nowS().toFixed(3),ps,L:HS.loot.map(l=>[l.id,Math.round(l.x),Math.round(l.y),l.v]),z:[Math.round(HS.zone.x),Math.round(HS.zone.y),Math.ceil(HS.zoneT)],tl:Math.max(0,Math.ceil(HS.time)),bk:HS.bank,gl:HS.goal,m,cr:HS.crates.map(c=>[c.id,Math.round(c.x),Math.round(c.y)]),hz:HS.hz.map(h=>[h.id,HZK.indexOf(h.k),Math.round(h.x),Math.round(h.y),+h.a.toFixed(2)])}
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
  const smoked=r=>HS.hz.some(h=>h.k==='smoke'&&hyp(h.x-r.x,h.y-r.y)<190);
  if(HS.freeze){drive(c,0,0,true,dt);c.hp=1e9;return}
  if(b.spinT>0){c.a+=0.16*dt;drive(c,0.3,1,true,dt,0.08);c.hp=1e9;return}
  for(const r of robs){if(r.jailUntil>HS.clock||r.ghostUntil>HS.clock||smoked(r))continue;let d=hyp(r.x-c.x,r.y-c.y);if(r.loot)d*=0.55;if(d<bd){bd=d;tgt=r}}
  if(!tgt){const z=HS.zone||JAIL;tgt={x:z.x+Math.cos(HS.clock*0.2+c.id)*400,y:z.y+Math.sin(HS.clock*0.2+c.id)*400,s:0}} // nobody to chase: patrol the drop-off
  const d=hyp(tgt.x-c.x,tgt.y-c.y);let th=1,st=0;
  if(d<460&&los(c.x,c.y,tgt.x,tgt.y)){
    c.mode='direct';const want=Math.atan2(tgt.y-c.y,tgt.x-c.x),df=angDiff(c.a,want);st=clamp(df*2.2,-1,1);
    if(Math.abs(df)>1.4&&c.spd>4)th=-0.6;
    if(d<60&&Math.abs(tgt.s||0)<2)th=c.spd>1?-1:0;
  }else{
    if(c.mode!=='graph'){c.mode='graph';const nn=nodeNear(c.x,c.y);c.gi=nn.gi;c.gj=nn.gj;const n=NC(c.gi,c.gj);const ax=n.x-c.x,ay=n.y-c.y;c.dir=Math.abs(ax)>Math.abs(ay)?(ax>0?0:2):(ay>0?1:3);c.ndir=chooseDir(c.gi,c.gj,c.dir,tgt.x,tgt.y)}
    const tp=nextWaypoint(c),dd=hyp(tp.x-c.x,tp.y-c.y);
    if(dd<52&&!advanceWaypoint(c)){c.dir=c.ndir;c.gi+=DIRS[c.dir][0];c.gj+=DIRS[c.dir][1];if(!validNode(c.gi,c.gj)){const nn=nodeNear(c.x,c.y);c.gi=nn.gi;c.gj=nn.gj}c.ndir=chooseDir(c.gi,c.gj,c.dir,tgt.x,tgt.y)}
    const want=Math.atan2(tp.y-c.y,tp.x-c.x),df=angDiff(c.a,want);st=clamp(df*2.6,-1,1);
    const turning=c.dir!==c.ndir;if((turning&&dd<230&&c.spd>4.2)||(Math.abs(df)>0.7&&c.spd>3))th=-0.6;
  }
  if(c.rev>0){c.rev-=dt;th=-1;st=c.revSt}
  else if(hyp(c.vx,c.vy)<0.7&&th>0){c.stuck+=dt;if(c.stuck>70){c.rev=45;c.revSt=-st||(R()<.5?1:-1);c.stuck=0}}else c.stuck=Math.max(0,c.stuck-dt);
  // bots boost on straights when a robber with loot is close
  b.bst=Math.max(0,b.bst-dt/FPS);
  if(b.bst<=0)b.boost=Math.min(1,b.boost+TUNE.regenCop*dt/FPS);
  if(b.boost>0.6&&tgt.loot&&d<700&&d>200&&Math.abs(st)<0.3){b.bst=1.2;b.boost-=0.5}
  const sf=surfaceAt(c.x,c.y),tm=(sf==='sand'||sf==='grass'||sf==='snow')&&!c.st.off?0.8:1;
  c.max=c.botMax*tm*(b.bst>0?1.3:1);
  drive(c,th,st,false,dt,0.08*c.turnM);c.hp=1e9;
}

// =====================================================================
//  CLIENT: everybody (including the host) handles these
// =====================================================================
function clientRecv(d,local){
  if(!d||typeof d!=='object')return;
  if(!local)NET.lastHostMsg=nowS();
  if(d.t==='pong'){NET.ping=Math.round((nowS()-d.c)*1000);return}
  if(d.t==='welcome'){clearTimeout(NET.joinTimer);clearTimeout(NET.directTimer);NET.joinDone=true;me.id=d.id;me.team=d.team;NET.code=d.code;NET.tok=d.tok;enterLobby();if(NET.pendingDirect)tryUpgrade();return}
  if(d.t==='full'){menuError('That room is full (12 players).');leaveNet();return}
  if(d.t==='old'){menuError(String(d.v)>VERSION?'Your copy of the game is out of date. Hard refresh (Ctrl+Shift+R, or Cmd+Shift+R on Mac) and join again.':'The host is running an older version. Ask them to hard refresh and make a new room.');leaveNet();return}
  if(d.t==='note'){say(d.text,'#ffb3b3');return}
  if(d.t==='roster'){roster=d.ps;settings=d.set||settings;if((settings.map||0)!==MAPID)loadMap(settings.map||0);const mine=roster.find(p=>p.id===me.id);if(mine)me.team=mine.team;if(mode==='lobby')renderLobby();if(d.phase==='play'&&mode==='lobby'&&!NET.isHost){/* wait for start */}return}
  if(d.t==='start'){if(d.map!==undefined&&d.map!==MAPID)loadMap(d.map);startLocal(d.spawn,d.len);return}
  if(d.t==='s'){if(NET.isHost&&!local)return;if(!local){if(d.ts<=NET.snapTs)return;
      const now=nowS();if(NET.lastSnapAt){const gap=now-NET.lastSnapAt;NET.gapAvg=NET.gapAvg?NET.gapAvg+(Math.min(gap,0.5)-NET.gapAvg)*0.1:gap;NET.gapMax=Math.max(gap,(NET.gapMax||0)*0.995)}NET.lastSnapAt=now;
      NET.snapTs=d.ts;syncSample(NET.hostOff,d.ts)}applySnap(d);return}
  if(d.t==='ev'){if(!NET.isHost)applyEvent(d.e);return}
  if(d.t==='end'){endInfo=d;mode='end';showEnd();return}
  if(d.t==='lobby'){endInfo=null;enterLobby();return}
}
function startLocal(spawn,len){
  hideAll();mode='play';G=null;jailedLocal=false;myItem=null;nitroT=slowT=spinT=empT=0;radarUntil=0;hzHit.clear();flashes=[];ghostLocalUntil=nowS()+sv('prot');remote.clear();feed=[];
  placeMe(spawn);adminButtons();camMode=PREFS.cam||0;C3.ok=false;CH._sentGod=false;
  cars=cars.filter(c=>c.parked);
  big(me.team==='cop'?'YOU ARE A COP':'YOU ARE A ROBBER',me.team==='cop'?'Cuff robbers. Stop the money.':'Grab loot. Drive it to the green zone.',me.team==='cop'?'#4da3ff':'#ff4fa3');
}
function applySnap(s){
  const t=nowS(),st=s.ts||t;
  const seen=new Set();
  for(const p of s.ps){
    const [id,x,y,a,sp,f,loot,j,pt,hz]=p;seen.add(id);
    if(NET.isHost&&id!==me.id)continue; // the host draws other players straight from their own reports
    if(id===me.id){
      const wasJail=jailedLocal;
      if(j>0&&!jailedLocal){jailedLocal=true;const i=roster.findIndex(q=>q.id===me.id);const js=jailSpot(i<0?0:i);myCar.x=js.x;myCar.y=js.y;myCar.a=js.a;myCar.vx=myCar.vy=myCar.spd=0;cam.x=js.x;cam.y=js.y}
      if(j===0&&wasJail){jailedLocal=false;ghostLocalUntil=t+sv('prot');boost=1}
      if(f&4)ghostLocalUntil=Math.max(ghostLocalUntil,t+0.3);
      me.loot=loot;me.jail=j;
      continue;
    }
    let r=remote.get(id);
    if(!r){const team=teamOf(id)||(String(id)[0]==='B'?'cop':'rob');r={id,team,buf:[],car:makeTeamCar(team,id,x,y,a,kitFor(id,team))};r.car.ai='remote';remote.set(id,r)}
    r.team=teamOf(id)||r.team;
    {const k=kitFor(id,r.team);if(r.car.team0!==r.team||r.car.kitKey!==JSON.stringify(kitClean(k,r.team))){r.car=makeTeamCar(r.team,id,x,y,a,k);r.car.ai='remote'}}r.flags=f;r.loot=loot;r.jail=j;r.zz=hz||0;
    const smp=pt||st;const lastS=r.buf[r.buf.length-1];
    if(!lastS||smp>lastS.t){r.buf.push({t:smp,x,y,a,s:sp});if(r.buf.length>16)r.buf.shift()}   // same sample sent twice: keep one
  }
  if(!NET.isHost)for(const id of [...remote.keys()])if(!seen.has(id))remote.delete(id);
  G={loot:s.L.map(l=>({id:l[0],x:l[1],y:l[2],v:l[3]})),zone:{x:s.z[0],y:s.z[1],t:s.z[2]},time:s.tl,bank:s.bk,goal:s.gl,meters:s.m||{},
     crates:(s.cr||[]).map(c=>({id:c[0],x:c[1],y:c[2]})),hz:(s.hz||[]).map(h=>({id:h[0],k:HZK[h[1]],x:h[2],y:h[3],a:h[4]}))};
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
    else if(e.ids.includes(me.id)){say('You served your time. Back at the hideout.','#ff9fd0');jailedLocal=false;const i=roster.filter(q=>q.team==='rob').findIndex(q=>q.id===me.id);placeMe(robSpawn(Math.max(0,i)));ghostLocalUntil=nowS()+sv('prot')}
  }
  else if(e.k==='grab'){if(mine(e.id)){say('Grabbed $'+e.v.toLocaleString()+'! Get it to the green zone.','#5dff8f');chaching()}else say(nameOf(e.id)+' grabbed $'+e.v.toLocaleString(),teamOf(e.id)==='cop'?'#fff':'#ffd166')}
  else if(e.k==='item'){if(mine(e.id)){myItem=e.item;const it=ITEMS[e.item];say('Got '+it.n+'! Press '+(isTouch?'ITEM':'E')+' to use it.',it.col);tone(880,0.08,'square',0.05);setTimeout(()=>tone(1320,0.1,'square',0.05),70)}}
  else if(e.k==='use'){
    const it=ITEMS[e.item]||{n:e.item,col:'#fff'};
    if(!mine(e.id)&&e.item!=='nitro')say(nameOf(e.id)+' used '+it.n,it.col);
    if(e.item==='emp'){flashes.push({x:e.x,y:e.y,r:0,max:340,col:'#7ff6ff',t:40});if(myCar&&hyp(e.x-myCar.x,e.y-myCar.y)<1400)noise(0.5,0.3,2500);
      if(e.ids.includes(me.id)){empT=2.5;boost=0;boostLock=true;big('EMP!','Engine fried for a moment','#7ff6ff')}}
    if(e.item==='radar'&&me.team==='cop'){radarUntil=nowS()+6;if(!mine(e.id))say('Radar: every robber is on your map for 6 s','#5dff8f')}
    if(e.item==='radar'&&me.team==='rob')say('Cop RADAR! They can see you for 6 s','#ff9f9f');
    if(e.item==='ghost'&&mine(e.id))big('GHOST','Untouchable for 3.5 s','#b48cff');
  }
  else if(e.k==='spun'){flashes.push({x:e.x,y:e.y,r:0,max:60,col:'#ffd166',t:20})}
  else if(e.k==='deliver'){if(mine(e.id)){big('DELIVERED','+$'+e.v.toLocaleString(),'#5dff8f');chaching()}say(nameOf(e.id)+' delivered $'+e.v.toLocaleString(),'#5dff8f')}
}

// =====================================================================
//  INPUT
// =====================================================================
const keys={};
const joy={id:null,ox:0,oy:0,x:0,y:0},tbtn={boost:false,brake:false,item:false};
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
    if(e.code==='KeyF')tankFire();
    if(e.code==='KeyG'&&isAdmin()&&canCheat())shockwave();
  }
  if((e.code==='Backquote'||e.code==='F2')&&isAdmin()&&(mode==='play'||mode==='lobby')){toggleAdmin();e.preventDefault()}
  if(e.code==='KeyV'&&mode==='play')cycleCam();
  if(e.code==='KeyM'){muted=!muted;if(mGain)mGain.gain.value=muted?0:PREFS.vol/100}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault()});
window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Tab')showBoard=false});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function btnLayout(){const s=Math.min(1.2,Math.max(0.8,Math.min(VW,VH)/420));return{item:{x:VW-66*s,y:VH-186*s,r:30*s},boost:{x:VW-72*s,y:VH-88*s,r:42*s},brake:{x:VW-170*s,y:VH-62*s,r:30*s},map:{x:VW-34,y:150,r:20},board:{x:VW-34,y:200,r:20}}}
function handleTouch(e,type){e.preventDefault();initAudio();if(mode!=='play')return;const B=btnLayout();
  for(const t of e.changedTouches){const x=t.clientX,y=t.clientY;
    if(type==='start'){
      if(hyp(x-B.map.x,y-B.map.y)<B.map.r+10){mapOpen=!mapOpen;continue}
      if(hyp(x-B.board.x,y-B.board.y)<B.board.r+10){showBoard=!showBoard;continue}
      if(mapOpen)continue;
      if(hyp(x-B.item.x,y-B.item.y)<B.item.r+10){tbtn.item=true;continue}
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
  frame++;todMode=sv('tod');gameMin=(gameMin+dt/90)%1440;
  feed.forEach(f=>f.t-=dt);feed=feed.filter(f=>f.t>0);if(bigMsg){bigMsg.t-=dt;if(bigMsg.t<=0)bigMsg=null}
  if(mode!=='play'||!myCar)return;
  const t=nowS();
  // other players are drawn ~120 ms in the past on the sender's own clock, so uneven packet timing doesn't make them jerk
  rcars=[];
  if(NET.isHost&&HS){
    for(const p of HS.players.values()){if(p.id==='H')continue;let r=remote.get(p.id);
      const pk=p.kits?p.kits[p.team]:kitDefault(p.team);
      if(!r||r.car.team0!==p.team||r.car.kitKey!==JSON.stringify(kitClean(pk,p.team))){r={id:p.id,team:p.team,buf:p.buf,car:makeTeamCar(p.team,p.id,p.x,p.y,p.a,pk)};r.car.ai='remote';remote.set(p.id,r)}
      r.buf=p.buf;r.team=p.team;r.zz=p.z||0;r.flags=(p.b?1:0)|(p.loot?2:0)|(p.ghostUntil>HS.clock?4:0)|(p.jailUntil>HS.clock?8:0);r.at=p.sync?srcNow(p.sync):t}
    for(const id of [...remote.keys()])if(!HS.players.has(id))remote.delete(id);
  }
  const delay=NET.isHost?0.12:clamp((NET.gapAvg||0.067)*1.35+Math.min(0.12,(NET.gapMax||0.1)*0.4),0.085,0.3);
  for(const[,r]of remote){const s=interp(r,NET.isHost?r.at-0.13:srcNow(NET.hostOff)-delay);if(!s)continue;const c=r.car;c.x=s.x;c.y=s.y;c.a=s.a;c.spd=s.s;c.vx=Math.cos(s.a)*s.s;c.vy=Math.sin(s.a)*s.s;c.boosting=!!(r.flags&1);c.hasLoot=!!(r.flags&2);c.ghost=!!(r.flags&4);c.jailed=!!(r.flags&8);c.pid=r.id;c.team=r.team;c.z=(c.z||0)+((r.zz||0)-(c.z||0))*0.35;if(c.z<0.5)c.z=0;rcars.push(c);
    if(c.boosting&&R()<0.6)boostFlame(c)}
  // host-side bots are drawn from their real cars on the host
  if(NET.isHost&&HS)for(const b of HS.bots){const c=b.car;c.pid=b.id;c.team='cop';c.boosting=b.bst>0;if(!rcars.includes(c))rcars.push(c);remote.delete(b.id)}
  // my car
  const ax=axes();
  const hb=K('Space')||tbtn.brake!==false;
  const wantBoost=(K('ShiftLeft')||K('ShiftRight')||tbtn.boost!==false)&&!jailedLocal;
  const sec=dt/FPS;
  nitroT=Math.max(0,nitroT-sec);slowT=Math.max(0,slowT-sec);spinT=Math.max(0,spinT-sec);empT=Math.max(0,empT-sec);ramCd=Math.max(0,ramCd-sec);
  const bm=myCar.boostM||1;
  const regen=(me.team==='cop'?TUNE.regenCop:(me.loot?TUNE.regenLoot:TUNE.regenRob))*bm*sv('regen');
  const surf=surfaceAt(myCar.x,myCar.y);
  const atGas=inGas(myCar.x,myCar.y)&&!jailedLocal;
  if(atGas){if(boost<0.99&&frame%40===0)say('Gas station: boost refilling','#7ff6ff');boost=Math.min(1,boost+0.7*sec);boostLock=false}
  if(nitroT>0){boosting=true;boost=Math.max(boost,0.3)}
  else if(wantBoost&&boost>0.02&&!boostLock&&empT<=0){boosting=true;boost=Math.max(0,boost-TUNE.boostDrain/bm*sec);if(boost<=0.02)boostLock=true}
  else{boosting=false;if(empT<=0)boost=Math.min(1,boost+regen*sec)}
  if(boostLock&&!wantBoost&&empT<=0)boostLock=false;
  if(cheatOn('inf')){boost=1;boostLock=false}
  adminTick(dt);
  // sand and grass slow you down unless you run offroad tires; slicks hate them
  const terr=surf==='sand'||surf==='grass'||surf==='snow'?(myCar.st.off?1:myCar.st.slick?(surf==='grass'?0.7:0.6):(surf==='grass'?0.82:surf==='snow'?0.78:0.72)):surf==='wood'?0.95:surf==='rail'?0.85:1;
  if(myCar.st.sand&&(surf==='sand'||surf==='grass'||surf==='snow'))myCar.terr=1.12;
  myCar.gripM=myCar.gripBase*(surf==='ice'&&!myCar.st.ice&&!myCar.st.off?0.22:surf==='snow'&&!myCar.st.ice&&!myCar.st.off?0.7:1);
  myCar.terr=terr;
  const baseMax=myCar.baseMax*(me.loot?TUNE.lootSlow:1)*myCar.terr*(slowT>0?0.55:1)*(empT>0?0.6:1)*(me.team==='cop'?sv('copSpd'):sv('robSpd'))*(cheatOn('speed')?1.6:1);
  const bMul=nitroT>0?1.8:TUNE.boostMul;
  // boost raises the top speed; when it ends, speed eases back down instead of snapping
  myCar.max=boosting?baseMax*bMul:Math.max(baseMax,Math.min(myCar.spd,baseMax*bMul)-0.06*dt*(terr<1?2.5:1));
  if(jailedLocal){myCar.spd=0;myCar.vx=myCar.vy=0}
  else{
    let th=-ax.y;if(boosting)th=Math.max(th,1)*TUNE.boostAcc*(nitroT>0?1.4:1);
    // steering eases in and out instead of snapping, so turns are smoother (and easier in 3D)
    myCar.stIn=(myCar.stIn||0)+(ax.x-(myCar.stIn||0))*Math.min(1,(Math.abs(ax.x)>Math.abs(myCar.stIn||0)?0.16:0.3)*dt);let st=myCar.stIn;
    if(spinT>0){myCar.a+=spinDir*0.2*dt*(spinT/1.1);st=0;th=Math.min(th,0.2)}
    if(myCar.z>2){st*=0.15;th=0}
    drive(myCar,th,st,hb||spinT>0,dt,0.056*(myCar.turnM||1));
    funUpdate(dt);
  }
  // power-up: E / Q / the ITEM button
  if((K('KeyE')||K('KeyQ')||tbtn.item)&&myItem&&!jailedLocal){keys.KeyE=keys.KeyQ=false;tbtn.item=false;useItem()}
  // hazards on the road
  if(G&&!jailedLocal)for(const h of G.hz){if(hzHit.has(h.id))continue;const d=hyp(h.x-myCar.x,h.y-myCar.y);
    if(h.k==='oil'&&me.team==='cop'&&d<46){hzHit.add(h.id);spinT=1.1;spinDir=R()<0.5?-1:1;myCar.spd*=0.6;noise(0.4,0.25,500);say('OIL! You spun out','#ffd166')}
    if(h.k==='spikes'&&me.team==='rob'&&d<50&&ghostLocalUntil<nowS()){hzHit.add(h.id);slowT=2.6;myCar.spd*=0.55;noise(0.3,0.35,3000);sparks(myCar.x,myCar.y,10);big('FLAT TIRES','Spike strip! Slowed for a few seconds','#ff6b6b')}}
  myCar.hp=1e9;
  if(boosting){if(R()<0.8)boostFlame(myCar);cam.shake=Math.max(cam.shake,1.2)}
  // bump other players (only my car moves; no damage between players)
  // cops have a ram cage: they keep their speed, and a robber they hit gets shoved (lighter cars fly further)
  for(const o of rcars){const rr2=((myCar.L+myCar.Wd)+(o.L+o.Wd))/4.4;const dx=myCar.x-o.x,dy=myCar.y-o.y,d=hyp(dx,dy);if(d>0.1&&d<rr2){
    const k=(rr2-d);const nx=myCar.x+dx/d*k,ny=myCar.y+dy/d*k;if(!carHits(myCar,nx,ny)){myCar.x=nx;myCar.y=ny}
    const vn=myCar.vx*dx/d+myCar.vy*dy/d;const iAmCop=me.team==='cop';
    if(vn<0){myCar.vx-=dx/d*vn*1.3;myCar.vy-=dy/d*vn*1.3;if(!(iAmCop&&o.team==='rob'))myCar.spd*=0.7}
    if(iAmCop&&o.team==='rob'&&vn<-3&&ramCd<=0&&o.pid){ramCd=0.5;cam.shake+=6;sparks((myCar.x+o.x)/2,(myCar.y+o.y)/2,10);noise(0.25,0.4,500);
      if(NET.isHost){const p=HS&&HS.players.get('H');if(p)hostRam(p,o.pid)}else sendHost({t:'ram',id:o.pid})}
    if(me.team==='rob'&&o.team==='cop'&&!o.ghost&&ramCd<=0&&ghostLocalUntil<nowS()){
      const ov=Math.max(0,o.vx*(dx/d)+o.vy*(dy/d));   // how hard the cop is driving into me
      if(ov>2.5){const p=ov*1.15*(o.mass||1)/(myCar.mass||1);myCar.vx+=dx/d*p+o.vx*0.35;myCar.vy+=dy/d*p+o.vy*0.35;myCar.spd*=0.45;myCar.a+=(R()-.5)*0.7;ramCd=0.6;cam.shake+=8+p;sparks((myCar.x+o.x)/2,(myCar.y+o.y)/2,14);noise(0.35,0.45,600)}}}}
  // the Altstadt train: get off the tracks
  for(const tc of trainCars()){if(Math.abs(myCar.x-tc.x)<84&&Math.abs(myCar.y-tc.y)<44){const s=myCar.y<tc.y?-1:1;myCar.vy=s*14;myCar.vx+=tc.dir*8;myCar.spd*=0.3;myCar.y=tc.y+s*46;cam.shake+=12;if(ramCd<=0){noise(0.5,0.5,400);horn();ramCd=0.8}}}
  // cop ram cage vs traffic: cars get launched into the air
  {const rams=[];if((me.team==='cop'||myCar.st.ram)&&!jailedLocal)rams.push(myCar);for(const o of rcars)if((o.team==='cop'||(o.st&&o.st.ram))&&!o.jailed)rams.push(o);
    for(const r of rams){const sp=hyp(r.vx,r.vy);if(sp<2.5)continue;
      for(const c of cars){if(c.z>0||c.vz)continue;const dx=c.x-r.x,dy=c.y-r.y;if(Math.abs(dx)>90||Math.abs(dy)>90)continue;const d=hyp(dx,dy)||1;
        if(d<((r.L+r.Wd)+(c.L+c.Wd))/4.3)launchCar(c,r,sp,dx/d,dy/d)}}}
  player.x=myCar.x;player.y=myCar.y;
  // local traffic
  const copsNear=[];if(me.team==='cop')copsNear.push(myCar);for(const o of rcars)if(o.team==='cop'&&!o.jailed)copsNear.push(o);
  for(const c of cars){
    if(c.z>0||c.vz){flyCar(c,dt);continue}
    if(c.ai==='civ'){let y=false;for(const o of copsNear)if(Math.abs(o.x-c.x)<420&&Math.abs(o.y-c.y)<420&&hyp(o.x-c.x,o.y-c.y)<420){y=true;break}c.yield=y;civUpdate(c,dt)}
    else if(c.spd!==0||c.vx!==0||c.vy!==0){drive(c,0,0,true,dt);if(Math.abs(c.spd)<0.02&&Math.abs(c.vx)<0.02&&Math.abs(c.vy)<0.02){c.spd=0;c.vx=0;c.vy=0}}c.hp=1e9;skidMark(c)}
  skidMark(myCar);
  const all=[...(myCar.z>10?[]:[myCar]),...cars.filter(c=>!(c.z>0||c.vz))];
  for(let i=0;i<all.length;i++){const a=all[i];for(let j=i+1;j<all.length;j++){const b=all[j];
    const dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)>64||Math.abs(dy)>64)continue;
    const ra=(a.L+a.Wd)/4.2,rb=(b.L+b.Wd)/4.2,d=hyp(dx,dy)||1;if(d>=ra+rb)continue;
    if((me.team==='cop'||myCar.st.ram)&&(a===myCar||b===myCar)&&hyp(myCar.vx,myCar.vy)>=2.5)continue; // already launched by the ram
    const ov=ra+rb-d,nx=dx/d,ny=dy/d;const ma=a===myCar?(myCar.mass||1):a.ai==='civ'?3:a.parked?2:1,mb=b===myCar?(myCar.mass||1):b.ai==='civ'?3:b.parked?2:1,tot=ma+mb;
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
  if(cars.filter(c=>c.ai==='civ').length<Math.round(18*sv('traffic')*(camMode?1.5:1)))spawnCiv();
  if(peds.length<Math.round(30*sv('peds')))spawnPed();
  cars=cars.filter(c=>{if(c.parked)return true;const d=hyp(c.x-myCar.x,c.y-myCar.y);return d<vr+1000});
  peds=peds.filter(p=>hyp(p.x-myCar.x,p.y-myCar.y)<vr+900&&!(p.dead<0));
  // send my state to the host
  if(!NET.isHost&&t-NET.lastSt>(NET.hostConn&&NET.hostConn.relay?0.066:0.05)){NET.lastSt=t;sendHostFast({t:'st',ct:+t.toFixed(3),x:Math.round(myCar.x),y:Math.round(myCar.y),a:+myCar.a.toFixed(3),s:+myCar.spd.toFixed(2),b:boosting?1:0,z:Math.round(myCar.z||0)})}
  // camera
  const sp=hyp(myCar.vx,myCar.vy);
  const tz=Math.max(0.55,Math.min(1.15,Math.min(VW,VH)/720))*clamp(0.95-sp*0.03,0.5,1)/(PREFS.zoom/100);
  cam.z+=(tz-cam.z)*0.04*dt;
  cam.x+=(myCar.x+myCar.vx*26-cam.x)*Math.min(1,0.1*dt);cam.y+=(myCar.y+myCar.vy*26-cam.y)*Math.min(1,0.1*dt);
  cam.shake*=Math.pow(0.88,dt);
  // audio
  if(AC){const at=AC.currentTime;
    engG.gain.setTargetAtTime(boosting?0.07:0.045,at,0.1);engO.frequency.setTargetAtTime(38+Math.abs(myCar.spd)*10,at,0.08);engF.frequency.setTargetAtTime(300+Math.abs(myCar.spd)*60+(boosting?900:0),at,0.1);
    let nd=1e9;if(me.team==='rob')for(const c of rcars)if(c.team==='cop')nd=Math.min(nd,hyp(c.x-myCar.x,c.y-myCar.y));
    sirG.gain.setTargetAtTime(nd<900?0.03*(1-nd/900):0,at,0.1);sirO.frequency.setTargetAtTime(Math.sin(frame*0.07)>0?740:980,at,0.02)}
}
// ---------------- ramps, boost pads, props, animals ----------------
let padCd=0;const flyingProps=new Set();
function funUpdate(dt){
  const c=myCar,sec=dt/FPS;padCd=Math.max(0,padCd-sec);
  // ramps: hit one fast and you fly
  if(!c.z)c.z=0;if(!c.vz)c.vz=0;
  if(c.z<=0)for(const r of RAMPS){const dx=c.x-r.x,dy=c.y-r.y;if(Math.abs(dx)>r.l+r.w||Math.abs(dy)>r.l+r.w)continue;const ca=Math.cos(r.a),sa=Math.sin(r.a);
    const lx=dx*ca+dy*sa,ly=-dx*sa+dy*ca;if(Math.abs(lx)>r.l/2||Math.abs(ly)>r.w/2)continue;const v=c.vx*ca+c.vy*sa;
    if(Math.abs(v)>3){c.vz=(2.2+Math.abs(v)*0.32)*r.pow;c.z=1;cam.shake+=4;noise(0.25,0.3,300);if(r.pow>1.5)big('SKI JUMP!','','#7ff6ff');break}}
  // in the air
  if(c.z>0||c.vz){c.z+=c.vz*dt;c.vz-=0.3*dt*sv('grav')*(cheatOn('moon')?0.25:1);if(c.z<=0){c.z=0;if(c.vz<-5){cam.shake+=Math.min(14,-c.vz*1.2);sparks(c.x,c.y,10);noise(0.3,0.45,350);c.spd*=0.85}c.vz=c.vz<-6?-c.vz*0.22:0;if(c.vz)c.z=0.5}}
  // boost pads
  if(padCd<=0&&c.z<4)for(const p of PADS){if(Math.abs(c.x-p.x)<44&&Math.abs(c.y-p.y)<44){padCd=0.6;nitroT=Math.max(nitroT,0.9);boost=Math.min(1,boost+0.25);c.spd=Math.max(c.spd,c.baseMax*1.25);tone(880,0.12,'sawtooth',0.04);cam.shake+=3;break}}
  // props: anything driving into them knocks them flying
  if(PROPS.length){const movers=[c,...rcars];
    for(const v of movers){const sp=hyp(v.vx,v.vy);if(sp<1.5||(v.z||0)>12)continue;const bx=Math.floor(v.x/T/10),by=Math.floor(v.y/T/10);
      for(let j=by-1;j<=by+1;j++)for(let i=bx-1;i<=bx+1;i++){if(i<0||j<0||i>=NB||j>=NB)continue;for(const p of propB[j*NB+i]){if(p.z>0||frame-p.hit<20)continue;const dx=p.x-v.x,dy=p.y-v.y;if(dx*dx+dy*dy>(16+v.Wd*0.75)**2)continue;
        const d=hyp(dx,dy)||1;p.hit=frame;p.vx=v.vx*1.25+dx/d*2;p.vy=v.vy*1.25+dy/d*2;p.vz=2+sp*0.22;p.z=1;p.spin=(R()-.5)*0.6;flyingProps.add(p);
        const col=p.kind==='snowman'||p.kind==='iceblock'?'#ffffff':p.kind==='hay'?'#e9c46a':p.kind==='cactus'?'#4f8a3c':'#8b5a3c';for(let k=0;k<6;k++)part(p.x,p.y,(R()-.5)*5+v.vx*0.4,(R()-.5)*5+v.vy*0.4,30,5,col);
        if(v===c){c.spd*=0.94;cam.shake+=1.5;noise(0.12,0.25,p.kind==='iceblock'||p.kind==='snowman'?2500:900)}}}}
    for(const p of flyingProps){const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;if(solid(nx,ny)){p.vx*=-0.4;p.vy*=-0.4}else{p.x=nx;p.y=ny}p.z+=p.vz*dt;p.vz-=0.35*dt;p.a+=p.spin*dt;
      if(p.z<=0){p.z=0;if(p.vz<-3){p.vz=-p.vz*0.3;p.vx*=0.6;p.vy*=0.6}else{p.vz=0;p.vx*=0.5;p.vy*=0.5;if(hyp(p.vx,p.vy)<0.3){flyingProps.delete(p);p.moved=frame}}}}
    if(frame%90===0)for(const p of PROPS)if(p.moved&&frame-p.moved>1800&&hyp(p.x-c.x,p.y-c.y)>2200){p.x=p.x0;p.y=p.y0;p.moved=0;p.a=0}}
  // deer and bears
  for(const an of ANIMALS){if(Math.abs(an.x-c.x)>2600||Math.abs(an.y-c.y)>2600)continue;let near=null,nd=300;for(const v of[c,...rcars]){const d=hyp(v.x-an.x,v.y-an.y);if(d<nd){nd=d;near=v}}
    if(near){an.a=Math.atan2(an.y-near.y,an.x-near.x)+(R()-.5)*0.4;an.sp=an.kind==='bear'?2.2:3.6}else{an.t-=sec;if(an.t<=0){an.t=2+R()*4;an.sp=R()<0.4?0:0.7;an.a+=(R()-.5)*2}}
    const nx=an.x+Math.cos(an.a)*an.sp*dt,ny=an.y+Math.sin(an.a)*an.sp*dt;if(!solid(nx,ny)&&tileAt(nx,ny)!==WATER){an.x=nx;an.y=ny}else{an.a+=Math.PI*(0.5+R());}}
}
function drawFun(inView){
  for(const an of ANIMALS){if(!inView(an.x,an.y,40))continue;ctx.save();ctx.translate(an.x,an.y);ctx.rotate(an.a);const b=an.kind==='bear',s=b?1.4:1,leg=Math.sin(frame*0.4)*(an.sp>0.5?4:0);
    ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(4,4,15*s,8*s,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=b?'#3b2a1a':'#9c6b3f';
    for(const[lx,ly]of[[8,-6],[8,6],[-8,-6],[-8,6]]){ctx.fillRect(lx*s+(ly>0?leg:-leg)-2,ly*s-1,4,3)}
    ctx.beginPath();ctx.ellipse(0,0,15*s,7*s,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(15*s,0,6*s,5*s,0,0,Math.PI*2);ctx.fill();
    if(!b){ctx.fillStyle='#fff';ctx.fillRect(-15,-2,4,4);ctx.strokeStyle='#6b4f2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(16,-3);ctx.lineTo(22,-10);ctx.lineTo(25,-8);ctx.moveTo(16,3);ctx.lineTo(22,10);ctx.lineTo(25,8);ctx.stroke()}ctx.restore()}
  const vx0=cam.x-VW/2/cam.z-200,vx1=cam.x+VW/2/cam.z+200,vy0=cam.y-VH/2/cam.z-200,vy1=cam.y+VH/2/cam.z+200;
  const bx0=clamp(Math.floor(vx0/T/10),0,NB-1),bx1=clamp(Math.floor(vx1/T/10),0,NB-1),by0=clamp(Math.floor(vy0/T/10),0,NB-1),by1=clamp(Math.floor(vy1/T/10),0,NB-1);
  for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++)for(const p of propB[by*NB+bx]){if(!inView(p.x,p.y,30))continue;drawProp(p)}
}
function drawProp(p){
  ctx.save();ctx.translate(p.x,p.y);if(p.z>0){ctx.fillStyle='rgba(0,0,0,.25)';circ(p.z*0.6,p.z*0.9,12);const k=1+p.z/90;ctx.scale(k,k)}else{ctx.fillStyle='rgba(0,0,0,.2)';circ(4,4,13)}ctx.rotate(p.a);
  switch(p.kind){
    case'barrel':ctx.fillStyle='#8b5a2b';circ(0,0,12);ctx.strokeStyle='#4a2f17';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.stroke();break;
    case'oilbarrel':ctx.fillStyle='#c0392b';circ(0,0,12);ctx.fillStyle='#ffd166';circ(0,0,4);break;
    case'flower':ctx.fillStyle='#c2703d';circ(0,0,11);ctx.fillStyle='#3f7d3a';circ(0,0,8);for(let i=0;i<5;i++){ctx.fillStyle=['#ff4fa3','#ffd166','#fff'][i%3];circ(Math.cos(i*1.26)*5,Math.sin(i*1.26)*5,3)}break;
    case'cafe':ctx.fillStyle='#f1faee';circ(0,0,10);ctx.fillStyle='#2b2d42';ctx.fillRect(-18,-5,6,10);ctx.fillRect(12,-5,6,10);ctx.fillStyle='#e63946';circ(0,0,4);break;
    case'crate':ctx.fillStyle='#b08150';ctx.fillRect(-11,-11,22,22);ctx.strokeStyle='#6b4f2a';ctx.lineWidth=2;ctx.strokeRect(-11,-11,22,22);ctx.beginPath();ctx.moveTo(-11,-11);ctx.lineTo(11,11);ctx.moveTo(11,-11);ctx.lineTo(-11,11);ctx.stroke();break;
    case'snowman':ctx.fillStyle='#fff';circ(0,0,12);circ(0,-12,8);ctx.fillStyle='#ff7b00';ctx.fillRect(-1,-14,8,3);ctx.fillStyle='#111';circ(-3,-14,1.5);ctx.fillStyle='#e63946';ctx.fillRect(-8,-7,16,3);break;
    case'iceblock':ctx.fillStyle='rgba(190,230,250,.95)';ctx.fillRect(-11,-11,22,22);ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(-8,-8,8,4);break;
    case'barrier':ctx.fillStyle='#fff';ctx.fillRect(-16,-6,32,12);ctx.fillStyle='#ff7b00';for(let i=-16;i<16;i+=10)ctx.fillRect(i,-6,5,12);break;
    case'cone':ctx.fillStyle='#ff7b00';circ(0,0,10);ctx.fillStyle='#fff';circ(0,0,5);ctx.fillStyle='#ff7b00';circ(0,0,2.5);break;
    case'tire':ctx.fillStyle='#1b1b1b';circ(0,0,12);ctx.fillStyle='#555';circ(0,0,5);break;
    case'cactus':ctx.fillStyle='#4f8a3c';rr(-4,-12,8,24,4);ctx.fill();rr(-11,-6,6,10,3);ctx.fill();rr(5,-9,6,9,3);ctx.fill();break;
    case'hay':ctx.fillStyle='#e9c46a';rr(-14,-9,28,18,4);ctx.fill();ctx.strokeStyle='#b08a2e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,-9);ctx.lineTo(-7,9);ctx.moveTo(7,-9);ctx.lineTo(7,9);ctx.stroke();break;
    case'logs':for(let i=0;i<3;i++){ctx.fillStyle='#7a5233';circ(-10+i*10,0,6);ctx.fillStyle='#c49a6c';circ(-10+i*10,0,3)}break;
    case'bin':ctx.fillStyle='#2f5d3a';ctx.fillRect(-10,-10,20,20);ctx.fillStyle='#1f3d27';ctx.fillRect(-10,-10,20,5);break;
    case'mailbox':ctx.fillStyle='#555';ctx.fillRect(-2,-2,4,4);ctx.fillStyle='#1d4f8a';rr(-8,-12,16,10,4);ctx.fill();ctx.fillStyle='#e63946';ctx.fillRect(6,-14,2,6);break;
  }
  ctx.restore()}
function useItem(){
  const it=myItem;if(!it||!myCar)return;myItem=null;
  if(it==='nitro'){nitroT=2.2;boost=1;boostLock=false;big('NITRO!','',ITEMS.nitro.col);noise(0.7,0.35,1800);cam.shake+=6}
  else tone(520,0.12,'square',0.05);
  const msg={t:'use',item:it,x:Math.round(myCar.x),y:Math.round(myCar.y),a:+myCar.a.toFixed(2)};
  if(NET.isHost){const p=HS&&HS.players.get('H');if(p)hostUse(p,msg)}else sendHost(msg);
}
function inSmoke(c){return!!(G&&G.hz.some(h=>h.k==='smoke'&&hyp(h.x-c.x,h.y-c.y)<190))}
function launchCar(c,r,sp,nx,ny){
  const m=(r.mass||1);const hx=r.vx/sp,hy=r.vy/sp;const p=sp*(0.95+m*0.35);
  c.ai=null;c.parked=false;c.yield=false;c.dead=1;c.flown=true;
  c.vx=(hx*0.7+nx*0.5)*p;c.vy=(hy*0.7+ny*0.5)*p;c.z=1;c.vz=4+sp*0.35*Math.min(1.4,m);c.spin=(R()-.5)*0.5;c.spd=0;
  sparks(c.x,c.y,16);for(let i=0;i<6;i++)part(c.x,c.y,(R()-.5)*4,(R()-.5)*4,40+R()*30,6+R()*6,'#888','smoke');
  if(myCar&&hyp(c.x-myCar.x,c.y-myCar.y)<900){noise(0.35,0.5,450);if(r===myCar)cam.shake+=7}
}
function flyCar(c,dt){
  const nx=c.x+c.vx*dt,ny=c.y+c.vy*dt;
  if(c.z<45&&carHits(c,nx,ny)){c.vx*=-0.45;c.vy*=-0.45;sparks(c.x,c.y,6)}else{c.x=nx;c.y=ny}
  c.z+=c.vz*dt;c.vz-=0.32*dt;c.a+=c.spin*dt;
  if(c.z<=0){c.z=0;if(c.vz<-3){c.vz=-c.vz*0.33;c.vx*=0.7;c.vy*=0.7;c.spin*=0.6;sparks(c.x,c.y,8);if(myCar&&hyp(c.x-myCar.x,c.y-myCar.y)<700)noise(0.2,0.3,300)}
    else{c.vz=0;c.vx*=0.5;c.vy*=0.5;c.spin=0;if(carHits(c,c.x,c.y)){const s=randSpot((x,y)=>!solid(x,y),0,120,c.x,c.y);if(s){c.x=s.x;c.y=s.y}}}}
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
// secret codes are spray-painted around town. Drive past fast and you only see a faint tag; stop next to it to read it.
function drawCodes(inView){
  const sp=hyp(myCar.vx,myCar.vy);
  for(const s of CODE_SPOTS){if(!inView(s.x,s.y,100))continue;const d=hyp(s.x-myCar.x,s.y-myCar.y);
    const want=d<230&&sp<1.6?1:0;s.v=(s.v||0)+(want-(s.v||0))*0.06;
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(-0.12);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.globalAlpha=0.22+0.1*Math.sin(frame*0.05);ctx.fillStyle='#ff4fa3';ctx.font='28px Bungee,Impact,sans-serif';ctx.fillText('?!',0,0);
    if(s.v>0.02){ctx.globalAlpha=s.v;ctx.fillStyle='rgba(20,0,46,.75)';rr(-120,-40,240,80,14);ctx.fill();ctx.strokeStyle='#ff4fa3';ctx.lineWidth=3;rr(-120,-40,240,80,14);ctx.stroke();
      ctx.fillStyle='#ffd166';ctx.font='700 13px Inter,sans-serif';ctx.fillText('SECRET CODE',0,-20);ctx.fillStyle='#7ff6ff';ctx.font='30px Bungee,Impact,sans-serif';ctx.fillText(s.code,0,10)}
    ctx.restore();
    if(s.v>0.8&&!codeFound.has(s.code)){codeFound.add(s.code);say('Secret code found: '+s.code+'. Enter it in the lobby (the ··· at the bottom).','#ffd166');chaching()}}}
function drawRam(c){
  ctx.save();ctx.translate(c.x,c.y);if(c.z>0){const k=1+c.z/120;ctx.scale(k,k)}ctx.rotate(c.a);const L=c.L,w=c.Wd+6;
  ctx.fillStyle='#1b1b1f';ctx.fillRect(L/2-1,-w/2,7,w);ctx.fillStyle='#55565e';ctx.fillRect(L/2+1,-w/2+1,3,w-2);
  ctx.fillStyle='#1b1b1f';for(const y of[-w/2+4,w/2-7])ctx.fillRect(L/2-7,y,8,3);
  ctx.restore()}
function drawHazard(h){
  if(h.k==='oil'){ctx.fillStyle='rgba(10,10,14,.85)';ctx.beginPath();ctx.ellipse(h.x,h.y,38,26,h.a,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(170,90,255,.35)';ctx.beginPath();ctx.ellipse(h.x-8,h.y-5,16,8,h.a+0.6,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(90,255,200,.25)';ctx.beginPath();ctx.ellipse(h.x+10,h.y+4,10,5,h.a,0,Math.PI*2);ctx.fill()}
  else if(h.k==='spikes'){ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.a+Math.PI/2);ctx.fillStyle='#2b2b2b';ctx.fillRect(-52,-5,104,10);
    ctx.fillStyle='#d9d9d9';for(let i=-48;i<48;i+=8){ctx.beginPath();ctx.moveTo(i,-5);ctx.lineTo(i+4,-13);ctx.lineTo(i+8,-5);ctx.fill();ctx.beginPath();ctx.moveTo(i,5);ctx.lineTo(i+4,13);ctx.lineTo(i+8,5);ctx.fill()}
    ctx.fillStyle='#ff2d55';ctx.fillRect(-56,-6,5,12);ctx.fillRect(51,-6,5,12);ctx.restore()}}
function drawSmoke(h){
  for(let i=0;i<14;i++){const a=i*0.45+h.id,r=60+((i*37)%110)+Math.sin(frame*0.02+i)*10;ctx.fillStyle=i%2?'rgba(205,205,210,.55)':'rgba(170,170,180,.5)';circ(h.x+Math.cos(a)*r*0.8,h.y+Math.sin(a)*r*0.8,70+(i%4)*12)}
  ctx.fillStyle='rgba(220,220,225,.7)';circ(h.x,h.y,90)}
function drawCrate(c){
  const b=Math.sin(frame*0.09+c.id)*3,a=frame*0.03+c.id;
  ctx.fillStyle='rgba(255,255,255,.18)';circ(c.x,c.y,30+b);
  ctx.save();ctx.translate(c.x,c.y-b);ctx.rotate(Math.sin(a)*0.3);
  const g=ctx.createLinearGradient(-16,-16,16,16);g.addColorStop(0,'#ff4fa3');g.addColorStop(0.5,'#ffd166');g.addColorStop(1,'#7ff6ff');
  ctx.fillStyle=g;rr(-16,-16,32,32,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2.5;rr(-16,-16,32,32,7);ctx.stroke();
  ctx.fillStyle='#14002e';ctx.font='22px Bungee,Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',0,2);ctx.restore()}
function drawTag(c,name,col){
  ctx.font='700 13px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';
  const w=ctx.measureText(name).width+12;ctx.fillStyle='rgba(10,5,30,.7)';rr(c.x-w/2,c.y-46,w,18,6);ctx.fill();
  ctx.fillStyle=col;ctx.fillText(name,c.x,c.y-30);
  if(c.hasLoot){ctx.fillStyle='#ffd60a';ctx.font='16px Bungee,sans-serif';ctx.fillText('$',c.x+w/2+8,c.y-29)}
}
function render(){
  if(camMode&&mode==='play'&&myCar){
    if(gl3Init()){gl3Show(true);try{render3GL()}catch(e){console.warn(e)}ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,VW,VH);hudTags3();if(camMode===2)fpGauges()}
    else render3D();
    drawHUD();if(mapOpen)drawBigMap();if(showBoard)drawBoard();return}
  if(GL3.ok&&GL3.canvas.style.display!=='none')gl3Show(false);
  const night=nightLevel(),sun=sunsetLevel();
  const sx=(R()-.5)*cam.shake*PREFS.shake,sy=(R()-.5)*cam.shake*PREFS.shake;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,VW,VH);
  const z=cam.z;ctx.setTransform(DPR*z,0,0,DPR*z,DPR*(VW/2-(cam.x+sx)*z),DPR*(VH/2-(cam.y+sy)*z));
  const x0=cam.x-VW/2/z-80,y0=cam.y-VH/2/z-80,x1=cam.x+VW/2/z+80,y1=cam.y+VH/2/z+80;
  const inView=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
  drawGround(x0,y0,x1,y1);
  ctx.lineWidth=4;ctx.lineCap='round';for(const s of skids){if(s.life<=0||!inView(s.a.x,s.a.y,0))continue;ctx.strokeStyle=`rgba(20,20,22,${Math.min(0.4,s.life/900*0.4)})`;ctx.beginPath();ctx.moveTo(s.a.x,s.a.y);ctx.lineTo(s.b.x,s.b.y);ctx.stroke()}
  if(mode==='play'){
    if(inView(JAIL.x,JAIL.y,200))drawJail();
    if(G){if(inView(G.zone.x,G.zone.y,300))drawZone(G.zone);for(const l of G.loot)if(inView(l.x,l.y,60))drawLoot(l);
      for(const h of G.hz)if(h.k!=='smoke'&&inView(h.x,h.y,80))drawHazard(h);
      for(const c of G.crates)if(inView(c.x,c.y,60))drawCrate(c)}
  }
  if(mode==='play'&&myCar)drawCodes(inView);
  drawFun(inView);
  for(const p of peds)if(inView(p.x,p.y,20))drawPed(p);
  for(const c of cars)if(inView(c.x,c.y,40))drawCar(c);
  // other players
  for(const c of rcars){if(!inView(c.x,c.y,60))continue;ctx.globalAlpha=c.ghost?0.5:1;drawCar(c);if(c.team==='cop'||(c.st&&c.st.ram))drawRam(c);ctx.globalAlpha=1}
  if(myCar&&mode==='play'){
    if(Date.now()%400<200||ghostLocalUntil<nowS())ctx.globalAlpha=ghostLocalUntil>nowS()?0.55:1;
    drawCar(myCar);if((me.team==='cop'||myCar.st.ram)&&!(myCar.z>0))drawRam(myCar);ctx.globalAlpha=1;
    if(spinT>0||slowT>0||empT>0){ctx.strokeStyle=empT>0?'#7ff6ff':slowT>0?'#ff6b6b':'#ffd166';ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.lineDashOffset=frame;ctx.beginPath();ctx.arc(myCar.x,myCar.y,40,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
    if(me.loot){ctx.fillStyle='#ffd60a';ctx.font='20px Bungee,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',myCar.x,myCar.y-34)}
  }
  if(G)for(const h of G.hz)if(h.k==='smoke'&&inView(h.x,h.y,260))drawSmoke(h);
  for(const f of flashes){f.t-=1;f.r+=(f.max-f.r)*0.18;ctx.globalAlpha=Math.max(0,f.t/40);ctx.strokeStyle=f.col;ctx.lineWidth=8;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}flashes=flashes.filter(f=>f.t>0);
  for(const p of parts){if(p.kind==='smoke'){if(FX.low)continue;const a=p.life/p.max;ctx.globalAlpha=a*0.5;ctx.fillStyle=p.col;circ(p.x,p.y,p.r);continue}const a=p.life/p.max;ctx.globalAlpha=a;ctx.fillStyle=p.col;circ(p.x,p.y,p.kind==='fire'?p.r*(0.5+a*0.5):p.r)}ctx.globalAlpha=1;
  const vis=buildings.filter(b=>b.x+b.w>x0-250&&b.x<x1+250&&b.y+b.h>y0-250&&b.y<y1+250);
  drawBuildingShadows(vis);
  vis.sort((a,b)=>hyp(b.x+b.w/2-cam.x,b.y+b.h/2-cam.y)-hyp(a.x+a.w/2-cam.x,a.y+a.h/2-cam.y));
  for(const b of vis)drawBuilding(b,night);
  {const bx0=clamp(Math.floor(x0/T/10),0,NB-1),bx1=clamp(Math.floor(x1/T/10),0,NB-1),by0=clamp(Math.floor(y0/T/10),0,NB-1),by1=clamp(Math.floor(y1/T/10),0,NB-1);
    for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++)for(const t of treeB[by*NB+bx])if(inView(t.x,t.y,40))drawTree(t)}
  // name tags above the roofs so you can always find people
  if(typeof drawLandmarks==='function')drawLandmarks(x0,y0,x1,y1,night);
  for(const c of rcars){if(!PREFS.names||!inView(c.x,c.y,60))continue;if(me.team==='cop'&&c.team==='rob'&&inSmoke(c))continue;const under=me.team==='rob'&&c.m===11&&hyp(c.x-myCar.x,c.y-myCar.y)>450;const nm=under?'???':nameOf(c.pid)+(c.jailed?' (jail)':'');drawTag(c,nm,under?'#ddd':c.team==='cop'?'#9cc8ff':'#ff9fd0')}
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
  if(TH.col.snow&&!FX.low&&PREFS.weather){ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<110;i++){const sx=((i*97.3+frame*(0.6+i%5*0.15)+cam.x*0.3)%(VW+40)+VW+40)%(VW+40)-20,sy=((i*57.1+frame*(1.2+i%3*0.4)-cam.y*0.3)%(VH+40)+VH+40)%(VH+40)-20;circ(sx,sy,1.2+i%3)}}
  if(mode==='play'){drawHUD();if(mapOpen)drawBigMap();if(showBoard)drawBoard()}
}

// ---------------- what each team can see on the map ----------------
function visibleOnMap(c){
  if(c.team===me.team)return true;
  if(c.team==='rob'&&inSmoke(c))return false;
  if(me.team==='cop'&&radarUntil>nowS())return true;
  if(cheatOn('reveal'))return true;
  const d=myCar?hyp(c.x-myCar.x,c.y-myCar.y):1e9;
  if(me.team==='cop')return c.hasLoot||d<TUNE.revealR;    // loot carriers glow on every cop's radar
  if(c.m===11)return d<450;                                // undercover cops stay off radar until close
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
  const mph=myCar?Math.round(Math.abs(myCar.spd)*9*(PREFS.units==='kmh'?1.609:1)):0;
  ctx.font=`${sm?18:24}px Bungee,sans-serif`;ctx.fillStyle='#fff';ctx.fillText(mph+(PREFS.units==='kmh'?' KM/H':' MPH'),VW-16,sm?52:60);
  {const bw=sm?120:170,bx=VW-16-bw,by=sm?78:92;ctx.fillStyle='rgba(10,5,30,.7)';rr(bx,by,bw,14,7);ctx.fill();
    ctx.fillStyle=boostLock?'#ff7070':boosting?'#ffffff':'#7ff6ff';if(boost>0.01){rr(bx+2,by+2,(bw-4)*boost,10,5);ctx.fill()}
    ctx.fillStyle='#fff';ctx.font='700 11px Inter,sans-serif';ctx.textAlign='right';ctx.fillText(isTouch?'BOOST':'BOOST [SHIFT]',VW-16,by+18)}
  if(me.loot){ctx.textAlign='right';ctx.font=`${sm?16:20}px Bungee,sans-serif`;ctx.fillStyle='#ffd60a';ctx.fillText('CARRYING $'+me.loot.toLocaleString(),VW-16,sm?112:130)}
  // power-up slot
  {const bw=sm?120:170,bh=sm?34:40,bx=VW-16-bw,by=sm?134:158;ctx.fillStyle='rgba(10,5,30,.7)';rr(bx,by,bw,bh,9);ctx.fill();
    const it=myItem&&ITEMS[myItem];ctx.strokeStyle=it?it.col:'rgba(255,255,255,.2)';ctx.lineWidth=2;rr(bx,by,bw,bh,9);ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(it){ctx.fillStyle=it.col;ctx.font=`${sm?13:16}px Bungee,sans-serif`;ctx.fillText(it.n,bx+bw/2,by+bh/2-(sm?0:5));if(!sm){ctx.fillStyle='#ddd';ctx.font='600 10px Inter,sans-serif';ctx.fillText(isTouch?'tap ITEM':'press E',bx+bw/2,by+bh-8)}}
    else{ctx.fillStyle='#8a7fa8';ctx.font='600 11px Inter,sans-serif';ctx.fillText('drive through a ? crate',bx+bw/2,by+bh/2)}
    let ty=by+bh+16;ctx.textAlign='right';ctx.font='700 11px Inter,sans-serif';
    if(myCar&&myCar.terr<1){ctx.fillStyle='#ffd166';ctx.fillText('OFF-ROAD '+Math.round((myCar.terr-1)*100)+'%',VW-16,ty);ty+=15}
    if(nitroT>0){ctx.fillStyle='#ff9f1c';ctx.fillText('NITRO',VW-16,ty);ty+=15}
    if(slowT>0){ctx.fillStyle='#ff6b6b';ctx.fillText('FLAT TIRES '+slowT.toFixed(1)+'s',VW-16,ty);ty+=15}
    if(empT>0){ctx.fillStyle='#7ff6ff';ctx.fillText('EMP '+empT.toFixed(1)+'s',VW-16,ty);ty+=15}
    {const on=CHEAT_LIST.filter(c=>cheatOn(c[0])).map(c=>c[2]);if(on.length){ctx.fillStyle='#ffb020';ctx.fillText('ADMIN: '+on.join(' · '),VW-16,ty);ty+=15}}
    if(radarUntil>nowS()){ctx.fillStyle='#5dff8f';ctx.fillText('RADAR '+Math.ceil(radarUntil-nowS())+'s',VW-16,ty);ty+=15}
    if(myCar&&myCar.st&&myCar.st.combo){ctx.fillStyle='#ffd166';ctx.font='600 10px Inter,sans-serif';ctx.fillText('★ '+myCar.st.combo,VW-16,ty)}}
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
  if(G){for(const c of G.crates){const[a,b]=toMM(c.x,c.y);ctx.fillStyle='#fff';ctx.fillRect(a-2.5,b-2.5,5,5)}
    edge(G.zone.x,G.zone.y,'#5dff8f',6);edge(JAIL.x,JAIL.y,'#4da3ff',5);if(me.team==='rob')for(const l of G.loot){const[a,b]=toMM(l.x,l.y);ctx.fillStyle='#ffd60a';ctx.fillRect(a-3,b-3,6,6)}}
  for(const c of rcars){if(!visibleOnMap(c))continue;const col=c.team==='cop'?((frame>>3)%2?'#2d7dff':'#ff2d55'):(c.hasLoot?'#ffd60a':'#ff4fa3');const[a,b]=toMM(c.x,c.y);if(c.team===me.team||c.hasLoot)edge(c.x,c.y,col,4);else{ctx.fillStyle=col;circ(a,b,3.5)}}
  ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(mmX+mmSize/2,mmY+mmSize/2,mmSize/2,0,Math.PI*2);ctx.stroke();
  if(myCar){const[a,b]=toMM(myCar.x,myCar.y);ctx.save();ctx.translate(a,b);ctx.rotate(myCar.a);ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-5);ctx.lineTo(-2,0);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
  // arrow to the objective
  const ob=objective();
  if(ob&&myCar&&camMode){const rel=Math.atan2(ob.y-myCar.y,ob.x-myCar.x)-C3.yaw-Math.PI/2,dist=Math.round(hyp(ob.x-myCar.x,ob.y-myCar.y)/T*4),ex=VW/2,ey=sm?120:132;
    ctx.save();ctx.translate(ex,ey);ctx.rotate(rel);ctx.fillStyle=ob.col;ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(13,10);ctx.lineTo(0,4);ctx.lineTo(-13,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.fillStyle=ob.col;ctx.font='700 11px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(ob.label+' '+dist+'m',ex,ey+22)}
  else if(ob&&myCar){const z=cam.z,sx2=VW/2+(ob.x-cam.x)*z,sy2=VH/2+(ob.y-cam.y)*z;const dist=Math.round(hyp(ob.x-myCar.x,ob.y-myCar.y)/T*4);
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
    btn(B.boost,'BOOST','#7ff6ff',boosting);if(myItem)btn(B.item,'ITEM',ITEMS[myItem].col,false);btn(B.brake,'DRIFT','#ffd166',tbtn.brake!==false);btn(B.map,'MAP','#7ff6ff',mapOpen);btn(B.board,'TAB','#fff',showBoard)}
  else if(frame<60*20){ctx.globalAlpha=Math.min(1,(60*20-frame)/60);ctx.textAlign='center';ctx.textBaseline='bottom';ctx.font='600 13px Inter,sans-serif';ctx.fillStyle='rgba(255,255,255,.9)';ctx.shadowBlur=4;
    if(PREFS.hints)['WASD drive · SHIFT boost · SPACE drift · E use power-up','V camera · N city map · TAB scoreboard · H horn · M mute'].forEach((t,i)=>ctx.fillText(t,VW/2,(camMode===2?VH*0.8:VH-16)-(1-i)*18));ctx.shadowBlur=0;ctx.globalAlpha=1}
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
  ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#fff';ctx.font='15px Bungee,sans-serif';ctx.fillText(TH.name.toUpperCase(),VW/2,Math.max(4,oy-24));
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
function toMenu(msg){leaveNet();if(typeof closeAdmin==='function'){closeAdmin();setTimeout(adminButtons,0)}if(typeof showPage==='function'&&$('pgPlay').style.display!=='block')showPage(msg?'pgPlay':'pgMain');mode='menu';myCar=null;player.car=null;G=null;roster=[];remote.clear();rcars=[];hideAll();$('menu').style.display='flex';if(msg)menuError(msg);else menuStatus('')}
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
  const ensureOpt=(id,v,l)=>{const el=$(id);if(el.options&&![...el.options].some(o=>o.value===String(v))){const o=document.createElement('option');o.value=String(v);o.textContent=l;el.appendChild(o)}el.value=String(v)};
  ensureOpt('lenSel',settings.len,Math.round(settings.len/60)+' minutes');ensureOpt('botSel',settings.bots,String(settings.bots));adminButtons();$('mapSel').value=String(settings.map||0);$('mapSel').disabled=!host;
  $('mapName').textContent=TH.name+' · '+TH.sub;
  $('lobTitle').textContent=NET.offline?'PRACTICE':String(settings.name||'')+(settings.pub?' · PUBLIC':' · PRIVATE');$('visSel').value=String(settings.pub?1:0);
  $('joinCop').disabled=NET.offline;$('joinCop').classList.toggle('on',me.team==='cop');$('joinRob').classList.toggle('on',me.team==='rob');
  renderGarage();
  if(host){const ok=hostCanStart();$('start').disabled=!ok;$('startHint').textContent=ok?'':'Need at least 1 robber and 1 cop (an AI cop counts).'}
  else $('startHint').textContent='';
}
// ---------------- lobby garage ----------------
const STAT_NAMES={spd:'SPEED',acc:'ACCEL',hnd:'HANDLING',wgt:'WEIGHT',bst:'BOOST'};
let gPrevCar=null;
function sendKits(){saveKits();if(NET.isHost){const p=HS&&HS.players.get('H');if(p){p.kits=me.kits;rebuildRoster()}}else sendHost({t:'kits',kits:me.kits});renderGarage()}
function renderGarage(){
  const team=me.team==='cop'?'cop':'rob',kit=me.kits[team]=kitClean(me.kits[team],team),G0=GARAGE[team];
  const B=G0.bodies[kit.b],Wh=WHEELS[kit.w],Kt=KITS[team][kit.k],st=kitStats(kit,team);
  $('gTitle').textContent=team==='cop'?'YOUR CRUISER':'YOUR GETAWAY RIDE';$('gTitle').style.color=team==='cop'?'#9cc8ff':'#ff9fd0';
  const star=it=>it&&it.secret?'★ ':'';
  $('gB').textContent=star(B)+B.n;$('gW').textContent=star(Wh)+Wh.n;$('gK').textContent=star(Kt)+Kt.n;$('gL').textContent=LIVERIES[kit.l];$('gG').textContent=GLOW_NAMES[kit.g];
  $('gCombo').textContent=st.combo?'★ TUNED: '+st.combo:st.secret?'★ SECRET BUILD':'';
  $('gCols').innerHTML=G0.cols.map((c,i)=>PAINT_CODES[c]?(me.unlocks.has(PAINT_CODES[c])?`<i data-c="${i}" class="${i===kit.c?'on':''}" title="${c}" style="background:${PAINT_SWATCH[c]}"></i>`:''):`<i data-c="${i}" class="${i===kit.c?'on':''}" style="background:${c}"></i>`).join('');
  $('gStats').innerHTML=STATS.map(k=>`<span>${STAT_NAMES[k]}</span><div class="gbar"><div style="width:${Math.min(100,st[k]*10)}%;${st[k]>10?'background:linear-gradient(90deg,#ffd166,#ff9f1c)':''}"></div></div>`).join('');
  const tuned=COMBOS.filter(c=>c.team===team).map(c=>`${G0.bodies[c.b].n} + ${WHEELS[c.w].n} + ${KITS[team][c.k].n}`);
  const hint=tuned.find(t=>t.startsWith(B.n+' '));
  const perks=[st.ram?'Plows through traffic':'',st.off?'No sand/grass slowdown':'',st.ice?'Grips on ice':'',st.sand?'Faster on sand':''].filter(Boolean).join(' · ');
  $('gDesc').innerHTML=`${esc(B.d)}. ${esc(Wh.d)}. ${esc(Kt.d)}.`+(perks?`<br><em>${esc(perks)}</em>`:'')+(st.combo?'':hint?`<br><em>Tuned combo for this body: ${esc(hint)}</em>`:'');
  gPrevCar=makeTeamCar(team,me.id||'me',0,0,0,kit);
  const n=[...me.unlocks].filter(k=>SECRETS[k]).length;$('secretCount').textContent=n?n+'/'+Object.keys(SECRETS).length:'';
}
function stepPart(g,d){const team=me.team==='cop'?'cop':'rob',k=me.kits[team],L=partLists(team)[g];const n=L.length;
  let v=k[g];for(let i=0;i<n;i++){v=(v+d+n)%n;if(isOpen(L[v]))break}k[g]=v;sendKits()}
function trySecret(){const msg=$('secretMsg');
  if($('secretIn').value.trim().toLowerCase()==='@dm1n'){setAdmin(true);$('secretIn').value='';msg.textContent='ADMIN ACCESS GRANTED';msg.style.color='#ffb020';tone(440,0.1,'square',0.05);setTimeout(()=>tone(220,0.25,'sawtooth',0.05),100);openAdmin();return}
  const c=unlockCode($('secretIn').value);
  if(!c){msg.textContent='Nothing happens.';msg.style.color='#8a7fa8';return}
  const team=me.team==='cop'?'cop':'rob',L=partLists(team);
  for(const g of['b','w','k','c']){const i=L[g].findIndex(it=>it&&it.secret===c);if(i>=0)me.kits[team][g]=i}
  msg.textContent='Unlocked '+SECRETS[c]+'!';msg.style.color='#ffd166';$('secretIn').value='';tone(880,0.1,'square',0.05);setTimeout(()=>tone(1320,0.15,'square',0.05),90);sendKits()}
function drawGaragePreview(){
  if(mode!=='lobby'||!gPrevCar)return;const cvP=$('gPrev');if(!cvP||!cvP.getContext)return;const g=cvP.getContext('2d');if(!g)return;
  const old=ctx;ctx=g;try{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cvP.width,cvP.height);g.translate(cvP.width/2,cvP.height/2);g.scale(2.3,2.3);
    gPrevCar.a=-0.35+Math.sin(frame*0.02)*0.25;gPrevCar.x=0;gPrevCar.y=0;drawCar(gPrevCar);if(gPrevCar.cop)drawRam(gPrevCar)}finally{ctx=old}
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
  $('hostBtn').onclick=()=>{initAudio();readName();closeBrowser();settings.name=($('roomName').value||'').trim()||(me.name+"'s lobby");menuStatus('Opening a room…');hostRoom(false)};
  $('joinBtn').onclick=()=>{initAudio();readName();closeBrowser();joinRoom($('joinCode').value)};
  $('soloBtn').onclick=()=>{initAudio();readName();closeBrowser();hostRoom(true)};
  $('playBtn').onclick=()=>{initAudio();showPage('pgPlay')};$('setBtn').onclick=()=>showPage('pgSet');$('playBack').onclick=$('setBack').onclick=()=>showPage('pgMain');
  $('howBtn').onclick=()=>{const b=$('howBox');b.style.display=b.style.display==='block'?'none':'block'};
  $('lobRefresh').onclick=()=>openBrowser();
  const pubUI=()=>{$('pubBtn').className='segb'+(settings.pub?' on':'');$('privBtn').className='segb'+(settings.pub?'':' on')};
  $('pubBtn').onclick=()=>{settings.pub=1;pubUI()};$('privBtn').onclick=()=>{settings.pub=0;pubUI()};pubUI();
  $('visSel').onchange=e=>{if(NET.isHost&&HS){hostSettings('pub',+e.target.value);if(!+e.target.value)annSend({k:'gone',c:NET.code,v:VERSION})}};
  // settings page
  const setUI=()=>{$('sVol').value=PREFS.vol;$('sVolV').textContent=PREFS.vol+'%';$('sZoom').value=PREFS.zoom;$('sZoomV').textContent=PREFS.zoom+'%';$('sGfx').value=PREFS.gfx;$('sUnits').value=PREFS.units;$('sShake').value=String(PREFS.shake);$('sNames').value=String(PREFS.names);$('sSnow').value=String(PREFS.weather);$('sHints').value=String(PREFS.hints)};
  const bind=(id,key,num)=>{$(id).addEventListener(id==='sVol'||id==='sZoom'?'input':'change',e=>{PREFS[key]=num?+e.target.value:e.target.value;savePrefs();setUI();if(key==='vol'){initAudio();tone(660,0.08,'square',0.05)}})};
  bind('sVol','vol',1);bind('sZoom','zoom',1);bind('sGfx','gfx');bind('sUnits','units');bind('sShake','shake',1);bind('sNames','names',1);bind('sSnow','weather',1);bind('sHints','hints',1);setUI();applyPrefs();
  $('roomName').placeholder=(($('name').value||'').trim()||'Player')+"'s lobby";$('name').addEventListener('input',()=>{$('roomName').placeholder=(($('name').value||'').trim()||'Player')+"'s lobby"});
  if(q){showPage('pgPlay')}
  $('joinCode').addEventListener('keydown',e=>{if(e.key==='Enter')$('joinBtn').click()});
  $('joinCop').onclick=()=>{if(NET.isHost)hostSetTeam('cop');else sendHost({t:'team',team:'cop'})};
  $('joinRob').onclick=()=>{if(NET.isHost)hostSetTeam('rob');else sendHost({t:'team',team:'rob'})};
  $('lenSel').onchange=e=>hostSettings('len',+e.target.value);
  $('botSel').onchange=e=>hostSettings('bots',+e.target.value);
  $('mapSel').innerHTML=MAPS.map(m=>`<option value="${m.id}">${m.name} (${m.sub})</option>`).join('');
  $('mapSel').onchange=e=>{const v=+e.target.value;if(NET.isHost&&HS&&HS.phase!=='play'){HS.settings.map=v;loadMap(v);hostSettings('map',v)}};
  $('shuffle').onclick=()=>hostShuffle();
  $('start').onclick=()=>hostStart();
  $('leave').onclick=()=>toMenu('');
  $('invite').onclick=()=>{const framed=(()=>{try{return window.top!==window.self}catch(e){return true}})();
    const url=framed?'Join my Palm Coast Heat game! Room code: '+NET.code:location.origin+location.pathname+'?room='+NET.code;const label=framed?'Copy room code':'Copy invite link';const done=()=>{$('invite').textContent=framed?'Code copied!':'Link copied!';setTimeout(()=>$('invite').textContent=label,1600)};
    const fail=()=>{$('invite').textContent=framed?'Room code: '+NET.code:url;setTimeout(()=>$('invite').textContent=label,6000)};try{navigator.clipboard.writeText(url).then(done,fail)}catch(e){fail()}};
  try{if(window.top!==window.self)$('invite').textContent='Copy room code'}catch(e){$('invite').textContent='Copy room code'}
  $('again').onclick=()=>hostBackToLobby();
  for(const b of document.querySelectorAll?document.querySelectorAll('.gbtn'):[])b.onclick=()=>stepPart(b.dataset.g,+b.dataset.d);
  $('secretToggle').onclick=()=>{const p=$('secretPanel');p.style.display=p.style.display==='flex'?'none':'flex';$('secretMsg').textContent=''};
  $('secretGo').onclick=()=>trySecret();$('secretIn').addEventListener('keydown',e=>{if(e.key==='Enter')trySecret()});
  $('gCols').addEventListener('click',e=>{const c=e.target&&e.target.dataset&&e.target.dataset.c;if(c===undefined)return;me.kits[me.team==='cop'?'cop':'rob'].c=+c;sendKits()});
  $('endLeave').onclick=()=>toMenu('');
  initAdmin();
}

// =====================================================================
//  ADMIN PANEL  (type @dm1n in the lobby code box)
//  Server settings and host tools only work for the host. Cheats work in
//  practice, for the host, and for everyone when the host allows it.
// =====================================================================
let adminOn=false;try{adminOn=localStorage.getItem('pch_admin')==='1'}catch(e){}
const CH={};
const CHEAT_LIST=[['god','God mode','GOD','Robbers can never be cuffed'],['inf','Infinite boost','∞BOOST','Boost never runs out'],['speed','Super speed','SPEED','+60% top speed'],
  ['noclip','No-clip','NOCLIP','Drive through buildings and water'],['giant','Giant car','GIANT','Your car is 1.7x bigger and heavier'],['moon','Moon jump','MOON','Ramps send you way higher'],
  ['rainbow','Rainbow paint','RGB','Prism paint on whatever you drive'],['reveal','See everyone','REVEAL','Every player shows on your map']];
const isAdmin=()=>adminOn;
function setAdmin(v){adminOn=!!v;try{localStorage.setItem('pch_admin',v?'1':'0')}catch(e){}adminButtons()}
function canCheat(){return NET.offline||NET.isHost||!!sv('cheats')}
function cheatOn(k){return adminOn&&!!CH[k]&&canCheat()}
function hostReady(){return NET.isHost&&HS&&HS.phase==='play'}
let admTab='server';
function adminButtons(){const b=$('adminBtn');if(b)b.style.display=adminOn?'':'none';const f=$('admFab');if(f)f.style.display=adminOn&&mode==='play'?'block':'none';const cb=$('camBtn');if(cb)cb.style.display=mode==='play'?'block':'none'}
function openAdmin(){if(!adminOn)return;$('admin').style.display='flex';renderAdmin()}
function closeAdmin(){$('admin').style.display='none'}
function toggleAdmin(){if($('admin').style.display==='flex')closeAdmin();else openAdmin()}
function admNote(t,c){const n=$('admNote');if(n){n.textContent=t;n.style.color=c||'#ffd166'}}
// ---- the host owns the server; clients ask it for god mode and items ----
function hostCheat(p,d,trusted){if(!p||!HS)return;if(!trusted&&!sv('cheats'))return;
  if(d.k==='god'){p.god=!!d.on;if(p.god)HS.meters[p.id]=0}
  if(d.k==='item'&&ITEMS[d.item]&&HS.phase==='play'){p.item=String(d.item);hostEvent({k:'item',id:p.id,item:p.item})}}
function askCheat(d){if(NET.isHost){const p=HS&&HS.players.get('H');hostCheat(p,d,true)}else sendHost({t:'cheat',...d})}
// ---- things that happen every frame while cheats are on ----
function adminTick(dt){
  if(!myCar)return;
  const gk=cheatOn('giant')?1.7:1;if((myCar.gk||1)!==gk){const r=gk/(myCar.gk||1);myCar.L*=r;myCar.Wd*=r;myCar.mass*=r;myCar.gk=gk}
  myCar.noclip=cheatOn('noclip');
  if(myCar.prism0===undefined)myCar.prism0=!!myCar.prism;myCar.prism=cheatOn('rainbow')||myCar.prism0;
  const god=cheatOn('god');if(god)ghostLocalUntil=Math.max(ghostLocalUntil,nowS()+0.3);
  if(god!==!!CH._sentGod&&mode==='play'){CH._sentGod=god;askCheat({k:'god',on:god})}
  // tank turret swings toward the nearest player on the other team
  if(myCar.st&&myCar.st.tank){let best=null,bd=900;for(const o of rcars){if(o.team===me.team)continue;const d=hyp(o.x-myCar.x,o.y-myCar.y);if(d<bd){bd=d;best=o}}
    const want=best?Math.atan2(best.y-myCar.y,best.x-myCar.x):myCar.a;if(myCar.turret===undefined)myCar.turret=myCar.a;myCar.turret+=angDiff(myCar.turret,want)*Math.min(1,0.12*dt);
    if(myCar.flash>0)myCar.flash-=dt}
}
function shockwave(){if(!myCar||mode!=='play')return;let n=0;
  for(const c of cars){if(c.z>0||c.vz)continue;const dx=c.x-myCar.x,dy=c.y-myCar.y,d=hyp(dx,dy);if(d<700&&d>1){const k=1-d/700,sp=10+k*16;launchCar(c,{vx:dx/d*sp,vy:dy/d*sp,mass:1.6},sp,dx/d,dy/d);n++}}
  for(let i=0;i<40;i++){const a=i/40*6.283;part(myCar.x+Math.cos(a)*30,myCar.y+Math.sin(a)*30,Math.cos(a)*9,Math.sin(a)*9,40,10,'#ffd166','smoke')}
  cam.shake+=16;noise(0.8,0.6,250);big('SHOCKWAVE',n+' cars sent flying','#ffb020')}
let tankCd=0;
function tankFire(){if(!myCar||mode!=='play'||!myCar.st||!myCar.st.tank||jailedLocal)return;const t=nowS();if(t<tankCd)return;tankCd=t+1.2;
  const a=myCar.turret===undefined?myCar.a:myCar.turret,ca=Math.cos(a),sa=Math.sin(a);myCar.flash=8;
  // the shell travels along the barrel until it hits a wall, then blows up whatever is near the impact
  let hx=myCar.x,hy=myCar.y;for(let d=50;d<1100;d+=16){hx=myCar.x+ca*d;hy=myCar.y+sa*d;if(solid(hx,hy))break;if(cars.some(c=>!(c.z>0)&&hyp(c.x-hx,c.y-hy)<34))break}
  for(let d=50;d<hyp(hx-myCar.x,hy-myCar.y);d+=40)part(myCar.x+ca*d,myCar.y+sa*d,0,0,14,5,'#ffe9a8','smoke');
  for(const c of cars){if(c.z>0||c.vz)continue;const dx=c.x-hx,dy=c.y-hy,d=hyp(dx,dy);if(d<170){const sp=14+(1-d/170)*12,nx=d>1?dx/d:ca,ny=d>1?dy/d:sa;launchCar(c,{vx:nx*sp,vy:ny*sp,mass:2},sp,nx,ny)}}
  sparks(hx,hy,30);for(let i=0;i<14;i++)part(hx,hy,(R()-.5)*7,(R()-.5)*7,50+R()*30,10+R()*10,R()<0.5?'#ff9f1c':'#555','smoke');
  myCar.vx-=ca*3;myCar.vy-=sa*3;cam.shake+=12;noise(0.9,0.5,180)}
// ---- teleports and spawns ----
function tpTo(p,label){if(!myCar||mode!=='play')return admNote('Start a match first.');if(!canCheat())return admNote('The host has cheats off.','#ff9a9a');
  myCar.x=p.x;myCar.y=p.y;myCar.vx=myCar.vy=myCar.spd=0;myCar.z=0;myCar.vz=0;cam.x=p.x;cam.y=p.y;admNote('Teleported to '+label)}
function tpSpots(){const L=[['Hideout',HIDEOUT],['Jail',JAIL],['Police HQ',PDS[0]&&{x:PDS[0].x,y:PDS[0].y+1.2*T}],['Drop-off',G&&G.zone],['Map center',{x:W*T/2,y:H*T/2}]];
  if(GAS[0])L.push(['Gas station',GAS[0]]);for(const p of POI.slice(0,10))L.push([p.name,p]);return L.filter(l=>l[1])}
function spawnAhead(d){const a=myCar.a;return{x:myCar.x+Math.cos(a)*d,y:myCar.y+Math.sin(a)*d,a}}
const ADMIN_ACTIONS={
  ramp:{n:'Ramp ahead',cheat:1,f(){const p=spawnAhead(300);RAMPS.push({x:p.x,y:p.y,a:p.a,w:120,l:90,pow:1.6});admNote('Ramp placed (only you see it)')}},
  traffic:{n:'Traffic surge',cheat:1,f(){for(let i=0;i<14;i++)spawnCiv();admNote('Here comes rush hour')}},
  shock:{n:'Shockwave (G)',cheat:1,f(){shockwave()}},
  crate:{n:'Crate ahead',host:1,f(){const p=roadNear(spawnAhead(220).x,spawnAhead(220).y);HS.crates.push({id:++HS.crateId,x:p.x,y:p.y});admNote('Power-up crate dropped')}},
  loot:{n:'Loot bag ahead',host:1,f(){const p=roadNear(spawnAhead(240).x,spawnAhead(240).y);HS.loot.push({id:++HS.lootId,x:p.x,y:p.y,v:Math.round(2000*sv('loot')/50)*50});admNote('Loot bag dropped')}},
  bot:{n:'AI cop ahead',host:1,f(){if(HS.bots.length>=20)return admNote('Already 20 AI cops.');const p=roadNear(spawnAhead(320).x,spawnAhead(320).y);makeBot(p);HS.settings.bots=HS.bots.length;rebuildRoster();admNote('AI cop spawned ('+HS.bots.length+'/20)')}},
  zone:{n:'Move drop-off',host:1,f(){moveZone(false);admNote('Drop-off moved')}},
  freeze:{n:'Freeze AI cops',host:1,f(){HS.freeze=!HS.freeze;admNote(HS.freeze?'AI cops frozen':'AI cops unfrozen')}},
  bust:{n:'Bust all robbers',host:1,f(){let n=0;for(const r of HS.players.values())if(r.team==='rob'&&!(r.jailUntil>HS.clock)&&!r.god){HS.meters[r.id]=0;r.jailUntil=HS.clock+sv('jail');r.busts++;r.loot=0;hostEvent({k:'bust',rob:r.id,cop:(HS.bots[0]||{id:'H'}).id,lost:0});n++}rebuildRoster();admNote(n+' robbers sent to jail')}},
  free:{n:'Free everyone',host:1,f(){const ids=[];for(const r of HS.players.values())if(r.jailUntil>HS.clock){r.jailUntil=0;r.ghostUntil=HS.clock+sv('prot');ids.push(r.id)}if(ids.length)hostEvent({k:'free',ids,by:null});admNote(ids.length+' freed')}},
  cash:{n:'+$1,000 bank',host:1,f(){HS.bank+=1000;admNote('Bank: $'+HS.bank.toLocaleString())}},
  time:{n:'+1 minute',host:1,f(){HS.time+=60;admNote('Added a minute')}},
  end:{n:'End round now',host:1,f(){HS.time=0.05;closeAdmin()}}};
function runAction(k){const A=ADMIN_ACTIONS[k];if(!A)return;
  if(A.host&&!hostReady())return admNote(NET.isHost?'Start a match first.':'Only the host can do that.','#ff9a9a');
  if(A.cheat&&(!myCar||mode!=='play'))return admNote('Start a match first.');
  if(A.cheat&&!canCheat())return admNote('The host has cheats off.','#ff9a9a');
  A.f();tone(990,0.06,'square',0.04)}
// ---- military garage ----
function milIndex(team,code){return GARAGE[team].bodies.findIndex(b=>b.secret===code)}
function equipBody(i){const team=me.team==='cop'?'cop':'rob';me.kits[team].b=i;sendKits();
  if(mode==='play'&&myCar&&(canCheat())){const x=myCar.x,y=myCar.y,a=myCar.a;myCar=makeTeamCar(me.team,me.id,x,y,a,me.kits[me.team]);player.car=myCar;admNote('Swapped to '+GARAGE[team].bodies[i].n+(NET.isHost||NET.offline?'':' (others see it next round unless cheats are on)'))}
  else admNote('Equipped '+GARAGE[team].bodies[i].n)}
// ---- the panel ----
const SRV_ROWS=[
  ['bots','AI cops',[...Array(21).keys()].map(n=>[n,n?String(n):'None'])],
  ['botSkill','AI cop skill',[[0.7,'Rookie'],[0.86,'Normal'],[1,'Veteran'],[1.15,'SWAT']]],
  ['len','Match length',[[120,'2 min'],[240,'4 min'],[360,'6 min'],[600,'10 min'],[900,'15 min'],[1800,'30 min']]],
  ['goal','Money goal',[[0.5,'Half'],[1,'Normal'],[1.5,'1.5x'],[2,'Double'],[3,'Triple']]],
  ['loot','Loot value',[[0.5,'0.5x'],[1,'Normal'],[2,'2x'],[5,'5x']]],
  ['arrest','Arrest speed',[[0.5,'Slow'],[1,'Normal'],[2,'Fast'],[4,'Instant-ish']]],
  ['jail','Jail time',[[5,'5 s'],[10,'10 s'],[20,'20 s'],[40,'40 s'],[60,'60 s']]],
  ['zoneT','Drop-off moves',[[60,'Every 1 min'],[120,'Every 2 min'],[240,'Every 4 min'],[99999,'Never']]],
  ['crates','Power-up crates',[[0,'Off'],[0.5,'Few'],[1,'Normal'],[2,'Lots']]],
  ['regen','Boost recharge',[[0.5,'Slow'],[1,'Normal'],[2,'Fast'],[4,'Very fast']]],
  ['copSpd','Cop top speed',[[0.8,'80%'],[1,'100%'],[1.2,'120%'],[1.5,'150%']]],
  ['robSpd','Robber top speed',[[0.8,'80%'],[1,'100%'],[1.2,'120%'],[1.5,'150%']]],
  ['traffic','Traffic',[[0,'None'],[0.5,'Light'],[1,'Normal'],[2,'Rush hour'],[3,'Gridlock']]],
  ['peds','Pedestrians',[[0,'None'],[1,'Normal'],[2,'Crowded']]],
  ['tod','Time of day',[['cycle','Day/night cycle'],['day','Always day'],['sunset','Golden hour'],['night','Always night']]],
  ['grav','Ramp gravity',[[1,'Earth'],[0.6,'Low'],[0.3,'Moon']]],
  ['cheats','Player cheats',[[0,'Host only'],[1,'Everyone']]]];
const SPAWN_ROWS=[
  ['rsp','Robber spawn',[['hideout','Hideout'],['random','Random street'],['center','Map center']]],
  ['csp','Cop spawn',[['station','Police station'],['random','Random street'],['center','Map center']]],
  ['prot','Spawn protection',[[0,'Off'],[2,'2 s'],[4,'4 s'],[8,'8 s'],[15,'15 s']]]];
function selRow([k,label,opts]){const o=(NET.isHost&&HS)?HS.settings:settings;const val=o[k]===undefined?SRV_DEF[k]:o[k];
  return `<div class="arow"><span>${label}</span><select data-k="${k}" ${NET.isHost?'':'disabled'}>${opts.map(([v,l])=>`<option value="${v}"${String(v)===String(val)?' selected':''}>${l}</option>`).join('')}</select></div>`}
function actBtn(k){const A=ADMIN_ACTIONS[k];const on=k==='freeze'&&HS&&HS.freeze;return `<button class="abtn${A.host?' h':''}${on?' on':''}" data-a="${k}">${A.n}</button>`}
function renderAdmin(){if($('admin').style.display!=='flex')return;
  document.querySelectorAll('#admTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===admTab));
  const hostTxt=NET.isHost?'':'<div class="ainfo">Only the host can change these. You are seeing the host\'s settings.</div>';
  let h='';
  if(admTab==='server')h=hostTxt+'<div class="agrid">'+SRV_ROWS.map(selRow).join('')+'</div><div class="ainfo">Changes apply live, even mid-match. AI cops go up to 20.</div>';
  if(admTab==='spawn')h=hostTxt+'<div class="agrid">'+SPAWN_ROWS.map(selRow).join('')+'</div>'+
    '<div class="ahead">TELEPORT</div><div class="abtns">'+tpSpots().map((s,i)=>`<button class="abtn" data-tp="${i}">${esc(s[0])}</button>`).join('')+`<button class="abtn" data-tp="r">Random street</button></div>`+
    '<div class="ahead">SPAWN</div><div class="abtns">'+['crate','loot','bot','ramp','traffic','zone'].map(actBtn).join('')+'</div>';
  if(admTab==='cheats')h=(canCheat()?'':'<div class="ainfo" style="color:#ff9a9a">The host has player cheats off. Toggles do nothing until they turn them on.</div>')+
    '<div class="abtns">'+CHEAT_LIST.map(c=>`<button class="abtn tog${CH[c[0]]?' on':''}" data-c="${c[0]}" title="${c[3]}">${c[1]}</button>`).join('')+'</div>'+
    '<div class="ahead">GIVE ITEM</div><div class="abtns">'+Object.keys(ITEMS).map(k=>`<button class="abtn" data-i="${k}" style="color:${ITEMS[k].col}">${ITEMS[k].n}</button>`).join('')+'</div>'+
    '<div class="ahead">CHAOS</div><div class="abtns">'+['shock','freeze','bust','free','cash','time','end'].map(actBtn).join('')+'</div>'+
    '<div class="ainfo">Hotkeys: ` or F2 opens this panel · G shockwave · F fires the tank cannon. Orange buttons are host only.</div>';
  if(admTab==='garage'){const team=me.team==='cop'?'cop':'rob';
    h='<div class="ahead">SECRET MILITARY</div><div class="mil">'+MIL_BODIES.map(b=>{const i=milIndex(team,b.secret),has=me.unlocks.has(b.secret),cur=me.kits[team].b===i;
      return `<div class="milc${cur?' on':''}"><b>${b.n}</b><small>${esc(b.d)}</small><div class="milst">SPD ${b.spd} · ACC ${b.acc} · HND ${b.hnd} · WGT ${b.wgt} · BST ${b.bst}</div>
        <button class="abtn" data-mil="${b.secret}">${has?(cur?'Driving it':'Drive it'):'Unlock + drive'}</button></div>`}).join('')+'</div>'+
      '<div class="ahead">CODES</div><div class="abtns"><button class="abtn" data-x="unlockall">Unlock all 30 codes</button><button class="abtn" data-x="lockall">Re-lock codes</button><button class="abtn" data-x="logout">Turn off admin</button></div>'+
      '<div class="ainfo">Military rides work on either team. In a match they swap in right away for you; online, others see the new ride next round unless the host allows cheats.</div>'}
  $('admBody').innerHTML=h+'<div id="admNote" class="ainfo"></div>'}
function initAdmin(){
  $('camBtn').onclick=e=>{cycleCam();e.target.blur()};
  $('adminBtn').onclick=()=>openAdmin();$('admFab').onclick=()=>toggleAdmin();$('admClose').onclick=()=>closeAdmin();
  $('admin').addEventListener('click',e=>{if(e.target.id==='admin')closeAdmin()});
  $('admTabs').addEventListener('click',e=>{const t=e.target.dataset&&e.target.dataset.t;if(t){admTab=t;renderAdmin()}});
  $('admBody').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.k;if(!k||!NET.isHost||!HS)return;const raw=e.target.value,v=isNaN(+raw)?raw:+raw;
    if(k==='len'&&HS.phase==='play')HS.time=Math.max(5,HS.time+(v-HS.settings.len));hostSettings(k,v);admNote('Saved: '+e.target.parentNode.firstChild.textContent,'#9fffbf');if(mode==='lobby')renderLobby()});
  $('admBody').addEventListener('click',e=>{const d=e.target.dataset;if(!d)return;
    if(d.a)runAction(d.a);
    if(d.tp!==undefined){if(d.tp==='r')tpTo(randRoad(),'a random street');else{const s=tpSpots()[+d.tp];if(s)tpTo(roadNear(s[1].x,s[1].y),s[0])}}
    if(d.c){CH[d.c]=!CH[d.c];if(d.c==='god'&&!CH.god&&mode==='play'){CH._sentGod=false;askCheat({k:'god',on:false})}admNote(CHEAT_LIST.find(c=>c[0]===d.c)[1]+(CH[d.c]?' ON':' off'))}
    if(d.i){if(mode!=='play')admNote('Start a match first.');else if(!canCheat())admNote('The host has cheats off.','#ff9a9a');else{askCheat({k:'item',item:d.i});admNote('Item granted')}}
    if(d.mil){const team=me.team==='cop'?'cop':'rob';me.unlocks.add(d.mil);try{localStorage.setItem('pch_unlocks',JSON.stringify([...me.unlocks]))}catch(er){}equipBody(milIndex(team,d.mil));if(mode==='lobby')renderGarage()}
    if(d.x==='unlockall'){for(const k in SECRETS)me.unlocks.add(k);try{localStorage.setItem('pch_unlocks',JSON.stringify([...me.unlocks]))}catch(er){}if(mode==='lobby')renderGarage();admNote('All 30 codes unlocked')}
    if(d.x==='lockall'){me.unlocks.clear();try{localStorage.setItem('pch_unlocks','[]')}catch(er){}for(const t of['rob','cop'])me.kits[t]=kitDefault(t);sendKits();admNote('Codes locked again')}
    if(d.x==='logout'){for(const k in CH)CH[k]=false;setAdmin(false);closeAdmin()}
    if(d.a||d.c||d.mil||d.x)setTimeout(renderAdmin,0)});
  adminButtons()}
// =====================================================================
//  3D CAMERAS  (V cycles: top-down -> chase cam -> first person)
//  Software 3D on the same 2D canvas, built from the top-down art so both
//  views match: the ground is the real 2D map (cached in chunks and drawn
//  in perspective strips, "Mode 7" style), roofs, cars, props and trees are
//  the 2D sprites mapped onto extruded boxes and billboards.
// =====================================================================
const CAM_NAMES=['TOP-DOWN','CHASE CAM','FIRST PERSON'];
const C3={yaw:0,ok:false};
let FOGK='',E3x=0,E3y=0,E3z=0,Cy=1,Sy=0,Cp=1,Sp=0,FOC=500,HX=0,HY=0,FOG0=900,FOG1=1800,FOGC=[150,200,240],TANH=1;
const NEAR=6,P_A=new Float64Array(96),P_B=new Float64Array(96),W3=new Float64Array(96);
function cycleCam(){camMode=(camMode+1)%3;PREFS.cam=camMode;savePrefs();C3.ok=false;say(CAM_NAMES[camMode]+'  (V to switch)','#9fd8ff')}
// ---- colors: parse once, then cache every shade/fog combo as a string ----
const HEXC=new Map(),COLC=new Map();
function rgbOf(h){let v=HEXC.get(h);if(v)return v;
  if(typeof h==='string'&&h[0]==='#'&&(h.length===7||h.length===4)){const x=h.length===4?h.slice(1).split('').map(c=>c+c).join(''):h.slice(1);v=[parseInt(x.slice(0,2),16),parseInt(x.slice(2,4),16),parseInt(x.slice(4,6),16)]}
  else{const m=typeof h==='string'&&h.match(/\d+(\.\d+)?/g);v=m&&m.length>=3&&h.startsWith('rgb')?[+m[0],+m[1],+m[2]]:[136,136,136]}
  HEXC.set(h,v);return v}
const fogK=d=>clamp((d-FOG0)/(FOG1-FOG0),0,1);
function fcol(h,sh,depth){const f=Math.round(fogK(depth)*12),s=Math.round(sh*20);const key=h+'|'+s+'|'+f+'|'+FOGK;
  let c=COLC.get(key);if(c)return c;const[r,g,b]=rgbOf(h),k=s/20,ff=f/12;
  const sc=v=>k>=0?v+(255-v)*k:v*(1+k);const mix=(v,fg)=>Math.round(clamp(sc(v),0,255)*(1-ff)+fg*ff);
  c=`rgb(${mix(r,FOGC[0])},${mix(g,FOGC[1])},${mix(b,FOGC[2])})`;if(COLC.size>6000)COLC.clear();COLC.set(key,c);return c}
// ---- projection ----
function toCam(x,y,z,o,i){const dx=x-E3x,dy=y-E3y,dz=z-E3z,f=dx*Cy+dy*Sy;o[i]=-dx*Sy+dy*Cy;o[i+1]=f*Sp+dz*Cp;o[i+2]=f*Cp-dz*Sp}
function depthOf(x,y,z){const dx=x-E3x,dy=y-E3y;return(dx*Cy+dy*Sy)*Cp-(z-E3z)*Sp}
function proj(x,y,z){const dx=x-E3x,dy=y-E3y,dz=z-E3z,f=dx*Cy+dy*Sy,d=f*Cp-dz*Sp;if(d<NEAR)return null;return[HX+(-dx*Sy+dy*Cy)*FOC/d,HY-(f*Sp+dz*Cp)*FOC/d,d]}
function fillPoly(n,col){let k=0,anyIn=false;for(let i=0;i<n;i++){toCam(W3[i*3],W3[i*3+1],W3[i*3+2],P_A,i*3);if(P_A[i*3+2]>NEAR)anyIn=true}if(!anyIn)return;
  for(let i=0;i<n;i++){const a=i*3,b=((i+1)%n)*3,da=P_A[a+2],db=P_A[b+2];
    if(da>NEAR){P_B[k++]=P_A[a];P_B[k++]=P_A[a+1];P_B[k++]=da}
    if((da>NEAR)!==(db>NEAR)){const t=(NEAR-da)/(db-da);P_B[k++]=P_A[a]+(P_A[b]-P_A[a])*t;P_B[k++]=P_A[a+1]+(P_A[b+1]-P_A[a+1])*t;P_B[k++]=NEAR}}
  const m=k/3;if(m<3)return;let minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;ctx.beginPath();
  for(let i=0;i<m;i++){const d=P_B[i*3+2],sx=HX+P_B[i*3]*FOC/d,sy=HY-P_B[i*3+1]*FOC/d;if(sx<minx)minx=sx;if(sx>maxx)maxx=sx;if(sy<miny)miny=sy;if(sy>maxy)maxy=sy;if(i)ctx.lineTo(sx,sy);else ctx.moveTo(sx,sy)}
  if(maxx<0||minx>VW||maxy<0||miny>VH)return;ctx.fillStyle=col;ctx.fill()}
function quad3(ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz,col){W3[0]=ax;W3[1]=ay;W3[2]=az;W3[3]=bx;W3[4]=by;W3[5]=bz;W3[6]=cx;W3[7]=cy;W3[8]=cz;W3[9]=dx;W3[10]=dy;W3[11]=dz;fillPoly(4,col)}
// ---- textures: affine triangles on a subdivided grid (good enough perspective) ----
function texTri(img,s0x,s0y,s1x,s1y,s2x,s2y,d0x,d0y,d1x,d1y,d2x,d2y){
  // grow the clip triangle a hair so neighbouring triangles don't leave seams
  const cx=(d0x+d1x+d2x)/3,cy=(d0y+d1y+d2y)/3,gr=(x,y)=>{const dx=x-cx,dy=y-cy,l=Math.hypot(dx,dy)||1;return[x+dx/l*0.7,y+dy/l*0.7]};
  const[a0,b0]=gr(d0x,d0y),[a1,b1]=gr(d1x,d1y),[a2,b2]=gr(d2x,d2y);
  const den=(s1x-s0x)*(s2y-s0y)-(s2x-s0x)*(s1y-s0y);if(Math.abs(den)<1e-6)return;
  const m11=((d1x-d0x)*(s2y-s0y)-(d2x-d0x)*(s1y-s0y))/den,m12=((d2x-d0x)*(s1x-s0x)-(d1x-d0x)*(s2x-s0x))/den,
        m21=((d1y-d0y)*(s2y-s0y)-(d2y-d0y)*(s1y-s0y))/den,m22=((d2y-d0y)*(s1x-s0x)-(d1y-d0y)*(s2x-s0x))/den;
  const e=d0x-m11*s0x-m12*s0y,f=d0y-m21*s0x-m22*s0y;
  ctx.save();ctx.beginPath();ctx.moveTo(a0,b0);ctx.lineTo(a1,b1);ctx.lineTo(a2,b2);ctx.closePath();ctx.clip();
  ctx.setTransform(DPR*m11,DPR*m21,DPR*m12,DPR*m22,DPR*e,DPR*f);ctx.drawImage(img,0,0);ctx.restore()}
// a flat rectangle (center, angle, size, height) textured with img, split n x n
const GP=[];
function texRect(img,cx,cy,a,len,wid,z,n,fogD){const ca=Math.cos(a),sa=Math.sin(a),iw=img.width,ih=img.height;let any=false;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=(i/n-0.5)*len,v=(j/n-0.5)*wid;GP[j*(n+1)+i]=proj(cx+u*ca-v*sa,cy+u*sa+v*ca,z);if(GP[j*(n+1)+i])any=true}
  if(!any)return;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p00=GP[j*(n+1)+i],p10=GP[j*(n+1)+i+1],p01=GP[(j+1)*(n+1)+i],p11=GP[(j+1)*(n+1)+i+1];if(!p00||!p10||!p01||!p11)continue;
    const minx=Math.min(p00[0],p10[0],p01[0],p11[0]),maxx=Math.max(p00[0],p10[0],p01[0],p11[0]),miny=Math.min(p00[1],p10[1],p01[1],p11[1]),maxy=Math.max(p00[1],p10[1],p01[1],p11[1]);
    if(maxx<0||minx>VW||maxy<0||miny>VH)continue;
    const sx0=i/n*iw,sx1=(i+1)/n*iw,sy0=j/n*ih,sy1=(j+1)/n*ih;
    texTri(img,sx0,sy0,sx1,sy0,sx0,sy1,p00[0],p00[1],p10[0],p10[1],p01[0],p01[1]);
    texTri(img,sx1,sy0,sx1,sy1,sx0,sy1,p10[0],p10[1],p11[0],p11[1],p01[0],p01[1])}
  // fade into the fog like everything else
  const fk=fogK(fogD);if(fk>0.02){ctx.globalAlpha=fk;const hl=len/2,hw=wid/2;quad3(cx+hl*ca+hw*sa,cy+hl*sa-hw*ca,z,cx+hl*ca-hw*sa,cy+hl*sa+hw*ca,z,cx-hl*ca-hw*sa,cy-hl*sa+hw*ca,z,cx-hl*ca+hw*sa,cy-hl*sa-hw*ca,z,`rgb(${FOGK})`);ctx.globalAlpha=1}}
// render a top-down sprite into its own canvas (draw is called with ctx swapped and the origin at the center)
function makeSprite(w,h,S,draw){const c=document.createElement('canvas');c.width=Math.max(2,Math.ceil(w*S));c.height=Math.max(2,Math.ceil(h*S));const g=c.getContext('2d');
  const old=ctx;ctx=g;try{g.setTransform(S,0,0,S,c.width/2,c.height/2);draw()}catch(e){}finally{ctx=old}return c}
// ---- boxes ----
const BX=new Float64Array(8),BY=new Float64Array(8);
function box3(cx,cy,a,len,wid,z0,z1,col,depth,opt){const ca=Math.cos(a),sa=Math.sin(a),hl=len/2,hw=wid/2;
  const c=[[hl,-hw],[hl,hw],[-hl,hw],[-hl,-hw]];for(let i=0;i<4;i++){BX[i]=cx+c[i][0]*ca-c[i][1]*sa;BY[i]=cy+c[i][0]*sa+c[i][1]*ca}
  for(let i=0;i<4;i++){const j=(i+1)%4,mx=(BX[i]+BX[j])/2,my=(BY[i]+BY[j])/2,nx=mx-cx,ny=my-cy;if(nx*(E3x-mx)+ny*(E3y-my)<=0)continue;
    const lit=(nx*-0.6+ny*0.8)/Math.max(1,hyp(nx,ny));const sideCol=opt&&opt.cols?opt.cols[(i&1)]:col;const sh=opt&&opt.cols?0:-0.2+lit*0.14;
    quad3(BX[i],BY[i],z0,BX[j],BY[j],z0,BX[j],BY[j],z1,BX[i],BY[i],z1,fcol(sideCol,sh,depth));
    if(opt&&opt.floors&&depth<1300)floorLines(BX[i],BY[i],BX[j],BY[j],z0,z1,opt.floors,depth)}
  if(E3z>z1&&!(opt&&opt.noRoof)){W3[0]=BX[0];W3[1]=BY[0];W3[2]=z1;W3[3]=BX[1];W3[4]=BY[1];W3[5]=z1;W3[6]=BX[2];W3[7]=BY[2];W3[8]=z1;W3[9]=BX[3];W3[10]=BY[3];W3[11]=z1;fillPoly(4,fcol(opt&&opt.roof||col,opt&&opt.roofSh!==undefined?opt.roofSh:0.06,depth))}}
// the same floor lines the 2D buildings show, lit up at night
function floorLines(ax,ay,bx,by,z0,z1,floors,depth){const n=Math.min(floors,16),night=nightLevel();const L=hyp(bx-ax,by-ay);if(L<20)return;
  const ux=(bx-ax)/L,uy=(by-ay)/L,i0=4,i1=L-4;
  const col=night>0.3?'#ffe28c':'#000000',sh=night>0.3?0:0;ctx.globalAlpha=night>0.3?0.3+night*0.45:0.18;
  for(let f=1;f<=n;f++){const zc=z0+(z1-z0)*f/(n+1);quad3(ax+ux*i0,ay+uy*i0,zc-1.2,ax+ux*i1,ay+uy*i1,zc-1.2,ax+ux*i1,ay+uy*i1,zc+1.2,ax+ux*i0,ay+uy*i0,zc+1.2,fcol(col,sh,depth))}
  ctx.globalAlpha=1}
// ---- ground: the 2D map cached per 10x10-tile block, at two sharpness levels ----
const BLK=10*T,GND={near:{S:1.6,R:1,cache:new Map(),max:10,cv:null,bx:-99,by:-99,have:new Set()},far:{S:0.32,R:4,cache:new Map(),max:140,cv:null,bx:-99,by:-99,have:new Set()},map:-1};
function chunkCanvas(L,bx,by){const k=bx+','+by;let c=L.cache.get(k);if(c){L.cache.delete(k);L.cache.set(k,c);return c}return null}
function renderChunk(L,bx,by){const S=L.S,c=document.createElement('canvas');c.width=c.height=Math.ceil(BLK*S);const g=c.getContext('2d');
  const x0=bx*BLK,y0=by*BLK,x1=x0+BLK,y1=y0+BLK;const old=ctx,ox=cam.x,oy=cam.y;ctx=g;
  try{g.setTransform(S,0,0,S,-x0*S,-y0*S);drawGround(x0,y0,x1,y1);cam.x=(x0+x1)/2;cam.y=(y0+y1)/2;
    if(typeof drawLandmarks==='function')drawLandmarks(x0,y0,x1,y1,0);
    if(mode==='play'&&JAIL.x>x0-200&&JAIL.x<x1+200&&JAIL.y>y0-200&&JAIL.y<y1+200)drawJail()}catch(e){}finally{ctx=old;cam.x=ox;cam.y=oy}
  L.cache.set(bx+','+by,c);if(L.cache.size>L.max)L.cache.delete(L.cache.keys().next().value);return c}
function groundUpdate(budget){const wantS=FX.low?1:1.6;if(GND.near.S!==wantS){GND.near.S=wantS;GND.near.cv=null;GND.near.cache.clear();GND.near.bx=-99}
  if(GND.map!==TH.id){for(const L of[GND.near,GND.far]){L.cache.clear();L.have.clear();L.bx=-99}GND.map=TH.id}
  const cbx=Math.floor(E3x/BLK),cby=Math.floor(E3y/BLK);
  for(const L of[GND.near,GND.far]){const n=2*L.R+1,size=Math.ceil(BLK*L.S)*n;
    if(!L.cv){L.cv=document.createElement('canvas');L.cv.width=L.cv.height=size}
    const g=L.cv.getContext('2d');
    if(L.bx!==cbx-L.R||L.by!==cby-L.R){L.bx=cbx-L.R;L.by=cby-L.R;L.have.clear();g.setTransform(1,0,0,1,0,0);g.fillStyle=TH.col.sw;g.fillRect(0,0,size,size)}
    // nearest missing blocks first
    const todo=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const bx=L.bx+i,by=L.by+j;if(L.have.has(bx+','+by))continue;todo.push([Math.abs(bx-cbx)+Math.abs(by-cby),bx,by,i,j])}
    todo.sort((a,b)=>a[0]-b[0]);
    for(const[,bx,by,i,j]of todo){let c=chunkCanvas(L,bx,by);if(!c){if(bx<0||by<0||bx>=NB||by>=NB){c=null}else{if(budget<=0)continue;budget-=L===GND.near?2:1;c=renderChunk(L,bx,by)}}
      const cs=Math.ceil(BLK*L.S);g.setTransform(1,0,0,1,0,0);if(c)g.drawImage(c,i*cs,j*cs);else{g.fillStyle=TH.col.bg;g.fillRect(i*cs,j*cs,cs,cs)}L.have.add(bx+','+by)}}}
// draw the ground plane in thin horizontal strips; each strip is an exact affine slice of the perspective
function drawGround3D(hy){const nearCs=Math.ceil(BLK*GND.near.S),farCs=Math.ceil(BLK*GND.far.S);
  let y=Math.max(0,Math.floor(hy)+1);
  while(y<VH){const off=y-hy,h=off<30||FX.low?(FX.low?3:1):2,yc=y+h/2;
    const u=(HY-yc)/FOC,den=Sp-u*Cp;if(den<=1e-5){y+=h;continue}
    const t=E3z/den,f=t*(Cp+u*Sp);if(f>FOG1*1.1){y+=h;continue}
    const u2=(HY-yc-1)/FOC,t2=E3z/(Sp-u2*Cp),f2=t2*(Cp+u2*Sp);
    const Bx=E3x+f*Cy,By=E3y+f*Sy,k=t/FOC,Ux=-Sy*k,Uy=Cy*k,Vx=(f2-f)*Cy,Vy=(f2-f)*Sy,UU=Ux*Ux+Uy*Uy,VV=Vx*Vx+Vy*Vy;
    if(VV<1e-9){y+=h;continue}
    ctx.save();ctx.beginPath();ctx.rect(0,y,VW,h+0.6);ctx.clip();
    for(const L of(f<1100?[GND.far,GND.near]:[GND.far])){const S=L.S,Ax=L.bx*BLK,Ay=L.by*BLK;
      // atlas pixel p -> world A + p/S -> screen (HX + (w-B).U/|U|^2, yc + (w-B).V/|V|^2)
      const a=Ux/UU/S,c=Uy/UU/S,e=HX+(Ux*(Ax-Bx)+Uy*(Ay-By))/UU,b=Vx/VV/S,d=Vy/VV/S,ff=yc+(Vx*(Ax-Bx)+Vy*(Ay-By))/VV;
      ctx.setTransform(DPR*a,DPR*b,DPR*c,DPR*d,DPR*e,DPR*ff);ctx.drawImage(L.cv,0,0)}
    ctx.restore();y+=h}
  // fog over the far ground
  const rowAt=f=>{const dd=f*Cp+E3z*Sp,up=f*Sp-E3z*Cp;return HY-up*FOC/dd};
  const yFar=rowAt(FOG1),yNear=rowAt(FOG0);if(yNear>yFar){const g=ctx.createLinearGradient(0,yFar,0,yNear);g.addColorStop(0,`rgba(${FOGK},1)`);g.addColorStop(1,`rgba(${FOGK},0)`);ctx.fillStyle=g;ctx.fillRect(0,hy-1,VW,yNear-hy+1)}}
function billboard(x,y,z,w,h,col){const p=proj(x,y,z);if(!p)return null;const s=FOC/p[2];if(p[0]<-w*s||p[0]>VW+w*s)return null;ctx.fillStyle=col;ctx.fillRect(p[0]-w*s/2,p[1]-h*s,w*s,h*s);return p}
function ball(x,y,z,r,col){const p=proj(x,y,z);if(!p)return;const s=FOC/p[2];ctx.fillStyle=col;ctx.beginPath();ctx.arc(p[0],p[1],Math.max(0.5,r*s),0,Math.PI*2);ctx.fill()}
function imgBoard(img,x,y,z,w,h,depth){const p=proj(x,y,z);if(!p)return;const s=FOC/p[2];if(p[0]+w*s<0||p[0]-w*s>VW)return;ctx.globalAlpha=1-fogK(depth)*0.85;ctx.drawImage(img,p[0]-w*s/2,p[1]-h*s,w*s,h*s);ctx.globalAlpha=1}
function disc3(x,y,z,r,col,seg){seg=seg||14;for(let i=0;i<seg;i++){const a=i/seg*6.283;W3[i*3]=x+Math.cos(a)*r;W3[i*3+1]=y+Math.sin(a)*r;W3[i*3+2]=z}fillPoly(seg,col)}
function ring3(x,y,z,r0,r1,col,seg){seg=seg||32;for(let i=0;i<seg;i++){const a0=i/seg*6.283,a1=(i+1)/seg*6.283;quad3(x+Math.cos(a0)*r0,y+Math.sin(a0)*r0,z,x+Math.cos(a1)*r0,y+Math.sin(a1)*r0,z,x+Math.cos(a1)*r1,y+Math.sin(a1)*r1,z,x+Math.cos(a0)*r1,y+Math.sin(a0)*r1,z,col)}}
function carCol(c){if(c.dead)return'#2a2a2a';if(c.prism){const h=(frame*4+c.id*40)%360;return hslHex(h,90,62)}return typeof c.col==='string'&&c.col.length===7?c.col:'#9a9aa8'}
function hslHex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return'#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')}
// ---- sprite caches ----
function carSprite(c){const ram=(c.team==='cop'||c.cop||(c.st&&c.st.ram));const anim=c.prism||c.paint==='frost'||c.paint==='sunset'||c.cop;
  const key=c.m+'|'+c.col+'|'+(c.paint||'')+'|'+(c.wheelK||'')+'|'+(c.dead?1:0)+'|'+(c.hp<30?1:0)+'|'+(ram?1:0)+'|'+(anim?(frame>>3)%8:'')+'|'+(c.turret!==undefined?Math.round((c.turret-c.a)*8):'');
  if(c._sprK===key&&c._spr)return c._spr;const S=3,w=c.L+36,h=c.Wd+20;
  c._spr=makeSprite(w,h,S,()=>{const o=Object.assign(Object.create(Object.getPrototypeOf(c)),c,{x:0,y:0,a:0,z:0,glow:null});drawCar(o);if(ram)drawRam(o)});c._sprK=key;c._sprW=w;c._sprH=h;return c._spr}
const SPR=new Map();
function cachedSprite(key,w,h,S,draw){let s=SPR.get(key);if(s)return s;s=makeSprite(w,h,S,draw);if(SPR.size>400)SPR.clear();SPR.set(key,s);return s}
const roofCache=new Map();
function roofSprite(b){const night=nightLevel()>0.2?1:0,key=night;if(b._roof&&b._roofK===key)return b._roof;
  const S=b.w*b.h>200000?0.7:1.1;b._roof=makeSprite(b.w,b.h,S,()=>{const ox=cam.x,oy=cam.y;cam.x=b.x+b.w/2;cam.y=b.y+b.h/2;ctx.translate(-cam.x,-cam.y);try{drawBuilding(b,night?0.8:0)}finally{cam.x=ox;cam.y=oy}});b._roofK=key;
  roofCache.set(b,1);if(roofCache.size>160){const first=roofCache.keys().next().value;first._roof=null;roofCache.delete(first)}return b._roof}
// ---- per-frame camera ----
function setCam3(){const c=myCar;const L=c.L/56;
  if(!C3.ok){C3.yaw=c.a;C3.ok=true}
  C3.yaw+=angDiff(C3.yaw,c.a)*(camMode===2?0.35:0.09);
  const sp=Math.abs(c.spd);
  if(camMode===1){let back=(190+sp*4)*Math.max(1,L);const full=back;
    for(let k=0.2;k<=1.0001;k+=0.1){const px=c.x-Math.cos(C3.yaw)*back*k,py=c.y-Math.sin(C3.yaw)*back*k,t=tileAt(px,py);if(t===BLD||t===ROCK){back=Math.max(45,back*(k-0.15));break}}
    C3.boom=C3.boom===undefined?back:back<C3.boom?back:C3.boom+(back-C3.boom)*0.06;back=C3.boom;const ht=95*Math.max(1,L)+(c.z||0)*0.6+(full-back)*0.2;E3x=c.x-Math.cos(C3.yaw)*back;E3y=c.y-Math.sin(C3.yaw)*back;E3z=ht;
    const pitch=0.24+(1-back/full)*0.4;Cp=Math.cos(pitch);Sp=Math.sin(pitch);FOC=(VW/2)/Math.tan((66+sp*1.3)*Math.PI/360)}
  else{E3x=c.x-Math.cos(C3.yaw)*c.L*0.08;E3y=c.y-Math.sin(C3.yaw)*c.L*0.08;E3z=24*Math.max(1,L)+(c.z||0);const pitch=0.06;Cp=Math.cos(pitch);Sp=Math.sin(pitch);FOC=(VW/2)/Math.tan((78+sp*1.1)*Math.PI/360)}
  E3x+=(R()-.5)*cam.shake*PREFS.shake*0.5;E3y+=(R()-.5)*cam.shake*PREFS.shake*0.5;
  Cy=Math.cos(C3.yaw);Sy=Math.sin(C3.yaw);HX=VW/2;HY=VH*(camMode===1?0.44:0.48);
  FOG1=(FX.low?22:30)*T;FOG0=FOG1*0.5;TANH=Math.tan(Math.min(1.45,Math.atan(VW/2/FOC)+0.12))}
function skyCols(){const n=nightLevel(),s=sunsetLevel(),snow=!!TH.col.snow;
  const mixc=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
  let top=snow?[120,170,215]:TH.id===3?[80,150,225]:[60,140,230],hor=snow?[220,232,244]:TH.id===3?[238,214,170]:[180,222,250];
  top=mixc(top,[255,140,90],s*0.5);hor=mixc(hor,[255,170,110],s*0.75);top=mixc(top,[6,8,30],n);hor=mixc(hor,[26,22,62],n);return{top,hor}}
// ---- the frame ----
function render3D(){
  setCam3();const night=nightLevel();const sky=skyCols();FOGC=sky.hor;FOGK=FOGC.join();if(HEXC.size>3000)HEXC.clear();
  groundUpdate(C3.warm?3:60);C3.warm=true;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const hy=HY-Math.tan(Math.asin(Sp))*FOC;
  const g=ctx.createLinearGradient(0,0,0,hy);g.addColorStop(0,`rgb(${sky.top})`);g.addColorStop(1,`rgb(${sky.hor})`);ctx.fillStyle=g;ctx.fillRect(0,0,VW,hy+1);
  // distant hills so the horizon isn't a hard line
  ctx.fillStyle=`rgba(${sky.top.map((v,i)=>Math.round(v*0.5+FOGC[i]*0.5))},.55)`;ctx.beginPath();ctx.moveTo(0,hy+1);for(let i=0;i<=40;i++){const a=C3.yaw*3+i*0.45;ctx.lineTo(i/40*VW,hy-8-Math.abs(Math.sin(a)*14+Math.sin(a*2.3)*8))}ctx.lineTo(VW,hy+1);ctx.fill();
  ctx.fillStyle=`rgb(${FOGK})`;ctx.fillRect(0,hy,VW,VH-hy);
  drawGround3D(hy);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const near=(x,y,m)=>{const dx=x-E3x,dy=y-E3y,f=dx*Cy+dy*Sy,r=-dx*Sy+dy*Cy;return f>-m&&f<FOG1+m&&Math.abs(r)<f*TANH+m};
  // skid marks and building shadows lie on the ground
  ctx.globalAlpha=0.3;for(const s of skids){if(s.life<=0||!near(s.a.x,s.a.y,0))continue;quad3(s.a.x-2,s.a.y-2,0.4,s.b.x-2,s.b.y-2,0.4,s.b.x+2,s.b.y+2,0.4,s.a.x+2,s.a.y+2,0.4,'#141416')}ctx.globalAlpha=1;
  ctx.globalAlpha=0.22;for(const b of buildings){if(!near(b.x+b.w/2,b.y+b.h/2,Math.max(b.w,b.h)+200))continue;const o=Math.min(220,b.hgt*0.55),x0=b.x,y0=b.y,x1=b.x+b.w,y1=b.y+b.h;
    W3.set([x1,y0,0.3,x1+o,y0+o*0.6,0.3,x1+o,y1+o*0.6,0.3,x0+o,y1+o*0.6,0.3,x0,y1,0.3,x1,y1,0.3]);fillPoly(6,'#000000')}ctx.globalAlpha=1;
  if(mode==='play'&&G){const zd=depthOf(G.zone.x,G.zone.y,0);ring3(G.zone.x,G.zone.y,1,TUNE.zoneR*0.88,TUNE.zoneR,fcol('#5dff8f',0,zd),36);ctx.globalAlpha=0.18;disc3(G.zone.x,G.zone.y,1,TUNE.zoneR*0.88,'#5dff8f',36);ctx.globalAlpha=1;
    for(const h of G.hz){if(h.k==='smoke'||!near(h.x,h.y,60))continue;const d=depthOf(h.x,h.y,0);const sp=cachedSprite('hz'+h.k,120,120,1.5,()=>{drawHazard(Object.assign({},h,{x:0,y:0}))});texRect(sp,h.x,h.y,0,120,120,1,2,d)}}
  for(const p of PADS){if(!near(p.x,p.y,60))continue;const d=depthOf(p.x,p.y,0);    const ca=Math.cos(p.a),sa=Math.sin(p.a);W3.set([p.x+ca*40,p.y+sa*40,1,p.x-ca*24-sa*28,p.y-sa*24+ca*28,1,p.x-ca*10,p.y-sa*10,1,p.x-ca*24+sa*28,p.y-sa*24-ca*28,1]);fillPoly(4,fcol('#3ff0ff',0.1,d))}
  // underglow
  for(const c of[...rcars,...(camMode===1&&myCar?[myCar]:[])]){if(!c.glow||c.dead||!near(c.x,c.y,60))continue;ctx.globalAlpha=0.35;disc3(c.x,c.y,0.6,c.L*0.75,c.glow.length===7?c.glow:'#ff4fd8',16);ctx.globalAlpha=1}
  // everything that stands up, back to front
  const objs=[];const add=(d,f)=>{if(d>-80&&d<FOG1+200)objs.push([d,f])};
  for(const b of buildings){if(!near(b.x+b.w/2,b.y+b.h/2,Math.max(b.w,b.h)))continue;const px=clamp(E3x,b.x,b.x+b.w),py=clamp(E3y,b.y,b.y+b.h);const d=Math.max(1,hyp(px-E3x,py-E3y));add(d,()=>bld3(b,d))}
  {const RR=16,tcx=Math.floor(E3x/T),tcy=Math.floor(E3y/T);for(let ty=Math.max(0,tcy-RR);ty<=Math.min(H-1,tcy+RR);ty++)for(let tx=Math.max(0,tcx-RR);tx<=Math.min(W-1,tcx+RR);tx++){if(map[ty*W+tx]!==ROCK)continue;
    const x=(tx+.5)*T,y=(ty+.5)*T;if(!near(x,y,T))continue;const h=70+hash2(tx,ty)*90,d=hyp(x-E3x,y-E3y);add(d,()=>box3(x,y,0,T+1,T+1,0,h,shade(TH.col.rock,(hash2(tx,ty)-0.5)*0.25),d,{roof:TH.col.snow&&hash2(tx,ty)>0.3?'#eef3f7':TH.col.rock,roofSh:0.12}))}}
  const bx0=clamp(Math.floor((E3x-FOG1)/T/10),0,NB-1),bx1=clamp(Math.floor((E3x+FOG1)/T/10),0,NB-1),by0=clamp(Math.floor((E3y-FOG1)/T/10),0,NB-1),by1=clamp(Math.floor((E3y+FOG1)/T/10),0,NB-1);
  for(let by=by0;by<=by1;by++)for(let bx=bx0;bx<=bx1;bx++){for(const t of treeB[by*NB+bx]){if(!near(t.x,t.y,40))continue;const d=depthOf(t.x,t.y,0);add(d,()=>tree3(t,d))}
    for(const p of propB[by*NB+bx]){if(p.dead>0||!near(p.x,p.y,30))continue;const d=depthOf(p.x,p.y,0);add(d,()=>{const sp=cachedSprite('prop'+p.kind+TH.id,46,46,2.5,()=>drawProp(Object.assign({},p,{x:0,y:0,z:0,a:0})));
      const zz=p.z||0,ht=p.kind==='barrier'||p.kind==='tire'?10:p.kind==='cone'||p.kind==='snowman'||p.kind==='cactus'||p.kind==='mailbox'?22:16;box3(p.x,p.y,p.a||0,22,22,zz,zz+ht,PROP_COL[p.kind]||'#b08150',d,{noRoof:1});texRect(sp,p.x,p.y,p.a||0,46,46,zz+ht,1,d)})}}
  for(const r of RAMPS){if(!near(r.x,r.y,r.l))continue;const d=depthOf(r.x,r.y,0);add(d,()=>ramp3(r,d))}
  for(const an of ANIMALS){if(!near(an.x,an.y,30))continue;const d=depthOf(an.x,an.y,0),b=an.kind==='bear';add(d,()=>{box3(an.x,an.y,an.a,b?40:30,b?20:12,b?8:14,b?30:28,b?'#3b2a1a':'#9c6b3f',d);box3(an.x+Math.cos(an.a)*(b?20:16),an.y+Math.sin(an.a)*(b?20:16),an.a,b?14:10,b?12:9,b?18:24,b?32:34,b?'#3b2a1a':'#9c6b3f',d)})}
  for(const p of peds){if(!near(p.x,p.y,20))continue;const d=depthOf(p.x,p.y,0);add(d,()=>ped3(p,d))}
  const carList=[...cars,...rcars];if(camMode===1&&myCar)carList.push(myCar);
  for(const c of carList){if(!near(c.x,c.y,60))continue;const d=depthOf(c.x,c.y,0);add(d,()=>car3(c,d))}
  if(mode==='play'&&G){for(const l of G.loot){if(!near(l.x,l.y,30))continue;const d=depthOf(l.x,l.y,0);add(d,()=>{const b=6+Math.sin(frame*0.08)*4,sp=cachedSprite('loot',56,56,2.5,()=>drawLoot({x:0,y:0,v:l.v,id:0}));billboard(l.x,l.y,0,3,b,'rgba(0,0,0,.2)');texRect(sp,l.x,l.y,frame*0.02,46,46,b+14,1,d);box3(l.x,l.y,frame*0.02,22,22,b,b+14,'#c9a227',d,{noRoof:1})})}
    for(const c of G.crates){if(!near(c.x,c.y,30))continue;const d=depthOf(c.x,c.y,0);add(d,()=>{const b=8+Math.sin(frame*0.1+c.id)*3,sp=cachedSprite('crate',56,56,2.5,()=>drawCrate({x:0,y:0,id:0}));box3(c.x,c.y,frame*0.03,30,30,b,b+26,'#7b3fc4',d,{noRoof:1});texRect(sp,c.x,c.y,frame*0.03,40,40,b+26,1,d)})}
    for(const h of G.hz)if(h.k==='smoke'&&near(h.x,h.y,200)){const d=depthOf(h.x,h.y,0);add(d,()=>{ctx.globalAlpha=0.5;for(let i=0;i<6;i++)ball(h.x+Math.cos(i*1.1+frame*0.01)*70,h.y+Math.sin(i*1.1+frame*0.01)*70,26+i*6,75,'#d6d8db');ctx.globalAlpha=1})}}
  for(const p of parts){if(!near(p.x,p.y,20))continue;const d=depthOf(p.x,p.y,0);add(d,()=>{ctx.globalAlpha=Math.max(0,p.life/p.max)*(p.kind==='smoke'?0.5:1);ball(p.x,p.y,p.kind==='smoke'?18:10,p.r||3,p.col||'#fff');ctx.globalAlpha=1})}
  objs.sort((a,b)=>b[0]-a[0]);for(const o of objs)o[1]();
  // tall beacons for the things you are driving to
  if(mode==='play'&&G){const ob=objective();const beacons=[[G.zone.x,G.zone.y,'#5dff8f'],[JAIL.x,JAIL.y,'#4da3ff']];if(ob&&!beacons.some(b=>b[0]===ob.x&&b[1]===ob.y))beacons.push([ob.x,ob.y,ob.col]);
    for(const[x,y,col]of beacons){const p0=proj(x,y,0),p1=proj(x,y,1100);if(!p0||!p1)continue;const w=Math.max(3,22*FOC/p0[2]);const gg=ctx.createLinearGradient(0,p0[1],0,p1[1]);gg.addColorStop(0,col);gg.addColorStop(1,'rgba(255,255,255,0)');
      ctx.globalAlpha=0.35;ctx.fillStyle=gg;ctx.beginPath();ctx.moveTo(p0[0]-w,p0[1]);ctx.lineTo(p0[0]+w,p0[1]);ctx.lineTo(p1[0]+w*0.3,p1[1]);ctx.lineTo(p1[0]-w*0.3,p1[1]);ctx.fill();ctx.globalAlpha=1}}
  if(PREFS.names)for(const c of rcars){if(me.team==='cop'&&c.team==='rob'&&inSmoke(c))continue;const p=proj(c.x,c.y,48);if(!p||p[2]>1600)continue;
    const under=me.team==='rob'&&c.m===11&&myCar&&hyp(c.x-myCar.x,c.y-myCar.y)>450;const nm=under?'???':nameOf(c.pid)+(c.jailed?' (jail)':'');if(!nm)continue;
    ctx.font='700 12px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='rgba(0,0,0,.55)';const w=ctx.measureText(nm).width+10;ctx.fillRect(p[0]-w/2,p[1]-17,w,16);ctx.fillStyle=under?'#ddd':c.team==='cop'?'#9cc8ff':'#ff9fd0';ctx.fillText(nm,p[0],p[1]-2)}
  const sun=sunsetLevel();if(sun>0){ctx.fillStyle=`rgba(255,110,70,${sun*0.1})`;ctx.fillRect(0,0,VW,VH)}
  if(night>0.02){ctx.fillStyle=`rgba(10,8,40,${night*0.42})`;ctx.fillRect(0,0,VW,VH);ctx.globalCompositeOperation='lighter';const gl=ctx.createRadialGradient(VW/2,VH*0.8,0,VW/2,VH*0.8,VH*0.6);gl.addColorStop(0,`rgba(255,235,180,${0.32*night})`);gl.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gl;ctx.fillRect(0,0,VW,VH);
    if(myCar&&myCar.cop){ctx.fillStyle=(frame>>3)%2?`rgba(255,40,80,${0.1*night})`:`rgba(40,110,255,${0.1*night})`;ctx.fillRect(0,0,VW,VH)}ctx.globalCompositeOperation='source-over'}
  if(TH.col.snow&&PREFS.weather&&!FX.low){ctx.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<140;i++){const z=(i*37%100)/100+0.3,sx=((i*97.3+frame*(0.5+z)*0.6-C3.yaw*600*z)%(VW+40)+VW+40)%(VW+40)-20,sy=((i*53.1+frame*(1.2+z*1.6))%(VH+20)+VH+20)%(VH+20)-10;ctx.fillRect(sx,sy,2.2*z,2.2*z)}}
  if(camMode===2&&myCar)cockpit();
}
const PROP_COL={barrel:'#6b4520',flower:'#9c5a30',cafe:'#c9ccd1',crate:'#8a6238',snowman:'#dfe7ee',iceblock:'#a8d8ef',barrier:'#d9d9d9',oilbarrel:'#962c20',cone:'#d96600',tire:'#111111',cactus:'#3f7030',hay:'#c9a54e',logs:'#5e3e22',bin:'#244a2e',mailbox:'#444444'};
function bld3(b,d){const top=Math.max(30,b.hgt);
  const peaked=b.gable||b.kind==='cabin'||b.kind==='lodge'||b.kind==='church';
  box3(b.x+b.w/2,b.y+b.h/2,0,b.w,b.h,0,top,b.wall,d,{cols:[b.wall,b.wall2],floors:FX.low?0:b.floors,noRoof:1});
  if(E3z<=top&&!peaked)return;
  if(peaked){const along=b.w>=b.h,roof=b.snowy?'#f4f8fb':TH.id===1?'#b5523b':shade(b.col,-0.25),roof2=b.snowy?'#d5dee6':TH.id===1?'#93412e':shade(b.col,-0.4),rh=Math.min(b.w,b.h)*0.38;
    const x0=b.x,y0=b.y,x1=b.x+b.w,y1=b.y+b.h,cx=(x0+x1)/2,cy=(y0+y1)/2;
    if(along){W3.set([x0,y0,top,x1,y0,top,x1,cy,top+rh,x0,cy,top+rh]);fillPoly(4,fcol(roof,0.04,d));W3.set([x0,y1,top,x1,y1,top,x1,cy,top+rh,x0,cy,top+rh]);fillPoly(4,fcol(roof2,0,d));
      W3.set([x0,y0,top,x0,y1,top,x0,cy,top+rh]);fillPoly(3,fcol(b.wall,-0.05,d));W3.set([x1,y0,top,x1,y1,top,x1,cy,top+rh]);fillPoly(3,fcol(b.wall,-0.05,d))}
    else{W3.set([x0,y0,top,x0,y1,top,cx,y1,top+rh,cx,y0,top+rh]);fillPoly(4,fcol(roof,0.04,d));W3.set([x1,y0,top,x1,y1,top,cx,y1,top+rh,cx,y0,top+rh]);fillPoly(4,fcol(roof2,0,d));
      W3.set([x0,y0,top,x1,y0,top,cx,y0,top+rh]);fillPoly(3,fcol(b.wall2,-0.05,d));W3.set([x0,y1,top,x1,y1,top,cx,y1,top+rh]);fillPoly(3,fcol(b.wall2,-0.05,d))}
    if(b.snowy&&!along){}return}
  const n=d<700?4:d<1400?3:2;texRect(roofSprite(b),b.x+b.w/2,b.y+b.h/2,0,b.w,b.h,top,n,d)}
function tree3(t,d){const kind=TH.tree,s=t.s;
  const sp=cachedSprite('tree'+kind+Math.round(s*5)+'|'+(Math.round(t.r)%6)+'|'+(TH.col.snow?1:0),110*s,110*s,1.4,()=>{const ox=cam.x,oy=cam.y;cam.x=0;cam.y=0;try{drawTree({x:0,y:0,s,r:Math.round(t.r)%6})}finally{cam.x=ox;cam.y=oy}});
  const trunk=kind==='palm'?'#8a6a45':kind==='cactus'?'#4f8a3c':'#6b4a2a',th=kind==='palm'?62*s:kind==='cactus'?0:kind==='pine'||kind==='snowpine'?16*s:26*s;
  if(th)billboard(t.x,t.y,0,(kind==='palm'?5:7)*s,th+6,fcol(trunk,-0.05,d));
  // the canopy: the same art as the top-down tree, standing up as a cut-out
  if(kind==='pine'||kind==='snowpine'){for(let i=0;i<3;i++)imgBoard(sp,t.x,t.y,th+i*20*s,(70-i*18)*s,(46-i*8)*s,d)}
  else if(kind==='cactus'){billboard(t.x,t.y,0,10*s,46*s,fcol('#4f8a3c',0,d));billboard(t.x+9*s,t.y,18*s,5*s,16*s,fcol('#5c9a45',0,d));imgBoard(sp,t.x,t.y,40*s,26*s,16*s,d)}
  else imgBoard(sp,t.x,t.y,th-10*s,82*s,62*s,d)}
function ped3(p,d){if(p.dead){disc3(p.x,p.y,0.6,9,fcol(p.shirt||'#e76f51',0,d),6);return}
  const sw=Math.sin((p.t||frame*0.1)*8)*2;billboard(p.x-2,p.y,0,3.5,13+sw,fcol(p.pants||'#2b2d42',0,d));billboard(p.x+2,p.y,0,3.5,13-sw,fcol(p.pants||'#2b2d42',0,d));
  billboard(p.x,p.y,12,10,13,fcol(p.shirt||'#e76f51',0,d));ball(p.x,p.y,29,4.8,fcol(p.skin||'#e0b088',0,d));ball(p.x,p.y,31.5,4,fcol(p.hair||'#3b2a1a',0,d))}
function ramp3(r,d){const ca=Math.cos(r.a),sa=Math.sin(r.a),hl=r.l/2,hw=r.w/2,h=24;const col=r.ski?'#eef4fa':r.dirt?'#8a6a45':'#e9c46a';
  const P=(u,v,z)=>[r.x+u*ca-v*sa,r.y+u*sa+v*ca,z];const a=P(-hl,-hw,0),b=P(-hl,hw,0),c=P(hl,hw,h),e=P(hl,-hw,h),f=P(hl,hw,0),g=P(hl,-hw,0);
  W3.set([...g,...f,...c,...e]);fillPoly(4,fcol(col,-0.35,d));W3.set([...a,...g,...e]);fillPoly(3,fcol(col,-0.2,d));W3.set([...b,...f,...c]);fillPoly(3,fcol(col,-0.2,d));W3.set([...a,...b,...c,...e]);fillPoly(4,fcol(col,0.05,d));
  for(let i=0;i<3;i++){const u0=-hl*0.6+i*hl*0.45;W3.set([...P(u0,-hw*0.45,(u0+hl)/r.l*h+0.5),...P(u0+hl*0.22,0,(u0+hl*0.22+hl)/r.l*h+0.5),...P(u0,hw*0.45,(u0+hl)/r.l*h+0.5),...P(u0+hl*0.1,0,(u0+hl*0.1+hl)/r.l*h+0.5)]);fillPoly(4,fcol('#ff4f2e',0,d))}}
// cars: the 2D sprite on top of an extruded body, like an old-school 3D GTA
function car3(c,d){const m=MODELS[c.m]||{},col=carCol(c),z=c.z||0,L=c.L,Wd=c.Wd,ghost=c===myCar?ghostLocalUntil>nowS():c.ghost;
  if(c.dead&&c.wreck>200)return;if(ghost)ctx.globalAlpha=0.55;
  const ca=Math.cos(c.a),sa=Math.sin(c.a);
  {const sx=c.x+z*0.5,sy=c.y+z*0.8;ctx.globalAlpha*=0.3;W3.set([sx+ca*L/2-sa*Wd/2,sy+sa*L/2+ca*Wd/2,0.8,sx-ca*L/2-sa*Wd/2,sy-sa*L/2+ca*Wd/2,0.8,sx-ca*L/2+sa*Wd/2,sy-sa*L/2-ca*Wd/2,0.8,sx+ca*L/2+sa*Wd/2,sy+sa*L/2-ca*Wd/2,0.8]);fillPoly(4,'#000000');ctx.globalAlpha=ghost?0.55:1}
  const big=m.sp==='tank'||m.sp==='bus'||m.sp==='truck'||m.bus||L>70,hb=big?22:15;
  // wheels peek out under the body
  if(d<900&&!FX.low&&m.sp!=='tank')for(const[u,v]of[[L*0.3,Wd/2-4],[L*0.3,-Wd/2+4],[-L*0.3,Wd/2-4],[-L*0.3,-Wd/2+4]])box3(c.x+u*ca-v*sa,c.y+u*sa+v*ca,c.a,13,9,z,z+9,'#111111',d,{roofSh:0});
  box3(c.x,c.y,c.a,L-2,Wd-2,z+4,z+hb,m.sp==='tank'?'#2a2a2a':shade(col,-0.18),d,{noRoof:1});
  // lights on the ends you can see
  const toEye=(E3x-c.x)*ca+(E3y-c.y)*sa;
  if(toEye<0&&!c.dead){const bx=c.x-ca*(L/2),by=c.y-sa*(L/2),br=c===myCar&&(K('Space')||axes().y>0.3);for(const s2 of[1,-1]){const lx=bx-sa*Wd*0.3*s2,ly=by+ca*Wd*0.3*s2;quad3(lx-sa*4,ly+ca*4,z+8,lx+sa*4,ly-ca*4,z+8,lx+sa*4,ly-ca*4,z+12,lx-sa*4,ly+ca*4,z+12,br?'#ff2a3a':'#b01828')}}
  if(toEye>0&&!c.dead){const fx=c.x+ca*(L/2),fy=c.y+sa*(L/2);for(const s2 of[1,-1]){const lx=fx-sa*Wd*0.3*s2,ly=fy+ca*Wd*0.3*s2;quad3(lx-sa*4,ly+ca*4,z+8,lx+sa*4,ly-ca*4,z+8,lx+sa*4,ly-ca*4,z+12,lx-sa*4,ly+ca*4,z+12,nightLevel()>0.3?'#fff6c8':'#e8e8e0')}}
  const sp=carSprite(c);texRect(sp,c.x,c.y,c.a,c._sprW,c._sprH,z+hb,d<500?3:2,d);
  if(c===myCar&&me.loot){const p=proj(c.x,c.y,z+44);if(p){ctx.fillStyle='#ffd60a';ctx.font='bold 22px Bungee,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',p[0],p[1])}}
  ctx.globalAlpha=1}
function cockpit(){const col=carCol(myCar),dk=shade(col,-0.45),lt=shade(col,0.25),sp=Math.abs(myCar.spd);
  // hood with a highlight and a center crease
  const hg=ctx.createLinearGradient(0,VH*0.78,0,VH);hg.addColorStop(0,lt);hg.addColorStop(0.35,col);hg.addColorStop(1,dk);
  ctx.fillStyle=hg;ctx.beginPath();ctx.moveTo(VW*0.02,VH);ctx.quadraticCurveTo(VW*0.1,VH*0.82,VW*0.32,VH*0.79);ctx.lineTo(VW*0.68,VH*0.79);ctx.quadraticCurveTo(VW*0.9,VH*0.82,VW*0.98,VH);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(VW*0.5,VH*0.79);ctx.lineTo(VW*0.5,VH*0.9);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.ellipse(VW*0.38,VH*0.82,VW*0.09,VH*0.012,0,0,Math.PI*2);ctx.fill();
  // windshield frame, A-pillars, roof liner, mirror
  ctx.fillStyle='#101015';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(VW*0.09,0);ctx.lineTo(VW*0.035,VH*0.86);ctx.lineTo(0,VH*0.9);ctx.fill();ctx.beginPath();ctx.moveTo(VW,0);ctx.lineTo(VW*0.91,0);ctx.lineTo(VW*0.965,VH*0.86);ctx.lineTo(VW,VH*0.9);ctx.fill();
  ctx.fillStyle='#17171d';ctx.fillRect(0,0,VW,VH*0.045);
  // dashboard
  const dg=ctx.createLinearGradient(0,VH*0.88,0,VH);dg.addColorStop(0,'#2a2a33');dg.addColorStop(1,'#0e0e12');ctx.fillStyle=dg;ctx.beginPath();ctx.moveTo(0,VH*0.9);ctx.quadraticCurveTo(VW*0.5,VH*0.86,VW,VH*0.9);ctx.lineTo(VW,VH);ctx.lineTo(0,VH);ctx.fill();
  // gauges: speed and boost
  const gx=VW*0.36,gy=VH*0.985,gr=Math.min(VH*0.09,64);
  for(const[x,val,max,colG,lab]of[[gx,sp,22,'#ff5d5d','MPH'],[VW*0.64,boost,1,'#7ff6ff','BOOST']]){ctx.fillStyle='#08080b';ctx.beginPath();ctx.arc(x,gy,gr,Math.PI,0);ctx.fill();ctx.strokeStyle='#3a3a44';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle=colG;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,gy,gr-8,Math.PI,Math.PI+Math.PI*clamp(val/max,0,1));ctx.stroke();
    const na=Math.PI+Math.PI*clamp(val/max,0,1);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+Math.cos(na)*(gr-12),gy+Math.sin(na)*(gr-12));ctx.stroke();
    ctx.fillStyle='#9a9aa6';ctx.font='700 9px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(lab,x,gy-4)}
  // steering wheel turns with your input
  const ax=axes(),a=(myCar.stIn||ax.x)*1.1;ctx.save();ctx.translate(VW*0.5,VH*1.06);ctx.rotate(a);const R0=Math.min(VH*0.2,150);
  ctx.strokeStyle='#0b0b0f';ctx.lineWidth=Math.max(12,R0*0.16);ctx.beginPath();ctx.arc(0,0,R0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#26262e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,R0+R0*0.06,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
  ctx.fillStyle='#16161c';ctx.fillRect(-R0,-6,R0*2,12);ctx.beginPath();ctx.arc(0,0,R0*0.28,0,Math.PI*2);ctx.fill();ctx.fillStyle=myCar.cop?'#2d7dff':'#ff4fa3';ctx.beginPath();ctx.arc(0,0,R0*0.1,0,Math.PI*2);ctx.fill();ctx.restore();
  if(myCar.cop){ctx.fillStyle=(frame>>3)%2?'rgba(255,40,80,.9)':'rgba(40,110,255,.9)';ctx.fillRect(VW*0.3,VH*0.045,VW*0.12,VH*0.012);ctx.fillStyle=(frame>>3)%2?'rgba(40,110,255,.9)':'rgba(255,40,80,.9)';ctx.fillRect(VW*0.58,VH*0.045,VW*0.12,VH*0.012)}}
// =====================================================================
//  REAL 3D (WebGL via three.js)
//  Chase cam and first person draw a true 3D scene: Kenney CC0 car models
//  (kenney.nl), extruded buildings with windows, 3D trees, mountains, props,
//  landmarks, shadows, sky and fog. The ground is the city map as a texture.
//  If WebGL or three.js isn't available, the older canvas 3D view is used.
// =====================================================================
const GL3={tried:false,ok:false,R:null,scene:null,cam:null,sun:null,hemi:null,models:{},modelInfo:{},loading:false,loaded:false,
  worldKey:'',world:null,chunks:new Map(),cars:new Map(),peds:new Map(),props:new Map(),animals:new Map(),dyn:null,mats:new Map(),geos:{},rampN:-1,skyKey:''};
const GLB_CARS=['sedan','sedan-sports','hatchback-sports','suv','suv-luxury','police','taxi','van','truck','race','race-future','delivery','delivery-flat','ambulance','firetruck','garbage-truck','tractor-shovel','kart-oopi','kart-oobi'];
const GLB_MISC=['tree-large','tree-small','tree','tree-high','planter','fountain-round','cone','box','stall-red','lantern','rock-large'];
// which Kenney model stands in for each of our cars, and which body colors get repainted
const CAR3D=[{g:'sedan'},{g:'sedan-sports'},{g:'van'},{g:'taxi',keep:1},{g:'truck'},{g:'police',keep:1},{p:'moped'},{g:'suv',white:1},{p:'bike'},{g:'delivery',h:0.9},
  {g:'hatchback-sports'},{g:'sedan'},{g:'suv-luxury'},{g:'race-future',h:1.3},{g:'kart-oopi'},{g:'sedan',h:0.9},{g:'delivery-flat'},{g:'tractor-shovel',keep:1},{p:'sled'},{g:'race'},
  {g:'race-future'},{g:'truck',h:1.45},{g:'suv'},{p:'tank'},{g:'suv',h:1.1}];
const PAINT={'sedan':['e86147','e76047'],'sedan-sports':['e6e6ef','e5e5ee'],'hatchback-sports':['5ac487','3fa97b'],'suv':['82879d','808599'],'suv-luxury':['ffcf60','ffbe52'],
  'van':['658ed6','617ecf'],'truck':['3da679','3fa97b'],'race':['e35e49','e45e48'],'race-future':['607acd','627fcf'],'delivery':['5ac487','3fa97b'],'delivery-flat':['5ac487','3fa97b'],'kart-oopi':[],'kart-oobi':[]};
function gl3Available(){return gl3Init()}
function gl3Init(){if(GL3.tried)return GL3.ok;GL3.tried=true;
  if(typeof THREE==='undefined'||!THREE.WebGLRenderer)return false;
  try{const c=document.createElement('canvas');c.id='c3';c.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:0';document.body.insertBefore(c,document.body.firstChild);
    const R=new THREE.WebGLRenderer({canvas:c,antialias:true,powerPreference:'high-performance'});
    R.setPixelRatio(Math.min(window.devicePixelRatio||1,FX.low?1:1.75));R.setSize(window.innerWidth,window.innerHeight,false);
    R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;
    const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xbfe3ff,1400,2900);
    const cam=new THREE.PerspectiveCamera(60,window.innerWidth/window.innerHeight,2,9000);
    const hemi=new THREE.HemisphereLight(0xcfe8ff,0x8a7a62,1.15);scene.add(hemi);
    const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-760;sc.right=760;sc.top=760;sc.bottom=-760;sc.near=50;sc.far=3200;
    sun.shadow.bias=-0.0004;sun.shadow.normalBias=1.2;scene.add(sun);scene.add(sun.target);
    // sky dome with a vertical gradient
    const sg=new THREE.SphereGeometry(6000,24,12);sg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count*3),3));
    const sky=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);
    const ocean=new THREE.Mesh(new THREE.PlaneGeometry(60000,60000).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x1d8fbf}));ocean.position.y=-1.5;ocean.receiveShadow=true;scene.add(ocean);
    const dyn=new THREE.Group();scene.add(dyn);
    Object.assign(GL3,{ok:true,R,scene,cam,hemi,sun,sky,ocean,dyn,canvas:c});
    gl3LoadModels();
    window.addEventListener('resize',()=>{R.setSize(window.innerWidth,window.innerHeight,false);cam.aspect=window.innerWidth/window.innerHeight;cam.updateProjectionMatrix()});
  }catch(e){GL3.ok=false;console.warn('3D unavailable',e)}
  return GL3.ok}
// ---- models ----
function gl3LoadModels(){if(GL3.loading)return;GL3.loading=true;const L=new THREE.GLTFLoader();
  const all=[...GLB_CARS,...GLB_MISC];let left=all.length;
  for(const n of all)fetch('models/'+n+'.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(buf=>new Promise((res,rej)=>L.parse(buf,'',res,rej))).then(g=>{gl3PrepModel(n,g.scene)}).catch(()=>{}).finally(()=>{if(--left===0){GL3.loaded=true;GL3.worldKey=''}})}
let CMAP=null;
function cmapPixel(tex,u,v){if(!CMAP){const img=tex.image,c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);CMAP={w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data}}
  const x=Math.min(CMAP.w-1,Math.max(0,Math.floor((u-Math.floor(u))*CMAP.w))),y=Math.min(CMAP.h-1,Math.max(0,Math.floor((v-Math.floor(v))*CMAP.h))),i=(y*CMAP.w+x)*4;return[CMAP.d[i],CMAP.d[i+1],CMAP.d[i+2]]}
function gl3PrepModel(n,root){root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3());
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material&&o.material.map){o.material.map.anisotropy=4}}});
  const info={size,min:box.min.clone()};
  // split the car body into painted and fixed parts by sampling the color atlas
  const pal=PAINT[n];if(pal&&pal.length){const body=root.getObjectByName('body');if(body&&body.isMesh&&body.material.map){try{
    const g=body.geometry,uv=g.attributes.uv,idx=g.index?g.index.array:null,triN=idx?idx.length/3:g.attributes.position.count/3,P=[],F=[];
    const want=pal.map(h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]);
    for(let t=0;t<triN;t++){const a=idx?idx[t*3]:t*3,b=idx?idx[t*3+1]:t*3+1,c=idx?idx[t*3+2]:t*3+2;const u=(uv.getX(a)+uv.getX(b)+uv.getX(c))/3,v=(uv.getY(a)+uv.getY(b)+uv.getY(c))/3;
      const px=cmapPixel(body.material.map,u,body.material.map.flipY?1-v:v);const hit=want.some(w=>Math.abs(w[0]-px[0])+Math.abs(w[1]-px[1])+Math.abs(w[2]-px[2])<28);(hit?P:F).push(a,b,c)}
    if(P.length){const gp=g.clone();gp.setIndex(P);const gf=g.clone();gf.setIndex(F);body.geometry=gf;const paint=new THREE.Mesh(gp,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.38,metalness:0.35}));paint.name='paint';paint.castShadow=true;body.add(paint);info.paint=true}}catch(e){}}}
  GL3.models[n]=root;GL3.modelInfo[n]=info}
function paintMat(col){const key=col;let m=GL3.mats.get('p'+key);if(m)return m;m=new THREE.MeshStandardMaterial({color:new THREE.Color(col),roughness:0.36,metalness:0.35});GL3.mats.set('p'+key,m);return m}
function stdMat(col,opt){const key='s'+col+JSON.stringify(opt||{});let m=GL3.mats.get(key);if(m)return m;m=new THREE.MeshStandardMaterial(Object.assign({color:new THREE.Color(col),roughness:0.8,metalness:0.05},opt||{}));GL3.mats.set(key,m);return m}
function basicMat(col,opt){const key='b'+col+JSON.stringify(opt||{});let m=GL3.mats.get(key);if(m)return m;m=new THREE.MeshBasicMaterial(Object.assign({color:new THREE.Color(col)},opt||{}));GL3.mats.set(key,m);return m}
const G3={},GEOF={ubox:()=>new THREE.BoxGeometry(1,1,1),sph:()=>new THREE.SphereGeometry(1,12,10),cyl:()=>new THREE.CylinderGeometry(1,1,1,14),cone:()=>new THREE.ConeGeometry(1,1,16),
  log:()=>new THREE.CylinderGeometry(4,4,28,10).rotateZ(Math.PI/2),pyr:()=>new THREE.ConeGeometry(0.75,1,4).rotateY(Math.PI/4)};
function geo(k,f){return G3[k]||(G3[k]=(f||GEOF[k])())}
function mesh(g,m,x,y,z){const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;return o}
// ---- cars ----
function carCol3(c){if(c.dead)return'#2a2a2a';const k=CAR3D[c.m]||{};if(k.white&&c.cop)return'#f5f5f5';return typeof c.col==='string'&&c.col.length===7?c.col:'#9a9aa8'}
function buildCar3(c){const k=CAR3D[c.m]||{g:'sedan'},grp=new THREE.Group();grp.userData.wheels=[];grp.userData.front=[];
  const L=c.L,Wd=c.Wd;
  if(k.g&&GL3.models[k.g]){const src=GL3.models[k.g],inf=GL3.modelInfo[k.g],m=src.clone(true);
    const sx=Wd/inf.size.x,sz=L/inf.size.z,sy=(sx+sz)/2*(k.h||1);m.scale.set(sx,sy,sz);m.position.y=-inf.min.y*sy;grp.add(m);grp.userData.h=inf.size.y*sy;
    m.traverse(o=>{if(o.name&&o.name.startsWith('wheel')){grp.userData.wheels.push(o);if(o.name.includes('front'))grp.userData.front.push(o)}if(o.name==='paint')grp.userData.paint=o});
    grp.userData.glb=true}
  else{const p=k.p||'box';grp.userData.h=22;
    const bodyM=paintMat(carCol3(c)),dark=stdMat('#1b1b1f'),wheelG=geo('wheel',()=>new THREE.CylinderGeometry(6,6,4,12).rotateZ(Math.PI/2));
    if(p==='tank'){const tr=mesh(geo('ubox',()=>new THREE.BoxGeometry(1,1,1)),dark,0,7,0);tr.scale.set(Wd,12,L);grp.add(tr);
      const hull=mesh(geo('ubox',()=>new THREE.BoxGeometry(1,1,1)),bodyM,0,19,0);hull.scale.set(Wd-12,12,L-6);grp.add(hull);
      const tur=new THREE.Group();tur.position.y=26;const th=mesh(geo('ubox'),bodyM);th.scale.set(22,12,26);tur.add(th);const brl=mesh(geo('barrel',()=>new THREE.CylinderGeometry(2.4,2.8,40,10).rotateX(Math.PI/2)),dark,0,2,30);tur.add(brl);grp.add(tur);grp.userData.turret=tur;grp.userData.paint=hull;grp.userData.h=38}
    else if(p==='bike'||p==='moped'){const b=mesh(geo('ubox'),bodyM,0,12,0);b.scale.set(8,8,L*0.6);grp.add(b);for(const z of[L*0.32,-L*0.32]){const w=mesh(wheelG,dark,0,6,z);grp.add(w);grp.userData.wheels.push(w);if(z>0)grp.userData.front.push(w)}
      const rider=mesh(geo('ubox'),stdMat('#2b2d42'),0,22,-2);rider.scale.set(8,12,8);grp.add(rider);grp.add(mesh(geo('helmet',()=>new THREE.SphereGeometry(5,10,8)),bodyM,0,32,-1));grp.userData.paint=b;grp.userData.h=36}
    else if(p==='sled'){const b=mesh(geo('ubox'),bodyM,0,9,0);b.scale.set(Wd*0.7,9,L*0.75);grp.add(b);for(const x of[-Wd*0.38,Wd*0.38]){const s=mesh(geo('ubox'),dark,x,2,0);s.scale.set(3,2,L);grp.add(s)}
      const rider=mesh(geo('ubox'),stdMat('#2b2d42'),0,20,-4);rider.scale.set(9,12,8);grp.add(rider);grp.userData.paint=b;grp.userData.h=30}
    else{const b=mesh(geo('ubox'),bodyM,0,12,0);b.scale.set(Wd,12,L);grp.add(b);const cab=mesh(geo('ubox'),stdMat('#2a3a4c',{roughness:0.2,metalness:0.4}),0,22,-L*0.05);cab.scale.set(Wd*0.85,9,L*0.5);grp.add(cab);grp.userData.paint=b}}
  // cop light bar, ram cage
  const H=grp.userData.h||22;
  if(c.cop||c.team==='cop'){const lb=new THREE.Group();lb.position.set(0,k.g==='police'?H-2.5:H+1.5,-L*0.04);const r=mesh(geo('lb',()=>new THREE.BoxGeometry(Wd*0.32,3.5,5)),basicMat('#ff2d55'),-Wd*0.17,0,0),b=mesh(geo('lb'),basicMat('#2d7dff'),Wd*0.17,0,0);lb.add(r,b);grp.add(lb);grp.userData.lb=[r,b]}
  if(c.cop||c.team==='cop'||(c.st&&c.st.ram)){const bar=mesh(geo('ram',()=>new THREE.BoxGeometry(1,1,1)),stdMat('#3a3d44',{metalness:0.6,roughness:0.4}),0,8,L/2+3);bar.scale.set(Wd*1.05,8,4);grp.add(bar)}
  // underglow
  if(c.glow){const g=mesh(geo('glow',()=>new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:new THREE.Color(c.glow.length===7?c.glow:'#ff4fd8'),transparent:true,opacity:0.55,blending:THREE.AdditiveBlending,depthWrite:false}),0,0.8,0);g.scale.set(Wd*0.95,1,L*0.7);g.castShadow=false;grp.add(g)}
  grp.userData.key=gl3CarKey(c);return grp}
function gl3CarKey(c){return c.m+'|'+(c.cop?1:0)+'|'+(c.team||'')+'|'+(c.glow||'')+'|'+c.L+'|'+(GL3.models[(CAR3D[c.m]||{}).g]?1:0)+'|'+(c.st&&c.st.ram?1:0)}
function updCar3(c,grp,dt){const z=c.z||0;grp.position.set(c.x,z,c.y);grp.rotation.y=Math.PI/2-c.a;
  const col=c.prism?'#'+new THREE.Color().setHSL(((frame*4+c.id*40)%360)/360,0.9,0.6).getHexString():carCol3(c);const k=CAR3D[c.m]||{};
  if(grp.userData.paint&&!(k.keep&&!c.dead)){const m=paintMat(col);if(grp.userData.paint.material!==m)grp.userData.paint.material=m}
  const spin=(c.spd||0)*dt*0.12;for(const w of grp.userData.wheels)w.rotation.x+=spin;
  const st=c===myCar?(myCar.stIn||0)*0.45:0;for(const w of grp.userData.front)w.rotation.y=st;
  if(grp.userData.turret)grp.userData.turret.rotation.y=-((c.turret===undefined?c.a:c.turret)-c.a);
  if(grp.userData.lb){const f=(frame>>3)%2;grp.userData.lb[0].visible=!!f;grp.userData.lb[1].visible=!f}
  const ghost=c===myCar?ghostLocalUntil>nowS():c.ghost;grp.visible=!(ghost&&(frame>>4)%3===0)&&!(c.dead&&c.wreck>200)}
// ---- people and animals ----
function buildPed3(p){const g=new THREE.Group(),ub=geo('ubox',()=>new THREE.BoxGeometry(1,1,1));
  const pants=stdMat(p.pants||'#2b2d42'),shirt=stdMat(p.shirt||'#e76f51'),skin=stdMat(p.skin||'#e0b088'),hair=stdMat(p.hair||'#3b2a1a');
  const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-2.2,10,0);legR.position.set(2.2,10,0);const l1=mesh(ub,pants,0,-5,0);l1.scale.set(3.4,10,3.6);legL.add(l1);const l2=mesh(ub,pants,0,-5,0);l2.scale.set(3.4,10,3.6);legR.add(l2);
  const torso=mesh(ub,shirt,0,15,0);torso.scale.set(9,10,5);const head=mesh(ub,skin,0,23.5,0);head.scale.set(6,6,6);const hr=mesh(ub,hair,0,26.8,-0.6);hr.scale.set(6.4,1.8,6.6);
  const armL=mesh(ub,shirt,-5.6,15,0);armL.scale.set(2.4,9,3);const armR=mesh(ub,shirt,5.6,15,0);armR.scale.set(2.4,9,3);
  g.add(legL,legR,torso,head,hr,armL,armR);g.userData={legL,legR};return g}
function updPed3(p,g){g.position.set(p.x,0,p.y);if(p.dead){g.rotation.set(-Math.PI/2,Math.PI/2-(p.a||0),0);g.position.y=3;return}g.rotation.set(0,Math.PI/2-(p.a||0),0);
  const sw=Math.sin(frame*0.25+(p.x%7))*0.6*Math.min(1,(p.spd||0.8));g.userData.legL.rotation.x=sw;g.userData.legR.rotation.x=-sw}
function buildAnimal3(an){const g=new THREE.Group(),ub=geo('ubox',()=>new THREE.BoxGeometry(1,1,1)),b=an.kind==='bear',m=stdMat(b?'#3b2a1a':'#9c6b3f'),s=b?1.4:1;
  const body=mesh(ub,m,0,14*s,0);body.scale.set(10*s,10*s,24*s);const head=mesh(ub,m,0,20*s,14*s);head.scale.set(7*s,7*s,9*s);g.add(body,head);
  for(const[x,z]of[[-3.5,8],[3.5,8],[-3.5,-8],[3.5,-8]]){const l=mesh(ub,m,x*s,5*s,z*s);l.scale.set(2.5*s,10*s,2.5*s);g.add(l)}
  if(!b){for(const x of[-2.5,2.5]){const a=mesh(ub,stdMat('#6b4f2a'),x,27,15);a.scale.set(1,8,1);a.rotation.z=x*0.12;g.add(a)}}return g}
// ---- props ----
function buildProp3(p){const k=p.kind,g=new THREE.Group(),ub=geo('ubox',()=>new THREE.BoxGeometry(1,1,1)),cyl=geo('cyl',()=>new THREE.CylinderGeometry(1,1,1,14));
  const add=(gg,col,x,y,z,sx,sy,sz,opt)=>{const o=mesh(gg,stdMat(col,opt),x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o};
  if(k==='cone'&&GL3.models.cone){const m=GL3.models.cone.clone(true),inf=GL3.modelInfo.cone,s=16/inf.size.x;m.scale.setScalar(s);g.add(m)}
  else if(k==='crate'&&GL3.models.box){const m=GL3.models.box.clone(true),inf=GL3.modelInfo.box,s=20/inf.size.x;m.scale.setScalar(s);g.add(m)}
  else if(k==='barrel'||k==='oilbarrel'){add(cyl,k==='barrel'?'#8b5a2b':'#c0392b',0,12,0,10,24,10)}
  else if(k==='tire'){const t=mesh(geo('tire',()=>new THREE.TorusGeometry(8,3.6,8,16).rotateX(Math.PI/2)),stdMat('#1b1b1b'),0,3.6,0);g.add(t)}
  else if(k==='bin'){add(ub,'#2f5d3a',0,11,0,14,22,12);add(ub,'#244a2e',0,23,0,15,2,13)}
  else if(k==='mailbox'){add(ub,'#555',0,9,0,2,18,2);add(ub,'#2d5aa0',0,20,0,7,6,10)}
  else if(k==='snowman'){for(const[y,r]of[[8,9],[21,6.5],[31,4.5]]){const o=mesh(geo('sph',()=>new THREE.SphereGeometry(1,12,10)),stdMat('#ffffff'),0,y,0);o.scale.setScalar(r);g.add(o)}add(ub,'#ff7b00',0,31,5,1.5,1.5,4)}
  else if(k==='iceblock'){add(ub,'#bfe6f5',0,9,0,18,18,18,{transparent:true,opacity:0.8,roughness:0.1})}
  else if(k==='barrier'){add(ub,'#ffffff',0,8,0,30,8,4);add(ub,'#e63946',-8,8,0.1,6,8.2,4.1);add(ub,'#e63946',8,8,0.1,6,8.2,4.1);add(ub,'#777',-12,3,0,2,6,2);add(ub,'#777',12,3,0,2,6,2)}
  else if(k==='cactus'){add(cyl,'#4f8a3c',0,14,0,5,28,5);add(cyl,'#4f8a3c',6,16,0,3,10,3)}
  else if(k==='hay'){const o=mesh(geo('hay',()=>new THREE.CylinderGeometry(10,10,16,14).rotateZ(Math.PI/2)),stdMat('#e9c46a'),0,10,0);g.add(o)}
  else if(k==='logs'){for(const[y,z]of[[4,-5],[4,5],[11,0]]){const o=mesh(geo('log',()=>new THREE.CylinderGeometry(4,4,28,10).rotateZ(Math.PI/2)),stdMat('#7a5230'),0,y,z);g.add(o)}}
  else if(k==='flower'){add(ub,'#c2703d',0,5,0,18,10,18);const f=mesh(geo('sph'),stdMat('#ff6fae'),0,13,0);f.scale.set(9,5,9);g.add(f)}
  else if(k==='cafe'){add(cyl,'#f1faee',0,10,0,10,1.5,10);add(ub,'#888',0,5,0,1.5,10,1.5);const u=mesh(geo('umb',()=>new THREE.ConeGeometry(16,8,8)),stdMat('#e63946'),0,26,0);g.add(u);add(ub,'#888',0,18,0,1.2,16,1.2)}
  else add(ub,'#b08150',0,10,0,20,20,20);
  return g}
// ---- landmarks ----
function buildSolid3(o){const g=new THREE.Group(),ub=geo('ubox',()=>new THREE.BoxGeometry(1,1,1)),cyl=geo('cyl',()=>new THREE.CylinderGeometry(1,1,1,20)),cone=geo('cone',()=>new THREE.ConeGeometry(1,1,16));
  const add=(gg,col,x,y,z,sx,sy,sz,opt)=>{const m=mesh(gg,stdMat(col,opt),x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
  const glb=(n,w)=>{if(!GL3.models[n])return null;const m=GL3.models[n].clone(true),inf=GL3.modelInfo[n];m.scale.setScalar(w/Math.max(inf.size.x,inf.size.z));m.position.y=-inf.min.y*m.scale.y;g.add(m);return m};
  const rx=o.rx,ry=o.ry,k=o.kind;
  if(k==='fountain'){if(!glb('fountain-round',rx*2)){add(cyl,'#cfc6b6',0,6,0,rx,12,rx);add(cyl,'#4cc9f0',0,12.5,0,rx*0.85,1,rx*0.85,{roughness:0.1,metalness:0.2})}}
  else if(k==='planter'){if(!glb('planter',rx*2)){add(ub,'#a69d8c',0,8,0,rx*2,16,rx*2);add(geo('sph',()=>new THREE.SphereGeometry(1,12,10)),'#3f9a4f',0,22,0,rx*0.8,rx*0.6,rx*0.8)}}
  else if(k==='island'){add(cyl,'#cfc6b6',0,3,0,rx*T/T,6,rx);add(cyl,'#5cae52',0,6.5,0,rx*0.85,1,rx*0.85)}
  else if(k==='lighthouse'){for(let i=0;i<6;i++)add(cyl,i%2?'#ffffff':'#e63946',0,20+i*36,0,rx*0.7-i*3,36,rx*0.7-i*3);add(cyl,'#333',0,236,0,rx*0.55,10,rx*0.55);const lamp=add(cyl,'#fff6a8',0,252,0,rx*0.4,22,rx*0.4);lamp.material=basicMat('#fff6a8');add(cone,'#e63946',0,276,0,rx*0.55,26,rx*0.55);g.userData.beam=true}
  else if(k==='tower'){add(ub,'#888',0,110,0,8,220,8);add(ub,'#333',0,224,0,34,14,10);const l=add(ub,'#fff',0,224,5.5,30,10,1);l.material=basicMat('#fffbe0')}
  else if(k==='stadium'){const st=mesh(geo('stand',()=>new THREE.CylinderGeometry(1,0.82,1,40,1,true)),stdMat('#d9d9e0',{side:THREE.DoubleSide}),0,40,0);st.scale.set(rx,80,ry);g.add(st);
    const out=mesh(geo('standOut',()=>new THREE.CylinderGeometry(1,1,1,40,1,true)),stdMat('#4a5a7a',{side:THREE.DoubleSide}),0,40,0);out.scale.set(rx,80,ry);g.add(out);add(cyl,'#4fa83e',0,1,0,rx*0.8,1,ry*0.8)}
  else if(k==='clocktower'||k==='ctower'){const w=Math.max(rx,ry)*1.4;add(ub,'#c9b89a',0,130,0,w,260,w);add(geo('pyr',()=>new THREE.ConeGeometry(0.75,1,4).rotateY(Math.PI/4)),'#5a6b7a',0,300,0,w,80,w);
    for(const[x,z,r]of[[0,w/2+0.5,0],[0,-w/2-0.5,Math.PI],[w/2+0.5,0,Math.PI/2],[-w/2-0.5,0,-Math.PI/2]]){const f=mesh(geo('clock',()=>new THREE.CircleGeometry(1,24)),stdMat('#ffffff'),x,220,z);f.scale.setScalar(w*0.32);f.rotation.y=r;g.add(f)}}
  else if(k==='keep'){add(ub,'#9a9387',0,110,0,rx*2,220,ry*2);for(let i=-2;i<=2;i++)for(const s of[-1,1]){add(ub,'#9a9387',i*rx*0.4,226,s*ry,rx*0.22,14,10);add(ub,'#9a9387',s*rx,226,i*ry*0.4,10,14,ry*0.22)}add(cyl,'#7f786c',0,250,0,rx*0.4,40,rx*0.4);add(cone,'#3d4f7a',0,290,0,rx*0.5,50,rx*0.5)}
  else if(k==='cwall'){add(ub,'#9a9387',0,45,0,rx*2,90,ry*2);const n=Math.max(2,Math.round(Math.max(rx,ry)/30));for(let i=0;i<n;i++){const t=(i+0.5)/n-0.5;add(ub,'#9a9387',rx>ry?t*rx*2:0,98,rx>ry?0:t*ry*2,rx>ry?rx*2/n*0.55:ry*2,14,rx>ry?ry*2:ry*2/n*0.55)}}
  else if(k==='tent'){add(cone,'#e76f51',0,30,0,rx,60,rx)}
  else if(k==='stall'){if(!glb('stall-red',rx*2.2))add(ub,'#e63946',0,20,0,rx*2,40,ry*2)}
  else if(k==='flag'){add(ub,'#ddd',0,80,0,3,160,3);const f=add(ub,'#e63946',22,145,0,44,26,1);g.userData.flag=f}
  else if(k==='campfire'){for(let i=0;i<5;i++){const lg=add(geo('log',()=>new THREE.CylinderGeometry(4,4,28,10).rotateZ(Math.PI/2)),'#5e3e22',0,4,0,0.8,0.8,0.8);lg.rotation.y=i*1.26}const fl=mesh(cone,basicMat('#ff9f1c'),0,14,0);fl.scale.set(9,22,9);g.add(fl);g.userData.fire=fl}
  else if(k==='icehut'){add(ub,'#8b5a3c',0,22,0,rx*2,44,ry*2);add(geo('pyr',()=>new THREE.ConeGeometry(0.75,1,4).rotateY(Math.PI/4)),'#eef3f7',0,56,0,rx*2.2,24,ry*2.2)}
  else if(k==='watertower'||k==='firetower'){const h=k==='watertower'?150:220;for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const leg=add(ub,'#6b4f2a',x*26,h/2,z*26,5,h,5);leg.rotation.set(z*0.06,0,-x*0.06)}
    if(k==='watertower'){add(cyl,'#9aa3ad',0,h+30,0,46,60,46);add(cone,'#7d8791',0,h+72,0,48,24,48)}else{add(ub,'#7a5230',0,h+20,0,60,40,60);add(geo('pyr',()=>new THREE.ConeGeometry(0.75,1,4).rotateY(Math.PI/4)),'#5e3e22',0,h+56,0,84,30,84)}}
  else if(k==='pylon'){add(geo('pyr4',()=>new THREE.CylinderGeometry(0.15,1,1,4,1,true).rotateY(Math.PI/4)),'#9aa3ad',0,120,0,30,240,30,{wireframe:true});add(ub,'#9aa3ad',0,220,0,90,4,4)}
  else if(k==='pump'){add(ub,'#555',0,10,0,40,20,24);add(ub,'#3a3d44',0,40,0,6,50,6);const beam=add(ub,'#c0392b',0,66,0,8,8,80);g.userData.pump=beam}
  else if(k==='skull'){add(geo('sph',()=>new THREE.SphereGeometry(1,12,10)),'#efe6d0',0,6,0,10,8,8)}
  else if(k==='ufo'){add(cyl,'#9aa3ad',0,40,0,rx,10,rx,{metalness:0.8,roughness:0.25});add(geo('sph',()=>new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2)),'#7ff6ff',0,45,0,rx*0.45,rx*0.35,rx*0.45,{transparent:true,opacity:0.7});add(ub,'#555',0,18,0,4,36,4)}
  else if(k==='wheelhub'){const wh=new THREE.Group();wh.position.y=rx*1.1+20;const rim=mesh(geo('rim',()=>new THREE.TorusGeometry(1,0.03,6,40)),stdMat('#ff4fa3'),0,0,0);rim.scale.setScalar(rx*1.1);wh.add(rim);
    for(let i=0;i<8;i++){const s=mesh(ub,stdMat('#ffffff'),0,0,0);s.scale.set(2,rx*2.2,2);s.rotation.z=i*Math.PI/8;wh.add(s);const cab=mesh(ub,stdMat(['#ffd166','#3a86ff','#e63946','#5ac487'][i%4]),Math.cos(i*Math.PI/4)*rx*1.1,Math.sin(i*Math.PI/4)*rx*1.1,0);cab.scale.set(12,12,12);wh.add(cab)}
    g.add(wh);add(ub,'#888',-16,(rx*1.1+20)/2,0,4,rx*1.1+20,4);add(ub,'#888',16,(rx*1.1+20)/2,0,4,rx*1.1+20,4);g.userData.wheel=wh}
  else if(k==='lifeguard'){for(const[x,z]of[[-12,-12],[12,-12],[-12,12],[12,12]])add(ub,'#8a6a45',x,20,z,3,40,3);add(ub,'#f4d35e',0,48,0,30,18,26);add(ub,'#e63946',0,60,0,34,4,30)}
  else if(k==='plaza'||k==='square'||k==='castle'||k==='ski'||k==='mount')return null;
  else if(rx>0){if(o.rect)add(ub,'#8f8a80',0,20,0,rx*2,40,ry*2);else add(cyl,'#8f8a80',0,20,0,rx,40,ry)}
  g.position.set(o.x,0,o.y);return g}
// ---- static world: buildings, mountains, trees, lamps, gas canopies, landmarks ----
let WIN_TEX=null,WIN_EM=null;
function windowTex(){if(WIN_TEX)return;const mk=(lit)=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=lit?'#000':'#fff';g.fillRect(0,0,256,256);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*64,y=j*64,on=((i*7+j*13)%5)<3;if(lit){if(on){g.fillStyle='#ffd98a';g.fillRect(x+14,y+16,36,32)}continue}
      g.fillStyle='#d8d8d8';g.fillRect(x+10,y+12,44,40);g.fillStyle='#5b7088';g.fillRect(x+14,y+16,36,32);g.fillStyle='#8fa6bd';g.fillRect(x+14,y+16,36,9);g.fillStyle='#d8d8d8';g.fillRect(x+31,y+16,2,32)}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};WIN_TEX=mk(false);WIN_EM=mk(true)}
function GB(){return{p:[],n:[],c:[],u:[]}}
function gbQuad(b,a,bb,cc,d,nx,ny,nz,col,uv){const C=new THREE.Color(col);for(const v of[a,bb,cc,a,cc,d]){b.p.push(v[0],v[1],v[2]);b.n.push(nx,ny,nz);b.c.push(C.r,C.g,C.b)}
  const U=uv||[[0,0],[1,0],[1,1],[0,1]];for(const i of[0,1,2,0,2,3])b.u.push(U[i][0],U[i][1])}
function gbTri(b,a,bb,cc,col){const e1=[bb[0]-a[0],bb[1]-a[1],bb[2]-a[2]],e2=[cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);
  const C=new THREE.Color(col);for(const v of[a,bb,cc]){b.p.push(v[0],v[1],v[2]);b.n.push(n[0],n[1],n[2]);b.c.push(C.r,C.g,C.b);b.u.push(0,0)}}
function gbBox(b,x0,y0,z0,x1,y1,z1,col,roofCol,noBottom){const s=col;gbQuad(b,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],0,0,1,s);gbQuad(b,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],0,0,-1,s);
  gbQuad(b,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],1,0,0,s);gbQuad(b,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],-1,0,0,s);gbQuad(b,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],0,1,0,roofCol||col)}
function gbMesh(b,mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m}
function textPlane(txt,col,w,h){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=col;g.font=`${Math.round(c.height*0.6)}px Bungee,Impact,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,c.height/2);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));return m}
function gl3BuildWorld(){if(GL3.world){GL3.scene.remove(GL3.world);GL3.world.traverse(o=>{if(o.geometry&&!Object.values(G3).includes(o.geometry))o.geometry.dispose()})}
  for(const[,ch]of GL3.chunks){GL3.scene.remove(ch.mesh);ch.mesh.material.map&&ch.mesh.material.map.dispose();ch.mesh.material.dispose()}GL3.chunks.clear();
  for(const m of[GL3.cars,GL3.peds,GL3.props,GL3.animals]){for(const[,g]of m)GL3.dyn.remove(g);m.clear()}
  const W0=new THREE.Group();GL3.world=W0;GL3.scene.add(W0);windowTex();
  GL3.ocean.material.color.set(TH.col.bg);
  // buildings: walls get the window texture (lit at night), roofs are flat color like the map
  const walls=GB(),roofs=GB(),labels=[];
  for(const b of buildings){const top=Math.max(34,b.hgt*(TH.id===0?1:1.15)),x0=b.x,x1=b.x+b.w,z0=b.y,z1=b.y+b.h,floors=Math.max(1,b.floors||Math.round(top/26)),fh=top/floors;
    const wcol=shade(b.col,-0.06),u=(len)=>len/176,v=top/(fh*4);
    const W2=(a,bb,cc,d,nx,nz,len)=>gbQuad(walls,a,bb,cc,d,nx,0,nz,wcol,[[0,0],[u(len),0],[u(len),v],[0,v]]);
    W2([x0,0,z1],[x1,0,z1],[x1,top,z1],[x0,top,z1],0,1,b.w);W2([x1,0,z0],[x0,0,z0],[x0,top,z0],[x1,top,z0],0,-1,b.w);W2([x1,0,z1],[x1,0,z0],[x1,top,z0],[x1,top,z1],1,0,b.h);W2([x0,0,z0],[x0,0,z1],[x0,top,z1],[x0,top,z0],-1,0,b.h);
    const peaked=b.gable||b.kind==='cabin'||b.kind==='lodge'||b.kind==='church';
    if(peaked){const along=b.w>=b.h,r1=b.snowy?'#f4f8fb':TH.id===1?'#b5523b':shade(b.col,-0.25),r2=b.snowy?'#d5dee6':TH.id===1?'#93412e':shade(b.col,-0.4),rh=Math.min(b.w,b.h)*0.42,cx=(x0+x1)/2,cz=(z0+z1)/2,o=6;
      if(along){gbTri(roofs,[x0-o,top,z0-o],[x0-o,top+rh,cz],[x1+o,top+rh,cz],r1);gbTri(roofs,[x0-o,top,z0-o],[x1+o,top+rh,cz],[x1+o,top,z0-o],r1);gbTri(roofs,[x0-o,top,z1+o],[x1+o,top,z1+o],[x1+o,top+rh,cz],r2);gbTri(roofs,[x0-o,top,z1+o],[x1+o,top+rh,cz],[x0-o,top+rh,cz],r2);
        gbTri(roofs,[x0,top,z0],[x0,top,z1],[x0,top+rh,cz],wcol);gbTri(roofs,[x1,top,z1],[x1,top,z0],[x1,top+rh,cz],wcol)}
      else{gbTri(roofs,[x0-o,top,z0-o],[x0-o,top,z1+o],[cx,top+rh,z1+o],r1);gbTri(roofs,[x0-o,top,z0-o],[cx,top+rh,z1+o],[cx,top+rh,z0-o],r1);gbTri(roofs,[x1+o,top,z0-o],[cx,top+rh,z0-o],[cx,top+rh,z1+o],r2);gbTri(roofs,[x1+o,top,z0-o],[cx,top+rh,z1+o],[x1+o,top,z1+o],r2);
        gbTri(roofs,[x1,top,z0],[x0,top,z0],[cx,top+rh,z0],wcol);gbTri(roofs,[x0,top,z1],[x1,top,z1],[cx,top+rh,z1],wcol)}
      if(TH.id!==3)gbBox(roofs,x0+b.w*0.68,top,z0+b.h*0.2,x0+b.w*0.68+12,top+rh*0.9,z0+b.h*0.2+12,'#6b6b6b')}
    else{const rc=b.snowy?'#f4f8fb':b.col;gbQuad(roofs,[x0,top,z1],[x1,top,z1],[x1,top,z0],[x0,top,z0],0,1,0,rc);
      const p=4,ph=5,rim=b.rim||shade(b.col,-0.14);gbBox(roofs,x0,top,z0,x1,top+ph,z0+p,rim);gbBox(roofs,x0,top,z1-p,x1,top+ph,z1,rim);gbBox(roofs,x0,top,z0,x0+p,top+ph,z1,rim);gbBox(roofs,x1-p,top,z0,x1,top+ph,z1,rim);
      for(const[a,c]of b.ac||[])gbBox(roofs,x0+a,top,z0+c,x0+a+18,top+12,z0+c+14,'#9aa0a6');
      if(b.pad){const h=textPlane('H','#ffffff',60,60);h.position.set((x0+x1)/2,top+0.6,(z0+z1)/2);labels.push(h)}
      if(b.kind){const txt=b.kind==='pd'?TH.pdName:b.kind==='station'?'BAHNHOF':b.kind==='motel'?'MOTEL':b.kind==='garage'?TH.garName.join(' '):b.kind==='hosp'?'+':'';
        if(txt){const w=Math.min(b.w*0.9,txt.length*34),t=textPlane(txt,b.kind==='hosp'?'#e63946':b.kind==='garage'?'#ffd166':b.kind==='motel'?'#c0392b':'#ffffff',w,Math.min(b.h*0.6,w*0.3));t.position.set((x0+x1)/2,top+0.7,(z0+z1)/2);labels.push(t)}}}}
  GL3.wallMat=new THREE.MeshStandardMaterial({vertexColors:true,map:WIN_TEX,emissiveMap:WIN_EM,emissive:new THREE.Color('#ffffff'),emissiveIntensity:0,roughness:0.85});
  W0.add(gbMesh(walls,GL3.wallMat));W0.add(gbMesh(roofs,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9,flatShading:true})));for(const l of labels)W0.add(l);
  // mountains: a height field over the rock tiles, snowy on top in Frostpine
  {const hb=GB(),Hc=(x,y)=>{if(x<0||y<0||x>W||y>H)return 0;let all=true;for(const[dx,dy]of[[-1,-1],[0,-1],[-1,0],[0,0]]){const tx=x+dx,ty=y+dy;if(tx<0||ty<0||tx>=W||ty>=H||map[ty*W+tx]!==ROCK){all=false;break}}if(!all)return 0;
      let d=1;for(let r=1;r<6;r++){let ok=true;for(let j=-r;j<=r&&ok;j++)for(let i=-r;i<=r&&ok;i++){const tx=x+i,ty=y+j;if(tx<0||ty<0||tx>=W||ty>=H||map[ty*W+tx]!==ROCK)ok=false}if(ok)d=r+1;else break}
      return Math.min(420,d*62+hash2(x,y)*50)};
    const cache=new Map(),Hv=(x,y)=>{const k=y*(W+1)+x;let v=cache.get(k);if(v===undefined){v=Hc(x,y);cache.set(k,v)}return v};
    const colAt=(h)=>TH.col.snow&&h>150?'#f2f6fa':h>260&&TH.id!==3?'#a8a39a':TH.id===3?shade(TH.col.rock,h/900):shade(TH.col.rock,-0.05+h/1400);
    for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){if(map[ty*W+tx]!==ROCK)continue;const P=(x,y)=>[x*T,Hv(x,y),y*T];const a=P(tx,ty),b=P(tx+1,ty),c=P(tx+1,ty+1),d=P(tx,ty+1);
      gbTri(hb,a,d,c,colAt((a[1]+d[1]+c[1])/3));gbTri(hb,a,c,b,colAt((a[1]+c[1]+b[1])/3))}
    if(hb.p.length)W0.add(gbMesh(hb,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})))}
  // trees (instanced), plus extra trees on forest tiles
  {const list=[];for(const b of treeB)for(const t of b)list.push(t);
    for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){if(map[ty*W+tx]!==FOREST)continue;const h=hash2(tx,ty);list.push({x:(tx+0.25+h*0.5)*T,y:(ty+0.3+((h*7)%1)*0.4)*T,s:0.9+h*0.6,r:h*6})}
    gl3Trees(W0,list)}
  // street lamps
  {const pts=[];for(const b of lampB)for(const l of b)pts.push(l);if(pts.length){const pole=new THREE.InstancedMesh(geo('pole',()=>new THREE.CylinderGeometry(1.6,2,70,6).translate(0,35,0)),stdMat('#2b2d42'),pts.length);
      const head=new THREE.InstancedMesh(geo('lamph',()=>new THREE.SphereGeometry(5,10,8).translate(0,72,0)),new THREE.MeshStandardMaterial({color:'#fff3c4',emissive:'#ffd98a',emissiveIntensity:0.2}),pts.length);GL3.lampMat=head.material;
      const M=new THREE.Matrix4();pts.forEach((p,i)=>{M.makeTranslation(p.x,0,p.y);pole.setMatrixAt(i,M);head.setMatrixAt(i,M)});pole.castShadow=true;W0.add(pole,head)}}
  // gas station canopies
  for(const gs of GAS){const g=new THREE.Group(),ub=geo('ubox',()=>new THREE.BoxGeometry(1,1,1));const cx=gs.x+gs.w/2,cz=gs.y+gs.h/2;
    const top=mesh(ub,stdMat('#f4f4f6'),cx,78,cz);top.scale.set(gs.w*0.8,10,gs.h*0.7);g.add(top);const band=mesh(ub,stdMat('#e63946'),cx,73,cz);band.scale.set(gs.w*0.81,4,gs.h*0.71);g.add(band);
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const p=mesh(ub,stdMat('#cfcfd6'),cx+a*gs.w*0.3,37,cz+b*gs.h*0.25);p.scale.set(6,74,6);g.add(p)}
    for(const a of[-1,1]){const pu=mesh(ub,stdMat('#e63946'),cx+a*gs.w*0.15,12,cz);pu.scale.set(10,24,8);g.add(pu)}W0.add(g)}
  // landmarks
  GL3.anim=[];for(const o of SOLIDS){const g=buildSolid3(o);if(g){W0.add(g);if(g.userData.wheel||g.userData.fire||g.userData.pump||g.userData.flag||g.userData.beam)GL3.anim.push(g)}}
  GL3.rampN=-1;GL3.worldKey=gl3WorldKey()}
function gl3Trees(W0,list){const kind=TH.tree,by={};const add=(k,t)=>{(by[k]||(by[k]=[])).push(t)};
  for(const t of list){if(kind==='oak'){add(t.s>1.05?'tree-large':((t.r*10|0)%2?'tree':'tree-small'),t)}else add(kind,t)}
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
  for(const k in by){const arr=by[k];let geoms;
    if(GL3.models[k]){const src=GL3.models[k];const parts=[];src.updateMatrixWorld(true);src.traverse(o=>{if(o.isMesh)parts.push([o.geometry.clone().applyMatrix4(o.matrixWorld),o.material])});const inf=GL3.modelInfo[k];
      const sc=(k==='tree-high'?110:k==='tree'?80:k==='tree-large'?95:70)/inf.size.y;geoms=parts.map(([g,m])=>[g.scale(sc,sc,sc),m])}
    else geoms=procTree(k);
    for(const[g,m]of geoms){const im=new THREE.InstancedMesh(g,m,arr.length);arr.forEach((t,i)=>{P.set(t.x,0,t.y);Q.setFromAxisAngle(Y,t.r||0);const s=(t.s||1);S.set(s,s,s);M.compose(P,Q,S);im.setMatrixAt(i,M)});im.castShadow=true;im.receiveShadow=true;W0.add(im)}}}
function procTree(k){const vc=(g,col)=>{const C=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:0.9}),merge=gs=>[[THREE.mergeGeometries(gs.map(g=>g.index?g.toNonIndexed():g)),mat]];
  if(k==='palm'){const gs=[];let x=0,y=0;for(let i=0;i<6;i++){const s=new THREE.CylinderGeometry(2.6-i*0.2,3-i*0.2,13,7);s.translate(x,y+6.5,0);gs.push(vc(s,i%2?'#8a6a45':'#7a5c3a'));x+=1.4;y+=12.5}
    for(let i=0;i<7;i++){const leaf=new THREE.ConeGeometry(5,44,4);leaf.rotateZ(-Math.PI/2+0.35);leaf.translate(20,y-4,0);leaf.scale(1,1,0.35);leaf.rotateY(i/7*Math.PI*2);leaf.translate(x,0,0);gs.push(vc(leaf,i%2?'#2f9a4a':'#3fae55'))}
    const co=new THREE.SphereGeometry(4,6,5);co.translate(x,y-2,0);gs.push(vc(co,'#6b4a2a'));return merge(gs)}
  if(k==='pine'||k==='snowpine'){const gs=[];const tr=new THREE.CylinderGeometry(2.4,3.2,18,6);tr.translate(0,9,0);gs.push(vc(tr,'#5b3d24'));
    for(let i=0;i<3;i++){const c=new THREE.ConeGeometry(24-i*6,36-i*4,7);c.translate(0,26+i*20,0);gs.push(vc(c,i%2?'#2c6e45':'#24603a'));if(k==='snowpine'){const s=new THREE.ConeGeometry(12-i*3,14,7);s.translate(0,38+i*20,0);gs.push(vc(s,'#f2f6fa'))}}return merge(gs)}
  if(k==='cactus'){const gs=[];const m=new THREE.CylinderGeometry(5,5.5,48,8);m.translate(0,24,0);gs.push(vc(m,'#4f8a3c'));const tp=new THREE.SphereGeometry(5,8,6);tp.translate(0,48,0);gs.push(vc(tp,'#4f8a3c'));
    for(const s of[-1,1]){const a=new THREE.CylinderGeometry(3,3,14,7);a.rotateZ(Math.PI/2);a.translate(s*10,20+s*4,0);gs.push(vc(a,'#5c9a45'));const u=new THREE.CylinderGeometry(3,3,16,7);u.translate(s*16,28+s*4,0);gs.push(vc(u,'#5c9a45'))}return merge(gs)}
  const gs=[];const tr=new THREE.CylinderGeometry(3,4,30,6);tr.translate(0,15,0);gs.push(vc(tr,'#6b4a2a'));const c=new THREE.IcosahedronGeometry(24,0);c.translate(0,46,0);gs.push(vc(c,'#35984d'));return merge(gs)}
function gl3WorldKey(){return TH.id+'|'+buildings.length+'|'+SOLIDS.length+'|'+(GL3.loaded?1:0)}
// ---- ground: map chunks as textures (near ones sharp, far ones small) ----
function gl3Ground(budget){const cbx=Math.floor(E3x/BLK),cby=Math.floor(E3y/BLK),R0=4,want=new Set();
  for(let by=cby-R0;by<=cby+R0;by++)for(let bx=cbx-R0;bx<=cbx+R0;bx++){if(bx<0||by<0||bx>=NB||by>=NB)continue;const k=bx+','+by;want.add(k);const lod=Math.max(Math.abs(bx-cbx),Math.abs(by-cby))<=1?2:Math.max(Math.abs(bx-cbx),Math.abs(by-cby))<=2?1:0;
    let ch=GL3.chunks.get(k);if(ch&&ch.lod===lod)continue;if(budget<=0&&ch)continue;if(budget<=0&&!ch&&lod<2)continue;budget-=lod===2?3:1;
    const S=[0.28,0.75,1.6][lod],cv2=document.createElement('canvas');cv2.width=cv2.height=Math.ceil(BLK*S);const g=cv2.getContext('2d');const x0=bx*BLK,y0=by*BLK;const old=ctx;ctx=g;
    try{g.setTransform(S,0,0,S,-x0*S,-y0*S);drawGround(x0,y0,x0+BLK,y0+BLK)}catch(e){}finally{ctx=old}
    const tex=new THREE.CanvasTexture(cv2);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=GL3.R.capabilities.getMaxAnisotropy();
    if(ch){ch.mesh.material.map.dispose();ch.mesh.material.map=tex;ch.mesh.material.needsUpdate=true;ch.lod=lod}
    else{const m=new THREE.Mesh(geo('chunk',()=>new THREE.PlaneGeometry(BLK,BLK).rotateX(-Math.PI/2)),new THREE.MeshLambertMaterial({map:tex}));m.position.set(x0+BLK/2,0,y0+BLK/2);m.receiveShadow=true;GL3.scene.add(m);GL3.chunks.set(k,{mesh:m,lod})}}
  for(const[k,ch]of GL3.chunks)if(!want.has(k)){GL3.scene.remove(ch.mesh);ch.mesh.material.map.dispose();ch.mesh.material.dispose();GL3.chunks.delete(k)}}
// ---- dynamic things each frame ----
function gl3Sync(dt){const D=GL3.dyn,near=(x,y,r)=>hyp(x-E3x,y-E3y)<r;
  // cars
  const seen=new Set();const list=[...cars,...rcars];if(myCar&&mode==='play')list.push(myCar);
  for(const c of list){if(!near(c.x,c.y,2600))continue;seen.add(c);let g=GL3.cars.get(c);const key=gl3CarKey(c);if(g&&g.userData.key!==key){D.remove(g);g=null}
    if(!g){g=buildCar3(c);GL3.cars.set(c,g);D.add(g)}updCar3(c,g,dt);if(c===myCar&&camMode===2)g.visible=false}
  for(const[c,g]of GL3.cars)if(!seen.has(c)){D.remove(g);GL3.cars.delete(c)}
  // people
  const ps=new Set();for(const p of peds){if(!near(p.x,p.y,1600))continue;ps.add(p);let g=GL3.peds.get(p);if(!g){g=buildPed3(p);GL3.peds.set(p,g);D.add(g)}updPed3(p,g)}
  for(const[p,g]of GL3.peds)if(!ps.has(p)){D.remove(g);GL3.peds.delete(p)}
  // props
  const pr=new Set();for(const p of PROPS){if(!near(p.x,p.y,2200))continue;pr.add(p);let g=GL3.props.get(p);if(!g){g=buildProp3(p);GL3.props.set(p,g);D.add(g)}g.position.set(p.x,p.z||0,p.y);g.rotation.set(p.z>0?frame*0.2:0,-(p.a||0),0);g.visible=!(p.dead>0)}
  for(const[p,g]of GL3.props)if(!pr.has(p)){D.remove(g);GL3.props.delete(p)}
  const an=new Set();for(const a of ANIMALS){if(!near(a.x,a.y,2000))continue;an.add(a);let g=GL3.animals.get(a);if(!g){g=buildAnimal3(a);GL3.animals.set(a,g);D.add(g)}g.position.set(a.x,0,a.y);g.rotation.y=Math.PI/2-a.a}
  for(const[a,g]of GL3.animals)if(!an.has(a)){D.remove(g);GL3.animals.delete(a)}
  // ramps and pads (rebuilt when the list changes, e.g. the admin ramp)
  if(GL3.rampN!==RAMPS.length+PADS.length*1000){GL3.rampN=RAMPS.length+PADS.length*1000;if(GL3.rampG)GL3.world.remove(GL3.rampG);const rg=new THREE.Group(),b=GB();
    for(const r of RAMPS){const ca=Math.cos(r.a),sa=Math.sin(r.a),hl=r.l/2,hw=r.w/2,h=26,col=r.ski?'#eef4fa':r.dirt?'#8a6a45':'#e9c46a';const P=(u,v,z)=>[r.x+u*ca-v*sa,z,r.y+u*sa+v*ca];
      const a=P(-hl,-hw,0),bb=P(-hl,hw,0),c=P(hl,hw,h),e=P(hl,-hw,h),f=P(hl,hw,0),g=P(hl,-hw,0);gbTri(b,a,c,bb,col);gbTri(b,a,e,c,col);gbTri(b,g,f,c,shade(col,-0.3));gbTri(b,g,c,e,shade(col,-0.3));gbTri(b,a,g,e,shade(col,-0.15));gbTri(b,bb,c,f,shade(col,-0.15));
      for(let i=0;i<3;i++){const u0=-hl*0.55+i*hl*0.42,zf=u=>(u+hl)/r.l*h+0.6;gbTri(b,P(u0,-hw*0.45,zf(u0)),P(u0+hl*0.22,0,zf(u0+hl*0.22)),P(u0+hl*0.08,0,zf(u0+hl*0.08)),'#ff4f2e');gbTri(b,P(u0,hw*0.45,zf(u0)),P(u0+hl*0.08,0,zf(u0+hl*0.08)),P(u0+hl*0.22,0,zf(u0+hl*0.22)),'#ff4f2e')}}
    if(b.p.length)rg.add(gbMesh(b,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:0.7,side:THREE.DoubleSide})));
    const pm=new THREE.MeshBasicMaterial({color:'#3ff0ff',transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false});GL3.padMat=pm;
    for(const p of PADS){const sh=new THREE.Shape();sh.moveTo(36,0);sh.lineTo(-20,28);sh.lineTo(-8,0);sh.lineTo(-20,-28);sh.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(Math.PI/2),pm);m.position.set(p.x,0.8,p.y);m.rotation.y=-p.a;rg.add(m)}
    GL3.rampG=rg;GL3.world.add(rg)}
  if(GL3.padMat)GL3.padMat.opacity=0.55+Math.sin(frame*0.15)*0.35;
  // match stuff: zone ring and beams, loot, crates, hazards
  if(!GL3.match){const m=new THREE.Group();GL3.match=m;GL3.scene.add(m);
    const ring=new THREE.Mesh(new THREE.RingGeometry(0.88,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#5dff8f',transparent:true,opacity:0.7,blending:THREE.AdditiveBlending,depthWrite:false}));m.add(ring);GL3.ring=ring;
    const disc=new THREE.Mesh(new THREE.CircleGeometry(0.88,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#5dff8f',transparent:true,opacity:0.12,depthWrite:false}));m.add(disc);GL3.disc=disc;
    GL3.beams=[0,1,2].map(()=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(18,28,1400,16,1,true).translate(0,700,0),new THREE.MeshBasicMaterial({color:'#5dff8f',transparent:true,opacity:0.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.add(b);return b});
    GL3.lootPool=[];GL3.cratePool=[];GL3.hzPool=[]}
  const inPlay=mode==='play'&&G;GL3.match.visible=!!inPlay;
  if(inPlay){const zr=TUNE.zoneR;GL3.ring.position.set(G.zone.x,1.2,G.zone.y);GL3.ring.scale.set(zr,1,zr);GL3.disc.position.set(G.zone.x,1,G.zone.y);GL3.disc.scale.set(zr,1,zr);
    const ob=objective(),bs=[[G.zone.x,G.zone.y,'#5dff8f'],[JAIL.x,JAIL.y,'#4da3ff']];if(ob&&!bs.some(b=>b[0]===ob.x&&b[1]===ob.y))bs.push([ob.x,ob.y,ob.col]);
    GL3.beams.forEach((b,i)=>{const s=bs[i];b.visible=!!s;if(s){b.position.set(s[0],0,s[1]);b.material.color.set(s[2])}});
    const pool=(arr,n,mk)=>{while(arr.length<n){const o=mk();arr.push(o);GL3.match.add(o)}arr.forEach((o,i)=>o.visible=i<n)};
    pool(GL3.lootPool,G.loot.length,()=>{const g=new THREE.Group();const bag=mesh(geo('sph',()=>new THREE.SphereGeometry(1,12,10)),stdMat('#d4a017',{metalness:0.6,roughness:0.35}),0,12,0);bag.scale.set(12,11,12);const nk=mesh(geo('cyl',()=>new THREE.CylinderGeometry(1,1,1,14)),stdMat('#8a6a1a'),0,24,0);nk.scale.set(5,6,5);
      const t=textPlane('$','#1b5e20',16,16);t.rotation.x=Math.PI/2;t.position.set(0,12,12.2);g.add(bag,nk,t);return g});
    G.loot.forEach((l,i)=>{const o=GL3.lootPool[i];o.position.set(l.x,6+Math.sin(frame*0.08+i)*4,l.y);o.rotation.y=frame*0.03});
    pool(GL3.cratePool,G.crates.length,()=>{const c=document.createElement('canvas');c.width=c.height=128;const g2=c.getContext('2d');g2.fillStyle='#7b3fc4';g2.fillRect(0,0,128,128);g2.strokeStyle='#ffd166';g2.lineWidth=10;g2.strokeRect(5,5,118,118);g2.fillStyle='#ffd166';g2.font='bold 92px Inter,sans-serif';g2.textAlign='center';g2.textBaseline='middle';g2.fillText('?',64,70);
      const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=mesh(geo('crate3',()=>new THREE.BoxGeometry(28,28,28)),new THREE.MeshStandardMaterial({map:t,emissive:'#3b1470',emissiveIntensity:0.4}));return m});
    G.crates.forEach((c,i)=>{const o=GL3.cratePool[i];o.position.set(c.x,22+Math.sin(frame*0.1+c.id)*4,c.y);o.rotation.set(0.3,frame*0.03,0.2)});
    const hz=G.hz;pool(GL3.hzPool,hz.length,()=>{const g=new THREE.Group();g.userData.k='';return g});
    hz.forEach((h,i)=>{const o=GL3.hzPool[i];if(o.userData.k!==h.k){o.clear();o.userData.k=h.k;
        if(h.k==='oil'){const d=mesh(geo('oil',()=>new THREE.CircleGeometry(40,20).rotateX(-Math.PI/2)),stdMat('#0c0c10',{roughness:0.05,metalness:0.6}),0,0.7,0);o.add(d)}
        else if(h.k==='spike'){for(let j=-4;j<=4;j++){const s=mesh(geo('spk',()=>new THREE.ConeGeometry(3,10,5)),stdMat('#c9ccd1',{metalness:0.8,roughness:0.3}),j*8,5,0);o.add(s)}const bar=mesh(geo('ubox',()=>new THREE.BoxGeometry(1,1,1)),stdMat('#333'),0,1,0);bar.scale.set(76,2,6);o.add(bar)}
        else if(h.k==='smoke'){for(let j=0;j<7;j++){const s=mesh(geo('sph',()=>new THREE.SphereGeometry(1,12,10)),new THREE.MeshStandardMaterial({color:'#d6d8db',transparent:true,opacity:0.75,roughness:1}),Math.cos(j*0.9)*70,40+(j%3)*25,Math.sin(j*0.9)*70);s.scale.setScalar(70);s.castShadow=false;o.add(s)}}}
      o.position.set(h.x,0,h.y);o.rotation.y=-(h.a||0)})}
  // particles
  if(!GL3.parts){const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0.85}),400);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;GL3.parts=im;GL3.scene.add(im)}
  {const M=new THREE.Matrix4(),C=new THREE.Color();let n=0;for(const p of parts){if(n>=400)break;if(!near(p.x,p.y,1800))continue;const a=Math.max(0,p.life/p.max),r=(p.r||3)*(p.kind==='smoke'?1.2:0.8),z=p.kind==='smoke'?10+(1-a)*60:6+(1-a)*10;
      M.makeScale(r,r,r);M.setPosition(p.x,z,p.y);GL3.parts.setMatrixAt(n,M);C.set(p.col||'#ffffff');GL3.parts.setColorAt(n,C);n++}
    GL3.parts.count=n;GL3.parts.instanceMatrix.needsUpdate=true;if(GL3.parts.instanceColor)GL3.parts.instanceColor.needsUpdate=true}
  // animated landmarks
  for(const g of GL3.anim||[]){const u=g.userData;if(u.wheel)u.wheel.rotation.z+=0.004*dt;if(u.fire)u.fire.scale.y=20+Math.sin(frame*0.4)*5;if(u.pump)u.pump.rotation.x=Math.sin(frame*0.05)*0.35;if(u.flag)u.flag.rotation.y=Math.sin(frame*0.06)*0.25}
  // snow
  if(TH.col.snow&&PREFS.weather){if(!GL3.snow){const n=2500,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(R()-.5)*1600;p[i*3+1]=R()*500;p[i*3+2]=(R()-.5)*1600}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
      GL3.snow=new THREE.Points(g,new THREE.PointsMaterial({color:'#ffffff',size:3.2,transparent:true,opacity:0.9,depthWrite:false}));GL3.snow.frustumCulled=false;GL3.scene.add(GL3.snow)}
    GL3.snow.visible=true;const a=GL3.snow.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-1.4*dt;if(y<0)y+=500;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(frame*0.01+i)*0.2)}a.needsUpdate=true;GL3.snow.position.set(E3x,0,E3y)}
  else if(GL3.snow)GL3.snow.visible=false}
// ---- lighting and sky for the time of day ----
function gl3Sky(){const n=nightLevel(),s=sunsetLevel(),sky=skyCols(),key=Math.round(n*40)+'|'+Math.round(s*40)+'|'+TH.id;
  const C=new THREE.Color(`rgb(${sky.hor})`),top=new THREE.Color(`rgb(${sky.top})`);
  if(GL3.skyKey!==key){GL3.skyKey=key;const pa=GL3.sky.geometry.attributes.position,ca=GL3.sky.geometry.attributes.color,c=new THREE.Color();
    for(let i=0;i<pa.count;i++){const y=pa.getY(i)/6000;c.copy(C).lerp(top,Math.min(1,Math.max(0,y*1.6)));ca.setXYZ(i,c.r,c.g,c.b)}ca.needsUpdate=true;
    GL3.scene.fog.color.copy(C);GL3.hemi.intensity=1.15-n*0.85;GL3.hemi.color.set(n>0.5?'#5a6aa8':'#cfe8ff');
    GL3.sun.intensity=2.6*(1-n*0.88);GL3.sun.color.set(s>0.2?'#ffb27a':n>0.5?'#8fa8ff':'#fff4e0');
    if(GL3.wallMat)GL3.wallMat.emissiveIntensity=n*1.1;if(GL3.lampMat)GL3.lampMat.emissiveIntensity=0.2+n*2.2}
  const fogFar=FX.low?2200:2900;GL3.scene.fog.near=fogFar*0.48;GL3.scene.fog.far=fogFar;
  GL3.sun.position.set(E3x-700,1100,E3y-480);GL3.sun.target.position.set(E3x+Math.cos(C3.yaw)*300,0,E3y+Math.sin(C3.yaw)*300);GL3.sun.target.updateMatrixWorld();
  // my headlights at night
  if(!GL3.head){const l=new THREE.SpotLight('#fff2cc',0,900,0.45,0.7,1.2);GL3.head=l;GL3.scene.add(l,l.target)}
  if(myCar){GL3.head.intensity=n>0.3?n*700:0;const a=myCar.a;GL3.head.position.set(myCar.x+Math.cos(a)*myCar.L*0.4,16,myCar.y+Math.sin(a)*myCar.L*0.4);GL3.head.target.position.set(myCar.x+Math.cos(a)*500,0,myCar.y+Math.sin(a)*500);GL3.head.target.updateMatrixWorld()}}
// project a world point (x, y, height) to the screen for HUD tags
function gl3Proj(x,y,z){const v=new THREE.Vector3(x,z,y).project(GL3.cam);if(v.z>1||v.z<-1)return null;return[(v.x+1)/2*VW,(1-v.y)/2*VH,hyp(x-E3x,y-E3y)]}
let GL3_last=0;
function render3GL(){const now=performance.now(),dt=GL3_last?Math.min(3,(now-GL3_last)/16.67):1;GL3_last=now;
  if(GL3.worldKey!==gl3WorldKey())gl3BuildWorld();
  setCam3();
  // first person sits in the driver's seat of the real model
  const g=myCar&&GL3.cars.get(myCar);let ez=E3z;
  if(camMode===2&&myCar){const h=(g&&g.userData.h)||22;ez=(myCar.z||0)+Math.max(14,h*0.72);E3x=myCar.x+Math.cos(C3.yaw)*myCar.L*0.18;E3y=myCar.y+Math.sin(C3.yaw)*myCar.L*0.18;E3z=ez;const p=0.06;Cp=Math.cos(p);Sp=Math.sin(p)}
  gl3Ground(GL3.warm?3:200);GL3.warm=true;
  gl3Sync(dt);gl3Sky();
  GL3.sky.position.set(E3x,0,E3y);GL3.ocean.position.x=E3x;GL3.ocean.position.z=E3y;
  const cam=GL3.cam;cam.position.set(E3x,E3z,E3y);cam.lookAt(E3x+Cy*Cp*100,E3z-Sp*100,E3y+Sy*Cp*100);
  const hf=2*Math.atan(VW/2/FOC);cam.fov=2*Math.atan(Math.tan(hf/2)*VH/VW)*180/Math.PI;cam.aspect=VW/VH;cam.near=camMode===2?1:2;cam.updateProjectionMatrix();
  GL3.R.render(GL3.scene,cam)}
function gl3Show(on){if(!GL3.ok)return;GL3.canvas.style.display=on?'block':'none';cv.style.position=on?'relative':'';cv.style.zIndex=on?'1':''}
// small dashboard gauges for first person (the hood is the real car model)
function fpGauges(){const sp=Math.abs(myCar.spd),gr=Math.min(VH*0.08,56),gy=VH-14;
  for(const[x,val,max,colG,lab]of[[VW/2-gr*1.3,sp,22,'#ff5d5d',PREFS.units==='kmh'?'KM/H':'MPH'],[VW/2+gr*1.3,boost,1,'#7ff6ff','BOOST']]){ctx.fillStyle='rgba(8,8,11,.78)';ctx.beginPath();ctx.arc(x,gy,gr,Math.PI,0);ctx.fill();ctx.strokeStyle='#3a3a44';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle=colG;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,gy,gr-8,Math.PI,Math.PI+Math.PI*clamp(val/max,0,1));ctx.stroke();const na=Math.PI+Math.PI*clamp(val/max,0,1);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+Math.cos(na)*(gr-12),gy+Math.sin(na)*(gr-12));ctx.stroke();
    ctx.fillStyle='#9a9aa6';ctx.font='700 9px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(lab,x,gy-4)}}
function hudTags3(){if(!PREFS.names)return;for(const c of rcars){if(me.team==='cop'&&c.team==='rob'&&inSmoke(c))continue;const p=gl3Proj(c.x,c.y,(c.z||0)+46);if(!p||p[2]>1700)continue;
  const under=me.team==='rob'&&c.m===11&&myCar&&hyp(c.x-myCar.x,c.y-myCar.y)>450;const nm=under?'???':nameOf(c.pid)+(c.jailed?' (jail)':'');if(!nm)continue;
  ctx.font='700 12px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='rgba(0,0,0,.55)';const w=ctx.measureText(nm).width+10;ctx.fillRect(p[0]-w/2,p[1]-17,w,16);ctx.fillStyle=under?'#ddd':c.team==='cop'?'#9cc8ff':'#ff9fd0';ctx.fillText(nm,p[0],p[1]-2)}}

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
  if(!FX.low&&PREFS.gfx==='auto'&&mode==='play'&&ftAvg>24){lowT+=ms;if(lowT>3000){FX.low=true;resize();say('Lowered graphics to keep the game smooth','#aaa')}}else lowT=0;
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
  drawGaragePreview();
}
function parkCars(){cars=[];seed=TH.seed+3;
  for(let by=0;by<NB;by++)for(let bx=1;bx<NB;bx++){if(blocks[by*NB+bx]!=='lot')continue;
    for(let lx=3;lx<=8;lx++)for(const ly of[4,7])if(rnd()<0.5){const c=makeCar(rnd()*5|0,(bx*10+lx+0.5)*T,(by*10+ly+0.5)*T,ly===4?Math.PI/2:-Math.PI/2);c.parked=true;cars.push(c)}}}
// switch the whole city to another map (host picks it in the lobby; everyone builds the same one)
function loadMap(id){id=clamp(+id||0,0,MAPS.length-1);if(id===MAPID&&ZONE_SPOTS.length)return;buildWorld(id);worldSpots();parkCars();peds=[];parts=[];skids=[];
  cam.x=60*T;cam.y=100*T;if(mode==='lobby')renderLobby()}
worldSpots();parkCars();
wireMenus();
requestAnimationFrame(loop);
window.__game={_eval:src=>eval(src),get CODE_SPOTS(){return CODE_SPOTS},loadMap,get mode(){return mode},me,NET,get HS(){return HS},get G(){return G},get myCar(){return myCar},get roster(){return roster},remote,keys,hostRoom,joinRoom,hostStart,hostSetTeam,hostSettings,hostBackToLobby,update,hostTick,render,TUNE,JAIL,HIDEOUT,get rcars(){return rcars},get jailedLocal(){return jailedLocal},sendHost,clientRecv,ZONE_SPOTS,LOOT_SPOTS};
