import { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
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

export function makeTerrain(scene:Scene, terrain:Terrain){
  const mat=new StandardMaterial('earth',scene);
  mat.diffuseColor=Color3.White();mat.specularColor=Color3.Black();mat.ambientColor=new Color3(.36,.36,.36);
  const texture=new DynamicTexture('earth-grain',{width:128,height:128},scene,true);
  const ctx=texture.getContext();
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const v=Math.floor(218+hash(x,y,SEED+7)*37);
    ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x,y,1,1);
  }
  texture.update();mat.diffuseTexture=texture;
  // Chunk partitioning enables frustum culling and future local streaming.
  const chunks:Mesh[]=[];
  const tile=64;
  for(let z0=0;z0<NZ;z0+=tile) for(let x0=0;x0<NX;x0+=tile){
    const w=Math.min(tile,NX-x0),d=Math.min(tile,NZ-z0);
    const positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[],uvs:number[]=[];
    for(let j=0;j<=d;j++)for(let i=0;i<=w;i++){
      const x=(x0+i)*DX-WIDTH/2,z=(z0+j)*DZ-DEPTH/2,h=terrain.heightAt(x,z);
      positions.push(x,h,z);
      const n=new Vector3(terrain.heightAt(x-DX,z)-terrain.heightAt(x+DX,z),2*DX, (terrain.heightAt(x,z-DZ)-terrain.heightAt(x,z+DZ))*DX/DZ).normalize();
      normals.push(n.x,n.y,n.z);
      colors.push(...terrain.color(x,z),1);uvs.push(x/12,z/12);
    }
    for(let j=0;j<d;j++)for(let i=0;i<w;i++){
      const a=j*(w+1)+i,b=a+w+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
    const mesh=new Mesh('land-'+x0+'-'+z0,scene),data=new VertexData();
    data.positions=positions;data.indices=indices;data.normals=normals;data.colors=colors;data.uvs=uvs;
    data.applyToMesh(mesh);mesh.material=mat;mesh.isPickable=false;
    mesh.freezeWorldMatrix();chunks.push(mesh);
  }
  return chunks;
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
 float waves=sin(p.x*.31+p.y*.23+time*.93)*.56
            +sin(p.x*.74-p.y*.52-time*1.25)*.22
            +sin(p.y*.092+p.x*.15+time*.38)*.22;
 float fine=sin(p.x*1.9+p.y*1.12-time*1.8);
 vec3 c=vColor.rgb*(1.0+waves*.10+fine*.018);
 vec3 viewDir=normalize(cameraPosition-vWorld);
 float fresnel=pow(1.0-clamp(viewDir.y,0.,1.),4.);
 c=mix(c,fogColor,fresnel*.52);
 c+=vec3(.11,.12,.10)*pow(max(0.,waves),12.)*.32;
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
    const depth=smooth(2,95,-terrain.ground(x,z).coast);
    colors.push(lerp(.30,.115,depth),lerp(.43,.26,depth),lerp(.40,.32,depth),1);
  }
  for(let j=0;j<nZ;j++)for(let i=0;i<nX;i++){
    const a=j*(nX+1)+i,b=a+nX+1;indices.push(a,b,a+1,a+1,b,b+1);
  }
  const sea=new Mesh('North Sea and Baltic',scene),data=new VertexData();
  data.positions=positions;data.indices=indices;data.colors=colors;data.applyToMesh(sea);
  sea.material=material;sea.isPickable=false;
  // Far water surrounds the playable rectangle without visible void.
  const horizon=CreateGround('distant water',{width:70000,height:70000},scene);
  const horizonMat=new StandardMaterial('distant water material',scene);
  horizonMat.diffuseColor=new Color3(.16,.29,.34);
  horizonMat.emissiveColor=new Color3(.055,.105,.13);
  horizonMat.specularColor=Color3.Black();
  horizon.position.y=-1;horizon.material=horizonMat;horizon.isPickable=false;
  return material;
}
