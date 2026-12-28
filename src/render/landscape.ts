import { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Effect } from '@babylonjs/core/Materials/effect';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import { WIDTH, DEPTH, SEED } from '../world/geography';
import { Terrain, NX,NZ,DX,DZ } from '../world/terrain';
import { hash, lerp, smooth } from '../world/noise';
import { rootTiles,splitTile,tileSegments,tileDistance,shouldSplit,MAX_DEPTH,MAX_RESIDENT_NODES,CHILD_BUILD_BUDGET,type Tile } from '../world/terrain-lod';

export function makeTerrain(scene:Scene, terrain:Terrain){
  const mat=new StandardMaterial('earth',scene);
  mat.backFaceCulling=false;mat.diffuseColor=Color3.White();mat.specularColor=Color3.Black();mat.ambientColor=new Color3(.36,.36,.36);
  const texture=new DynamicTexture('earth-grain',{width:128,height:128},scene,true);
  const ctx=texture.getContext();
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const v=Math.floor(188+hash(x,y,SEED+7)*48+hash(Math.floor(x/4),Math.floor(y/4),SEED+8)*19);
    ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x,y,1,1);
  }
  texture.update();mat.diffuseTexture=texture;
  interface Node {tile:Tile;mesh:Mesh;children:Node[]|null}
  let resident=0,activeLeaves=0,closeChunks=0,created=0;
  function makeNode(t:Tile):Node{
    const positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[],uvs:number[]=[];
    const cols=tileSegments(t),rows=cols;
    function vert(x:number,z:number,lower=0){
      const index=positions.length/3,g=terrain.ground(x,z),h=g.height;
      positions.push(x,h-lower,z);
      const sample=1;
      const n=new Vector3(terrain.heightAt(x-sample,z)-terrain.heightAt(x+sample,z),2*sample,
        terrain.heightAt(x,z-sample)-terrain.heightAt(x,z+sample)).normalize();
      normals.push(n.x,n.y,n.z);colors.push(...terrain.color(x,z,g),1);uvs.push(x/4,z/4);
      return index;
    }
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)vert(t.x0+i*t.w/cols,t.z0+j*t.d/rows);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+cols+1;indices.push(a,a+1,b,a+1,b+1,b);
    }
    const edges=[
      Array.from({length:cols+1},(_,i)=>i),
      Array.from({length:cols+1},(_,i)=>rows*(cols+1)+i),
      Array.from({length:rows+1},(_,j)=>j*(cols+1)),
      Array.from({length:rows+1},(_,j)=>j*(cols+1)+cols),
    ];
    // Skirts hide cross-resolution gaps without creating a second surface.
    const skirt=Math.max(.4,Math.min(12,t.w/cols*.6));
    for(const edge of edges){
      const bottom=edge.map(i=>vert(positions[i*3],positions[i*3+2],skirt));
      for(let i=0;i<edge.length-1;i++)indices.push(edge[i],bottom[i],edge[i+1],edge[i+1],bottom[i],bottom[i+1]);
    }
    const mesh=new Mesh('land-'+t.depth+'-'+t.x0+'-'+t.z0,scene),data=new VertexData();
    data.positions=positions;data.indices=indices;data.normals=normals;data.colors=colors;data.uvs=uvs;
    data.applyToMesh(mesh);mesh.material=mat;mesh.isPickable=false;mesh.freezeWorldMatrix();
    resident++;return {tile:t,mesh,children:null};
  }
  const roots=rootTiles(NX,NZ).map(makeNode);
  function destroy(n:Node){
    if(n.children)for(const child of n.children)destroy(child);
    n.mesh.dispose();resident--;
  }
  function visit(n:Node,p:Vector3,alt:number){
    const split=shouldSplit(n.tile,p.x,p.z,alt,!!n.children);
    if(!split&&n.children){
      // Parent is restored in the same frame before rendering.
      n.mesh.setEnabled(true);
      for(const child of n.children)destroy(child);
      n.children=null;
    }
    if(split&&!n.children&&created+4<=CHILD_BUILD_BUDGET&&resident+4<=MAX_RESIDENT_NODES){
      // Keep the parent visible until a complete set of children exists.
      n.children=splitTile(n.tile).map(makeNode);created+=4;n.mesh.setEnabled(false);
    }
    if(n.children){
      const ordered=[...n.children].sort((a,b)=>tileDistance(a.tile,p.x,p.z,alt)-tileDistance(b.tile,p.x,p.z,alt));
      for(const child of ordered)visit(child,p,alt);
    }else{
      activeLeaves++;
      if(n.tile.depth===MAX_DEPTH)closeChunks++;
    }
  }
  return {
    get closeChunks(){return closeChunks;},
    get residentNodes(){return resident;},
    get activeLeaves(){return activeLeaves;},
    get createdNodes(){return created;},
    update(p:Vector3){
      const alt=Math.max(0,p.y-terrain.surfaceAt(p.x,p.z));
      created=0;activeLeaves=0;closeChunks=0;
      const ordered=[...roots].sort((a,b)=>tileDistance(a.tile,p.x,p.z,alt)-tileDistance(b.tile,p.x,p.z,alt));
      for(const root of ordered)visit(root,p,alt);
    },
  };

}

