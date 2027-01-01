import {roadModel,importedRoof} from './road-cars.js?v=motors21'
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
export function cityBus(m,trolley){
 const {side,end,box,shell,beam}=m
 const trim=trolley?0x205d90:0xf15d16,skirt=trolley?0xffd441:0xf56418
 box(0,.512,0,1.877,.584,11.681,black)
 shell([[.309,1.15,-5.868,5.818,.195],[.807,1.241,-5.974,5.98,.166],
        [1.029,1.243,-5.959,5.938,.125]],skirt)
 shell([[1.03,1.23,-5.947,5.925,.176],[2.637,1.233,-5.937,5.808,.17],
        [2.91,1.208,-5.917,5.624,.172]],black)
 shell([[2.91,1.22,-5.941,5.656,.161],[3.104,1.14,-5.835,5.55,.254]],trim)
 if(trolley){
  box(0,3.201,-1.8,1.841,.225,5.2,0xc1cccd)
  box(0,3.228,2.036,1.331,.242,1.64,steel)
  for(const s of both)box(s*1.092,3.189,-.73,.112,.329,8.615,trim)
  for(let k=0;k<8;k++)box(0,3.36,1.538+k*.14,1.083,.021,.051,carbon)
 }else{
  box(0,3.14,-.342,1.746,.164,3.089,0xc5c6c1)
  for(const z of [-3.84,3.65])box(0,3.133,z,.934,.097,.72,0xf4f3ef)
  for(let k=0;k<14;k++)box(0,3.227,.848-k*.17,1.213,.031,.083,carbon)
 }
 for(const s of both){
  for(let i=0;i<8;i++){
   const z=4.942-i*1.41
   if(s===-1&&[0,3,7].includes(i)){
    box(-1.248,1.457,z,.043,2.345,1.388,black)
    for(const k of both){
     const x=z+.322*k
     side(s,1.286,.47,x-.286,x+.285,1.99,white,'cabin')
     side(s,1.291,.78,x-.281,x+.28,.068,0xf5971e)
     box(-1.295,1.283,x+k*.276,.049,1.721,.028,steel)
    }
   }else{
    side(s,1.248,1.108,z-.661,z+.66,1.333,white,s===1&&!i?'side':['cabin','riders','glass','side','glass','riders','cabin','glass'][i])
    side(s,1.251,2.22,z-.661,z+.66,.038,black)
    side(s,1.252,1.002,z-.7,z+.7,.062,trolley?white:carbon)
    if(i===7)for(let j=0;j<6;j++)side(s,1.245,.456+j*.072,z-.63,z+.55,.043,carbon)
   }
  }
  box(s*1.237,2.804,0,.048,.132,11.316,trim)
  for(const z of [-3.35,3.09]){
   box(s*1.219,.559,z,.094,.582,1.076,black)
   box(s*1.234,.896,z,.095,.073,1.175,trim)
  }
  beam([s*1.11,2.708,5.57],[s*1.449,2.64,5.98],.049,black)
  box(s*1.45,2.377,5.965,.185,.52,.161,black)
  box(s*1.45,2.392,5.876,.148,.428,.016,steel)
  if(trolley){
   end(1,s*.902,.619,6.001,.316,.171,white,'light')
   end(-1,s*1.004,.468,-5.987,.167,.464,white,'stop')
   end(-1,s*.314,1.361,-6.018,.203,.205,carbon)
   beam([s*.322,1.38,-6.018],[s*.485,1.59,-6.018],.043,steel)
  }else{
   end(1,s*.9,.52,6.001,.291,.36,black)
   for(const y of [.544,.701])end(1,s*.901,y,6.013,.167,.119,white,'light')
   end(-1,s*1.036,.462,-6.006,.17,1.454,trim)
   for(const y of [.5,.715,1.638])end(-1,s*1.039,y,-6.014,.125,.173,white,'stop')
   for(const z of [-4.6,-1.86,1.11,4.24])side(s,1.254,.56,z-.07,z+.07,.056,0xffbd3f)
  }
  beam([s*.704,1.08,5.947],[s*.148,1.413,5.943],.034,black)
  if(trolley){
   box(s*.313,3.445,-.82,.204,.248,.972,carbon)
   beam([s*.303,3.52,-.65],[s*.32,5.598,-6.69],.061,0xc0ad83)
   beam([s*.316,5.59,-6.57],[s*.32,1.39,-6.014],.019,carbon)
   box(s*.32,5.6,-6.69,.115,.062,.36,black)
  }
 }
 end(1,0,1.045,5.968,2.195,1.47,white,'driver',-.123,-.1)
 end(-1,0,1.4,-5.983,2.03,1.041,white,'glass')
 for(const s of both)end(-1,s*.84,2.383,-5.995,.228,.045,white,'stop')
 end(-1,0,.817,-5.988,1.65,.536,trim)
 end(-1,0,.971,-5.995,1.284,.258,carbon,'grille')
 end(-1,0,1.197,-5.995,.224,.051,steel)
 end(-1,0,.596,-5.996,1.61,.393,carbon,'grille')
 for(const s of both)end(s,0,.412,s*6.002,.48,.118,white,'plate')
 end(1,0,.819,6.002,1.343,.094,steel,'grille')
}
