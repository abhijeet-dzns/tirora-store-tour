import * as THREE from 'three';
import * as L from './layout.js';
import {STAIR} from './architecture.js';
const $=s=>document.querySelector(s);
const EYE=1.62, RAD=.2;
const clamp=THREE.MathUtils.clamp;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

export function initUI(app){
  const {camera,groups,ceil,colliders,renderer}=app;
  const P={x:L.X(0,332),z:L.Z(0,935),y:-.3,yaw:0,pitch:-.02,fov:68,mode:'walk',floor:0,speed:1.6};
  let view=0, fly=null, walkTo=null, vel=new THREE.Vector2();
  const orbit={yaw:0,pitch:.95,dist:26,tx:0,tz:9};
  const keys=new Set();

  // ---------- ground height and collision ----------
  const S=STAIR;
  const inStair=(x,z)=>x>S.x0&&x<S.x1&&z<S.zS+.02&&z>S.zN-.02;
  function outsideY(x,z){const a=L.Z(0,905),b=L.Z(0,975);return z<a?0:z>b?-.76:-.76*(z-a)/(b-a);}
  function groundAt(x,z,y){
    if(inStair(x,z)){const H=L.FH/2; if(x>=S.xL) return H;
      const t=clamp((x-S.x0)/(S.xL-S.x0),0,1); return z>S.zM ? H*t : L.FH-H*t;}
    return y>L.FH/2+.02 ? L.FH : outsideY(x,z);
  }
  function blocked(x,z,y){
    const f=y>L.FH/2+.02?1:0;
    if(x<-10.2||x>10.2||z<.15||z>24) return true;
    if(inStair(x,z)){
      if(x>S.x1-RAD||z<S.zN+.12||z>S.zS-.12) return true;
      if(x<S.xL){ if(Math.abs(z-S.zM)<.13) return true; if(Math.abs(groundAt(x,z,y)-y)>.45) return true; }
      else if(Math.abs(L.FH/2-y)>.45) return true;
      return false;
    }
    if(f===1&&(z>L.Z(1,1005)||x<L.X(1,60))) return true;
    for(const r of colliders[f]){
      const dx=x-clamp(x,r.x0,r.x1), dz=z-clamp(z,r.z0,r.z1);
      if(dx*dx+dz*dz<RAD*RAD) return true;
    }
    return false;
  }
  function move(dx,dz){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));
    let moved=false;
    for(let i=0;i<n;i++){
      const nx=P.x+dx/n; if(!blocked(nx,P.z,P.y)){P.x=nx;P.y=groundAt(P.x,P.z,P.y);moved=true;}
      const nz=P.z+dz/n; if(!blocked(P.x,nz,P.y)){P.z=nz;P.y=groundAt(P.x,P.z,P.y);moved=true;}
    }
    return moved;
  }
  const floorOf=y=>y>L.FH/2+.02?1:0;

  // ---------- visibility ----------
  function visibility(){
    if(P.mode==='walk'){
      const stair=inStair(P.x,P.z)||(P.x>S.x0-5&&P.z<S.zS+4), outside=P.y<=.01&&P.z>L.Z(0,842)&&floorOf(P.y)===0;
      groups[0].visible=floorOf(P.y)===0||stair; groups[1].visible=floorOf(P.y)===1||stair||outside;
      ceil[0].visible=true; ceil[1].visible=true; app.outside.visible=true;
    } else {
      groups[0].visible=view===0; groups[1].visible=view===1; ceil[0].visible=ceil[1].visible=false; app.outside.visible=view===0;
    }
  }
  // ---------- camera ----------
  function place(){
    if(P.mode==='walk'){ camera.position.set(P.x,P.y+EYE,P.z); camera.rotation.set(P.pitch,P.yaw,0); camera.fov=P.fov; }
    else { const top=P.mode==='top'; const pitch=top?1.5699:orbit.pitch, yaw=top?0:orbit.yaw; const d=orbit.dist*(innerWidth<innerHeight?1.7:1);
      const ty=view*L.FH; camera.position.set(orbit.tx+Math.sin(yaw)*Math.cos(pitch)*d, ty+Math.sin(pitch)*d, orbit.tz+Math.cos(yaw)*Math.cos(pitch)*d);
      camera.rotation.set(-pitch,yaw,0); camera.fov=42; }
    camera.updateProjectionMatrix();
  }
  // ---------- navigation ----------
  function yawTo(x,z,tx,tz){return Math.atan2(-(tx-x),-(tz-z));}
  function goDept(d,instant){
    const [name,f,sx,sy,lx,ly]=d;
    let x=L.X(f,sx),z=L.Z(f,sy); const y=f?L.FH:outsideY(x,z);
    const yaw=yawTo(x,z,L.X(f,lx),L.Z(f,ly));
    setMode('walk');
    const to={x,z,y,yaw,pitch:-.12,fov:68};
    $('#where').textContent=name; setActive(name);
    if(instant){Object.assign(P,to);return;}
    if(floorOf(P.y)!==f||inStair(P.x,P.z)){ $('#fade').classList.add('on'); setTimeout(()=>{Object.assign(P,to);$('#fade').classList.remove('on');},380); return; }
    let dy=to.yaw-P.yaw; dy=Math.atan2(Math.sin(dy),Math.cos(dy));
    fly={t:0,dur:clamp(Math.hypot(x-P.x,z-P.z)/6+1,1.1,2.8),from:{...P},to:{...to,yaw:P.yaw+dy}};
    walkTo=null;
  }
  function setMode(m){
    P.mode=m; view=floorOf(P.y); if(m!=='walk'){orbit.dist=m==='top'?30:25;orbit.tx=0;orbit.tz=view?9.6:10;orbit.yaw=0;orbit.pitch=.92;}
    document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
    $('#crosshair').style.display='none'; floorButtons(); visibility();
  }
  function setFloor(f){
    if(P.mode!=='walk'){view=f;orbit.tz=f?9.6:10;floorButtons();visibility();return;}
    if(floorOf(P.y)===f) return;
    goDept(L.DEPARTMENTS.find(d=>d[0]===(f?'First Floor Arrival':'Main Entrance')));
  }
  function floorButtons(){const f=P.mode==='walk'?floorOf(P.y):view;document.querySelectorAll('[data-floor]').forEach(b=>b.classList.toggle('on',+b.dataset.floor===f));}
  function reset(){ setMode('walk'); P.fov=68; goDept(L.DEPARTMENTS[0]); }

  // ---------- department panel ----------
  const list=$('#depts');
  for(const f of[0,1]){
    const h=document.createElement('h3');h.textContent=f?'First floor':'Ground floor';list.appendChild(h);
    for(const d of L.DEPARTMENTS.filter(d=>d[1]===f)){const b=document.createElement('button');b.textContent=d[0];b.dataset.name=d[0];
      b.onclick=()=>{goDept(d);if(innerWidth<760)document.body.classList.remove('menu');};list.appendChild(b);}
  }
  function setActive(n){list.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.name===n));}

  // ---------- input ----------
  const el=renderer.domElement; let drag=null; const pts=new Map(); let pinch=0;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,moved:0,t:performance.now()};fly=null;walkTo=null;$('#help').classList.add('gone');});
  el.addEventListener('pointermove',e=>{
    if(!pts.has(e.pointerId))return; const [px,py]=pts.get(e.pointerId); const dx=e.clientX-px,dy=e.clientY-py; pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch){zoom((pinch-d)*3);}pinch=d;if(drag)drag.moved=99;return;}
    if(!drag)return; drag.moved+=Math.abs(dx)+Math.abs(dy);
    if(P.mode==='walk'){P.yaw+=dx*.0042*(P.fov/68);P.pitch=clamp(P.pitch+dy*.0038*(P.fov/68),-1.45,1.45);}
    else if(P.mode==='overview'){orbit.yaw-=dx*.005;orbit.pitch=clamp(orbit.pitch+dy*.004,.35,1.5);}
    else {const k=orbit.dist*.0012;orbit.tx-=dx*k;orbit.tz-=dy*k;}
  });
  const end=e=>{pts.delete(e.pointerId);pinch=0;
    if(drag&&drag.moved<7&&performance.now()-drag.t<400&&P.mode==='walk'&&e.type==='pointerup') clickWalk(e);
    else if(drag&&drag.moved<7&&P.mode!=='walk'&&e.type==='pointerup') clickDrop(e);
    if(!pts.size)drag=null;};
  el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end);
  const ray=new THREE.Raycaster();
  function floorPoint(e,f){ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1)),camera);
    const p=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-f*L.FH),p)?p:null;}
  function clickWalk(e){const p=floorPoint(e,floorOf(P.y));if(p&&Math.hypot(p.x-P.x,p.z-P.z)<12){walkTo={x:p.x,z:p.z,stuck:0};}}
  function clickDrop(e){const p=floorPoint(e,view);if(p)dropAt(p.x,p.z,view);}
  function dropAt(x,z,f){ // nearest free spot to the chosen point
    const y=f?L.FH:outsideY(x,z);
    for(let r=0;r<2.5;r+=.15)for(let a=0;a<6.28;a+=.4){const nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;
      if(!blocked(nx,nz,y)&&!inStair(nx,nz)){setMode('walk');P.x=nx;P.z=nz;P.y=f?L.FH:outsideY(nx,nz);P.pitch=-.08;setActive('');visibility();return true;}}
    return false;
  }
  function zoom(d){if(P.mode==='walk')P.fov=clamp(P.fov+d*.03,28,78);else orbit.dist=clamp(orbit.dist+d*.02,8,48);}
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY);},{passive:false});
  const MOVE=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','ShiftLeft','ShiftRight'];
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return; if(MOVE.includes(e.code)){keys.add(e.code);e.preventDefault();fly=null;walkTo=null;$('#help').classList.add('gone');}
    if(e.code==='KeyR')reset(); if(e.code==='KeyF')full(); if(e.code==='KeyM')$('#mapbox').classList.toggle('hidden');});
  addEventListener('keyup',e=>keys.delete(e.code)); addEventListener('blur',()=>keys.clear());
  // on-screen arrows (touch / mouse only users)
  document.querySelectorAll('#pad button').forEach(b=>{const k=b.dataset.k;
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);fly=null;walkTo=null;});
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>keys.delete(k)));});

  function full(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});}
  $('#full').onclick=full; $('#reset').onclick=reset;
  $('#menu').onclick=()=>document.body.classList.toggle('menu');
  $('#helpbtn').onclick=()=>$('#help').classList.toggle('gone');
  $('#help button').onclick=()=>$('#help').classList.add('gone');
  $('#speed').oninput=e=>P.speed=+e.target.value;
  $('#qual').onclick=()=>{app.quality=!app.quality;$('#qual').textContent=app.quality?'Quality: High':'Quality: Fast';qualChosen=true;};
  $('#qual').textContent=app.quality?'Quality: High':'Quality: Fast';
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>setFloor(+b.dataset.floor));
  addEventListener('resize',()=>app.resize());
  if(innerWidth>=760) document.body.classList.add('menu');

  // ---------- minimap ----------
  const map=$('#map'),mg=map.getContext('2d');
  const MX0=-10.4,MZ0=-.4,SC=map.width/20.8;
  const bg=[0,1].map(f=>{const c=document.createElement('canvas');c.width=map.width;c.height=map.height;const g=c.getContext('2d');
    const rect=(x0,y0,x1,y1,col)=>{g.fillStyle=col;g.fillRect((L.X(f,x0)-MX0)*SC,(L.Z(f,y0)-MZ0)*SC,Math.max(1.5,(L.X(f,x1)-L.X(f,x0))*SC),Math.max(1.5,(L.Z(f,y1)-L.Z(f,y0))*SC));};
    if(f){rect(51,134,879,1009,'#f1ede4');}else{rect(60,96,870,629,'#f1ede4');rect(60,629,701,905,'#f1ede4');}
    for(const r of L.RACKS)if(r.f===f)rect(r.x0,r.y0,r.x1,r.y1,r.type==='hd'?'#c9932f':'#7d8794');
    for(const r of L.PALLETS)if(r.f===f)rect(r.x0,r.y0,r.x1,r.y1,'#8c2a2e');
    for(const r of L.DUMPBINS)if(r.f===f)rect(r.x0,r.y0,r.x1,r.y1,'#b9a6c9');
    for(const r of L.WALLS)if(r.f===f)rect(r.x0,r.y0,r.x1,r.y1,r.k==='glass'?'#6fb8d6':'#4a3f35');
    for(const r of L.COLUMNS)if(r.f===f)rect(r.x0,r.y0,r.x1,r.y1,'#d8333a');
    for(const l of L.LIFTS){const s=f?1:0;g.fillStyle='#4a3f35';g.fillRect((L.X(0,l.x0)-MX0)*SC,(L.Z(0,l.y0)-MZ0)*SC,(L.X(0,l.x1)-L.X(0,l.x0))*SC,(L.Z(0,l.y1)-L.Z(0,l.y0))*SC);}
    if(!f){for(const [x,y] of L.CHECKOUTS)rect(x-21,y-33,x+4,y+33,'#a82329');rect(722,568,860,607,'#3fb6c9');rect(387,220,429,345,'#3457b5');}
    else{for(const [x,y] of L.BROWSERS4)rect(x-14,y-14,x+14,y+14,'#6b4a8a');for(const [x,y] of L.BROWSERS1)rect(x-4,y-30,x+4,y+30,'#6b4a8a');for(const [x,y] of L.TABLES)rect(x-28,y-28,x+28,y+28,'#a57c52');}
    return c;});
  function drawMap(){const f=P.mode==='walk'?floorOf(P.y):view;mg.clearRect(0,0,map.width,map.height);mg.drawImage(bg[f],0,0);
    $('#maplabel').textContent=(f?'First floor':'Ground floor')+' · click to move';
    if(P.mode!=='walk')return; const x=(P.x-MX0)*SC,y=(P.z-MZ0)*SC;
    mg.save();mg.translate(x,y);mg.rotate(-P.yaw);mg.fillStyle='rgba(30,120,255,.28)';mg.beginPath();mg.moveTo(0,0);mg.arc(0,0,34,-Math.PI/2-.55,-Math.PI/2+.55);mg.fill();
    mg.fillStyle='#1668e8';mg.strokeStyle='#fff';mg.lineWidth=2.5;mg.beginPath();mg.arc(0,0,6,0,7);mg.fill();mg.stroke();mg.restore();}
  map.addEventListener('pointerdown',e=>{const r=map.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*map.width/SC+MX0,z=(e.clientY-r.top)/r.height*map.height/SC+MZ0;
    dropAt(x,z,P.mode==='walk'?floorOf(P.y):view);});

  // ---------- loop ----------
  let last=performance.now(), frames=0, acc=0, qualChosen=false, lastFloor=0;
  function update(dt){
    const run=keys.has('ShiftLeft')||keys.has('ShiftRight')?1.9:1;
    if(fly){fly.t+=dt/fly.dur;const k=ease(Math.min(1,fly.t));const {from:a,to:b}=fly;
      for(const q of['x','z','y','yaw','pitch','fov'])P[q]=a[q]+(b[q]-a[q])*k;
      // glide above the shelving so the move never cuts through a rack
      P.lift=Math.sin(Math.PI*Math.min(1,fly.t))*Math.min(1.15,Math.hypot(b.x-a.x,b.z-a.z)/4);
      if(fly.t>=1){fly=null;P.lift=0;}}
    else P.lift=0;
    let fwd=0,side=0;
    if(keys.has('KeyW')||keys.has('ArrowUp'))fwd+=1; if(keys.has('KeyS')||keys.has('ArrowDown'))fwd-=1;
    if(keys.has('KeyD'))side+=1; if(keys.has('KeyA'))side-=1;
    if(P.mode==='walk'){
      if(keys.has('ArrowLeft')||keys.has('KeyQ'))P.yaw+=1.8*dt; if(keys.has('ArrowRight')||keys.has('KeyE'))P.yaw-=1.8*dt;
      const s=Math.sin(P.yaw),c=Math.cos(P.yaw); const len=Math.hypot(fwd,side)||1;
      let tx=(-s*fwd+c*side)/len*P.speed*run, tz=(-c*fwd-s*side)/len*P.speed*run;
      if(walkTo){const dx=walkTo.x-P.x,dz=walkTo.z-P.z,d=Math.hypot(dx,dz);if(d<.15)walkTo=null;else{tx=dx/d*P.speed;tz=dz/d*P.speed;}}
      const k=1-Math.exp(-dt*9); vel.x+=(tx-vel.x)*k; vel.y+=(tz-vel.y)*k;
      if(vel.length()>.02){const ox=P.x,oz=P.z;move(vel.x*dt,vel.y*dt);
        if(walkTo&&Math.hypot(P.x-ox,P.z-oz)<P.speed*dt*.2&&++walkTo.stuck>15)walkTo=null;
        if(fwd||side||walkTo){setActive('');}}
    } else { const k=orbit.dist*.5*dt; orbit.tx+=(side+(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*k; orbit.tz-=fwd*k; }
  }
  app.step=(s)=>{for(let t=0;t<s;t+=1/30)update(1/30);};
  app.frame=(dt)=>{update(dt);place();if(P.lift&&P.mode==='walk')camera.position.y+=P.lift;visibility();app.render();};
  function loop(now){
    const dt=Math.min(.05,(now-last)/1000);const raw=now-last;last=now;
    if(!app.paused){app.frame(dt);drawMap();
      const f=floorOf(P.y);if(f!==lastFloor){lastFloor=f;floorButtons();$('#where').textContent=f?'First floor':'Ground floor';}
      // drop to fast mode automatically on slower laptops
      if(!qualChosen&&app.quality&&frames<150&&!document.hidden){frames++;if(frames>30)acc+=raw;if(frames===149&&acc/119>30){app.quality=false;$('#qual').textContent='Quality: Fast';}}}
    requestAnimationFrame(loop);
  }
  goDept(L.DEPARTMENTS[0],true); visibility(); floorButtons();
  requestAnimationFrame(loop);
  Object.assign(app,{P,goDept,setMode,setFloor,dropAt,blocked,move,groundAt,reset,keys,place,visibility});
}
