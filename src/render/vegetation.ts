import { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3, Quaternion, Matrix } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { Terrain } from '../world/terrain';
import { WIDTH, DEPTH, SEED } from '../world/geography';
import { hash, smooth } from '../world/noise';

const TILE=144, RADIUS=8;
interface Tree {x:number;y:number;z:number;s:number;angle:number;kind:number;}
interface Patch {parts:Mesh[];trees:number;near:boolean;distant:boolean}
export class Vegetation {
  private patches=new Map<string,Patch>();
  private center='';
  private readonly templates:Mesh[][];
  private pending:{x:number;z:number;key:string;near:boolean;distant:boolean}[]=[];
  constructor(private scene:Scene,private terrain:Terrain){
    const mat=(name:string,c:string)=>{
      const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(c);
      m.specularColor=Color3.Black();return m;
    };
    const bark=mat('bark','#65513D'),oak=mat('oak canopy','#425D34'),birch=mat('birch canopy','#687E43'),pine=mat('pine canopy','#375842');
    // Small original textures, shared by every tree; no network assets.
    function grain(name:string,barkTexture:boolean){
      const tex=new DynamicTexture(name,{width:64,height:128},scene,true),ctx=tex.getContext();
      for(let y=0;y<128;y++)for(let x=0;x<64;x++){
        const a=hash(Math.floor(x/3),Math.floor(y/(barkTexture?24:5)),SEED+72),b=hash(x,y,SEED+73);
        const v=Math.floor(154+a*70+b*31);
        ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x,y,1,1);
      }
      tex.update();return tex;
    }
    bark.diffuseTexture=grain('procedural bark',true);
    const leaves=grain('procedural leaf mottling',false);
    oak.diffuseTexture=leaves;birch.diffuseTexture=leaves;pine.diffuseTexture=leaves;
    const trunk=CreateCylinder('trunk source',{height:5.4,diameterTop:.16,diameterBottom:.43,tessellation:7},scene);trunk.material=bark;
    const fork=trunk.clone('near trunk base',null,true)!;
    const branches=[-.65,.65].map((angle,i)=>{
      const branch=CreateCylinder('branch '+i,{height:2.6,diameterTop:.045,diameterBottom:.17,tessellation:5},scene);
      branch.rotation.z=angle;branch.position.set(-Math.sin(angle)*.7,1.8,i*.12);branch.material=bark;return branch;
    });
    const nearTrunk=Mesh.MergeMeshes([fork,...branches],true,false)!;nearTrunk.material=bark;
    function crown(name:string,material:StandardMaterial,radius:number,offsets:number[][],subdivisions:number){
      const lobes=offsets.map(([x,y,z,s])=>{
        const m=CreateIcoSphere(name+' lobe',{radius,subdivisions,flat:false},scene);
        m.position.set(x,y,z);m.scaling.setAll(s);m.material=material;return m;
      });
      const merged=Mesh.MergeMeshes(lobes,true,false)!;merged.name=name;merged.material=material;return merged;
    }
    const round=crown('oak source',oak,2.1,[[-1.2,-.25,0,.98],[1.1,-.15,.35,1],[0,1.35,-.35,1.04]],2);
    const light=crown('birch source',birch,1.85,[[-.55,-.4,.15,1],[.6,.65,-.25,.84],[-.2,1.6,0,.68]],2);
    const lower=CreateCylinder('pine lower',{height:4.6,diameterTop:.45,diameterBottom:3.9,tessellation:9},scene);
    const upper=CreateCylinder('pine upper',{height:4.4,diameterTop:.06,diameterBottom:2.9,tessellation:8},scene);upper.position.y=2.2;
    const cone=Mesh.MergeMeshes([lower,upper],true,false)!;cone.name='pine source';cone.material=pine;
    const farOak=crown('far oak',oak,2.1,[[-1.2,-.25,0,.98],[1.1,-.15,.35,1],[0,1.35,-.35,1.04]],1);
    const farBirch=crown('far birch',birch,1.85,[[-.55,-.4,.15,1],[.6,.65,-.25,.84],[-.2,1.6,0,.68]],1);
    const farPine=CreateCylinder('far pine',{height:6.8,diameterTop:.06,diameterBottom:3.9,tessellation:7},scene);farPine.material=pine;
    this.templates=[[trunk,farOak,farBirch,farPine],[nearTrunk,round,light,cone]];
    for(const t of new Set(this.templates.flat())){t.setEnabled(false);t.isPickable=false;}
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
          const near=dx*dx+dz*dz<=2,distant=dx*dx+dz*dz>25;
          const old=this.patches.get(key);
          if(!old||old.near!==near||old.distant!==distant)this.pending.push({x:tx,z:tz,key,near,distant});
        }
        this.pending.sort((a,b)=>(a.x-cx)**2+(a.z-cz)**2-((b.x-cx)**2+(b.z-cz)**2));
      }
      for(const [key,p] of this.patches)if(!desired.has(key)){
        for(const m of p.parts)m.dispose();this.patches.delete(key);
      }
    }
    // A bounded creation budget prevents sudden multi-second stalls.
    for(let i=0;i<3&&this.pending.length;i++){
      const p=this.pending.shift()!,old=this.patches.get(p.key);
      if(old)for(const m of old.parts)m.dispose();
      this.patches.set(p.key,this.buildPatch(p.x,p.z,p.near,p.distant));
    }
  }
  private buildPatch(tx:number,tz:number,near:boolean,distant:boolean):Patch{
    const trees:Tree[]=[];
    const spacing=6,cells=TILE/spacing;
    for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
      const gx=tx*cells+i,gz=tz*cells+j;
      const x=(gx+hash(gx,gz,SEED+1))*spacing,z=(gz+hash(gx,gz,SEED+2))*spacing;
      if(Math.abs(x)>WIDTH/2-2||Math.abs(z)>DEPTH/2-2)continue;
      const g=this.terrain.ground(x,z);
      if(g.height<1.6||g.shoreDistance<10||g.biome==='marsh'||g.biome==='water')continue;
      const chance=smooth(.25,.78,g.forest)*.84;
      if(distant&&hash(gx,gz,SEED+16)>.28)continue;
      if(hash(gx,gz,SEED+3)>chance)continue;
      trees.push({x,y:g.height,z,s:.65+hash(gx,gz,SEED+4)*1.35,angle:hash(gx,gz,SEED+5)*Math.PI*2,
        kind:hash(gx,gz,SEED+9)>(g.moisture>.48?.82:.68)?3:hash(gx,gz,SEED+8)>.69?2:1});
    }
    const parts:Mesh[]=[];
    for(let kind=0;kind<4;kind++){
      // Sparse distant canopy, no trunks or high-detail geometry.
      if(distant&&kind!==1)continue;
      const chosen=kind===0||distant?trees:trees.filter(t=>t.kind===kind);
      if(!chosen.length)continue;
      const mesh=this.templates[near?1:0][kind].clone('vegetation-'+tx+'-'+tz+'-'+kind,null,true)!;
      // Babylon clones share their geometry by default. Per-patch thin-instance
      // world-matrix buffers must not overwrite those of another patch.
      mesh.makeGeometryUnique();
      mesh.setEnabled(true);mesh.isPickable=false;
      const buffer=new Float32Array(chosen.length*16);
      for(let i=0;i<chosen.length;i++){
        const t=chosen[i],sy=kind===2?1.27:kind===3?1.10:1;
        const pos=new Vector3(t.x,t.y-.22+(kind===0?2.7:kind===3?5.0:5.5)*t.s,t.z);
        Matrix.Compose(new Vector3(t.s,t.s*sy,t.s),Quaternion.RotationAxis(Vector3.Up(),t.angle),pos).copyToArray(buffer,i*16);
      }
      mesh.thinInstanceSetBuffer('matrix',buffer,16,true);
      mesh.thinInstanceRefreshBoundingInfo();mesh.freezeWorldMatrix();
      parts.push(mesh);
    }
    return {parts,trees:trees.length,near,distant};
  }
  get treePatches(){return this.patches.size;}
  get treeCount(){return Array.from(this.patches.values()).reduce((sum,p)=>sum+p.trees,0);}
}
