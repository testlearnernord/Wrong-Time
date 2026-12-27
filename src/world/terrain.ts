import { WIDTH, DEPTH, unproject, SEED } from './geography';
import { clamp, lerp, smooth, fbm, noise } from './noise';
import { CoastField } from './coast';

export const NX=512, NZ=1024;
export const DX=WIDTH/NX, DZ=DEPTH/NZ;
const STRIDE=NX+1;
export type Biome='water'|'shore'|'marsh'|'meadow'|'woodland'|'heath';
export interface Ground {height:number; coast:number; moisture:number; forest:number; biome:Biome}
export const BIOME_COLORS:Record<Biome, readonly [number,number,number]>={
  water:[.27,.39,.39],shore:[.60,.55,.37],marsh:[.28,.34,.23],
  meadow:[.38,.46,.24],woodland:[.17,.27,.15],heath:[.40,.41,.30],
};
export class Terrain {
  readonly heights=new Float32Array(STRIDE*(NZ+1));
  readonly coast=new Float32Array(this.heights.length);
  readonly moisture=new Float32Array(this.heights.length);
  readonly forest=new Float32Array(this.heights.length);
  private readonly inland=new Float32Array(this.heights.length);
  private readonly coastField=new CoastField(NX*4,NZ*4);
  constructor(readonly seed=SEED){
    for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
      const n=j*STRIDE+i,x=i*DX-WIDTH/2,z=j*DZ-DEPTH/2;
      const {lon,lat}=unproject(x,z);
      // Qualitative regional contrast only, not a historical DEM.
      const west=1-smooth(8.65,9.85,lon),north=smooth(56.8,57.8,lat);
      const broad=fbm(x/520,z/520,this.seed+18);
      const detail=fbm(x/145,z/145,this.seed+42);
      const moisture=fbm(x/215,z/215,this.seed+123);
      const wooded=fbm(x/850,z/850,this.seed+91)*.75+fbm(x/210,z/210,this.seed+92)*.25;
      const coast=this.coastAt(x,z);
      const relief=lerp(34,7,west)*lerp(1,.8,north);
      const marsh=west*smooth(.48,.75,moisture)*(1-smooth(30,180,coast));
      this.inland[n]=(1.2+broad*broad*relief*1.35+detail*relief*.28)*(1-marsh*.68);
      this.coast[n]=coast;this.moisture[n]=moisture;
      this.forest[n]=clamp((wooded-.18)*2.2)*(1-west*.27)*(1-marsh*.8);
    }
    for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)
      this.heights[j*STRIDE+i]=this.heightAt(i*DX-WIDTH/2,j*DZ-DEPTH/2);
  }
  private sample(values:Float32Array,x:number,z:number){
    const i=clamp((x+WIDTH/2)/DX,0,NX),j=clamp((z+DEPTH/2)/DZ,0,NZ);
    const a=Math.min(NX-1,Math.floor(i)),b=Math.min(NZ-1,Math.floor(j)),u=i-a,v=j-b,n=b*STRIDE+a;
    return lerp(lerp(values[n],values[n+1],u),lerp(values[n+STRIDE],values[n+STRIDE+1],u),v);
  }
  coastAt(x:number,z:number){return this.coastField.at(x,z);}
  // One continuous height query for meshes, vegetation, survey and future
  // character physics. Both sides of the shore converge to sea level.
  heightAt(x:number,z:number){
    const coast=this.coastAt(x,z);
    if(coast<=0)return -Math.min(48,.17*Math.abs(coast));
    const ramp=smooth(0,120,coast);
    const beach=coast*(.085+.045*noise(x/80,z/80,this.seed+605));
    const micro=(noise(x/13,z/13,this.seed+720)-.5)*.8;
    return Math.max(0,lerp(beach,this.sample(this.inland,x,z)+micro,ramp));
  }
  ground(x:number,z:number):Ground{
    const height=this.heightAt(x,z),coast=this.coastAt(x,z);
    const moisture=this.sample(this.moisture,x,z),forest=this.sample(this.forest,x,z)*smooth(15,70,coast);
    const biome:Biome=height<0?'water':coast<15?'shore':height<4&&moisture>.51?'marsh':forest>.48?'woodland':moisture<.38?'heath':'meadow';
    return {height,coast,moisture,forest,biome};
  }
  color(x:number,z:number,g=this.ground(x,z)): [number,number,number]{
    const patch=.73+fbm(x/32,z/32,this.seed+300)*.43+noise(x/3,z/3,this.seed+301)*.09;
    if(g.biome==='water')return [...BIOME_COLORS.water];
    const woods=smooth(.3,.72,g.forest),wet=(1-smooth(1.5,5,g.height))*smooth(.43,.69,g.moisture);
    const heath=(1-smooth(.25,.43,g.moisture))*(1-woods),shore=1-smooth(2,22,g.coast);
    const colors=BIOME_COLORS;
    return [0,1,2].map(i=>{
      const grass=lerp(colors.meadow[i],colors.woodland[i],woods);
      return lerp(lerp(lerp(grass,colors.heath[i],heath),colors.marsh[i],wet),colors.shore[i],shore)*patch;
    }) as [number,number,number];
  }
}
