// Tiny local workbenches. Every output is derived from the learner's inputs.
// Values never leave the page or enter persistent progress storage.
const circuit = ['wifi-internet','lan-router','diagnose-connection','web-request'];
const detectors = ['anomaly-detection','alert-quality','evaluation'];
export const labIds = ['meet-computer','mouse-keyboard','desktop-apps','files-folders','save-copy',
  'browser-tabs','email-sharing', ...circuit, 'scaling','queues','cloud-cost','error-budget',
  'latency','baselines', ...detectors,'model-rollout','safe-automation','retrieval','drift'];
export function lab(id, lang) {
  if(!labIds.includes(id))return '';
  const t=(en,bg)=>lang==='bg'?bg:en;
  let task='', actions=[], values=[], compute;
  const sum=(label,note='')=>[label,note];
  if(id==='meet-computer'){
    task=t('Ring up two notebooks at €3 each. Try changing the quantity.','Продай две тетрадки по 3 €. Опитай да смениш броя.');
    values=[[t('Quantity','Брой'),1,1,6]];
    compute=n=>sum(`${n} × €3  =  €${n*3}`,t('Your input is the quantity. The till multiplies it by three and displays the total.','Въвеждаш броя. Касата го умножава по три и показва сумата.'));
  } else if(id==='mouse-keyboard'){
    return `<section class="workbench" data-lab="typing"><h3>${t('Click or tap each box. Type Pen and 3.','Избери всяко поле и въведи химикал и 3.')}</h3>
      <div class="practice-form">
        <label>${t('Item','Артикул')}<input autocomplete="off" maxlength="24" spellcheck="false" placeholder="${t('Pen','химикал')}"></label>
        <label>${t('Quantity','Брой')}<input autocomplete="off" maxlength="2" inputmode="numeric" placeholder="3"></label></div>
      <output aria-live="polite">${t('Start with the item.','Започни с артикула.')}</output></section>`;
  } else if(id==='desktop-apps'||id==='browser-tabs'){
    const apps=id==='desktop-apps';
    task=apps?t('Switch apps and find the total, then return to your notes.','Смени приложението, виж сумата и се върни в бележките.'):t('Switch tabs and watch the address change.','Премини в друг раздел и виж как се променя адресът.');
    actions=apps?[t('Notes','Бележки'),t('Calculator','Калкулатор')]:[t('Shop','Магазин'),t('Help','Помощ')];
    compute=i=>apps?sum(i?'€3 + €4 = €7':t('1 pen · 1 notebook','1 химикал · 1 тетрадка'),t('Both apps are still open.','И двете приложения са отворени.')):
      sum(i?'https://shop.example/help':'https://shop.example/',i?t('The help page is open in another tab.','Страницата за помощ е в друг раздел.'):t('You are on the home page.','На началната страница си.'));
  } else if(id==='files-folders'){
    task=t('Find the image by opening the Products folder, then Photos.','Намери снимката, като отвориш първо Products, а после Photos.');
    actions=['Shop','Products','Photos'];
    compute=i=>sum('Shop'+(i>=1?' / Products':'')+(i===2?' / Photos':''),i===2?'▧  pen.jpg':t('Contains a folder named ','Съдържа папка с име ')+actions[i+1]);
  } else if(id==='save-copy'){
    task=t('Edit a copy of March.txt and try Undo.','Редактирай копие на March.txt и опитай „Отмени“.');
    actions=[t('Copy','Копирай'),t('Edit April','Промени април'),t('Undo','Отмени')];
    compute=i=>sum('March.txt  €3   ·   April.txt  '+(i===1?'€4':'€3'),t('The March price stays the same.','Цената за март остава същата.'));
  } else if(id==='email-sharing'){
    task=t('Send a price list to someone who should only read it. Compare access.','Сподели ценова листа само за четене. Сравни правата.');
    actions=[t('View','Преглед'),t('Edit','Редактиране')];
    compute=i=>sum(i?t('Can change prices','Може да променя цени'):t('Can read prices','Може да чете цените'),i?t('This grants more access than needed.','Това дава повече права от нужните.'):t('The original stays under your control.','Запазваш контрол над оригинала.'));
  } else if(circuit.includes(id)){
    task=t('Simulate a fault. Which connections still work?','Създай повреда. Кои връзки продължават да работят?');
    actions=[t('All connected','Всичко работи'),t('Wi-Fi off','Без Wi-Fi'),t('Internet down','Без интернет'),t('Site down','Спрял сайт')];
    compute=i=>sum(['Wi-Fi','Internet','shop.example'].map((name,k)=>(i>0&&k>=i-1?'× ':'✓ ')+name).join(' → '),[
      t('Your device can reach the shop.','Устройството достига магазина.'),
      t('Without Wi-Fi this device has no path to the router in this example.','В примера без Wi-Fi устройството няма връзка с рутера.'),
      t('A printer on this local network still works. External websites are unreachable.','Принтерът в местната мрежа работи. Външните сайтове са недостъпни.'),
      t('Other websites still work. Check the shop service.','Другите сайтове работят. Провери услугата на магазина.')
    ][i]);
  } else if(id==='scaling'||id==='queues'){
    task=t('Each worker processes 20 jobs a minute. Keep up with demand.','Всеки работник обработва 20 задачи в минута. Поеми натоварването.');
    values=[[t('Jobs per minute','Задачи за минута'),65,10,140,5],[t('Workers','Работници'),2,1,7]];
    compute=(n,w)=>sum(`${w} × 20 = ${20*w} / min`,t('New jobs left waiting after one minute — ','Оставащи нови задачи след минута — ')+Math.max(0,n-w*20),Math.min(100,w*2000/n));
  } else if(id==='cloud-cost'){
    task=t('Stay within a fictional €10 budget. In this example each machine costs €0.25 per hour.','Вмести се в примерен бюджет от 10 €. В симулацията машина струва 0,25 € на час.');
    values=[[t('Machines','Машини'),4,1,10],[t('Hours','Часове'),12,1,24]];
    compute=(m,h)=>sum(`€${(m*h*.25).toFixed(2)}`,m*h>40?t('Over budget','Над бюджета'):t('Within budget','В рамките на бюджета'),Math.min(100,m*h*2.5));
  } else if(id==='error-budget'){
    task=t('Keep 99.9% of 10,000 checkouts successful. Find the first failure count that misses this objective.','Постигни 99,9% успех при 10 000 поръчки. При колко грешки за първи път пропускаш целта?');
    values=[[t('Failed orders','Неуспешни поръчки'),7,0,20]];
    compute=n=>sum(`${(100-n/100).toFixed(2)}%  ·  ${n}/10`,n<=10?t('Remaining allowance — ','Оставащ лимит — ')+(10-n):t('Over allowance by ','Над лимита с ')+(n-10),Math.min(100,n*10));
  } else if(id==='latency'){
    task=t('Most of 100 requests take 120 ms. Move some to 2,000 ms and watch the tail.','Повечето от 100 заявки отнемат 120 ms. Увеличи броя заявки по 2000 ms и наблюдавай процентилите.');
    values=[[t('Slow requests','Бавни заявки'),4,0,15]];
    compute=n=>sum(`p95  ${n>5?2000:120} ms  ·  p99  ${n>1?2000:120} ms`,t('Mean ','Средно ')+(120+18.8*n).toFixed(1)+' ms',n*100/15);
  } else if(id==='baselines'){
    task=t('Compare 230 visits per minute with two baselines.','Сравни 230 посещения в минута с две обичайни стойности.');
    actions=[t('Morning','Сутрин'),t('Friday evening','Петък вечер')];
    compute=i=>sum(i?'200 – 260':'30 – 50',i?t('230 is within this range.','230 е в този диапазон.'):t('230 is unusual for a morning.','230 е необичайно за сутринта.'));
  } else if(detectors.includes(id)){
    task=t('Ten real incidents occurred. Change how many alerts are correct and how many are false.','Има десет реални инцидента. Променяй броя верни и фалшиви сигнали.');
    values=[[t('Correct alerts','Верни сигнали'),8,1,10],[t('False alarms','Фалшиви сигнали'),2,0,10]];
    compute=(a,b)=>sum(`Precision ${Math.round(100*a/(a+b))}%  ·  Recall ${10*a}%`,t('Missed incidents — ','Пропуснати инциденти — ')+(10-a));
  } else if(id==='drift'){
    task=t('The training set contained 20% mobile orders. Change today’s mix.','В данните за обучение 20% от поръчките са от телефон. Промени днешния дял.');
    values=[[t('Mobile share (%)','Дял от телефон (%)'),55,0,100,5]];
    compute=n=>sum(Math.abs(20-n)+t(' percentage points apart',' процентни пункта разлика'),t('Check accuracy on recent labelled examples before deciding to retrain.','Провери точността с нови означени примери, преди да решиш за ново обучение.'),n);
  } else if(id==='retrieval'){
    task=t('Choose evidence for “Can I return this notebook?”','Избери източник за „Мога ли да върна тази тетрадка?“');
    actions=[t('Shipping guide','Доставка'),t('Current returns policy','Условия за връщане')];
    compute=i=>sum(i?t('Unused notebooks · 14 days','Неизползвани тетрадки · 14 дни'):t('Delivery · 2 days','Доставка · 2 дни'),i?t('This fictional policy supports an answer with a condition.','Примерната политика подкрепя отговор с условие.'):t('The source does not cover returns. Ask for the right document.','Липсва информация за връщане. Поискай подходящ документ.'));
  } else {
    task=t('The new version fails on 4% of its traffic. Limit the impact on 10,000 orders.','Новата версия дава грешка при 4% от заявките си. Ограничи последствията при 10 000 поръчки.');
    values=[[t('Traffic on v2 (%)','Трафик към v2 (%)'),5,0,100,5]];
    compute=n=>sum(`v2  ${100*n} / 10,000`,t('Expected v2 failures — ','Очаквани грешки при v2 — ')+4*n,n);
  }
  return {task, actions, values, compute};
}

