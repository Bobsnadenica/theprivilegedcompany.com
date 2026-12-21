import * as T from '../vendor/three.module.min.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const down=v(0,-1,0);
const up=v(0,1,0);

export function specialWeapons(scene,sim,sound,fx,visual){
    const bombs=[],orders=[];
    const shell=new T.Mesh(new T.IcosahedronGeometry(.15,1),new T.MeshBasicMaterial({color:0xd9ff49}));
    let contact=null,lit=0;

    function projectile(from,velocity,split=0){
        const node=shell.clone();
        node.position.copy(from);
        if(split)node.scale.setScalar(1.6);
        scene.add(node);
        bombs.push({node,velocity,split,age:0});
    }
    function fan(p,dir){
        visual.burst(p);sound.play('split');
        const right=v().crossVectors(dir,up);
        if(right.lengthSq()<.001)right.set(1,0,0);
        right.normalize();
        const vertical=v().crossVectors(right,dir);
        for(let i=0;i<5;i++){
            const angle=i*Math.PI/2;
            const velocity=dir.clone().multiplyScalar(i===4?33:27);
            if(i!==4)velocity.addScaledVector(right,Math.cos(angle)*14).addScaledVector(vertical,Math.sin(angle)*14);
            projectile(p,velocity);
        }
    }

    function fire(index,from,dir,muzzle){
        if(index===4){
            const hit=sim.cast(from,dir,32);
            contact=hit;
            lit=.098;
            if(hit)sim.perforate([hit],'cutter');
            sound.play('cut');
        }
        if(index===5){
            const ends=[],hits=[];
            const right=v().crossVectors(dir,up).normalize(),vertical=v().crossVectors(right,dir);
            for(let i=0;i<13;i++){
                const angle=i*2.39996,radius=.155*Math.sqrt(i/12);
                const ray=dir.clone().addScaledVector(right,Math.sin(angle)*radius)
                    .addScaledVector(vertical,Math.cos(angle)*radius).normalize();
                const hit=sim.cast(from,ray,27);
                if(hit)hits.push(hit);
                ends.push(hit?.p||from.clone().addScaledVector(ray,27));
            }
            visual.scatter(muzzle,ends);
            sim.perforate(hits,'pellet');
            sound.play('breach');
        }
        if(index===6){
            const target=sim.cast(from,dir,80);
            const reach=target?from.distanceTo(target.p):48;
            projectile(from,dir.clone().multiplyScalar(44),T.MathUtils.clamp((reach-8)/44,.035,.68));
            sound.play('lob');
        }
        if(index===7){
            const hit=sim.cast(from,dir,240);
            if(!hit)return false;
            const p=hit.p.clone().addScaledVector(dir,.6);
            const roof=sim.cast(v(p.x,175,p.z),down,179);
            // The strike follows the vertical column of material above the
            // designation. Tall roofs fail before the lower floors are hit.
            orders.push({p,time:1.65,top:Math.max(p.y,roof?.p.y||0),next:0});
            sound.play('lock');
        }
        return true;
    }
    function step(dt){
        for(let i=bombs.length-1;i>=0;i--){
            const b=bombs[i],p=b.node.position;
            b.age+=dt;
            b.velocity.y-=dt*(b.split?3:12.5);
            const dir=b.velocity.clone().normalize(),travel=b.velocity.length()*dt;
            const hit=sim.cast(p,dir,travel);
            if(hit||b.age>3.5||Math.abs(p.x)>78||Math.abs(p.z)>78||b.split&&b.age>=b.split){
                scene.remove(b.node);bombs.splice(i,1);
                if(hit)sim.explode(hit.p,b.split?7.2:5.35,'cluster');
                if(b.split)fan(p,dir);
            }else{
                p.addScaledVector(dir,travel);
                if(b.age>.055&&(b.split||Math.floor(b.age*60)%3===0))fx.trail(p);
            }
        }
        for(let i=orders.length-1;i>=0;i--){
            const order=orders[i];
            order.time-=dt;
            if(order.time>0)continue;
            order.next-=dt;
            if(order.next>0)continue;
            const {p,top}=order;
            const center=v(p.x,Math.max(1,top),p.z);
            visual.strike(center,175);
            sim.explode(center,top>6?8.7:12.2,'orbital');
            if(!order.started){sound.play('lance');order.started=true;}
            if(top<=6)orders.splice(i,1);
            else{order.top=Math.max(1,top-12);order.next=.125;}
        }
    }
    function draw(dt,muzzle,dir){
        if(lit>0){
            visual.beam(muzzle,contact?.p||muzzle.clone().addScaledVector(dir,32),!!contact);
            lit-=dt;
        }
        for(const order of orders)if(order.time>0)visual.mark(order.p,order.time);
        visual.update(dt);
    }
    return {fire,step,draw,get active(){return orders.length+bombs.length;}};
}
