import {date,sources,esc,link} from './model.js'

// The reviewed project may include several lots, a prior tender and multiple
// versions of the budget. Only pick an individual contract when unambiguous.
export function execution(row,group,matched){
 const records=group?.records||[row]
 const contracts=records.filter(r=>r.contract&&(r.agreed!=null||r.amended!=null))
 const contract=matched||(!row.month&&contracts.includes(row)?row:
  !group?.grant&&contracts.length===1?contracts[0]:null)
 const dossier=(contract||row).dossier
 const notice=sources[dossier?.startNotice]
 const completion=records.find(r=>['Изпълнено според районния отчет','Изграден според отчета'].includes(r.status)||
  r.status.includes('отбелязан като изпълнен'))
 const project=contract||group?.grant||records.find(r=>r.type==='project')||row
 const plannedEnd=project.plannedEnd||(['project','schoolGrant'].includes(project.type)||contract?project.end:null)
 const term=dossier?.term
 const completedOn=contract?.completedOn
 // An elapsed planned date or even a full payment is not a completion event.
 let stage='',stageSource
 if(completedOn){
  stage='Договорът е приключен на '+date(completedOn)
  stageSource=sources[contract.source]
 }else if(completion){
  stage=completion.type==='civic'?'Изпълнен според „Решава София“':'Изпълнен според отчета за '+completion.year+' г.'
  stageSource=sources[completion.source]
 }else if(notice){
  stage='Строителството е започнало'
  stageSource=notice
 }else if(contract||project.type==='project'||project.type==='schoolGrant'||term){
  stage='Няма данни за завършване'
 }else if(!row.month&&row.status==='Без избран изпълнител')stage=row.status
 return {contract,contracts,stage,stageSource,notice,plannedEnd,term,
  endSource:sources[project.endSource||project.source],termSource:sources[dossier?.source],
  completed:!!(completedOn||completion),completedOn}
}

export function projectTerms(work){
 const {stage,completed,notice,stageSource,plannedEnd,term,endSource,termSource}=work
 if(!stage)return ''
 const source=notice?link(notice.url,'Първа копка · '+date(notice.date)):
  completed&&stageSource?link(stageSource.url,'Документ'):''
 const end=plannedEnd?date(plannedEnd):''
 return `<section class="work-status" aria-label="Изпълнение">
  <div class="work-stage${completed?' is-done':''}"><b>${esc(stage)}</b>${source}</div>
  ${notice?'<div class="work-state">Завършването не е потвърдено.</div>':''}
  ${end?`<div class="work-end"><span>Планиран край</span>${link(endSource.url,end)}</div>`:''}
  ${term?`<div class="work-term">${link(termSource.url,notice?'Анекс № 1':'Срок')} · ${esc(term)}</div>`:
    !end&&!completed&&work.contract?'<div class="work-term">Срокът не е посочен в справката.</div>':''}
 </section>`
}
