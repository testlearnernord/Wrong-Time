import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { RegionalTerrain } from '../src/world/regional-terrain';
import assert from 'node:assert/strict';
import { WIDTH, DEPTH, BOUNDS, LAND_RINGS, project,unproject,LOCATIONS } from '../src/world/geography';
import { Terrain, NX,NZ } from '../src/world/terrain';
import { hash,fbm } from '../src/world/noise';
import { rootTiles,splitTile,tileSegments,shouldSplit,MAX_DEPTH,MAX_RESIDENT_NODES } from '../src/world/terrain-lod';
import { coastalSurveyView } from '../src/world/survey';

const meta=JSON.parse(readFileSync(new URL('../src/generated/kiel-elevation.json',import.meta.url),'utf8'));
const binary=readFileSync(new URL('../src/generated/kiel-elevation.bin',import.meta.url));
const bytes=binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength) as ArrayBuffer;
const regional=new RegionalTerrain(meta,bytes);
const t=new Terrain(undefined,regional);
test('projection is round-trip accurate; world dimensions are geographically proportional',()=>{
  const p=project(10.137,54.323),g=unproject(p.x,p.z);
  assert.ok(Math.abs(g.lon-10.137)<1e-8);
  assert.ok(Math.abs(g.lat-54.323)<1e-8);
  assert.ok(WIDTH>23000&&WIDTH<26000);
  assert.ok(DEPTH>48000&&DEPTH<50000);
  assert.ok(BOUNDS.north>57.8);
});
test('recognizable mainland, surrounding seas, and islands',()=>{
  for(const [lon,lat] of [[10.0,54.30],[9.3,55.55],[9.5,56.35],[10.35,57.40],[10.25,55.35]]){
    const p=project(lon,lat);assert.ok(t.ground(p.x,p.z).coast>0,'Expected land: '+lon+','+lat);
  }
  for(const [lon,lat] of [[7.9,55.4],[10.85,56.55],[10.55,54.75],[8.0,57.4]]){
    const p=project(lon,lat);assert.ok(t.ground(p.x,p.z).height<0,'Expected water: '+lon+','+lat);
  }
});
test('terrain is finite, coastal gradients and relief are plausible',()=>{
  assert.equal(t.heights.length,(NX+1)*(NZ+1));
  let min=0,max=0,land=0,sea=0;
  for(let i=0;i<t.heights.length;i++){
    const h=t.heights[i];assert.ok(Number.isFinite(h));
    min=Math.min(min,h);max=Math.max(max,h);
    if(h>0)land++;else sea++;
    assert.equal(h>0,t.coast[i]>0);
  }
  assert.ok(min<=-20&&max>20&&max<80);
  assert.ok(land>100000&&sea>100000);
});
test('seeded generation is deterministic and location presets are in bounds',()=>{
  const t2=new Terrain(undefined,regional);
  for(let i=0;i<t.heights.length;i+=263) assert.equal(t2.heights[i],t.heights[i]);
  for(const l of LOCATIONS){const p=project(l.lon,l.lat);assert.ok(Math.abs(p.x)<WIDTH/2&&Math.abs(p.z)<DEPTH/2);}
  assert.equal(hash(123,-222),hash(123,-222));assert.notEqual(fbm(3.2,4.1),fbm(3.2,4.1,42));
});
test('continuous height interpolation is bounded and deterministic',()=>{
  for(const [x,z] of [[0,0],[100,200],[-1320,2100],[WIDTH/2,DEPTH/2]]){
    const g=t.ground(x,z);assert.equal(g.height,t.heightAt(x,z));assert.ok(g.height>-49&&g.height<80);
    assert.ok(t.color(x,z).every(Number.isFinite));
  }
});

