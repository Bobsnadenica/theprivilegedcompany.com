import test from 'node:test';
import assert from 'node:assert/strict';
import {definitions} from '../aurelia/art.js';
import {catalog,faces,symbols} from '../aurelia/catalog.js';
import {prizes,pool,lookup,payout,arrange,evaluate,matches,buy,reveal,fresh,uniform} from '../aurelia/engine.js';

test('every draw matches the documented ranges, returns and net probabilities',()=>{
  const counts=Array(8).fill(0);
  let cost=0,returned=0,profit=0,positive=0;
  const cuts=[36000,71000,88000,96000,99000,99900,99999,100000];
  assert.equal(pool,100000);
  for(let n=0;n<pool;n++){
    const tier=lookup(n);
    assert.equal(tier,cuts.findIndex(end=>n<end));
    counts[tier]++;
    const paid=payout(10,tier);
    cost+=10;returned+=paid;
    profit+=Number(paid>10);positive+=Number(paid>0);
  }
  assert.deepEqual(counts,[36000,35000,17000,8000,3000,900,99,1]);
  assert.equal(returned/cost,.95);
  assert.equal(profit,12000);
  assert.equal(positive,64000);
  assert.throws(()=>lookup(pool));
  assert.throws(()=>lookup(-1));
  assert.throws(()=>lookup(1.5));
});

test('each card size and tier always pays exactly its advertised match, with no second match',()=>{
  const sizes=new Set(catalog.map(g=>g.size));
  assert.equal(catalog.length,16);
  assert.equal(new Set(catalog.map(g=>g.id)).size,16);
  let seed=127;
  const rng=n=>((seed=(1664525*seed+1013904223)>>>0)%n);
  for(const size of sizes)for(const tier of prizes.keys())for(let i=0;i<500;i++){
    const cells=arrange(tier,size,rng);
    assert.equal(cells.length,size);
    assert.equal(evaluate(cells),tier);
    for(let id=1;id<=7;id++){
      const count=cells.filter(x=>x===id).length;
      if(id===tier)assert.equal(count,matches(id,size));
      else assert.ok(count<3);
    }
  }
});

test('one debit, one settlement, all ticket prices and tiers including the jackpot',()=>{
  for(const game of catalog){
    let draw=0;
    for(const [tier,prize] of prizes.entries()){
      const s=fresh();
      let round=buy(s,game,n=>n===pool?draw:0);
      assert.equal(round.balance,s.balance-game.price);
      assert.equal(buy(round,game),round);
      assert.equal(reveal(round,game,-1),round);
      assert.equal(reveal(round,game,game.size),round);
      for(let i=game.size-1;i>=0;i--){
        round=reveal(round,game,i);
        assert.equal(reveal(round,game,i),round);
        if(i>0)assert.equal(round.balance,s.balance-game.price);
      }
      const paid=game.price*[0,.5,1,2,5,20,100,1600][tier];
      assert.ok(Number.isInteger(paid));
      assert.equal(round.balance,s.balance-game.price+paid);
      assert.equal(round.played,1);
      assert.equal(round.history[0].draw,draw);
      assert.equal(round.history[0].paid,paid);
      assert.equal(round.ticket,null);
      draw+=prize.weight;
    }
  }
});
test('session totals reconcile, no overdraft, bounded history, invalid range rejection',()=>{
  assert.throws(()=>uniform(0));
  const game=catalog[0];
  let s=fresh();
  for(let i=0;i<1000;i++){
    s=buy(s,game,()=>0);
    for(let j=0;j<game.size;j++)s=reveal(s,game,j);
  }
  assert.equal(s.balance,0);
  assert.equal(s.spent,10000);
  assert.equal(s.history.length,30);
  assert.equal(s.played,1000);
  assert.equal(buy(s,game),s);
});

test('every design has seven distinct illustrated, translated symbols',()=>{
  const svg=definitions();
  for(const game of catalog){
    const ids=faces(game);
    assert.equal(ids.length,8);
    assert.equal(new Set(ids).size,8);
    assert.equal(ids[7],'seven');
    for(const id of ids.slice(1)){
      assert.ok(svg.includes('id="art-'+id+'"'));
      assert.ok(symbols[id][0]&&symbols[id][1]);
    }
  }
});
