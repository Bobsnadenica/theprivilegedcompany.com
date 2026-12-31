import {cents,fx,link,money,num,sum} from '../public-money/model.js'

// C109553, F-424811 V.2.2 and V.2.4. Compare the original award only.
// The amended Sofia notice 662589-2026 gives two estimates, not awards.
const original=5885947.65
const signed=cents(fx(original,'BGN'))/100
const discount=num(100*(1-original/5920000),2)
const estimates=[
 {school:'55. СУ',price:2940232.21,page:7},
 {school:'2. СУ',price:2848247.73,page:14}
]
const gap=price=>num(100*(signed/price-1),1)
const range=estimates.map(t=>gap(t.price)).join('–')
const hallDocuments=new Set(['c-317967-context','b77','d-475-56','d-202-56'])

// The school has many unrelated payments. The disputed transfer is a
// reason to show the comparison, never a match to the hall or its price.
export function hallComparison(record){
 const transfer=record.payments?.find(t=>t.id==='p-253-80392')
 const archive=record.kind==='deal'&&record.id===109553
 if(!transfer&&!archive&&!hallDocuments.has(record.id))return null
 return {
  opinion:'За нова зала с трибуни цената ми се струва висока, но в разумни граници. Първоначалният договор е с '+range+'% над прогнозите за две сходни зали в София.',
  transfer
 }
}

export function renderComparison(comment,{transfer}){
 const row=(label,price)=>`<div><span>${label}</span><strong>${money(price)}</strong></div>`
 const ted='https://ted.europa.eu/bg/notice/662589-2026/pdf'
 const prices=document.createElement('div')
 prices.className='hall-prices'
 prices.innerHTML=`<small>Цени без ДДС</small>
  ${row('56. СУ · договор 2023',signed)}
  ${estimates.map(t=>row(t.school+' · прогноза 2026',t.price)).join('')}`
 comment.append(prices)
 if(transfer){
  const warning=document.createElement('p')
  warning.className='hall-transfer'
  warning.textContent='Не е ясно дали преводът от '+money(sum([transfer],'paid'))+' е за залата. В СЕБРА е посочен друг номер на договор.'
  comment.append(warning)
 }
 const evidence=document.createElement('details')
 evidence.innerHTML=`<summary>Сравнение и източници</summary>
  <p>Сравнявам първоначалната цена за 56. СУ преди анексите с две прогнози, които включват и топла връзка. Годините и обхватът се различават. Сумите са по цени от съответната година.</p>
  <p>За 56. СУ има само една оферта, с ${discount}% под прогнозната стойност. Бих проверил как са определени единичните цени за конструкцията и кои допълнителни работи покрива резервът от 10%.</p>
  ${link('https://app.eop.bg/today/317967','56. СУ · ЦАИС ЕОП · F-424811, раздел V.2')}
  ${estimates.map(t=>link(ted+'#page='+t.page,t.school+' · TED 662589/2026, стр. '+t.page)).join('')}`
 if(transfer){
  const note=document.createElement('p')
  note.textContent='В СЕБРА пише '+transfer.contract+', а в подписания договор за залата пише РЛН23-ДГ55-77. Бих поискал фактура № 16 от 04.06.2025 г. и протокола за приетите работи.'
  evidence.append(note)
  evidence.insertAdjacentHTML('beforeend',link('https://data.egov.bg/data/resourceView/bc317b52-f225-44d5-a3b2-d7af08f2f228','СЕБРА · 01.09.2025 г. · запис 80392'))
 }
 comment.append(evidence)
}
