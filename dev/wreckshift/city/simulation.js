import * as T from '../vendor/three.module.min.js';
import {detach} from './support.js';
import R from '../vendor/rapier.mjs';
import {hide,recolor,low} from './graphics.js?v=3';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const vec=p=>v().copy(p);
const spread=()=>Math.random()*2-1;
const clamp=T.MathUtils.clamp;
const box=(x,y,z)=>R.ColliderDesc.cuboid(x*.5,y*.5,z*.5);
const distance=(p,b)=>Math.hypot(
    Math.max(0,Math.abs(b.x-p.x)-b.w/2),Math.max(0,Math.abs(b.y-p.y)-b.h/2),Math.max(0,Math.abs(b.z-p.z)-b.d/2));
const STEP=1/60;

export async function initialize(){await R.init();}

export function simulation(scene,city,actors,feedback,spawn=v(1,1,37)){
    const world=new R.World(v(0,-9.81,0)), queue=new R.EventQueue(true);
    world.timestep=STEP;
    const owners=new Map(),moving=new Set(),pending=[];
    const register=(shape,owner,body)=>{
        const col=world.createCollider(shape,body);
        owners.set(col.handle,owner);return col;
    };
    const pieces=city.blocks;
    let total=0,lost=0,towers=0,age=0,ns=-1,gripped=null;
    const buildings=city.structures.filter(s=>s.kind==='building');
    const ceiling=Math.max(65,...buildings.map(s=>(s.height||0)+25));
    const solid=b=>b.role!=='ground' && b.s.kind==='building';
    const road=new Map();
    const tile=(x,z)=>Math.floor(x/2)+100*Math.floor(z/2);
    for(const b of pieces){
        if(b.role==='ground')road.set(tile(b.x,b.z),b);
        if(solid(b))total++;
        b.col=register(box(b.w,b.h,b.d).setTranslation(b.x,b.y,b.z).setFriction(.74),b);
    }
    world.createCollider(box(140,2,140).setTranslation(0,-2.6,0));
    function groundedPart(b){
        // A column on the seam of four foundation tiles can stand on any one.
        for(const x of [b.x-b.w*.45,b.x+b.w*.45])for(const z of [b.z-b.d*.45,b.z+b.d*.45]){
            const base=road.get(tile(x,z));
            if(base&&!base.gone)return true;
        }
        return false;
    }
    const fleet=actors.map(actor=>{
        const {x,y,z}=actor.half;
        const pos=actor.mesh.position;
        const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z));
        const entity={actor,body};
        entity.col=register(box(2*x,2*y,2*z),entity,body);
        return entity;
    });
    const capsule=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x,spawn.y,spawn.z));
    const player=world.createCollider(R.ColliderDesc.capsule(.55,.34).setFriction(.35),capsule);
    const controller=world.createCharacterController(.018);
    controller.enableAutostep(.45,.17,true);
    controller.enableSnapToGround(.24);
    controller.setMaxSlopeClimbAngle(Math.PI*.31);
    controller.setApplyImpulsesToDynamicBodies(true);
    controller.setCharacterMass(80);
    const eye=spawn.clone().add(v(0,.76,0)),velocity=v(),knock=v();
    let grounded=false,held=0;
    function respawn(){
        const sites=[[1,37],[.5,4],[-1,-31],[32,33],[-31,31],[0,62]];
        let x=0,z=0;
        for(const [a,b] of sites){
            if(!world.intersectionWithShape(v(a,1,b),{x:0,y:0,z:0,w:1},new R.Ball(.7),undefined,undefined,player)){
                x=a;z=b;break;
            }
        }
        capsule.setTranslation(v(x,1.1,z),true);capsule.setNextKinematicTranslation(v(x,1.1,z));
        velocity.setScalar(0);knock.setScalar(0);eye.set(x,1.8,z);held=0;
    }
    function move(input){
        const p=capsule.translation();
        if(p.y< -6||!Number.isFinite(p.y)){respawn();return;}
        const response=grounded?.36:.105;
        velocity.x+=(input.x-velocity.x)*response;
        velocity.z+=(input.z-velocity.z)*response;
        held=input.jump?held+STEP:0;
        if(input.jump&&grounded)velocity.y=6.9;
        else if(held>.22 && p.y<ceiling)velocity.y=Math.min(19,velocity.y+31*STEP);
        else velocity.y=Math.max(-36,velocity.y-17.8*STEP);
        const delta=velocity.clone().add(knock).multiplyScalar(STEP);
        knock.multiplyScalar(.90);
        for(const k of ['x','z'])delta[k]=clamp(p[k]+delta[k],-69.4,69.4)-p[k];
        controller.computeColliderMovement(player,delta);
        const motion=controller.computedMovement();
        grounded=controller.computedGrounded();
        if((grounded&&velocity.y<0)||(velocity.y>0&&motion.y+.01<delta.y))velocity.y=0;
        capsule.setNextKinematicTranslation(vec(p).add(motion));
    }
    const maxDebris=low?104:186;
    const rubble=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),maxDebris);
    rubble.count=0;rubble.frustumCulled=false;rubble.receiveShadow=true;rubble.castShadow=true;
    scene.add(rubble);
    const transform=new T.Object3D(),color=new T.Color(),local=new T.Matrix4(),mat=new T.Matrix4();
    const stones=[];
    function erase(obj){
        if(obj.removed)return;
        if(gripped===obj)gripped=null;
        obj.removed=true;
        for(let i=0;i<obj.body.numColliders();i++)owners.delete(obj.body.collider(i).handle);
        world.removeRigidBody(obj.body);
        moving.delete(obj);
    }
    function debris(p,size,c,kick){
        if(stones.length>=maxDebris)erase(stones.shift());
        const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z)
            .setLinvel(kick.x,kick.y,kick.z).setAngvel(v(spread()*5,spread()*4,spread()*5))
            .setLinearDamping(.21).setAngularDamping(.65).setSoftCcdPrediction(.55));
        const stone={body,size,c,p:p.clone()};
        stone.col=register(box(size.x,size.y,size.z).setDensity(480).setRestitution(.15).setFriction(.76),stone,body);
        stones.push(stone);return stone;
    }
    function eject(p,c,r,at,force){
        const direction=vec(p).sub(at).normalize();
        direction.y+=.4;
        const size=v(r*(.7+Math.random()),r*(.3+Math.random()*.4),r*(.5+Math.random()));
        debris(p,size,c,direction.multiplyScalar(force).add(v(spread()*3,Math.random()*4,spread()*3)));
    }
    function remove(b,vanish=true){
        if(b.gone)return;
        b.gone=true;
        owners.delete(b.col.handle);
        world.removeCollider(b.col,true);
        if(vanish)hide(b);
        if(solid(b)){lost++;b.s.lost=(b.s.lost||0)+1;}
        if(b.hydrant)feedback('hydrant',vec(b));
    }
    function destroyActor(obj,at,r,pickup=false){
        const {actor}=obj;
        if(!actor.active)return;
        const p=actor.mesh.position.clone();
        erase(obj);
        actor.active=false;actor.mesh.visible=false;
        if(actor.type==='car'){
            const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y+.25,p.z)
                .setAngvel(v(spread()*4,spread()*2,spread()*4)).setAngularDamping(.4));
            const delta=p.clone().sub(at).normalize().multiplyScalar(r*1.6);delta.y=5+r*.6;
            body.setLinvel(delta,true);
            const shell={body,car:actor,weight:1,started:age,base:actor.mesh.quaternion.clone()};
            const {x,y,z}=actor.half;
            shell.col=register(box(x*1.91,y*1.87,z*1.91).setDensity(140).setFriction(.8)
                .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(18000),shell,body);
            actor.mesh.visible=true;moving.add(shell);
            if(!pickup)pending.push({time:age+1.6,obj:shell});
            return shell;
        }else{
            for(let i=0;i<4;i++)eject(p,actor.color,.27,at,r);
            feedback('shards',p,actor.color,14);
        }
    }

    // Sufficiently undercut floors become free rigid stacks. The surviving side acts
    // as a hinge. Rapier supplies rotation, contacts and impulses, including tower-to-tower hits.
    function release(s,start,at){
        const level=s.floors[start];
        const support=level.columns.filter(b=>!b.gone);
        const axis=v(s.cx-at.x,0,s.cz-at.z).normalize();
        if(support.length){
            axis.setScalar(0);
            for(const b of support)axis.add(v(b.x-s.cx,0,b.z-s.cz));
            axis.normalize();
        }
        if(axis.lengthSq()<.001)axis.set(.85,0,.53);
        const bottom=level.columns[0].y-level.columns[0].h/2;
        const failed=s.parts.filter(b=>!b.gone&&b.floor>=start);
        if(!failed.length)return;
        if(!s.fallen){s.fallen=true;if(!s.crane)towers++;}
        const top=Math.max(...failed.map(b=>b.y+b.h*.5));
        const center=v(s.cx,(top+bottom)/2,s.cz);
        const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(center.x,center.y,center.z)
            .setLinvel(-axis.x*.75,-1.7,-axis.z*.75).setAngvel(v(-axis.z*.38,.015,axis.x*.38))
            .setAngularDamping(.08).setAdditionalSolverIterations(2));
        const stack={body,center,parts:failed,started:age,height:top-bottom,damage:0,crane:s.crane};
        const desc=(w,h,d,x,y,z)=>box(w,h,d).setTranslation(x-center.x,y-center.y,z-center.z)
            .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(80000)
            .setDensity(430).setFriction(.55);
        for(let i=start;i<s.floors.length;i++){
            const floor=s.floors[i];
            const slabs=floor.slabs.filter(b=>!b.gone);
            if(!slabs.length)continue;
            register(desc(15.7,.32,15.7,s.cx,slabs[0].y,s.cz),stack,body);
            // Empty space below the first ceiling allows a gravity-driven drop.
            if(i!==start)for(const b of floor.columns){
                if(!b.gone)register(desc(b.w,b.h,b.d,b.x,b.y,b.z),stack,body);
            }
        }
        if(s.crane){
            // Preserve the long jib's lever arm and the upper sections of its legs.
            for(const b of failed){
                if(b.role==='column')register(desc(b.w,b.h*.6,b.d,b.x,b.y+b.h*.2,b.z),stack,body);
                else if(Math.max(b.w,b.d)>3)register(desc(b.w,b.h,b.d,b.x,b.y,b.z),stack,body);
            }
        }
        if(!body.numColliders())register(desc(12,.6,12,s.cx,top-.5,s.cz),stack,body);
        for(const b of failed){
            remove(b,false);
            b.rest=new T.Matrix4().makeScale(b.w,b.h,b.d).setPosition(b.x-center.x,b.y-center.y,b.z-center.z);
        }
        moving.add(stack);
        feedback('collapse',v(s.cx,bottom+1,s.cz),stack.height);
    }
    function evaluate(s,at,broken){
        if(s.kind==='ground')return;
        if(s.crane&&s.floors[0].columns.some(b=>b.gone||!groundedPart(b))){
            release(s,0,at);return;
        }
        if(s.kind==='prop'){
            detach(s,groundedPart,b=>{remove(b);broken.push(b);});
            if(s.parts.some(b=>b.gone&&b.role==='column')){
                for(const b of s.parts)if(!b.gone){remove(b);broken.push(b);}
            }
            return;
        }
        for(const [i,floor] of s.floors.entries()){
            if(!i)for(const b of floor.columns)if(!b.gone&&!groundedPart(b)){remove(b);broken.push(b);}
            const columns=floor.columns.filter(b=>!b.gone);
            if(!floor.parts.some(b=>!b.gone))continue;
            // Loss of load paths or of most of the floor diaphragm destabilises all storeys above.
            const remaining=floor.slabs.filter(b=>!b.gone).length;
            const eccentric=Math.hypot(
                columns.reduce((n,b)=>n+b.x-s.cx,0),
                columns.reduce((n,b)=>n+b.z-s.cz,0)
            ) / Math.max(columns.length,1);
            if(columns.length<=floor.columns.length*.5||eccentric>4.65||remaining<floor.slabs.length*.25){
                release(s,i,at);break;
            }
        }
        detach(s,groundedPart,b=>{remove(b);broken.push(b);});
    }
    // A tower striking the street sheds its foundation first. Remaining
    // decks inherit the velocity of their own point on the tilting tower,
    // then fall independently until their next impact.
    function separate(obj,q){
        const layers=new Map();
        for(const b of obj.parts){
            if(!layers.has(b.floor))layers.set(b.floor,[]);
            layers.get(b.floor).push(b);
        }
        const bottom=Math.min(...layers.keys());
        const loose=[];
        for(const [floor,parts] of layers){
            const slab=parts.find(b=>b.role==='slab');
            if(floor===bottom||!slab||moving.size>(low?14:28)){loose.push(...parts);continue;}
            const center=v(obj.center.x,slab.y,obj.center.z);
            const p=center.clone().sub(obj.center).applyQuaternion(q).add(obj.body.translation());
            const speed=obj.body.velocityAtPoint(p),spin=obj.body.angvel();
            const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q)
                .setLinvel(speed.x+spread()*2,Math.min(-2,speed.y),speed.z+spread()*2)
                .setAngvel(v(spin.x+spread()*.49,spin.y+spread()*.15,spin.z+spread()*.49)));
            const deck={body,center,parts,started:age,height:3.5,damage:0,deck:true};
            const width=Math.max(...parts.filter(b=>b.role==='slab').map(b=>Math.abs(b.x-center.x)+b.w*.5))*2;
            register(box(width,.36,width).setDensity(520).setFriction(.67)
                .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(48000),deck,body);
            for(const b of parts)b.rest.setPosition(b.x-center.x,b.y-center.y,b.z-center.z);
            moving.add(deck);
        }
        obj.parts=loose;
    }
    function shatter(obj){
        if(obj.removed)return;
        const pos=vec(obj.body.translation()),q=new T.Quaternion().copy(obj.body.rotation());
        if(obj.parts&&!obj.deck&&!obj.crane)separate(obj,q);
        erase(obj);
        if(obj.car){
            obj.car.mesh.visible=false;
            for(let j=0;j<7;j++)eject(pos.clone().add(v(spread(),.35,spread())),j%2?obj.car.color:0x30363c,.55,pos,5);
            explode(pos,4.6,'fuel');return;
        }
        const {parts}=obj;
        const stride=Math.ceil(parts.length/(low?6:11));
        for(let i=0;i<parts.length;i++){
            const b=parts[i];hide(b);
            if(i%stride!==0)continue;
            const p=vec(b).sub(obj.center).applyQuaternion(q).add(pos);
            if(p.y<-.9)continue;
            if(i%(3*stride)===0){
                const kick=p.clone().sub(pos).normalize().multiplyScalar(2.4);
                debris(p,v(2.1+Math.random(),.36,1.3+Math.random()),b.c,kick);
            }else eject(p,b.c,.5+Math.random()*.91,pos,3);
            feedback('shards',p,b.c,4,b.m);
        }
        pos.y=Math.max(.4,pos.y-obj.height*.4);
        feedback(obj.deck?'impact':'crash',pos,obj.height);
    }
    function explode(at,r,kind='rocket'){
        const touched=new Set(),broken=[];
        const pull=kind==='pulse',micro=kind==='shot';
        const before=lost;
        const fragments=[];
        for(const s of city.structures){
            if(s.kind==='building' && (Math.abs(s.cx-at.x)>12+r*1.25||Math.abs(s.cz-at.z)>12+r*1.25))continue;
            for(const b of s.parts){
                if(b.gone||Math.abs(b.x-at.x)>r*1.4+b.w*.5||Math.abs(b.z-at.z)>r*1.4+b.d*.5)continue;
                const d=distance(at,b);
                const reach=b.m==='glass'?1.25:b.role==='ground'?.51:b.role==='column'?.91:b.role==='slab'?.83:1;
                if(d>r*reach)continue;
                if(micro&&b.role==='ground')continue;
                if(micro&&['slab','column'].includes(b.role)&&((b.hits=(b.hits||0)+1)<3)){
                    recolor(b,b.hits===1?0x927c70:0x4c3b39);
                    feedback('shards',at,b.c,5,b.m);continue;
                }
                remove(b);touched.add(s);broken.push(b);
                if(b.fuel)pending.push({time:age+.12+Math.random()*.15,p:vec(b)});
            }
        }
        for(const s of touched)evaluate(s,at,broken);
        // Detach street fixtures whose neighbours were removed by the blast.
        if(!micro)for(const s of city.structures){
            if(s.kind!=='prop'||s.crane||touched.has(s)||Math.abs(s.cx-at.x)>12+r||Math.abs(s.cz-at.z)>12+r)continue;
            if(s.parts.some(b=>!b.gone))detach(s,groundedPart,b=>{remove(b);broken.push(b);});
        }
        for(const obj of moving){
            const pos=vec(obj.body.translation());
            const d=pos.distanceTo(at);
            if(obj.car&&d<r+1&&age-obj.started>.35){shatter(obj);continue;}
            if(obj.parts&&age-obj.started>.12&&d<r+obj.height*.5){
                const impulse=pos.sub(at).normalize().multiplyScalar(obj.body.mass()*r*.42);
                obj.body.applyImpulseAtPoint(impulse,at,true);
                if(kind!=='fuel'&&kind!=='impact')obj.damage+=r;
                if(obj.damage>21)pending.push({time:Math.max(age+.1,obj.started+.7),obj});
            }
        }
        for(const obj of fleet)if(obj.actor.active&&obj.actor.mesh.position.distanceTo(at)<r+(obj.actor.type==='car'?1.45:.51))destroyActor(obj,at,r);
        for(const obj of stones){
            const dir=vec(obj.body.translation()).sub(at),d=dir.length();
            if(d>r*1.7)continue;
            if(d<r*.51&&!pull){erase(obj);continue;}
            dir.normalize().multiplyScalar((pull?-1:1)*r*1.3);dir.y+=3;
            obj.body.setLinvel(dir,true);
        }
        for(let i=stones.length-1;i>=0;i--)if(stones[i].removed)stones.splice(i,1);
        const sample=Math.max(1,Math.ceil(broken.length/(micro?3:20)));
        for(let i=0;i<broken.length;i+=sample){
            const b=broken[i],p=vec(b);
            feedback('shards',p,b.c,b.m==='glass'?12:5,b.m);
            if(b.role!=='ground'&&b.m!=='glass'&&b.m!=='leaf')fragments.push(b);
        }
        for(const b of fragments.slice(0,micro?1:low?8:14)){
            const size=clamp(Math.cbrt(b.w*b.h*b.d)*.43,.17,1.12);
            eject(vec(b),b.c,size,at,r*(pull?-1.5:1.55));
        }
        if(!micro){
            const dir=eye.clone().sub(at),d=dir.length();
            if(d<r*1.3){dir.normalize();dir.y+=.35;knock.addScaledVector(dir,Math.min(16,2*(r*1.3-d)));}
        }
        feedback(kind,at,r,lost-before);
    }
    function cast(origin,dir,max=175){
        const result=world.castRayAndGetNormal(new R.Ray(origin,dir),max,true,undefined,undefined,player);
        if(!result)return null;
        return {p:vec(origin).addScaledVector(dir,result.timeOfImpact),n:vec(result.normal),item:owners.get(result.collider.handle)};
    }
    // The gravity tool uses the existing rigid bodies. A bounded spring
    // attracts a picked object, so it still collides with walls and the road.
    function grip(dir){
        if(gripped){
            const obj=gripped;
            gripped=null;
            if(!dir){
                if(obj.car)pending.push({time:age+1.6,obj});
                return true;
            }
            obj.body.enableCcd(true);
            obj.col.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS);
            obj.col.setContactForceEventThreshold(200);
            obj.thrown=age;
            obj.body.setLinvel(vec(dir).multiplyScalar(obj.car?39:47).add(v(0,2,0)),true);
            obj.body.setAngvel(v(spread()*3,spread()*4,spread()*2),true);
            if(obj.car)pending.push({time:age+3.1,obj});
            return true;
        }
        if(!dir)return false;
        const hit=cast(eye,dir,40)?.item;
        if(hit?.actor?.type==='car')gripped=destroyActor(hit,eye,0,true);
        else if(hit?.size)gripped=hit;
        else if(hit?.s&&!hit.s.crane&&hit.role!=='ground'&&hit.m!=='glass'&&
            Math.max(hit.w,hit.h,hit.d)<=4&&Math.min(hit.w,hit.h,hit.d)>.12){
            const at=vec(hit);
            remove(hit);
            evaluate(hit.s,at,[]);
            gripped=debris(at,v(hit.w,hit.h,hit.d).multiplyScalar(.86),hit.c,vec(dir).multiplyScalar(-4));
            feedback('shards',at,hit.c,6,hit.m);
        }
        if(!gripped)return false;
        gripped.thrown=undefined;
        gripped.body.setAngvel(v(),true);
        return true;
    }
    function blocked(x,y,z){
        const base=road.get(tile(x,z));
        if(base?.gone)return true;
        for(const {p,size} of stones){
            if(Math.abs(p.x-x)<.6+size.x/2&&Math.abs(p.z-z)<.6+size.z/2&&Math.abs(p.y-y)<1.2)return true;
        }
        return false;
    }
    function step(input){
        age+=STEP;
        for(let i=pending.length-1;i>=0;i--){
            if(pending[i].time>age)continue;
            const {obj,p}=pending.splice(i,1)[0];if(obj)shatter(obj);else explode(p,6.5,'fuel');
        }
        const phase=Math.floor(age/8)%2*2+(age%8>=6.7?1:0);
        if(phase!==ns){
            ns=phase;
            for(const {bulb,ns,i} of city.signals){
                const lit=(phase<2)===ns?(phase%2?1:2):0;
                recolor(bulb,i===lit?[0xff1009,0xff9200,0x06ff68][i]:0x1e2526);
            }
        }
        for(const o of fleet){
            if(!o.actor.active)continue;
            const half=o.actor.half;
            o.body.setNextKinematicTranslation(o.actor.mesh.position);
            if(!o.last||o.last.distanceTo(half)>.19){o.col.setHalfExtents(half);o.last=vec(half);}
        }
        if(gripped&&input.aim){
            const body=gripped.body;
            const target=eye.clone().addScaledVector(input.aim,gripped.car?7:4);
            target.y+=gripped.car?1.4:.6;
            // Critically damped tracking with a finite pull speed.
            const error=target.sub(body.translation());
            const acceleration=error.multiplyScalar(144).addScaledVector(body.linvel(),-24);
            body.applyImpulse(acceleration.clampLength(0,350).multiplyScalar(STEP*body.mass()),true);
        }
        move(input);
        world.step(queue);
        eye.copy(capsule.translation());eye.y+=.76;
        // Only shatter a stack after a collision. Impact force is normalised by mass.
        const impacts=new Map(), crushed=new Set(),projectiles=new Set();
        queue.drainContactForceEvents(e=>{
            const a=e.collider1(),b=e.collider2(),force=e.totalForceMagnitude();
            for(const id of [a,b]){
                const stack=owners.get(id);
                if(!stack)continue;
                if(stack.thrown!==undefined||stack.car&&stack!==gripped&&age-stack.started>.09){
                    if(force*STEP/stack.body.mass()>1.4)projectiles.add(stack);
                    continue;
                }
                if(!stack.parts)continue;
                const hit=owners.get(id===a?b:a);
                if(hit?.s?.kind==='prop'||hit?.actor){crushed.add(hit);continue;}
                if(hit?.size||age-stack.started<(stack.deck?.12:.36))continue;
                const dv=force*STEP/stack.body.mass();
                if(dv<.48||dv<(impacts.get(stack)?.dv||0))continue;
                const other=world.getCollider(id===a?b:a);
                if(other)impacts.set(stack,{dv,pos:vec(other.translation())});
            }
        });
        for(const obj of projectiles){
            if(obj.removed)continue;
            if(obj.car){shatter(obj);continue;}
            obj.thrown=undefined;
            obj.body.enableCcd(false);
            obj.col.setActiveEvents(R.ActiveEvents.NONE);
            const at=vec(obj.body.translation());
            explode(at,clamp(2+obj.body.mass()/290,2.1,5.5),'impact');
        }
        for(const hit of crushed){
            if(hit.actor)destroyActor(hit,hit.actor.mesh.position.clone(),3);
            else if(hit.s.crane&&!hit.gone)release(hit.s,0,vec(hit));
            else if(!hit.gone)for(const b of hit.s.parts)remove(b);
        }
        for(const [stack,impact] of impacts){
            if(stack.removed)continue;
            shatter(stack);
            if(impact.pos.y>-.1&&(!stack.deck||impact.dv>2.8)){
                explode(impact.pos,clamp(impact.dv*1.15,2,stack.deck?4.7:8),'impact');
            }
        }
        for(const obj of stones)obj.p.copy(obj.body.translation());
        for(const stack of moving){
            if(!stack.parts)continue;
            if(stack.body.isSleeping()||stack.body.translation().y< -12||age-stack.started>(stack.deck?5.5:7.5))shatter(stack);
        }
    }
    function draw(){
        for(const obj of moving){
            const p=obj.body.translation(),q=obj.body.rotation();
            if(obj.car){
                obj.car.mesh.position.copy(p);obj.car.mesh.quaternion.copy(q).multiply(obj.base);
            }else{
                local.makeRotationFromQuaternion(transform.quaternion.copy(q));local.setPosition(p.x,p.y,p.z);
                for(const b of obj.parts)b.mesh.setMatrixAt(b.slot,mat.multiplyMatrices(local,b.rest));
                obj.parts[0].mesh.instanceMatrix.needsUpdate=true;
            }
        }
        rubble.count=stones.length;
        stones.forEach(({body,size,c},i)=>{
            transform.position.copy(body.translation());transform.quaternion.copy(body.rotation());
            transform.scale.copy(size);transform.updateMatrix();
            rubble.setMatrixAt(i,transform.matrix);rubble.setColorAt(i,color.setHex(c));
        });
        if(stones.length){rubble.instanceMatrix.needsUpdate=true;rubble.instanceColor.needsUpdate=true;}
    }
    world.step(queue);
    return {eye,step,cast,explode,draw,blocked,respawn,grip,get grapple(){return gripped?vec(gripped.body.translation()):null;},get grounded(){return grounded;},get towers(){return towers;},
        get rubble(){return stones.length;},get count(){return lost;},get percentage(){return 100*lost/total;},
        dispose(){queue.free();world.free();}};
}
