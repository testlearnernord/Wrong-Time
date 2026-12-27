import { Scene } from '@babylonjs/core/scene';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Effect } from '@babylonjs/core/Materials/effect';
import { WIDTH, DEPTH } from '../world/geography';

Effect.ShadersStore.wrongTimeSkyVertexShader=`
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 vDirection;
void main(){
 vDirection=position;
 gl_Position=worldViewProjection*vec4(position,1.0);
}`;
Effect.ShadersStore.wrongTimeSkyFragmentShader=`
precision highp float;
varying vec3 vDirection;
uniform float time;
float rand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+vec2(1.,1.)),f.x),f.y);
}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(5.3,1.7);a*=.5;}return s;}
void main(){
 vec3 d=normalize(vDirection);
 float y=max(0.,d.y);
 vec3 horizon=vec3(.65,.75,.80),zenith=vec3(.18,.39,.66);
 vec3 col=mix(horizon,zenith,pow(y,.48));
 vec3 sun=normalize(vec3(-.65,.48,-.35));
 float sunDot=max(0.,dot(sun,d));
 col+=vec3(.23,.16,.08)*pow(sunDot,10.);
 col+=vec3(.95,.75,.45)*smoothstep(.9985,.9998,sunDot);
 // Smooth hemispheric projection; no singularity or vertical streaks at the horizon.
 vec2 p=d.xz/(.34+.66*y)*4.2+vec2(time*.004,time*.002);
 float density=fbm(p);
 float shade=fbm(p+vec2(.07,.12));
 float clouds=smoothstep(.43,.64,density)*smoothstep(.06,.27,d.y);
 vec3 cloud=mix(vec3(.42,.49,.59),vec3(.96,.95,.89),smoothstep(.40,.65,shade));
 cloud+=vec3(.12,.07,.02)*pow(sunDot,4.);
 col=mix(col,cloud,clouds*.94);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
export function makeSky(scene:Scene){
  const sphere=CreateSphere('procedural Baltic sky',{diameter:Math.max(WIDTH,DEPTH)*4,segments:24},scene);
  const material=new ShaderMaterial('sky atmosphere',scene,{vertex:'wrongTimeSky',fragment:'wrongTimeSky'},{attributes:['position'],uniforms:['worldViewProjection','time']});
  material.backFaceCulling=false;material.disableDepthWrite=true;
  sphere.material=material;sphere.infiniteDistance=true;sphere.isPickable=false;sphere.alwaysSelectAsActiveMesh=true;
  return material;
}
