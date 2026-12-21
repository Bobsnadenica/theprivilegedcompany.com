import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {district} from './district.js';
import {traffic} from './traffic.js';
import {detach} from './support.js';
import {initialize,simulation} from './simulation.js';

await initialize();
const v=(x,y,z)=>new T.Vector3(x,y,z);

function setup(t,withTraffic=false){
    const city=district(),scene=new T.Scene(),fleet=withTraffic?traffic(scene):null,events=[];
    // Stub just the instance buffers. Rapier, the controller and geometry are real.
    const mesh={instanceMatrix:{},instanceColor:{},setColorAt(){},setMatrixAt(_,m){
        assert.ok(m.elements.every(Number.isFinite));
    }};
    for(const b of city.blocks)b.mesh=mesh;
    const sim=simulation(scene,city,fleet?.actors||[],(kind,p)=>events.push({kind,p}));
    t.after(()=>sim.dispose());
    function tick(n,x=0,z=0,jump=false){
        for(let i=0;i<n;i++){
            fleet?.update(1/60,sim.eye,sim.blocked);
            sim.step({x,z,jump});
            if(i%4===0)sim.draw();
        }
        assert.ok(sim.eye.toArray().every(Number.isFinite));
    }
    return {sim,city,tick,fleet,events};
}

test('entire district starts supported, including street fixtures and roof signs',()=>{
    const city=district(),buildings=city.structures.filter(s=>s.kind==='building');
    assert.equal(buildings.length,16);
    assert.equal(buildings.flatMap(b=>b.floors).length,107);
    for(const s of city.structures){
        if(s.kind!=='ground')detach(s,()=>true,b=>assert.fail('Floating '+b.m+' at '+b.x+', '+b.y+', '+b.z));
        if(s.kind==='building')for(const floor of s.floors)assert.equal(floor.columns.length,8);
    }
    for(const b of city.blocks)assert.ok(b.w>0&&b.d>0&&b.h>0);
});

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
    const {sim,fleet,events,tick}=setup(t,true);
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
    tick(54);
    assert.ok(!car.mesh.visible&&events.some(e=>e.kind==='fuel'));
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
