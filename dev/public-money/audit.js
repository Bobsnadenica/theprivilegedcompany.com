import {ids,data,sources,page,money,sum,docs,esc,link,jump,date,curFor,fields} from './model.js'
import {evidence} from './trace.js'

// A flag must have two published values and a question that can be answered.
// Missing prices, tender revisions and disagreements about scope stay separate.
export const flags=[]
function flag(key,title,left,right,question,recordIds,proof){
 const finding={key,title,left,right,question,recordIds,proof}
 flags.push(finding)
 for(const id of recordIds)(ids[id].flags??=[]).push(finding)
}
export function audit(){
 const repair=ids['eu-c240837'],transfers=repair.match.payments.map(id=>ids[id])
 flag('repair-349','40 СУ · още един превод с № 349',
  ['Цена с ДДС по чл. 6',money(repair.agreed*1.2)],['Три превода с № 349',money(sum(transfers,'paid'))],
  'Два превода покриват цената с ДДС по договор № 349 от 10.03.2026 г. На какво основание е преводът за ремонт на тоалетни по фактура № 0060 за 23 870,72 € със същия номер на договор? Моля за възлагането, протокола и евентуален анекс или поправка.',
  [repair.id,...repair.match.payments],[[sources[repair.match.source].url,'ЦАИС · C240837 · чл. 6'],[docs(transfers[0])[0],'СЕБРА · I трим.'],[docs(transfers[1])[0],'СЕБРА · II трим.']])
 const school=ids['stem-33']
 flag('school-33','33 ОУ · две стойности на STEM проекта',
  ['Училището · версия C01',money(363600,'BGN')],['OPData по ИСУН',money(school.projectTotal)],
  'Коя е последната одобрена стойност на BG-RRP-1.015-1384? Моля за измененията след версия С01 и за разбивка на допълнителното финансиране, ако има такова.',
  [school.id],[[sources.school33.url,'33 ОУ · Училище на бъдещето'],[sources[school.source].url,'OPData']])
 const deal=ids['eu-c204841']
 flag('date-89','97 СУ · две дати на договор № 89',
  ['Публикуван документ','04.07.2025 г.'],['Регистър · СИГМА',date(deal.date)+' г.'],
  'Коя е датата на сключване на договор № 89 (C204841)? Възможно ли е страните да са подписали на различни дати?',
  [deal.id],[[sources[deal.match.source].url,'ЦАИС · PDF 46060070, с. 1'],[deal.url,'СИГМА']])
 const t=data.report.totals[0],report=page('r-2025',31)
 const diff=money(t.sum-t.published,t.currency)
 flag('sum','Сборът на петте пера се различава с '+diff,
  ['Сбор на перата',money(t.sum,t.currency)],['Публикувано общо',money(t.published,t.currency)],
  'Как е получен общият размер на инвестициите на с. 31 от отчета за 2025 г.? Моля за изчислението по пера и за уточнение относно разликата от '+diff+'.',[],[[report,'Отчет за 2025 г. · с. 31']])
 const road=t.items.find(x=>x.category==='Улична мрежа').reported
 const parts=ids['r-target'].reported+ids['r-loan'].reported
 flag('roads','Улична мрежа · разлика от '+money(road-parts,t.currency),
  ['Две суми на с. 24',money(parts,t.currency)],['Улична мрежа на с. 31',money(road,t.currency)],
  'Моля за разбивка на уличните ремонти и финансирането им по обекти. Как се различава обхватът на сумите на с. 24 и с. 31 от отчета за 2025 г.?',['r-target','r-loan'],[[page('r-2025',24),'Отчет · с. 24'],[report,'Отчет · с. 31']])
 for(const d of data.dossiers.links)for(const id of d.conflicts){
  const pay=ids[id]
  flag(d.id,'Различни номера · '+(d.id==='c-478421'?'ДГ № 64':'56 СУ'),
   ['В подписания договор',d.local],['В СЕБРА',pay.contract],
   'Към кой договор и обект се отнася преводът от '+date(pay.date)+' за '+money(pay.paid,pay.currency)+'? Датата на договора и получателят съвпадат, но в платежния запис е посочен '+pay.contract+', а в подписания документ – '+d.local+'. Моля за справка по фактура и договор.',
   [d.id,id],[[docs(pay)[0],pay.ref.split(' (')[0]],[sources[d.source].url,'Договор · '+d.local]])
 }
 for(const [id,a,b,n] of [['c-546188','783940','863590',104166.67],['c-546420','786641','808282',100000]]){
  const r=ids[id]
  flag('fx-'+id,'Валутата на прогнозата се различава · '+r.title,
   ['F-'+a+' · преизчислено',money(n,'BGN')],['F-'+b+' · т. V.2.4',money(n)],
   'В обявления F-'+a+' и F-'+b+' фигурира еднакво число с различна валута. Каква е правилната прогнозна стойност в евро без ДДС? Моля за документа, с който е определена.',
   [id],[[docs(r)[0],'ЦАИС · двете обявления']])
 }
 for(const r of data.grants.rows.filter(r=>r.grantPaid>r.projectTotal)){
  flag('round-'+r.id,r.authority+' · възможно закръгляне',
   ['Общо за проекта',money(r.projectTotal)],['Изплатено финансиране',money(r.grantPaid)],
   'В справката за '+r.projectId+' изплатената сума надвишава общата стойност с един цент. Разликата от закръгляне при превалутиране ли е?',
   [r.id],[[sources[r.source].url,'OPData · Финансиране']])
 }
}
export function badge(r){
 return r?.flags?.length?'<span class="alertMark"><i aria-hidden="true">!</i> Несъответствие</span>':''
}
const office=(name,email,url)=>({name,email,url})
const district=office('Район „Люлин“','lyulin@sofia.bg','https://lyulin.sofia.bg/kontakti/')
const city=office('Столична община','sm@sofia.bg','https://iisda.government.bg/ras/governing_bodies/governing_body/4792')
export function recipient(r){
 if(!r)return district
 if(r.type==='metroBuild')return office('„Метрополитен“ ЕАД','metro@metropolitan.bg','https://www.metropolitan.bg/nachalo/kontakti')
 if(['school','schoolGrant','schoolDeal','social','other'].includes(r.type)){
  const name=r.type==='schoolDeal'?r.title:r.authority
  const n=name.match(/\d+/)?.[0]
  const key=r.type==='social'?'social':r.type==='other'?'КДХ':n+(/ясла/i.test(name)?'Я':/детска градина/i.test(name)?'Д':/ОУ|основно училище/i.test(name)?'О':'С')
  return data.inboxes.find(x=>x.match===key&&x.email)||{...district,fallback:true}
 }
 if(r.type==='decision')return office('Столичен общински съвет','info@sofiacouncil.bg','https://council.sofia.bg/documents/d/guest/2026-06-01-soa26-vk66-4692-lilkov#page=1')
 if(r.authority==='Дирекция Култура')return office(r.authority,'culture@sofia.bg','https://artsofia.bg/bg/contacts')
 if(r.type==='income')return office('Агенция за социално подпомагане','ok@asp.government.bg','https://asp.government.bg/uploaded/files/7967-vatreshni-pravila-po-zdoi-nova-versiya.pdf#page=4')
 if(r.authority==='Столичен инспекторат')return office(r.authority,'inspectorat@inspectorat-so.org','https://inspectorat-so.org/достъп-до-обществена-информация')
 if(r.authority.includes('Архитектура и градоустройство'))return office('Градско планиране и развитие','delovodstvo-gpr@sofia.bg','https://nag.sofia.bg/Pages/Render/350')
 if(r.authority===city.name||['city','capital','shared','program'].includes(r.type))return city
 return district
}
export function draft(r,issue){
 const to=recipient(r)
 const ref=r?[r.dossier?.local,r.invoice&&'Фактура № '+r.invoice,r.order,r.contract,r.projectId,r.ref.split(/ · (?:наредител|ред |BT-|УНП)| \(заглавията/)[0].slice(0,50)].filter(Boolean).join(' · '):''
 const subject='Люлин · '+(issue?'Въпрос по документи':r?.title||'Справка').slice(0,35)
 const question=issue?.question||evidence(r)?.question||(r?.paid!=null?'Моля за основанието, фактурата и разбивка по дейности.':'Моля за разбивка на плащанията по дати и получатели, договори, фактури и протоколи.')
 const proof=issue?.proof.map(([url])=>url).join('\n')||(r?docs(r)[0]:page('r-2025',31))
 const amount=r?.key?fields[r.key]+' · '+money(r[r.key],curFor(r,r.key)):''
 const title=r?.title||''
 const compact=t=>t.length>70?t.slice(0,69)+'…':t
 const details=issue||!r?'':[r.date?date(r.date):r.year+' г.',ref,amount,r.month&&r.company].filter(Boolean).join(' · ')
 const forward=to.fallback?'Моля, препратете до '+r.authority+'.':''
 const compose=heading=>[forward,[heading,details].filter(Boolean).join(' · '),question,proof,'Моля за отговор без лични данни.','Име и адрес [попълнете]'].filter(Boolean).join('\n')
 // On long encoded mailto links omit only the title already present in
 // the subject. Preserve the row, recipient, amount and source URL.
 let body=compose(details&&compact(title))
 if(r?.month&&mailURL(to,subject,body).length>2000)body=compose('')
 return {to,subject,body}
}
export const mailURL=(to,subject,body)=>'mailto:'+to.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.replace(/\r?\n/g,'\r\n'))
export function addressInfo(to){
 const formal=to.email===city.email?'https://www.sofia.bg/en/web/guest/w/116749':to.email==='info@sofiacouncil.bg'?'https://council.sofia.bg/documents/d/guest/r-051_pr-1#page=3':null
 return `<small>До ${link(to.url,to.name+' · '+to.email)}${to.fallback?' · чрез района за препращане':''}${formal?' · общи запитвания. '+link(formal,'Официално подаване по ЗДОИ'):''}</small>`
}
export function ask(r,issue){
 const {to,subject,body}=draft(r,issue)
 return `<div class="requestBox">
 <a class="mailButton" ${issue?'':'id="ask"'} href="${esc(mailURL(to,subject,body))}">${issue?'Поискай обяснение':'Поискай справка'} ↗</a>
 <button class="text" data-letter="${r?.id||''}" data-question="${issue?.key||''}">Преглед и копиране</button>
 ${addressInfo(to)}</div>`
}
export function issueBox(issue,inline=false){
 const t=data.report.totals[0]
 return `<article class="issue" id="${inline?'inline-':''}flag-${issue.key}">
 <h3><span aria-hidden="true">!</span> ${esc(issue.title)}</h3>
 <div class="versus">${[issue.left,issue.right].map(([label,value])=>`<div><small>${esc(label)}</small><b>${esc(value)}</b></div>`).join('')}</div>
 ${issue.key==='sum'?`<details><summary>Как проверихме сбора?</summary>${t.items.map(v=>`<div class="pair"><span>${esc(v.category)}</span><b>${money(v.reported,t.currency)}</b></div>`).join('')}<small>Сборът е изчислен преди превалутирането и закръглянето. Проверяваме дали перата се застъпват.</small></details>`:''}
 <p>${esc(issue.question)}</p>
 <div class="proofLinks">${issue.proof.map(([url,name])=>link(url,name)).join(' ')}
 ${inline?'':issue.recordIds.map(id=>jump(id,ids[id].invoice?'Фактура № '+ids[id].invoice:ids[id].contract||ids[id].title)).join(' ')}</div>
 ${ask(ids[issue.recordIds[0]],issue)}</article>`
}