test('vector shoreline remains close to sea level and agrees with ground queries',()=>{
  let checked=0;
  for(const poly of LAND_RINGS)for(const ring of poly)for(let k=0;k<ring.length-1;k++){
    const a=ring[k],b=ring[k+1],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    if(Math.abs(x)>WIDTH/2-12||Math.abs(z)>DEPTH/2-12||Math.hypot(a.x-b.x,a.z-b.z)<1||regional.weight(x,z)>0)continue;
    assert.ok(Math.abs(t.coastAt(x,z))<15,'shore midpoint too far from vector coast');
    assert.ok(Math.abs(t.heightAt(x,z))<2.5,'shore height should approach sea level');
    checked++;
  }
  assert.ok(checked>100);
  for(let z=-DEPTH/2;z<DEPTH/2;z+=97.3)for(let x=-WIDTH/2;x<WIDTH/2;x+=89.7){
    const g=t.ground(x,z);assert.equal(g.height>0,g.coast>0);
    assert.ok(Number.isFinite(g.height));
  }
});
test('western inland is gentler than eastern moraine-inspired relief',()=>{
  const west:number[]=[],east:number[]=[];
  for(let lat=54.1;lat<56.8;lat+=.07)for(let lon=8.5;lon<10.5;lon+=.07){
    const p=project(lon,lat),g=t.ground(p.x,p.z);
    if(g.coast>130){if(lon<9)west.push(g.height);if(lon>9.75)east.push(g.height);}
  }
  const mean=(a:number[])=>a.reduce((s,n)=>s+n,0)/a.length;
  assert.ok(west.length>100&&east.length>100);
  assert.ok(mean(west)<10&&mean(east)>mean(west)*1.8);
});

test('adaptive terrain covers the whole rectangle with matching child boundaries and human-scale finest mesh',()=>{
  const roots=rootTiles(NX,NZ);
  assert.equal(roots.length,128);
  const area=roots.reduce((s,t)=>s+t.w*t.d,0);
  assert.ok(Math.abs(area-WIDTH*DEPTH)<.001*area);
  let tile=roots[0];
  for(let depth=0;depth<MAX_DEPTH;depth++){
    const children=splitTile(tile);
    assert.equal(children.length,4);
    assert.equal(children[0].x0+children[0].w,children[1].x0);
    assert.equal(children[0].z0+children[0].d,children[2].z0);
    assert.ok(shouldSplit(tile,tile.x0,tile.z0,1.7));
    assert.ok(!shouldSplit(tile,tile.x0,tile.z0,DEPTH));
    tile=children[0];
  }
  assert.ok(Math.max(tile.w,tile.d)/tileSegments(tile)<1.6);
  assert.ok(!shouldSplit(tile,tile.x0,tile.z0,0));
  assert.ok(MAX_RESIDENT_NODES<1000);
});
test('ground travel is not a two-minute crossing of regional distances',()=>{
  const kiel=project(10.137,54.323),eckernfoerde=project(9.838,54.468),luebeck=project(10.687,53.866);
  const distance=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
  assert.ok(distance(kiel,eckernfoerde)/1.4>1200);
  assert.ok(distance(kiel,luebeck)/1.4>3600);
  assert.ok(distance(kiel,eckernfoerde)/4.5>360);
});

test('Kiel survey finds repeatable dry land facing the water near the original anchor',()=>{
  const anchor=project(10.125,54.393);
  const a=coastalSurveyView(t,anchor,110),b=coastalSurveyView(t,anchor,110);
  assert.deepEqual(a,b);
  assert.ok(a.coastal);
  assert.ok(Math.hypot(a.x-anchor.x,a.z-anchor.z)<=720);
  assert.ok(t.heightAt(a.x,a.z)>0);
  const angle=a.bearing*Math.PI/180;
  const ahead=(d:number)=>t.coastAt(a.x+Math.sin(angle)*d,a.z+Math.cos(angle)*d);
  assert.ok(ahead(100)<0&&ahead(160)<0&&ahead(220)<0);
  assert.ok(Array.from({length:19},(_,i)=>260+i*40).some(d=>ahead(d)>15),'a bank should be visible across the fjord');
});


test('reference dataset is intact, bounded and resolves modern Kiel land and coast',()=>{
  assert.equal(createHash('sha256').update(binary).digest('hex'),meta.sha256);
  assert.equal(meta.width,936);assert.equal(meta.height,834);
  assert.ok(binary.byteLength<3_300_000);
  assert.throws(()=>new RegionalTerrain(meta,bytes.slice(0,bytes.byteLength-2)));
  for(const [lon,lat,wet] of [[10.0,54.3,false],[10.155,54.355,true],[10.22,54.47,true],[10.1,54.4,false],[9.85,54.47,true]] as const){
    const p=project(lon,lat);assert.equal(t.dataSourceAt(p.x,p.z),'dem');
    assert.equal(t.ground(p.x,p.z).waterKind==='sea',wet);
    if(!wet)assert.ok(Math.abs(t.heightAt(p.x,p.z)-regional.elevationAt(p.x,p.z))<1);
  }
  const outside=project(9.3,55.55);assert.equal(t.dataSourceAt(outside.x,outside.z),'synthetic');
});

