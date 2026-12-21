import * as T from '../vendor/three.module.min.js';
import {hide,low} from './graphics.js?v=4';

const axes=[['x','w'],['y','h'],['z','d']];
const volume=b=>b.w*b.h*b.d;
const bounds=b=>axes.map(([k,d])=>[b[k]-b[d]/2,b[k]+b[d]/2]);
const shape=([x,y,z])=>({
    x:(x[0]+x[1])/2,y:(y[0]+y[1])/2,z:(z[0]+z[1])/2,
    w:x[1]-x[0],h:y[1]-y[0],d:z[1]-z[0]
});

// Split only the box that was hit. The six faces produce disjoint remnants
// which double as the actual collision geometry, including the back of a wall.
export function subtract(b,cut,output){
    const edges=bounds(b);
    if(edges.some(([lo,hi],i)=>hi<=cut[i][0]||lo>=cut[i][1])){
        output.push(b);return;
    }
    for(let i=0;i<3;i++){
        const [lo,hi]=edges[i],a=Math.max(lo,cut[i][0]),z=Math.min(hi,cut[i][1]);
        if(a-lo>.065){edges[i]=[lo,a];output.push(shape(edges));}
        if(hi-z>.065){edges[i]=[z,hi];output.push(shape(edges));}
        edges[i]=[a,z];
    }
}

// Test connected material from the bottom of a pier to the top. A cut
// straight through its width can bring a floor down even with most mass left.
function continuous(b,parts){
    const queue=parts.filter(p=>p.y-p.h/2<=b.y-b.h/2+.001);
    const visited=new Set(queue);
    for(let i=0;i<queue.length;i++){
        const a=queue[i];
        if(a.y+a.h/2>=b.y+b.h/2-.001)return true;
        for(const c of parts){
            if(visited.has(c))continue;
            if(axes.every(([k,d])=>Math.abs(a[k]-c[k])<=(a[d]+c[d])*.5+.001)){
                visited.add(c);queue.push(c);
            }
        }
    }
    return false;
}

export function carving(scene,add,unregister){
    const limit=low?1000:2400;
    const free=[],matrix=new T.Matrix4(),color=new T.Color();
    const geometry=new T.BoxGeometry();
    const styles=new T.InstancedBufferAttribute(new Float32Array(limit*2),2);
    geometry.setAttribute('part',styles);
    let mesh,damage=0;
    function cleanup(b){
        if(!b.cuts){unregister(b.col);return;}
        damage-=b.missing||0;
        b.missing=0;
        for(const p of b.cuts){
            p.gone=true;
            unregister(p.col);
            free.push(p.slot);
            mesh.setMatrixAt(p.slot,matrix.makeScale(0,0,0));
        }
        mesh.instanceMatrix.needsUpdate=true;
        b.cuts=null;
    }
    function carve(b,p,radius){
        const cut=axes.map(([k])=>[p[k]-radius,p[k]+radius]);
        const shards=[];
        for(const part of b.cuts||[b])subtract(part,cut,shards);
        const left=shards.filter(part=>volume(part)>.001);
        if(left[0]===b)return true;
        const mass=left.reduce((sum,c)=>sum+volume(c),0);
        // Keep the workload bounded even after sustained cutting. A fragile,
        // badly splintered panel breaks apart instead of spawning tiny bodies.
        if(left.length>30||mass<volume(b)*.18||b.role==='column'&&!continuous(b,left))return false;
        if(!mesh){
            mesh=new T.InstancedMesh(geometry,b.mesh.material,limit);
            mesh.castShadow=mesh.receiveShadow=true;
            mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
        }
        if(mesh.count-free.length-(b.cuts?.length||0)+left.length>limit)return false;
        cleanup(b);
        hide(b);
        b.cuts=left;
        if(b.s.kind==='building'){
            b.missing=1-mass/volume(b);
            damage+=b.missing;
        }
        const style=b.mesh.geometry?.getAttribute('part');
        for(const part of left){
            part.gone=false;part.s=b.s;part.m=b.m;
            const i=part.slot=free.pop()??mesh.count++;
            part.col=add(part,b);
            styles.setXY(i,style?.getX(b.slot)||0,style?.getY(b.slot)||0);
            mesh.setMatrixAt(i,matrix.makeScale(part.w,part.h,part.d).setPosition(part.x,part.y,part.z));
            const shade=Math.min(1,.7+volume(part)/volume(b));
            mesh.setColorAt(i,color.setHex(b.c).multiplyScalar(shade));
        }
        styles.needsUpdate=mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
        return true;
    }
    return {cleanup,carve,get damage(){return Math.max(0,damage);},get count(){return (mesh?.count||0)-free.length;}};
}
