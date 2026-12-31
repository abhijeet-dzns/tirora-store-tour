import * as THREE from 'three';
import * as L from './layout.js';
import {canvas,tex,rnd,noise,signTexture,FONT,fit} from './textures.js';
import {layer,add,bx,cyl,rbx,M,solid,plane} from './fixtures.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const std=o=>new THREE.MeshStandardMaterial(o);

// Floor finish with baked contact shadows and light pools (one texture per floor).
export function floorTexture(f,colliders){
  const X0=-10.4,X1=10.4,Z0=-.3,Z1=21;const ppm=100;
  const c=canvas((X1-X0)*ppm,(Z1-Z0)*ppm,(g,w,h)=>{
    g.fillStyle=f?'#d9d4ca':'#ded9ce';g.fillRect(0,0,w,h);
    const T=.6*ppm;
    for(let y=0;y<h;y+=T)for(let x=0;x<w;x+=T){g.fillStyle=`rgba(${rnd()<.5?'255,252,244':'120,108,90'},${rnd()*.09})`;g.fillRect(x,y,T,T);
      for(let k=0;k<3;k++){g.strokeStyle=`rgba(150,138,120,${.05+rnd()*.07})`;g.lineWidth=rnd()*2;g.beginPath();let px=x+rnd()*T,py=y+rnd()*T;g.moveTo(px,py);for(let s=0;s<4;s++){px+=rnd()*18-6;py+=rnd()*14-7;g.lineTo(px,py);}g.stroke();}}
    noise(g,w,h,60000,.07);
    g.strokeStyle='rgba(110,102,90,.45)';g.lineWidth=1.2;
    for(let x=0;x<=w;x+=T){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    for(let y=0;y<=h;y+=T){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    // light pools under the ceiling panels
    for(let x=-8.4;x<=9;x+=2.4)for(let z=1.2;z<19.5;z+=2.4){const px=(x-X0)*ppm,pz=(z-Z0)*ppm;const gr=g.createRadialGradient(px,pz,0,px,pz,150);gr.addColorStop(0,'rgba(255,255,250,.20)');gr.addColorStop(1,'rgba(255,255,250,0)');g.fillStyle=gr;g.fillRect(px-150,pz-150,300,300);}
    // ambient occlusion around everything that touches the floor
    const off=w*3;g.save();g.shadowOffsetX=off;
    for(const [blur,a,grow] of [[38,.30,.05],[14,.34,0]]){g.shadowBlur=blur;g.shadowColor=`rgba(35,28,18,${a})`;g.fillStyle='#000';
      for(const r of colliders[f]) g.fillRect((r.x0-X0-grow)*ppm-off,(r.z0-Z0-grow)*ppm,(r.x1-r.x0+grow*2)*ppm,(r.z1-r.z0+grow*2)*ppm);}
    g.restore();
  });
  return {t:tex(c,{aniso:16}),X0,X1,Z0,Z1};
}
// floor slab made from rectangles, sharing one texture through world-space UVs
export function floorRects(group,f,info,rects,y){
  const m=std({map:info.t,roughness:.17,metalness:0,envMapIntensity:.55});
  for(const [x0,z0,x1,z1] of rects){
    const g=new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);
    const p=g.attributes.position,u=g.attributes.uv;
    for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)-info.X0)/(info.X1-info.X0),1-(p.getZ(i)-info.Z0)/(info.Z1-info.Z0));
    group.add(new THREE.Mesh(g,m));
  }
}
export function wallMaterial(){
  const t=tex(canvas(64,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#cfcabf');gr.addColorStop(.12,'#efebe2');gr.addColorStop(.82,'#ebe6dc');gr.addColorStop(.965,'#c3bcae');gr.addColorStop(1,'#a59d8e');g.fillStyle=gr;g.fillRect(0,0,w,h);noise(g,w,h,900,.05);}));
  return std({map:t,roughness:.88});
}
export function walls(groups,wallMat,extMat){
  for(const w of L.WALLS){
    const x0=L.X(w.f,w.x0),x1=L.X(w.f,w.x1),z0=L.Z(w.f,w.y0),z1=L.Z(w.f,w.y1),yb=w.f*L.FH;
    solid(w.f,x0,z0,x1,z1);
    const sx=x1-x0,sz=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
    if(w.k==='glass'){ add(w.f,M.glass,bx(sx,2.6,.015),cx,yb+1.35,cz); add(w.f,M.charcoal,bx(sx,.1,.09),cx,yb+.05,cz); add(w.f,M.charcoal,bx(sx,.08,.09),cx,yb+2.66,cz);
      for(let x=x0;x<=x1+.01;x+=Math.max(.3,sx/Math.ceil(sx/1.1))) add(w.f,M.charcoal,bx(.05,2.66,.09),x,yb+1.33,cz);
      add(w.f,wallMat,bx(sx,L.CH-2.66,sz),cx,yb+2.66+(L.CH-2.66)/2,cz); continue; }
    add(w.f,wallMat,bx(sx,L.CH,sz),cx,yb+L.CH/2,cz);
    add(w.f,extMat,bx(sx+.004,L.FH-L.CH,sz+.004),cx,yb+L.CH+(L.FH-L.CH)/2,cz);
    add(w.f,M.charcoal,bx(sx+.02,.09,sz+.02),cx,yb+.045,cz);
  }
  for(const c of L.COLUMNS){
    const x0=L.X(c.f,c.x0),x1=L.X(c.f,c.x1),z0=L.Z(c.f,c.y0),z1=L.Z(c.f,c.y1),yb=c.f*L.FH;
    solid(c.f,x0,z0,x1,z1);
    const sx=x1-x0,sz=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
    add(c.f,wallMat,bx(sx+.01,L.CH,sz+.01),cx,yb+L.CH/2,cz);
    add(c.f,M.steel,bx(sx+.035,.14,sz+.035),cx,yb+.07,cz);
    add(c.f,M.red,bx(sx+.03,.07,sz+.03),cx,yb+2.42,cz);
  }
}
export function ceiling(f,group,rects){
  const t=tex(canvas(256,256,(g,w,h)=>{g.fillStyle='#e9e8e4';g.fillRect(0,0,w,h);noise(g,w,h,5000,.07);g.strokeStyle='#b9b8b3';g.lineWidth=4;g.strokeRect(0,0,w,h);g.lineWidth=2;g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.moveTo(0,128);g.lineTo(256,128);g.stroke();}));
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  const m=std({map:t,roughness:.95,emissive:'#8d8a84',emissiveMap:t,emissiveIntensity:.42});
  const y=f*L.FH+L.CH;
  for(const [x0,z0,x1,z1] of rects){const g=new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);
    const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/1.2,p.getZ(i)/1.2);
    group.add(new THREE.Mesh(g,m));
    // LED panels, air-conditioning cassettes, sprinklers, cameras
    let n=0; layer.ceil=true;
    for(let x=Math.ceil((x0+.5)/2.4)*2.4-.0;x<x1-.4;x+=2.4) for(let z=1.2;z<z1-.4;z+=2.4){ if(z<z0+.4)continue; n++;
      if(n%7===3){ add(f,M.white,rbx(.84,.06,.84,.02),x,y-.03,z); add(f,M.charcoal,bx(.52,.012,.52),x,y-.066,z);
        for(let k=-3;k<=3;k++) add(f,M.white,bx(.5,.008,.018),x,y-.074,z+k*.07); }
      else { add(f,M.charcoal,bx(.66,.02,.66),x,y-.008,z); add(f,M.glow,bx(.6,.012,.6),x,y-.022,z); }
      if(n%5===1) add(f,M.steel,cyl(.03,.05,.07,8),x+1.2,y-.035,z+1.2);
    }
    layer.ceil=false;
  }
}
export function cctv(f,x,z){const y=f*L.FH+L.CH;add(f,M.white,cyl(.1,.1,.03,18),x,y-.015,z);add(f,M.black,new THREE.SphereGeometry(.075,16,8,0,6.3,Math.PI/2,Math.PI/2),x,y-.03,z);}
export function extinguisher(f,x,z){const y=f*L.FH;add(f,M.red,cyl(.075,.075,.45,16),x,y+.85,z);add(f,M.red,new THREE.SphereGeometry(.075,14,8),x,y+1.07,z);add(f,M.black,bx(.04,.09,.1),x,y+1.16,z);add(f,M.black,cyl(.012,.012,.3,6),x+.09,y+.98,z);}
export function dustbin(f,x,z){const y=f*L.FH;add(f,M.steel,cyl(.16,.14,.62,18),x,y+.31,z);add(f,M.black,cyl(.168,.168,.05,18),x,y+.64,z);solid(f,x-.17,z-.17,x+.17,z+.17);}
export function clock(groups,f,x,y,z,ry){
  const t=tex(canvas(256,256,g=>{g.fillStyle='#fff';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.lineWidth=12;g.strokeStyle='#222';g.stroke();g.fillStyle='#222';g.textAlign='center';g.textBaseline='middle';g.font=`700 24px ${FONT}`;
    for(let i=1;i<=12;i++){const a=i/12*Math.PI*2;g.fillText(i,128+Math.sin(a)*94,128-Math.cos(a)*94);}
    const hand=(a,l,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(a)*l,128-Math.cos(a)*l);g.stroke();};hand(10.1/12*6.283,58,9);hand(9/60*6.283,85,6);}));
  const m=new THREE.Mesh(new THREE.CircleGeometry(.2,32),std({map:t,roughness:.3,emissive:'#fff',emissiveMap:t,emissiveIntensity:.2}));m.position.set(x,y,z);m.rotation.y=ry;groups[f].add(m);
}
function stairFlight(f,x0,x1,zStart,zEnd,h0,h1,steps){
  const d=(zEnd-zStart)/steps,r=(h1-h0)/steps;
  for(let i=0;i<steps;i++){const top=h0+r*(i+1);const z=zStart+d*(i+.5);
    add(f,M.bin,bx(x1-x0,Math.abs(r)+.12,Math.abs(d)),(x0+x1)/2,top-(Math.abs(r)+.12)/2,z);
    add(f,M.black,bx(x1-x0,.012,.04),(x0+x1)/2,top+.002,zStart+d*i+Math.sign(d)*.03);}
}
export const WSTAIR={ xa:L.X(0,73), xm0:L.X(0,126), xm1:L.X(0,132), xb:L.X(0,183), zTop:L.Z(0,150), zBot:L.Z(0,296), zBack:L.Z(0,106) };
// shop stair at the back right: up eastwards (south flight), landing, back westwards (north flight)
export const STAIR={ x0:L.X(0,706), xL:L.X(0,815), x1:L.X(0,858), zN:L.Z(0,107), zM:L.Z(0,144), zS:L.Z(0,181) };
function flightX(f,z0,z1,xStart,xEnd,h0,h1,steps){
  const d=(xEnd-xStart)/steps,r=(h1-h0)/steps;
  for(let i=0;i<steps;i++){const top=h0+r*(i+1),x=xStart+d*(i+.5);
    add(f,M.bin,bx(Math.abs(d),r+.14,z1-z0-.03),x,top-(r+.14)/2,(z0+z1)/2);
    add(f,M.black,bx(.04,.012,z1-z0-.03),xStart+d*i+Math.sign(d)*.03,top+.003,(z0+z1)/2);}
  const len=Math.hypot(xEnd-xStart,h1-h0),ang=Math.atan2(h1-h0,xEnd-xStart);
  for(const z of [z0+.05,z1-.05]) add(f,M.steel,bx(len,.04,.04).rotateZ(ang),(xStart+xEnd)/2,(h0+h1)/2+.95,z);
  for(let i=0;i<=steps;i+=3) for(const z of [z0+.05,z1-.05]) add(f,M.steel,cyl(.012,.012,.92,6),xStart+d*i,h0+r*i+.48,z);
}
export function stairs(groups,wallMat){
  const S=STAIR, mid=L.FH/2;
  flightX(0,S.zM,S.zS,S.x0,S.xL,0,mid,11);
  add(0,M.bin,bx(S.x1-S.xL,.14,S.zS-S.zN),(S.xL+S.x1)/2,mid-.07,(S.zN+S.zS)/2);
  flightX(1,S.zN,S.zM,S.xL,S.x0,mid,L.FH,11);
  // guard rails round the opening on the first floor
  const y=L.FH;
  for(const [a,b,c,d] of [[S.x0,S.zS,S.x1,S.zS],[S.x0,S.zM,S.x0,S.zS]]){
    solid(1,a-.04,b-.04,c+.04,d+.04); const len=Math.hypot(c-a,d-b),along=c-a>.01;
    add(1,M.steel,bx(along?len:.05,.05,along?.05:len),(a+c)/2,y+1.05,(b+d)/2);
    add(1,M.glass,bx(along?len:.012,.85,along?.012:len),(a+c)/2,y+.52,(b+d)/2);
    for(let t=0;t<=1.001;t+=.25) add(1,M.steel,cyl(.016,.016,1.05,8),a+(c-a)*t,y+.52,b+(d-b)*t);
  }
  // west stair: the separate entry for the second floor, closed to shoppers
  const W=WSTAIR;
  stairFlight(0,W.xa,W.xm0,W.zBot,W.zTop,0,mid,11);
  stairFlight(1,W.xm1,W.xb,W.zTop,W.zBot,mid,L.FH,11);
  add(0,M.bin,bx(W.xb-W.xa,.14,W.zTop-W.zBack),(W.xa+W.xb)/2,mid-.07,(W.zTop+W.zBack)/2);
  solid(0,W.xa-.1,W.zBack,W.xb,W.zBot);
  add(0,wallMat,bx(.12,L.FH*2,L.Z(0,309)-W.zBack),L.X(0,68),L.FH,(L.Z(0,309)+W.zBack)/2);
  add(0,M.red,bx(W.xb-W.xa,.06,.06),(W.xa+W.xb)/2,.98,W.zBot);
  for(const x of [W.xa+.03,(W.xa+W.xb)/2,W.xb-.03]) add(0,M.steel,cyl(.022,.022,1,8),x,.5,W.zBot);
  plane(0,groups,signTexture('SECOND FLOOR','PRIVATE STAIR',{w:384,h:160,bg:'#2b2e33'}),.8,.33,V((W.xa+W.xb)/2,.68,W.zBot+.035),0,{glow:.4});
}
export function lifts(groups,wallMat){
  for(const l of L.LIFTS){
    const x0=L.X(0,l.x0),x1=L.X(0,l.x1),z0=L.Z(0,l.y0),z1=L.Z(0,l.y1),cx=(x0+x1)/2,cz=(z0+z1)/2;
    for(const f of[0,1]){
      const yb=f*L.FH; solid(f,x0,z0,x1,z1);
      add(f,wallMat,bx(x1-x0,L.CH,z1-z0),cx,yb+L.CH/2,cz);
      add(f,M.steel,bx(.02,2.25,1.15),x1+.012,yb+1.125,cz);
      add(f,M.black,bx(.024,2.15,.012),x1+.016,yb+1.08,cz);
      for(const s of[-1,1]) add(f,M.charcoal,bx(.05,2.3,.08),x1+.02,yb+1.15,cz+s*.62);
      add(f,M.charcoal,bx(.05,.1,1.32),x1+.02,yb+2.34,cz);
      add(f,M.glow,bx(.02,.06,.12),x1+.035,yb+2.5,cz); add(f,M.charcoal,bx(.03,.2,.09),x1+.02,yb+1.15,cz+.78);
      plane(f,groups,signTexture('LIFT',f?'FIRST FLOOR':'GROUND FLOOR',{w:384,h:192,bg:'#2b2e33'}),.5,.25,V(x1+.03,yb+2.72,cz),Math.PI/2,{glow:.4});
    }
  }
}
export function sanitary(f,x,z,ry,kind){
  const y=f*L.FH; const white=std({color:'#fbfbf9',roughness:.12,metalness:.05});
  if(kind==='wc'){add(f,white,cyl(.19,.13,.38,18),x,y+.19,z);add(f,white,cyl(.2,.2,.04,18),x,y+.41,z);add(f,white,rbx(.4,.42,.18,.04),x+Math.sin(ry)*-.25,y+.6,z+Math.cos(ry)*-.25,ry);solid(f,x-.22,z-.3,x+.22,z+.3);}
  else if(kind==='basin'){add(f,M.wood,rbx(.55,.08,.42,.01),x,y+.8,z,ry);add(f,white,new THREE.SphereGeometry(.18,20,10,0,6.3,Math.PI/2,Math.PI/2),x,y+1.0,z);add(f,M.steel,cyl(.014,.014,.22,8),x,y+.95,z-.16);add(f,M.glass,new THREE.PlaneGeometry(.5,.7),x-Math.sin(ry)*.2,y+1.55,z-Math.cos(ry)*.2,ry);}
  else {add(f,white,rbx(.32,.55,.22,.09),x,y+.75,z,ry);}
}
export function exterior(scene,wallMat){
  const g=new THREE.Group();scene.add(g);
  const pave=tex(canvas(512,512,(c,w,h)=>{c.fillStyle='#8f8c86';c.fillRect(0,0,w,h);noise(c,w,h,14000,.2);c.strokeStyle='rgba(50,48,44,.45)';c.lineWidth=2;for(let y=0;y<h;y+=64)for(let x=(y/64%2)*64;x<w;x+=128)c.strokeRect(x,y,128,64);}),{repeat:[18,14]});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(70,50).rotateX(-Math.PI/2),std({map:pave,roughness:.92}));ground.position.set(0,-.76,35);g.add(ground);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(90,70).rotateX(-Math.PI/2),std({color:'#6f6d67',roughness:1}));back.position.set(0,-.8,0);g.add(back);
  return g;
}
export function facade(groups,wallMat){
  const red=std({color:'#8f1d22',roughness:.45,metalness:.1}), cream=std({color:'#e8e2d4',roughness:.8});
  const step=std({color:'#a8a49c',roughness:.55}), tactile=std({color:'#b9b4a8',roughness:.7});
  const Z=(p)=>L.Z(0,p), X=(p)=>L.X(0,p);
  // front steps (all the way across the passage) and ramp
  for(const [a,b] of [[213,610],[71,203]]){ for(let i=0;i<5;i++){const z=Z(905+i*14),top=-.15*i; add(0,step,bx(X(b)-X(a),.15,Z(919)-Z(905)),(X(a)+X(b))/2,top-.075-.001,z+(Z(14+96)-Z(96))/2);} }
  const rx=(X(610)+X(691))/2,len=Z(975)-Z(905);
  const ramp=bx(X(691)-X(610),.08,Math.hypot(len,.75)).rotateX(Math.atan2(.75,len)); add(0,tactile,ramp,rx,-.375-.04,(Z(905)+Z(975))/2);
  // fascia signboard above the entrance and first-floor frontage
  add(0,red,bx(X(701)-X(203),.75,.2),(X(203)+X(701))/2,3.22,Z(848));
  plane(0,groups,signTexture('SUPERMARKET  ·  TIRORA','GROCERY  |  HOUSEHOLD  |  GARMENTS',{w:2048,h:256,bg:'#8f1d22'}),6.8,.85,V((X(213)+X(691))/2,3.2,Z(848)+.115),0,{glow:.55});
  plane(0,groups,signTexture('ENTRY','WELCOME',{w:384,h:160,bg:'#14683a'}),.8,.33,V(X(339),2.72,Z(839)),0,{glow:.6});
  plane(0,groups,signTexture('EXIT','THANK YOU',{w:384,h:160,bg:'#8f1d22'}),.8,.33,V(X(514),2.72,Z(839)),0,{glow:.6});
  for(const [a,b] of [[313,366],[478,550]]){ // sliding glass doors, parked open
    const w=(X(b)-X(a))/2; for(const [p,s] of [[X(a),-1],[X(b),1]]){add(0,M.glass,bx(w,2.3,.012),p+s*w*.45,1.18,Z(838));add(0,M.steel,bx(.035,2.34,.035),p+s*w*.95,1.18,Z(838));add(0,M.steel,bx(.035,2.34,.035),p,1.18,Z(838));}
    add(0,M.charcoal,bx(X(b)-X(a)+.2,.16,.14),(X(a)+X(b))/2,2.46,Z(836));
    add(0,M.black,bx(X(b)-X(a),.012,.7),(X(a)+X(b))/2,.008,Z(822));
  }
  // underside of the first-floor slab over the open passages
  const under=(x0,x1,z0,z1)=>add(0,cream,bx(x1-x0,L.FH-L.CH-.02,z1-z0),(x0+x1)/2,L.CH+(L.FH-L.CH)/2-.01,(z0+z1)/2);
  under(X(203),X(879),Z(837),L.Z(1,1009)); under(X(60),X(203),Z(560),L.Z(1,1009)); under(X(701),X(879),Z(629),Z(837));
  add(0,cream,bx(X(860)-X(701),L.FH,.16),(X(701)+X(860))/2,L.FH/2,Z(629)+.09);
  // first floor front wall sits forward of the entrance, over the passage
  const zf=L.Z(1,1009);
  add(1,red,bx(18.5,.5,.14),0,L.FH+L.CH+.1,zf+.09);
  for(let x=-7.5;x<=7.6;x+=3){add(1,M.charcoal,bx(2.2,1.7,.05),x,L.FH+1.75,zf+.03);add(1,M.glow,bx(2.05,1.55,.02),x,L.FH+1.75,zf+.06);
    add(1,M.charcoal,bx(.05,1.55,.03),x,L.FH+1.75,zf+.08);}
  add(1,cream,bx(18.4,L.CH,.04),0,L.FH+L.CH/2,zf+.01);
  for(const px of [213,381,690,865]) add(0,cream,bx(.3,L.FH,.3),X(px),L.FH/2,Z(897));
}
