import * as T from '../vendor/three.module.min.js';

// Partition at real slab boundaries. Tall stacks group adjacent storeys
// together to keep collision work bounded on slower devices.
export function sections(stack,budget){
    const panels=new Map(),loose=[];
    const first=Math.min(...stack.parts.map(b=>b.floor));
    const last=Math.max(...stack.parts.map(b=>b.floor));
    const storeys=last-first;
    if(!storeys||budget<1)return {sections:[],loose:stack.parts};
    const wings=budget>=storeys*4?4:budget>=2?2:1;
    const band=Math.ceil(storeys/Math.floor(budget/wings));
    for(const b of stack.parts){
        if(b.floor===first){loose.push(b);continue;}
        const tier=Math.floor((b.floor-first-1)/band);
        const x=b.x>=stack.center.x,z=b.z>=stack.center.z;
        const side=wings===4?Number(x)+2*Number(z):wings===2?Number(tier%2?z:x):0;
        const id=tier*wings+side;
        if(!panels.has(id))panels.set(id,[]);
        panels.get(id).push(b);
    }
    const sections=[];
    for(const parts of panels.values()){
        const slabs=parts.filter(b=>b.role==='slab');
        if(!slabs.length){loose.push(...parts);continue;}
        const extent=new T.Box3(),corner=new T.Vector3();
        for(const b of slabs)for(const d of [-.5,.5]){
            extent.expandByPoint(corner.set(b.x+b.w*d,b.y+b.h*d,b.z+b.d*d));
        }
        const center=extent.getCenter(new T.Vector3()),size=extent.getSize(new T.Vector3());
        sections.push({parts,center,size});
    }
    return {sections,loose};
}

// A rough fracture face and severed rebars are baked into the slab mesh.
// The physics box represents the concrete core, excluding the bent ends.
function chunk(reinforced){
    const vertices=[],colors=[];
    function tri(a,b,c,shade){
        vertices.push(...a,...b,...c);
        for(let i=0;i<3;i++)colors.push(shade,shade,shade);
    }
    const ring=[[-.48,-.4],[-.34,-.5],[.29,-.5],[.49,-.41],[.45,-.22],[.5,-.05],[.4,.15],[.48,.29],[.3,.5],[-.37,.48],[-.5,.3],[-.46,.06],[-.5,-.14]];
    const upper=ring.map(([x,z],i)=>[x,.42+Math.sin(i*2.7)*.07,z]);
    const lower=ring.map(([x,z],i)=>[x*.94+.04*Math.sin(i),-.44+.05*Math.cos(i),z*.95]);
    for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        tri([0,.5,0],upper[j],upper[i],.93);
        tri([0,-.5,0],lower[i],lower[j],.78);
        tri(lower[i],upper[i],upper[j],.42+.18*Math.sin(i));
        tri(lower[i],upper[j],lower[j],.45+.16*Math.cos(i));
    }
    if(reinforced){
        for(const sign of [-1,1])for(let i=-1;i<=1;i++){
            const start=[sign*.37,.12,i*.26],joint=[sign*.54,.12,i*.26];
            const end=[sign*(.55+.04*(i+1)),.16+.31*i,i*.29];
            for(const [a,b] of [[start,joint],[joint,end]]){
                const around=(p,j)=>[p[0],p[1]+.045*Math.sin(j*Math.PI/2),p[2]+.009*Math.cos(j*Math.PI/2)];
                for(let j=0;j<4;j++){
                    tri(around(a,j),around(b,j),around(b,j+1),.105);
                    tri(around(a,j),around(b,j+1),around(a,j+1),.115);
                }
            }
        }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    return geo;
}
export function rubbleMeshes(scene,capacity){
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const piles=[chunk(false),chunk(true),new T.BoxGeometry()].map((g,i)=>{
        const mesh=new T.InstancedMesh(g,i===2?new T.MeshLambertMaterial():material,capacity);
        mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
        mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
        return mesh;
    });
    const m=new T.Matrix4(),q=new T.Quaternion(),color=new T.Color();
    return stones=>{
        for(const pile of piles)pile.count=0;
        for(const {body,size,c,shape} of stones){
            const pile=piles[shape],slot=pile.count++;
            m.compose(body.translation(),q.copy(body.rotation()),size);
            pile.setMatrixAt(slot,m);
            pile.setColorAt(slot,color.setHex(c));
        }
        for(const pile of piles)if(pile.count)pile.instanceMatrix.needsUpdate=pile.instanceColor.needsUpdate=true;
    };
}
