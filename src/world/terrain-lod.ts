import { WIDTH, DEPTH } from './geography';

// Fixed geographic root lattice, adaptive metre-scale geometry. All nodes
// sample the same Terrain; no independent heightfield or persistent state.
export const ROOT_CELLS=64;
export const MAX_DEPTH=6;
export const MAX_RESIDENT_NODES=640;
export const CHILD_BUILD_BUDGET=4;
export interface Tile {x0:number;z0:number;w:number;d:number;depth:number}
export function splitTile(t:Tile):Tile[]{
  const w=t.w/2,d=t.d/2,depth=t.depth+1;
  return [{x0:t.x0,z0:t.z0,w,d,depth},{x0:t.x0+w,z0:t.z0,w,d,depth},
    {x0:t.x0,z0:t.z0+d,w,d,depth},{x0:t.x0+w,z0:t.z0+d,w,d,depth}];
}
export function tileSegments(t:Tile){return t.depth===0||t.depth===MAX_DEPTH?32:16;}
export function tileDistance(t:Tile,x:number,z:number,altitude:number){
  return Math.hypot(Math.max(t.x0-x,0,x-t.x0-t.w),Math.max(t.z0-z,0,z-t.z0-t.d),Math.max(0,altitude));
}
export function shouldSplit(t:Tile,x:number,z:number,altitude:number,alreadySplit=false){
  if(t.depth>=MAX_DEPTH)return false;
  const span=Math.max(t.w,t.d);
  // Hysteresis reduces mesh churn near a boundary.
  return tileDistance(t,x,z,altitude)<span*(alreadySplit?1.05:.75);
}
export function rootTiles(nx:number,nz:number):Tile[]{
  const out:Tile[]=[];
  for(let j=0;j<nz;j+=ROOT_CELLS)for(let i=0;i<nx;i+=ROOT_CELLS){
    out.push({x0:(i/nx-.5)*WIDTH,z0:(j/nz-.5)*DEPTH,
      w:Math.min(ROOT_CELLS,nx-i)*WIDTH/nx,d:Math.min(ROOT_CELLS,nz-j)*DEPTH/nz,depth:0});
  }
  return out;
}
