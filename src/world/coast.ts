import { WIDTH, DEPTH, LAND_RINGS } from './geography';
import { clamp, lerp } from './noise';

// Separate sampling resolution, not a second coastline. All heights, biomes
// and future gameplay queries obtain their land/water classification here.
export class CoastField {
  readonly dx:number;
  readonly dz:number;
  readonly stride:number;
  readonly distances:Float32Array;
  constructor(readonly nx:number,readonly nz:number){
    this.dx=WIDTH/nx;this.dz=DEPTH/nz;this.stride=nx+1;
    this.distances=new Float32Array(this.stride*(nz+1));
    const mask=new Uint8Array(this.distances.length);
    const {dx,dz,stride,distances:d}=this;
    d.fill(1e6);
    for(const poly of LAND_RINGS){
      let minZ=Infinity,maxZ=-Infinity;
      for(const p of poly[0]){minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}
      for(let j=Math.max(0,Math.ceil((minZ+DEPTH/2)/dz));j<=Math.min(nz,Math.floor((maxZ+DEPTH/2)/dz));j++){
        const z=j*dz-DEPTH/2,xs:number[]=[];
        for(const ring of poly)for(let k=0;k<ring.length;k++){
          const p=ring[k],q=ring[(k+1)%ring.length];
          if((p.z>z)!==(q.z>z))xs.push(p.x+(z-p.z)*(q.x-p.x)/(q.z-p.z));
        }
        xs.sort((a,b)=>a-b);
        for(let k=0;k+1<xs.length;k+=2){
          const l=Math.max(0,Math.ceil((xs[k]+WIDTH/2)/dx)),r=Math.min(nx,Math.floor((xs[k+1]+WIDTH/2)/dx));
          for(let i=l;i<=r;i++)mask[j*stride+i]=1;
        }
      }
      // Exact point-to-segment distance near the original vector shore.
      // Ignore synthetic edges introduced by rectangle clipping.
      for(const ring of poly)for(let k=0;k<ring.length;k++){
        const a=ring[k],b=ring[(k+1)%ring.length],vx=b.x-a.x,vz=b.z-a.z,len=vx*vx+vz*vz;
        if(len<1e-10)continue;
        if((Math.abs(Math.abs(a.x)-WIDTH/2)<.01&&Math.abs(a.x-b.x)<.01)||
           (Math.abs(Math.abs(a.z)-DEPTH/2)<.01&&Math.abs(a.z-b.z)<.01))continue;
        const pad=2*Math.max(dx,dz);
        const i0=Math.max(0,Math.floor((Math.min(a.x,b.x)-pad+WIDTH/2)/dx)),i1=Math.min(nx,Math.ceil((Math.max(a.x,b.x)+pad+WIDTH/2)/dx));
        const j0=Math.max(0,Math.floor((Math.min(a.z,b.z)-pad+DEPTH/2)/dz)),j1=Math.min(nz,Math.ceil((Math.max(a.z,b.z)+pad+DEPTH/2)/dz));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
          const px=i*dx-WIDTH/2-a.x,pz=j*dz-DEPTH/2-a.z;
          const u=clamp((px*vx+pz*vz)/len),dist=Math.hypot(px-u*vx,pz-u*vz);
          if(dist<=pad)d[j*stride+i]=Math.min(d[j*stride+i],dist);
        }
      }
    }
    const diag=Math.hypot(dx,dz);
    // Chamfer propagation away from the vector-seeded coastal band.
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const n=j*stride+i;
      if(i>0)d[n]=Math.min(d[n],d[n-1]+dx);
      if(j>0){d[n]=Math.min(d[n],d[n-stride]+dz);if(i>0)d[n]=Math.min(d[n],d[n-stride-1]+diag);if(i<nx)d[n]=Math.min(d[n],d[n-stride+1]+diag);}
    }
    for(let j=nz;j>=0;j--)for(let i=nx;i>=0;i--){
      const n=j*stride+i;
      if(i<nx)d[n]=Math.min(d[n],d[n+1]+dx);
      if(j<nz){d[n]=Math.min(d[n],d[n+stride]+dz);if(i>0)d[n]=Math.min(d[n],d[n+stride-1]+diag);if(i<nx)d[n]=Math.min(d[n],d[n+stride+1]+diag);}
      d[n]=Math.min(d[n],3500); // sign applied after propagation
    }
    for(let n=0;n<d.length;n++)d[n]*=mask[n]?1:-1;
  }
  at(x:number,z:number){
    const i=clamp((x+WIDTH/2)/this.dx,0,this.nx),j=clamp((z+DEPTH/2)/this.dz,0,this.nz);
    const a=Math.min(this.nx-1,Math.floor(i)),b=Math.min(this.nz-1,Math.floor(j)),u=i-a,v=j-b,n=b*this.stride+a,d=this.distances;
    return lerp(lerp(d[n],d[n+1],u),lerp(d[n+this.stride],d[n+this.stride+1],u),v);
  }
}
