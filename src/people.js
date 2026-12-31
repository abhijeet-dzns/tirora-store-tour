import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as L from './layout.js';
import {solid} from './fixtures.js';
// [floor, drawing x, drawing y, facing (radians; 0 = south), avatar]
export const PLACES=[
 [0,510,752,-1.57,'Business_Female_02'],[0,581,752,-1.57,'Business_Male_04'],[0,653,752,-1.57,'Business_Female_02'],
 [0,409,184,0,'Business_Male_04'],
 [0,456,752,1.57,'Female_Adult_01'],[0,362,500,1.57,'Female_Adult_05'],[0,547,470,1.4,'Male_Adult_01'],
 [0,780,420,1.57,'Male_Adult_05'],[0,300,250,-1.2,'Female_Adult_08'],[0,740,540,.2,'Female_Adult_01'],[0,250,560,-1.57,'Male_Adult_09'],
 [1,372,300,-1.57,'Female_Adult_08'],[1,598,590,1.57,'Female_Adult_01'],[1,820,800,1.57,'Male_Adult_01'],[1,210,660,1.3,'Female_Adult_05'],
 [1,240,490,2.6,'Business_Female_02'],[1,700,300,3.14,'Male_Adult_09'],[1,480,720,1.57,'Male_Adult_05'],
];
export async function addPeople(groups){
  if(!window.PEOPLE) return 0;
  // decode avatar textures through <img>, which also works on hosts that block blob fetches
  const bitmap=window.createImageBitmap; window.createImageBitmap=undefined;
  const loader=new GLTFLoader(), cache={};
  const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
  const sm=new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false});
  let n=0;
  for(const [f,px,py,ry,name] of PLACES){
    if(!cache[name]){const bin=atob(window.PEOPLE[name]);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
      cache[name]=(await loader.parseAsync(u.buffer,'')).scene;}
    const p=cache[name].clone(true); const x=L.X(f,px),z=L.Z(f,py);
    p.position.set(x,f*L.FH+.004,z); p.rotation.y=ry; groups[f].add(p);
    const s=new THREE.Mesh(new THREE.PlaneGeometry(.75,.75).rotateX(-Math.PI/2),sm);s.position.set(x,f*L.FH+.012,z);groups[f].add(s);
    solid(f,x-.2,z-.2,x+.2,z+.2); n++;
  }
  window.createImageBitmap=bitmap;
  return n;
}
