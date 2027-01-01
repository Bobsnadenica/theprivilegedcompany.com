import {roadModel,importedRoof} from './road-cars.js?v=ride40'
// Local +Z points towards the front. Build each body as one shared mesh.
// Body dimensions exclude mirrors, aerials and the taxi beacon. Ground is y=0.
// Source sheets in README. These original meshes have fictional plates and liveries.
import {models,streetCar} from './motorpool.js?v=city20'
const paint=-1,black=0x141d25,steel=0xadb6ba,white=0xffffff,carbon=0x2f373c
const both=[-1,1]
export const variants=['hatch','estate','sedan','tourer','saloon','suv','taxi']
export const variant=n=>variants[(n*3+Math.floor(n/7))%variants.length]

// Template envelope and reference envelope (length, width, height in metres).
// Scale wheels and axles with the body to keep the contact patches grounded.
const proportions={
 hatch:[[4.232,1.832,1.56],[4.149,1.735,1.444]],       // Golf IV
 saloon:[[4.332,1.844,1.417],[4.471,1.739,1.415]],    // 320i E46
 sedan:[[4.332,1.844,1.497],[4.586,1.772,1.427]],    // A4 B7
 taxi:[[4.332,1.844,1.497],[4.25,1.742,1.534]],       // Logan I
 bus:[[12.004,2.486,3.104],[12.04,2.55,3.025]],       // ZK6126HGA
 trolley:[[12.004,2.486,3.104],[12,2.55,3.104]]       // 26Tr, collector height follows local wires
}
export function fitBody(root,type){
 const entry=proportions[type]
 if(!entry)return
 const [[l,w,h],[length,width,height]]=entry
 root.scale.set(width/w,height/h,length/l)
}

// Keep the walking surface aligned with the mesh, including the two
// windscreens. The curb lift is applied by the walking controller.
function profile(style){
 const long=style==='estate'||style==='tourer',utility=style==='suv',taxi=style==='taxi'
 const sport=style==='saloon'||style==='tourer'
 const roof=utility?1.716:long?1.536:sport?1.402:1.482
 const belt=utility?1.038:sport?.92:.964
 const rear=long||utility?-1.954:taxi?-1.618:-1.491,tip=long?-1.646:utility?-1.472:taxi?-1.174:-.864
 const top=utility?.431:sport?.195:.274
 return {long,utility,taxi,sport,roof,belt,rear,tip,top}
}
export const profiles=Object.fromEntries(variants.map(name=>[name,profile(name)]))
profiles.hatch={roof:1.545,belt:.96,rear:-1.89,tip:-1.52,top:.244}
export function carSurface(car,x,z){
 const style=variant(car.batch??car.bodyNumber??(car.id??0)+1)
 const depth=(x-car.x)*Math.sin(car.yaw)+(z-car.z)*Math.cos(car.yaw)
 if(roadModel(style))return importedRoof(style,depth)
 const {belt,roof,tip,top,rear}=profiles[style]
 const fit=proportions[style]
 const along=depth*(fit?fit[0][0]/fit[1][0]:1)
 const slope=Math.max(0,Math.min(1,(along-rear)/(tip-rear),(1-along)/(1-top)))
 return (belt+(roof+.015-belt)*slope)*(fit?fit[1][2]/fit[0][2]:1)
}

