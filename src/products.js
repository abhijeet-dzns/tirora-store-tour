import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {canvas,tex,rnd,pick,fit,FONT,noise} from './textures.js';

// ---------- geometry (unit size: 1 wide, 1 tall (base at 0), 1 deep) ----------
const paint=(g,c='#ffffff')=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const col=new THREE.Color(c);a.set([col.r,col.g,col.b],i*3);}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;};
const strip=g=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.02+u.getX(i)*.03,.5);return g;};
const ni=g=>g.index?g.toNonIndexed():g;
const merge=list=>mergeGeometries(list.map(ni),false);
function box(){const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);const u=g.attributes.uv;
  for(let i=0;i<u.count;i++){const face=Math.floor(i/4);if(face!==4){u.setXY(i,.02+u.getX(i)*.04,u.getY(i)*.9+.05);}}
  return paint(g);}
function lathe(profile,seg=10,cap){const g=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p[0]*.5,p[1])),seg,Math.PI,Math.PI*2);
  paint(g);const p=g.attributes.position,c=g.attributes.color,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const y=p.getY(i);u.setXY(i,Math.min(.98,Math.max(.02,(u.getX(i)-.5)*1.8+.5)),y);if(cap!=null&&y>cap){const k=new THREE.Color('#8d1f26');c.setXYZ(i,k.r,k.g,k.b);u.setXY(i,.03,.5);}}
  g.computeVertexNormals();return g;}
function pouch(){const g=new THREE.BoxGeometry(1,1,1,4,6,1);const p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=y+.5;const fill=t>.82?Math.max(.08,1-(t-.82)*6):(t<.08?.6:1);
    const bulge=(1-Math.abs(x)*1.1)*fill;p.setXYZ(i,x*(t>.9?.94:1),t,z*Math.max(.1,bulge*1.15));
    if(Math.abs(g.attributes.normal.getZ(i))<.5)u.setXY(i,.03,.5);}
  g.computeVertexNormals();return paint(g);}
function soft(r=.22,seg=2){const g=new RoundedBoxGeometry(1,1,1,seg,r).translate(0,.5,0);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){if(n.getZ(i)>.6)u.setXY(i,p.getX(i)+.5,p.getY(i));else u.setXY(i,.03,.5);}return paint(g);}
function tshirt(){const s=new THREE.Shape();const P=[[-.14,1],[-.34,.96],[-.5,.72],[-.37,.65],[-.3,.77],[-.3,0],[.3,0],[.3,.77],[.37,.65],[.5,.72],[.34,.96],[.14,1],[0,.92]];
  s.moveTo(...P[0]);P.slice(1).forEach(p=>s.lineTo(...p));const g=new THREE.ExtrudeGeometry(s,{depth:.6,bevelEnabled:true,bevelSize:.012,bevelThickness:.2,bevelSegments:1});
  g.translate(0,0,-.3);return paint(strip(g));}
function hanger(){const a=new THREE.TorusGeometry(.04,.008,4,8,4.5).translate(0,1.07,0),b=new THREE.BoxGeometry(.56,.012,.2).translate(0,.99,0);return paint(strip(merge([a,b])),'#77797d');}
function broom(){return merge([paint(strip(new THREE.CylinderGeometry(.09,.09,.86,6).translate(0,.57,0))),paint(strip(new THREE.CylinderGeometry(.18,.5,.24,8).translate(0,.12,0)),'#cfa35c')]);}
function mop(){return merge([paint(strip(new THREE.CylinderGeometry(.08,.08,.88,6).translate(0,.56,0)),'#c9ccd1'),paint(strip(new THREE.SphereGeometry(.5,9,6).scale(1,.24,1).translate(0,.12,0)))]);}
function mug(){return merge([lathe([[0,0],[.7,0],[.76,1],[.66,1],[.6,.12],[0,.1]],10),paint(strip(new THREE.TorusGeometry(.2,.055,5,10).translate(.4,.52,0)))]);}
function backpack(){const a=soft(.3,2),b=soft(.3,1).scale(.74,.45,.4).translate(0,.06,.5),h=paint(strip(new THREE.TorusGeometry(.16,.035,5,10,Math.PI).translate(0,.98,0)),'#333');return merge([a,b,h]);}
function toy(){const q=(g,c)=>paint(strip(g),c);return merge([q(new THREE.SphereGeometry(.34,10,8).translate(0,.34,0),'#fff'),q(new THREE.SphereGeometry(.26,10,8).translate(0,.76,0),'#fff'),
  q(new THREE.SphereGeometry(.09,6,5).translate(-.2,.98,0),'#fff'),q(new THREE.SphereGeometry(.09,6,5).translate(.2,.98,0),'#fff'),q(new THREE.SphereGeometry(.045,5,4).translate(-.09,.8,.24),'#111'),
  q(new THREE.SphereGeometry(.045,5,4).translate(.09,.8,.24),'#111'),q(new THREE.SphereGeometry(.12,8,6).translate(-.34,.45,.08),'#ddd'),q(new THREE.SphereGeometry(.12,8,6).translate(.34,.45,.08),'#ddd')]);}