test('reference patch edges blend continuously to the authoritative world surface',()=>{
  const g=regional.heightGrid;
  for(let z=g.z1+50;z<g.z0-50;z+=137){
    for(const x of [g.x0,g.x1]){
      assert.equal(regional.weight(x,z),0);
      assert.ok(Math.abs(t.heightAt(x-.05,z)-t.heightAt(x+.05,z))<.2);
    }
  }
  for(let x=g.x0+50;x<g.x1-50;x+=137){
    for(const z of [g.z0,g.z1]){
      assert.equal(regional.weight(x,z),0);
      assert.ok(Math.abs(t.heightAt(x,z-.05)-t.heightAt(x,z+.05))<.2);
    }
  }
});

test('five elevated lakes share water/ground and geometry fields without drowning land in the sea',()=>{
  assert.equal(regional.lakes.length,5);
  for(const lake of regional.lakes){
    const p=project(lake.meta.lon,lake.meta.lat),g=t.ground(p.x,p.z);
    assert.equal(g.waterKind,'lake');assert.equal(g.biome,'water');assert.equal(g.waterLevel,lake.level);
    assert.equal(t.surfaceAt(p.x,p.z),lake.level);assert.ok(g.height>0&&g.height<lake.level);
    assert.equal(g.forest,0);assert.ok(g.coast>0&&g.shoreDistance<0);
    const {positions,indices}=lake.surfaceGeometry();assert.ok(indices.length>1000);
    assert.ok(indices.every(i=>i>=0&&i<positions.length/3));
    let area=0;
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
      area+=Math.abs((positions[b]-positions[a])*(positions[c+2]-positions[a+2])-(positions[c]-positions[a])*(positions[b+2]-positions[a+2]))/2;
      assert.equal(positions[a+1],lake.level);
    }
    const expected=lake.meta.sourcePixels*lake.grid.dx*lake.grid.dz/9;
    assert.ok(Math.abs(area/expected-1)<.22,`${lake.meta.name}: mesh area ${area}, expected ${expected}`);
    const field=lake.grid;
    for(let j=0;j<field.height-1;j+=2)for(let i=0;i<field.width-1;i+=2){
      const x=field.x0+i*field.dx,z=field.z0-j*field.dz,d=lake.distanceAt(x,z);
      if(d<-.5){const gr=t.ground(x,z);assert.equal(gr.waterKind,'lake');assert.ok(gr.height<lake.level&&gr.height>0);}
    }
  }
});

test('terrain slope and memory diagnostics are finite and bounded',()=>{
  for(const [lon,lat] of [[10.125,54.393],[10.44528,54.30556],[9.3,55.55]]){
    const p=project(lon,lat),s=t.slopeAt(p.x,p.z);assert.ok(Number.isFinite(s)&&s>=0&&s<90);
  }
  assert.ok(t.dataBytes>regional.bytes&&t.dataBytes<60*1024*1024);
});


test('near-field triangle mesh follows reference-region height sampler at human scale',()=>{
  const dx=WIDTH/(8*64*32),dz=DEPTH/(16*64*32),g=regional.heightGrid;
  const samples:number[]=[];
  for(let i=0;i<6000;i++){
    const x=g.x0+hash(i,10)*(g.x1-g.x0),z=g.z1+hash(i,13)*(g.z0-g.z1);
    if(t.ground(x,z).waterKind)continue;
    const x0=Math.floor((x+WIDTH/2)/dx)*dx-WIDTH/2,z0=Math.floor((z+DEPTH/2)/dz)*dz-DEPTH/2;
    const u=(x-x0)/dx,v=(z-z0)/dz,a=t.heightAt(x0,z0),b=t.heightAt(x0+dx,z0),c=t.heightAt(x0,z0+dz),d=t.heightAt(x0+dx,z0+dz);
    const meshHeight=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
    samples.push(Math.abs(meshHeight-t.heightAt(x,z)));
  }
  samples.sort((a,b)=>a-b);
  assert.ok(samples.length>3000);
  assert.ok(samples[Math.floor(samples.length*.95)]<.035,'P95 near mesh deviation must stay below 3.5 cm');
  assert.ok(samples.at(-1)!<.30,'sampled near mesh deviation exceeds 30 cm');
});
