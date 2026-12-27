import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { WIDTH, DEPTH, LOCATIONS, project, type LocationId } from '../world/geography';
import { clamp } from '../world/noise';
import { Terrain } from '../world/terrain';
import { coastalSurveyView } from '../world/survey';

export class Flight {
  private keys=new Set<string>();
  private yaw=0;private pitch=0;private drag=false;
  private velocity=Vector3.Zero();
  private kielView:ReturnType<typeof coastalSurveyView>|null=null;
  speed=90;
  movingSpeed=0;
  groundSurvey=false;
  readonly surveyHeight=1.7;
  constructor(readonly camera:UniversalCamera,readonly canvas:HTMLCanvasElement,private terrain:Terrain){
    const relevant=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyQ','KeyE','Space','ControlLeft','ControlRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
    addEventListener('keydown',e=>{
      if(!relevant.has(e.code)||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;
      e.preventDefault();this.keys.add(e.code);
    });
    addEventListener('keyup',e=>this.keys.delete(e.code));
    addEventListener('blur',()=>this.keys.clear());
    document.addEventListener('visibilitychange',()=>this.keys.clear());
    canvas.addEventListener('click',()=>{if(document.pointerLockElement!==canvas) canvas.requestPointerLock?.();});
    canvas.addEventListener('pointerdown',e=>{this.drag=true;canvas.setPointerCapture?.(e.pointerId);});
    canvas.addEventListener('pointerup',()=>this.drag=false);
    canvas.addEventListener('pointercancel',()=>this.drag=false);
    document.addEventListener('mousemove',e=>{
      if(document.pointerLockElement===canvas||this.drag){
        this.yaw+=e.movementX*.0022;this.pitch=clamp(this.pitch+e.movementY*.0022,-1.54,1.54);
      }
    });
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();this.speed=clamp(this.speed*Math.exp(-e.deltaY*.0015),4,700);
    },{passive:false});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    document.addEventListener('pointerlockchange',()=>{this.keys.clear();this.drag=false;});
    this.goTo('kiel');
  }
  goTo(id:LocationId){
    this.groundSurvey=false;
    const p=LOCATIONS.find(p=>p.id===id)!;
    const anchor=project(p.lon,p.lat);
    const view=id==='kiel'?(this.kielView??=coastalSurveyView(this.terrain,anchor,p.bearing)):null;
    const at=view??anchor;
    this.camera.position.set(at.x,Math.max(0,this.terrain.heightAt(at.x,at.z))+p.height,at.z);
    this.yaw=(view?.bearing??p.bearing)*Math.PI/180;this.pitch=view?.coastal?.16:.39;
    this.velocity.setAll(0);this.keys.clear();this.applyRotation();
  }
  overview(){
    this.groundSurvey=false;
    this.camera.position.set(0,DEPTH*1.17,0);
    this.yaw=0;this.pitch=1.54;this.velocity.setAll(0);this.keys.clear();this.applyRotation();
  }
  mapJump(x:number,z:number){
    this.groundSurvey=false;
    this.camera.position.set(x,Math.max(0,this.terrain.heightAt(x,z))+120,z);
    this.pitch=.55;this.velocity.setAll(0);this.keys.clear();this.applyRotation();
  }
  toggleSurvey(){
    this.groundSurvey=!this.groundSurvey;
    const p=this.camera.position;
    p.y=Math.max(0,this.terrain.heightAt(p.x,p.z))+(this.groundSurvey?this.surveyHeight:37);
    this.pitch=this.groundSurvey?.04:.39;
    this.velocity.setAll(0);this.keys.clear();this.applyRotation();
  }
  private applyRotation(){this.camera.rotation.set(this.pitch,this.yaw,0);}
  update(dt:number){
    const is=(...codes:string[])=>codes.some(c=>this.keys.has(c));
    const forward=Number(is('KeyW','ArrowUp'))-Number(is('KeyS','ArrowDown'));
    const strafe=Number(is('KeyD','ArrowRight'))-Number(is('KeyA','ArrowLeft'));
    const up=this.groundSurvey?0:Number(is('KeyE','Space'))-Number(is('KeyQ','ControlLeft','ControlRight'));
    // Horizontal movement stays independent of pitch; precise altitude by Q/E.
    const delta=new Vector3(Math.sin(this.yaw)*forward+Math.cos(this.yaw)*strafe,up,Math.cos(this.yaw)*forward-Math.sin(this.yaw)*strafe);
    if(delta.lengthSquared()>1)delta.normalize();
    const highSpeed=1+Math.min(9,Math.max(0,this.camera.position.y-150)/600);
    delta.scaleInPlace(this.groundSurvey?(is('ShiftLeft','ShiftRight')?4.5:1.4):this.speed*(is('ShiftLeft','ShiftRight')?5:1)*highSpeed);
    this.velocity=Vector3.Lerp(this.velocity,delta,1-Math.exp(-dt*9));
    this.camera.position.addInPlace(this.velocity.scale(dt));
    const p=this.camera.position;
    p.x=clamp(p.x,-WIDTH/2+3,WIDTH/2-3);p.z=clamp(p.z,-DEPTH/2+3,DEPTH/2-3);
    const surface=Math.max(0,this.terrain.heightAt(p.x,p.z));
    p.y=this.groundSurvey?surface+this.surveyHeight:clamp(p.y,surface+2.1,DEPTH*1.42);
    this.movingSpeed=this.velocity.length();this.applyRotation();
  }
  get heading(){return ((this.yaw*180/Math.PI)%360+360)%360;}
}