export const GEO={
  box:box(),
  bottle:lathe([[0,0],[.9,0],[1,.05],[1,.62],[.78,.74],[.36,.85],[.36,.91],[.44,.92],[.44,1],[0,1]],10,.905),
  jar:lathe([[0,0],[.94,0],[1,.06],[1,.76],[.82,.84],[.9,.85],[.9,1],[0,1]],10,.845),
  can:lathe([[0,0],[.95,0],[1,.04],[1,.96],[.92,1],[0,.98]],12),
  tube:lathe([[0,0],[.7,0],[.7,.16],[1,.18],[.95,.7],[.2,1],[0,1]],8),
  tub:lathe([[0,0],[.78,0],[1,.9],[1.04,.92],[1.04,1],[0,1]],12,.9),
  pouch:pouch(), sack:soft(.3,2), fold:soft(.18,1), pack:soft(.1,1),
  tshirt:tshirt(), hanger:hanger(), broom:broom(), mop:mop(), mug:mug(), backpack:backpack(), toy:toy(),
  pot:lathe([[0,0],[.86,0],[1,.1],[1,.82],[.9,.86],[1.06,.9],[.6,.95],[.14,.96],[.14,1],[0,1]],14),
  tumbler:lathe([[0,0],[.66,0],[.92,1],[.84,1],[.6,.08],[0,.06]],12),
  bowl:lathe([[0,0],[.45,0],[.8,.3],[1,1],[.92,1],[.7,.4],[0,.25]],14),
  plate:lathe([[0,0],[.68,0],[1,.8],[.96,1],[.66,.4],[0,.35]],16),
  bucket:lathe([[0,0],[.74,0],[1,.94],[1.06,.96],[1.06,1],[.94,.98],[.7,.06],[0,.06]],14),
  roll:lathe([[.3,0],[1,0],[1,1],[.3,1],[.3,0]],12),
};

