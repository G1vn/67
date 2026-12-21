import {BLOCKS,ID} from '../shared/blocks.js';
import {World,W,H} from '../shared/world.js';
import {meshChunk} from '../shared/mesh.js';
const cv=document.querySelector('canvas'),hud=document.querySelector('#hud'),gl=cv.getContext('webgl2');
if(!gl){hud.textContent='This browser needs WebGL 2 to run Hollowmere.';throw new Error('no webgl2');}
let save={};try{save=JSON.parse(localStorage.getItem('hollowmere'))||{};}catch{}
const world=new World(save.seed??(Math.random()*1e9|0),save.edits??{});
const pos=save.pos??[8,Math.max(world.height(8,8),22)+8,8],vel=[0,0,0],keys={},meshes=new Map();
let yaw=0,pitch=-.2,ground=false,pick=0,last=performance.now();
const hotbar=[ID.PLANK,ID.SLATE,ID.LOAM,ID.LOG,ID.EMBER];
const persist=()=>{try{localStorage.setItem('hollowmere',JSON.stringify({seed:world.seed,edits:world.edits,pos}));}catch{}};
setInterval(persist,5000);addEventListener('beforeunload',persist);
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
const prog=gl.createProgram();
gl.attachShader(prog,sh(gl.VERTEX_SHADER,`layout(location=0)in vec3 p;layout(location=1)in vec3 c;uniform mat4 m;uniform vec3 eye;
out vec3 col,wp;out float d;void main(){col=c;wp=p;d=distance(p,eye);gl_Position=m*vec4(p,1);}`));
gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`in vec3 col,wp;in float d;uniform float day;uniform vec3 sky;out vec4 o;
void main(){float g=fract(sin(dot(floor(wp*8.+.001),vec3(12.9,78.2,37.7)))*43758.5);
o=vec4(mix(col*(.86+.24*g)*day,sky,smoothstep(40.,70.,d)),1);}`));
gl.linkProgram(prog);gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const U=n=>gl.getUniformLocation(prog,n),um=U('m'),ue=U('eye'),ud=U('day'),us=U('sky');
const drop=k=>{const m=meshes.get(k);if(m){gl.deleteVertexArray(m.v);gl.deleteBuffer(m.b);meshes.delete(k);}};
function upload(cx,cz){
  const data=meshChunk(world,cx,cz),v=gl.createVertexArray(),b=gl.createBuffer();
  gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}
  meshes.set(cx+','+cz,{v,b,n:data.length/6,cx,cz});
}
function stream(){
  const px=Math.floor(pos[0]/W),pz=Math.floor(pos[2]/W),R=matchMedia('(pointer: coarse)').matches?3:4;
  for(const [k,m] of meshes)if(Math.max(Math.abs(m.cx-px),Math.abs(m.cz-pz))>R)drop(k);
  for(const k of world.chunks.keys()){const [x,z]=k.split(',').map(Number);
    if(Math.max(Math.abs(x-px),Math.abs(z-pz))>R+1)world.chunks.delete(k);}
  for(let r=0;r<=R;r++)for(let x=px-r;x<=px+r;x++)for(let z=pz-r;z<=pz+r;z++)
    if(!meshes.has(x+','+z))return upload(x,z); // one per frame, nearest first
}
const look=()=>[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
const eye=()=>[pos[0],pos[1]+1.6,pos[2]];
const hits=p=>[-.3,.3].some(a=>[-.3,.3].some(c=>[0,.9,1.75].some(y=>world.solid(p[0]+a,p[1]+y,p[2]+c))));
function move(dt){
  const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),n=Math.hypot(f,s)||1;
  const wet=world.get(...pos.map(Math.floor))===ID.BRINE,sp=wet?3:5;
  vel[0]=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp/n;vel[2]=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*sp/n;
  vel[1]=Math.max(vel[1]-(wet?6:24)*dt,wet?-3:-30);
  if(keys.Space&&(ground||wet))vel[1]=wet?3:8;
  ground=false;
  for(const i of [0,1,2]){const q=[...pos];q[i]+=vel[i]*dt;
    if(!hits(q))pos[i]=q[i];else{if(i===1){ground=vel[1]<0;vel[1]=0;}}}
}
function edit(place){
  const h=world.raycast(eye(),look());if(!h)return;
  const t=place?h.prev:h.pos;if(!t||(!place&&h.id===ID.BED))return;
  const old=world.get(...t);if(!world.set(...t,place?hotbar[pick]:ID.AIR))return;
  if(place&&hits(pos))return void world.set(...t,old);
  const cx=Math.floor(t[0]/W),cz=Math.floor(t[2]/W);
  for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])drop((cx+a)+','+(cz+c));
  for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])upload(cx+a,cz+c);
}
const touch=matchMedia('(pointer: coarse)').matches,pad=document.querySelector('#pad');
if(touch){pad.hidden=false;hud.style.cssText='top:max(8px,env(safe-area-inset-top));bottom:auto;left:max(16px,env(safe-area-inset-left))';}
// Left half of the screen: movement stick. Right half: drag to look.
const fingers=new Map();
const walk=(x,y)=>{keys.KeyW=y<-20;keys.KeyS=y>20;keys.KeyA=x<-20;keys.KeyD=x>20;};
cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;cv.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,{move:e.clientX<innerWidth/2,x:e.clientX,y:e.clientY});});
cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;
  if(f.move)return walk(e.clientX-f.x,e.clientY-f.y);
  yaw-=(e.clientX-f.x)*.006;pitch=Math.max(-1.55,Math.min(1.55,pitch-(e.clientY-f.y)*.006));f.x=e.clientX;f.y=e.clientY;});
