// All amounts are hundredths of one play credit. No currency or cash value.
export const start = 10000;
export const pool = 100000;
export const prizes = [
  // weight, payout in halves of ticket price
  [36000,0], [35000,1], [17000,2], [8000,4], [3000,10], [900,40], [99,200], [1,3200]
].map(([weight, halves])=>({weight,halves}));

export function uniform(n) {
  if(!Number.isInteger(n) || n<1 || n>2**32) throw RangeError('Bad range');
  const limit = 2**32 - (2**32 % n);
  const x = new Uint32Array(1);
  do { crypto.getRandomValues(x); } while(x[0]>=limit);
  return x[0]%n;
}
export function lookup(draw){
  if(!Number.isInteger(draw) || draw<0 || draw>=pool) throw RangeError('Bad draw');
  for(const [tier,p] of prizes.entries()){
    if(draw<p.weight) return tier;
    draw-=p.weight;
  }
  throw Error('Incomplete prize table');
}
export function payout(price,tier){ return price*prizes[tier].halves/2; }
export function matches(tier,size){
  if(!tier)return 0;
  if(tier===7)return size;
  return Math.min([0,3,3,3,4,4,5][tier],size-1);
}
function shuffle(a,rng){
  for(let i=a.length-1;i>0;i--){
    const j=rng(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
// Draw a prize first. Each other symbol may occur twice at most.
// The arrangement cannot add another prize or change the ticket value.
export function arrange(tier,size,rng=uniform){
  if(!Number.isInteger(size)||size<6||size>10)throw RangeError('Bad size');
  const count=matches(tier,size);
  const fill=prizes.flatMap((_,i)=>i&&i!==tier?[i,i]:[]);
  return shuffle([...Array(count).fill(tier),...shuffle(fill,rng).slice(0,size-count)],rng);
}
export function evaluate(cells){
  const found=prizes.findIndex((_,i)=>i && cells.filter(x=>x===i).length>=3);
  return Math.max(0,found);
}
export function fresh(){return {balance:start,played:0,spent:0,paid:0,profits:0,history:[],ticket:null};}
export function buy(state,game,rng=uniform){
  if(state.ticket || game.price>state.balance) return state;
  const draw=rng(pool);
  const cells=arrange(lookup(draw),game.size,rng);
  return {...state,balance:state.balance-game.price,ticket:{id:game.id,draw,cells,open:[]}};
}
export function reveal(state,game,index){
  const ticket=state.ticket;
  if(!ticket||game.id!==ticket.id||!Number.isInteger(index)||index<0||index>=game.size||ticket.open.includes(index))return state;
  const open=[...ticket.open,index];
  if(open.length<game.size)return {...state,ticket:{...ticket,open}};
  const tier=evaluate(ticket.cells);
  if(tier!==lookup(ticket.draw))throw Error('Inconsistent ticket');
  const paid=payout(game.price,tier);
  const row={...ticket,price:game.price,paid,tier,number:state.played+1};
  return {balance:state.balance+paid,played:row.number,spent:state.spent+game.price,
    profits:state.profits+Number(paid>game.price),paid:state.paid+paid,
    history:[row,...state.history.slice(0,29)],ticket:null};
}
