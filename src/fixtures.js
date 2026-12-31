import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as L from './layout.js';
import {canvas,tex,rnd,pick,perfTexture,priceStripTexture,signTexture,woodTexture,FONT,fit} from './textures.js';
import {category,put,label as labelFor} from './products.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const colliders=[[],[]];
export function solid(f,x0,z0,x1,z1){colliders[f].push({x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1)});}

// ---------- static geometry batching ----------
const batches=new Map();
export const layer={ceil:false};
export function add(f,mat,geo,x=0,y=0,z=0,ry=0){
  const g=geo.index?geo.toNonIndexed():geo.clone();
  for(const k of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(k)) g.deleteAttribute(k);
  if(ry) g.rotateY(ry); g.translate(x,y,z);
  const key=(layer.ceil?'c':'')+f+'|'+mat.uuid+'|'+(Math.floor(x/8))+','+(Math.floor(z/8));
  let b=batches.get(key); if(!b) batches.set(key,b={f,mat,list:[],ceil:layer.ceil}); b.list.push(g);
}
export function flush(groups,ceil){
  for(const b of batches.values()){const g=mergeGeometries(b.list,false);const m=new THREE.Mesh(g,b.mat);(b.ceil?ceil:groups)[b.f].add(m);}
  batches.clear();
}
export const bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
export const rbx=(w,h,d,r=.02)=>new RoundedBoxGeometry(w,h,d,2,r);
export const cyl=(a,b,h,s=16)=>new THREE.CylinderGeometry(a,b,h,s);
const std=(o)=>new THREE.MeshStandardMaterial(o);
export const M={};
export function initMaterials(){
  Object.assign(M,{
    white:std({color:'#ecebe7',roughness:.42,metalness:.15}),
    charcoal:std({color:'#2b2e33',roughness:.45,metalness:.5}),
    black:std({color:'#141518',roughness:.4,metalness:.3}),
    red:std({color:'#a82329',roughness:.35,metalness:.2}),
    steel:std({color:'#c9cdd1',roughness:.26,metalness:.95,envMapIntensity:1.2}),
    perf:std({map:perfTexture(),roughness:.5,metalness:.25}),
    strip:std({map:priceStripTexture(),roughness:.4}),
    wood:std({map:woodTexture(),roughness:.5}),
    pallet:std({color:'#202226',roughness:.62}),
    glass:new THREE.MeshPhysicalMaterial({color:'#e8f4f6',roughness:.03,metalness:0,transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.6}),
    glow:std({color:'#ffffff',emissive:'#eef6ff',emissiveIntensity:1.5}),
    screen:std({color:'#05070a',emissive:'#ffffff',emissiveIntensity:.85,emissiveMap:screenTex(),roughness:.15}),
    blue:std({color:'#1d46b8',roughness:.35,metalness:.55}),
    green:std({color:'#177a44',roughness:.4}),
    bin:std({color:'#e9e7e1',roughness:.5}),
  });
}
function screenTex(){return tex(canvas(256,160,g=>{g.fillStyle='#0d2233';g.fillRect(0,0,256,160);g.fillStyle='#8f1d22';g.fillRect(0,0,256,26);g.fillStyle='#fff';g.font=`700 15px ${FONT}`;g.fillText('BILLING',10,18);
  g.fillStyle='#9fd8ff';g.font=`600 13px ${FONT}`;['Basmati Rice 5kg   ₹449','Sunflower Oil 1L   ₹139','Butter Cookies     ₹ 40','Detergent 1kg      ₹115'].forEach((t,i)=>g.fillText(t,12,52+i*20));g.fillStyle='#7dffa8';g.font=`800 22px ${FONT}`;g.fillText('TOTAL ₹743',120,148);}));}

export function plane(f,groups,map,w,h,pos,ry,opts={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.55,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:opts.glow??.22,side:THREE.FrontSide}));
  m.position.copy(pos);m.rotation.y=ry;groups[f].add(m);
  if(opts.double){const b=m.clone();b.rotation.y=ry+Math.PI;groups[f].add(b);}
  return m;
}
const ROT={S:0,N:Math.PI,E:Math.PI/2,W:-Math.PI/2};
const Y=f=>f*L.FH;