export function passengerCar(m,style,cheap,arches){
 if(models[style])return streetCar(m,style,cheap,arches,profiles[style])
 const {side,end,box,shell,beam}=m
 const {long,utility,taxi,sport,roof,belt,rear,tip,top}=profiles[style],h=roof-belt-.073
 const rail=utility||long,edge=utility?carbon:paint
 arches(m,.908,.33,1.31,.405,2.067,cheap)
 shell([[.72,.903,-2.085,2.048,.12],[.836,.922,-2.123,2.11,.183],
        [belt-.046,.884,-2.094,1.903,.165],[belt,.85,rear-.025,.995,.116]],paint)
 shell([[belt-.01,.855,rear,1.02,.083],[roof-.045,.729,tip,top,.143]],black)
 shell([[roof-.072,.735,tip-.059,top+.033,.116],[roof-.009,.705,tip,top,.146],
        [roof+.015,.606,tip+.104,top-.116,.162]],paint)
 end(1,0,belt,.997,1.49,h,white,'driver',top-.98,-.272)
 end(-1,0,belt,rear-.009,1.452,h,white,'glass',tip-rear-.034,-.263)
 for(const s of both){
  const b=style==='sedan'?-.236:-.305
  side(s,.86,belt+.012,b,.88,h-.009,white,s>0?'side':'glass',-.119,-.012,top-.94)
  side(s,.86,belt+.012,rear+.19,b-.085,h-.009,white,'glass',-.119,tip-rear+.037,-.015)
  side(s,.863,belt-.014,rear+.036,rear+.192,h+.02,paint,'plain',-.121,tip-rear+.015,tip-rear+.046)
  side(s,.863,belt-.014,.884,.953,h+.02,paint,'plain',-.122,top-.942,top-.942)
  if(rail)side(s,.864,belt,-1.323,-1.235,h,black,'plain',-.119,.097,.097)
  box(s*.917,.377,0,.065,.163,1.67,edge)
  box(s*.932,.83,-.25,.019,.02,3.012,sport?steel:carbon)
  box(s*.939,belt+.028,.675,.191,.107,.166,paint)
  box(s*.953,belt+.023,.586,.133,.071,.016,steel)
  for(const z of [-1.124,b+.126])box(s*.927,.854,z,.029,.041,.17,steel)
  if(rail){
   box(s*.574,roof+.017,(tip+top)*.5,.052,.076,top-tip-.116,carbon)
   box(s*.574,roof+.064,(tip+top)*.5,.047,.031,top-tip-.17,steel)
  }
  if(utility)for(const z of [-1.31,1.31]){
   for(let j=0;j<8;j++){
    const u=i=>[s*.93,.33+.413*Math.sin(i*Math.PI/8),z+.413*Math.cos(i*Math.PI/8)]
    beam(u(j),u(j+1),.072,carbon)
   }
  }
  const bumper=s*(s>0?2.037:2.071)
  box(0,.485,bumper,1.69,.351,.174,edge)
  box(0,.329,bumper,1.648,.085,.189,black)
  end(s,0,.415,s*2.166,.484,.107,white,'plate')
  for(const k of both)box(k*.813,.49,bumper*.981,.122,.278,.175,edge)
  const lamp=sport?.112:.18
  if(sport){
   end(1,s*.562,.638,2.132,.486,.18,black)
   for(const x of [.46,.647])end(1,s*x,.651,2.137,.134,.127,white,'light',-.009,-.018)
   end(1,s*.771,.664,2.139,.083,.086,0xffac45)
   side(s,.914,.825,-1.95,-1.164,.036,steel)
   beam([s*.861,belt+.006,rear+.19],[s*.821,belt+.107,rear+.165],.026,steel)
  }else end(1,s*.598,.65,2.133,.425,lamp,white,'light',-.024,-.027)
  end(1,s*.59,.619,2.135,.425,.026,steel)
  end(1,s*.568,.367,2.135,.314,.092,black)
  end(1,s*.62,.392,2.145,.128,.03,white,'light')
  if(taxi){
   end(-1,s*.738,.568,-2.138,.19,.349,white,'stop',.032,-.042)
   end(-1,s*.738,.721,-2.132,.166,.064,0xe1e1d5)
   end(-1,s*.443,.636,-2.14,.28,.039,black)
   for(let k=0;k<15;k++)side(s,.937,.718+.059*(k%2),-.849+k*.115,-.733+k*.115,.061,black)
  }else{
   end(-1,s*.558,.656,-2.136,.52,lamp,white,'stop',.006,-.047)
   end(-1,s*.526,.669,-2.141,.208,.042,steel)
  }
  side(s,.897,.652,-2.013,-1.841,lamp,0xb02c20)
  if(!cheap){
   for(const z of [b-.034,-1.374,.893])box(s*.925,.681,z,.012,.39,.016,carbon)
   beam([s*.703,belt+.009,1.015],[s*.651,belt-.075,1.726],.014,steel)
   box(s*.587,.276,-2.057,.122,.089,.148,steel)
  }
 }
 if(sport){
  for(const k of both)end(1,k*.137,.626,2.132,.244,.193,white,'grille')
 }else end(1,0,.602,2.145,.719,.191,steel,'grille',-.009,.052)
 end(1,0,.706,2.151,.103,.071,steel)
 end(-1,0,.693,-2.146,.092,.063,steel)
 end(-1,0,roof-.15,tip-.124,.386,.024,white,'stop')
 if(taxi){
  box(0,roof+.085,-.18,.591,.161,.251,0xffdb40)
  for(const s of both)for(let i=-2;i<=2;i++)box(.088*i,roof+.094,-.18+s*.128,.048,.078,.008,black)
 }
 if(!rail&&!taxi)beam([0,roof,-.58],[0,roof+.105,-.762],.041,black)
}

