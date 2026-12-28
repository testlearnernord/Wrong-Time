import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { Terrain } from './world/terrain';
import { RegionalTerrain } from './world/regional-terrain';
import elevationMeta from './generated/kiel-elevation.json';
import elevationUrl from './generated/kiel-elevation.bin?url';
import { WIDTH,DEPTH,LOCATIONS,project,unproject,regionName, type LocationId } from './world/geography';
import { makeTerrain,makeSea } from './render/landscape';
import { Vegetation } from './render/vegetation';
import { GroundCover } from './render/groundcover';
import { Flight } from './render/flight';
import { makeSky } from './render/sky';
import './style.css';

const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=byId<HTMLCanvasElement>('world');
const status=byId('load-status');
const nextPaint=()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
const map=byId<HTMLCanvasElement>('map'),ctx=map.getContext('2d')!;
const sel=byId<HTMLSelectElement>('location');
function drawMapBackground(terrain:Terrain){
  const c=document.createElement('canvas');c.width=map.width;c.height=map.height;
  const g=c.getContext('2d')!,im=g.createImageData(c.width,c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const wx=(x/c.width-.5)*WIDTH,wz=(.5-y/c.height)*DEPTH,gr=terrain.ground(wx,wz);
    const color=gr.biome==='water'?[42,74,85]:terrain.color(wx,wz,gr).map(v=>Math.floor(70+v*220));
    const i=(y*c.width+x)*4;im.data.set([...color,255],i);
  }
  g.putImageData(im,0,0);
  if(terrain.regional){
    const r=terrain.regional.heightGrid;
    g.strokeStyle='#e3c88a';g.lineWidth=1;g.setLineDash([3,3]);
    g.strokeRect((r.x0/WIDTH+.5)*c.width,(.5-r.z0/DEPTH)*c.height,(r.x1-r.x0)/WIDTH*c.width,(r.z0-r.z1)/DEPTH*c.height);
  }
  return c;
}
async function boot(){
  if(!Engine.isSupported())throw new Error('WebGL wird von diesem Browser nicht unterstützt.');
  await nextPaint();
  const started=performance.now();
  status.textContent='Referenzregion Kiel wird geladen …';
  const response=await fetch(elevationUrl);
  if(!response.ok)throw new Error('Kiel-Reliefdaten fehlen ('+response.status+')');
  const regional=new RegionalTerrain(elevationMeta,await response.arrayBuffer());
  const terrain=new Terrain(undefined,regional);
  status.textContent='Gelände, Küstenwasser und Beleuchtung werden aufgebaut …';
  await nextPaint();
  const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,adaptToDeviceRatio:false},true);
  engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio/1.5));
  const scene=new Scene(engine);
  const haze=new Color3(.65,.75,.80);scene.clearColor=new Color4(haze.r,haze.g,haze.b,1);scene.fogColor=haze;scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.00085;
  scene.ambientColor=new Color3(.58,.58,.54);
  const camera=new UniversalCamera('Free survey camera',new Vector3(0,100,0),scene);
  camera.minZ=.25;camera.maxZ=DEPTH*3;camera.fov=1.05;scene.activeCamera=camera;
  const skyLight=new HemisphericLight('Baltic sky',new Vector3(0,1,0),scene);
  skyLight.intensity=.85;skyLight.diffuse=new Color3(.95,.97,1);skyLight.groundColor=new Color3(.35,.38,.30);
  const sun=new DirectionalLight('Low afternoon sun',new Vector3(.65,-.48,.35),scene);
  sun.intensity=1.18;sun.diffuse=new Color3(1,.87,.68);
  const sky=makeSky(scene);
  const landscape=makeTerrain(scene,terrain);
  const sea=makeSea(scene,terrain);
  const vegetation=new Vegetation(scene,terrain),cover=new GroundCover(scene,terrain),flight=new Flight(camera,canvas,terrain);
  const mapBg=drawMapBackground(terrain);
  let titleTime=0,time=0,frameCount=0,bootMs=0;
  const frameTimes:number[]=[];
  const diag=byId('diagnostics');
  byId<HTMLAnchorElement>('geo-notice').href=import.meta.env.BASE_URL+'geodata-notice.txt';
  let noticeTimer:number|undefined;
  const announce=(message:string)=>{
    const el=byId('notice');el.textContent=message;el.hidden=false;clearTimeout(noticeTimer);
    noticeTimer=window.setTimeout(()=>el.hidden=true,2300);
  };
  function jump(id:LocationId){flight.goTo(id);sel.value=id;announce(LOCATIONS.find(p=>p.id===id)!.name);}
  function overview(){flight.overview();announce('Kimbrische Halbinsel · Nordausrichtung');}
  for(const p of LOCATIONS){const opt=document.createElement('option');opt.value=p.id;opt.textContent=p.name;sel.append(opt);}
  sel.value='kiel';sel.addEventListener('change',()=>jump(sel.value as LocationId));
  function toggleSurvey(){flight.toggleSurvey();announce(flight.groundSurvey?'Bodenansicht · 1,70 m · Kameratest':'Freie Flugkamera');}
  byId('survey').addEventListener('click',toggleSurvey);
  byId('overview').addEventListener('click',overview);byId('home').addEventListener('click',()=>jump('kiel'));
  map.addEventListener('click',e=>{
    const rect=map.getBoundingClientRect();
    // object-fit:contain can introduce letterboxing in short viewports
    const scale=Math.min(rect.width/map.width,rect.height/map.height);
    const px=(e.clientX-rect.left-(rect.width-map.width*scale)/2)/scale;
    const py=(e.clientY-rect.top-(rect.height-map.height*scale)/2)/scale;
    if(px<0||py<0||px>map.width||py>map.height)return;
    const x=(px/map.width-.5)*WIDTH,z=(.5-py/map.height)*DEPTH;flight.mapJump(x,z);
    announce(regionName(x,z));
  });
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;
    if(e.code==='KeyG')toggleSurvey();
    if(e.code==='KeyM')overview();
    if(e.code==='KeyR')jump('kiel');
    if(e.code==='KeyH')byId('hud').hidden=!byId('hud').hidden;
    if(e.code==='KeyP')diag.hidden=!diag.hidden;
  });
  document.addEventListener('pointerlockchange',()=>{
    byId('mouse-hint').textContent=document.pointerLockElement===canvas?'Freie Kamera aktiv · Esc löst die Maus · H blendet HUD aus':'Klick in die Welt, um die Kamera frei zu steuern · Esc löst die Maus';
  });
  const updateHud=()=>{
    const p=camera.position,coord=unproject(p.x,p.z),gr=terrain.ground(p.x,p.z);
    const cardinals=['N','NO','O','SO','S','SW','W','NW'];
    byId('region').textContent=regionName(p.x,p.z);
    byId('coordinates').textContent=coord.lat.toFixed(3)+'° N · '+coord.lon.toFixed(3)+'° O';
    byId('heading').textContent=cardinals[Math.round(flight.heading/45)%8];
    byId('degrees').textContent=Math.round(flight.heading)+'°';
    byId('altitude').textContent=Math.round(p.y)+' m';
    byId('speed').textContent=Math.round(flight.movingSpeed)+' m/s';
    byId('fps').textContent=Math.round(engine.getFps()).toString();
    const survey=byId('survey'),pressed=String(flight.groundSurvey);
    if(survey.getAttribute('aria-pressed')!==pressed){
      survey.textContent=flight.groundSurvey?'Flugkamera (G)':'Bodenansicht (G)';
      survey.setAttribute('aria-pressed',pressed);
    }
    const source=terrain.dataSourceAt(p.x,p.z);
    const sourceLabel=source==='dem'?'KIEL · DSM':source==='blend'?'ÜBERGANG':'SYNTHETISCH';
    byId('world-status').textContent=(flight.groundSurvey?'BODENANSICHT · ':'GELÄNDE 1:10 · ')+(gr.waterKind==='lake'?'BINNENGEWÄSSER':{shore:'UFER',marsh:'FEUCHTGEBIET',meadow:'WIESE',woodland:'WALD',heath:'HEIDE',water:'MEER'}[gr.biome]);
    byId('geo-source').textContent=sourceLabel;
    canvas.dataset.terrainSource=source;
    canvas.dataset.waterKind=gr.waterKind??'land';
    canvas.dataset.waterLevel=gr.waterLevel?.toFixed(2)??'';
    if(!diag.hidden){
      const samples=[...frameTimes].sort((a,b)=>a-b),p95=samples[Math.max(0,Math.ceil(samples.length*.95)-1)]??0;
      byId('diag-frame').textContent=p95.toFixed(1)+' ms (P95 · '+samples.length+' Frames)';
      byId('diag-nodes').textContent=landscape.residentNodes+' / 640 · '+landscape.activeLeaves+' sichtbar';
      byId('diag-buffers').textContent=(terrain.dataBytes/1048576).toFixed(1)+' MiB (nur Weltfelder)';
      byId('diag-vegetation').textContent=vegetation.treeCount+' Bäume · '+cover.count+' Bodenelemente';
      byId('diag-slope').textContent=terrain.slopeAt(p.x,p.z).toFixed(1)+'° · '+gr.height.toFixed(2)+' m Gelände';
      byId('diag-boot').textContent=(bootMs/1000).toFixed(2)+' s · bis zum ersten Frame';
    }
    ctx.drawImage(mapBg,0,0);
    for(const l of LOCATIONS){
      const xy=project(l.lon,l.lat),px=(xy.x/WIDTH+.5)*map.width,py=(.5-xy.z/DEPTH)*map.height;
      ctx.fillStyle='#efe6b7';ctx.beginPath();ctx.arc(px,py,2.4,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#1b302c';ctx.lineWidth=1;ctx.stroke();
    }
    const mx=(p.x/WIDTH+.5)*map.width,my=(.5-p.z/DEPTH)*map.height;
    ctx.save();ctx.translate(mx,my);ctx.rotate(flight.heading*Math.PI/180);
    ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();
    ctx.fillStyle='#fff1ba';ctx.strokeStyle='#16231b';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();
    // Diagnostics are UI-visible and usable by browser smoke tests.
    canvas.dataset.survey=String(flight.groundSurvey);
    canvas.dataset.clearance=(p.y-terrain.surfaceAt(p.x,p.z)).toFixed(2);
    canvas.dataset.closeChunks=String(landscape.closeChunks);
    canvas.dataset.terrainNodes=String(landscape.residentNodes);
    canvas.dataset.terrainLeaves=String(landscape.activeLeaves);
    canvas.dataset.terrainCreated=String(landscape.createdNodes);
    canvas.dataset.groundCover=String(cover.count);
    canvas.dataset.treeCount=String(vegetation.treeCount);
    canvas.dataset.cameraX=p.x.toFixed(2);canvas.dataset.cameraY=p.y.toFixed(2);canvas.dataset.cameraZ=p.z.toFixed(2);
  };
  engine.runRenderLoop(()=>{
    const frameMs=engine.getDeltaTime();
    if(frameCount>0&&Number.isFinite(frameMs)&&frameMs>0){frameTimes.push(frameMs);if(frameTimes.length>120)frameTimes.shift();}
    const dt=Math.min(.20,frameMs/1000||.016);
    time+=dt;flight.update(dt);
    const p=camera.position;
    // Raise the near clipping plane at survey altitude for depth precision.
    camera.minZ=Math.max(.25,p.y/200);
    scene.fogDensity=.00035/(1+Math.max(0,p.y-100)/300);
    sky.setFloat('time',time);
    sea.setFloat('time',time);sea.setVector3('cameraPosition',p);sea.setColor3('fogColor',haze);sea.setFloat('fogDensity',scene.fogDensity);
    frameCount++;landscape.update(p);vegetation.update(p.x,p.z,p.y);cover.update(p.x,p.z,p.y-terrain.surfaceAt(p.x,p.z));
    scene.render();
    if(time-titleTime>.12){titleTime=time;updateHud();}
    if(frameCount===1){
      bootMs=performance.now()-started;
      byId('loading').hidden=true;byId('hud').hidden=false;canvas.dataset.ready='true';updateHud();
    }
  });
  addEventListener('resize',()=>engine.resize());
}
boot().catch(err=>{
  console.error(err);status.textContent='Die Welt konnte nicht geladen werden: '+(err instanceof Error?err.message:String(err));
  document.querySelector('.loader')?.remove();
});