// ---------- shelving ----------
function local(cx,cz,ry){const c=Math.cos(ry),s=Math.sin(ry);return (lx,y,lz)=>V(cx+lx*c+lz*s,y,cz-lx*s+lz*c);}
function stock(f,T,ry,W,depth,y,clear,cat,lowShelf){
  const def=category(cat); const set=(lowShelf&&def.low)?def.low:def.list;
  let x=-W/2+.03;
  let guard=0;
  while(x<W/2-.05&&guard++<60){
    const it=set[Math.floor(rnd()*set.length)]; const s=it.s;
    const k=Math.min(1,(clear-.015)/s.h); if(k<.55){continue;}
    const w=s.w*k,h=s.h*k,d=Math.min(s.d*k,depth-.03);
    let n=2+Math.floor(rnd()*3); const gap=def.gap??.008;
    n=Math.min(n,Math.floor((W/2-.02-x+gap)/(w+gap))); if(n<1) break;
    const stack=def.stack?Math.max(1,Math.min(5,Math.floor((clear-.02)/h))):(h*2<clear-.02&&(s.shape==='box'||s.shape==='pack'||s.shape==='plate'||s.shape==='bowl')?2:1);
    const cell=def.metal?'m':it.cell;
    for(let i=0;i<n;i++){
      const lx=x+w/2+i*(w+gap);
      const jitter=(rnd()-.5)*.08;
      const sh=def.stack?stack-Math.floor(rnd()*2):stack;
      for(let j=0;j<sh;j++) put(f,s.shape,T(lx,y+j*h,depth/2-d/2-.012),ry+(def.stack?0:jitter),[w,h*(def.stack?.96:1),d],cell,it.color);
      const rows=Math.min(2,Math.floor((depth-.02)/(d+.01))-1);
      for(let r=1;r<=rows;r++) put(f,s.shape,T(lx,y,depth/2-d/2-.012-r*(d+.012)),ry,[w,h*(def.stack?sh*.96:1),d],cell,it.color,true);
    }
    x+=n*(w+gap)+.022;
  }
}
function hanging(f,T,ry,W,depth,y,len,n,colors,back=false){
  for(let i=0;i<n;i++){ const lx=-W/2+.05+(i+.5)*(W-.1)/n; const c=pick(colors);
    put(f,'tshirt',T(lx,y-len*1.0,0),ry+Math.PI/2+(rnd()-.5)*.14,[.42,len,.05],0,c);
    put(f,'hanger',T(lx,y-len*1.0,0),ry+Math.PI/2,[.42,len,.05],0,'#ffffff'); }
}
export function rack(r){
  const f=r.f, x0=L.X(f,r.x0),x1=L.X(f,r.x1),z0=L.Z(f,r.y0),z1=L.Z(f,r.y1);
  solid(f,x0,z0,x1,z1);
  const ew=r.face==='E'||r.face==='W';
  const W=(ew?z1-z0:x1-x0)-.012, D=(ew?x1-x0:z1-z0);
  const ry=ROT[r.face], T=local((x0+x1)/2,(z0+z1)/2,ry), yb=Y(f);
  const H=(r.type==='gon'||r.type==='end')?1.83:2.13;
  const levels=(r.type==='gon'||r.type==='end')?6:7;
  const put_=(mat,geo,lx,y,lz)=>{const p=T(lx,y,lz);add(f,mat,geo,p.x,yb+y,p.z,ry);};
  put_(M.perf,bx(W,H-.1,.018),0,H/2+.05,-D/2+.012);
  for(const s of [-1,1]){ put_(M.charcoal,bx(.035,H,.05),s*(W/2-.018),H/2,-D/2+.03); put_(M.charcoal,bx(.03,.12,D),s*(W/2-.016),.06,0); }
  put_(M.charcoal,bx(W,.035,.06),0,H,-D/2+.03);
  put_(M.black,bx(W,.11,D-.05),0,.055,-.02);
  const def=category(r.cat);
  const deck=[.14]; const step=(H-.14)/(levels);
  for(let i=1;i<levels;i++) deck.push(.14+i*step);
  const shelf=(y)=>{ put_(M.white,bx(W-.04,.022,D-.02),0,y-.011,0); put_(M.strip,bx(W-.04,.042,.012),0,y-.018,D/2-.006); };
  if(def.tall){ // mops and brooms: rail with hanging goods over a base shelf
    shelf(.14); stock(f,(a,y,c)=>{const p=T(a,y,c);p.y+=yb;return p;},ry,W-.04,D,.14,.4,r.cat,true);
    put_(M.steel,cyl(.012,.012,W-.05,8).rotateZ(Math.PI/2),0,1.78,.05);
    const n=Math.floor((W-.1)/.17);
    for(let i=0;i<n;i++){const it=def.list[Math.floor(rnd()*def.list.length)];const p=T(-W/2+.1+i*.17,0,.06);p.y=yb+.62;put(f,it.s.shape,p,ry,[it.s.w,it.s.h,it.s.d],0,it.color);}
    return;
  }
  const P=(a,y,c)=>{const p=T(a,y,c);p.y+=yb;return p;};
  if(r.cat==='garment'){
    shelf(.14); stock(f,P,ry,W-.04,D,.14,.3,'garment');
    shelf(1.62); stock(f,P,ry,W-.04,D,1.62,.34,'garment');
    put_(M.steel,cyl(.012,.012,W-.05,8).rotateZ(Math.PI/2),0,1.5,0);
    const tone=category('garment').colors; const n=Math.floor((W-.1)/.085);
    hanging(f,P,ry,W,D,1.47,.82,n,tone);
    return;
  }
  deck.forEach((y,i)=>{
    shelf(y);
    const clear=(i<deck.length-1?deck[i+1]-y:.36)-.035;
    stock(f,P,ry,W-.05,D,y,clear,r.cat,i===0||(r.type==='hd'&&i===1));
  });
}
export function cornerUnit(f,px,py){
  const x=L.X(f,px),z=L.Z(f,py),yb=Y(f);
  solid(f,x-.3,z-.3,x+.3,z+.3);
  add(f,M.white,bx(.6,.11,.6),x,yb+.06,z);
  for(let i=0;i<5;i++){ add(f,M.wood,cyl(.3,.3,.025,24),x,yb+.42+i*.36,z);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2; put(f,'jar',V(x+Math.cos(a)*.18,yb+.433+i*.36,z+Math.sin(a)*.18),-a,[.11,.17,.11],category('dryfruit').list[(i+k)%7].cell,'#ffffff');}}
  add(f,M.charcoal,cyl(.025,.025,2.1,8),x,yb+1.05,z);
}

