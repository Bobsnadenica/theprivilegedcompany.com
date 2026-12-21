import * as T from '../vendor/three.module.min.js';
import {initialize,simulation} from './simulation.js';
import {graphics,cityMeshes,low} from './graphics.js';
import {district} from './district.js';
import {traffic} from './traffic.js';
import {effects} from './fx.js';
import {arsenal} from './arsenal.js';
import {StreetSound} from './audio.js';
import {controls} from './controls.js';

const get=id=>document.getElementById(id);
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const step=1/60;
const cooldown=[.81,.074,.4,1.14];
export async function start(lang){
    const init=initialize();
    const {renderer,scene,camera,resize}=graphics(get('world'));
    const city=district(),fleet=traffic(scene),guns=arsenal(),fx=effects(scene,camera);
    cityMeshes(scene,city.structures,city.blocks);
    const sound=new StreetSound();
    await init;
    const sim=simulation(scene,city,fleet.actors,feedback);
    const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shake=0,hit=0,wait=0,shadowTime=0,shadowTick=0,walk=0,score=-1,delay=0;
    const charges=[],rockets=[];
    const lastEye=sim.eye.clone();
    const rocket=new T.Mesh(new T.SphereGeometry(.14,8,6),new T.MeshBasicMaterial({color:0xffe674}));
    const charge=new T.Mesh(new T.BoxGeometry(.37,.24,.14),new T.MeshLambertMaterial({color:0xc6220b}));
    const diode=new T.Mesh(new T.BoxGeometry(.18,.055,.023),new T.MeshBasicMaterial({color:0x9bff69}));
    diode.position.z=.075;charge.add(diode);
    const ui=controls(lang,{
        enable:on=>sound.enable(on),stats:()=>sim.towers+' / 16',
        select:i=>{guns.select(i);sound.play('select');},
        respawn:()=>{sim.respawn();lastEye.copy(sim.eye);},detonate
    });
    const {state}=ui;

    function feedback(kind,p,a,b){
        fx.event(kind,p,a,b);
        if(kind==='shards')return;
        const force=Math.min(1,21/Math.max(1,p.distanceTo(sim.eye)));
        const small=kind==='shot';
        shadowTime=small?Math.max(.4,shadowTime):3.5;
        if(!small){
            shake=Math.max(shake,force*(kind==='collapse'?.5:1));
            sound.play(kind==='collapse'||kind==='crash'?'crumble':'blast',force);
        }
        if(kind==='collapse')ui.tell('collapse',1150);
        if(b>0||small)hit=.085;
    }
    function detonate(){
        if(!charges.length)return;
        sound.play('fuse');
        for(const {node} of charges.splice(0)){
            const at=node.getWorldPosition(v());
            node.removeFromParent();
            sim.explode(at,10.8,'charge');
        }
        ui.updateCharges(0);
    }
    function fire(){
        const i=state.tool;
        const dir=camera.getWorldDirection(v());
        const from=camera.position.clone();
        const muzzle=v(.24,-.12,-1).applyQuaternion(camera.quaternion).add(from);
        const target=i===0?null:sim.cast(from,dir);
        if(i===2){
            if(!target){ui.tell('miss');return;}
            if(charges.length>=6){ui.tell('limit');return;}
            const node=charge.clone();
            node.position.copy(target.p).addScaledVector(target.n,.075);
            node.quaternion.setFromUnitVectors(v(0,0,1),target.n);
            scene.add(node);
            const parent=target.item?.actor?.mesh;
            if(parent)parent.attach(node);
            charges.push({node,surface:target.item});ui.updateCharges(charges.length);
            sound.play('place');
        }else if(i===0){
            const node=rocket.clone();
            node.position.copy(from);
            scene.add(node);
            rockets.push({node,dir,distance:0});
            sound.play('rocket');
        }else{
            const kind=i===1?'shot':'pulse';
            fx.tracer(muzzle,target?.p||from.addScaledVector(dir,150),kind);
            if(target)sim.explode(target.p,i===1?.92:11.2,kind);
            sound.play(i===1?'shot':'vortex');
        }
        guns.fire();
        wait=cooldown[i];
    }
    function advance(input){
        for(let i=rockets.length-1;i>=0;i--){
            const ball=rockets[i],p=ball.node.position;
            const target=sim.cast(p,ball.dir,66*step);
            if(target||ball.distance>180){
                scene.remove(ball.node);rockets.splice(i,1);
                if(target)sim.explode(target.p,8.65,'rocket');
            }else{
                p.addScaledVector(ball.dir,66*step);
                ball.distance+=66*step;
                if(ball.distance>2)fx.trail(p);
            }
        }
        // A demolished mounting surface sets off its charge rather than
        // leaving a mine hovering in mid-air.
        for(let i=charges.length-1;i>=0;i--){
            const {surface,node}=charges[i];
            if(!surface?.gone&&!surface?.removed)continue;
            const at=node.getWorldPosition(v());
            node.removeFromParent();charges.splice(i,1);
            sim.explode(at,10.8,'charge');ui.updateCharges(charges.length);
        }
        fleet.update(step,sim.eye,sim.blocked);
        lastEye.copy(sim.eye);
        sim.step(input);
    }
    function hud(){
        get('aim').classList.toggle('hit',hit>0);
        get('ready').style.transform='scaleX('+Math.max(0,1-wait/cooldown[state.tool])+')';
        const degrees=((-state.yaw*180/Math.PI)%360+360)%360;
        get('tape').style.transform='translateX('+(-405-degrees*2)+'px)';
        if(sim.count!==score){
            score=sim.count;
            get('score').textContent=sim.percentage.toFixed(1)+'%';
            get('fill').style.transform='scaleX('+sim.percentage/100+')';
            if(sim.percentage>=100){ui.tell('complete',5000);sound.play('clear');}
        }
    }
    function render(){
        renderer.clear();
        renderer.render(scene,camera);
        renderer.clearDepth();
        renderer.render(guns.scene,guns.camera);
    }
    let previous;
    function frame(ms){
        const elapsed=Math.min(.083,(ms-(previous??ms))/1000);
        previous=ms;
        if(!ui.menu.open&&!document.hidden){
            const dt=elapsed*(state.slow?.27:1);
            delay+=dt;
            const input=ui.motion();
            while(delay>=step){advance(input);delay-=step;}
            const gait=sim.grounded?Math.hypot(input.x,input.z)/5.5:0;
            walk+=dt*gait*10;
            shake*=Math.exp(-dt*7);
            const tremor=motion?shake*.025:0;
            sound.update(fleet.actors,sim.eye,gait,input.jump&&!sim.grounded,state.slow);
            camera.position.lerpVectors(lastEye,sim.eye,delay/step);
            if(motion)camera.position.y+=Math.sin(walk)*gait*.029;
            camera.rotation.set(state.pitch+tremor*Math.sin(ms*.08),state.yaw+tremor*Math.cos(ms*.048),tremor*.36,'YXZ');
            wait=Math.max(0,wait-dt);hit-=dt;
            if(wait===0&&(state.tap||(state.fire&&state.tool!==2)))fire();
            state.tap=false;
            sim.draw();
            guns.update(dt,motion?gait:0,Math.tanh(state.dx*.027),Math.tanh(state.dy*.027));
            state.dx=state.dy=0;
            fx.update(dt);
            if(shadowTime>0){
                shadowTime-=dt;shadowTick-=dt;
                if(shadowTick<=0||shadowTime<=0){
                    shadowTick=low?.2:.095;
                    renderer.shadowMap.needsUpdate=true;
                }
            }
            hud();
            render();
        }
        requestAnimationFrame(frame);
    }
    function fit(){
        resize();guns.resize(innerWidth,innerHeight);
        if(ui.menu.open)render();
    }
    window.addEventListener('resize',fit);
    fit();
    frame(performance.now());
}
