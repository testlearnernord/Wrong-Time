import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH, DEPTH, BOUNDS, project,unproject,LOCATIONS } from '../src/world/geography';
import { Terrain, NX,NZ } from '../src/world/terrain';
import { hash,fbm } from '../src/world/noise';

const t=new Terrain();
test('projection is round-trip accurate; world dimensions are geographically proportional',()=>{
  const p=project(10.137,54.323),g=unproject(p.x,p.z);
  assert.ok(Math.abs(g.lon-10.137)<1e-8);
  assert.ok(Math.abs(g.lat-54.323)<1e-8);
  assert.ok(WIDTH>4000&&WIDTH<5000);
  assert.ok(DEPTH>8500&&DEPTH<10000);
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
  assert.ok(min<=-20&&max>20&&max<120);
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
    const g=t.ground(x,z);assert.equal(g.height,t.heightAt(x,z));assert.ok(g.height>-49&&g.height<120);
    assert.ok(t.color(x,z).every(Number.isFinite));
  }
});