// A low-floor Sofia city bus and a two-pole trolley. Layout, lamps and
// roof gear are distinct, the two types share a 12 m swept envelope.
export function cityBus(m,trolley,cheap){
 const {side,end,box,shell,beam,quad}=m
 const orange=0xe86823,trim=trolley?0x155186:orange,skirt=trolley?0xf9bd29:orange
 const rubber=0x10151b,frame=0x192028,alloy=0xb9c6c7
 const wheels=[-3.35,3.09],radius=.551,half=1.245
 // A continuous rounded belt at the two ends. Profile rows taper the
 // bumper, angle the windscreen and roll the roof into the rain channel.
 // Keep the side below the sill open for real wheel wells.
 function belt(rows,col,sides=true){
  const n=cheap?3:6
  function ring([y,b,f,x,r]){
   const row=[]
   for(const [sx,sz] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
    const from=sx===sz?0:1
    for(let i=0;i<=n;i++){
     const a=(from?1-i/n:i/n)*Math.PI*.5
     row.push([sx*(x-r+r*Math.sin(a)),y,(sz===1?f:b)+sz*r*(Math.cos(a)-1)])
    }
   }
   return row
  }
  let a=ring(rows[0])
  for(const row of rows.slice(1)){
   const b=ring(row)
   for(let i=0;i<a.length;i++){
    if(!sides&&(i===n||i===3*n+2))continue
    const j=(i+1)%a.length
    quad(a[i],a[j],b[j],b[i],col,col===rubber?'rubber':'enamel')
   }
   a=b
  }
  return a
 }
 const sill=[1.046,-5.993,5.992,half,.253]
 // Recessed underslung chassis behind the arches.
 box(0,.64,0,1.94,.828,11.67,rubber)
 belt([[.256,-5.90,5.907,1.213,.22],[.319,-5.972,5.969,half,.25],
  [.633,-5.995,5.995,half,.252],sill],skirt,false)
 belt([sill,[1.21,-5.992,5.947,half,.255],[2.43,-5.978,5.84,half,.25],
  [2.91,-5.934,5.791,1.218,.241]],rubber)
 const lid=belt([[2.91,-5.934,5.791,1.218,.241],[3.016,-5.892,5.728,1.19,.25],
   [3.066,-5.848,5.664,1.14,.242],[3.086,-5.786,5.616,1.058,.214]],trim)
 for(let i=1;i<lid.length-1;i++)quad(lid[0],lid[i],lid[i+1],lid[0],trim,'enamel')
 // Sealed glass sections. The two leaves of each passenger door share
 // a recessed step, rubber edges, handrails and independent lower panes.
 const doors=[-4.674,.23,4.918]
 for(const s of both){
  function stripe(b,f){
   if(f<=b)return
   const steps=Math.ceil((f-b)/2.62)
   for(let i=0;i<steps;i++){
    const u=b+i*(f-b)/steps,v=b+(i+1)*(f-b)/steps
    side(s,half,.28,u,v,.768,trolley?skirt:white,trolley?'enamel':'vine')
    side(s,half+.003,.272,u,v,.056,0x443832)
    side(s,half+.005,.638,u,v,.012,0x863913)
    side(s,half+.006,.326,u,u+.012,.704,0x8e401f)
    if(!cheap){
     side(s,half+.007,.587,u+.073,u+.159,.014,steel)
     side(s,half+.007,.568,u+.073,u+.159,.018,carbon)
    }
   }
  }
  let from=-5.748
  for(const z of wheels){
   stripe(from,z-radius);from=z+radius
   const n=cheap?10:18
   // Follow the tyre with a rolled metal lip and an inner liner.
   for(let i=0;i<n;i++){
    function q(k,r,x=half){
     const t=k*Math.PI/n
     return [s*x,.469+r*Math.sin(t),z-r*Math.cos(t)]
    }
    const a=s===1?i+1:i,b=s===1?i:i+1
    const left=q(a,radius),right=q(b,radius)
    quad(left,right,[right[0],1.049,right[2]],[left[0],1.049,left[2]],skirt,'enamel')
    quad(q(a,.504,1.264),q(b,.504,1.264),left,right,rubber)
    quad(q(a,.504,.957),q(b,.504,.957),q(b,.504,1.264),q(a,.504,1.264),carbon)
   }
   for(const k of both)side(s,1.254,.26,z+k*.524-.029,z+k*.524+.029,.22,rubber)
  }
  stripe(from,5.748)
  const bounds=[-5.67,-4.47,-2.62,-.51,1.03,2.565,4.182,5.664]
  for(let i=0;i<bounds.length-1;i++){
   const b=bounds[i]+.024,f=bounds[i+1]-.024
   if(s<0&&(i===0||i===3||i===6))continue
   const quiet=i===1||i===4,t=i===6?'cabin':'riders'
   // On the boarding side the rear doors straddle the last pillar.
   const u=s<0&&i===1?-3.975:b
   if(quiet){
    const x=s*1.25,a=s>0?f:u,b=s>0?u:f
    quad([x,1.111,a],[x,1.111,b],[x,2.614,b],[x,2.614,a],0x75889d,t,.77,.33)
   }else side(s,1.25,1.111,u,f,1.503,0xc2cbd1,t)
   side(s,1.256,2.214,u,f,.036,rubber)
   side(s,1.258,2.201,u,f,.008,0x667380)
   if(!cheap){
    side(s,1.26,2.541,u+.062,u+.296,.039,0x7d878e)
    side(s,1.256,1.126,u,u+.009,1.46,0x536171)
   }
  }
  if(s<0)for(const z of doors){
   side(s,1.263,.255,z-.689,z+.689,2.432,rubber)
   side(s,1.266,.26,z-.651,z+.651,.043,steel)
   for(const k of both){
    const a=z+.323*k
    side(s,1.272,.392,a-.286,a+.286,2.155,white,'cabin')
    side(s,1.274,.627,a-.285,a+.285,.044,trolley?0xfcc742:0xb25721)
    side(s,1.275,1.814,a-.285,a+.285,.021,frame)
    side(s,1.278,.826,a-k*.217-.013,a-k*.217+.013,.923,0xa27b36)
    side(s,1.282,.39,a+k*.301-.012,a+k*.301+.012,2.14,0x384043)
    if(!cheap)for(const h of [.4,2.34])side(s,1.284,h,a+k*.301-.025,a+k*.301+.025,.14,carbon)
   }
   side(s,1.284,1.108,z-.734,z-.661,.078,0xe6b041)
   side(s,1.286,1.124,z-.716,z-.682,.042,0x426474)
  }
  side(s,1.254,1.045,-5.72,5.714,.019,frame)
  side(s,1.248,2.741,-5.68,5.59,.056,0x21272d,'metal')
  side(s,1.247,2.822,-5.68,5.59,.074,trim,'enamel')
  if(s===1)side(s,1.254,.41,-5.58,-4.084,.46,carbon,'grille')
  for(const z of [-5.564,-2.49,1.121,3.986]){
   side(s,1.259,.452,z-.093,z+.093,.064,0x68391f)
   side(s,1.264,.463,z-.072,z+.072,.042,0xffbb4a)
  }
  // Twin mirror arms, short on the driver's side.
  const length=s<0?6.29:6.084
  beam([s*1.082,2.642,5.795],[s*1.444,2.63,length],.039,rubber)
  beam([s*1.334,2.639,length-.078],[s*1.44,2.452,length],.024,frame)
  box(s*1.445,2.28,length,.182,.353,.108,rubber)
  box(s*1.445,2.28,length,.139,.417,.093,rubber)
  box(s*1.445,2.28,length,.16,.392,.11,rubber)
  box(s*1.445,2.28,length+.06,.117,.343,.012,frame)
  box(s*1.445,2.29,length-.068,.164,.366,.015,alloy)
  if(!cheap)box(s*1.445,2.138,length-.078,.164,.011,.01,black)
 }

 // A single curved windshield. UVs follow the wrap to keep the cab and
 // driver continuous across the front and both corner panes.
 function screen(x,t){
  const u=Math.abs(x)
  return [x,1.121+1.655*t,6.046-.146*t-.033*u*u-.078*u**8]
 }
 const n=cheap?12:22
 for(let i=0;i<n;i++){
  const x=(i/n-.5)*2.399,u=((i+1)/n-.5)*2.399
  quad(screen(x,0),screen(u,0),screen(u,1),screen(x,1),white,'windscreen',i/n,(i+1)/n)
 }
 for(const s of both){
  const lamp=s*.916
  const p=(x,t)=>{const a=screen(x,t);a[2]+=.025;return a}
  beam(p(s*.789,.041),p(s*.249,.093),.028,rubber)
  beam(p(s*.685,.099),p(s*.032,.083),.021,carbon)
  const light=(y,w,h,z,col,texture)=>{
   const at=(u,v)=>[lamp+s*u*w,y+v*h+u*.049,z]
   quad(at(-.5*s,0),at(.5*s,0),at(.6*s,1),at(-.38*s,1),col,texture)
  }
  light(.499,.369,.202,6.002,rubber,'rubber')
  light(.526,.314,.144,6.013,white,'light')
  end(1,lamp,.382,5.996,.218,.079,frame)
  end(1,lamp,.396,6.009,.143,.044,0xb7bbb9)
  for(let i=0;i<5;i++)end(1,s*(.785+i*.041),.81+i*.008,6.001,.021,.022,steel)
  beam([s*.552,.316,5.989],[s*.726,.724,6.003],.008,0x743c26)
  end(1,s*.783,.771,6.002,.092,.032,0xfcc379)
  end(-1,s*1.004,.438,-6.002,.16,1.219,rubber)
  for(const y of [.496,.724,1.419])end(-1,s*1.004,y,-6.013,.126,.177,white,'stop')
  end(-1,s*.875,2.489,-5.993,.297,.049,white,'stop')
 }
 end(1,0,.721,6,1.46,.014,0x833e19)
 end(1,0,.511,6.001,1.148,.019,0x9e451a)
 end(1,0,.878,6.002,.199,.115,black)
 end(1,0,.915,6.008,.144,.034,alloy)
 end(-1,0,1.437,-5.999,1.784,1.041,0x596777,'glass')
 for(const y of [.378,.793,1.139])end(-1,0,y,-6.007,1.656,.239,0x626568,'grille')
 for(const s of both){
  end(s,0,.374,s*6.019,.52,.138,black)
  end(s,0,.386,s*6.022,.488,.114,white,'plate')
 }
 if(trolley){
  box(0,3.201,-1.8,1.841,.225,5.2,0xc1cccd)
  box(0,3.228,2.036,1.331,.242,1.64,steel)
  for(let k=0;k<8;k++)box(0,3.36,1.538+k*.14,1.083,.021,.051,carbon)
  for(const s of both){
   box(s*1.092,3.189,-.73,.112,.329,8.615,trim)
   box(s*.313,3.445,-.82,.204,.248,.972,carbon)
   beam([s*.303,3.52,-.65],[s*.32,5.598,-6.69],.061,0xc0ad83)
   beam([s*.316,5.59,-6.57],[s*.32,1.39,-6.014],.019,carbon)
   box(s*.32,5.6,-6.69,.115,.062,.36,black)
  }
 }else{
  shell([[3.073,1.02,-.67,4.24,.144],[3.22,.964,-.47,3.993,.152],
    [3.281,.895,-.249,3.763,.165]],orange)
  for(const s of both)side(s,1.009,3.095,2.74,3.71,.13,carbon,'grille',-.045)
  for(const z of [-3.88,-1.95])box(0,3.123,z,.86,.084,.625,0xbab9b4)
  for(const z of [.6,1.6])box(0,3.289,z,1.573,.018,.884,carbon)
  if(!cheap)for(let k=0;k<16;k++)box(0,3.301,.19+k*.122,1.541,.019,.049,steel)
 }
}
