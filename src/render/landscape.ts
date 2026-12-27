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

export function makeTerrain(scene:Scene, terrain:Terrain){
  const mat=new StandardMaterial('earth',scene);
  mat.backFaceCulling=false;mat.diffuseColor=Color3.White();mat.specularColor=Color3.Black();mat.ambientColor=new Color3(.36,.36,.36);
  const texture=new DynamicTexture('earth-grain',{width:128,height:128},scene,true);
  const ctx=texture.getContext();
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const v=Math.floor(218+hash(x,y,SEED+7)*37);
    ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x,y,1,1);
  }
  texture.update();mat.diffuseTexture=texture;
  // The world field remains high resolution; rendering uses three mesh
  // resolutions per chunk. This is purely visual and never changes terrain data.
  const chunks:{cx:number;cz:number;levels:Mesh[];active:number}[]=[];
  const tile=64;
  for(let z0=0;z0<NZ;z0+=tile) for(let x0=0;x0<NX;x0+=tile){
    const w=Math.min(tile,NX-x0),d=Math.min(tile,NZ-z0);
    const levels:Mesh[]=[];
    for (const step of [1,2,4]){
      const positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[],uvs:number[]=[];
      const cols=w/step,rows=d/step;
      function vert(x:number,z:number,lower=0){
        const index=positions.length/3,h=terrain.heightAt(x,z);
        positions.push(x,h-lower,z);
        const n=new Vector3(terrain.heightAt(x-DX,z)-terrain.heightAt(x+DX,z),2*DX, (terrain.heightAt(x,z-DZ)-terrain.heightAt(x,z+DZ))*DX/DZ).normalize();
        normals.push(n.x,n.y,n.z);
        colors.push(...terrain.color(x,z),1);uvs.push(x/12,z/12);
        return index;
      }
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        vert((x0+i*step)*DX-WIDTH/2,(z0+j*step)*DZ-DEPTH/2);
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const a=j*(cols+1)+i,b=a+cols+1;
        indices.push(a,a+1,b,a+1,b+1,b);
      }
      // Short edge skirts conceal T-junctions between adjacent resolutions.
      const edges=[
        Array.from({length:cols+1},(_,i)=>i),
        Array.from({length:cols+1},(_,i)=>rows*(cols+1)+i),
        Array.from({length:rows+1},(_,j)=>j*(cols+1)),
        Array.from({length:rows+1},(_,j)=>j*(cols+1)+cols),
      ];
      for(const edge of edges){
        const bottom=edge.map(i=>vert(positions[i*3],positions[i*3+2],7));
        for(let i=0;i<edge.length-1;i++)indices.push(edge[i],bottom[i],edge[i+1],edge[i+1],bottom[i],bottom[i+1]);
      }
      const mesh=new Mesh('land-'+x0+'-'+z0+'-lod'+step,scene),data=new VertexData();
      data.positions=positions;data.indices=indices;data.normals=normals;data.colors=colors;data.uvs=uvs;
      data.applyToMesh(mesh);mesh.material=mat;mesh.isPickable=false;
      mesh.freezeWorldMatrix();mesh.setEnabled(false);levels.push(mesh);
    }
    chunks.push({cx:(x0+w/2)*DX-WIDTH/2,cz:(z0+d/2)*DZ-DEPTH/2,levels,active:-1});
  }
  return {
    update(p:Vector3){
      for(const c of chunks){
        const dist=Math.hypot(p.x-c.cx,p.z-c.cz,Math.max(0,p.y-40));
        const level=dist<720?0:dist<1750?1:2;
        if(level===c.active)continue;
        if(c.active>=0)c.levels[c.active].setEnabled(false);
        c.levels[level].setEnabled(true);c.active=level;
      }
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
 vec3 c=vColor.rgb*(1.0+waves*.045+fine*.008);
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
  const nX=NX/4,nZ=NZ/4;
  for(let j=0;j<=nZ;j++)for(let i=0;i<=nX;i++){
    const x=(i/nX-.5)*WIDTH,z=(j/nZ-.5)*DEPTH;
    positions.push(x,0,z);
    const depth=smooth(2,95,-terrain.ground(x,z).coast);
    colors.push(lerp(.30,.115,depth),lerp(.43,.26,depth),lerp(.40,.32,depth),1);
  }
  for(let j=0;j<nZ;j++)for(let i=0;i<nX;i++){
    const a=j*(nX+1)+i,b=a+nX+1;indices.push(a,a+1,b,a+1,b+1,b);
  }
  // Four non-overlapping ocean extensions, using the same shader. An
  // overlapping horizon plane produces depth fighting at aerial altitudes.
  const extent=25000,halfW=WIDTH/2,halfD=DEPTH/2;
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
  return material;
}
