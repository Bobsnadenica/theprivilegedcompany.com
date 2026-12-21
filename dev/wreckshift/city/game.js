import * as T from '../vendor/three.module.min.js';
import {initialize,simulation} from './simulation.js?v=4';
import {graphics,cityMeshes,low} from './graphics.js?v=4';
import {district} from './district.js?v=3';
import {traffic} from './traffic.js';
import {effects} from './fx.js?v=3';
import {arsenal} from './arsenal.js?v=4';
import {StreetSound} from './audio.js?v=4';
import {controls} from './controls.js?v=4';

import {specialWeapons} from './special.js';
import {weaponFX} from './weapon-fx.js';
import {fractures} from './fractures.js';
import {career} from './career.js';
import {board} from './board.js?v=4';

const get=id=>document.getElementById(id);
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const step=1/60;
const cooldown=[.81,.074,.4,1.14,.085,.68,1.52,5.8];
export async function start(lang){
    const init=initialize();
    const run=career(new URLSearchParams(location.search));
    const {level}=run;
    // Keep 'Rebuild city' on this district even after a new unlock.
    const current=new URL(location.href);
    current.searchParams.set('district',level+1);
    history.replaceState(history.state,'',current);
    const capacity=()=>run.stars[0]?10:6;
    const cycle=i=>cooldown[i]*(run.stars[1]?.72:1);
    const {renderer,scene,camera,resize}=graphics(get('world'),level);
    const city=district(level),fleet=traffic(scene),guns=arsenal(),fx=effects(scene,camera);
    const marks=cityMeshes(scene,city.structures,city.blocks,level);
    const jobs=board(run,city);
    const view=[[-.185,.14],[-3.0,.29],[.35,.31],[-.81,.42]][level];
    const sound=new StreetSound();
    await init;
    const roof=city.structures.find(s=>s.name==='HALL');
    const spawn=level===3?v(roof.cx+4.8,roof.height+1,roof.cz-4.9):undefined;
    const sim=simulation(scene,city,fleet.actors,feedback,spawn);
    const details=fractures(scene);
    const special=specialWeapons(scene,sim,sound,fx,weaponFX(scene,camera));
    const muzzle=()=>guns.muzzle(camera).applyQuaternion(camera.quaternion).add(camera.position);
    const waits=cooldown.map(()=>0);
    const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shake=0,hit=0,shadowTime=0,shadowTick=0,walk=0,score=-1,delay=0;
    const charges=[],rockets=[];
    const lastEye=sim.eye.clone();
    const rocket=new T.Mesh(new T.SphereGeometry(.14,8,6),new T.MeshBasicMaterial({color:0xffe674}));
    const charge=new T.Mesh(new T.BoxGeometry(.37,.24,.14),new T.MeshLambertMaterial({color:0xc6220b}));
    const diode=new T.Mesh(new T.BoxGeometry(.18,.055,.023),new T.MeshBasicMaterial({color:0x9bff69}));
    diode.position.z=.075;charge.add(diode);
    const ui=controls(lang,{
        capacity,board:jobs,view,
        grip:()=>{
            const success=sim.grip(camera.getWorldDirection(v()));
            if(success){
                sound.play(sim.grapple?'place':'vortex');
                if(!sim.grapple)guns.fire();
                shadowTime=3;
            }
            return success;
        },
        enable:on=>sound.enable(on),stats:()=>sim.towers+' / 16',
        select:i=>{if(i!==3)sim.grip(null);guns.select(i);sound.play('select');},
        respawn:()=>{sim.grip(null);sim.respawn();lastEye.copy(sim.eye);},detonate
    });
    const {state}=ui;

    function feedback(kind,p,a,b,material){
        if(kind==='stress'){sound.play('strain',.55);fx.event('shards',p,0xa39a8b,11,'concrete');return;}
        if(kind==='scar'){details.imprint(b,a);return;}
        fx.event(kind,p,a,b,material);
        if(kind==='shards'||kind==='hydrant')return;
        marks.impact(kind,p,a);
        const force=Math.min(1,21/Math.max(1,p.distanceTo(sim.eye)));
        const small=kind==='shot';
        shadowTime=small?Math.max(.4,shadowTime):3.5;
        if(!small){
            shake=Math.max(shake,force*(kind==='collapse'?.5:1));
            sound.play(kind==='collapse'?'strain':kind==='crash'||kind==='impact'?'crumble':'blast',force);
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
        if(i>=4){
            if(!special.fire(i,from,dir,muzzle())){ui.tell('miss');return;}
            guns.fire();waits[i]=cycle(i);return;
        }
        const target=i===0?null:sim.cast(from,dir);
        if(i===3&&sim.grapple){
            sim.grip(dir);guns.fire();sound.play('vortex');waits[i]=.2;return;
        }
        if(i===2){
            if(!target){ui.tell('miss');return;}
            if(charges.length>=capacity()){ui.tell('limit');return;}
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
            if(run.stars[3]){
                const second=node.clone();
                scene.add(second);
                const offset=v(.105,.026,0).applyQuaternion(camera.quaternion);
                rockets.push({node:second,dir:dir.clone().add(offset).normalize(),distance:0});
            }
            sound.play('rocket');
        }else{
            const kind=i===1?'shot':'pulse';
            fx.tracer(muzzle(),target?.p||from.addScaledVector(dir,150),kind);
            if(target){
                if(i===1)sim.perforate([target],'shot');
                else sim.explode(target.p,11.2,kind);
            }
            sound.play(i===1?'shot':'vortex');
        }
        guns.fire();
        waits[i]=cycle(i);
    }
    function advance(input){
        special.step(step);
        for(let i=rockets.length-1;i>=0;i--){
            const ball=rockets[i],p=ball.node.position;
            const target=sim.cast(p,ball.dir,66*step);
            if(target||ball.distance>245){
                scene.remove(ball.node);rockets.splice(i,1);
                if(target)sim.explode(target.p,run.stars[2]?10.6:8.65,'rocket');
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
        if(jobs.update(sim,camera)){sound.play('clear');ui.refresh();}
        ui.updateGrip(Boolean(sim.grapple));
        get('aim').classList.toggle('hit',hit>0);
        get('ready').style.transform='scaleX('+Math.max(0,1-waits[state.tool]/cycle(state.tool))+')';
        ui.cooldowns(waits,cycle);
        const degrees=((-state.yaw*180/Math.PI)%360+360)%360;
        get('tape').style.transform='translateX('+(-405-degrees*2)+'px)';
        if(sim.damage!==score){
            score=sim.damage;
            get('score').textContent=score>0&&sim.percentage<.1?'<0.1%':(Math.floor(sim.percentage*10)/10).toFixed(1)+'%';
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
            if(sim.grapple)input.aim=camera.getWorldDirection(v());
            while(delay>=step){advance(input);delay-=step;}
            const gait=sim.grounded?Math.hypot(input.x,input.z)/5.5:0;
            walk+=dt*gait*10;
            shake*=Math.exp(-dt*7);
            const tremor=motion?shake*.025:0;
            sound.update(fleet.actors,sim.eye,gait,input.jump&&!sim.grounded,state.slow);
            camera.position.lerpVectors(lastEye,sim.eye,delay/step);
            if(motion)camera.position.y+=Math.sin(walk)*gait*.029;
            camera.rotation.set(state.pitch+tremor*Math.sin(ms*.08),state.yaw+tremor*Math.cos(ms*.048),tremor*.36,'YXZ');
            for(let i=0;i<waits.length;i++)waits[i]=Math.max(0,waits[i]-dt);
            hit-=dt;
            if(waits[state.tool]===0&&(state.tap||(state.fire&&state.tool!==2&&state.tool!==7)))fire();
            state.tap=false;
            sim.draw();
            guns.update(dt,motion?gait:0,Math.tanh(state.dx*.027),Math.tanh(state.dy*.027));
            state.dx=state.dy=0;
            if(sim.grapple){
                fx.tracer(muzzle(),sim.grapple,'pulse');
                shadowTime=1;
            }
            details.update(dt);
            special.draw(dt,muzzle(),camera.getWorldDirection(v()));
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