function output(view,state) {
  const [big,note,pct]=view.compute(...state);
  return `<strong>${big}</strong><span>${note}</span>${pct===undefined?'':`<div class="meter"><div style="width:${pct}%"></div></div>`}`;
}
export function bench(id,lang,state){
  const view=lab(id,lang);
  if(typeof view==='string')return view;
  const {task,actions,values}=view;
  if(!state.length)state.push(...(values.length?values.map(v=>v[1]):[0]));
  return `<section class="workbench">
    <h3>${task}</h3>
    ${values.map(([label,,lo,hi,stride],i)=>`<label class="dial-label"><span>${label} <b>${state[i]}</b></span>
      <input type="range" min="${lo}" max="${hi}" step="${stride||1}" value="${state[i]}"></label>`).join('')}
    ${actions.length?`<div class="cmds">${actions.map((a,i)=>`<button data-case="${i}" aria-pressed="${state[0]===i}">${a}</button>`).join('')}</div>`:''}
    <output aria-live="polite">${output(view,state)}</output>
  </section>`;
}
export function updateBench(el,id,lang,state) {
  const area=el.closest('.workbench');
  const display=area.querySelector('output');
  if (area.dataset.lab==='typing') {
    const [item,n]=Array.from(area.querySelectorAll('input'),input=>input.value.trim().toLowerCase());
    const correct=item===(lang==='bg'?'химикал':'pen');
    display.textContent=lang==='bg'?(correct&&n==='3'?'Готово! Добави 3 химикала.':correct?'Провери броя.':'Въведи химикал в първото поле.'):(correct&&n==='3'?'Done! You added 3 pens.':correct?'Check the quantity.':'Type Pen in the first box.');
    return;
  }
  if(el.tagName==='BUTTON'){
    state[0]=Number(el.dataset.case);
    for(const btn of area.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===el));
  }else{
    const index=Array.from(area.querySelectorAll('input')).indexOf(el);
    state[index]=el.valueAsNumber;
    el.parentElement.querySelector('b').textContent=String(state[index]);
  }
  display.innerHTML=output(lab(id,lang),state);
}
