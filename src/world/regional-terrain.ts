import { project } from './geography';
import { clamp, lerp, smooth } from './noise';

export interface LakeMeta {id:string;name:string;lon:number;lat:number;level:number;col:number;row:number;width:number;height:number;offset:number;sourcePixels:number}
export interface RegionalMeta {format:number;source:string;lon:number;lat:number;dlon:number;dlat:number;width:number;height:number;verticalScale:number;bytes:number;sha256:string;lakes:LakeMeta[]}

/** A data layer in the existing world coordinate system; not a new world. */
class Grid {
  constructor(readonly x0:number,readonly z0:number,readonly dx:number,readonly dz:number,
      readonly width:number,readonly height:number,readonly values:Int16Array,readonly scale:number){}
  get x1(){return this.x0+(this.width-1)*this.dx;}
  get z1(){return this.z0-(this.height-1)*this.dz;}
  contains(x:number,z:number){return x>=this.x0&&x<=this.x1&&z<=this.z0&&z>=this.z1;}
  sample(x:number,z:number){
    const i=clamp((x-this.x0)/this.dx,0,this.width-1),j=clamp((this.z0-z)/this.dz,0,this.height-1);
    const a=Math.min(this.width-2,Math.floor(i)),b=Math.min(this.height-2,Math.floor(j)),n=b*this.width+a;
    return lerp(lerp(this.values[n],this.values[n+1],i-a),lerp(this.values[n+this.width],this.values[n+this.width+1],i-a),j-b)/this.scale;
  }
}
export class Lake {
  constructor(readonly meta:LakeMeta,readonly grid:Grid){}
  get level(){return this.meta.level;}
  distanceAt(x:number,z:number){return this.grid.contains(x,z)?this.grid.sample(x,z):Infinity;}
  /** Clip two triangles per grid cell to the measured shore. Same field as
   * gameplay queries; no independently painted or guessed lake polygon. */
  surfaceGeometry(){
    const g=this.grid,positions:number[]=[],indices:number[]=[];
    type V={x:number;z:number;d:number};
    const clip=(tri:V[])=>{
      const wet:V[]=[];
      for(let i=0;i<3;i++){
        const a=tri[(i+2)%3],b=tri[i];
        if((a.d<0)!==(b.d<0)){
          const t=a.d/(a.d-b.d);wet.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),d:0});
        }
        if(b.d<0)wet.push(b);
      }
      if(wet.length<3)return;
      const base=positions.length/3;
      for(const p of wet)positions.push(p.x,this.level,p.z);
      for(let i=1;i<wet.length-1;i++)indices.push(base,base+i,base+i+1);
    }
    function vertex(i:number,j:number):V{return {x:g.x0+i*g.dx,z:g.z0-j*g.dz,d:g.values[j*g.width+i]};}
    for(let j=0;j<g.height-1;j++)for(let i=0;i<g.width-1;i++){
      const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);
      if(a.d>=0&&b.d>=0&&c.d>=0&&d.d>=0)continue;
      clip([a,b,c]);clip([b,d,c]);
    }
    return {positions,indices};
  }
}
export class RegionalTerrain {
  readonly heightGrid:Grid;
  readonly coastGrid:Grid;
  readonly lakes:readonly Lake[];
  constructor(readonly meta:RegionalMeta,buffer:ArrayBuffer){
    const m=meta,cells=m.width*m.height;
    if(m.format!==1||m.width<2||m.height<2||!Number.isFinite(m.verticalScale)||m.verticalScale<=0||
       buffer.byteLength!==m.bytes||cells*4>buffer.byteLength)throw new Error('Ungültige Kiel-Reliefdaten');
    const origin=project(m.lon,m.lat),step=project(m.lon+m.dlon,m.lat-m.dlat),dx=step.x-origin.x,dz=origin.z-step.z;
    const view=new DataView(buffer);
    function read(offset:number,count:number){
      if(!Number.isInteger(offset)||offset<0||offset+count*2>buffer.byteLength)throw new Error('Ungültiges regionales Raster');
      const data=new Int16Array(count);
      for(let i=0;i<count;i++)data[i]=view.getInt16(offset+i*2,true);
      return data;
    }
    this.heightGrid=new Grid(origin.x,origin.z,dx,dz,m.width,m.height,read(0,cells),10);
    this.coastGrid=new Grid(origin.x,origin.z,dx,dz,m.width,m.height,read(cells*2,cells),4);
    this.lakes=m.lakes.map(l=>{
      if(l.width<2||l.height<2||l.col<0||l.row<0||l.col+l.width>m.width||l.row+l.height>m.height||l.level<=0)
        throw new Error('Ungültiges Seeraster');
      return new Lake(l,new Grid(origin.x+l.col*dx,origin.z-l.row*dz,dx,dz,l.width,l.height,read(l.offset,l.width*l.height),4));
    });
  }
  weight(x:number,z:number){
    const g=this.heightGrid;
    if(!g.contains(x,z))return 0;
    // Smoothly return to the original regional scaffold. No tile wall.
    return smooth(0,250,Math.min(x-g.x0,g.x1-x,g.z0-z,z-g.z1));
  }
  coastAt(x:number,z:number){return this.coastGrid.sample(x,z);}
  elevationAt(x:number,z:number){return this.heightGrid.sample(x,z)*this.meta.verticalScale;}
  lakeNear(x:number,z:number){
    let nearest:Lake|null=null,distance=32;
    for(const lake of this.lakes){
      const d=lake.distanceAt(x,z);if(d<distance){nearest=lake;distance=d;}
    }
    return nearest?{lake:nearest,distance}:null;
  }
  get bytes(){return this.meta.bytes;}
}
