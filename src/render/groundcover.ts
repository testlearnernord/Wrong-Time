import { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3, Quaternion, Matrix } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { Terrain } from '../world/terrain';
import { WIDTH, DEPTH, SEED } from '../world/geography';
import { hash, smooth } from '../world/noise';

const TILE=24, SPACING=.75, CELLS=TILE/SPACING;
interface Patch {meshes:Mesh[];count:number}
export class GroundCover {
  private patches=new Map<string,Patch>();
  private center='';
  private pending:{x:number;z:number;key:string}[]=[];
  private templates:Mesh[];
  constructor(private scene:Scene,private terrain:Terrain){
    const material=(name:string,hex:string)=>{
      const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);
      m.specularColor=Color3.Black();m.backFaceCulling=false;return m;
    };
    // Small opaque double-sided grass blades; no costly texture alpha or
    // external art. Vertex colours darken the base and warm the tips.
    const grass=new Mesh('grass tuft',scene),data=new VertexData();
    const positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[];
    for(let i=0;i<5;i++){
      const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),s=.34+hash(i,1,SEED)*.25;
      const x=dx*.13,z=dz*.13,b=positions.length/3,wx=-dz*.045,wz=dx*.045;
      positions.push(x-wx,0,z-wz,x+wx,0,z+wz,x+dx*.15,s,z+dz*.15);
      indices.push(b,b+1,b+2);colors.push(.52,.56,.34,1,.52,.56,.34,1,.89,.92,.57,1);
      for(let j=0;j<3;j++)normals.push(0,1,0);
    }
    data.positions=positions;data.indices=indices;data.colors=colors;data.normals=normals;data.applyToMesh(grass);
    grass.material=material('grass blades','#77924E');
    const rock=CreateIcoSphere('stone source',{radius:.38,subdivisions:1,flat:true},scene);
    rock.material=material('weathered stone','#86877C');
    this.templates=[grass,rock];for(const m of this.templates){m.isPickable=false;m.setEnabled(false);}
  }
  update(x:number,z:number,altitude:number){
    const cx=Math.floor(x/TILE),cz=Math.floor(z/TILE),active=altitude<30,key=active?cx+','+cz:'overhead';
    if(key!==this.center){
      this.center=key;this.pending=[];
      const desired=new Set<string>();
      if(active)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
        const tx=cx+dx,tz=cz+dz,k=tx+','+tz;desired.add(k);
        if(!this.patches.has(k))this.pending.push({x:tx,z:tz,key:k});
      }
      this.pending.sort((a,b)=>(a.x-cx)**2+(a.z-cz)**2-((b.x-cx)**2+(b.z-cz)**2));
      for(const [k,p] of this.patches)if(!desired.has(k)){
        for(const m of p.meshes)m.dispose();this.patches.delete(k);
      }
    }
    for(let i=0;i<2&&this.pending.length;i++){
      const p=this.pending.shift()!;this.patches.set(p.key,this.build(p.x,p.z));
    }
  }
  private build(tx:number,tz:number):Patch{
    const buffers:number[][]=[[],[]];let count=0;
    for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++){
      const gx=tx*CELLS+i,gz=tz*CELLS+j;
      const x=(gx+hash(gx,gz,SEED+40))*SPACING,z=(gz+hash(gx,gz,SEED+41))*SPACING;
      if(Math.abs(x)>WIDTH/2-1||Math.abs(z)>DEPTH/2-1)continue;
      const g=this.terrain.ground(x,z);
      if(g.height<.3||g.shoreDistance<2||g.biome==='water')continue;
      const rock=hash(gx,gz,SEED+42)<(g.biome==='shore'?.045:.007);
      const chance=smooth(2,18,g.shoreDistance)*(.62-g.forest*.22);
      if(!rock&&hash(gx,gz,SEED+43)>chance)continue;
      const scale=(.45+hash(gx,gz,SEED+44)*.85)*(g.biome==='marsh'&&!rock?1.65:1);
      const pos=new Vector3(x,g.height+(rock?.1:-.12),z);
      const m=Matrix.Compose(new Vector3(scale,scale*(rock?.52:.85),scale),Quaternion.RotationAxis(Vector3.Up(),hash(gx,gz,SEED+45)*Math.PI*2),pos);
      buffers[rock?1:0].push(...m.asArray());count++;
    }
    const meshes:Mesh[]=[];
    buffers.forEach((b,i)=>{
      if(!b.length)return;
      const m=this.templates[i].clone('ground-'+tx+'-'+tz+'-'+i,null,true)!;
      m.makeGeometryUnique();m.setEnabled(true);m.isPickable=false;
      m.thinInstanceSetBuffer('matrix',new Float32Array(b),16,true);
      m.thinInstanceRefreshBoundingInfo();m.freezeWorldMatrix();meshes.push(m);
    });
    return {meshes,count};
  }
  get count(){return Array.from(this.patches.values()).reduce((sum,p)=>sum+p.count,0);}
}
