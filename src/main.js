import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import * as L from './layout.js';
import * as F from './fixtures.js';
import * as A from './architecture.js';
import {buildProducts,put} from './products.js';
import {signTexture,canvas,tex,FONT,fit,rnd} from './textures.js';
import {addPeople} from './people.js';
import {initUI} from './ui.js';

const $=s=>document.querySelector(s);
const progress=async(p,t)=>{$('#bar i').style.width=p+'%';$('#loadtext').textContent=t;await new Promise(r=>setTimeout(r,30));};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const Q=new URLSearchParams(location.search);

async function build(){
  const renderer=new THREE.WebGLRenderer({canvas:$('#view'),antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:Q.has('capture')});
  renderer.setPixelRatio(Q.has('capture')?1:Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.98;
  const scene=new THREE.Scene(); scene.background=new THREE.Color('#bcd3e8'); scene.fog=new THREE.Fog('#c9dbea',40,90);
  const pm=new THREE.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture; scene.environmentIntensity=.5;
  scene.add(new THREE.HemisphereLight('#f7faff','#b9a98f',1.15));
  const d1=new THREE.DirectionalLight('#fff1dc',.85); d1.position.set(4,9,7); scene.add(d1);
  const d2=new THREE.DirectionalLight('#dde9ff',.45); d2.position.set(-7,6,-3); scene.add(d2);
  const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.06,160); camera.rotation.order='YXZ';
  const groups=[new THREE.Group(),new THREE.Group()]; scene.add(...groups);
  const ceil=[new THREE.Group(),new THREE.Group()]; ceil.forEach((c,f)=>groups[f].add(c));

  await progress(8,'Building walls, columns and stairs…');
  F.initMaterials();
  const wallMat=A.wallMaterial(); const extMat=new THREE.MeshStandardMaterial({color:'#cfc8b8',roughness:.9});
  A.walls(groups,wallMat,extMat); A.stairs(groups,wallMat); A.lifts(groups,wallMat);

  await progress(22,'Stocking the shelves…');
  L.RACKS.forEach(F.rack); L.CORNERS.forEach(c=>F.cornerUnit(...c));
  L.PALLETS.forEach(F.pallet); L.DUMPBINS.forEach(F.dumpBin);
  await progress(45,'Fitting out billing, chillers and garments…');
  L.CHECKOUTS.forEach((c,i)=>F.checkout(groups,i,...c)); L.IMPULSE.forEach(c=>F.impulse(...c));
  L.CHILLERS.forEach(c=>F.chiller(groups,c));
  L.BROWSERS4.forEach(c=>F.browser4(...c)); L.BROWSERS1.forEach(c=>F.browser1(...c)); L.TABLES.forEach(c=>F.stepTable(...c));
  F.groceryBins(); F.weighing(); F.verticalBins(); F.rail();
  details(groups);

  await progress(62,'Finishing floors, ceilings and signage…');
  A.facade(groups,wallMat); const outside=A.exterior(scene,wallMat);
  signage(groups);
  const info=[A.floorTexture(0,F.colliders),A.floorTexture(1,F.colliders)];
  const X=(f,p)=>L.X(f,p),Z=(f,p)=>L.Z(f,p);
  const R=(f,a,b,c,d)=>[X(f,a),Z(f,b),X(f,c),Z(f,d)];
  // ground floor: store, stair hall, toilets, passages
  A.floorRects(groups[0],0,info[0],[R(0,190,96,870,629),R(0,190,629,701,905),R(0,60,310,190,905)],0);
  A.floorRects(groups[0],0,info[0],[R(0,60,96,190,310)],-.004);
  const S=A.STAIR, minus=rects=>rects.flatMap(([x0,z0,x1,z1])=>{ // cut the stair opening
    const a=Math.max(x0,S.x0),c=Math.min(x1,S.x1),b=Math.max(z0,S.zN-.3),d=Math.min(z1,S.zS);
    if(a>=c||b>=d) return [[x0,z0,x1,z1]];
    return [[x0,z0,a,z1],[c,z0,x1,z1],[a,z0,c,b],[a,d,c,z1]].filter(r=>r[2]-r[0]>.01&&r[3]-r[1]>.01);});
  A.floorRects(groups[1],1,info[1],minus([R(1,183,134,879,1009),R(1,51,445,183,1009),R(1,136,296,183,445)]),L.FH);
  A.ceiling(0,ceil[0],minus([R(0,190,96,870,607),R(0,203,607,701,837),R(0,60,310,203,560)]));
  A.ceiling(1,ceil[1],[R(1,183,134,879,1009),R(1,51,455,183,1009)]);

  await progress(74,'Arranging thousands of products…');
  const prod=buildProducts(groups);
  F.flush(groups,ceil);

  await progress(86,'Inviting shoppers and staff…');
  let people=0; try{people=await addPeople(groups);}catch(e){console.warn('people',e);}
  groups.forEach(g=>g.traverse(o=>{if(o.isMesh){o.matrixAutoUpdate=false;o.updateMatrix();}}));

  // ---------- ambient occlusion (quality mode) ----------
  const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4}));
  composer.addPass(new RenderPass(scene,camera));
  const ao=new GTAOPass(scene,camera,innerWidth,innerHeight);
  ao.updateGtaoMaterial({radius:.32,distanceExponent:1.2,thickness:.5,scale:1.1,samples:8});
  ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:4,samples:8});
  ao.blendIntensity=.85;
  composer.addPass(ao); composer.addPass(new OutputPass());

  const app={renderer,scene,camera,groups,ceil,outside,composer,ao,prod,colliders:F.colliders,people,
    quality:Q.get('q')!=='fast',
    render(){ // distant rows of hidden stock are skipped
      for(const m of prod.meshes) if(m.userData.back) m.visible=m.userData.center.distanceTo(camera.position)<9;
      app.quality?composer.render():renderer.render(scene,camera);},
    resize(w=innerWidth,h=innerHeight){renderer.setSize(w,h);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}};
  await progress(96,'Almost ready…');
  initUI(app); app.departments=L.DEPARTMENTS;
  await progress(100,`${prod.total.toLocaleString()} products on the shelves`);
  $('#loader').classList.add('done'); window.APP=app;
}
function details(groups){
  const X=(f,p)=>L.X(f,p),Z=(f,p)=>L.Z(f,p);
  // trolleys and baskets by the entrance, a few in use
  F.cart(0,X(0,262),Z(0,873),-Math.PI/2,false); F.cart(0,X(0,277),Z(0,873),-Math.PI/2,false); F.cart(0,X(0,292),Z(0,873),-Math.PI/2,false);
  F.cart(0,X(0,350),Z(0,362),0,true); F.cart(0,X(0,792),Z(0,450),.1,true); F.cart(1,X(1,590),Z(1,740),.2,true);
  F.basketStack(0,X(0,262),Z(0,795)); F.basketStack(1,X(1,285),Z(1,540));
  for(const [f,px,py] of [[0,237,831],[0,690,780],[0,720,250],[1,300,366],[1,842,975]]) A.dustbin(f,X(f,px),Z(f,py));
  for(const [f,px,py] of [[0,372,381],[0,852,540],[0,682,640],[1,858,235],[1,200,520]]) A.extinguisher(f,X(f,px),Z(f,py));
  for(const [f,px,py] of [[0,240,330],[0,460,330],[0,740,240],[0,300,800],[0,650,560],[0,800,540],[1,280,480],[1,600,480],[1,800,700],[1,300,850],[1,500,900]]) A.cctv(f,X(f,px),Z(f,py));
  // toilets
  A.sanitary(0,X(0,228),Z(0,118),0,'basin'); A.sanitary(0,X(0,285),Z(0,125),-Math.PI/2,'wc'); A.sanitary(0,X(0,285),Z(0,265),-Math.PI/2,'wc');
  A.sanitary(0,X(0,297),Z(0,175),-Math.PI/2,'urinal');
  A.sanitary(1,X(1,280),Z(1,160),0,'basin'); A.sanitary(1,X(1,210),Z(1,165),Math.PI/2,'wc'); A.sanitary(1,X(1,205),Z(1,205),Math.PI/2,'urinal'); A.sanitary(1,X(1,210),Z(1,300),Math.PI/2,'wc');
  // trial rooms: curtains and mirrors
  const curtain=new THREE.MeshStandardMaterial({color:'#7c2430',roughness:.9,side:THREE.DoubleSide});
  for(const [a,b] of [[355,402],[406,451]]){
    const z0=Z(1,a),z1=Z(1,b),x=X(1,256),n=16;
    for(let i=0;i<n*.55;i++) F.add(1,curtain,F.cyl(.04,.04,2.05,8),x+(i%2)*.025,L.FH+1.08,z0+.05+i*(z1-z0-.1)/n);
    F.add(1,M_().steel,F.bx(.03,.03,z1-z0),x,L.FH+2.14,(z0+z1)/2);
    F.add(1,M_().steel,F.bx(.02,1.7,.55),X(1,198),L.FH+1.1,(z0+z1)/2);
    F.solid(1,x-.02,z0,x+.02,z0+(z1-z0)*.55);
  }
  // bench in the garments area
  const x0=X(1,134),x1=X(1,160),z0=Z(1,510),z1=Z(1,555),f=1;
  const seat=new THREE.MeshStandardMaterial({color:'#38424f',roughness:.8});
  F.add(f,seat,F.rbx(x1-x0,.22,z1-z0,.07),(x0+x1)/2,L.FH+.36,(z0+z1)/2); F.add(f,seat,F.rbx(.14,.45,z1-z0,.05),x0+.07,L.FH+.66,(z0+z1)/2);
  for(const a of[x0+.06,x1-.06])for(const b of[z0+.06,z1-.06]) F.add(f,M_().steel,F.cyl(.02,.02,.26,8),a,L.FH+.13,b);
  F.solid(f,x0,z0,x1,z1);
}
const M_=()=>F.M;
function signage(groups){
  const X=(f,p)=>L.X(f,p),Z=(f,p)=>L.Z(f,p);
  const header=(f,title,px,py,face,w)=>{
    const ry={S:0,N:Math.PI,E:Math.PI/2,W:-Math.PI/2}[face];
    const p=V(X(f,px),f*L.FH+2.42,Z(f,py));
    F.plane(f,groups,signTexture(title,null,{w:1024,h:Math.round(1024*.26/w)}),w,.26,p,ry,{glow:.35});
  };
  header(0,'GROCERY & STAPLES',420,139.5,'S',3.0); header(0,'GROCERY',340.5,237,'E',2.6); header(0,'OIL & GHEE',566,219.5,'S',2.4);
  header(0,'HAND WASH',781,210.5,'S',2.8); header(0,'DETERGENTS, TOILETRIES & CLEANING',829.5,370,'W',5.2);
  header(0,'INSTANT MIX',277,327.5,'S',1.2); header(0,'SWEETS, SNACKS & FARSAN',231.5,488,'E',5.0); header(0,'DRY FRUITS',231.5,724,'E',3.0);
  header(1,'KITCHEN & HOUSEHOLD PLASTIC',421,163.5,'S',3.2); header(1,'KITCHEN & HOUSEHOLD PLASTIC',325.5,266,'E',3.2);
  header(1,'PARTY SUPPLIES',586,249.5,'S',2.0); header(1,'BABY CARE',776,253.5,'S',3.0); header(1,'SANITARY',850.5,342,'W',2.6);
  header(1,'REPELLENTS',850.5,480,'W',2.4); header(1,'POOJA SAMAGRI',850.5,632,'W',3.4); header(1,'DISPOSABLES',850.5,843,'W',4.2);
  header(1,'CLEANING ACCESSORIES',532,976.5,'N',2.5); header(1,'MOPS & BROOMS',713,976.5,'N',4.6);
  header(1,'MENSWEAR',231,976.5,'N',3.6); header(1,'ETHNIC & WOMENSWEAR',79.5,720,'E',5.0);
  // hanging aisle indicators, double sided
  const hang=(f,a,b,px,py,n)=>{
    const t=tex(canvas(768,320,g=>{g.fillStyle='#24272d';g.fillRect(0,0,768,320);g.fillStyle='#b3262c';g.fillRect(0,0,120,320);g.fillStyle='#fff';g.textAlign='center';g.font=`900 72px ${FONT}`;g.fillText(n,60,185);
      g.textAlign='left';fit(g,a,150,130,590,66,800);g.fillStyle='#e8b54a';fit(g,b,150,240,590,56,700);}));
    const x=X(f,px),z=Z(f,py),y=f*L.FH+2.78;
    F.plane(f,groups,t,.96,.4,V(x,y,z+.012),0,{glow:.4}); F.plane(f,groups,t,.96,.4,V(x,y,z-.012),Math.PI,{glow:.4});
    for(const s of[-.38,.38]) F.add(f,F.M.steel,F.cyl(.004,.004,L.CH-2.98,6),x+s,f*L.FH+(L.CH+2.98)/2,z);
  };
  hang(0,'Tea & Coffee','Bakery',307,500,1); hang(0,'Biscuits','Noodles & Spreads',413,520,2); hang(0,'Cereals','Oral Care',504,520,3);
  hang(0,'Masala','Skin Care · Grooming',591,400,4); hang(0,'Hair Care','Bath & Body',681,330,5);
  hang(1,'School Bags','Stationery',545,385,6); hang(1,'Stationery','Room Fresheners',759,385,7); hang(1,'Handloom','Toys',545,610,8);
  hang(1,'Toys','Crockery',650,610,9); hang(1,'Crockery','Pooja Accessories',760,610,10); hang(1,'Handloom','Steel',545,840,11); hang(1,'Steel','Mugs & Cup Sets',650,840,12);
  // hanging promotion banners and digital price boards
  const promo=(a,b,c)=>tex(canvas(512,640,g=>{const gr=g.createLinearGradient(0,0,0,640);gr.addColorStop(0,c);gr.addColorStop(1,'#141416');g.fillStyle=gr;g.fillRect(0,0,512,640);g.fillStyle='#fff';g.textAlign='center';fit(g,a,256,150,460,80,900);g.fillStyle='#ffd33d';fit(g,b,256,330,470,130,900);g.fillStyle='#fff';fit(g,'EVERY DAY',256,450,440,48,600);for(let i=0;i<22;i++){g.fillStyle=`hsl(${rnd()*360},70%,60%)`;g.beginPath();g.arc(40+rnd()*430,520+rnd()*90,8+rnd()*22,0,7);g.fill();}}));
  const banner=(f,t,px,py)=>{const p=V(X(f,px),f*L.FH+2.82,Z(f,py));F.plane(f,groups,t,.55,.69,p,0,{double:true,glow:.35});F.add(f,F.M.steel,F.cyl(.004,.004,.2,6),p.x,p.y+.44,p.z);};
  banner(0,promo('FRESH','DEALS','#14683a'),340,640); banner(0,promo('GROCERY','SAVER','#a41e22'),455,330); banner(0,promo('WEEKEND','OFFER','#1f5fa8'),750,430);
  banner(1,promo('NEW','ARRIVALS','#6a2a7a'),290,640); banner(1,promo('HOME','FEST','#a4561a'),600,490);
  const board=tex(canvas(768,432,g=>{g.fillStyle='#0b1622';g.fillRect(0,0,768,432);g.fillStyle='#e8b54a';g.font=`800 52px ${FONT}`;g.fillText("TODAY'S PRICES",40,80);g.font=`600 38px ${FONT}`;
    [['Wheat Atta 5 kg','₹ 245'],['Basmati Rice 1 kg','₹ 129'],['Toor Dal 1 kg','₹ 158'],['Sunflower Oil 1 L','₹ 139'],['Sugar 1 kg','₹ 45']].forEach(([a,b],i)=>{g.fillStyle='#fff';g.fillText(a,40,160+i*56);g.fillStyle='#7dffa8';g.fillText(b,570,160+i*56);});}));
  F.plane(0,groups,board,1.15,.65,V(X(0,860)-.02,2.0,Z(0,545)),-Math.PI/2,{glow:.8});
  A.clock(groups,0,X(0,691)-.015,2.55,Z(0,720),-Math.PI/2); A.clock(groups,1,X(1,296)-.01,L.FH+2.6,Z(1,330),-Math.PI/2);
  F.plane(0,groups,signTexture('TOILETS','HIS · HER',{w:384,h:160,bg:'#2b2e33'}),.7,.29,V(X(0,222),2.5,Z(0,300)-.02),Math.PI,{glow:.4});
  F.plane(1,groups,signTexture('TRIAL ROOMS',null,{w:512,h:128,bg:'#2b2e33'}),1.2,.3,V(X(1,258),L.FH+2.45,Z(1,403)),Math.PI/2,{glow:.4});
  F.plane(1,groups,signTexture('TOILETS','MALE · FEMALE',{w:384,h:160,bg:'#2b2e33'}),.7,.29,V(X(1,276),L.FH+2.5,Z(1,350)+.02),0,{glow:.4});
}
build().catch(e=>{console.error(e);$('#loadtext').textContent='Could not start the 3D view: '+e.message;});
