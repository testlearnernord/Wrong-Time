import { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3, Quaternion, Matrix } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { Terrain } from '../world/terrain';
import { WIDTH, DEPTH, SEED } from '../world/geography';
import { hash, smooth } from '../world/noise';

const TILE=144, RADIUS=5;
interface Tree {x:number;y:number;z:number;s:number;angle:number;kind:number;}
interface Patch {parts:Mesh[];trees:number}
export class Vegetation {
  private patches=new Map<string,Patch>();
  private center='';
  private readonly templates:Mesh[];
  private pending:{x:number;z:number;key:string}[]=[];
  constructor(private scene:Scene,private terrain:Terrain){
    const mat=(name:string,c:string)=>{
      const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(c);
      m.specularColor=Color3.Black();return m;
    };
    const bark=mat('bark','#65513D'),oak=mat('oak canopy','#526F37'),birch=mat('birch canopy','#75864C'),pine=mat('pine canopy','#375842');
    const trunk=CreateCylinder('trunk source',{height:4.2,diameterTop:.24,diameterBottom:.48,tessellation:6},scene);trunk.material=bark;
    const round=CreateIcoSphere('oak source',{radius:2.7,subdivisions:1,flat:true},scene);round.material=oak;
    const light=CreateIcoSphere('birch source',{radius:2.35,subdivisions:1,flat:true},scene);light.material=birch;
    const cone=CreateCylinder('pine source',{height:6.8,diameterTop:.06,diameterBottom:4.5,tessellation:7},scene);cone.material=pine;
    this.templates=[trunk,round,light,cone];
    for(const t of this.templates){t.setEnabled(false);t.isPickable=false;}
  }
  update(x:number,z:number,altitude:number){
    const cx=Math.floor(x/TILE),cz=Math.floor(z/TILE),active=altitude<450;
    const center=active?cx+','+cz:'overhead';
    if(center!==this.center){
      this.center=center;this.pending=[];
      const desired=new Set<string>();
      if(active){
        for(let dz=-RADIUS;dz<=RADIUS;dz++)for(let dx=-RADIUS;dx<=RADIUS;dx++){
          if(dx*dx+dz*dz>(RADIUS+.6)*(RADIUS+.6))continue;
          const tx=cx+dx,tz=cz+dz,key=tx+','+tz;desired.add(key);
          if(!this.patches.has(key))this.pending.push({x:tx,z:tz,key});
        }
        this.pending.sort((a,b)=>(a.x-cx)**2+(a.z-cz)**2-((b.x-cx)**2+(b.z-cz)**2));
      }
      for(const [key,p] of this.patches)if(!desired.has(key)){
        for(const m of p.parts)m.dispose();this.patches.delete(key);
      }
    }
    // A bounded creation budget prevents sudden multi-second stalls.
    for(let i=0;i<3&&this.pending.length;i++){
      const p=this.pending.shift()!;this.patches.set(p.key,this.buildPatch(p.x,p.z));
    }
  }
  private buildPatch(tx:number,tz:number):Patch{
    const trees:Tree[]=[];
    const spacing=6,cells=TILE/spacing;
    for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
      const gx=tx*cells+i,gz=tz*cells+j;
      const x=(gx+hash(gx,gz,SEED+1))*spacing,z=(gz+hash(gx,gz,SEED+2))*spacing;
      if(Math.abs(x)>WIDTH/2-2||Math.abs(z)>DEPTH/2-2)continue;
      const g=this.terrain.ground(x,z);
      if(g.height<1.6||g.coast<10||g.biome==='marsh')continue;
      const chance=smooth(.20,.75,g.forest)*.72;
      if(hash(gx,gz,SEED+3)>chance)continue;
      trees.push({x,y:g.height,z,s:.62+hash(gx,gz,SEED+4)*.95,angle:hash(gx,gz,SEED+5)*Math.PI*2,
        kind:hash(gx,gz,SEED+9)>(g.moisture>.48?.82:.68)?3:hash(gx,gz,SEED+8)>.69?2:1});
    }
    const parts:Mesh[]=[];
    for(let kind=0;kind<4;kind++){
      const chosen=kind===0?trees:trees.filter(t=>t.kind===kind);
      if(!chosen.length)continue;
      const mesh=this.templates[kind].clone('vegetation-'+tx+'-'+tz+'-'+kind,null,true)!;
      // Babylon clones share their geometry by default. Per-patch thin-instance
      // world-matrix buffers must not overwrite those of another patch.
      mesh.makeGeometryUnique();
      mesh.setEnabled(true);mesh.isPickable=false;
      const buffer=new Float32Array(chosen.length*16);
      for(let i=0;i<chosen.length;i++){
        const t=chosen[i],sy=kind===2?1.27:kind===3?1.10:1;
        const pos=new Vector3(t.x,t.y+(kind===0?2.1:kind===3?5:4.5)*t.s,t.z);
        Matrix.Compose(new Vector3(t.s,t.s*sy,t.s),Quaternion.RotationAxis(Vector3.Up(),t.angle),pos).copyToArray(buffer,i*16);
      }
      mesh.thinInstanceSetBuffer('matrix',buffer,16,true);
      mesh.thinInstanceRefreshBoundingInfo();mesh.freezeWorldMatrix();
      parts.push(mesh);
    }
    return {parts,trees:trees.length};
  }
  get treePatches(){return this.patches.size;}
  get treeCount(){return Array.from(this.patches.values()).reduce((sum,p)=>sum+p.trees,0);}
}