// ---------- fictional packaging atlas ----------
const N=24, CELL=128;
const atlasCanvas=document.createElement('canvas');atlasCanvas.width=atlasCanvas.height=N*CELL;
const actx=atlasCanvas.getContext('2d');actx.fillStyle='#fff';actx.fillRect(0,0,N*CELL,N*CELL);
let next=1; // cell 0 stays white (tinted items)
const BRANDS=['Anaya','Kisan Ghar','Suvarna','Nimbu & Co','Aarohi','GreenLeaf','Sahyadri','Meadow','PureNest','Tarang','Chandan','Utsav','Vanya','Sparkle','Morning Star','Zesta','Rasoi Raja','Swad','Amrit','Lotus Valley','Kiran','Bloom','Crispo','Frostia'];
export function label(name,bg,fg,style){
  const i=next++; if(next>=N*N) next=1;
  const x=(i%N)*CELL,y=Math.floor(i/N)*CELL,g=actx;g.save();g.translate(x,y);g.beginPath();g.rect(0,0,CELL,CELL);g.clip();
  g.fillStyle=bg;g.fillRect(0,0,CELL,CELL);
  const gr=g.createLinearGradient(0,0,CELL,0);gr.addColorStop(.1,'rgba(255,255,255,0)');gr.addColorStop(.45,'rgba(255,255,255,.22)');gr.addColorStop(.9,'rgba(0,0,0,.14)');
  g.fillStyle=gr;g.fillRect(10,0,CELL-10,CELL);
  const brand=pick(BRANDS);g.textAlign='center';
  g.fillStyle=style%2?'#fff':'rgba(255,255,255,.93)';
  if(style%3===0){g.beginPath();g.ellipse(68,30,52,19,0,0,7);g.fill();}else g.fillRect(14,12,108,34);
  g.fillStyle='#8a1620';fit(g,brand,68,37,96,20,800);
  g.fillStyle=fg;fit(g,name.toUpperCase(),68,68,108,21,800);
  // artwork
  const hue=rnd()*360;
  const art=Math.floor(rnd()*3), tone=()=>`hsl(${hue+rnd()*40},70%,${45+rnd()*30}%)`;
  if(art===0) for(let k=0;k<26;k++){g.fillStyle=tone();g.beginPath();g.ellipse(34+rnd()*68,94+rnd()*14-Math.abs(k-13)*.3,7,3.6,rnd()*3,0,7);g.fill();}       // grains / nuts
  else if(art===1){g.fillStyle=tone();g.beginPath();g.moveTo(10,82);g.bezierCurveTo(50,66,80,112,128,82);g.lineTo(128,110);g.bezierCurveTo(80,130,50,84,10,108);g.fill();} // wave
  else for(let k=0;k<5;k++){g.fillStyle=`hsl(${95+rnd()*40},55%,${30+rnd()*25}%)`;g.save();g.translate(68,100);g.rotate(-1.3+k*.65);g.beginPath();g.ellipse(0,-13,6,15,0,0,7);g.fill();g.restore();} // leaves
  g.fillStyle=fg;g.font=`600 10px ${FONT}`;g.fillText(pick(['NET WT. 500 g','NET WT. 1 kg','200 g','1 L','PREMIUM QUALITY','FRESH PACK','NET QTY 250 g']),68,120);
  g.restore();return i;
}
const sku=(shape,w,h,d,o={})=>({shape,w,h,d,...o});
// category → definition. names are generic product types; brands are invented.
const C={
 grains:{names:['Basmati Rice','Wheat Atta','Toor Dal','Moong Dal','Chana Dal','Poha','Sugar','Besan','Rava','Urad Dal'],sk:[['sack',.26,.34,.13],['pouch',.19,.27,.09],['pouch',.22,.3,.1]],low:['sack',.34,.42,.22]},
 oil:{names:['Sunflower Oil','Groundnut Oil','Soyabean Oil','Mustard Oil','Cow Ghee','Rice Bran Oil'],sk:[['bottle',.09,.3,.09],['jar',.11,.17,.11],['pouch',.14,.21,.07],['box',.17,.3,.12]],low:['can',.24,.34,.24]},
 handwash:{names:['Hand Wash','Aloe Wash','Neem Wash','Sanitiser','Lemon Wash'],sk:[['bottle',.085,.22,.065],['pouch',.14,.21,.06]],low:['bottle',.18,.34,.14]},
 detergent:{names:['Detergent','Matic Liquid','Dish Gel','Floor Cleaner','Toilet Cleaner','Glass Cleaner','Washing Bar'],sk:[['bottle',.1,.29,.08],['box',.2,.27,.08],['pouch',.2,.27,.09],['tub',.13,.11,.13]],low:['sack',.3,.36,.18]},
 instant:{names:['Idli Mix','Dosa Mix','Gulab Jamun','Upma Mix','Khaman Mix'],sk:[['box',.13,.19,.05],['pouch',.14,.2,.05]]},
 sweets:{names:['Bhujia Sev','Mixture','Chivda','Soan Papdi','Chakli','Laddoo','Potato Chips','Banana Chips'],sk:[['pouch',.17,.24,.08],['box',.19,.11,.13],['jar',.12,.17,.12],['pouch',.2,.28,.1]]},
 dryfruit:{names:['Almonds','Cashews','Raisins','Pistachio','Dates','Walnuts','Anjeer'],sk:[['jar',.11,.15,.11],['box',.17,.09,.12],['pouch',.14,.2,.06]]},
 tea:{names:['Assam Tea','Green Tea','Filter Coffee','Instant Coffee','Masala Chai'],sk:[['box',.11,.18,.07],['jar',.09,.15,.09],['pouch',.13,.2,.06]]},
 bakery:{names:['Milk Bread','Rusk','Fruit Cake','Khari','Pav','Muffins','Toast'],sk:[['pack',.24,.12,.13],['box',.18,.09,.12],['pouch',.19,.16,.11]]},
 biscuit:{names:['Butter Cookies','Cream Biscuit','Glucose','Marie','Choco Fill','Crackers'],sk:[['box',.19,.07,.07],['box',.14,.19,.05],['pouch',.17,.12,.07],['can',.14,.17,.14]]},
 noodles:{names:['Noodles','Pasta','Mango Jam','Tomato Sauce','Peanut Butter','Choco Spread','Vermicelli'],sk:[['pouch',.17,.17,.07],['bottle',.08,.26,.08],['jar',.09,.13,.09],['box',.16,.2,.05]]},
 cereal:{names:['Corn Flakes','Muesli','Oats','Choco Loops','Milk Mix','Health Drink'],sk:[['box',.2,.29,.07],['jar',.13,.21,.13],['box',.15,.23,.07]]},
 oral:{names:['Toothpaste','Tooth Brush','Mouthwash','Tooth Powder'],sk:[['box',.2,.05,.045],['box',.06,.23,.03],['bottle',.08,.2,.055]]},
 masala:{names:['Chilli Powder','Turmeric','Garam Masala','Coriander','Jeera','Black Pepper','Cardamom'],sk:[['box',.09,.15,.05],['pouch',.12,.18,.05],['jar',.075,.12,.075]]},
 grooming:{names:['Shave Foam','Razor','After Shave','Beard Oil','Deodorant'],sk:[['can',.065,.21,.065],['box',.09,.2,.04],['bottle',.07,.16,.05]]},
 skin:{names:['Face Cream','Body Lotion','Face Wash','Sunscreen','Talc'],sk:[['tube',.07,.17,.045],['jar',.085,.075,.085],['bottle',.08,.21,.055],['box',.08,.15,.06]]},
 haircare:{names:['Shampoo','Conditioner','Hair Oil','Hair Colour','Serum'],sk:[['bottle',.085,.24,.06],['bottle',.07,.18,.07],['box',.09,.17,.05]]},
 bath:{names:['Bath Soap','Body Wash','Sandal Soap','Neem Soap','Loofah'],sk:[['box',.1,.06,.06],['bottle',.09,.24,.065],['box',.19,.09,.06]]},
 plastic:{plain:1,sk:[['tub',.27,.17,.27],['bucket',.26,.24,.26],['jar',.14,.24,.14],['bowl',.26,.1,.26],['pack',.3,.14,.24],['bottle',.09,.28,.09]],low:['bucket',.34,.34,.34],colors:['#2f7fc1','#d5453f','#3d9b6a','#e9a13b','#8e6bbd','#e8e4da','#2bb3b0','#e2739b']},
 party:{names:['Balloons','Party Caps','Candles','Ribbons','Confetti','Banner'],sk:[['pouch',.17,.23,.03],['box',.12,.2,.08],['tumbler',.09,.13,.09]]},
 baby:{names:['Diapers','Baby Wipes','Baby Lotion','Baby Powder','Feeding Bottle','Baby Soap'],sk:[['sack',.3,.26,.16],['pack',.19,.09,.11],['bottle',.08,.2,.055],['box',.09,.19,.07]],low:['sack',.38,.34,.22]},
 sanitary:{names:['Sanitary Pads','Panty Liners','Tissues','Toilet Roll'],sk:[['pack',.19,.23,.1],['box',.23,.11,.12],['roll',.11,.11,.11],['sack',.22,.25,.14]]},
 repellent:{names:['Mosquito Coil','Vaporiser','Insect Spray','Roach Gel','Liquid Refill'],sk:[['box',.13,.14,.04],['can',.07,.26,.07],['box',.08,.17,.07]]},
 freshener:{names:['Room Spray','Lavender','Car Freshener','Air Gel','Sandal Spray'],sk:[['can',.065,.24,.065],['box',.11,.13,.07],['jar',.09,.09,.09]]},
 poojasam:{names:['Agarbatti','Dhoop','Camphor','Kumkum','Haldi','Cotton Wicks'],sk:[['box',.07,.26,.05],['box',.12,.1,.07],['jar',.08,.1,.08],['pouch',.13,.17,.04]]},
 pooja:{metal:'#c89b4b',sk:[['bowl',.17,.07,.17],['tumbler',.08,.13,.08],['plate',.27,.035,.27],['pot',.14,.19,.14]],colors:['#d8aa52','#c8903c','#e1bd70','#b97a3e']},
 disposable:{names:['Paper Cups','Paper Plates','Napkins','Foil Roll','Cling Film','Spoons'],sk:[['can',.1,.24,.1],['pack',.24,.06,.24],['box',.28,.07,.07],['pouch',.19,.2,.06]]},
 crockery:{plain:1,sk:[['plate',.26,.04,.26],['bowl',.18,.08,.18],['mug',.1,.11,.1],['pot',.2,.17,.2]],colors:['#f4f1ea','#f4f1ea','#dfe8ee','#b9d0c9','#e7c9b8','#2d4f7c']},
 mugs:{plain:1,sk:[['mug',.11,.12,.11],['mug',.1,.1,.1],['box',.24,.15,.18]],colors:['#f4f1ea','#c23b3b','#2b5c8f','#e3a72f','#2f7d5c','#222428','#e59ab0']},
 steel:{metal:'#d5d8dc',sk:[['pot',.24,.18,.24],['tumbler',.085,.13,.085],['bowl',.2,.08,.2],['plate',.28,.035,.28],['can',.16,.21,.16]],low:['pot',.36,.32,.36],colors:['#e3e6e9','#d3d6da','#c6cacf']},
 toys:{toy:1,names:['Race Car','Building Set','Doll House','Puzzle','Robot','Cricket Set'],sk:[['box',.24,.18,.09],['toy',.19,.25,.15],['box',.17,.26,.08],['toy',.14,.19,.11]],colors:['#d9a066','#f0e2cf','#e58fb0','#8fb8e5','#a5d68f','#f2c14e']},
 handloom:{cloth:1,sk:[['fold',.3,.11,.3],['fold',.34,.09,.3],['fold',.26,.14,.28]],stack:1,colors:['#8b2f3a','#1f4e6b','#c58b2b','#3f6b45','#6b3f70','#d8cbb3','#b9534a','#2f3b52']},
 garment:{cloth:1,sk:[['fold',.27,.06,.29],['fold',.3,.055,.3]],stack:1,colors:['#20344f','#6b1f2a','#e7e2d8','#3e5c4a','#b88a44','#3b3d42','#7d9bbd','#c46a5a','#f0f0ee']},
 stationery:{names:['Notebook','Gel Pens','Colour Set','Geometry Box','Glue','Files','Sketch Pad'],sk:[['box',.16,.23,.03],['box',.1,.19,.035],['box',.2,.1,.05],['tumbler',.09,.12,.09]]},
 bags:{plain:1,cloth:1,sk:[['backpack',.3,.38,.15],['backpack',.26,.32,.13],['fold',.3,.22,.12]],gap:.04,colors:['#c23a45','#1f3f75','#2a2d33','#e07a2c','#3c7a62','#7a4a93','#d66a9a']},
 cleaning:{plain:1,sk:[['pouch',.14,.2,.06],['pack',.2,.09,.11],['bottle',.09,.27,.07],['roll',.12,.2,.12]],colors:['#3d9b6a','#e9a13b','#2f7fc1','#d5453f','#e8e4da']},
 mops:{plain:1,sk:[['broom',.24,1.05,.14],['mop',.24,1.15,.2]],low:['bucket',.3,.28,.3],tall:1,colors:['#2f7fc1','#d5453f','#3d9b6a','#e9a13b','#8e6bbd']},
};
const PALETTE=['#c62f36','#1f5fa8','#1f7a4d','#e59b1e','#6a3d9a','#d65a1f','#0f7f8a','#8a5a2b','#b32d6b','#2c3e66','#e7c52f','#7aa533','#f1ead8','#a41e22','#127a9e','#f4f4f2'];
const built={};
export function category(name){
  if(built[name]) return built[name];
  const c=C[name]||C.grains, list=[];
  if(c.names){
    let k=0;
    for(const n of c.names){ const bg=pick(PALETTE),fg=['#f1ead8','#f4f4f2','#e7c52f'].includes(bg)?'#3a1a12':'#ffffff';
      const base=c.sk[k%c.sk.length]; list.push({s:sku(...base),cell:label(n,bg,fg,k),color:'#ffffff'});
      const b2=c.sk[(k+1)%c.sk.length]; if(list.length<14) list.push({s:sku(...b2),cell:label(n,pick(PALETTE),'#fff',k+1),color:'#ffffff'}); k++; }
  } else {
    for(const col of c.colors) for(const base of c.sk) list.push({s:sku(...base),cell:0,color:col});
  }
  const low=c.low?(c.names?c.names.slice(0,5).map((n,k)=>({s:sku(...c.low),cell:label(n,pick(['#efe6cf','#c62f36','#1f7a4d','#1f5fa8','#e59b1e']),'#3a1a12',k),color:'#ffffff'}))
      :c.colors.slice(0,5).map(col=>({s:sku(...c.low),cell:0,color:col}))):null;
  return built[name]={...c,list,low};
}

