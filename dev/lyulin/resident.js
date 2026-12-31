import {cents,link,money,num,sum} from '../public-money/model.js'
import {hallComparison,renderComparison} from './hall-prices.js'

// NSI table 3, district 68134-19. Use one dated reference for comparisons,
// including older deals. Round once after summing and converting the rows.
export const residents=100473
export const populationSource='https://www.nsi.bg/press-release/administrativno-teritorialno-i-teritorialno-delenie-na-republika-balgariya-9010'

export function basis({paid,payments=[]}){
 if(paid==null)return null
 const amount=payments.some(t=>t.metroInternal)?sum(payments.filter(t=>!t.metroInternal),'paid'):paid
 return amount==null?null:cents(amount)/100
}

export function residentLabel(record){
 const total=basis(record)
 if(total==null)return ''
 const part=total>0&&cents(total)<residents?'< '+money(.01):money(Math.round(cents(total)/residents)/100)
 return part+' на жител'+(record.payments?.some(t=>t.metroInternal)?' без вътрешните преводи':'')
}

// Authored assessments use only the evidence in the displayed record. Match
// transfer IDs, not place names. A year filter can change the conclusion.
function reported(d){
 if(d.field!=null)return 'Не мога да обоснова разликата между полета III.7 и IV.6. Бих поискал ведомостите с количествата и цената на всеки вид ремонт.'
 if(d.paid===0)return 'При развален договор и отчетени нула евро не виждам разход, който да оценя.'
 if(d.lunch||d.title.includes('топъл обяд'))return 'Бих приел разхода за обоснован, ако броят на раздадените порции по дни, умножен по действащата ставка, дава отчетената сума.'
 if(d.playgrounds){
  const prices=d.playgrounds.map(p=>p.paid)
  const low=Math.min(...prices),high=Math.max(...prices)
  const difference=num((high/low-1)*100,1)
  const judgment=d.paid===high?'Цената ми се струва в горния край на обичайното.':'Тази площадка е сред по-евтините.'
  return judgment+' Шест площадки в „Люлин“ през 2023 г. са стрували по '+money(high)+' без ДДС, с '+difference+'% над другите две по '+money(low)+'. За мен разликата е разумна, ако по-скъпите имат повече съоръжения или по-голяма настилка.'
 }
 if(d.id===46100)return 'За петте площадки средното е '+money(d.paid/5)+' без ДДС. Бих сравнил тази цена с поотделно възложените площадки след проверка на площите и оборудването.'
 if(/мебели|посуда/i.test(d.title))return 'Отчетеното плащане съвпада с договора. За да приема цената за разумна, бих сравнил единичните цени в приемателния протокол с оферти за същите модели от същата година.'
 const delta=cents(d.amended??d.agreed)-cents(d.paid)
 const check=d.id===1749?'метър мост':d.id===103615?'ремонтирано съоръжение':'квадратен метър'
 return (delta>0?'Платени са '+money(delta/100)+' под договореното.':'Платеното съвпада с договореното.')+
  ' По отчета сумата изглежда обоснована. За пазарна оценка бих сравнил цената за '+check+' с подобен обект от същата година.'
}

