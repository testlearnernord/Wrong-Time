import geo from '../generated/geography.json';

export const BOUNDS = geo.bounds;
export const SEED = 3000;
export const SCALE = 10; // 10 geographical metres per world metre.
const MID_LAT = (BOUNDS.north + BOUNDS.south) / 2;
const X_METRES_PER_DEG = 111320 * Math.cos(MID_LAT * Math.PI / 180) / SCALE;
const Z_METRES_PER_DEG = 111132 / SCALE;
export const WIDTH = (BOUNDS.east - BOUNDS.west) * X_METRES_PER_DEG;
export const DEPTH = (BOUNDS.north - BOUNDS.south) * Z_METRES_PER_DEG;
export type Point = { x: number; z: number };
export function project(lon: number, lat: number): Point {
  return {x:(lon-(BOUNDS.east+BOUNDS.west)/2)*X_METRES_PER_DEG,
    z:(lat-(BOUNDS.north+BOUNDS.south)/2)*Z_METRES_PER_DEG};
}
export function unproject(x: number,z: number) {
  return {lon:x/X_METRES_PER_DEG+(BOUNDS.east+BOUNDS.west)/2,
    lat:z/Z_METRES_PER_DEG+(BOUNDS.north+BOUNDS.south)/2};
}
export const LAND_RINGS = geo.polygons.map(poly=>poly.map(ring=>ring.map(p=>project(p[0],p[1]))));
export const LOCATIONS = [
  {id:'kiel', name:'Kieler Förde', lon:10.125,lat:54.393, bearing:110, height:37},
  {id:'eckernfoerde', name:'Eckernförder Bucht', lon:9.89,lat:54.466,bearing:85,height:100},
  {id:'westensee', name:'Westensee', lon:9.95,lat:54.2833,bearing:65,height:80},
  {id:'wittensee', name:'Wittensee', lon:9.75917,lat:54.38583,bearing:55,height:80},
  {id:'selenter', name:'Selenter See', lon:10.44528,lat:54.30556,bearing:90,height:95},
  {id:'ploen', name:'Großer Plöner See', lon:10.41417,lat:54.13028,bearing:25,height:100},
  {id:'kellersee', name:'Kellersee', lon:10.60,lat:54.1667,bearing:100,height:80},
  {id:'schlei', name:'Schlei', lon:9.85,lat:54.62, bearing:250, height:100},
  {id:'flensburg', name:'Flensburger Förde', lon:9.55,lat:54.86,bearing:245,height:100},
  {id:'eider', name:'Eider & Marsch', lon:8.94,lat:54.28,bearing:85,height:100},
  {id:'wadden', name:'Nordseeküste', lon:8.45,lat:55.46,bearing:100,height:135},
  {id:'heath', name:'Jütländische Geest', lon:9.14,lat:55.80,bearing:80,height:120},
  {id:'limfjord', name:'Limfjord', lon:9.36,lat:56.90,bearing:280,height:135},
  {id:'skagen', name:'Nordspitze', lon:10.61,lat:57.76,bearing:215,height:115},
] as const;
export type LocationId = typeof LOCATIONS[number]['id'];
export function regionName(x:number,z:number):string {
  const {lon,lat}=unproject(x,z);
  if(lat>57.45) return 'Nordjütland';
  if(lat>56.60) return 'Limfjord';
  if(lat>55.0) return lon<8.95?'Jütländische Westküste':lon>9.65?'Ostjütland':'Jütländische Geest';
  if(lat>54.70) return lon<9.0?'Nordfriesland':'Flensburger Förde';
  if(lat>54.48) return lon<9.15?'Eider & Marsch':'Schlei';
  if(lat>54.12) return lon<9.2?'Westholstein':'Kieler Förde & Ostholstein';
  return 'Südholstein';
}
