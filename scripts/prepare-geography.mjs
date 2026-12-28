// Natural Earth 1:10m land polygons via world-atlas (public domain).
// Keep just the region we render; no network calls at runtime.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
if (!existsSync(new URL('../src/generated/kiel-elevation.bin', import.meta.url)) || !existsSync(new URL('../src/generated/kiel-elevation.json', import.meta.url))) {
  console.error('Kiel reference data missing: install scripts/requirements-geography.txt and run npm run geo:dem first.');
  process.exit(1);
}
import { feature } from 'topojson-client';
const source = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/land-10m.json', import.meta.url), 'utf8'));
const bounds = { west: 7.6, east: 11.46, south: 53.55, north: 57.96 };
const all = feature(source, source.objects.land);
const geometries = all.type === 'FeatureCollection' ? all.features.map(f => f.geometry) : [all.geometry];
function clip(ring, axis, edge, sign) {
  const out = [];
  for (let i=0; i<ring.length; i++) {
    const a=ring[(i+ring.length-1)%ring.length], b=ring[i];
    const ai=sign*(a[axis]-edge)>=0, bi=sign*(b[axis]-edge)>=0;
    if (ai !== bi) {
      const t=(edge-a[axis])/(b[axis]-a[axis]);
      out.push([a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])]);
    }
    if(bi) out.push(b);
  }
  return out;
}
const polygons=[];
for(const geom of geometries) {
  const polys=geom.type==='MultiPolygon'?geom.coordinates:[geom.coordinates];
  for(const poly of polys) {
    // Drop polygons outside the region before clipping.
    const outer=poly[0];
    if(!outer.some(p=>p[0]>=bounds.west-3 && p[0]<=bounds.east+3 && p[1]>=bounds.south-3 && p[1]<=bounds.north+3)) continue;
    const rings=poly.map(ring=>{
      let p=ring;
      for(const [axis,edge,sign] of [[0,bounds.west,1],[0,bounds.east,-1],[1,bounds.south,1],[1,bounds.north,-1]]) {
        if(p.length) p=clip(p,axis,edge,sign);
      }
      return p.map(point=>point.map(v=>Number(v.toFixed(5))));
    }).filter((ring,i)=>ring.length>=3 && (i===0 || ring.length>=3));
    // Preserve holes only when there is a clipped exterior.
    if(rings.length && rings[0].length>=3) polygons.push(rings);
  }
}
mkdirSync(new URL('../src/generated/',import.meta.url),{recursive:true});
writeFileSync(new URL('../src/generated/geography.json',import.meta.url),JSON.stringify({bounds,polygons}));
console.log('Prepared',polygons.length,'land polygons');