export function assessment(record){
 const hall=hallComparison(record)
 if(hall)return hall.opinion
 const {id,payments=[]}=record
 const total=basis(record)
 if(total==null)return ''
 if(record.kind==='deal'&&record.report)return reported(record)
 const has=key=>payments.some(t=>t.id===key)
 if(record.scope==='metro'||payments.some(t=>t.metroParcel))return 'Цената на отчуждаването остава неясна за мен. Бих сравнил оценките на квадратен метър за съседни имоти и сумите, които собствениците са получили.'
 if(has('p-254-142739')){
  const advance=payments.find(t=>t.id==='p-254-142739')
  const share=Math.round(100*sum([advance],'paid')/total)
  return (payments.length===1?'Това е аванс.':share+'% от сумата са аванс.')+' Още не мога да преценя дали цената е оправдана. Бих проверил какви работи са приети и каква част от аванса е приспадната от следващите фактури.'
 }
 if(has('p-262-101004')||has('p-263-77407')){
  if(payments.length===2)return 'Надзорът и инвеститорският контрол имат различни задачи. Бих приел двете цени за оправдани, ако отчетите показват отделни проверки и конкретни резултати.'
  return 'Бих приел цената за оправдана, ако отчетът показва колко проверки са направени, какво е установено и как са отстранени пропуските.'
 }
 if(has('p-254-142795')&&payments.length===1)return 'За да оценя проекта за енергийна ефективност, бих поискал разчет на очакваните икономии и бих ги сравнил с реалните сметки след ремонта.'
 if(has('p-254-142744')&&payments.every(t=>['p-254-142744','p-254-142796','p-263-77397'].includes(t.id)))return 'За мен цената на укрепването остава открит въпрос. Бих проверил актовете за приети работи и защо в отделен превод фигурира договор с номер 19 вместо 39.'
 if(id==='eu-c240837')return 'Първите два превода покриват договорената цена с ДДС. Още 23 870,72 € по фактура № 0060 засега не са ми обясними. Бих поискал възлагателното писмо и протокола за ремонта на тоалетните.'
 if(id==='eu-c255788')return 'И двата превода сочат фактура № 09. При 20% ДДС първият покрива цената по договора. За да приема още 5 640 €, бих проверил какви допълнителни работи са възложени и приети.'
 if(id==='eu-c204841')return 'Сумата изглежда съвместима с цената при 20% ДДС. Бих сверил датите на двата подписа и кога са приети строителните работи.'
 if(id==='stem-33')return 'Двата източника сочат различни бюджети за STEM центъра. Бих поискал последната одобрена версия и разбивка на допълнителното финансиране, преди да оценя цената.'
 if(record.kind==='schoolGrant')return 'За оценка на STEM центъра бих разделил ремонта от техниката. Бих сравнил цената на едно оборудвано място с тази в друго училище със същата специализация.'
 if(record.scope==='contract'){
  const fits=record.record?.vat==='без ДДС'&&Math.abs(cents(record.amount*1.2)-cents(total))<=1
  if(/учебници/i.test(record.bg))return 'Сумата би била оправдана, ако доставените комплекти отговарят на заявките на класовете. Бих проверил бройките и цената за комплект по издателства.'
  const reason=fits?'При 20% ДДС сумата изглежда обоснована по договора.':'Само по тези плащания не мога да преценя крайната цена.'
  const unit=/оборудване/i.test(record.bg)?'уред с оферти за същия модел':'квадратен метър с аналогичен ремонт'
  return reason+' Бих сравнил цената за '+unit+'.'
 }
 if(payments.length>1){
  const [biggest,amount]=payments.reduce(([best,max],t)=>{
   const value=sum([t],'paid')
   return value>max?[t,value]:[best,max]
  },[null,-Infinity])
  const subject=biggest.title.split(' · ')[0]
  const test=/строител|ремонт|площадка/i.test(subject)?'площта и цената на квадратен метър':/STEM|оборудване/i.test(subject)?'броя, моделите и единичните цени на уредите':'количествата и цените по фактурата'
  return '„'+subject+'“ е най-големият превод. Той е за '+money(amount)+' и представлява '+num(100*amount/total,1)+'% от избраната сума. За оценка на цената ми липсва сравнение на '+test+' с подобни обекти.'
 }
 const t=payments[0]
 if(!t?.company)return 'Без посочен получател не мога да оценя разхода. Бих поискал договора, фактурата и протокола за приемане.'
 if(/електро|топлофикац/i.test(t.company)||t.category==='Енергия')return 'За да приема сумата за обоснована, бих проверил потреблението и тарифата по фактурата спрямо същия месец година по-рано.'
 return 'За мен цената остава непроверена. Бих сравнил единичните цени по '+(t.invoice?'фактура № '+t.invoice:'фактурата')+' с оферти от същия период и количествата в приемателния протокол.'
}

export function priceReview(record){
 const box=document.createElement('section')
 box.className='price-review'
 const amount=basis(record)
 const hall=hallComparison(record)
 if(amount==null&&!hall)return box
 const add=(parent,tag,label)=>{
  const el=document.createElement(tag)
  el.textContent=label
  parent.append(el)
  return el
 }
 if(amount!=null){
  const how=add(box,'div',record.payments?.some(t=>t.metroInternal)?money(amount)+' без вътрешните преводи':'Платената сума')
  how.className='resident-method'
  how.append(' ÷ '+num(residents,0)+' жители на район „Люлин“. Това е средна стойност за сравнение. ')
  const source=add(how,'a','НСИ · 31.12.2025 г. · табл. 3 ↗')
  source.href=populationSource
  source.target='_blank'
  source.rel='noopener noreferrer'
 }
 if(hall){
  if(hall.transfer)box.dataset.transfer=hall.transfer.id
  const comment=add(box,'aside','')
  add(comment,'b','AI коментар · Спортната зала на 56. СУ')
  add(comment,'p',hall.opinion)
  renderComparison(comment,hall)
 }
 if(amount>0||hall){
  const question=add(box,'fieldset','')
  add(question,'legend',hall?'Според теб оправдана ли е цената на залата?':'Според теб оправдана ли е тази цена?')
  const answers=add(question,'div','')
  const feedback=add(question,'small','Лична преценка. Отговорът не се изпраща.')
  feedback.setAttribute('aria-live','polite')
  for(const [choice,followup] of [
   ['Да','Кой документ подкрепя оценката ти?'],
   ['Не','С кой друг обект би сравнил цената?'],
   ['Липсват данни','Кой документ би поискал от възложителя?']
  ]){
   const b=add(answers,'button',choice)
   b.type='button'
   b.setAttribute('aria-pressed','false')
   b.onclick=()=>{
    for(const option of answers.children)option.setAttribute('aria-pressed',String(option===b))
    feedback.textContent=followup
   }
  }
 }
 if(!hall){
  const comment=add(box,'aside','')
  add(comment,'b','AI коментар')
  add(comment,'p',assessment(record))
  if(record.playgrounds){
   const evidence=add(comment,'details','')
   add(evidence,'summary','Плащания по обекти · ЦАИС ЕОП')
   for(const tender of new Set(record.playgrounds.map(t=>t.tender))){
    const lots=record.playgrounds.filter(t=>t.tender===tender)
    evidence.insertAdjacentHTML('beforeend',link('https://app.eop.bg/today/'+tender,'Поръчка '+tender+' · '+lots.length+' площадки · IV.6'))
   }
  }
 }
 return box
}