// ---------- pallets, dump bins ----------
export function pallet(p){
  const f=p.f,x0=L.X(f,p.x0),x1=L.X(f,p.x1),z0=L.Z(f,p.y0),z1=L.Z(f,p.y1),yb=Y(f);
  const w=x1-x0-.02,d=z1-z0-.02,cx=(x0+x1)/2,cz=(z0+z1)/2;
  solid(f,x0,z0,x1,z1);
  add(f,M.pallet,bx(w,.03,d),cx,yb+.135,cz);
  for(const a of [-1,0,1]) for(const b of [-1,0,1]) add(f,M.pallet,bx(w*.2,.12,d*.2),cx+a*w*.39,yb+.06,cz+b*d*.39);
  const def=category(p.cat); const it=pick(def.low||def.list); const s=it.s; const cell=def.metal?'m':it.cell;
  let y=.15; const k=Math.min(1.15,Math.max(.6,.3/Math.max(s.w,s.h*.8)));
  const iw=Math.min(s.w,w/2-.02),ih=Math.min(s.h,.3),id=Math.min(s.d*1.3,d/2-.02);
  const layers=ih<.2?4:3;
  for(let l=0;l<layers;l++){ const nx=Math.max(1,Math.floor(w/(iw+.012))), nz=Math.max(1,Math.floor(d/(id+.012)));
    for(let i=0;i<nx-(l===layers-1?1:0);i++) for(let j=0;j<nz;j++)
      put(f,s.shape,V(cx+(i-(nx-1)/2+(l===layers-1?.5:0))*(iw+.012),yb+y,cz+(j-(nz-1)/2)*(id+.012)),(rnd()-.5)*.1+(j%2?Math.PI:0),[iw,ih,id],cell,it.color);
    y+=ih*.97; }
  priceCard(cx,yb+y+.1,cz,f);
}
let cards;
function priceCard(x,y,z,f){
  if(!cards) cards=[['SPECIAL OFFER','₹99'],['MEGA SAVER','₹149'],['BUY 2 GET 1','FREE'],['TODAY','₹49']].map(([a,b])=>std({map:tex(canvas(256,160,g=>{g.fillStyle='#ffd33d';g.fillRect(0,0,256,160);g.fillStyle='#a41e22';g.textAlign='center';fit(g,a,128,48,230,34,800);fit(g,b,128,128,230,76,900);})),roughness:.6}));
  const m=pick(cards);
  add(f,M.steel,cyl(.006,.006,.16,6),x,y-.06,z);
  add(f,m,new THREE.PlaneGeometry(.3,.19),x,y+.11,z+.004); add(f,m,new THREE.PlaneGeometry(.3,.19),x,y+.11,z-.004,Math.PI);
}
export function dumpBin(p){
  const f=p.f,x0=L.X(f,p.x0),x1=L.X(f,p.x1),z0=L.Z(f,p.y0),z1=L.Z(f,p.y1),yb=Y(f);
  const w=x1-x0-.03,d=z1-z0-.03,cx=(x0+x1)/2,cz=(z0+z1)/2; solid(f,x0,z0,x1,z1);
  add(f,M.charcoal,bx(w,.04,d),cx,yb+.45,cz);
  for(const a of [-1,1]) for(const b of [-1,1]) add(f,M.steel,cyl(.015,.015,.85,8),cx+a*(w/2-.02),yb+.43,cz+b*(d/2-.02));
  for(const y of [.6,.72,.84]){ for(const a of [-1,1]){ add(f,M.steel,bx(.012,.012,d),cx+a*w/2,yb+y,cz); add(f,M.steel,bx(w,.012,.012),cx,yb+y,cz+a*d/2);} }
  const cat=p.cat||pick(['handloom','plastic','toys','cleaning']); const def=category(cat);
  for(let i=0;i<Math.floor(w*d*130);i++){const it=pick(def.list);const s=it.s;const k=Math.min(1,.2/Math.max(s.w,s.h,s.d));
    put(f,s.shape,V(cx+(rnd()-.5)*(w-.22),yb+.47+rnd()*.24,cz+(rnd()-.5)*(d-.22)),rnd()*6.3,[s.w*k,s.h*k,s.d*k],def.metal?'m':it.cell,it.color);}
  priceCard(cx,yb+1.02,cz,f);
}

