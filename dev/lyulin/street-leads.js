import {dist} from './world.js'
import {isPayment,siteOf} from './notebook.js?v=city4'

// These neighbours are fictional. Their prompts point at a public document
// and never supply a claim about a real official, contractor or location.
const prompts=[
 ['Съсед от входа','Прочетох числото и си изгубих очилата. Виж какво точно са платили.','Какво пише като основание за превода?'],
 ['Пътник на осмицата','Имам две спирки време. Кажи кой плаща и на кого отиват парите.','Кой е наредителят и кой получава сумата?'],
 ['Куриер','И за един пакет ми искат подпис. А за тази работа къде е протоколът?','Има ли документ за приемане на работата?'],
 ['Съсед с торби','За всичко си пазя касовата бележка. И тук трябва да има следа.','Има ли номер на фактура и по кой договор е?'],
 ['Съсед от парка','Всеки казва различна цена. Да не би да събират едни пари два пъти?','Коя сума е договорена и коя е преведена?'],
 ['Домоуправител','Един срок имаме за асансьора. Всяка година го подновяваме.','Кой е последният публикуван срок за изпълнение?']
]
export function neighbour(game){
 const {encounter:c,person:p}=game
 if(!c.free||c.wanted||game.stories.active||game.nav?.field)return
 return c.actors.filter(a=>a.model.visible&&!a.officer&&!a.fight&&!a.hit&&!a.dead&&!a.resident&&
  dist(p,a)<6.5&&c.sees(a,p)).sort((a,b)=>dist(p,a)-dist(p,b))[0]
}
export function localLead(game,rows){
 const a=neighbour(game)
 if(!a)return
 const near=game.sites.filter(s=>s.pin&&s.visit).sort((a,b)=>dist(a.pin,game.person)-dist(b.pin,game.person))
 const indexed=new Map()
 for(const r of rows){
  const key=siteOf(r)
  if(key&&isPayment(r)&&(!indexed.has(key)||indexed.get(key).date<r.date))indexed.set(key,r)
 }
 const site=near.find(s=>indexed.has(s.id))
 if(!site)return
 const prompt=a.shopping?3:Math.floor((a.noise||0)*93)%prompts.length
 const [who,line,question]=prompts[prompt]
 a.chatUntil=game.time+3.2
 const record=indexed.get(site.id)
 return {who,line,question,id:record.id,site:site.id,distance:Math.round(dist(game.person,site.pin))}
}
export function dossier(info,r){
 const site=siteOf(r)
 const shot=site&&info.album.find(p=>p.site===site&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.src))
 const noted=!!info.notes[r.id]?.trim()
 return {shot,noted,ready:!!(shot&&noted&&info.clips.includes(r.id))}
}
