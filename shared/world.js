import {BLOCKS,ID} from './blocks.js';
export const W=16,H=64,SEA=22;
const idx=(x,y,z)=>x+W*(z+W*y), mod=n=>((n%W)+W)%W;
export class World{
  constructor(seed=1,edits={}){this.seed=seed|0;this.edits=edits;this.chunks=new Map();}
  hash(x,y,z){let h=this.seed^Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);
    h=Math.imul(h^(h>>>13),1103515245);return((h^(h>>>16))>>>0)/4294967296;}
  noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),
    u=f(x-X),v=f(y-Y),w=f(z-Z),l=(a,b,t)=>a+(b-a)*t,
    p=(j,k)=>l(this.hash(X,Y+j,Z+k),this.hash(X+1,Y+j,Z+k),u);
    return l(l(p(0,0),p(1,0),v),l(p(0,1),p(1,1),v),w);}
  height(x,z){const hill=this.noise(x/48,0,z/48),peak=this.noise(x/130,9,z/130);
    return Math.floor(12+hill*20+Math.max(0,peak-.55)*60);}
  dry(x,z){return this.noise(x/160,31,z/160)>.6;}
  generate(cx,cz){
    const d=new Uint8Array(W*W*H);
    for(let x=0;x<W;x++)for(let z=0;z<W;z++){
      const wx=cx*W+x,wz=cz*W+z,h=Math.min(H-8,this.height(wx,wz)),dry=this.dry(wx,wz);
      for(let y=0;y<=Math.max(h,SEA);y++){
        let id=y===0?ID.BED:y>h?ID.BRINE:y<h-3?ID.SLATE:(dry||h<=SEA+1)?ID.DUNE:y<h?ID.LOAM:h>40?ID.RIME:ID.TURF;
        if(y>0&&y<h-4&&this.noise(wx/12,y/8,wz/12)>.68)id=ID.AIR; // caves
        if(id===ID.SLATE&&this.hash(wx,y,wz)>.996)id=ID.EMBER;   // ore
        d[idx(x,y,z)]=id;
      }
    }
    // Trees: scan a 2-block margin so crowns cross chunk borders seamlessly.
    const put=(x,y,z,id)=>{if(x>=0&&x<W&&z>=0&&z<W&&y<H&&(id===ID.LOG||!d[idx(x,y,z)]))d[idx(x,y,z)]=id;};
    for(let x=-2;x<W+2;x++)for(let z=-2;z<W+2;z++){
      const wx=cx*W+x,wz=cz*W+z,h=this.height(wx,wz);
      if(this.dry(wx,wz)||h<=SEA+1||h>38||this.hash(wx,7,wz)<.988)continue;
      for(let y=1;y<=4;y++)put(x,h+y,z,ID.LOG);
      for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++)for(let y=4;y<=6;y++)
        if(Math.abs(a)+Math.abs(c)+(y-4)<=3)put(x+a,h+y,z+c,ID.FROND);
    }
    for(const [i,id] of Object.entries(this.edits[cx+','+cz]||{}))d[i]=id;
    return d;
  }
  chunk(cx,cz){const k=cx+','+cz;let c=this.chunks.get(k);if(!c)this.chunks.set(k,c=this.generate(cx,cz));return c;}
  get(x,y,z){if(y<0)return ID.BED;if(y>=H)return ID.AIR;
    return this.chunk(Math.floor(x/W),Math.floor(z/W))[idx(mod(x),y,mod(z))];}
  set(x,y,z,id){if(y<1||y>=H||!BLOCKS[id])return false;
    const cx=Math.floor(x/W),cz=Math.floor(z/W),i=idx(mod(x),y,mod(z));
    this.chunk(cx,cz)[i]=id;(this.edits[cx+','+cz]??={})[i]=id;return true;}
  solid(x,y,z){return BLOCKS[this.get(Math.floor(x),Math.floor(y),Math.floor(z))].solid;}
  // Voxel traversal: first non-air, non-water block, plus the empty cell before it.
  raycast(o,dir,max=6){const p=o.map(Math.floor),step=dir.map(Math.sign),
    delta=dir.map(v=>v?Math.abs(1/v):Infinity),
    t=o.map((v,i)=>dir[i]?(dir[i]>0?p[i]+1-v:v-p[i])*delta[i]:Infinity);
    let prev=null;
    for(let dist=0;dist<=max;){const id=this.get(...p);
      if(id&&id!==ID.BRINE)return{pos:[...p],prev,id};
      prev=[...p];const a=t.indexOf(Math.min(...t));dist=t[a];t[a]+=delta[a];p[a]+=step[a];}
    return null;}
}
