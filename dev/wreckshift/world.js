// Integer cell centres. One empty cell pads every side for neighbour and AO reads.
export const SIDE = 98, LAYER = SIDE * SIDE, SEA = -2.4;
const SIZE = LAYER * 70;
export const index = (x,y,z) => (y+6)*LAYER + (z+49)*SIDE + x+49;
export const coords = i => [i%SIDE-49, Math.floor(i/LAYER)-6, Math.floor(i/SIDE)%SIDE-49];
const offsets = [1,-1,SIDE,-SIDE,LAYER,-LAYER];
const types = {earth:1, brick:2, metal:3, wood:4, glass:5, leaf:6, fuel:7};
const strength = [0,.83,1,.9,1.08,1.25,1.3,1.35];
const inside = (x,y,z) => x>=-48 && x<48 && z>=-48 && z<48 && y>=-5 && y<=62;
const CHUNK = 16;
export const chunkKey = (x,y,z) => ((x+48)>>4) + 6*((z+48)>>4) + 36*((y+5)>>4);

export class World {
    constructor(build) {
        this.type = new Uint8Array(SIZE);
        this.rgb = new Uint32Array(SIZE);
        this.seen = new Uint8Array(SIZE);
        this.queue = new Uint32Array(SIZE);
        this.dirty = new Set();
        this.cells = [];
        this.chunks = new Map();
        let seed = 420;
        const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const put = (x,y,z,color,mat='brick') => {
            if (!inside(x,y,z)) return;
            const i = index(x,y,z);
            this.type[i] = color ? types[mat] : 0;
            this.rgb[i] = color;
        };
        const box = (x,y,z,w,h,d,c,m) => {
            for(let b=y;b<y+h;++b)for(let k=z;k<z+d;++k)for(let a=x;a<x+w;++a)put(a,b,k,c,m);
        };
        function barrel(x,y,z) {
            for(let h=0;h<4;h++)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++) {
                if (Math.abs(dx*dz)) continue;
                put(x+dx,y+h,z+dz,h===2?0xffba39:0xf12c21,'metal');
            }
            put(x,y+1,z,0xfd1508,'fuel');
            put(x,y+3,z,0x55262a,'metal');
        }
        function tree(x,y,z) {
            box(x,y,z,1,7,1,0x713926,'wood');
            const green = rand()>.5 ? [0x166c53,0x269453,0x6ab93c] : [0x227e51,0x52a939,0x94cc39];
            for(let h=3;h<13;h++) {
                const r=[3,3,2,2,3,2,2,1,1,0][h-3];
                for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++) {
                    if(a*a+b*b<=r*r+1)put(x+a,y+h,z+b,green[h>9?2:h>5?1:0],'leaf');
                }
            }
        }
        build({put,box,barrel,tree,rand});
        this.remaining = 0;
        for(let i=0;i<SIZE;i++)if(this.type[i]){
            const [x,y,z]=coords(i), key=chunkKey(x,y,z);
            if(!this.chunks.has(key))this.chunks.set(key,[]);
            this.chunks.get(key).push(i);
            this.cells.push(i);
            this.dirty.add(key);
            // Sunken footings can break, but a perfect score never needs a blind shot.
            if(this.type[i]!==types.earth && y>SEA)this.remaining++;
        }
        this.total = this.remaining;
    }
    get damage(){
        if (!this.remaining) return 100;
        return Math.floor((this.total-this.remaining)*100/this.total);
    }
    remove(i){
        const [x,y,z]=coords(i);
        // Include adjacent chunks when their faces or corner shading may change.
        const k=chunkKey(x,y,z);
        this.dirty.add(k);
        if((x+48)%CHUNK===0 || (x+49)%CHUNK===0 || (y+5)%CHUNK===0 || (y+6)%CHUNK===0 || (z+48)%CHUNK===0 || (z+49)%CHUNK===0){
            for(let a=-1;a<=1;a+=2)for(let b=-1;b<=1;b+=2)for(let c=-1;c<=1;c+=2)
                if(inside(x+a,y+b,z+c))this.dirty.add(chunkKey(x+a,y+b,z+c));
        }
        if(this.type[i]>1 && y>SEA)this.remaining--;
        this.type[i]=0;
    }
    // Flood from the seabed. A bridge survives on either pier, a cable can hold a crane load.
    unsupported(){
        const {queue,seen,type}=this;
        seen.fill(0);
        let tail=0;
        for(let i=LAYER;i<2*LAYER;i++)if(type[i]){seen[i]=1;queue[tail++]=i;}
        const flood=()=>{
            for(let j=0;j<tail;j++){
                const i=queue[j];
                for(let n=0;n<6;n++){
                    const next=i+offsets[n];
                    if(type[next] && !seen[next]){seen[next]=1;queue[tail++]=next;}
                }
            }
        };
        flood();
        const groups=[];
        for(let j=0;j<this.cells.length;j++){
            const i=this.cells[j];
            if(type[i]&&!seen[i]){
                seen[i]=1;tail=1;queue[0]=i;flood();
                groups.push(queue.slice(0,tail));
            }
        }
        return groups;
    }
    blast(x,y,z,radius,uniform=false){
        const lost=[], fuel=[], r=Math.ceil(radius*1.35);
        for(let b=Math.max(-5,Math.round(y)-r);b<=Math.min(62,y+r);b++)
        for(let a=Math.max(-48,Math.round(x)-r);a<=Math.min(47,x+r);a++)
        for(let c=Math.max(-48,Math.round(z)-r);c<=Math.min(47,z+r);c++){
            const i=index(a,b,c), t=this.type[i];
            if(!t)continue;
            const d=(a-x)**2+(b-y)**2+(c-z)**2;
            const edge=uniform ? radius : radius*strength[t]*(.92+.08*((Math.imul(i,2654435761)>>>24)/255));
            if(d>edge*edge)continue;
            if(t===types.fuel)fuel.push([a,b,c]);
            lost.push(i);
            this.remove(i);
        }
        return {lost,fuel};
    }
    // Walk the voxel grid front to back so a second shot can go through a previous hole.
    trace(origin,dir){
        const o=[origin.x,origin.y,origin.z], d=[dir.x,dir.y,dir.z];
        let enter=0,exit=1000;
        for(let k=0;k<3;k++){
            const lo=k===1 ? -5.5 : -48.5, hi=k===1 ? 62.5 : 47.5;
            if(!d[k]){if(o[k]<lo||o[k]>hi)return null;continue;}
            const a=(lo-o[k])/d[k],b=(hi-o[k])/d[k];
            enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
        }
        if(enter>exit)return null;
        const step=d.map(Math.sign), delta=d.map(v=>Math.abs(1/v));
        const cell=o.map((x,k)=>Math.round(x+(enter+.00001)*d[k]));
        const next=cell.map((x,k)=>d[k] ? (x+.5*step[k]-o[k])/d[k] : Infinity);
        while(enter<=exit){
            const [x,y,z]=cell;
            if(this.type[index(x,y,z)])return {x,y,z};
            const axis=next[0]<next[1]?(next[0]<next[2]?0:2):(next[1]<next[2]?1:2);
            enter=next[axis]; next[axis]+=delta[axis];cell[axis]+=step[axis];
        }
        return null;
    }
}
