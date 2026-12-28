import { WIDTH, DEPTH, unproject, SEED } from './geography';
import { clamp, lerp, smooth, fbm, noise } from './noise';
import { CoastField } from './coast';
import type { RegionalTerrain } from './regional-terrain';

export const NX=512, NZ=1024;
export const DX=WIDTH/NX, DZ=DEPTH/NZ;
const STRIDE=NX+1;
export type Biome='water'|'shore'|'marsh'|'meadow'|'woodland'|'heath';
export interface Ground {height:number; coast:number; shoreDistance:number; moisture:number; forest:number; biome:Biome; waterLevel:number|null; waterKind:'sea'|'lake'|null}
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
  constructor(readonly seed=SEED, readonly regional:RegionalTerrain|null=null){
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
  coastAt(x:number,z:number){
    const regional=this.regional,w=regional?.weight(x,z)??0;
    if(w===1)return regional!.coastAt(x,z);
    const old=this.coastField.at(x,z);
    return w?lerp(old,regional!.coastAt(x,z),w):old;
  }
  dataSourceAt(x:number,z:number){
    const w=this.regional?.weight(x,z)??0;
    return w===1?'dem':w>0?'blend':'synthetic';
  }
  get dataBytes(){return this.coastField.distances.byteLength+this.heights.byteLength+this.inland.byteLength+this.coast.byteLength+this.moisture.byteLength+this.forest.byteLength+(this.regional?.bytes??0);}
  surfaceAt(x:number,z:number){
    const h=this.heightAt(x,z),near=this.regional?.lakeNear(x,z);
    return near&&near.distance<0?near.lake.level:Math.max(0,h);
  }
  slopeAt(x:number,z:number,r=1){
    const dx=(this.heightAt(x+r,z)-this.heightAt(x-r,z))/(2*r);
    const dz=(this.heightAt(x,z+r)-this.heightAt(x,z-r))/(2*r);
    return Math.atan(Math.hypot(dx,dz))*180/Math.PI;
  }
  // One continuous height query for meshes, vegetation, survey and future
  // character physics. Both sides of the shore converge to sea level.
  heightAt(x:number,z:number){
    const coast=this.coastAt(x,z);
    if(coast<=0)return -Math.min(48,.17*Math.abs(coast));
    const ramp=smooth(0,120,coast);
    const beach=coast*(.085+.045*noise(x/80,z/80,this.seed+605));
    const micro=(noise(x/13,z/13,this.seed+720)-.5)*.8;
    const synthetic=Math.max(0,lerp(beach,this.sample(this.inland,x,z)+micro,ramp));
    const regional=this.regional,w=regional?.weight(x,z)??0;
    if(!w)return synthetic;
    // Horizontal 1:10 remains separate from the deliberately compressed
    // vertical relief (40% DSM). The final beach tends to the same sea plane.
    const measured=Math.max(.02,regional!.elevationAt(x,z)+micro*.22);
    const local=lerp(beach,measured,smooth(0,20,coast));
    let h=Math.max(.001,lerp(synthetic,local,w));
    const near=regional!.lakeNear(x,z);
    if(near){
      const {lake,distance}=near,level=lake.level;
      // Invented shallow bed, NOT measured bathymetry. Keep above sea level.
      if(distance<0)return level-Math.min(level-.08,5,-distance*.18);
      h=lerp(level,Math.max(level+.01,h),smooth(0,14,distance));
      h=lerp(h,Math.max(.001,lerp(synthetic,local,w)),smooth(14,32,distance));
    }
    return h;
  }
  ground(x:number,z:number):Ground{
    const height=this.heightAt(x,z),coast=this.coastAt(x,z);
    const near=this.regional?.lakeNear(x,z),shoreDistance=Math.min(coast,near?.distance??Infinity);
    const waterKind=coast<=0?'sea':near&&near.distance<0?'lake':null;
    const waterLevel=waterKind==='sea'?0:waterKind==='lake'?near!.lake.level:null;
    const low=height-(near?.lake.level??0);
    const wet=near&&near.distance>=0?(1-smooth(0,25,near.distance))*(1-smooth(.5,3,low))*.28:0;
    const moisture=clamp(this.sample(this.moisture,x,z)+wet),forest=this.sample(this.forest,x,z)*smooth(15,70,shoreDistance);
    const biome:Biome=waterKind?'water':shoreDistance<8?'shore':low<4&&moisture>.56?'marsh':forest>.48?'woodland':moisture<.38?'heath':'meadow';
    return {height,coast,shoreDistance,moisture,forest,biome,waterLevel,waterKind};
  }
  color(x:number,z:number,g=this.ground(x,z)): [number,number,number]{
    const patch=.73+fbm(x/32,z/32,this.seed+300)*.43+noise(x/3,z/3,this.seed+301)*.09;
    if(g.biome==='water')return [...BIOME_COLORS.water];
    const woods=smooth(.3,.72,g.forest),wet=(1-smooth(1.5,5,g.height))*smooth(.43,.69,g.moisture);
    const heath=(1-smooth(.25,.43,g.moisture))*(1-woods),shore=1-smooth(2,15,g.shoreDistance);
    const colors=BIOME_COLORS;
    return [0,1,2].map(i=>{
      const grass=lerp(colors.meadow[i],colors.woodland[i],woods);
      return lerp(lerp(lerp(grass,colors.heath[i],heath),colors.marsh[i],wet),colors.shore[i],shore)*patch;
    }) as [number,number,number];
  }
}
