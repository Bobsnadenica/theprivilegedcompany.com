import {t as ui} from './language.js?v=morning1'
// A field report belongs to one contract. Never add amounts from a nearby
// ledger or compare a gross transfer with a net award.
import {date,money} from '../public-money/model.js'

export const difference=(a,b)=>(Math.round(a*100)-Math.round(b*100))/100

export function findings(r){
 const price=r.amended??r.agreed
 const reported=r.report&&r.paid!=null
 const priceLabel=r.amended!=null?'След анекс':'Договорено'
 const paidLabel='Платено по отчет'
 const sum=v=>v==null?'Няма данни':money(v)
 const status=r.closed?r.state+' · '+date(r.closed):
  r.until?'Срок · '+date(r.until):'Няма отчет за приключване в справката'
 const evidence=['ЦАИС ЕОП '+r.tender,'C'+r.id,'F-'+r.notice,
  ...r.annexes.map(n=>'C'+n),...(r.report?['F-'+r.report+' · IV.6']:[])].join('   /   ')
 let result
 if(reported&&price!=null){
  const delta=difference(r.paid,price)
  result=delta===0?'Отчетеното плащане съвпада с договорената цена.':
   'Платени са '+money(Math.abs(delta))+(delta<0?' по-малко':' повече')+' от договореното.'
 }else if(r.amended!=null&&r.agreed!=null){
  const delta=difference(r.amended,r.agreed)
  result='Цената се променя от '+money(r.agreed)+' на '+money(r.amended)+
   ' ('+(delta>0?'+':'')+money(delta)+').'
 }else if(r.previous&&r.until){
  result='Срокът е променен от '+date(r.previous)+' на '+date(r.until)+'.'
 }else result='Провери в ЦАИС ЕОП за отчет за изпълнението и платената сума.'
 return {priceLabel,price:sum(price),paidLabel,paid:sum(reported?r.paid:null),status,result,evidence}
}

// Capture only the rendered game on the actual shutter frame, before WebGL
// releases its drawing buffer. No device camera, recording or upload.
export function fieldPhoto(canvas){
 const frame=document.createElement('canvas')
 frame.width=1200;frame.height=604
 const ctx=frame.getContext('2d',{alpha:false})
 const scale=Math.max(frame.width/canvas.width,frame.height/canvas.height)
 const w=frame.width/scale,h=frame.height/scale
 ctx.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)*.425,w,h,0,0,frame.width,frame.height)
 return frame
}

export function printReport(task,r,frame){
 const out=document.createElement('canvas')
 out.width=1200;out.height=1420
 const c=out.getContext('2d',{alpha:false})
 const ink='#0b1c2b',cream='#fff9ea',muted='#b6ccdc',mint='#84f6da',gold='#ffd164'
 function rect(x,y,w,h,tone){c.fillStyle=tone;c.fillRect(x,y,w,h)}
 function type(value,x,y,size,color=cream,max=1080,weight=750){
  c.font=weight+' '+size+'px Arial, sans-serif';c.fillStyle=color;c.fillText(ui(value),x,y,max)
 }
 function wrap(value,y,px,color){
  c.font='750 '+px+'px Arial, sans-serif'
  if(c.measureText(value).width<=1070)return type(value,60,y,px,color)
  // Balance two lines and keep each currency amount together.
  const words=value.split(' ')
  let split=1,score=Infinity
  for(let i=1;i<words.length;i++){
   const left=c.measureText(words.slice(0,i).join(' ')).width
   const right=c.measureText(words.slice(i).join(' ')).width
   const cost=Math.max(left,right)+(/^(№|в|за|на|от|с|и|·)$/.test(words[i-1])?96:0)
   if(cost<score){score=cost;split=i}
  }
  type(words.slice(0,split).join(' '),60,y,px,color)
  type(words.slice(split).join(' '),60,y+px*1.14,px,color)
 }
 const f=findings(r)
 rect(0,0,out.width,out.height,ink)
 c.drawImage(frame,0,0)
 const shade=c.createLinearGradient(0,408,0,605)
 shade.addColorStop(0,'#0b1c2b00');shade.addColorStop(1,ink)
 rect(0,408,1200,197,shade)
 rect(46,45,366,68,gold)
 type('ЛЮЛИН  /  НА ТЕРЕН',68,91,31,ink,320,900)
 type('КАДЪР ОТ ИГРАТА',867,558,25,cream,285)
 type(task.name+'   /   Договор C'+r.id+' от '+date(r.date),60,629,31,mint)
 wrap(ui(r.title),703,48,cream)
 rect(60,799,1080,2,'#345162')
 for(const [x,title,value,color] of [[60,f.priceLabel,f.price,cream],[630,f.paidLabel,f.paid,gold]]){
  type(title,x,860,34,muted)
  type(value,x,929,54,color,510)
 }
 type('Суми в евро без ДДС',60,983,30,muted)
 wrap(f.result,1042,36,mint)
 type((r.company.includes(' · ')?'Фирми по договора':'Изпълнител')+' · '+r.company,60,1151,34,cream)
 type('Изпълнение · '+f.status,60,1208,34,cream)
 rect(60,1253,1080,2,'#345162')
 type(f.evidence,60,1310,30,muted)
 type('app.eop.bg/today/'+r.tender,60,1369,35,gold)
 const a=document.createElement('a')
 a.download='lyulin-C'+r.id+'.jpg'
 a.href=out.toDataURL('image/jpeg',.91)
 a.click()
}
