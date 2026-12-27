import { WIDTH, DEPTH, LAND_RINGS, unproject, SEED } from './geography';
import { clamp, lerp, smooth, fbm, noise } from './noise';

export const NX=512, NZ=1024;
export const DX=WIDTH/NX, DZ=DEPTH/NZ;
const STRIDE=NX+1;
export type Biome='water'|'shore'|'marsh'|'meadow'|'woodland'|'heath';
export interface Ground {height:number; coast:number; moisture:number; forest:number; biome:Biome}
export const BIOME_COLORS:Record<Biome, readonly [number,number,number]>={
  water:[.27,.39,.39],shore:[.60,.55,.37],marsh:[.28,.34,.23],
  meadow:[.38,.46,.24],woodland:[.24,.34,.19],heath:[.40,.41,.30],
};
export class Terrain {
  readonly heights=new Float32Array(STRIDE*(NZ+1));
  readonly coast=new Float32Array(this.heights.length);
  readonly moisture=new Float32Array(this.heights.length);
  readonly forest=new Float32Array(this.heights.length);
  constructor(readonly seed=SEED){
    const mask=this.rasterLand();
    this.distanceField(mask);
    this.generate();
  }
  private rasterLand(){
    // Scan-line fill. Even/odd within each polygon preserves holes;
    // union polygons to represent land and islands without political borders.
    const mask=new Uint8Array(this.heights.length);
    for(const poly of LAND_RINGS){
      let minZ=Infinity,maxZ=-Infinity;
      for(const p of poly[0]){minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}
      const a=Math.max(0,Math.ceil((minZ+DEPTH/2)/DZ)),b=Math.min(NZ,Math.floor((maxZ+DEPTH/2)/DZ));
      for(let j=a;j<=b;j++){
        const z=j*DZ-DEPTH/2, xs:number[]=[];
        for(const ring of poly) for(let k=0;k<ring.length;k++){
          const p=ring[k],q=ring[(k+1)%ring.length];
          if((p.z>z)!==(q.z>z)) xs.push(p.x+(z-p.z)*(q.x-p.x)/(q.z-p.z));
        }
        xs.sort((a,b)=>a-b);
        for(let k=0;k+1<xs.length;k+=2){
          const l=Math.max(0,Math.ceil((xs[k]+WIDTH/2)/DX));
          const r=Math.min(NX,Math.floor((xs[k+1]+WIDTH/2)/DX));
          for(let i=l;i<=r;i++) mask[j*STRIDE+i]=1;
        }
      }
    }
    return mask;
  }
  private distanceField(mask:Uint8Array){
    const d=this.coast;
    // Seed signed distances at transitions, not at artificial map edges.
    for(let j=0;j<=NZ;j++) for(let i=0;i<=NX;i++){
      const n=j*STRIDE+i,m=mask[n];
      d[n]=((i>0&&mask[n-1]!==m)||(i<NX&&mask[n+1]!==m)||(j>0&&mask[n-STRIDE]!==m)||(j<NZ&&mask[n+STRIDE]!==m))?0:1e6;
    }
    const diag=Math.hypot(DX,DZ);
    for(let j=0;j<=NZ;j++) for(let i=0;i<=NX;i++){
      const n=j*STRIDE+i;
      if(i>0)d[n]=Math.min(d[n],d[n-1]+DX);
      if(j>0){d[n]=Math.min(d[n],d[n-STRIDE]+DZ);if(i>0)d[n]=Math.min(d[n],d[n-STRIDE-1]+diag);if(i<NX)d[n]=Math.min(d[n],d[n-STRIDE+1]+diag);}
    }
    for(let j=NZ;j>=0;j--) for(let i=NX;i>=0;i--){
      const n=j*STRIDE+i;
      if(i<NX)d[n]=Math.min(d[n],d[n+1]+DX);
      if(j<NZ){d[n]=Math.min(d[n],d[n+STRIDE]+DZ);if(i>0)d[n]=Math.min(d[n],d[n+STRIDE-1]+diag);if(i<NX)d[n]=Math.min(d[n],d[n+STRIDE+1]+diag);}
      d[n]=Math.min(d[n],3500);
    }
    const half=Math.min(DX,DZ)*.5;
    for(let n=0;n<d.length;n++) d[n]=(d[n]+half)*(mask[n]?1:-1);
  }
  private generate(){
    for(let j=0;j<=NZ;j++) for(let i=0;i<=NX;i++){
      const n=j*STRIDE+i, x=i*DX-WIDTH/2, z=j*DZ-DEPTH/2;
      const {lon,lat}=unproject(x,z);
      // East has more pronounced glacial hills; dune and marsh country
      // in the west is deliberately much flatter. Not a historical DEM.
      const west=1-smooth(8.65,9.7,lon);
      const north=smooth(56.8,57.8,lat);
      const broad=fbm(x/330,z/330,this.seed+18);
      const detail=fbm(x/80,z/80,this.seed+42);
      const moisture=fbm(x/215,z/215,this.seed+123);
      const wooded=fbm(x/180,z/180,this.seed+91);
      const coast=this.coast[n];
      const coastRamp=smooth(0,150,coast);
      const relief=lerp(49,16,west)*lerp(1,.75,north);
      const inland=3+broad*broad*relief*1.65+detail*relief*.48;
      const beach=coast*(.20+detail*.16);
      // Tidal wetlands and hollows, without false river networks.
      const marsh=west*smooth(.52,.78,moisture)*(1-smooth(30,180,coast));
      let h=coast>0?lerp(beach,inland,coastRamp)*(1-marsh*.68):-Math.min(48,.17*Math.abs(coast)+.25);
      h+=coast>12?(noise(x/26,z/26,this.seed+720)-.5)*1.5*coastRamp:0;
      this.heights[n]=h;
      this.moisture[n]=moisture;
      this.forest[n]=clamp((wooded-.28)*1.95)*smooth(8,48,coast)*(1-west*.32)*(1-marsh*.8);
    }
  }
  private sample(values:Float32Array,x:number,z:number){
    const i=clamp((x+WIDTH/2)/DX,0,NX),j=clamp((z+DEPTH/2)/DZ,0,NZ);
    const a=Math.min(NX-1,Math.floor(i)),b=Math.min(NZ-1,Math.floor(j)),u=i-a,v=j-b,n=b*STRIDE+a;
    return lerp(lerp(values[n],values[n+1],u),lerp(values[n+STRIDE],values[n+STRIDE+1],u),v);
  }
  heightAt(x:number,z:number){return this.sample(this.heights,x,z);}
  ground(x:number,z:number):Ground{
    const height=this.heightAt(x,z),coast=this.sample(this.coast,x,z);
    const moisture=this.sample(this.moisture,x,z),forest=this.sample(this.forest,x,z);
    const biome:Biome=height<0?'water':coast<15?'shore':height<4&&moisture>.51?'marsh':forest>.48?'woodland':moisture<.38?'heath':'meadow';
    return {height,coast,moisture,forest,biome};
  }
  color(x:number,z:number,g=this.ground(x,z)): [number,number,number]{
    const base=BIOME_COLORS[g.biome], patch=.86+fbm(x/36,z/36,this.seed+300)*.3;
    if(g.biome==='water') return [base[0],base[1],base[2]];
    // Smooth woodland/grass variation rather than hard biome boundaries.
    const woods=smooth(.3,.66,g.forest);
    const ash=BIOME_COLORS.woodland,grass=BIOME_COLORS.meadow;
    if(g.biome==='woodland'||g.biome==='meadow') return [0,1,2].map(i=>lerp(grass[i],ash[i],woods)*patch) as [number,number,number];
    return [base[0]*patch,base[1]*patch,base[2]*patch];
  }
}
