// All drawings are original diagrams. Only the charts use measured values.
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,alpha=1)=>`<path d="${d}" opacity="${alpha}"/>`
const ring=(x,y,r,fill='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const dot=(x,y,r=3)=>ring(x,y,r,'currentColor')
const text=(x,y,s,size=24)=>`<text x="${x}" y="${y}" font-family="Georgia,serif" text-anchor="middle" fill="currentColor" stroke="none" font-size="${size}">${s}</text>`
const matrix=(x,y,n=4)=>sequence(n*n,i=>ring(x+(i%n)*12,y+Math.floor(i/n)*12,2.1,i%3?'currentColor':'none'))
const grid=(n=8)=>sequence(n+1,i=>path(`M${30+120*i/n} 20v120M30 ${20+120*i/n}h120`,.52))
const diagrams={
 neuron:()=>sequence(3,i=>{
  const y=26+54*i
  return path(`M28 ${y}Q56 ${y} 76 80H86`)+ring(20,y,8)+dot(20,y)
 })+ring(99,80,22)+text(99,87,'Σ',22)+path('M121 80h37l-7-7m7 7-7 7M91 46V22h16v9h-8')+dot(164,80,4),
 chat:()=>path('M22 30h95v51H55L36 97V81H22ZM64 94v21h55l19 15v-15h14V66h-24M43 49h53M43 63h34')+dot(117,97)+dot(105,97)+dot(93,97),
 proof:()=>path('M31 27H65V60H96V28H151M31 120H65V60M30 90H65M96 60V97H127')+[[27,27],[27,120],[27,90],[151,28],[65,60]].map(([x,y])=>dot(x,y,5)).join('')+ring(137,97,20)+path('m128 96 7 7 12-15'),
 orbit:()=>sequence(4,i=>`<ellipse cx="90" cy="80" rx="74" ry="25" transform="rotate(${22+45*i} 90 80)"/>`)+dot(90,80,7)+dot(146,38)+dot(42,123),
 code:()=>text(90,97,'( (    ) )',58)+path('M90 33v35L68 95M90 68l22 27')+dot(90,33,5)+dot(90,68,4)+dot(68,95)+dot(112,95),
 checkers:()=>grid()+sequence(6,i=>ring(37.5+15*(i%3)*2+(i<3?0:15),i<3?42.5:117.5,5,i<3?'currentColor':'none')),
 molecule:()=>path('m28 64 30-22 33 16 28-23 32 27-16 42-38 15-21-19-33 10zM91 58l6 61M43 110l48-52 44 46M28 64l48 36')+[[28,64],[58,42],[91,58],[119,35],[151,62],[135,104],[97,119],[76,100],[43,110]].map(([x,y],i)=>dot(x,y,i%3?4:7)).join(''),
 robot:()=>path('M36 112h55V70H36ZM46 70V45h34v25M40 45V28h46v17zM64 28V15M28 112h73v12H28zM86 42l49 28M86 29l50-14M115 113h35v-34h-35Z')+ring(75,36,4)+ring(46,125,10)+ring(84,125,10)+path('M99 130h50l12-12V80',.46),
 winter:()=>sequence(6,i=>`<g transform="rotate(${i*60} 90 80)">${path('M90 80V22M72 34l18 13 18-13M80 53l10 9 10-9')}${dot(90,21)}</g>`),
 network:()=>sequence(4,i=>sequence(3,j=>path(`M26 ${40+39*j}L90 ${23+38*i}L154 ${40+39*j}`,.45)))+sequence(4,i=>dot(90,23+i*38,4))+sequence(3,i=>dot(26,40+i*39,5)+dot(154,40+i*39,5)),
 gammon:()=>path('M24 25H156V135H24ZM90 25v110')+sequence(6,i=>path(`M${24+i*22} 25l11 42 11-42m-22 110 11-42 11 42`,.6))+ring(35,42,6)+ring(35,55,6)+dot(120,74)+dot(128,82),
 chess:()=>path('M42 126h96l-5-13H58L42 126ZM65 113C63 84 89 83 92 61Q80 66 66 77L44 68 64 35 79 31 76 14 92 25 103 20 104 31Q146 52 126 113ZM99 42Q127 56 105 99M60 100h72M28 138h124')+dot(74,49),
 digits:()=>grid()+path('M45 42Q107 40 127 43L68 125M51 83h71')+dot(45,42)+dot(68,125),
 quiz:()=>matrix(41,36,3)+matrix(118,102,3)+text(89,105,'?',82),
 pixels:()=>sequence(3,i=>`<g transform="translate(${20+42*i} ${37-i*4}) skewY(16)" opacity="${1-i*.17}">${path('M0 0h46v76H0z')}${matrix(5,20)}</g>`),
 go:()=>grid()+[[3,1],[3,2],[5,4],[4,2],[6,3],[2,4],[4,5],[5,5],[4,4],[5,3],[3,4]].map(([x,y],i)=>ring(30+x*15,20+y*15,6.7,i%2?'#0c182b':'currentColor')).join('')+ring(75,80,10),
 attention:()=>sequence(5,i=>path(`M${25+28*i} 98Q90 -46 158 98M25 98Q99 ${30+i*18} ${51+i*26} 98`,.59))+sequence(6,i=>dot(25+26.6*i,100,5))+path('M20 120h40m10 0h18m12 0h58'),
 eye:()=>path('M13 80Q90-5 167 80Q90 165 13 80Z')+ring(90,80,33)+ring(90,80,17)+dot(90,80,7)+path('M90 7v26M90 127v26M46 80h88'),
 route:()=>path('M21 43l50-22 38 14 49-9v98l-41 13-60-15-36 12zM71 21 57 122M109 35l8 102',.5)+path('M37 99h44V60H138')+ring(37,99,7)+dot(138,60,6),
 protein:()=>sequence(11,i=>path(`M18 ${71+i*4}C24 -32 134 ${186-i*6} 116 97S${42+i*2} ${30-i*2} 73 66S156 54 134 ${120-i*7}S45 154 66 80`,.8-i*.05)),
 plasma:()=>sequence(12,i=>`<ellipse cx="90" cy="80" rx="${74-i*3}" ry="${48-i*2}" transform="rotate(${i*3-26} 90 80)" opacity=".74"/>`),
 matrix:()=>matrix(15,48)+matrix(125,48)+text(87,78,'×',35)+path('M67 114H113'),
 earth:()=>ring(90,80,62)+sequence(5,i=>`<ellipse cx="90" cy="80" rx="${9+i*12}" ry="62" opacity=".36" transform="rotate(25 90 80)"/>`)+sequence(11,i=>path(`M21 ${70+3*i}Q84 ${-12+i*7} 103 76T161 ${52+i*5}`,.81-i*.045)),
 points:()=>sequence(5,j=>sequence(5,i=>dot(31+i*26+(j%2)*13,34+j*22.52)))+path('M31 34h104l13 22-13 22 13 22-13 22H31l13-22-13-22 13-22ZM44 56h78L83 34 57 78h78l-26 44-39-66m13 66 39-66'),
 geometry:()=>ring(89,79,61)+path('M35 108 79 19 146 101ZM79 19l11 87m56-5L52 74M35 108l73-53M89 79l57 22')+dot(79,19)+dot(146,101)+dot(35,108)+dot(89,79),
 medal:()=>ring(72,73,45)+ring(72,73,38)+ring(107,88,45)+ring(107,88,38)+text(89,94,'✦',46),
 film:()=>sequence(3,i=>path(`M${14+i*52} 50h48v64h-48Z`)+ring(26+i*59,64+15*i,7))+path('M14 37H166M14 127H166'),
 curve:()=>path('M20 80H162M90 18v125M21 125C77 121 50 39 89 40S118 112 158 14M21 35C77 39 50 121 89 120S118 48 158 146')+dot(89,40)+dot(138,85),
 scatter:()=>path('M24 25 88 77 19 122M139 13 88 77l62 59M88 77l69-15M33 84l55-7')+ring(88,77,26)+dot(88,77,8),
 flow:()=>sequence(15,i=>path(`M16 ${42+6*i}C65 ${18+i*6} 78 71 107 81S148 ${48+i*6} 164 ${23+6*i}`,.5+i*.026))
}
export function illustration(m){
 if(m.id==='artificial-neurons')return neuron()
 return `<svg class="drawing" viewBox="0 0 180 160" role="img" aria-label="${m.illustration}">${diagrams[m.motif]()}</svg>`
}
function neuron(){
 return `<figure class="neuron" aria-label="Interactive example of a threshold neuron">
   <figcaption>Try it · Turn on two inputs to fire</figcaption>
   <div class="circuit">
    <svg viewBox="0 0 238 150" aria-hidden="true" preserveAspectRatio="none">
     ${sequence(3,i=>path(`M18 ${23+i*52} C65 ${23+i*52} 66 75 119 75`))}
     <circle cx="119" cy="75" r="24" fill="#0b192c"/>
     ${path('M143 75H210l-7-7m7 7-7 7')}
     ${ring(221,75,7)}
    </svg>
    ${sequence(3,i=>`<button aria-label="Input ${i+1}" aria-pressed="${i===0}">${i===0?1:0}</button>`)}
    <b>≥ 2</b>
   </div>
   <output>1 active · Output 0</output>
  </figure>`
}
export function wireNeuron(fig){
 const controls=[...fig.querySelectorAll('button')]
 function update(){
  const active=controls.filter((b,i)=>{
   const on=b.getAttribute('aria-pressed')==='true'
   fig.querySelectorAll('path')[i].classList.toggle('on',on)
   b.textContent=on?'1':'0'
   b.setAttribute('aria-label',`${b.textContent} · Input ${i+1}`)
   return on
  }).length
  fig.classList.toggle('firing',active>=2)
  fig.querySelector('output').textContent=`${active} active · Output ${active>=2?'1':'0'}`
 }
 controls.forEach(b=>b.onclick=()=>{
  b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))
  update()
 })
 update()
}
export function chart({chart:d}){
 if(!d)return ''
 let html
 if(d.kind==='atlas')html=`<b>${d.value}+ ${d.unit}</b><div class="dots" aria-hidden="true"></div><small>${d.legend}</small>`
 else if(d.kind==='points')html=`<b>${d.value} / ${d.max}</b><div class="ticks" style="--cells:${d.max}" aria-hidden="true">${sequence(d.max,i=>`<i class="${i<d.value?'on':''}"></i>`)}</div><small>${d.legend}</small>`
 else html=d.labels.map((label,i)=>`<div class="bar"><span>${label}</span><b>${d.values[i]}${d.kind==='error'?'%':''}</b><i style="--fill:${d.values[i]*100/d.max}%"></i></div>`).join('')
 return `<figure class="chart">${d.title?`<figcaption>${d.title}</figcaption>`:''}${html}</figure>`
}
