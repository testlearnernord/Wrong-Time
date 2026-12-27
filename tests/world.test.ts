import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH, DEPTH, BOUNDS, LAND_RINGS, project,unproject,LOCATIONS } from '../src/world/geography';
import { Terrain, NX,NZ } from '../src/world/terrain';
import { hash,fbm } from '../src/world/noise';
import { rootTiles,splitTile,tileSegments,shouldSplit,MAX_DEPTH,MAX_RESIDENT_NODES } from '../src/world/terrain-lod';
import { coastalSurveyView } from '../src/world/survey';

const t=new Terrain();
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
  assert.ok(min<=-20&&max>20&&max<55);
  assert.ok(land>100000&&sea>100000);
});
test('seeded generation is deterministic and location presets are in bounds',()=>{
  const t2=new Terrain();
  for(let i=0;i<t.heights.length;i+=263) assert.equal(t2.heights[i],t.heights[i]);
  for(const l of LOCATIONS){const p=project(l.lon,l.lat);assert.ok(Math.abs(p.x)<WIDTH/2&&Math.abs(p.z)<DEPTH/2);}
  assert.equal(hash(123,-222),hash(123,-222));assert.notEqual(fbm(3.2,4.1),fbm(3.2,4.1,42));
});
test('continuous height interpolation is bounded and deterministic',()=>{
  for(const [x,z] of [[0,0],[100,200],[-1320,2100],[WIDTH/2,DEPTH/2]]){
    const g=t.ground(x,z);assert.equal(g.height,t.heightAt(x,z));assert.ok(g.height>-49&&g.height<55);
    assert.ok(t.color(x,z).every(Number.isFinite));
  }
});

test('vector shoreline remains close to sea level and agrees with ground queries',()=>{
  let checked=0;
  for(const poly of LAND_RINGS)for(const ring of poly)for(let k=0;k<ring.length-1;k++){
    const a=ring[k],b=ring[k+1],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    if(Math.abs(x)>WIDTH/2-12||Math.abs(z)>DEPTH/2-12||Math.hypot(a.x-b.x,a.z-b.z)<1)continue;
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
  assert.ok(t.coastAt(a.x+Math.sin(angle)*100,a.z+Math.cos(angle)*100)<0);
});
