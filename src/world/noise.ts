// Stateless integer hash: reproducible across runs, order independent.
export function hash(x:number,z:number,seed=3000):number {
  let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(seed,69069);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}
export function clamp(v:number,a=0,b=1){return Math.max(a,Math.min(b,v));}
export function lerp(a:number,b:number,t:number){return a+(b-a)*t;}
export function smooth(a:number,b:number,v:number){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}
export function noise(x:number,z:number,seed=3000):number {
  const ix=Math.floor(x),iz=Math.floor(z);
  const a=x-ix,b=z-iz,u=a*a*(3-2*a),v=b*b*(3-2*b);
  return lerp(lerp(hash(ix,iz,seed),hash(ix+1,iz,seed),u),
    lerp(hash(ix,iz+1,seed),hash(ix+1,iz+1,seed),u),v);
}
export function fbm(x:number,z:number,seed=3000):number {
  return noise(x,z,seed)*.54+noise(x*2.03,z*2.03,seed+31)*.27+
    noise(x*4.11,z*4.11,seed+67)*.13+noise(x*8.15,z*8.15,seed+97)*.06;
}