// ---------- billing ----------
export function checkout(groups,i,px,py){
  const f=0,cx=L.X(f,px),cz=L.Z(f,py);
  const bx0=cx-.48;
  solid(f,bx0,cz-.74,bx0+.56,cz+.74);
  add(f,M.red,rbx(.54,.84,1.46,.05),bx0+.28,.44,cz);
  add(f,M.black,bx(.5,.08,1.4),bx0+.28,.04,cz);
  add(f,M.steel,rbx(.6,.045,1.52,.015),bx0+.28,.885,cz);
  add(f,M.black,bx(.36,.012,.72),bx0+.28,.915,cz-.3);                   // belt
  add(f,M.black,bx(.3,.03,.3),bx0+.28,.92,cz+.25);                      // scanner window
  add(f,M.charcoal,rbx(.11,.07,.17,.02),bx0+.42,1.0,cz+.27);             // hand scanner
  add(f,M.charcoal,cyl(.02,.03,.28,8),bx0+.4,1.04,cz+.55);
  add(f,M.black,rbx(.05,.27,.4,.01),bx0+.4,1.28,cz+.55);
  add(f,M.screen,new THREE.PlaneGeometry(.36,.23),bx0+.428,1.28,cz+.55,Math.PI/2);
  add(f,M.white,rbx(.16,.14,.18,.02),bx0+.16,.98,cz+.62);                // receipt printer
  add(f,M.black,bx(.34,.1,.36),bx0+.66,.78,cz+.45);                     // cash drawer shelf
  add(f,M.charcoal,bx(.36,.86,.05),bx0+.68,.43,cz+.72);
  add(f,M.steel,cyl(.014,.014,1.2,8),bx0+.04,1.5,cz-.66);
  const s=signTexture(String(i+1),'BILLING',{w:256,h:256});
  plane(f,groups,s,.3,.3,V(bx0+.04,2.22,cz-.655),0,{double:true,glow:.5});
}
export function impulse(px,py){
  const x=L.X(0,px),z=L.Z(0,py); solid(0,x-.4,z-.15,x+.4,z+.15);
  add(0,M.black,bx(.8,.1,.3),x,.05,z);
  add(0,M.perf,bx(.8,1.05,.02),x,.62,z);
  const def=['biscuit','grooming','oral','sweets'];
  for(const s of [-1,1]) for(const [k,y] of [.14,.46,.76].entries()){
    add(0,M.white,bx(.78,.018,.14),x,y,z+s*.08); add(0,M.strip,bx(.78,.035,.008),x,y-.012,z+s*.153);
    const c=category(def[(k+(s>0?1:0))%4]); let lx=-.37;
    while(lx<.34){const it=pick(c.list);const sc=Math.min(1,.22/it.s.h,.11/it.s.d);const w=it.s.w*sc; if(lx+w>.38)break; put(0,it.s.shape,V(x+lx+w/2,y+.01,z+s*.085),s>0?0:Math.PI,[w,it.s.h*sc,it.s.d*sc],it.cell,it.color);lx+=w+.012;}
  }
}
// ---------- chiller / freezer ----------
export function chiller(groups,c){
  const x0=L.X(0,c.x0)+.01,x1=L.X(0,c.x1)-.01,z0=L.Z(0,568),z1=L.Z(0,607);
  solid(0,x0,z0,x1,z1);
  const w=x1-x0,cx=(x0+x1)/2,d=z1-z0,cz=(z0+z1)/2,H=2.05;
  add(0,M.charcoal,bx(w,.26,d),cx,.13,cz); add(0,M.charcoal,bx(w,.28,d),cx,H-.02,cz);
  add(0,M.white,bx(w,H,.05),cx,H/2,z1-.03);
  for(const s of [x0+.025,x1-.025]) add(0,M.charcoal,bx(.05,H,d),s,H/2,cz);
  const doors=Math.max(1,Math.round(w/.62));
  const dw=(w-.1)/doors;
  for(let i=0;i<doors;i++){
    const dx=x0+.05+dw*(i+.5);
    add(0,M.glass,new THREE.PlaneGeometry(dw-.04,1.55),dx,1.07,z0+.015);
    add(0,M.steel,bx(.022,1.6,.03),dx-dw/2,1.07,z0+.02); add(0,M.steel,bx(.022,1.6,.03),dx+dw/2,1.07,z0+.02);
    add(0,M.steel,bx(.025,.5,.03),dx+dw/2-.07,1.1,z0-.02);
    add(0,M.glow,bx(.015,1.5,.015),dx-dw/2+.03,1.07,z0+.07);
  }
  const frozen=c.type==='freezer';
  const names=frozen?[['Green Peas','pouch',.18,.2,.08,'#2d7d46'],['Ice Cream','tub',.14,.11,.14,'#d86a8f'],['French Fries','pouch',.2,.26,.09,'#d9a21b'],['Paratha','box',.2,.06,.2,'#b5651d'],['Sweet Corn','pouch',.16,.2,.07,'#e0b400'],['Kulfi','box',.14,.2,.08,'#7a4fa0']]
    :[['Toned Milk','box',.075,.2,.075,'#1f62a8'],['Curd','tub',.11,.09,.11,'#f2f2ee'],['Paneer','pack',.15,.05,.1,'#e8e2d0'],['Cola','bottle',.075,.3,.075,'#7a1016'],['Orange Juice','box',.09,.24,.07,'#e8860c'],['Water','bottle',.07,.27,.07,'#bfe2f5'],['Lassi','bottle',.065,.19,.065,'#f4ead2'],['Butter','box',.14,.07,.08,'#f2c31b'],['Lemon Drink','can',.066,.13,.066,'#8fbf2f']];
  if(!frozenCache[c.type]) frozenCache[c.type]=names.map((n,k)=>({n,cell:labelFor(n[0],n[5],'#ffffff',k)}));
  [.3,.68,1.06,1.44].forEach((y,l)=>{
    add(0,M.steel,bx(w-.1,.015,d-.16),cx,y-.008,cz+.03); add(0,M.strip,bx(w-.1,.035,.008),cx,y-.012,z0+.085);
    let x=x0+.08;
    while(x<x1-.12){const it=pick(frozenCache[c.type]);const [,shape,bw,bh,bd]=it.n;const n=2+Math.floor(rnd()*3);
      for(let i=0;i<n&&x+bw<x1-.07;i++){for(let r=0;r<2;r++) put(0,shape,V(x+bw/2,y,z0+.1+bd/2+r*(bd+.015)),Math.PI,[bw,bh,bd],it.cell,'#ffffff',r>0);x+=bw+.01;}
      x+=.025; if(x+.08>=x1-.07)break;}
  });
  plane(0,groups,signTexture(frozen?'FROZEN FOODS':'CHILLED · DAIRY & DRINKS',null,{w:1024,h:160,bg:'#0e4f73',accent:'#8fdcff'}),w-.08,.22,V(cx,H-.02,z0-.012),Math.PI,{glow:.6});
}
const frozenCache={};

