import * as T from '../vendor/three.module.min.js';

// Soot is painted into a small street-space mask. Only gravel-sized fragments
// use the cosmetic pool. Larger pieces stay in the physics simulation.
export function scars(scene,blocks,low){
    const mask=document.createElement('canvas');
    mask.width=mask.height=512;
    const g=mask.getContext('2d',{alpha:false});
    g.scale(512/140,512/140);g.translate(70,70);
    const texture=new T.CanvasTexture(mask);
    texture.generateMipmaps=false;texture.flipY=false;texture.minFilter=T.LinearFilter;
    const max=low?850:1800;
    const gravel=new T.InstancedMesh(new T.DodecahedronGeometry(.5),new T.MeshLambertMaterial(),max);
    gravel.frustumCulled=false;gravel.receiveShadow=true;gravel.count=0;
    scene.add(gravel);
    const key=(x,z)=>Math.floor(x/2)+100*Math.floor(z/2);
    const ground=new Map(blocks.filter(b=>b.role==='ground').map(b=>[key(b.x,b.z),b]));
    const pieces=[],dummy=new T.Object3D(),color=new T.Color();
    const palette=[0x89857e,0x775548,0xb7af9e,0x38414c,0x505054,0x453e3b];
    let cursor=0;
    function impact(kind,p,r){
        if(kind==='shot'||kind==='collapse'||p.y>Math.min(11,r*1.5))return;
        const radius=kind==='crash'?11:Math.min(14,r*1.28);
        const burn=g.createRadialGradient(p.x,p.z,0,p.x,p.z,radius);
        burn.addColorStop(0,'#fff');burn.addColorStop(.46,'#ffffffdd');burn.addColorStop(1,'#ffffff00');
        g.fillStyle=burn;g.fillRect(p.x-radius,p.z-radius,radius*2,radius*2);
        texture.needsUpdate=true;
        const n=Math.ceil(radius*(low?4:9));
        for(let i=0;i<n;i++){
            const angle=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*radius;
            const x=p.x+Math.cos(angle)*d,z=p.z+Math.sin(angle)*d;
            const base=ground.get(key(x,z));
            if(!base)continue;
            const s=.05+Math.random()**2*.37;
            dummy.position.set(x,0,z);
            dummy.scale.set(s*1.35,s*.48,s*.81);
            dummy.rotation.set(Math.random()*.32,angle,Math.random()*.33);
            dummy.updateMatrix();
            pieces[cursor]={base,m:dummy.matrix.clone()};
            gravel.setColorAt(cursor,color.setHex(palette[Math.floor(Math.random()*palette.length)]));
            cursor=(cursor+1)%max;
        }
        // Re-seat older chips at the bottom of newly excavated craters.
        pieces.forEach(({base,m},i)=>{
            m.elements[13]=base.gone?-1.6:base.y+base.h/2;
            gravel.setMatrixAt(i,m);
        });
        gravel.count=pieces.length;
        if(gravel.count){gravel.instanceMatrix.needsUpdate=true;gravel.instanceColor.needsUpdate=true;}
    }
    return {texture,impact};
}
