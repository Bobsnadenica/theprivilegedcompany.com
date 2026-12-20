import * as T from './vendor/three.module.min.js';
import {surface} from './scene.js';
import {coords,index,SEA} from './world.js';

const random=Math.random;
const spread=()=>random()*2-1;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const color=new T.Color(), item=new T.Object3D();
const unit=new T.BoxGeometry(1,1,1), jewel=new T.IcosahedronGeometry(1,0);
const screenRing=new T.RingGeometry(.94,1,48), disc=new T.CircleGeometry(1,48);
const up=v(0,1,0);

export function effects({scene,camera,material},sound,reduced){
    const limit=matchMedia('(pointer:coarse)').matches?750:1450;
    const pool=new T.InstancedMesh(unit,new T.MeshLambertMaterial(),limit);
    pool.frustumCulled=false;
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pool.count=0; scene.add(pool);
    const bits=[], animations=[];
    function animate(mesh,life,step,finish,owned=true){
        animations.push({mesh,life,step,finish,owned,age:0});
        scene.add(mesh);
        step(0,0);
    }
    function dispose(a){
        scene.remove(a.mesh);
        if(a.owned)a.mesh.material.dispose();
        else a.mesh.geometry.dispose();
    }
    function sprite(geometry,c,pos,opacity=1){
        const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
        m.position.copy(pos);return m;
    }
    function ring(p,r,c,water=false){
        const mesh=sprite(screenRing,c,p);
        if(water)mesh.rotation.x=-Math.PI/2;
        animate(mesh,water?.78:.34,t=>{
            if(!water)mesh.quaternion.copy(camera.quaternion);
            mesh.scale.setScalar(r*(1-(1-t)**3)+.25);
            mesh.material.opacity=(1-t)*.76;
        });
    }
    function bit(p,velocity,c,size,life,mode='solid',attract=null){
        if(bits.length>=limit)bits.shift();
        bits.push({p,velocity,c,size,life,mode,attract,phase:random()*6,age:0});
    }
    function splash(p,r=4){
        const at=v(p.x,SEA+.2,p.z);
        ring(at,r*1.6,0xcffaff,true);
        for(let i=0;i<r*3;i++)bit(at.clone(),v(spread()*r,6+random()*r*2,spread()*r),0xa7fbff,.25+random()*.6,.5+random()*.4,'water');
    }
    function scatter(world,lost,center,power,attract=false){
        if(!lost.length)return;
        const max=Math.min(lost.length,Math.floor((attract?140:70+power*14)*(reduced?.45:1)));
        for(let j=0;j<max;j++){
            const i=lost[Math.floor((j+random())*lost.length/max)];
            const p=v(...coords(i)),d=p.clone().sub(center);
            const velocity=d.clone().normalize().multiplyScalar(5+random()*power*2);
            velocity.add(v(spread()*9,9+random()*14,spread()*9));
            if(attract)velocity.set(-d.z*3,10+random()*20,d.x*3);
            bit(p,velocity,world.rgb[i],.44+random()*.85,.75+random()*1.25,'solid',attract?center:null);
        }
    }
    function blast(p,r){
        if(r>=3)ring(p,r*1.62,0xffe6ac);
        const fire=sprite(jewel,0xfff49e,p);
        animate(fire,.29,t=>{
            fire.scale.setScalar(r*(.18+.86*Math.sin(t*Math.PI)));
            fire.material.color.setHex(t<.25?0xfffcd3:t<.6?0xffb019:0xff5115);
            fire.material.opacity=(1-t*t)*.94;
        });
        const count=Math.floor(r*(reduced?2:4.5));
        for(let j=0;j<count;j++){
            const d=v(spread(),spread()*.7+.4,spread()).normalize();
            const p0=p.clone().addScaledVector(d,r*.45);
            bit(p0,d.clone().multiplyScalar(r*(2+random()*4)),j%2?0xffb000:0xffe261,.27+random()*.81,.38+random()*.44,'ember');
            if(j%2===0)bit(p0.clone(),d.multiplyScalar(r*.9).add(v(0,6,0)),j%4===0?0x544e54:0x877b74,r*(.25+random()*.29),.72+random()*.56,'smoke');
        }
    }
    function fall(world,cells,origin,intoVortex,impact){
        const geo=surface(world,cells);
        if(!geo)return;
        geo.computeBoundingBox();
        const start=geo.boundingBox.getCenter(v());
        const bottom=geo.boundingBox.min.y;
        const height=geo.boundingBox.max.y-bottom;
        geo.translate(-start.x,-start.y,-start.z);
        const mesh=new T.Mesh(geo,material);
        mesh.receiveShadow=true;
        const dir=start.clone().sub(origin);dir.y=0;dir.normalize();
        if(dir.lengthSq()===0)dir.x=1;
        const axis=up.clone().cross(dir).normalize();
        const tilt=height>10?1.12:.45+random()*.38;
        const time=intoVortex?.84:Math.min(1.7,.45+Math.sqrt(Math.max(0,bottom-SEA)/42)+height*.012);
        const spin=spread()*.46;
        // Look for the first solid surface under the falling centre.
        const end=start.clone().addScaledVector(dir,Math.min(13,height*.37+1.5));
        let ground=SEA;
        const x=Math.round(end.x),z=Math.round(end.z);
        if(x>=-48&&x<48&&z>=-48&&z<48){
            for(let y=Math.floor(bottom);y>=-2;y--){
                if(world.type[index(x,y,z)]){ground=y+.5;break;}
            }
        }
        end.y=Math.min(start.y,ground+Math.min(4,height*.25));
        animate(mesh,time,t=>{
            mesh.position.lerpVectors(start,intoVortex?origin:end,t*t);
            mesh.position.y+=Math.sin(t*Math.PI)*(intoVortex?5:1.55);
            mesh.quaternion.setFromAxisAngle(axis,tilt*t*(intoVortex?4:1));
            mesh.rotateY(spin*t);
            if(intoVortex)mesh.scale.setScalar(1-t*t);
        },()=>{
            if(intoVortex)return;
            if(ground===SEA)splash(end,4);
            else if(cells.length>=50)impact(end,Math.min(5.5,Math.cbrt(cells.length)*.48));
            if(cells.length>35)sound.play('crumble',Math.min(1,cells.length/500));
            for(let j=0;j<Math.min(45,cells.length);j++){
                const i=cells[Math.floor(random()*cells.length)];
                bit(end.clone().add(v(spread()*2,1,spread()*2)),v(spread()*11,random()*14,spread()*11),world.rgb[i],.6+random()*.5,.85);
            }
        },false);
    }
    function projectile(from,to,weapon,life,done){
        const big=weapon==='meteor',fast=weapon==='shredder';
        const streak=sprite(big?jewel:unit,big?0xff6911:0xfff1a0,from);
        streak.lookAt(to);
        const size=fast?.18:big?3.5:.64;
        streak.scale.set(size,size,fast?12:big?3.5:4);
        animate(streak,life,(t,dt)=>{
            streak.position.lerpVectors(from,to,t);
            if(!fast && dt){
                const s=big?2.8:.61;
                for(let j=0;j<3;j++){
                    const p=from.clone().lerp(to,Math.max(0,t-j*dt/(life*3)));
                    bit(p,v(spread(),2,spread()),j===0?0xff7c12:big?0xffb11e:0xffefd4,s*(1+random()*.6),.26,'trail');
                }
            }
        },done);
    }
    function vortex(p,life){
        for(let i=0;i<4;i++){
            const m=sprite(i===0?disc:screenRing,[0x120934,0xe7d4ff,0xa855ff,0x598bff][i],p);
            animate(m,life,t=>{
                m.quaternion.copy(camera.quaternion);
                m.rotateZ(t*6+i*.45);
                if(i>1)m.rotateX(1.12);
                m.scale.setScalar(Math.sin(Math.PI*t)**.48*[3.7,3.8,7.8,9.3][i]);
            });
        }
    }
    function update(dt,world){
        for(let i=animations.length-1;i>=0;i--){
            const a=animations[i];
            a.age+=dt;
            a.step(Math.min(1,a.age/a.life),dt);
            if(a.age>=a.life){dispose(a);animations.splice(i,1);a.finish?.();}
        }
        let count=0;
        for(let i=bits.length-1;i>=0;i--){
            const b=bits[i], {p,velocity:w,mode,attract}=b;
            b.age+=dt;
            const t=b.age/b.life;
            if(t>=1||p.y<SEA-.35){
                bits[i]=bits[bits.length-1];bits.pop();continue;
            }
            if(attract){
                w.x+=((attract.x-p.x)*30-w.x*5)*dt;
                w.y+=((attract.y-p.y)*26-w.y*5)*dt;
                w.z+=((attract.z-p.z)*30-w.z*5)*dt;
            }else if(mode!=='smoke' && mode!=='trail'){
                w.y-=dt*48;
            }
            p.addScaledVector(w,dt);
            if(mode==='solid'&&!attract&&w.y<0&&Math.abs(p.x)<47&&Math.abs(p.z)<47&&p.y<62&&p.y>SEA&&
                world.type[index(Math.round(p.x),Math.round(p.y),Math.round(p.z))]){
                p.y-=w.y*dt;w.multiplyScalar(.52);w.y=-w.y*.68;
            }
            item.position.copy(p);
            item.rotation.set(t*5+b.phase,b.phase-t*3,t*2);
            const f=mode==='smoke'?Math.sin(t*Math.PI)*.95:mode==='trail'?1-t:Math.min(1,(1-t)*3);
            item.scale.setScalar(b.size*f);item.updateMatrix();
            pool.setMatrixAt(count,item.matrix);
            pool.setColorAt(count,color.setHex(b.c));
            count++;
        }
        pool.count=count;
        if(count){pool.instanceMatrix.needsUpdate=true;pool.instanceColor.needsUpdate=true;}
    }
    function reset(){
        for(const a of animations)dispose(a);
        animations.length=bits.length=pool.count=0;
    }
    return {update,reset,blast,scatter,fall,projectile,splash,vortex,get active(){return animations.length>0||bits.length>0;}};
}
