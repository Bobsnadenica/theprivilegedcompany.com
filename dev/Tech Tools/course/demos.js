// Only predefined, fictional data is shown. Nothing runs on the learner's machine.
const simulations = {
  first_setup: [
    ['sw_vers', 'ProductVersion: 13.6'],
    ['system_profiler SPHardwareDataType', 'Memory: 16 GB']
  ],
  dns: [
    ['00:00', 'shop.example  →  192.0.2.1', 'Saved for 300 seconds.', 'Запазен за 300 секунди.', 100],
    ['01:00', 'shop.example  →  192.0.2.1', 'The address changed to 192.0.2.2, but the old copy still has 240 seconds left.', 'Адресът е променен на 192.0.2.2, но старото копие важи още 240 секунди.', 80],
    ['05:01', 'shop.example  →  192.0.2.2', 'The old copy expired. A fresh lookup finds the new address.', 'Срокът на старото копие изтече. Новата справка връща новия адрес.', 0]
  ],
  'load-balancing': [
    [['All healthy','Всички работят'], 'A → B → C → A → B → C', 'Six visits reach three servers.', 'Шест посещения стигат до три сървъра.'],
    [['Stop B','Спри B'], 'A → C → A → C → A → C', 'The health check failed. Only A and C receive requests.', 'Проверката е неуспешна. Само A и C получават заявки.'],
    [['Restore B','Възстанови B'], 'A → B → C → A → B → C', 'B passed its health check and is back in rotation.', 'B премина проверката и отново получава заявки.']
  ],
  caching: [
    ['10:00', '€4', 'The original price is cached for five minutes.', 'Първоначалната цена влиза в кеша за пет минути.', 100],
    ['10:03', '€4', 'The price is now €5 at the source. This visitor gets the older copy.', 'Цената в базата данни вече е 5 €. Посетителят вижда старото копие.', 40],
    ['10:06', '€5', 'The next visit fetches the new price because the copy expired.', 'Копието е изтекло. При следващото посещение се зарежда новата цена.', 0]
  ],
  terraform: [
    [['First plan','Начален план'], '+ web_server    − orders_database', 'A database would be removed. Stop and review the change.', 'База данни ще бъде премахната. Спри и провери промяната.'],
    [['Revised plan','Нов план'], '+ web_server', 'The revised plan adds just the server. Nothing has been applied.', 'Новият план добавя само сървъра. Все още нищо не е приложено.']
  ],
  kubernetes: [
    [['Start','Начало'], '● ● ●   shop-service', 'Three Pods are ready.', 'Три работещи Pod-а.',100],
    [['Lose one Pod','Спри един Pod'], '● ● ○   shop-service', 'The Deployment needs one replacement.', 'Deployment трябва да възстанови един Pod.',67],
    [['Replace','Възстанови'], '● ● ●   shop-service', 'The replacement has a new address. The Service name stayed the same.', 'Новият Pod има различен адрес. Името на Service остава същото.',100]
  ],
  monitoring: [
    ['11:59','CPU  25%', 'Normal load before lunch.', 'Обичайно натоварване преди обяд.',25],
    ['12:00','CPU  99%', 'A peak. Look at the next reading to see if it lasts.', 'Пик. Провери следващата стойност, за да разбереш дали се задържа.',99],
    ['12:01','CPU  25%', 'The load returned to normal within a minute.', 'Натоварването се нормализира в рамките на минута.',25]
  ],
  'my-business-payments': [
    [['Order 42','Поръчка 42'],'#42  ·  …', 'Processing. The shop is waiting for the result.', 'Обработва се. Магазинът очаква резултат.'],
    [['Check status','Провери статуса'],'#42  ·  ✓', 'Confirmed. Access through 30 June in this example.', 'Потвърдено. В примера достъпът е до 30 юни.']
  ]
};
export function simulation(id,lang,selected) {
  const cases=simulations[id];
  if (!cases) return '';
  const bg=lang==='bg', current=cases[selected];
  const value=current?.[1] || (bg?'Избери команда отдолу.':'Choose a command below.');
  const copy=current?.[bg?3:2], percentage=current?.[4];
  return `<div class="terminal">
    <div><i></i><i></i><i></i> ${bg?'Симулация':'Simulation'} ${id==='first_setup'?'· Mac':''}</div>
    <div aria-live="polite">
      <code>${value}</code>
      ${percentage!==undefined?`<div class="meter"><div style="width:${percentage}%"></div></div>`:''}
      ${copy?`<p>${copy}</p>`:''}
    </div>
    <div class="cmds">${cases.map(([label],i)=>`<button data-demo="${i}" aria-pressed="${selected===i}">${Array.isArray(label)?label[Number(bg)]:label}</button>`).join('')}</div>
  </div>`;
}