// ---------- garments floor furniture ----------
export function browser4(px,py){
  const x=L.X(1,px),z=L.Z(1,py),yb=Y(1); solid(1,x-.36,z-.36,x+.36,z+.36);
  add(1,M.steel,cyl(.025,.025,1.405,10),x,yb+.7,z); add(1,M.charcoal,cyl(.2,.23,.04,20),x,yb+.02,z);
  const colors=category('garment').colors;
  for(let k=0;k<4;k++){const a=k*Math.PI/2+.35; const dx=Math.cos(a),dz=Math.sin(a);
    add(1,M.steel,bx(.42,.02,.02),x+dx*.21,yb+1.38-(k%2)*.14,z+dz*.21,-a);
    const col=pick(colors);
    for(let i=0;i<5;i++){const r=.13+i*.062,h=1.38-(k%2)*.14; const p=V(x+dx*r,yb+h-.78,z+dz*r);
      put(1,'tshirt',p,-a+Math.PI/2,[.38,.74,.04],0,col); put(1,'hanger',p,-a+Math.PI/2,[.38,.74,.04],0,'#ffffff');}}
}
export function browser1(px,py){
  const x=L.X(1,px),z=L.Z(1,py),yb=Y(1),len=1.3; solid(1,x-.25,z-len/2,x+.25,z+len/2);
  add(1,M.steel,bx(.02,.02,len),x,yb+1.405,z);
  for(const s of [-1,1]){add(1,M.steel,cyl(.018,.018,1.4,8),x,yb+.7,z+s*len/2); add(1,M.steel,bx(.5,.025,.03),x,yb+.015,z+s*len/2);}
  const colors=category('garment').colors;
  for(let i=0;i<15;i++){const p=V(x,yb+.52,z-len/2+.08+i*.081); const c=colors[(Math.floor(i/3)+(py|0))%colors.length];
    put(1,'tshirt',p,Math.PI/2*0+(rnd()-.5)*.12,[.45,.85,.045],0,c); put(1,'hanger',p,0,[.45,.85,.045],0,'#ffffff');}
}
export function stepTable(px,py){
  const x=L.X(1,px),z=L.Z(1,py),yb=Y(1); solid(1,x-.66,z-.66,x+.66,z+.66);
  const tiers=[[1.34,1.26,.42],[1.0,.86,.66],[.66,.46,.9]];
  tiers.forEach(([w,d,h],i)=>{add(1,M.wood,rbx(w,.05,d,.012),x,yb+h,z);
    const prev=i?tiers[i-1][2]:0; for(const a of[-1,1])for(const b of[-1,1]) add(1,M.charcoal,bx(.04,h-prev,.04),x+a*(w/2-.05),yb+prev+(h-prev)/2,z+b*(d/2-.05));});
  const colors=category('garment').colors;
  const stack=(dx,dz,y)=>{const c=pick(colors);for(let j=0;j<4;j++) put(1,'fold',V(x+dx,yb+y+.026+j*.05,z+dz),(rnd()-.5)*.08,[.28,.05,.17],0,c);};
  for(const dx of [-.5,-.17,.17,.5]){stack(dx,.53,.42);stack(dx,-.53,.42);}
  for(const dx of [-.32,0,.32]){stack(dx,.32,.66);stack(dx,-.32,.66);}
  for(const dx of [-.16,.16]){stack(dx,.1,.9);stack(dx,-.1,.9);}
}
// ---------- grocery bins and weighing table ----------
export function groceryBins(){
  const x0=L.X(0,387),x1=L.X(0,429),z0=L.Z(0,220),z1=L.Z(0,345); solid(0,x0,z0,x1,z1);
  const cx=(x0+x1)/2,w=x1-x0,n=6,dz=(z1-z0)/n;
  const fills=['#ece6d2','#d9b24a','#c9762f','#b7452c','#e8dcb4','#8a9a4a','#f1efe8','#a5713f','#d8c08a','#6e3b25','#e3a52f','#c9c2a8'];
  const grain=new THREE.IcosahedronGeometry(1,0);
  const im=[];
  for(let i=0;i<n;i++) for(const s of[-1,1]){
    const z=z0+dz*(i+.5),x=cx+s*w/4, col=fills[(i*2+(s>0?1:0))%fills.length];
    add(0,M.white,bx(w/2-.03,.05,dz-.03),x,.55,z);
    for(const a of[-1,1]){add(0,M.white,bx(.018,.3,dz-.03),x+a*(w/4-.022),.7,z);add(0,M.white,bx(w/2-.03,.3,.018),x,.7,z+a*(dz/2-.022));}
    const m=new THREE.MeshStandardMaterial({color:col,roughness:.85,flatShading:true});
    add(0,m,new THREE.SphereGeometry(1,16,8,0,6.3,0,1.57).scale(w/4-.04,.08,dz/2-.04),x,.79,z);
    for(let k=0;k<130;k++){const a=rnd()*6.3,r=Math.sqrt(rnd());const lx=Math.cos(a)*r*(w/4-.05),lz=Math.sin(a)*r*(dz/2-.05);
      add(0,m,grain.clone().scale(.012,.009,.012),x+lx,.795+.08*Math.sqrt(Math.max(0,1-r*r)),z+lz);}
    add(0,M.strip,bx(.008,.06,dz-.05),x+s*(w/4-.01),.84,z);
  }
  for(let i=0;i<=n;i+=2) for(const a of[-1,0,1]) add(0,M.blue,bx(.03,.55,.03),cx+a*(w/2-.02),.28,Math.min(z1-.02,z0+dz*i+.02));
  add(0,M.blue,bx(w,.03,z1-z0),cx,.2,(z0+z1)/2);
}
export function weighing(){
  const x=L.X(0,409),z=L.Z(0,205); solid(0,x-.42,z-.28,x+.42,z+.28);
  add(0,M.charcoal,rbx(.8,.86,.5,.02),x,.43,z); add(0,M.wood,rbx(.86,.04,.55,.01),x,.89,z);
  add(0,M.white,rbx(.34,.11,.3,.02),x-.1,.97,z); add(0,M.steel,rbx(.3,.02,.26,.008),x-.1,1.04,z);
  add(0,M.white,rbx(.14,.14,.05,.01),x+.25,1.1,z); add(0,M.screen,new THREE.PlaneGeometry(.12,.08),x+.25,1.12,z+.027);
}
export function verticalBins(){
  for(const [a,b] of [[236,262],[263,289]]){
    const x0=L.X(0,a),x1=L.X(0,b),z0=L.Z(0,815),z1=L.Z(0,830),cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0-.03;
    solid(0,x0,z0,x1,z1);
    for(const s of[-1,1]) add(0,M.charcoal,bx(.02,1.6,.04),cx+s*w/2,.8,z1-.03);
    const c=category('biscuit');
    [.2,.55,.9,1.25].forEach(y=>{ add(0,M.charcoal,bx(w,.015,.3),cx,y,cz); for(const k of[.06,.12]) add(0,M.charcoal,bx(w,.012,.012),cx,y+k,cz-.15);
      for(let i=0;i<12;i++){const it=pick(c.list);put(0,it.s.shape,V(cx+(rnd()-.5)*(w-.16),y+.02+rnd()*.04,cz+(rnd()-.5)*.14),Math.PI+(rnd()-.5),[.11,.11,.05],it.cell,'#ffffff');}});
  }
}
// ---------- queue rail, carts, baskets, misc ----------
export function rail(){
  const x=L.X(0,367); for(const py of [687,753,818]) add(0,M.steel,cyl(.025,.025,1.0,10),x,.5,L.Z(0,py));
  const z0=L.Z(0,687),z1=L.Z(0,818); for(const y of[.55,.98]) add(0,M.blue,cyl(.022,.022,z1-z0,8).rotateX(Math.PI/2),x,y,(z0+z1)/2);
  solid(0,x-.03,z0,x+.03,z1);
}
export function cart(f,x,z,ry,filled){
  const T=local(x,z,ry),yb=Y(f);
  const p=(mat,geo,lx,y,lz,r=0)=>{const q=T(lx,y,lz);add(f,mat,geo,q.x,yb+y,q.z,ry+r);};
  for(const s of[-1,1]){ for(let i=0;i<=8;i++) p(M.steel,bx(.008,.34,.008),s*(.25-.0),.74,-.36+i*.09);
    for(const y of[.57,.74,.91]) p(M.steel,bx(.012,.012,.74),s*.25,y,0); p(M.steel,bx(.02,.02,.8),s*.22,.2,0);
    p(M.steel,bx(.02,.82,.02),s*.22,.6,-.38);
    for(const k of[-.33,.33]){p(M.black,cyl(.06,.06,.04,12).rotateZ(Math.PI/2),s*.22,.06,k); p(M.steel,bx(.015,.14,.015),s*.22,.13,k);} }
  for(let i=0;i<=5;i++){ for(const k of[-.37,.37]) p(M.steel,bx(.008,.34,.008),-.25+i*.1,.74,k); p(M.steel,bx(.008,.008,.74),-.25+i*.1,.57,0);}
  for(const y of[.74,.91]) for(const k of[-.37,.37]) p(M.steel,bx(.5,.012,.012),0,y,k);
  p(M.red,cyl(.018,.018,.54,10).rotateZ(Math.PI/2),0,1.02,-.42);
  for(const s of[-1,1]) p(M.steel,bx(.016,.14,.016),s*.24,.96,-.4);
  if(filled){const cats=['cereal','noodles','detergent','grains','biscuit'];for(let i=0;i<14;i++){const c=category(pick(cats));const it=pick(c.list);const q=T((rnd()-.5)*.34,.58+rnd()*.12,(rnd()-.5)*.55);q.y+=yb;
    put(f,it.s.shape,q,rnd()*6,[it.s.w*.8,it.s.h*.8,it.s.d*.8],it.cell,it.color);}}
}
export function basketStack(f,x,z){
  const yb=Y(f); solid(f,x-.25,z-.2,x+.25,z+.2);
  for(let i=0;i<6;i++){const y=.05+i*.07; add(f,M.red,bx(.44,.02,.3),x,yb+y,z);
    for(const s of[-1,1]){add(f,M.red,bx(.46,.05,.018),x,yb+y+.11,z+s*.16);add(f,M.red,bx(.018,.05,.32),x+s*.22,yb+y+.11,z);}
    for(let k=-4;k<=4;k++) for(const s of[-1,1]) add(f,M.red,bx(.012,.12,.012),x+k*.05,yb+y+.055,z+s*.155);}
  add(f,M.black,new THREE.TorusGeometry(.19,.012,6,18,Math.PI),x,yb+.55,z);
}
