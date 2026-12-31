import * as THREE from 'three';
export let seed=7; export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
export const pick=a=>a[Math.floor(rnd()*a.length)];
export function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
export function tex(c,{repeat,srgb=true,aniso=8}={}){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);}return t;}
export const FONT="'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
export function noise(g,w,h,n,a){for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?`rgba(255,255,255,${a*rnd()})`:`rgba(0,0,0,${a*rnd()})`;const s=1+rnd()*2;g.fillRect(rnd()*w,rnd()*h,s,s);}}
export function fit(g,text,x,y,maxW,size,weight=700){g.font=`${weight} ${size}px ${FONT}`;while(g.measureText(text).width>maxW&&size>8){size-=1;g.font=`${weight} ${size}px ${FONT}`;}g.fillText(text,x,y);}
export function signTexture(title,sub,{w=1024,h=192,bg='#8f1d22',fg='#fff',accent='#e8b54a'}={}){
  return tex(canvas(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=accent;g.fillRect(0,h-10,w,10);
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    fit(g,title,w/2,sub?h*.4:h*.48,w-60,Math.round(h*.44),800);
    if(sub){g.fillStyle=accent;fit(g,sub,w/2,h*.74,w-60,Math.round(h*.2),600);}}));
}
export function woodTexture(){return tex(canvas(512,512,g=>{g.fillStyle='#a57c52';g.fillRect(0,0,512,512);
  for(let i=0;i<260;i++){g.strokeStyle=`rgba(${60+rnd()*60|0},${35+rnd()*30|0},15,${.08+rnd()*.2})`;g.lineWidth=1+rnd()*3;const x=rnd()*512;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+rnd()*20-10,170,x+rnd()*20-10,340,x,512);g.stroke();}noise(g,512,512,3000,.08);}),{repeat:[1,1]});}
export function perfTexture(){return tex(canvas(256,256,g=>{g.fillStyle='#d9dbdd';g.fillRect(0,0,256,256);
  g.fillStyle='#8c9096';for(let y=8;y<256;y+=16)for(let x=8;x<256;x+=16){g.beginPath();g.arc(x,y,2.6,0,7);g.fill();}}),{repeat:[3,5]});}
export function priceStripTexture(){return tex(canvas(1024,40,g=>{g.fillStyle='#b3262c';g.fillRect(0,0,1024,40);
  for(let x=14;x<1000;x+=128){g.fillStyle='#fff';g.fillRect(x,5,86,30);g.fillStyle='#161616';g.font=`800 21px ${FONT}`;g.fillText('₹'+(10+Math.floor(rnd()*48)*10-1),x+8,27);
   g.fillStyle='#333';for(let i=0;i<14;i++)g.fillRect(x+56+i*2,9,1,20);}}));}
