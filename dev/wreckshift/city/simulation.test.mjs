import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {district} from './district.js';
import {traffic} from './traffic.js';
import {detach} from './support.js';
import {initialize,simulation} from './simulation.js';

await initialize();
const v=(x,y,z)=>new T.Vector3(x,y,z);

function setup(t,{trafficEnabled=false,level=0}={}){
    const city=district(level),scene=new T.Scene(),fleet=trafficEnabled?traffic(scene):null,events=[];
    // Stub just the instance buffers. Rapier, the controller and geometry are real.
    const mesh={instanceMatrix:{},instanceColor:{},setColorAt(){},setMatrixAt(_,m){
        assert.ok(m.elements.every(Number.isFinite));
    }};
    for(const b of city.blocks)b.mesh=mesh;
    const sim=simulation(scene,city,fleet?.actors||[],(kind,p)=>events.push({kind,p}));
    t.after(()=>sim.dispose());
    function tick(n,x=0,z=0,jump=false,aim=null){
        for(let i=0;i<n;i++){
            fleet?.update(1/60,sim.eye,sim.blocked);
            sim.step({x,z,jump,aim});
            if(i%4===0)sim.draw();
        }
        assert.ok(sim.eye.toArray().every(Number.isFinite));
    }
    return {sim,city,tick,fleet,events};
}

for(const [level,totalStoreys] of [145,145,178,200].entries()){
    test('district '+level+' starts fully supported and fits the sign atlas',()=>{
        const city=district(level),buildings=city.structures.filter(s=>s.kind==='building');
        assert.equal(buildings.length,16);
        assert.equal(new Set(buildings.map(b=>b.name)).size,16);
        assert.equal(buildings.flatMap(b=>b.floors).length,totalStoreys);
        const signs=new Set(city.blocks.map(b=>b.sign).filter(Boolean));
        assert.ok(signs.size<=128);
        for(const s of city.structures){
            if(s.kind!=='ground')detach(s,()=>true,b=>assert.fail('Floating '+b.m+' at '+b.x+', '+b.y+', '+b.z));
            if(s.kind==='building'){
                assert.equal(s.storeys,s.floors.length);
                for(const floor of s.floors)assert.equal(floor.columns.length,8);
            }
        }
        for(const b of city.blocks)assert.ok(b.w>0&&b.d>0&&b.h>0);
    });
}

test('walk through the south shop entrance, climb the stairs, respawn and fly',t=>{
    const {sim,tick}=setup(t);
    tick(90,0,-5);
    tick(204,5);tick(15);
    tick(96,0,-5);tick(15);
    assert.ok(sim.eye.z<23&&sim.eye.y<2);
    tick(55,-5);tick(15);
    tick(132,0,-5);
    assert.ok(sim.eye.y>6&&sim.eye.z<14);
    sim.respawn();tick(30);
    assert.ok(sim.grounded&&sim.eye.distanceTo(v(1,1.668,37))<.1);
    tick(70,0,0,true);
    assert.ok(!sim.grounded&&sim.eye.y>10);
});

test('glass breaks locally, then a fuel chain undermines the tower and its decks hit the street',t=>{
    const {sim,city,tick,events}=setup(t);
    const tower=city.structures.find(s=>s.cx===16&&s.cz===16&&s.kind==='building');
    const pane=tower.parts.find(b=>b.floor===3&&b.m==='glass');
    sim.explode(v(pane.x,pane.y,pane.z),.75,'shot');
    assert.ok(pane.gone&&sim.count>0&&sim.percentage<.5);
    assert.equal(sim.towers,0);
    sim.explode(v(8,1,16),8.65);
    tick(18);
    assert.ok(events.some(e=>e.kind==='fuel'));
    assert.equal(sim.towers,1);
    assert.ok(!events.some(e=>e.kind==='crash'));
    assert.ok(sim.blocked(8,.15,16));
    tick(330);
    assert.ok(events.some(e=>e.kind==='crash'));
    assert.ok(events.some(e=>e.kind==='impact'));
    assert.ok(sim.rubble>0&&sim.rubble<=186);
    assert.ok(sim.percentage>5&&sim.percentage<15);
});

test('vehicles move, can be hit and become physical wreckage before detonation',t=>{
    const {sim,fleet,events,tick}=setup(t,{trafficEnabled:true});
    const car=fleet.actors.find(a=>a.type==='car'&&a.speed>0);
    const p=car.mesh.position.clone();
    tick(12);
    assert.ok(p.distanceTo(car.mesh.position)>.1);
    const pos=car.mesh.position.clone();
    assert.equal(sim.cast(pos.clone().add(v(0,4,0)),v(0,-1,0),6).item.actor,car);
    sim.explode(pos,3);
    assert.ok(!car.active&&car.mesh.visible);
    tick(8);
    assert.ok(car.mesh.position.y>pos.y);
    tick(110);
    assert.ok(!car.mesh.visible&&events.some(e=>e.kind==='fuel'));
});

