// Public project geometry, independent of permit status, expenditure and
// cadastral boundaries. Coordinates are WGS84 [lat, lon] as used by Leaflet.
// ЦАИС 60947306, Geodezia/TP250.PDF, sheet 2/3. Stakeout points 1–8,
// EPSG:7801 → EPSG:4326. Slab only, no ramp or invented building height.
export const designs=[{
 id:'c-619962',order:'01263-2026-0020',parcel:'68134.4358.288',label:'Паркинг до бл. 957',
 center:[42.71602873,23.26418854],
 ring:[
  [42.71636358,23.26375321],[42.71624410,23.26363119],
  [42.71569074,23.26462769],[42.71581022,23.26474970],
  [42.71631928,23.26383300],[42.71632970,23.26384365],
  [42.71636168,23.26378605],[42.71635124,23.26377540]
 ],
 stage:'Обявена поръчка · 15.12.2026 г.',
 status:'За този обект не сме потвърдили разрешение за строеж или етап на изпълнение.',
 note:'При откриване на процедурата финансирането не е осигурено. Виж „02. Документация“, с. 4, т. 8. Прогнозата е за строителството. Разходите за проектиране са отделни.',
 shape:'Червеният пунктир показва основното тяло по проект на кота −3,15 м без рампите. Чертеж в архива на ЦАИС, Geodezia/TP250.PDF, лист 2/3, точки 1–8.',
 checked:'29.12.2026',
 links:[
  ['Поръчка и проектни файлове','https://app.eop.bg/today/619962'],
  ['Отчет на района за 2025 г. · с. 29','https://lyulin.sofia.bg/files/2026/02/otchet-georgi-todorov-lyulin-2025-v06.pdf#page=29'],
  ['Отчет за проектирането · с. 59','https://council.sofia.bg/documents/d/guest/r-726-pr-1-3#page=59'],
  ['Решение № 475 · с. 24','https://council.sofia.bg/documents/d/guest/r-475_pr-003#page=24']
 ]
}]

export function designDetails(design){
 const box=document.createElement('section')
 box.className='design-status'
 const line=(tag,text)=>{
  const el=document.createElement(tag)
  el.textContent=text;box.append(el)
  return el
 }
 line('strong',design.stage)
 line('p',design.status+' '+design.note)
 const more=document.createElement('details')
 box.append(more)
 const summary=document.createElement('summary')
 summary.textContent='Контур и документи · ПИ '+design.parcel
 more.append(summary)
 const info=document.createElement('p')
 info.textContent=design.shape+' Проверено на '+design.checked+' г.'
 more.append(info)
 for(const [name,url] of design.links){
  const a=document.createElement('a')
  a.href=url;a.textContent=name+' ↗';a.target='_blank';a.rel='noopener'
  more.append(a)
 }
 return box
}
