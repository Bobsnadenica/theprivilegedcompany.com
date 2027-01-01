export const measures = {custody:'Задържане под стража',house:'Домашен арест',bail:'Парична гаранция',other:'Друга мярка',unknown:'За проверка'}
export const roles = {chair:'Председател',reporter:'Докладчик',member:'Член'}
export const outcomes = {conviction:'Осъждане',acquittal:'Оправдаване',dismissal:'Прекратяване'}
export const events = {prior:'Предходна мярка',hearing:'Следващо заседание',order:'Следващо определение',appeal:'Обжалване',reversal:'Отменена мярка',annulment:'Отменен краен акт',release:'Потвърдено освобождаване',allegation:'Последващо твърдение',charge:'Ново обвинение',...outcomes}
export const identifier = c=>c.title||'ВЧНД № '+c.ref
export const match = (str,q)=>q.toLocaleLowerCase('bg').split(/\s+/).every(word=>str.toLocaleLowerCase('bg').includes(word))
export function dateLabel(iso,long=false) {
  if(!iso) return 'Без потвърдена дата'
  if(iso.length===4) return iso+' г.'
  if(iso.length===7) return new Intl.DateTimeFormat('bg',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(iso))
  if(long) return new Intl.DateTimeFormat('bg',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(iso))
  return iso.split('-').reverse().join('.')+' г.'
}
export const money = b=>new Intl.NumberFormat('bg-BG').format(b.amount)+' '+(b.currency==='EUR'?'€':'лв.')
const newest=(a,b)=>b.date.localeCompare(a.date)
const byId=list=>new Map(list.map(t=>[t.id,t]))
const lastResult = events=>events.filter(e=>outcomes[e.type]||e.type==='annulment').at(-1)?.type
// Annual summaries and court directories are independent. There is deliberately
// no foreign key from a public summary to a judge, detailed docket, or party.
export function prepareOverview(data,courts){
  if(data.edition!=='overview'||Object.keys(data).sort().join()!=='asOf,edition,rosters,summaries') throw Error('Invalid public edition')
  const places=byId(courts)
  const cases=data.summaries.map(item=>{
    const {id,title,year,previous,measure,context,reason,risk,evidence,registry}=item
    const court=places.get(item.court)
    if(!court||!registry.startsWith(court.url+'bg/')||!/^\d{4}$/.test(year)||!Object.hasOwn(measures,measure)||!Object.hasOwn(measures,previous)) throw Error('Invalid summary')
    const current={date:year,previous,measure}
    return {id,title,court,current,context,reason,risk,evidence,registry,decisions:[current],
      search:[title,year,court.name,court.city,measures[measure],measures[previous],context,reason,risk].join(' ')}
  }).sort((a,b)=>newest(a.current,b.current))
  const profiles=data.rosters.flatMap(group=>{
    const court=places.get(group.court)
    if(!court||!group.url.startsWith(court.url+'bg/')) throw Error('Invalid directory')
    return group.names.map(name=>({name,court,id:court.id+'-'+name.toLowerCase().replaceAll(' ','-'),division:group.division,url:group.url}))
  }).sort((a,b)=>a.name.localeCompare(b.name,'bg'))
  return {cases,profiles,courts:[...courts].sort((a,b)=>a.city.localeCompare(b.city,'bg'))}
}
export function prepare(data,courts) {
  const judges=byId(data.judges), panels=byId(data.panels), places=byId(courts)
  const cases=data.cases.map(c=>{
    const decisions=data.decisions.filter(a=>a.case===c.id).sort(newest).map(a=>{
      const panel=panels.get(a.panel)
      return {...a,panel,members:panel.members.map(m=>({...judges.get(m.judge),roles:m.roles}))}
    })
    const later=data.events.filter(e=>e.case===c.id && e.type!=='prior').sort((a,b)=>a.date.localeCompare(b.date))
    const reversal=later.some(e=>['annulment','reversal'].includes(e.type))
    const result=lastResult(later)
    const subsequent=later.some(e=>['charge','allegation'].includes(e.type))
    const prior=data.events.filter(e=>e.case===c.id && e.type==='prior')
    const court=places.get(c.court)
    const search=[identifier(c),court.name,court.city,...decisions.flatMap(a=>[a.number,a.date,dateLabel(a.date),a.kind,measures[a.measure],...a.members.map(j=>j.name)])].join(' ')
    const changes=[...later,...data.corrections.filter(t=>t.case===c.id)].map(e=>e.verified||e.date)
    return {...c,court,decisions,current:decisions[0],prior,later,result,reversal,subsequent,search,updated:[...changes,c.updated].sort().at(-1)}
  }).sort((a,b)=>b.updated.localeCompare(a.updated)||newest(a.current,b.current))
  const profiles=data.judges.map(j=>{
    const associated=cases.map(c=>({...c,decisions:c.decisions.filter(d=>d.members.some(m=>m.id===j.id))})).filter(c=>c.decisions.length)
    const timeline=associated.flatMap(c=>c.decisions.map(a=>({...a,c,roles:a.members.find(m=>m.id===j.id).roles}))).sort(newest)
    return {...j,court:places.get(j.court),cases:associated,timeline}
  }).filter(j=>j.timeline.length).sort((a,b)=>a.name.localeCompare(b.name,'bg'))
  return {cases,profiles,sources:byId(data.sources),courts:[...courts].sort((a,b)=>a.city.localeCompare(b.city,'bg'))}
}
export function stats(cases){
  const acts=cases.flatMap(c=>c.decisions)
  const totals={all:acts.length,sample:cases.length,subsequent:cases.filter(c=>c.subsequent).length,released:acts.filter(a=>a.releasedOn).length}
  for(const key of Object.keys(measures)) totals[key]=acts.filter(a=>a.measure===key).length
  for(const key of Object.keys(outcomes)) totals[key]=cases.filter(c=>c.result===key).length
  totals.reversal=cases.filter(c=>c.reversal).length
  totals.unknownResult=cases.filter(c=>!outcomes[c.result]).length
  return totals
}
export function selectCases(cases,{q='',court='',metric=''}={}) {
  return cases.filter(c=>(!court||court===c.court.id)&&match(c.search,q.trim())&&(
    !metric||metric==='all'||(metric==='subsequent'&&c.subsequent)||(metric==='reversal'&&c.reversal)||c.result===metric||
    (metric==='unknownResult'&&!outcomes[c.result])||c.decisions.some(a=>a.measure===metric)))
}
export function chronology(c){
  if(c.title)return [{date:c.current.date,title:measures[c.current.previous]+' → '+(c.current.measure==='unknown'?'Непотвърдена мярка':measures[c.current.measure]),summary:c.risk}]
  return [
    ...c.prior,
    {date:c.opened,type:'opened',title:'Образувано въззивно дело',summary:identifier(c),source:c.sources[0]},
    {date:c.heard,type:'hearing',title:'Съдебно заседание',summary:c.court.name,source:c.sources[0]},
    ...c.decisions.slice().reverse().flatMap(a=>[
      {date:a.date,type:'order',title:a.kind+' № '+a.number,summary:measures[a.measure],source:a.sources[0]},
      ...(a.releasedOn?[{date:a.releasedOn,type:'release',summary:'Потвърдена дата на освобождаване',source:a.sources[0]}]:[])
    ]), ...c.later
  ].sort((a,b)=>a.date.localeCompare(b.date))
}
