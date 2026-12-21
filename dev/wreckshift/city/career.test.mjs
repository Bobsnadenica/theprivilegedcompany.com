import test from 'node:test';
import assert from 'node:assert/strict';
import {district} from './district.js';
import {career,contract,jobs,readStars,unlocked} from './career.js';

test('a fresh save starts downtown and neither bad links nor corrupted saves bypass locks',()=>{
    for(const id of ['','0','2','NaN','-1','1.5','99']){
        assert.equal(career(new URLSearchParams('district='+id),[0,0,0,0]).level,0);
    }
    assert.equal(unlocked([1,0,3,0]),1);
});

test('casual demolition never awards career stars',()=>{
    const run=career(new URLSearchParams('mode=free'),[0,0,0,0]);
    const mission=contract(run,district());
    for(const s of mission.targets)s.lost=s.parts.length;
    assert.equal(mission.update(100).earned,0);
    assert.deepEqual(run.stars,[0,0,0,0]);
});

test('completing each contract unlocks exactly one new district and preserves best stars',t=>{
    const data=new Map();
    const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
        getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)
    }});
    t.after(()=>{
        if(original)Object.defineProperty(globalThis,'localStorage',original);
        else delete globalThis.localStorage;
    });
    for(const level of [0,1,2,3]){
        const run=career(new URLSearchParams());
        assert.equal(run.level,level);
        const city=district(level),m=contract(run,city);
        assert.equal(m.targets.length,level===0?2:3);
        for(const s of m.targets){s.fallen=!s.crane;s.lost=1;}
        assert.equal(m.update(80).earned,0);
        for(const s of m.targets){s.fallen=true;s.lost=s.parts.length;}
        if(m.job.quota)assert.equal(m.update(m.job.quota-.1).earned,0);
        assert.ok(m.update(jobs[level].quota).reward);
        assert.equal(readStars()[level],1);
        assert.equal(m.update(m.job.extra).earned,2);
        assert.equal(m.update(100).earned,3);
        assert.equal(m.update(100).improved,false);
        assert.equal(unlocked(readStars()),Math.min(3,level+1));
        assert.equal(contract(run,city).update(m.job.quota).reward,false);
        assert.equal(readStars()[level],3);
    }
    assert.deepEqual(readStars(),[3,3,3,3]);
});
