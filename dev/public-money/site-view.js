// The same public references in a game dossier and in the spending register.
// These are links to the original publishers. Never request third-party tiles,
// faces, panoramas or logos when a citizen opens a financial record.
const campus=n=>'https://commons.wikimedia.org/wiki/File:'+n+'-th_high_school,_Sofia,_BG.JPG'
const photos={
 w23740166:['Училището','https://33-ou.com/'],
 w16781455:['Училището','https://www.79su.bg/'],
 w17262498:['Галерия','https://dg47-nezabravka.com/материална-база/'],
 w92029085:['Фасада',campus(137)],
 w23736182:['Фасада',campus(96)],
 n401623964:['Метростанцията','https://www.metropolitan.bg/shema/galeriya-virtualna-razxodka/galeriya/liniya-1-snimki/lyulin'],
 'parcel-68134.4360.425':['Идеен проект','https://spasisofia.org/plan/lyulin-gradina/'],
 w240031918:['Виртуална разходка','https://37su.eu/'],
 w17340273:['Фасада',campus(40)],
 w778188567:['Двор','https://dg150.com/'],
 w30726814:['Двор','https://dg22-velikdenche.com/'],
 w1082690684:['Галерия','https://77ou-sofia.com/gallery/'],
 w17340575:['Фасада',campus(56)],
 w19057701:['Фасада',campus(97)],
 w30668140:['Галерия','https://sou90.org/90-sou/materialna-baza/'],
 w30736834:['Двор','https://dg35-sofia.com/za-nas/materialna-baza.html'],
 w871648517:['Галерия','https://www.197dg.com/за-нас/материална-база'],
 w16781147:['Двор','https://dg64sofia.com/gallery.php'],
 w17263683:['Двор','https://www.dg68-ranbosilek.com/index.php/materialna-baza/'],
 w17339808:['Галерия','https://dg86-asenbosev.com/our-gallery/'],
 n7179870249:['ДКЦ XII','https://www.dkc12.com/'],
 n7232194087:['Зала','https://lyulin.sofia.bg/dokumenti/kulturen-tsentar-lyulin/'],
 w317454959:['Галерия','https://dg32-bulgarche.com/za-nas/materialna-baza.html'],
 w17262376:['Фасада',campus(27)],
 'institution-41':['Строеж','https://stolica.bg/raion-liulin/napredva-izgrazhdaneto-na-noviya-korpus-kam-yaslata-v-zhk-lyulin'],
 w30736856:['Фасада','https://dg152.com/'],
 'institution-122':['Галерия','https://citybuild.bg/news/novata-detska-gradina-sineva-v-stolichniya-rayon-lyulin-veche-raboti-']
}

export function siteViews(point,place){
 if(!point||!Number.isFinite(point[0])||!Number.isFinite(point[1]))return []
 const [lat,lon,key]=point
 const params=new URLSearchParams({api:1,map_action:'map',center:[lat,lon].join(','),basemap:'satellite',zoom:place?.startsWith('бл.')?19:18})
 const links=[['Сателит','https://www.google.com/maps/@?'+params]]
 if(Object.hasOwn(photos,key))links.push(photos[key])
 return links
}

export function siteView(point,place){
 const root=document.createElement('div')
 root.className='site-view'
 const create=(tag,label,parent=root)=>{
  const el=document.createElement(tag)
  if(label)el.textContent=label
  parent.append(el)
  return el
 }
 const links=create('div')
 const show=create('button','3D модел',links)
 show.type='button'
 show.setAttribute('aria-expanded','false')
 for(const [label,url] of siteViews(point,place)){
  const a=create('a',label,links)
  create('span',' ↗',a).setAttribute('aria-hidden','true')
  if(label==='Сателит')a.setAttribute('aria-label','Сателит · Снимка отгоре на '+place+' в Google Карти')
  a.href=url
  a.target='_blank'
  a.rel='noopener noreferrer'
 }
 const panel=create('div')
 panel.hidden=true
 const status=create('div','',panel)
 status.setAttribute('role','status')
 let ready=false
 show.onclick=async()=>{
  panel.hidden=!panel.hidden
  show.setAttribute('aria-expanded',String(!panel.hidden))
  if(ready||panel.hidden)return
  ready=true
  status.textContent='Зареждане на модела…'
  try{
   const {picture}=await import('./isometric.js')
   const frame=create('div','',panel)
   frame.className='site-frame'
   const canvas=create('canvas','',frame)
   frame.hidden=true
   const caption=await picture(canvas,point,place?.startsWith('бл.'))
   if(!root.isConnected)return
   canvas.setAttribute('role','img')
   canvas.setAttribute('aria-label','Възстановка на района около '+place)
   status.textContent=''
   frame.hidden=false
   const note=create('small',(caption||'Ориентир · '+place+'.')+' Сградите са приблизителни. Снимките може да са от друг период.',panel)
   create('br','',note)
   for(const [name,url] of [
    ['© OpenStreetMap','https://www.openstreetmap.org/copyright'],
    ['Microsoft','https://github.com/microsoft/GlobalMLBuildingFootprints'],
    ['ODbL','https://opendatacommons.org/licenses/odbl/1-0/']
   ]){
    if(note.lastChild.tagName==='A')note.append(' · ')
    const source=create('a',name,note)
    source.href=url
    source.target='_blank'
    source.rel='noopener noreferrer'
   }
  }catch{
   panel.querySelector('.site-frame')?.remove()
   status.textContent='Моделът не се зареди. Опитай пак или отвори „Сателит“.'
   ready=false
  }
 }
 return root
}