// ---------- instancing, chunked for culling ----------
const bins=new Map();
const CHUNK=4.5;
export function put(floor,shape,pos,rotY,scale,cell,color,back=false){
  const metal=cell==='m';
  const key=`${floor}|${shape}|${Math.floor(pos.x/CHUNK)}|${Math.floor(pos.z/CHUNK)}|${metal?1:0}|${back?1:0}`;
  let b=bins.get(key); if(!b) bins.set(key,b={floor,shape,metal,back,items:[]});
  b.items.push({p:pos.clone(),r:rotY,s:scale,cell:metal?0:cell,color});
}
let atlasTex, matStd, matMetal;
function patch(m){
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 cellUv;\nvarying float vH;\n'+s.vertexShader.replace('#include <uv_vertex>',
      `#include <uv_vertex>\n vMapUv = vec2((uv.x+cellUv.x)/24.0, 1.0-(cellUv.y+1.0-uv.y)/24.0);\n vH = position.y;`);
    // soft contact shading towards the shelf surface
    s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight *= mix(0.68,1.04,smoothstep(0.0,0.45,vH));\n#include <opaque_fragment>');
  };
  return m;
}
export function buildProducts(groups){
  atlasTex=tex(atlasCanvas,{aniso:8});
  matStd=patch(new THREE.MeshStandardMaterial({map:atlasTex,vertexColors:true,roughness:.46,metalness:.02,envMapIntensity:.8}));
  matMetal=patch(new THREE.MeshStandardMaterial({map:atlasTex,vertexColors:true,roughness:.2,metalness:.92,envMapIntensity:1.25,side:THREE.DoubleSide}));
  const meshes=[];let total=0;
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),sc=new THREE.Vector3(),col=new THREE.Color();
  for(const b of bins.values()){
    const geo=GEO[b.shape].clone(); const n=b.items.length; total+=n;
    const cells=new Float32Array(n*2);
    const mesh=new THREE.InstancedMesh(geo,b.metal?matMetal:matStd,n);
    b.items.forEach((it,i)=>{ q.setFromAxisAngle(up,it.r); m4.compose(it.p,q,sc.set(...it.s)); mesh.setMatrixAt(i,m4); mesh.setColorAt(i,col.set(it.color));
      cells[i*2]=it.cell%N; cells[i*2+1]=Math.floor(it.cell/N); });
    geo.setAttribute('cellUv',new THREE.InstancedBufferAttribute(cells,2));
    mesh.computeBoundingSphere(); mesh.userData={back:b.back,center:mesh.boundingSphere.center.clone(),floor:b.floor};
    groups[b.floor].add(mesh); meshes.push(mesh);
  }
  return {meshes,total,atlasTex};
}
