import {BLOCKS,ID} from './blocks.js';
import {W,H} from './world.js';
// [normal, four corners, shade]
const F=[[[1,0,0],[1,0,0,1,1,0,1,1,1,1,0,1],.8],[[-1,0,0],[0,0,1,0,1,1,0,1,0,0,0,0],.7],
 [[0,1,0],[0,1,0,0,1,1,1,1,1,1,1,0],1],[[0,-1,0],[0,0,1,0,0,0,1,0,0,1,0,1],.5],
 [[0,0,1],[1,0,1,1,1,1,0,1,1,0,0,1],.85],[[0,0,-1],[0,0,0,0,1,0,1,1,0,1,0,0],.65]];
// Returns interleaved x,y,z,r,g,b. Only faces that can be seen are emitted.
export function meshChunk(world,cx,cz){
  const out=[];
  for(let y=0;y<H;y++)for(let z=cz*W;z<cz*W+W;z++)for(let x=cx*W;x<cx*W+W;x++){
    const id=world.get(x,y,z);if(!id)continue;
    for(const [n,c,shade] of F){
      const near=world.get(x+n[0],y+n[1],z+n[2]);
      if(BLOCKS[near].solid||near===id||(id===ID.BRINE&&near))continue;
      const s=id===ID.EMBER?1.1:shade;
      for(const i of [0,1,2,0,2,3])
        out.push(x+c[i*3],y+c[i*3+1],z+c[i*3+2],...BLOCKS[id].color.map(v=>v*s));
    }
  }
  return new Float32Array(out);
}
