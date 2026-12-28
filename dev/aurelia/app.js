import {catalog,groups,faces,symbols} from './catalog.js';
import {definitions,art,panorama} from './art.js';
import {pool,prizes,payout,matches,fresh,buy,reveal,evaluate,lookup} from './engine.js';
import {scratch} from './scratch.js';

const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const modal=$('dialog'), main=$('main');
const read=k=>{try{return sessionStorage.getItem('aurelia.'+k);}catch{return null;}};
const save=(k,v)=>{try{sessionStorage.setItem('aurelia.'+k,v);}catch{ /* Tab memory only */ }};
let lang=(new URLSearchParams(location.search).get('lang')||read('lang')||navigator.language.slice(0,2))==='bg'?'bg':'en';
const t=(a,b)=>lang==='bg'?b:a;
const money=x=>(x/100).toLocaleString(t('en-GB','bg-BG'),{minimumFractionDigits:2,maximumFractionDigits:2});
const signed=x=>(x>0?'+':'')+money(x);
const find=id=>catalog.find(g=>g.id===id);
const store=()=>save('game1',JSON.stringify(state));
function load(){
  try{
    const s=JSON.parse(read('game1'));
    if(!s||!Array.isArray(s.history)||![s.balance,s.spent,s.paid,s.profits,s.played].every(x=>Number.isSafeInteger(x)&&x>=0))return fresh();
    for(const row of [...s.history,...(s.ticket?[s.ticket]:[])]){
      const game=find(row.id);
      if(!game||row.cells.length!==game.size||!row.cells.every(n=>Number.isInteger(n)&&n>=1&&n<=7)||
        evaluate(row.cells)!==lookup(row.draw)||!Array.isArray(row.open)||new Set(row.open).size!==row.open.length||
        !row.open.every(i=>Number.isInteger(i)&&i>=0&&i<game.size))return fresh();
    }
    return s;
  }catch{return fresh();}
}
let state=load(), game, result=null, timer, audio, lastSound=0;
let sound=read('sound')==='on',auto=read('auto')==='on';
const paths={
  back:'M19 12H5m7-7-7 7 7 7',
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2',
  muted:'M11 4L5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
  sound:'M11 4L5 9H2v6h3l6 5ZM15 8q5 4 0 8m3-11q8 7 0 14',
  info:'M12 11v5m0-9v.4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  close:'M6 6l12 12M18 6L6 18',arrow:'M4 12h16m-6-6 6 6-6 6',
  wallet:'M20 9V7H5a2 2 0 0 1 0-4h13v4M3 5v14q0 2 2 2h15v-5M22 10h-5a3 3 0 0 0 0 6h5z'
};
const icon=id=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`;
const coin='<span aria-hidden="true" class="coin"></span>';
const amount=x=>coin+money(x);
const tool=(id,label,pic=id)=>`<button class="tool" data-act="${id}" title="${label}" aria-label="${label}">${icon(pic)}</button>`;
const face=tier=>faces(game||catalog[0])[tier];
const label=tier=>t(...symbols[face(tier)]);
const symbol=i=>art(face(i));
const multiplier=halves=>(halves/2).toLocaleString(t('en','bg'),{useGrouping:false})+'×';
const balance=()=>`<span class="balance">${amount(state.balance)}</span>`;
function enableAudio(){
  if(!sound||!window.AudioContext)return;
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume();}catch{audio=null;}
}
// Short synthesized foil and coin effects only.
function effect(type){
  if(!audio||!sound)return;
  const now=audio.currentTime;
  if(type==='rub'&&now-lastSound<.065)return;
  lastSound=now;
  const gain=audio.createGain();
  gain.connect(audio.destination);
  gain.gain.setValueAtTime(.035,now);
  gain.gain.exponentialRampToValueAtTime(.0001,now+(type==='win'?.65:.12));
  if(type==='rub'){
    const noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.06),audio.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()-.5;
    const source=audio.createBufferSource();
    source.buffer=noise;source.connect(gain);source.start();return;
  }
  for(const f of type==='win'?[1320,1983,3030]:[810]){
    const osc=audio.createOscillator();osc.frequency.value=f;
    osc.connect(gain);osc.start(now);osc.stop(now+.7);
  }
}
function header(){
  document.documentElement.lang=lang;
  document.title=`${game?.[lang]||t('Scratch cards','Скреч карти')} · Aurelia`;
  $('header').innerHTML=`<div class="top">
    <a class="brand" href="#lobby" aria-label="Aurelia"><img width="40" height="40" src="mark.svg" alt="">Aurelia</a>
    <div class="tools">
      <button class="wallet" data-act="history"><small>${t('Play credits','Демо кредити')}</small>${balance()}</button>
      ${tool('history',t('Session history','История на сесията'))}
      ${tool('sound',sound?t('Mute','Изключи звука'):t('Enable sound','Включи звука'),sound?'sound':'muted')}
      <button class="tool" data-act="lang" aria-label="${t('Български','English')}">${t('BG','EN')}</button>
    </div>
  </div>`;
  $('footer').innerHTML=`<a href="../index.html?lang=${lang}">${icon('back')} ${t('Projects','Проекти')}</a>
    <span>${t('Demo only · No real money or prizes','Демо · Без истински пари или награди')}</span>
    <button data-act="info">${t('Rules & odds','Правила и шансове')}</button>`;
}
const rule=()=>t('Match 3 or more identical symbols anywhere.','Открий поне 3 еднакви символа на билета.');
const style=g=>`--light:${g.palette[0]};--base:${g.palette[1]};--dark:${g.palette[2]}`;
function ticket(g,cells){
  const count=g.size;
  const foil=Array.from({length:count},(_,i)=>cells?
    `<button type="button" class="cell" aria-label="${t('Scratch spot','Изтрий поле')} ${i+1}">${symbol(cells[i])}<canvas width="200" height="200"></canvas></button>`:
    '<span class="cell dummy"></span>').join('');
  return `<span class="ticket ${g.layout}" style="${style(g)}">
    ${panorama(g)}
    <span class="border"></span><span class="print">A U R E L I A</span>
    <span class="emblem">${art(g.id)}</span>
    <span class="name">${g[lang]}</span>
    <span class="board">${foil}</span>
    <span class="filigree">✦</span>
  </span>`;
}
function lobby(){
  return `<div class="intro">
    <h1>${t('Scratch cards','Скреч карти')}</h1>
    <p>${t('Pick a ticket and match three symbols. Play credits only.','Избери билет и открий три еднакви символа. Само с демо кредити.')}</p>
    <button data-act="info">${icon('info')} ${t('How to play & odds','Как се играе и какви са шансовете')}</button>
  </div>
  ${state.ticket?`<a class="resume" href="#${state.ticket.id}">${t('Resume','Продължи')} · ${find(state.ticket.id)[lang]} ${icon('arrow')}</a>`:''}
  ${groups.map((titles,i)=>`<section class="collection">
    <h2>${titles[lang==='bg'?1:0]}</h2>
    <div class="gallery">${catalog.slice(4*i,4*i+4).map(g=>`<a href="#${g.id}" class="item" aria-label="${g[lang]} · ${money(g.price)} ${t('play credits','демо кредита')}" style="${style(g)}">
      ${ticket(g)}
      <span class="stub">${amount(g.price)} ${icon('arrow')}</span>
    </a>`).join('')}</div>
  </section>`).join('')}`;
}
const back=()=>`<a href="#lobby" class="back">${icon('back')} ${t('All cards','Всички карти')}</a>`;
function play(){
  const pending=state.ticket;
  if(pending&&pending.id!==game.id){
    return `<section class="waiting">${back()}<h1>${t('One ticket is still open','Имаш незавършен билет')}</h1>
      <p>${t('Finish it before starting another.','Завърши го, преди да вземеш друг.')}</p>
      <a class="primary" href="#${pending.id}">${t('Resume','Продължи')} · ${find(pending.id)[lang]}</a></section>`;
  }
  return `<section class="play" style="${style(game)}">
    <div class="toolbar">${back()}<button data-act="info">${icon('info')} ${t('Prizes & odds','Печалби и шансове')}</button></div>
    <h1 class="sr">${game[lang]}</h1>
    <div class="table">${ticket(game,pending?.cells||result?.cells)}<span id="coin" hidden></span><div class="flecks" aria-hidden="true"></div></div>
    <div id="status" role="status"></div>
    <div class="controls"></div>
  </section>`;
}
function dock(){
  const active=state.ticket;
  const broke=state.balance<game.price;
  const action=active?'reveal':broke?'history':'buy';
  const text=active?t('Reveal all','Изтрий всичко'):broke?t('Low balance · Session','Нисък баланс · Сесия'):
    (result?t('New ticket','Нов билет'):t('Get ticket','Вземи билет'))+' '+amount(game.price);
  $('.controls').innerHTML=`<button class="primary" data-act="${action}">${text}</button>
    <button class="auto" data-act="auto" aria-pressed="${auto}" title="${t('Automatically reveal this ticket only','Автоматично изтриване само на този билет')}"><span></span>${t('Auto reveal','Автоизтриване')}</button>`;
  announce();
}
function announce(){
  let text;
  if(result){
    const net=result.paid-result.price;
    const title=net>0?t('Profit','Печалба'):net===0?t('Break even','На нула'):net===-result.price?t('No match','Без съвпадение'):t('Partial return','Частично връщане');
    text=`<strong class="${net>0?'plus':''}">${title} · ${signed(net)}</strong><small>${t('Cost','Цена')} ${money(result.price)} · ${t('Paid back','Върнати')} ${money(result.paid)}${result.tier?' · '+matches(result.tier,game.size)+' × '+label(result.tier):''}</small>`;
  }else if(state.ticket){
    text=`<strong>${t('Scratch or tap the gold','Изтрий или докосни поле')} · ${state.ticket.open.length}/${game.size}</strong><small>${rule()}</small>`;
  }else{
    text=`<strong>${rule()}</strong><small>${t('Demo ticket · No cash value','Демо билет · Без парична стойност')}</small>`;
  }
  $('#status').innerHTML=text;
}
function paintCell(i,round){
  const el=$('.board').children[i];
  el.classList.add('open');
  el.setAttribute('aria-label',(i+1)+' · '+label(round.cells[i]));
  el.setAttribute('aria-disabled','true');
}
function showResult(animate){
  const board=$('.board');
  board.dataset.locked='true';
  $('#coin').hidden=true;
  result.cells.forEach((v,i)=>{
    paintCell(i,result);
    if(v===result.tier)board.children[i].classList.add('match');
  });
  if(animate&&result.paid>result.price){
    effect('win');
    if(!reduced.matches)burst($('.table'),45,true);
  }
}
function burst(el,count,big){
  const box=el.getBoundingClientRect(),table=$('.table').getBoundingClientRect();
  const holder=$('.flecks');
  for(let i=0;i<count;i++){
    const bit=document.createElement('i');
    bit.style.left=box.x-table.x+box.width*(big?Math.random():.5)+'px';
    bit.style.top=box.y-table.y+box.height*(big?.67:.5)+'px';
    holder.append(bit);
    const x=(Math.random()-.5)*(big?320:100), y=-Math.random()*(big?410:65);
    bit.animate([{transform:'scale(0)'},{transform:`translate(${x*.6}px,${y}px) rotate(170deg)`,opacity:1,offset:.46},{transform:`translate(${x}px,${big?180:60}px) rotate(420deg)`,opacity:0}],{duration:(big?920:370)+Math.random()*240,easing:'ease-out'}).onfinish=()=>bit.remove();
  }
}
function uncover(i){
  if(!state.ticket||state.ticket.open.includes(i))return;
  const round=state.ticket;
  state=reveal(state,game,i);
  store();
  paintCell(i,round);
  effect('rub');
  if(!reduced.matches)burst($('.board').children[i],9,false);
  if(!state.ticket){
    const fromButton=document.activeElement===$('.controls .primary');
    clearTimeout(timer);
    result=state.history[0];
    $('.balance').outerHTML=balance();
    showResult(true);dock();
    if(fromButton)document.querySelector('.controls .primary').focus({preventScroll:true});
  }else announce();
}
function all(){
  clearTimeout(timer);
  if(!state.ticket||!$('.board')||modal.open)return;
  const next=state.ticket.cells.findIndex((_,i)=>!state.ticket.open.includes(i));
  uncover(next);
  if(state.ticket)timer=setTimeout(all,reduced.matches?0:120);
}
function render(){
  clearTimeout(timer);
  header();
  main.innerHTML=game?play():lobby();
  document.body.classList.toggle('playing',!!game);
  document.body.style.setProperty('--glow',game?game.palette[1]:'#0d5945');
  if(!game||!$('.controls'))return;
  dock();
  if(state.ticket){
    state.ticket.open.forEach(i=>paintCell(i,state.ticket));
    scratch($('.board'),state.ticket.open,uncover,enableAudio);
    if(auto)timer=setTimeout(all,reduced.matches?0:510);
  }else if(result)showResult(false);
}
function odds(){
  const example=game||catalog[0];
  const rows=prizes.map(({weight,halves},i)=>{
    return `<tr><th scope="row">${i?symbol(i):'—'} ${label(i)}${i?' × '+matches(i,example.size):''}</th>
      <td>${multiplier(halves)}</td><td>${money(payout(example.price,i))}</td><td>${(weight/1000).toLocaleString(t('en','bg'),{maximumFractionDigits:3})}%</td></tr>`;
  }).join('');
  const sum=test=>prizes.filter(test).reduce((a,p)=>a+p.weight,0)*100/pool;
  const rtp=prizes.reduce((a,p)=>a+p.halves*p.weight,0)*50/pool;
  return `<p>${rule()} ${t('Drag across the foil, tap each spot, or reveal the whole card. Auto reveal opens one ticket and never buys another.','Плъзни по златото, докосвай полетата или изтрий целия билет. Автоизтриването не взема нов билет.')}</p>
    <div class="numbers">
      <div><b>${sum(p=>p.halves>0)}%</b>${t('Any payout','Изплащане')}</div>
      <div><b>${sum(p=>p.halves>2)}%</b>${t('Net profit','Чиста печалба')}</div>
      <div><b>${rtp}%</b>${t('Expected return','Средно върнати')}</div>
    </div>
    <p>${t('All designs have the same odds. A ticket can pay once. Payout includes any stake returned. Of all tickets, 35% return half the price and 17% break even.','Всички дизайни имат еднакви шансове. Билетът изплаща най-много една награда. Сумата включва и върнатия залог. 35% от билетите връщат половината цена, а 17% връщат точно цената.')}</p>
    <h3>${game?'':t('Example · ','Пример · ')}${example[lang]} · ${money(example.price)}</h3>
    <table><thead><tr><th>${t('Match','Символ')}</th><th>×</th><th>${t('Payout','Сума')}</th><th>${t('Chance','Шанс')}</th></tr></thead><tbody>${rows}</tbody></table>
    <p>${t('The top prize requires every spot to be a seven. On average, 100 credits spent return 95, an expected loss of 5. This is a long-run average, not a session guarantee.','За най-голямата награда всички полета трябва да са седмици. Средно от 100 изразходвани кредита се връщат 95, т.е. очакваната загуба е 5. Това е средна стойност за много билети, а не гаранция.')}</p>
    <details><summary>${t('How to check a draw','Как да провериш резултата')}</summary>
      <p>${t('When you take a ticket, your browser independently draws one of 100,000 equally likely numbers using crypto.getRandomValues with rejection sampling. The number sets the prize before you scratch. Other symbols appear at most twice. Find the draw number in History.','При вземане на билет браузърът избира независимо едно от 100 000 равновероятни числа чрез crypto.getRandomValues и отхвърляне на излишните стойности. Числото определя сумата преди изтриване. Другите символи се срещат до два пъти. Виж числото в историята.')}</p>
      ${ranges()}<p>${t('A local simulation you can inspect, not an independently certified draw. Credits cannot be bought, transferred or redeemed.','Местна симулация без независима сертификация. Кредитите не могат да се купуват, прехвърлят или осребряват.')}</p>
      <a href="engine.js" target="_blank" rel="noopener">${t('View game logic','Виж кода на играта')} ↗</a>
    </details>`;
}
function ranges(){
  let n=0;
  return prizes.map(({weight,halves})=>{
    const from=n;
    n+=weight;
    return `<div class="range">${from} – ${n-1} <b>${multiplier(halves)}</b></div>`;
  }).join('');
}
function historyView(){
  return `<div class="numbers">
    <div><b>${state.played}</b>${t('Played','Билети')}</div>
    <div><b>${state.profits}</b>${t('Profitable','На печалба')}</div>
    <div><b>${signed(state.paid-state.spent)}</b>${t('Net result','Нетно')}</div>
  </div>
  <p>${t('Spent','Разход')} ${money(state.spent)} · ${t('Returned','Върнати')} ${money(state.paid)}</p>
  ${state.ticket?`<p>${t('Open ticket excluded from totals','Незавършен билет извън статистиката')} · ${find(state.ticket.id)[lang]} (−${money(find(state.ticket.id).price)})</p>`:''}
  <h3>${t('Last 30 completed tickets','Последни 30 завършени билета')}</h3>
  ${state.history.length?`<table><thead><tr><th>${t('Ticket','Билет')}</th><th>${t('Draw','Число')}</th><th>${t('Paid','Сума')}</th><th>${t('Net','Нетно')}</th></tr></thead><tbody>
  ${state.history.map(r=>`<tr><th scope="row">${find(r.id)[lang]}</th><td>${r.draw}</td><td>${money(r.paid)}</td><td class="${r.paid>r.price?'plus':''}">${signed(r.paid-r.price)}</td></tr>`).join('')}</tbody></table>`:`<p>${t('No completed tickets yet.','Все още няма завършени билети.')}</p>`}
  <p>${t('Play credits only. This session is local to this tab.','Само демо кредити. Сесията е само в този раздел.')}</p>
  <div class="links"><button data-act="info">${t('Rules & odds','Правила и шансове')}</button><button data-act="reset">${t('Reset session','Нулирай сесията')}</button></div>`;
}
function show(which){
  clearTimeout(timer);
  const title=which==='info'?t('Rules & odds','Правила и шансове'):which==='reset'?t('Reset session?','Нова сесия?'):t('Session history','История на сесията');
  modal.innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2>${tool('close',t('Close','Затвори'))}</div>
    ${which==='info'?odds():which==='history'?historyView():`<p>${t('Clear all history and any open ticket, then start with 100 free play credits?','Изтриване на историята и незавършения билет и ново начало със 100 безплатни кредита?')}</p>
    <div class="links"><button data-act="close">${t('Cancel','Отказ')}</button><button data-act="confirm">${t('Reset','Нулирай')}</button></div>`}`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;modal.querySelector('button').focus();
}
modal.onclose=()=>{if(auto&&state.ticket?.id===game?.id&&game)timer=setTimeout(all,500);};
document.addEventListener('keydown',e=>{
  if(e.repeat && (e.key==='Enter'||e.key===' ') && e.target.matches('button'))e.preventDefault();
});
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]');
  if(!btn)return;
  const act=btn.dataset.act;
  if(act==='sound'){
    sound=!sound;save('sound',sound?'on':'off');header();$('[data-act=sound]').focus();
  }
  enableAudio();
  if(act!=='reveal')effect('tap');
  if(['history','info','reset'].includes(act))return show(act);
  if(act==='close')modal.close();
  if(act==='confirm'){
    state=fresh();store();result=null;modal.close();render();
  }
  if(act==='lang'){
    lang=t('bg','en');save('lang',lang);
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
    render();$('[data-act=lang]').focus({preventScroll:true});
  }
  if(act==='buy'&&!state.ticket){
    try{state=buy(state,game);}catch{$('#status').textContent=t('Random draw unavailable. No credits spent.','Няма достъп до теглене. Не са взети кредити.');return;}
    result=null;store();render();
    if(e.detail===0)$('.cell').focus();
  }
  if(act==='reveal')all();
  if(act==='auto'){
    auto=!auto;save('auto',auto?'on':'off');
    btn.setAttribute('aria-pressed',String(auto));clearTimeout(timer);
    if(auto&&state.ticket)all();
  }
});
let scrollYBefore=0;
function route(){
  if(modal.open)modal.close();
  if(!game)scrollYBefore=scrollY;
  game=find(location.hash.slice(1));result=null;
  render();
  window.scrollTo(0,game?0:scrollYBefore);
}
history.scrollRestoration='manual';
$('#art').innerHTML=definitions();
window.addEventListener('hashchange',route);
route();
