// A tiny game sound effect for devices with no local Bulgarian male voice.
// Hand-timed Bulgarian sounds, a pulsed larynx and resonant cavities. Upper
// case marks the stressed vowels. No audio files, microphone or network.
const scripts=[
 ['Знам си',[['знАм си',178,147],['правАта!',185,132],['тротоАрът',160,187],['да си',153,134],['тЪрси',184,135],['нЕговите!',165,89]]],
 ['Снимам те',[['снИмам те!',176,126],['ньАмаш',155,184],['прАво',174,122],['да ми',141,134],['пИпаш',181,149],['колАта!',176,96]]],
 ['Кво снимаш',[['квО',147,123],['снИмаш бе',149,111],['папарАк!',134,76]]],
 ['НЯМАШ ПРАВО',[['ньАмаш',161,191],['прАво',181,128],['да ми',143,134],['пИпаш',197,151],['колАта',183,130],['уЕ!',202,84]]],
 ['ТОВА Е ПОСЕГАТЕЛСТВО',[['товА е',148,178],['посегАтелство',165,137],['нат',146,132],['лИчна',180,138],['сОпственост!',182,96]]],
 ['ЩЕ ТЕ ОСЪДЯ',[['ште те',142,133],['осЪдьа!',192,112],['Искаш ли',194,143],['да',140,137],['вИдиш?',180,117]]],
 ['Аз съм за',[['Ас съм',178,147],['за пЕт',183,157],['минУти',182,148],['бЕ!',157,98]]],
 ['Тук си',[['тУк си',163,149],['паркИрах',180,126],['Оште',180,159],['преди да',163,143],['Има',186,150],['тротоАр!',161,97]]],
 ['Я дай',[['Я',130,115],['дАй да ти',135,106],['пУсна',147,122],['самолЕтен',136,104],['режИм!',129,82]]]
]
const vowel={
 а:[724,1295,2540],ъ:[560,1230,2420],е:[481,1880,2570],и:[295,2140,2890],
 о:[484,866,2410],у:[311,716,2270],й:[282,2160,2790],ь:[298,2110,2700]
}
const sonorant={м:[237,930,2180],н:[265,1540,2460],л:[343,1140,2630],р:[429,1390,1870]}
const closure={п:880,б:980,т:3900,д:3690,к:2460,г:2380}
const fricative={ш:3120,ж:2770,с:5500,з:4600,х:1330,ф:1380,в:1270}
const place={п:930,б:930,в:950,ф:1020,т:1720,д:1680,с:1660,з:1730,к:1770,г:1740,ж:1650,ш:1670,х:1110}
const cap=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
const smooth=x=>cap(x)**2*(3-2*cap(x))
export const rate=22050
export function shout(text){
 const parts=scripts.find(([key])=>text.startsWith(key))?.[1]
 if(!parts)return
 const segments=[]
 for(const [word,from,to] of parts){
  const letters=[...word.replaceAll(' ','').replace('Я','йА')]
  for(const [n,letter] of letters.entries()){
   const k=letter.toLowerCase(),strong=k!==letter
   const nasal=k==='м'||k==='н'
   const hz=vowel[k]||sonorant[k]||[235,place[k]||1300,2450]
   const v=!!vowel[k],stop=closure[k],hiss=fricative[k]
   const ms=stop?('бдг'.includes(k)?54:67):hiss?('шс'.includes(k)?99:k==='в'?61:78):
    k==='р'?51:k==='ь'?31:k==='й'?47:sonorant[k]?66:v?strong?119:78:k===' '?20:148
   const loud=v?(k==='й'||k==='ь'?.53:strong?1:.76):nasal?.67:sonorant[k]?.79:'бдгвзж'.includes(k)?.22:0
   const width=strong?1.13:n===letters.length-1||letters[n+1]==='!'?1.15:1
   const pitch=(i)=>from+(to-from)*i/letters.length
   segments.push({k,hz,stop,hiss,nasal,strong,loud,ms:ms*width,pitch:pitch(n),endPitch:pitch(n+1)})
  }
  segments.push({hz:[330,1120,2350],ms:28,loud:0,pitch:to,endPitch:to})
 }
 const seconds=segments.reduce((n,s)=>n+s.ms,0)/1000
 const speed=Math.min(1,Math.max(.77,(text.startsWith('Кво снимаш')?1.57:text.startsWith('Я дай')?2.54:/^(ТОВА|Знам си)/.test(text)?3.16:2.55)/seconds))
 const out=new Float32Array(Math.ceil(seconds*rate*speed)+1)
 const tail=new Float64Array(8),r=[77,106,154,270].map(b=>Math.exp(-Math.PI*b/rate))
 let phase=0,gate=1,prev=0,breath=0,seed=82,idx=0,peak=.001,noise1=0,noise2=0,shake=0
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
 const pi=Math.PI
 for(const [n,s] of segments.entries()){
  const a=segments[n-1]||s,b=segments[n+1]||s
  const samples=Math.floor(s.ms*rate*speed/1000)
  const center=s.hiss||s.stop||2500,rr=Math.exp(-pi*(s.stop?1130:1450)/rate),coef=2*rr*Math.cos(2*pi*center/rate)
  for(let i=0;i<samples;i++){
   const t=i/samples,ms=s.ms*t,back=s.ms-ms
   const edge=ms<back?a:b
   const blend=.5*smooth(1-Math.min(ms,back)/(s.loud&&edge.loud?46:27))
   const f0=.93*s.pitch+(s.endPitch-s.pitch)*t+(s.strong?29*Math.sin(pi*t):0)+shake
   phase+=f0/rate
   if(phase>=1){phase-=1;shake=random()*6;gate=.91+random()*.085}
   const air=random()
   // A firm closure, breath noise, and a slight rasp under emphasis.
   const pulse=phase<.32?Math.sin(phase*pi/.32):phase<.446?-2.54*Math.sin((phase-.32)*pi/.126):0
   const gain=s.loud+(edge.loud-s.loud)*.5*smooth(1-Math.min(ms,back)/17)
   let x=(pulse*gate+.045*air)*gain
   if(s.k==='р')x*=Math.sin(pi*t*1.6)**2
   for(let j=0;j<4;j++){
    const f=j===3?3630:s.hz[j]+(edge.hz[j]-s.hz[j])*blend
    const u=r[j],c=2*u*Math.cos(2*pi*f/rate)
    x=x*(1-c+u*u)+c*tail[j*2]-u*u*tail[j*2+1]
    tail[j*2+1]=tail[j*2];tail[j*2]=x
   }
   const wave=(x-.908*prev)*(.87-(s.hz[0]-260)*.00115)
   prev=x
   const noise=(1-rr)*air+coef*noise1-rr*rr*noise2
   noise2=noise1;noise1=noise
   const h=s.hiss?smooth(ms/14)*smooth(back/16)*('вфх'.includes(s.k)?.17:'зж'.includes(s.k)?.69:1.04):
    s.stop&&back<19?Math.exp((back-19)*.092)*1.18:0
   breath=.61*breath+.39*air
   const val=Math.tanh((wave+h*(noise+.042*air)*.44+breath*gain*.031)*.88)
   peak=Math.max(peak,Math.abs(val))
   out[idx++]=val
  }
 }
 for(let i=0;i<idx;i++)out[i]*=.83/peak
 return out
}