Effect.ShadersStore.wrongTimeSeaVertexShader=`
precision highp float;
attribute vec3 position;
attribute vec4 color;
uniform mat4 worldViewProjection;
varying vec3 vWorld;
varying vec4 vColor;
void main(){
 vWorld=position;
 vColor=color;
 gl_Position=worldViewProjection*vec4(position,1.0);
}`;
Effect.ShadersStore.wrongTimeSeaFragmentShader=`
precision highp float;
varying vec3 vWorld;
varying vec4 vColor;
uniform float time;
uniform vec3 cameraPosition;
uniform vec3 fogColor;
uniform float fogDensity;
void main(){
 vec2 p=vWorld.xz;
 float phase=sin(p.x*.031+p.y*.047)*2.1+sin(p.y*.063-p.x*.035)*.7;
 float waves=sin(p.x*.31+p.y*.23+time*.93+phase)*.56
            +sin(p.x*.74-p.y*.52-time*1.25+phase*1.3)*.22
            +sin(p.y*.092+p.x*.15+time*.38)*.22;
 float fine=sin(p.x*1.9+p.y*1.12-time*1.8);
 float distanceToEye=length(cameraPosition-vWorld);
 float detail=1.-smoothstep(180.,1250.,distanceToEye);
 vec3 c=vColor.rgb*(1.0+(waves*.10+fine*.025)*detail);
 vec3 viewDir=normalize(cameraPosition-vWorld);
 float fresnel=pow(1.0-clamp(viewDir.y,0.,1.),4.);
 vec3 normal=normalize(vec3(detail*(.12*cos(p.x*.31+p.y*.23+time*.93+phase)+.055*cos(p.x*.74-p.y*.52-time*1.25)),1.,detail*.09*cos(p.x*.31+p.y*.23+time*.93+phase)));
 vec3 light=normalize(vec3(-.65,.48,-.35));
 float sparkle=pow(max(0.,dot(normal,normalize(light+viewDir))),72.);
 c=mix(c,vec3(.49,.65,.76),fresnel*.62);
 c+=vec3(.75,.63,.40)*sparkle*.65;
 c+=vec3(.11,.12,.10)*pow(max(0.,waves),12.)*.52*detail;
 float fog=1.-exp(-pow(length(cameraPosition-vWorld)*fogDensity,2.));
 gl_FragColor=vec4(mix(c,fogColor,clamp(fog,0.,.97)),1.);
}`;
export function makeSea(scene:Scene,terrain:Terrain){
  const material=new ShaderMaterial('tidal water',scene,{vertex:'wrongTimeSea',fragment:'wrongTimeSea'},
    {attributes:['position','color'],uniforms:['worldViewProjection','time','cameraPosition','fogColor','fogDensity']});
  material.backFaceCulling=false;
  const positions:number[]=[],indices:number[]=[],colors:number[]=[];
  const nX=NX/2,nZ=NZ/2;
  for(let j=0;j<=nZ;j++)for(let i=0;i<=nX;i++){
    const x=(i/nX-.5)*WIDTH,z=(j/nZ-.5)*DEPTH;
    positions.push(x,0,z);
    const depth=smooth(2,95,-terrain.coastAt(x,z));
    colors.push(lerp(.30,.115,depth),lerp(.43,.26,depth),lerp(.40,.32,depth),1);
  }
  for(let j=0;j<nZ;j++)for(let i=0;i<nX;i++){
    const a=j*(nX+1)+i,b=a+nX+1;indices.push(a,a+1,b,a+1,b+1,b);
  }
  // Four non-overlapping ocean extensions, using the same shader. An
  // overlapping horizon plane produces depth fighting at aerial altitudes.
  const extent=Math.max(WIDTH,DEPTH)*2,halfW=WIDTH/2,halfD=DEPTH/2;
  for(const [x0,z0,x1,z1] of [
    [-extent,-extent,-halfW,extent],[halfW,-extent,extent,extent],
    [-halfW,-extent,halfW,-halfD],[-halfW,halfD,halfW,extent],
  ]){
    const base=positions.length/3;
    positions.push(x0,0,z0,x1,0,z0,x0,0,z1,x1,0,z1);
    for(let i=0;i<4;i++)colors.push(.115,.26,.32,1);
    indices.push(base,base+1,base+2,base+1,base+3,base+2);
  }
  const sea=new Mesh('North Sea and Baltic',scene),data=new VertexData();
  data.positions=positions;data.indices=indices;data.colors=colors;data.applyToMesh(sea);
  sea.material=material;sea.isPickable=false;
  // Inland water is at its own elevation, never part of the zero-level sea.
  for(const lake of terrain.regional?.lakes??[]){
    const {positions,indices}=lake.surfaceGeometry(),colors:number[]=[];
    for(let i=0;i<positions.length/3;i++)colors.push(.18,.34,.34,1);
    const mesh=new Mesh('lake-'+lake.meta.id,scene),data=new VertexData();
    data.positions=positions;data.indices=indices;data.colors=colors;data.applyToMesh(mesh);
    mesh.material=material;mesh.isPickable=false;mesh.freezeWorldMatrix();
  }
  return material;
}