test('all three dock cranes can topple without crediting a tower collapse',t=>{
    const {sim,city,tick,events}=setup(t,{level:1});
    const cranes=city.structures.filter(s=>s.crane);
    assert.equal(cranes.length,3);
    for(const crane of cranes){
        const post=crane.floors[0].columns[0];
        sim.explode(v(post.x,post.y,post.z),2.1);
        assert.ok(crane.fallen);
    }
    assert.equal(events.filter(e=>e.kind==='collapse').length,3);
    tick(300);
    assert.equal(events.filter(e=>e.kind==='crash').length,3);
    assert.equal(sim.towers,0);
    assert.equal(sim.percentage,0);
});

for(const car of [true,false]){
    test('gravity tool pulls '+(car?'a taxi':'a loose fixture')+' across the street and smashes the opposite shop',t=>{
        const {sim,city,tick,events,fleet}=setup(t,{trafficEnabled:car});
        const works=city.structures.find(s=>s.name==='WORKS');
        const source=car?fleet.actors[0].mesh.position:v(7.59,2.52,40);
        const pickup=source.clone().sub(sim.eye).normalize();
        const item=sim.cast(sim.eye,pickup).item;
        if(car)assert.equal(item.actor,fleet.actors[0]);
        else assert.equal(item.s.name,'CAFE');
        assert.ok(sim.grip(pickup));
        assert.ok(car ? !item.actor.active : item.gone);
        const aim=v(-10,6,40).sub(sim.eye).normalize();
        tick(80,0,0,false,aim);
        assert.ok(sim.grapple.x<0&&sim.grapple.y>3);
        assert.ok(!works.lost);
        assert.ok(sim.grip(aim));
        assert.equal(sim.grapple,null);
        // Impact must happen well before a thrown vehicle's automatic fuse.
        tick(45,0,0,false,aim);
        assert.ok(works.lost>0);
        assert.ok(events.some(e=>e.kind===(car?'fuel':'impact')));
    });
}

test('boost reaches above even the tallest financial district antenna',t=>{
    const {sim,city,tick}=setup(t,{level:3});
    const highest=city.blocks.reduce((h,b)=>Math.max(h,b.y+b.h*.5),0);
    assert.ok(highest>125);
    tick(480,0,0,true);
    assert.ok(!sim.grounded&&sim.eye.y>highest);
});

test('all sixteen buildings can come down, including the last one, with bounded rubble',t=>{
    const {sim,city,tick}=setup(t);
    for(const s of city.structures.filter(s=>s.kind==='building')){
        sim.explode(v(s.cx,2,s.cz),11.2,'pulse');
        tick(5);
    }
    tick(80);
    assert.equal(sim.towers,16);
    assert.equal(sim.percentage,100);
    assert.ok(sim.rubble>0&&sim.rubble<=186);
});

test('cutting a channel changes ray hits inside the channel but leaves its edges solid',t=>{
    const {sim,tick}=setup(t);
    const down=x=>sim.cast(v(x,8,1),v(0,-1,0));
    tick(2);
    const street=down(1);
    assert.equal(street.item.role,'ground');
    sim.perforate([street],'cutter');
    tick(2);
    assert.ok(sim.cutBoxes>0);
    assert.ok(down(1.2).p.y<-.6);
    assert.ok(Math.abs(down(1.85).p.y)<.01);
    sim.explode(street.p,4,'rocket');
    tick(2);
    assert.equal(sim.cutBoxes,0);
});

function damageColumns(city,sim,indices){
    const tower=city.structures.find(s=>s.name==='ORBIT');
    for(const i of indices){
        const {x,y,z}=tower.floors[0].columns[i];
        sim.explode(v(x,y,z),1.25,'impact');
    }
    return tower;
}

test('evenly distributed support damage leaves the tower standing',t=>{
    const {sim,city,tick,events}=setup(t);
    const tower=damageColumns(city,sim,[0,4,5]);
    tick(130);
    assert.equal(tower.floors[0].columns.filter(b=>!b.gone).length,5);
    assert.ok(!tower.fallen);
    assert.ok(!events.some(e=>e.kind==='stress'));
});

test('a corner overload cracks a pier, then the tower splits and its sections break on impact',t=>{
    const {sim,city,tick,events}=setup(t);
    const tower=damageColumns(city,sim,[0,1,3]);
    assert.ok(events.some(e=>e.kind==='stress'));
    tick(20);
    assert.ok(!tower.fallen);
    tick(60);
    assert.ok(tower.fallen);
    let peak=0;
    for(let i=0;i<60;i++){
        tick(4);
        peak=Math.max(peak,sim.sections);
    }
    assert.ok(peak>1&&peak<=48);
    assert.ok(events.some(e=>e.kind==='crash'));
    assert.ok(events.some(e=>e.kind==='impact'));
    assert.ok(sim.rubble>0&&sim.rubble<=186);
});
