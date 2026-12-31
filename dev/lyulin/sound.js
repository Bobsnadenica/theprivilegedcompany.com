import {shout,rate} from './shout.js?v=walk3'
const maleName=/(?:\b(?:male|borislav|ivan|georgi|stefan|nikolay|dimitar)\b|мъжки|борислав|иван|георги|стефан|николай|димитър)/iu
export function localVoice(voices,name){
 const bg=voices.filter(v=>/^bg([_-]|$)/i.test(v.lang)&&v.localService)
 if(name!=='Собственикът'&&name!=='Дядо Гошо')return
 return bg.find(v=>v.gender==='male'||maleName.test(v.name))
}

// All effects are synthesised locally. A muted game allocates no audio context.
export function createSound(){
 let ctx,noise,master,ambient,sleepTimer,enabled=false
 let speaking=null,lastLine=null,actor
 const lines=new Map()
 function perform(words){
  if(!lines.has(words)){
   const data=shout(words)
   if(!data)return
   const buffer=ctx.createBuffer(1,data.length,rate)
   buffer.copyToChannel(data,0);lines.set(words,buffer)
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain(),echo=ctx.createDelay(.2),wall=ctx.createGain()
  source.buffer=lines.get(words)
  gain.gain.value=1.38
  echo.delayTime.value=.071;wall.gain.value=.18
  source.connect(gain);source.connect(echo);echo.connect(wall)
  wall.connect(gain);gain.connect(master)
  source.onended=()=>{if(actor===source)actor=null}
  actor=source;source.start()
 }
 // Resolve Bulgarian speech on the device. Only scripted subtitles are
 // spoken. Do not fall back to reading Cyrillic in an unrelated language.
 function dialogue(line){
  if(!enabled)line=null
  if(line===lastLine)return
  lastLine=line
  if(actor){actor.stop();actor=null}
  if(speaking){try{globalThis.speechSynthesis.cancel()}catch{}speaking=null}
  if(!line)return
  const [,name,words]=line
  const older=name==='Дядо Гошо'
  try{
   const synth=globalThis.speechSynthesis
   const voice=localVoice(synth?.getVoices()||[],name)
   if(!voice||!globalThis.SpeechSynthesisUtterance){
    perform(words)
    return
   }
   const speech=new SpeechSynthesisUtterance(words.replaceAll('!','! ').trim())
   speech.lang='bg-BG'
   speech.voice=voice
   speech.pitch=older?.76:.93
   speech.rate=older?1:1.24
   speech.volume=1
   speech.onend=speech.onerror=()=>{if(speaking===speech)speaking=null}
   speaking=speech
   synth.speak(speech)
  }catch{if(!actor)perform(words)}
 }
 let lastFoot,step=0,left=false,nextUpdate=0,nextDrop=0
 const cooldown=new Map()
 const clamp=x=>Math.max(0,Math.min(1,x||0))

 function initialize(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Audio)return false
  ctx=new Audio()
  noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*2.7),ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  return true
 }
 function voice(kind,hz,q=1,spatial=false){
  const level=ctx.createGain()
  level.gain.value=0
  const pan=spatial&&ctx.createStereoPanner?.()
  if(pan)level.connect(pan).connect(master)
  else level.connect(master)
  let src,pitch
  if(kind==='noise'){
   src=ctx.createBufferSource()
   src.buffer=noise
   src.loop=true
   const filter=ctx.createBiquadFilter()
   filter.type='bandpass'
   filter.Q.value=q
   src.connect(filter).connect(level)
   pitch=filter.frequency
  }else{
   src=ctx.createOscillator()
   src.type=kind
   src.connect(level)
   pitch=src.frequency
  }
  pitch.value=hz
  return {src,pitch,volume:level.gain,pan:pan?.pan}
 }
 function enable(on){
  if(!!on===enabled)return enabled
  if(!on){
   enabled=false
   dialogue(null)
   const now=ctx.currentTime
   master.gain.cancelScheduledValues(now)
   master.gain.setTargetAtTime(0,now,.008)
   for(const v of ambient)v.src.stop(now+.06)
   ambient=null
   // Leave time for one-shot sources to expire, so resuming can't replay them.
   sleepTimer=setTimeout(()=>{if(!enabled)ctx.suspend().catch(()=>{})},1600)
   return false
  }
  try{
   if(!ctx&&!initialize())return false
   try{globalThis.speechSynthesis?.getVoices()}catch{ /* Optional voice warm-up. */ }
   clearTimeout(sleepTimer)
   ctx.resume().catch(()=>{})
   master=ctx.createGain()
   master.gain.value=0
   master.connect(ctx.destination)
   master.gain.setTargetAtTime(.42,ctx.currentTime,.025)
   ambient=[voice('noise',370,.64),voice('triangle',47),voice('sine',96),
    voice('noise',160,.88),voice('noise',1340,9),voice('sine',197),voice('noise',2840,.61),
    voice('noise',330,1.5,true),voice('triangle',725,1,true),voice('noise',810,1.28,true)]
   ambient[6].src.playbackRate.value=.833
   for(const v of ambient)v.src.start()
   cooldown.clear()
   step=0;nextUpdate=nextDrop=0
   enabled=true
  }catch{enabled=false}
  return enabled
 }

 // A short pitch sweep with independent attack and decay. The envelope reaches
 // silence before the node is stopped, including when a sound is interrupted.
 function hit(kind,hz,end,volume,duration,delay=0,attack=.008,q=1){
  const {src,pitch,volume:gain}=voice(kind,hz,q)
  const t=ctx.currentTime+delay
  pitch.setValueAtTime(hz,t)
  pitch.exponentialRampToValueAtTime(end,t+duration)
  gain.setValueAtTime(0,t)
  gain.linearRampToValueAtTime(volume,t+attack)
  gain.exponentialRampToValueAtTime(.0001,t+duration)
  src.start(t,kind==='noise'?Math.random()*2:0)
  src.stop(t+duration+.01)
 }
 function knock(t,amount){
  hit('sine',128,42,amount,.24,t,.005)
  hit('noise',650,120,amount*1.35,.15,t,.004,.7)
 }
 function bell(t,volume){
  hit('noise',4200,1700,.048,.045,t,.002)
  for(const [hz,g,d] of [[944,1,.78],[1492,.48,.56],[2460,.28,.31],[3538,.18,.16]])
   hit('sine',hz,hz*.995,volume*g,d,t,.003)
 }
 function play(event){
  if(!enabled)return
  const now=ctx.currentTime
  if(now<(cooldown.get(event)||0))return
  const delay={horn:.33,bell:.36,bump:.28,scrape:.32,crash:.35,thud:.34,wood:.3,rail:.086,pet:.65,finish:1.2}[event]||.12
  cooldown.set(event,now+delay)
  switch(event){
   case 'buzz':
    for(const t of [0,.205]){
     hit('triangle',163,108,.13,.18,t,.026)
     hit('noise',820,365,.055,.16,t,.017,1.8)
    }
    break
   case 'wiper':
    for(const t of [0,.19]){
     hit('noise',1400,3800,.16,.13,t,.014,.96)
     hit('triangle',420,186,.14,.08,t+.11)
    }
    break
   case 'latch':
    hit('noise',2800,640,.22,.07)
    knock(.055,.18)
    hit('triangle',260,164,.047,.19,.06)
    break
   case 'tap':
    hit('noise',650,280,.32,.11)
    hit('triangle',181,87,.2,.17)
    break
   case 'alarm':
    for(const t of [.09,.29]){
     hit('triangle',902,1245,.12,.17,t)
     hit('sine',1804,2490,.063,.17,t)
    }
    break
   case 'shutter':
    hit('noise',4300,1070,.39,.09,0,.002,.68)
    hit('noise',1250,3350,.24,.093,.083,.002,.88)
    hit('triangle',960,450,.13,.051)
    break
   case 'punt':
    knock(0,.35)
    hit('noise',1500,4400,.15,.13)
    hit('sine',730,1830,.11,.44,.03,.046)
    hit('sine',1830,325,.12,.51,.43,.041)
    break
   case 'clack':
    for(const [t,v] of [[0,.285],[.41,.148],[.54,.063]]){
     hit('noise',2450,724,v,.096,t,.001)
     hit('triangle',1140,360,v*.58,.078,t,.002)
    }
    break
   case 'enter':case 'exit':
    hit('noise',1650,630,.19,.12)
    hit('triangle',362,270,.048,.15)
    knock(.13,event==='enter'?.29:.21)
    hit('noise',2460,860,.16,.09,.157)
    break
   case 'horn':
    // Two detuned reeds, with a shallower release than the percussive sounds.
    for(const hz of [372,463]){
     const {src,pitch,volume}=voice('sawtooth',hz*.95)
     pitch.setTargetAtTime(hz,now,.011)
     volume.setTargetAtTime(.086,now,.011)
     volume.setTargetAtTime(0,now+.186,.019)
     src.start()
     src.stop(now+.31)
    }
    break
   case 'bell':bell(0,.15);bell(.128,.093);break
   case 'pet':
    for(const [t,hz] of [[0,490],[.216,565]]){
     hit('noise',1200,480,.22,.21,t,.035,1.8)
     hit('triangle',hz,hz*.37,.12,.225,t,.031)
     hit('triangle',hz*1.9,hz*.91,.06,.19,t,.024)
    }
    break
   case 'rail':
    knock(0,.134);hit('noise',1360,450,.12,.083)
    break
   case 'wood':
    knock(0,.43);hit('noise',1900,540,.32,.3,.012,.003,1.3)
    hit('triangle',211,59,.15,.25)
    break
   case 'swing':
    hit('noise',520,1450,.075,.16,.03,.067,.68)
    break
   case 'whistle':
    for(const hz of [1880,1950])hit('sine',hz,hz*1.08,.034,.42,.12,.064)
    break
   case 'radio':
    hit('noise',2900,1750,.082,.25,0,.005,2.1)
    for(const t of [.06,.21])hit('sine',1120,1130,.055,.12,t,.008)
    hit('noise',2400,1050,.1,.23,.33,.007,1.9)
    break
   case 'cuffs':
    for(const delay of [0,.16]){
     hit('noise',4100,1600,.19,.09,delay,.004,1.9)
     hit('triangle',1630,640,.076,.08,delay+.014)
    }
    break
   case 'thud':
    knock(0,.29);hit('noise',380,140,.17,.21)
    break
   case 'scrape':
    knock(0,.19);hit('noise',3070,1300,.24,.31)
    hit('triangle',870,590,.048,.3)
    break
   case 'snap':
    knock(0,.27)
    hit('noise',3700,1100,.22,.14,0,.003,1.3)
    hit('sine',940,610,.067,.21,.03)
    hit('noise',1900,560,.105,.18,.38)
    break
   case 'rubble':
    knock(0,.53)
    hit('noise',900,85,.51,.51,0,.003,.6)
    for(let i=0;i<6;i++)hit('noise',1700+i*320,260,.174-i*.015,.16,.08+i*.087,.001,1.2)
    break
   case 'shatter':
    hit('noise',7100,1800,.21,.23,.027,.003,1.3)
    for(let i=0;i<9;i++){
     const hz=4200+2000*Math.sin(i*12)
     hit('sine',hz,hz*.92,.038,.086,.092+.058*i)
    }
    break
   case 'crash':
    knock(0,.54);knock(.09,.27)
    hit('noise',1940,110,.48,.54,0,.002,.68)
    hit('noise',5380,3130,.21,.3,.08)
    for(let i=0;i<4;i++)hit('sine',1920+i*494,1910+i*490,.056,.145,.116+i*.054)
    break
   case 'bump':
    knock(0,.37)
    hit('noise',1800,410,.18,.32,.017)
    break
   case 'deliver':
    knock(0,.2)
    hit('noise',970,3750,.22,.29,.02,.08,.8)
    hit('sine',1550,1540,.072,.15,.182,.014)
    break
   case 'jump':
    hit('noise',230,1100,.21,.23,0,.03,.69)
    break
   case 'stop':
    hit('noise',2020,660,.19,.72,0,.059)
    knock(.26,.12)
    break
   case 'finish':
    knock(0,.19)
    // Flutter of paper and a single celebratory tram bell.
    for(let i=0;i<8;i++)hit('noise',1100+Math.random()*2600,700,.085,.29,i*.081,.027)
    bell(.14,.16)
    break
  }
 }

 function update(dt,type,speed,throttle,nearTram,rain=false,gait,rpm,game,look=0){
  if(!enabled)return
  const now=ctx.currentTime,v=Math.abs(speed||0)
  if(type==='foot'&&v>.35){
   const foot=gait==null?null:Math.floor(gait*2)
   if(foot==null)step+=Math.min(.1,dt)*v/(.74+.12*v)
   if(foot==null?step>=1:lastFoot!=null&&foot>lastFoot){
    step%=1;left=!left
    const force=.054+.061*clamp(v/6)
    hit('noise',left?860:1050,390,force,.145,0,.004,.73)
    hit('sine',left?112:123,57,force*.67,.123)
   }
  }else if(type==='bike'&&v>1){
   // A soft freewheel ratchet while coasting, spaced by distance.
   step+=v*dt
   if(step>.55&&throttle<.05){
    step%=.55
    hit('noise',3700,2300,.034,.031)
   }
  }else step=0
  lastFoot=gait==null?null:Math.floor(gait*2)
  if(now<nextUpdate)return
  nextUpdate=now+.043
  const car=type==='car'||type==='van',tram=type==='tram',gas=clamp(throttle)
  const rail=tram?clamp(v/7):clamp(nearTram)*.56
  const move=clamp(v/22),wind=.5+.5*Math.sin(now*.63)
  const hz=(car&&rpm?23+rpm*.018:(type==='van'?35:41)+v*2.2+gas*15)+Math.sin(now*6)*.68
  function adjust(i,pitch,level,tau=.076){
   ambient[i].pitch.setTargetAtTime(pitch,now,tau)
   ambient[i].volume.setTargetAtTime(level,now,tau)
  }
  adjust(0,298+wind*116+move*490,.056+wind*.017+move*.067,.21)
  adjust(1,hz,car?.034+gas*.055+move*.013:0)
  adjust(2,hz*2.008,car?.026+gas*.04:0)
  adjust(3,124+move*180,car?.094+gas*.139:rail*.115)
  adjust(4,1280+Math.sin(now*1.28)*71+v*6,rail*.083,.17)
  adjust(5,tram?135+v*12:178+rail*56,rail*.047,.14)
  // Filter the fine patter through cabin glass. Irregular impacts provide
  // texture above the steady wash without a repeating sample of raindrops.
  const outside=type==='foot'||type==='bike'
  adjust(6,(outside?2840:1270)+wind*198+move*420,rain?.026+.007*wind+.018*move:0,.14)
  // Keep the spatial mix constant in cost. Rotate the stereo image with
  // the camera, letting distance and the car cabin attenuate each source.
  let traffic,patrol,walker,td=32,pd=86,wd=6
  const p=game?.player
  if(p&&!game.passage&&!game.lens?.deck){
   for(const t of game.traffic){
    const d=Math.hypot(p.x-t.x,p.z-t.z)
    if(t.speed>1&&d<td){traffic=t;td=d}
    if(d<pd&&(t.service==='линейка'||t.service==='патрул'&&game.encounter.wanted)){patrol=t;pd=d}
   }
   if(outside)for(const a of game.encounter.actors){
    if(!a.model.visible||a.dead||a.hit||a.pace<.4)continue
    const d=Math.hypot(p.x-a.x,p.z-a.z)
    if(d<wd){walker=a;wd=d}
   }
  }
  function pan(i,q,d,pitch,level){
   const side=q?((q.z-p.z)*Math.sin(look)-(q.x-p.x)*Math.cos(look))/Math.max(.5,d):0
   ambient[i].pan?.setTargetAtTime(Math.max(-1,Math.min(1,side)),now,.087)
   adjust(i,pitch,level*(outside?1:.56),.073)
  }
  pan(7,traffic,td,190+(traffic?.speed||0)*25,.089*(1-td/32)**2)
  pan(8,patrol,pd,810+225*Math.sin(now*6.2),.061*(1-pd/86)**2)
  pan(9,walker,wd,930,.058*(1-wd/6)**2*Math.max(0,Math.sin(now*14))**4)
  if(rain&&now>=nextDrop){
   nextDrop=now+.096+Math.random()*.38
   const pitch=(outside?3400:1770)*(.8+Math.random()*.62)
   hit('noise',pitch,pitch*.45,.022+.019*Math.random(),.064+Math.random()*.054,0,.002,1.56)
  }
 }
 return {enable,play,update,dialogue}
}
