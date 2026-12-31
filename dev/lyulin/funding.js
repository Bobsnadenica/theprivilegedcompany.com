import {footprints,grounds,snapshot} from './footprints.js'

// The register includes stationery, food, utility bills, payments posted to
// the payer's address and works in adjacent parks. None identifies a facade.
export function buildingEvidence(item){
 const work=/ремонт|изграждане на STEM|строителни работи|укрепване на конструкцията|енергийно обновяване|подмяна на дограма/i
 const build=/(строеж|строителство|изграждане|реконструкция) на (нова? |ново )?(сграда|училище|детска градина|физкултурен салон)/i
 const works=item.contract&&['award','schoolDeal'].includes(item.kind)&&(work.test(item.bg)||build.test(item.bg))
 const grant=item.kind==='schoolGrant'&&item.scope==='project'&&item.paid>0
 if(!works&&!grant)return null
 const paid=grant||item.paid>0&&['contract','site'].includes(item.scope)
 const label=grant?'Финансиране':!paid?'Договор':item.scope==='site'?'Преводи за обекта':'Платено по договор'
 return {paid,grant,label,level:item.level==='check'?'check':paid?'paid':'planned'}
}

export function linkFunding(data,sites){
 if(data.timestamp!==snapshot)return
 const addresses=new Map(data.blockViews.map(v=>['w'+v.source.split('/').at(-1),v.block]))
 for(const site of sites){
  if(!site.pin)continue
  const records=site.items.flatMap(item=>{
   const proof=buildingEvidence(item)
   return proof?[{item,...proof}]:[]
  })
  if(!records.length)continue
  // Prefer documented transfers, then works over a grant for the same school.
  records.sort((a,b)=>Number(b.paid)-Number(a.paid)||Number(a.grant)-Number(b.grant)||b.item.year-a.item.year)
  const id=site.id,block=addresses.get(id)
  const matches=block!=null?[[block,Number(id.slice(1))]]:footprints[id]||[]
  const blocks=matches.filter(([i,way])=>data.blocks[i]?.[2]===way%997).map(row=>row[0])
  if(!blocks.length&&!grounds[id])continue
  // Use one evidence type for the coin, the selected facade and its label.
  // A payment posted to the payer's address may otherwise recolour a contract.
  site.level=records[0].level
  site.funding={records,blocks,area:grounds[id],primary:records[0]}
  // An extra picking surface for C109553, never a second ledger entry.
  // In particular, the STEM repair and payer-wide transfers aren't hall costs.
  const hall=data.school?.hall
  if(id==='w17340575'&&hall){
   const item=site.items.find(p=>p.id==='c-317967-context'&&p.contract==109553&&p.record?.dossier?.local==='РЛН23-ДГ55-77')
   if(item&&item.record.bills?.[0]?.total>0){
    const primary={item,label:'Договор за залата',level:item.level,paid:false}
    site.hall={...site,place:'56. СУ · Спортна зала',sportsHall:true,...hall.pin,pin:hall.pin,
     visit:data.tarnovo.visits.find(q=>q.id==='hall-56'),level:item.level,
     funding:{records:[primary],blocks:[hall.block],primary}}
   }
  }
 }
}
