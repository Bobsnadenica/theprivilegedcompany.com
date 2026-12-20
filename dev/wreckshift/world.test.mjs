// Run node --test dev/wreckshift/world.test.mjs from the repository root.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World, index, coords} from './world.js';
import {harbor} from './harbor.js';
import {foundry,highrise} from './islands.js';
import {surface} from './scene.js';

for(const build of [harbor,foundry,highrise]){
    test(build.name+' starts connected and can be completely destroyed',()=>{
        const world=new World(build);
        assert.equal(world.damage,0);
        assert.ok(world.total>9000);
        assert.equal(world.unsupported().length,0);
        assert.deepEqual(world.rgb,new World(build).rgb);
        const initial=world.cells.length;
        const {lost,fuel}=world.blast(0,0,0,100,true);
        assert.equal(lost.length,initial);
        assert.ok(fuel.length>=3);
        assert.equal(world.remaining,0);
        assert.equal(world.damage,100);
        assert.equal(world.trace({x:0,y:100,z:0},{x:0,y:-1,z:0}),null);
        assert.equal(world.blast(0,0,0,40).lost.length,0);
        assert.equal(world.damage,100);
    });
}

test('removing the last pier disconnects a bridge as a single piece',()=>{
    const world=new World(({box})=>{
        box(-6,-5,0,1,7,1,0xffffff);
        box(6,-5,0,1,7,1,0xffffff);
        box(-6,2,0,13,1,1,0xffbb33);
    });
    world.blast(-6,1,0,.7,true);
    assert.deepEqual(world.unsupported(),[]);
    world.blast(6,1,0,.7,true);
    const groups=world.unsupported();
    assert.equal(groups.length,1);
    assert.equal(groups[0].length,13);
    for(const i of groups[0])world.remove(i);
    assert.equal(world.unsupported().length,0);
    assert.ok(world.damage>=60&&world.damage<100);
});

test('picking sees through an opened hole and chunk seams update on both sides',()=>{
    const world=new World(({put})=>{
        put(0,0,0,0xffaa11);
        put(0,0,-8,0x443399);
        put(-1,0,0,0xeeeeee);
    });
    const origin={x:0,y:0,z:100},dir={x:0,y:0,z:-1};
    assert.equal(world.trace(origin,dir).z,0);
    const before=surface(world,world.cells);
    assert.equal(before.index.count,16*6);
    before.dispose();
    world.dirty.clear();
    world.blast(0,0,0,.7,true);
    assert.ok(world.dirty.size>=4);
    assert.equal(world.trace(origin,dir).z,-8);
    assert.equal(world.trace({x:50,y:0,z:0},dir),null);
    assert.deepEqual(coords(index(-48,62,47)),[-48,62,47]);
});

test('submerged foundations and earth can break without affecting the score',()=>{
    const world=new World(({box,put})=>{
        box(0,-5,0,1,3,1,0xaaaaaa);
        box(0,-2,0,1,3,1,0x224466,'earth');
        put(0,1,0,0xffee00,'metal');
    });
    assert.equal(world.total,1);
    world.blast(0,1,0,1,true);
    assert.equal(world.damage,100);
    assert.equal(world.blast(0,0,0,20,true).lost.length,5);
    assert.equal(world.remaining,0);
});

test('fuel ignites only once and can reach a neighbouring drum',()=>{
    const world=new World(({barrel})=>{barrel(0,0,0);barrel(7,0,0);});
    const {fuel}=world.blast(0,1,1,2.8);
    assert.deepEqual(fuel,[[0,1,0]]);
    assert.deepEqual(world.blast(...fuel[0],8.5).fuel,[[7,1,0]]);
    assert.equal(world.blast(7,1,0,8.5).fuel.length,0);
});
