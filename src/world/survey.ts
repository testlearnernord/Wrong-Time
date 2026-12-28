import { WIDTH, DEPTH, type Point } from './geography';
import type { Terrain } from './terrain';

export interface SurveyView extends Point {bearing:number;coastal:boolean}

/** Reproducible coastal inspection point, not an archaeological site or
 * future hero spawn. Prefer a recognizable bay with a distant bank, instead
 * of rewarding a view out to featureless open sea or along a modern canal. */
export function coastalSurveyView(terrain:Terrain,anchor:Point,fallbackBearing:number):SurveyView{
  let best:SurveyView={...anchor,bearing:fallbackBearing,coastal:false},bestScore=Infinity;
  let scenic:SurveyView|null=null,scenicScore=Infinity;
  for(let dz=-720;dz<=720;dz+=24)for(let dx=-720;dx<=720;dx+=24){
    const distance=Math.hypot(dx,dz);
    if(distance>720)continue;
    const x=anchor.x+dx,z=anchor.z+dz;
    if(Math.abs(x)>WIDTH/2-20||Math.abs(z)>DEPTH/2-20)continue;
    const coast=terrain.coastAt(x,z);
    if(coast<22||coast>65)continue;
    const g=terrain.ground(x,z);
    if(g.height<.5||g.height>28)continue;
    // With measured local data, sample a fan around the requested bearing.
    // A wide water corridor and a visible bank beyond it beat the open sea.
    if(terrain.dataSourceAt(x,z)==='dem'&&g.height>=7){
      for(let offset=-70;offset<=70;offset+=10){
        const bearing=(fallbackBearing+offset+360)%360,angle=bearing*Math.PI/180;
        const at=(d:number,a=0)=>terrain.coastAt(x+Math.sin(angle+a)*d,z+Math.cos(angle+a)*d);
        if(at(100)>=-5||at(160)>=-10||at(220)>=-10)continue;
        let bank=0;
        for(let d=260;d<=1000;d+=40)if(at(d)>15){bank=d;break;}
        if(!bank)continue;
        let sides=0;
        for(const dir of [-1,1])if([200,400,600,800].some(d=>at(d,dir*.55)>15))sides++;
        if(!sides)continue;
        const score=distance*.60+Math.abs(coast-36)*3+Math.abs(bank-420)*.22+g.forest*110-sides*80-g.height*2+Math.abs(offset)*.8;
        if(score<scenicScore){scenicScore=score;scenic={x,z,bearing,coastal:true};}
      }
    }
    // Existing robust open-water fallback for unmeasured coastal regions.
    const vx=terrain.coastAt(x-16,z)-terrain.coastAt(x+16,z),vz=terrain.coastAt(x,z-16)-terrain.coastAt(x,z+16);
    const length=Math.hypot(vx,vz);
    if(length<.1)continue;
    const nx=vx/length,nz=vz/length;
    let wet=0;
    for(const d of [80,160,320,640,960])if(terrain.coastAt(x+nx*d,z+nz*d)<0)wet++;
    if(terrain.coastAt(x+nx*100,z+nz*100)>=0||wet<2)continue;
    const score=distance+Math.abs(coast-30)*5+g.forest*100-wet*115;
    if(score<bestScore){bestScore=score;best={x,z,bearing:(Math.atan2(nx,nz)*180/Math.PI+360)%360,coastal:true};}
  }
  return scenic??best;
}