for(const t of ['pointerup','pointercancel'])cv.addEventListener(t,e=>{if(fingers.get(e.pointerId)?.move)walk(0,0);fingers.delete(e.pointerId);});
const act={jump:v=>keys.Space=v,dig:v=>v&&edit(false),put:v=>v&&edit(true),next:v=>v&&(pick=(pick+1)%hotbar.length)};
for(const el of pad.children){const f=act[el.id];el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);f(true);};
  el.onpointerup=el.onpointercancel=()=>f(false);}
addEventListener('pagehide',persist);
cv.onmousedown=e=>{if(touch)return;if(document.pointerLockElement!==cv)return cv.requestPointerLock();edit(e.button===2);};
oncontextmenu=e=>e.preventDefault();
onmousemove=e=>{if(document.pointerLockElement!==cv)return;yaw-=e.movementX*.0025;
  pitch=Math.max(-1.55,Math.min(1.55,pitch-e.movementY*.0025));};
onkeydown=e=>{keys[e.code]=true;const n=+e.key;if(n>=1&&n<=hotbar.length)pick=n-1;};
onkeyup=e=>keys[e.code]=false;onblur=()=>{for(const k in keys)keys[k]=false;};
function matrix(){
  const [x,y,z]=eye(),f=1/Math.tan(.65),a=cv.width/cv.height,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const r=[cy,0,-sy],u=[sy*sp,cp,cy*sp],b=[sy*cp,-sp,cy*cp],d=v=>-(v[0]*x+v[1]*y+v[2]*z);
  const n=.1,far=200,A=(far+n)/(n-far),B=2*far*n/(n-far),m=[];
  for(const [i,v] of [r,u,b,null].entries()){
    const c=i<3?[r[i],u[i],b[i]]:[d(r),d(u),d(b)];
    m.push(c[0]*f/a,c[1]*f,c[2]*A+(i===3?B:0),-c[2]+0);
  }
  return new Float32Array(m);
}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(cv.width!==cv.clientWidth||cv.height!==cv.clientHeight){cv.width=cv.clientWidth;cv.height=cv.clientHeight;gl.viewport(0,0,cv.width,cv.height);}
  stream();move(dt);
  const day=.65+.35*Math.sin(now/1000*Math.PI/300),sky=[.62*day,.55*day,.72*day];
  gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(um,false,matrix());gl.uniform3fv(ue,eye());gl.uniform1f(ud,day);gl.uniform3fv(us,sky);
  for(const m of meshes.values()){gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n);}
  hud.textContent=`${BLOCKS[hotbar[pick]].name} ${touch?'':'(1–5). Click to look, WASD to move, Space to jump, left click breaks, right click places.'}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
