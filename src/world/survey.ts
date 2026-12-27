import { WIDTH, DEPTH, type Point } from './geography';
import type { Terrain } from './terrain';

export interface SurveyView extends Point {bearing:number;coastal:boolean}

/** Choose a reproducible land-side inspection point near the geographic anchor.
 *  This is a survey camera preset, not a historically verified settlement or
 *  the future protagonist's spawn. Look toward open water instead of a forest.
 */
export function coastalSurveyView(terrain:Terrain,anchor:Point,fallbackBearing:number):SurveyView{
  let best:SurveyView={...anchor,bearing:fallbackBearing,coastal:false},bestScore=Infinity;
  for(let dz=-720;dz<=720;dz+=24)for(let dx=-720;dx<=720;dx+=24){
    const distance=Math.hypot(dx,dz);
    if(distance>720)continue;
    const x=anchor.x+dx,z=anchor.z+dz;
    if(Math.abs(x)>WIDTH/2-20||Math.abs(z)>DEPTH/2-20)continue;
    const coast=terrain.coastAt(x,z);
    if(coast<22||coast>65)continue;
    const g=terrain.ground(x,z);
    if(g.height<.5||g.height>28)continue;
    const vx=terrain.coastAt(x-16,z)-terrain.coastAt(x+16,z);
    const vz=terrain.coastAt(x,z-16)-terrain.coastAt(x,z+16);
    const length=Math.hypot(vx,vz);
    if(length<.1)continue;
    const nx=vx/length,nz=vz/length;
    let wet=0;
    for(const d of [80,160,320,640,960])
      if(terrain.coastAt(x+nx*d,z+nz*d)<0)wet++;
    if(terrain.coastAt(x+nx*100,z+nz*100)>=0||wet<2)continue;
    const score=distance+Math.abs(coast-30)*5+g.forest*100-wet*115;
    if(score<bestScore){
      bestScore=score;
      best={x,z,bearing:(Math.atan2(nx,nz)*180/Math.PI+360)%360,coastal:true};
    }
  }
  return best;
}
