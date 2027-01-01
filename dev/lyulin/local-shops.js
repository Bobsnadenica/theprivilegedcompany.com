import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,rand} from './world.js'

// Names and positions come from the map. Shop fittings, signs and interiors
// are illustrative. No opening hours, products or prices are asserted.
const cream=0xfff0ce,white=0xf6f7f4,brass=0xc6a271,wood=0x8c5937,ink=0x202c33,silver=0x9ca6a8
const displays=['coffee','dining','bread','counter','medicine','produce','shelves','office','salon','fashion','flowers','tech','workshop','bank','entrance','books','parcels','home','clinic','gym']
const groups={
  coffee:'cafe coffee tea ice_cream confectionery pastry bubble_tea',
  dining:'restaurant bar pub nightclub biergarten wine',
  bread:'bakery',
  counter:'fast_food food_court pizza takeaway',
  medicine:'pharmacy chemist medical_supply hearing_aids nutrition_supplements',
  clinic:'veterinary dentist doctors clinic optician hospital',
  produce:'greengrocer fruit vegetables supermarket marketplace farm',
  shelves:'convenience deli grocery food beverages alcohol butcher dairy tobacco kiosk variety_store pet baby_goods toys cleaning_supplies nuts seafood houseware yes',
  salon:'hairdresser beauty cosmetics spa massage tattoo',
  fashion:'clothes shoes fashion bags sports boutique jewellery tailor second_hand fabric',
  flowers:'florist garden_centre',
  tech:'electronics mobile_phone computer telecommunication telecommunications mobile_phone_accessories electronics_repair',
  workshop:'car_repair car_parts car_wash car repair bicycle tyres motorcycle motorcycle_parts',
  bank:'bank money_transfer bureau_de_change',
  books:'books stationery library copyshop',
  gym:'sports_centre fitness_centre',
  home:'furniture bathroom_furnishing interior_decoration flooring doors carpet bed lighting windows tiles hotel',
  parcels:'post_office hardware doityourself hvac',
}
const families=new Map()
for(const [id,names] of Object.entries(groups))for(const name of names.split(' '))families.set(name,id)
const palettes={
  coffee:[0x1e5348,0x743c31,0x322d33,0x7d4237], dining:[0x6a2634,0x152e37,0x21403c,0x372b2d],
  bread:[0x6f3823,0x9b442f,0x22544f], counter:[0xb13926,0x7b201e,0x272d36],
  medicine:[0x08764e,0x006a6a,0x216853], produce:[0x4c6229,0x216145,0xa84d25],
  shelves:[0x9a2928,0x345280,0x196357], salon:[0x473948,0x632748,0x473e35],
  fashion:[0x181b24,0x073f50,0x593652],flowers:[0x236052,0x874057,0x345139],
  tech:[0x0d4059,0x245d9c,0x92343e],workshop:[0x374555,0x574a40,0x862f27],
  bank:[0x063e60,0x826127,0x087064],office:[0x354e6b,0x33444d,0x184d64,0x6b4540],
  parcels:[0x2a4669,0x913331,0x174c60],home:[0x354854,0x804d33,0x375146],
  clinic:[0x125882,0x366476,0x248796],gym:[0x273446,0x762d2d,0x413244],
  books:[0x126052,0x623841,0x3f454a]
}
// Preserve recognizable colour families without importing logo graphics.
const fasciaColors=new Map([
  ['Банка ДСК',0x087848],['UniCredit Bulbank',0xac202d],['ОББ',0x0b458c],
  ['Fibank',0x154977],['Postbank',0x213e67],['TBI Bank',0xc44a21],
  ['EasyPay',0xa12a39],['А1',0xb92324],['A1',0xb92324],['Yettel',0x143948],
  ['Vivacom',0x663794],['Speedy',0xb51d27],['Еконт',0x21449b],
  ['Minimart',0x255548],['SOpharmacy',0x217456]
])
function storefront(site){
  const name=String(site.name||site.brand||'').trim().normalize('NFC')
  const type=/^(Баничар|Пекар)/i.test(name)?'bread':families.get(site.category)||'office'
  let seed=812
  for(const ch of site.generic?site.id:name)seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0
  const colors=palettes[type]
  const color=fasciaColors.get(name)??colors[seed%colors.length]
  const classic=['coffee','dining','bread','salon','fashion','flowers','books'].includes(type)
  const light=type==='medicine'||seed%5===1
  const face=light?(classic?cream:white):color
  const letters=light?color:(classic?cream:white)
  return {site,name,type,color,face,letters,classic,seed}
}

// Twenty original shop-window scenes, each behind a second layer of
// reflections in the shader. All lights share the same emissive channel.
function interior(c,id,seed){
  const random=rand(seed+724)
  const pick=arr=>arr[Math.floor(random()*arr.length)]
  const goods=['#b34738','#d5993d','#ded68c','#6f925c','#568090','#c6bdad','#f4e3b2','#77403a']
  const dark='#272624',black='#1e2529',oak='#956340',light='#ffeaba'
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,color,rotation=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,rotation,0,Math.PI*2);c.fill()
  }
  function poly(color,...points){
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();c.fillStyle=color;c.fill()
  }
  function shade(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function vase(x,y,scale,flowers){
    c.save();c.translate(x,y);c.scale(scale,scale)
    for(let j=0;j<25;j++){
      const u=random()*49-24,v=-26-random()*45
      poly('#436241',-3,-16,u,v,3,-16)
      oval(u,v,6,14,pick(['#305631','#53733a','#476e37','#81953a']),u*.058)
      if(flowers)oval(u,v-8,6,6,pick(['#ffd77c','#fead87','#b33758','#f7e3dd']))
    }
    poly(pick(['#af6843','#95563d','#9c9181']),-16,-27,16,-27,12,0,-12,0)
    rect(-18,-31,36,6,'#cb9272')
    c.restore()
  }
  const warm=['dining','coffee','bread','books','flowers','salon'].includes(id)
  rect(0,0,512,256,shade(0,256,black,warm?'#b97849':'#7f9093','#373735'))
  poly('#171d21',0,0,72,48,72,194,0,246)
  poly('#2a3134',512,0,441,48,441,194,512,246)
  rect(0,193,512,75,shade(193,62,'#393634','#766c60','#302d29'))
  for(let i=-4;i<=4;i++)poly('#161f253a',251+i*36,193,253+i*36,193,262+i*81,256,258+i*81,256)
  if(warm){
    for(let i=0;i<512;i+=14)rect(i,53,3,144,'#31180c33')
    for(const x of [99,243,405]){
      const y=43+random()*30
      rect(x-1,0,2,y,black)
      const glow=c.createRadialGradient(x,y,4,x,y,70)
      glow.addColorStop(0,'#ffb946bb');glow.addColorStop(1,'#ffab3a00')
      rect(x-71,y-71,142,142,glow)
      poly(black,x-6,y-16,x+6,y-16,x+23,y,x-23,y)
      oval(x,y,21,4,light)
    }
  }else{
    for(let i=0;i<3;i++){
      const n=19+i*14
      rect(53+i*45,n,402-i*90,5-i,'#fffde5')
    }
  }
  if(id==='medicine'||id==='shelves'||id==='books'){
    const books=id==='books',pharma=id==='medicine'
    for(let j=0;j<4;j++){
      const y=96+j*36
      rect(0,y-31,512,33,pharma?'#6a8781':dark)
      for(let x=0;x<512;){
        const w=books?5+random()*8:10+random()*19,h=14+random()*16
        const hue=pick(goods)
        rect(x,y-h,w-1,h,pharma?'#f5f2e7':hue)
        rect(x,y-h+4,w-2,3,pharma?pick(['#27775c','#275da5',hue]):'#fff0d384')
        rect(x,y-h,3,h,'#101c2442')
        x+=w
      }
      rect(0,y,512,5,pharma?'#ceeddd':'#b68a61')
    }
    for(let x=12;x<510;x+=123)rect(x,59,5,154,pharma?'#eeeacc':oak)
    if(pharma){
      rect(40,181,445,69,'#d7e8d8');rect(38,179,449,7,'#65bd96')
      rect(125,149,58,33,'#20272b');rect(317,149,58,33,'#20272b')
    }
  }else if(id==='bread'||id==='produce'){
    const bread=id==='bread'
    for(let i=0;i<4;i++){
      const y=210-i*39
      rect(0,y-38,512,39,shade(y-38,39,'#231f1b','#583b2b','#271c15'))
      for(let j=0;j<4;j++){
        const hue=pick(['#c33a21','#ec9e26','#92ae38','#93a933','#9a2333','#d36a2b'])
        const count=bread?5:10
        for(let row=0;row<2;row++)for(let k=0;k<count;k++){
          const x=j*129+7+(k+random()*.38)*119/count,v=y-24+row*14+random()*5
          c.save();c.translate(x,v)
          if(bread){
            c.rotate(-.53-random()*.53)
            const radius=11+random()*6
            oval(2,3,radius+2,9,'#231508aa')
            oval(0,0,radius,7.6,shade(-8,16,'#efa963','#bd5b20','#d68b37','#71350f'))
            for(let f=-1;f<=1;f++){
              oval(6*f,-1,1.9,5.3,'#873a16',.66)
              oval(6*f+.6,-1.7,1.3,4.7,'#f8cb7c',.66)
            }
          }else{
            const r=5+random()*4,skin=c.createRadialGradient(-r*.36,-r*.51,0,0,0,r)
            skin.addColorStop(0,'#fecf76');skin.addColorStop(.31,hue)
            skin.addColorStop(.68,hue);skin.addColorStop(1,'#481c0b')
            oval(1,2,r+1,r+.7,'#281309ac');oval(0,0,r,r,skin)
            if(k%2===0)oval(-1,-r*.64,2.1,1,'#31532e',-.4)
          }
          c.restore()
        }
        rect(j*129,y-37,5,39,shade(y-33,37,'#d99c57','#583217'))
        rect(j*129+8,y-6,106,5,'#402916a3')
      }
      rect(0,y,512,8,shade(y,8,'#dba869',oak,'#432610'))
      for(let j=0;j<4;j++){
        const x=129*j+51
        rect(x,y-2,24,10,'#eee1c6')
        rect(x+3,y,17,2,'#443531');rect(x+3,y+4,11,2,'#82513b')
      }
    }
  }else if(id==='coffee'||id==='dining'||id==='counter'){
    rect(60,75,392,82,dark)
    if(id==='counter'){
      for(let j=0;j<4;j++){
        const x=65+98*j
        rect(x,80,87,68,pick(['#633d24','#b23625','#9b6b34']))
        oval(x+40,116,29,25,'#e3ac56');oval(x+40,116,20,16,'#a34026')
      }
    }else{
      for(let x=70;x<450;x+=17){
        const h=12+random()*16
        rect(x,120-h,10,h,pick(goods));rect(x+3,114-h,4,11,'#484629')
      }
      rect(62,120,389,5,oak)
    }
    rect(0,155,512,60,'#502f22');rect(0,151,512,9,'#b88655')
    for(let j=0;j<3;j++){
      const x=75+j*175
      for(const s of [-1,1]){
        rect(x+55*s-14,159,27,51,'#693327')
        rect(x+47*s-14,208,34,10,'#9b5039')
        rect(x+47*s,218,6,26,black)
      }
      rect(x-4,189,8,50,black);oval(x,239,24,5,black)
      oval(x,187,57,9,'#d4a674')
      vase(x,186,.39,true)
      rect(x+22,174,11,11,light);oval(x+28,184,10,2,'#ffeece')
    }
  }else if(id==='salon'){
    for(let j=0;j<3;j++){
      const x=89+j*170
      rect(x-49,70,98,91,'#ceaf78')
      rect(x-45,74,90,83,shade(75,84,'#93b7b6','#f3e5cb','#687175'))
      for(let k=0;k<6;k++)for(const s of [-1,1])oval(x+s*50,76+k*15,3,3,light)
      rect(x-76,150,152,8,'#704638')
      rect(x-4,193,8,34,'#caccbe');oval(x,228,27,5,'#aaa79d')
      rect(x-35,135,70,62,black);rect(x-34,184,68,16,'#4e3732')
    }
  }else if(id==='flowers'){
    for(let i=0;i<3;i++){
      const y=134+i*51
      rect(0,y,512,12,oak)
      for(let j=0;j<9;j++)vase(24+j*58,y,.56+random()*.68,true)
    }
  }else if(id==='fashion'){
    rect(0,78,512,5,black)
    for(let i=0;i<17;i++){
      const x=i*31
      rect(x,81,3,15,'#b9c3c6')
      poly(pick(goods),x-14,99,x,93,x+14,99,x+16,199,x-18,199)
    }
    rect(0,95,512,145,'#10182261')
    for(const x of [122,365]){
      oval(x,73,15,20,'#ebd3b3');rect(x-5,83,10,17,'#e0c3ac')
      rect(x-15,179,9,47,'#d2bda6');rect(x+6,179,9,47,'#d2bda6')
      poly(pick(['#e4d7c3','#8a444e','#d0a469']),x-25,100,x,94,x+25,100,x+17,137,x+36,190,x-36,190,x-17,137)
      rect(x-19,133,38,5,dark)
    }
  }else if(id==='tech'||id==='workshop'){
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const x=6+i*127,y=65+j*77
      rect(x,y+68,123,6,black)
      if(id==='tech'){
        rect(x,y,118,66,black)
        rect(x+5,y+5,108,55,shade(y,64,pick(goods),'#a4d5e0','#244567'))
        poly('#183947',x+5,y+60,x+35,y+19,x+72,y+55,x+89,y+34,x+113,y+60)
      }else{
        oval(x+55,y+34,34,34,black);oval(x+55,y+34,19,19,'#b9c3c6');oval(x+55,y+34,13,13,dark)
      }
    }
  }else if(id==='parcels'){
    for(let i=0;i<3;i++){
      const y=108+i*55
      for(let x=0;x<482;){
        const w=30+random()*51,h=32+random()*18
        rect(x,y-h,w,h,pick(['#ab7848','#d59f67','#ae7341','#956039']))
        rect(x+w*.5,y-h,5,h,'#e1ba7d')
        rect(x+3,y-h+5,10,7,'#f1e7cb')
        x+=w+3
      }
      rect(0,y,512,5,'#c89e66')
    }
    for(let i=0;i<4;i++)rect(26+i*148,60,8,183,'#28495d')
  }else if(id==='home'){
    rect(136,66,235,77,'#dfd2b5')
    rect(141,71,225,67,shade(71,67,'#7aa6b5','#dec892','#2d554a'))
    for(let x=46;x<475;x+=228){
      rect(x,139,193,65,'#645549')
      rect(x+9,131,84,66,'#aa8e74');rect(x+98,131,84,66,'#aa8e74')
      rect(x-4,164,203,41,'#877564')
      rect(x+11,178,171,15,'#b29d88')
      for(const d of [6,180])rect(x+d,205,8,14,dark)
    }
    vase(256,220,1.15,false)
  }else if(id==='clinic'){
    rect(35,51,433,99,'#d7e3df')
    for(let x=83;x<484;x+=85)rect(x,52,4,91,'#879892')
    rect(89,116,317,77,'#eae3db');rect(80,115,335,11,'#1b7a89')
    rect(181,78,62,38,dark);vase(431,221,1.73,false)
    for(let x=0;x<4;x++){
      rect(31+x*90,160,63,53,'#418695')
      rect(26+x*90,197,72,16,'#3b5f6b')
      rect(33+x*90,213,5,21,black);rect(86+x*90,213,5,21,black)
    }
  }else if(id==='gym'){
    rect(10,55,481,133,shade(55,133,'#43555e','#849494','#344353'))
    for(let x=0;x<3;x++){
      rect(30+x*171,193,132,19,black)
      poly(black,123+x*171,201,138+x*171,201,107+x*171,99,95+x*171,99)
      rect(72+x*171,95,58,25,dark)
      rect(78+x*171,100,45,11,'#819794')
    }
  }else if(id==='entrance'){
    rect(109,55,291,138,shade(55,138,'#495558','#182127'))
    for(let j=0;j<4;j++){
      rect(93+j*39,50+j*29,321-j*78,5,light)
      for(const k of [-1,1])rect(253+k*(157-j*38),56+j*29,6,135-j*29,dark)
    }
  }else{
    for(let j=0;j<3;j++){
      const x=66+j*137
      rect(x,64,109,91,'#6d8589')
      for(let l=0;l<12;l++)rect(x,64+l*7,109,3,'#d9d7c4')
      rect(x+38,127,47,30,black);rect(x+57,157,8,20,black)
    }
    rect(12,172,476,62,'#b2aa98');rect(8,166,484,9,dark)
    if(id==='bank')rect(15,188,460,12,'#15566c')
    vase(68,229,1.42,false)
  }
  rect(0,0,512,256,shade(0,256,'#172a344d','#3f607035','#19364866','#121b2690'))
  for(let j=0;j<5;j++){
    const u=j*121+random()*57
    poly('#aecfe01c',u,0,u+24,0,u-57,256,u-81,256)
  }
}

// One atlas no matter how many businesses. Store only letters used by this
// dataset. Both fonts include Cyrillic. Letter spacing uses measured advances.
const flat=.54,metal=.62,glass=.7,sign=.8,glow=.88,glyph=1
function atlas(entries,low){
  const scale=low ? .625 : 1,canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048*scale
  const c=canvas.getContext('2d')
  c.scale(scale,scale)
  const tile=(x,y,w,h,pad=3)=>[(x+pad)/2048,1-(y+h-pad)/2048,(x+w-pad)/2048,1-(y+pad)/2048]
  const panes=new Map()
  for(const [i,id] of displays.entries()){
    const x=i%5*408,y=Math.floor(i/5)*256
    c.save();c.translate(x,y);c.scale(408/512,1)
    c.beginPath();c.rect(0,0,512,256);c.clip()
    interior(c,id,i)
    c.restore()
    panes.set(id,tile(x,y,408,256,5))
  }
  c.fillStyle='#fff';c.fillRect(0,1024,2048,64)
  const solid=tile(848,1044,12,12)
  const characters=[new Map(),new Map()]
  for(const {name,classic} of entries)for(const ch of name)characters[+classic].set(ch,null)
  const count=characters[0].size+characters[1].size
  let size=94
  while(Math.floor(2048/size)*Math.floor(960/size)<count)size--
  const cols=Math.floor(2048/size)
  c.fillStyle='#fff';c.textBaseline='alphabetic'
  let n=0
  for(const [id,alphabet] of characters.entries()){
    c.font='bold '+Math.floor(size*.73)+'px '+(id?'Georgia, serif':'Arial, sans-serif')
    for(const ch of alphabet.keys()){
      const x=n%cols*size,y=1088+Math.floor(n/cols)*size
      const step=Math.min(.86,c.measureText(ch).width/size)
      c.fillText(ch,x+size*.0625,y+size*.735,size*.86)
      alphabet.set(ch,{step,uv:tile(x,y,size,size,1)})
      n++
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=low?2:4
  const material=new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.39})
  // Opaque cutouts share one draw with the fascia, metal hardware, glowing
  // tubes and glass. Material class lives in the fourth vertex channel.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float finish=vColor.a;
      float roughnessFactor=finish<.58?.82:finish<.66?.39:finish<.74?.19:.51;
      float metalnessFactor=finish>.58&&finish<.66?.54:.0;
      float localEmission=finish<.66?.0:finish<.74?.41:finish<.84?.24:finish<.94?2.45:.72;
      totalEmissiveRadiance=diffuseColor.rgb*localEmission;
    `).replace('#include <metalnessmap_fragment>','')
  }
  return {material,panes,characters,solid}
}

// Indexed flat facets, with positions baked into district coordinates.
// The local positive Z axis is the outside normal of the entrance wall.
function batch(a){
  const xyz=[],rgb=[],uv=[],index=[],paint=new T.Color()
  let x,z,nx,nz
  function orient(site){
    x=site.door[0];z=site.door[1];nx=site.outside[0];nz=site.outside[1]
  }
  function quad(p,q,r,s,color,kind=flat,tile=a.solid){
    const first=xyz.length/3
    paint.setHex(color)
    const red=Math.round(paint.r*255),green=Math.round(paint.g*255),blue=Math.round(paint.b*255)
    for(const [u,v,w] of [p,q,r,s]){
      xyz.push(x+nz*u+nx*w,v,z-nx*u+nz*w)
      rgb.push(red,green,blue,Math.round(kind*255))
    }
    const [l,b,h,t]=tile
    uv.push(l,b,h,b,h,t,l,t)
    index.push(first,first+1,first+2,first,first+2,first+3)
  }
  function face(u,v,d,w,h,color,kind,texture){
    quad([u-w/2,v,d],[u+w/2,v,d],[u+w/2,v+h,d],[u-w/2,v+h,d],color,kind,texture)
  }
  function box(u,v,d,w,h,depth,color,kind){
    const l=u-w/2,r=u+w/2,t=v+h,k=d-depth
    face(u,v,d,w,h,color,kind)
    quad([l,v,k],[l,v,d],[l,t,d],[l,t,k],color,kind)
    quad([r,v,d],[r,v,k],[r,t,k],[r,t,d],color,kind)
    quad([l,t,d],[r,t,d],[r,t,k],[l,t,k],color,kind)
    quad([l,v,k],[r,v,k],[r,v,d],[l,v,d],color,kind)
  }
  function label(name,u,v,d,width,height,color,classic){
    const letters=Array.from(name,ch=>a.characters[+classic].get(ch))
    const advance=letters.reduce((sum,ch)=>sum+ch.step+.019,0)
    // On narrow fascias, keep the full name and wrap at the central space.
    if(width/advance<height*.39&&name.includes(' ')){
      const split=Array.from(name.matchAll(/ /g)).reduce((best,m)=>
        Math.abs(name.length/2-m.index)<Math.abs(name.length/2-best)?m.index:best,0)
      if(split){
        label(name.slice(0,split),u,v+height*.184,d,width,height*.51,color,classic)
        label(name.slice(split+1),u,v-height*.184,d,width,height*.51,color,classic)
        return
      }
    }
    const h=Math.min(height,width/advance*1.23),w=Math.min(h,width/advance)
    let offset=u-advance*w*.5
    for(const ch of letters){
      face(offset+.4375*w,v-.484*h,d,w,h,color,glyph,ch.uv)
      offset+=(ch.step+.019)*w
    }
  }
  function build(){
    const geo=new T.BufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Uint8BufferAttribute(rgb,4,true))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,a.material)
    mesh.receiveShadow=true
    mesh.name='Neighbourhood storefronts'
    return mesh
  }
  return {quad,face,box,label,build,orient}
}

const cornerSigns=['ЕКОНТ','Premium New Home','ВХ. А','ВХ. Б']
function cornerShop(g,a,entry,low){
  const {face,box,label}=g
  const {site,name,type,color}=entry
  const courier=site.id==='n11964287569'
  const trim=0x293039,w=site.width-.08
  // The colonnade is proud of the shop doors, below the continuous
  // upper band of office glazing. The stripe follows the real fascia.
  box(0,.01,.139,w,3.54,.15,trim,metal)
  face(0,.071,.151,w-.16,2.52,courier?0xe0e7e8:0xaab8c5,glass,a.panes.get(type))
  face(0,.071,.176,1.12,2.28,0x98abb2,glass,a.panes.get('entrance'))
  for(const s of [-1,1]){
    for(const k of [.59,1.66])box(s*k,.04,.206,.067,2.49,.082,trim,metal)
    box(s*(w/2-.16),0,.42,.328,3.62,.45,trim,metal)
  }
  box(0,2.304,.219,w,.051,.081,trim,metal)
  box(.426,.849,.245,.031,.529,.061,silver,metal)
  box(0,2.53,.39,w-.54,1.028,.168,courier?white:color,sign)
  label(courier?cornerSigns[0]:name,0,3.042,.403,w-1.11,1.035,courier?0x224688:white,false)
  // The long glass frontage shares the boulevard shop's orientation.
  // Show window displays without assigning any additional tenants.
  if(site.id==='n13328921206'){
    const panes=['home','office','home','office','shelves']
    for(let i=0;i<5;i++){
      const u=-30.6+i*6.08
      face(u,.07,.092,6.06,2.7,i%2?0xa9bbc0:0xc2cacc,glass,a.panes.get(panes[i]))
      face(u,2.77,.092,6.06,.77,0x35404b,metal)
      face(u,.07,.121,1.49,2.54,0x9caeb8,glass,a.panes.get('entrance'))
      for(const s of [-1,1]){
        box(u+s*.8,.02,.16,.075,2.77,.093,trim,metal)
        if(!low)box(u+s*.138,.82,.19,.037,.62,.06,silver,metal)
        face(u+s*1.94,.09,.13,.062,2.69,trim,metal)
      }
      box(u-3.04,0,.25,.226,3.56,.277,trim,metal)
      box(u,2.72,.216,6.08,.105,.148,trim,metal)
    }
  }
  if(courier){
    box(0,3.55,.65,w+.03,.128,.541,trim,metal)
    label(cornerSigns[1],-2.28,5.64,.15,7.88,.92,0xb49a5e,false)
    for(const s of [-1,1]){
      box(s*2.186,.02,.816,.513,.456,.479,trim,metal)
      if(!low)for(let i=0;i<5;i++){
        const size=.41-.066*i
        box(s*2.186,.48+i*.16,.607+size/2,size,.188,size,i%2?0x476637:0x53744b)
      }
    }
    for(const [j,x] of [3.84,5.63].entries()){
      face(x,.048,.125,1.7,2.49,0x80939c,glass,a.panes.get('entrance'))
      face(x,2.54,.123,1.7,.76,trim)
      label(cornerSigns[2+j],x,2.933,.133,1.29,.418,white,false)
    }
  }
}

// Flared stone piers and blind, round-headed bays wrap the Lyulin metro
// corner. All six game doors carry the same fictional arcade insignia.
function arcade(g,site,low){
 const {face,quad,box,label}=g
 const main=site.block===6097,dark=0x1d1922,gold=0xffcb74,stone=0x40353a
 const h=main?5.68:site.block===6323?4.66:3.64
 const trim=({1868:0xe45855,251:0x9aa3ff,1309:0xeeb475,6323:0x71e6cb,627:0x62c5e1})[site.block]||gold
 function bays(left,right,n){
  const step=(right-left)/n,top=h-.85
  for(let i=0;i<n;i++){
   const x=left+(i+.5)*step,r=(step-.53)/2,y=top-r-.1
   face(x,.21,.205,step,top-.2,dark)
   face(x,.43,.237,2*r,y-.43,0xe5ded0)
   for(let j=0;j<12;j++){
    const pt=(a,d)=>[x+d*Math.cos(a*Math.PI/12),y+d*Math.sin(a*Math.PI/12),.245]
    quad([x,y,.245],pt(j,r),pt(j+1,r),[x,y,.245],0xe5ded0)
    quad(pt(j,r),pt(j,r+.07),pt(j+1,r+.07),pt(j+1,r),0x897560,metal)
   }
   for(let j=1;j<=3;j++)face(x,.43+(y-.43)*j/3,.248,2*r,.025,0x948677)
   box(x-step*.5+.16,.17,.42,.31,top-.17,.39,dark)
   box(x,.04,.43,step,.31,.4,stone)
   if(!low)box(x,top-.09,.52,.45,.04,.15,gold,glow)
  }
  box((left+right)/2,top,.64,right-left,.83,.62,stone)
  face((left+right)/2,top+.06,.65,right-left,.044,gold,glow)
 }
 if(main){
  for(const [a,b,c,d] of [[375,-28,365.5,-16],[365.5,-16,350.5,-26.5],[350.5,-26.5,348.5,-35.5],[398.5,-30.5,389.5,-18]]){
   const len=Math.hypot(c-a,d-b)
   g.orient({door:[a,b],outside:[(d-b)/len,(a-c)/len]})
   bays(-len,0,Math.round(len/3.25))
  }
  g.orient(site)
 }
 const span=site.width/2,edge=main?2.36:1.75,signTop=main?4.94:3.56
 face(0,0,.146,site.width,h,dark)
 for(const side of [-1,1]){
  const n=Math.max(1,Math.round((span-edge)/3))
  if(main)bays(side<0?-span:edge,side<0?-edge:span,n)
  else{
   // Smaller units keep their own street scale, material and lighting.
   const panel=(span-edge)/n
   for(let j=0;j<n;j++){
    const u=side*(edge+panel*(j+.5))
    box(u,.12,.23,panel-.05,h-.23,.16,0x35343a,metal)
    face(u,.47,.242,panel-.23,h-1.42,0x151b26,glass)
    const y=h*.48,r=Math.min(.59,panel*.26)
    for(const scale of [1,.75]){
     const d=scale===1?.26:.27
     quad([u,y-r,d],[u+r*.68,y,d],[u,y+r,d],[u-r*.68,y,d],scale===1?trim:dark,scale===1?sign:flat)
    }
    face(u,.37,.247,panel-.1,.036,trim,glow)
    face(u,h-.4,.247,panel-.1,.036,trim,glow)
   }
  }
  box(side*(edge-.23),.02,.66,.46,signTop,.65,stone)
  box(side*(edge-.42),.16,.68,.039,signTop-.18,.06,trim,glow)
 }
 const opening=2*edge-.93
 face(0,0,.21,opening,2.52,0xefe3cb)
 for(const side of [-1,1]){
  box(side*.525,.1,.29,1.04,2.28,.08,0xa47645,metal)
  face(side*.525,.21,.30,.90,2.06,0x191727,glass)
  for(let i=0;i<5;i++)face(side*(.21+i*.16),.23,.32,.022,2.01,brass,metal)
  box(side*.15,.94,.421,.05,.52,.105,gold,metal)
 }
 for(let i=0;i<3;i++)box(0,0,1.33-i*.32,opening+i*.14,.044+i*.04,.42,0x413939)
 box(0,2.43,.94,2*edge,signTop-2.43,.93,0x261d2a)
 const mid=(signTop+2.43)*.5
 for(const y of [2.48,signTop-.085])face(0,y,.955,2*edge,.043,trim,glow)
 if(main){
  // Gold sunburst with ruby and ink inlays.
  for(let j=0;j<32;j++){
   const p=(k,r)=>[r*Math.cos(k*Math.PI/16),mid+.89+r*Math.sin(k*Math.PI/16),.97]
   quad(p(j,.41),p(j,.72),p(j+1,.72),p(j+1,.41),j%2?0xa73b49:0x492c30)
   quad(p(j,.72),p(j,.78),p(j+1,.78),p(j+1,.72),gold,glow)
   const [x,y]=p(j,.58)
   face(x-.02,y,.98,.054,.054,gold,glow)
  }
  quad([0,mid+.53,.98],[.23,mid+.88,.98],[0,mid+1.23,.98],[-.23,mid+.88,.98],gold,glow)
 }
 label('AURELIA',0,main?mid-.48:mid,.972,2*edge-.34,main?1.13:.85,0xffdf83,true)
}


// The site plan and six OSM footprints locate the stands. The stall
// contents, colour of the sheet roofs and vendors' fittings are illustrative.
const stallSigns={produce:'ПЛОДОВЕ',flowers:'ЦВЕТЯ',shelves:'СТОКИ',bread:'ХЛЯБ'}
function market(g,a,site,city,low){
 const {orient,face,quad,box}=g
 for(const [index,id] of site.shelters.entries()){
  const xy=city.data.blocks[id].slice(3),x=xy.filter((_,i)=>!(i%2)).reduce((a,b)=>a+b)/6
  const z=xy.filter((_,i)=>i%2).reduce((a,b)=>a+b)/6
  const roof=[0x697e7b,0x645e55,0x587269][index%3]
  for(let i=0;i<6;i++){
   const j=i*2,u=xy[j],v=xy[j+1],dx=xy[(j+2)%12]-u,dz=xy[(j+3)%12]-v
   const w=Math.hypot(dx,dz),nx=dz/w,nz=-dx/w
   const mx=u+dx/2,mz=v+dz/2
   orient({door:[mx,mz],outside:[nx,nz]})
   const apex=[(x-mx)*nz-(z-mz)*nx,3.535,(x-mx)*nx+(z-mz)*nz]
   const edge=(X,Z)=>[(X-x)*.12*nz-(Z-z)*.12*nx+(X-mx)*nz-(Z-mz)*nx,2.51,
     ((X-x)*nx+(Z-z)*nz)*.12]
   const l=edge(u,v),r=edge(u+dx,v+dz)
   quad(r,l,apex,apex,roof,metal)
   quad([r[0],2.359,r[2]],[l[0],2.359,l[2]],l,r,0x384843,metal)
   face(0,.039,.043,w,.791,0x6d5744)
   const stall=['produce','shelves','flowers','produce','bread'][(index*2+i)%5]
   const [left,bottom,right,top]=a.panes.get(stall),flip=(index+i)%2
   face(0,.83,.052,w,1.539,0xdcd4b9,glass,[flip?right:left,bottom,flip?left:right,top])
   box(0,.799,.251,w,.105,.281,0xb09769)
   box(0,2.215,.148,w,.175,.164,0x394a44)
   g.label(stallSigns[stall],0,2.295,.156,w*.65,.184,0xfde5b7,false)
   box(w*.5-.056,.025,.121,.121,2.416,.13,0x36443c,metal)
   if(!low){
    face(0,2.18,.136,w*.69,.041,0xffdb9c,glow)
    for(let j=0;j<4;j++)face(0,.127+j*.171,.056,w,.018,0x493a2d)
    face(-w*.27,1.706,.076,.219,.248,0xcebd9b)
    for(let j=0;j<4;j++)face(-w*.27,1.753+j*.038,.08,j%2?.13:.158,.016,0x53463c)
   }
  }
 }
}
function draw(g,a,entry,city,low){
  const {site,name,type,color,face:paint,letters,classic,seed}=entry
  const {face,quad,box,label}=g
  if(site.shelters)return market(g,a,site,city,low)
  g.orient(site)
  if(site.category==='casino')return arcade(g,site,low)
  if(site.block===city.data.corner?.block)return cornerShop(g,a,entry,low)
  const [kind,floors]=city.data.blocks[site.block]||[]
  const facts=city.data.facts?.[site.block]
  const fh=Number(facts?.height)/Math.max(1,Number(facts?.levels)||floors)||[3.05,3.05,3.5,2.85,4][kind]||3
  const top=clamp(fh-.09,2.47,3.42)
  const width=clamp(site.width||4,2.8,14)-.09,half=width*.5
  const lintel=clamp(top-.724,2.01,2.5),board=top-lintel
  const double=width>=6.9&&(!classic||seed%3===0)
  const door=double?1.69:1.04
  const frame=classic ? (seed%2 ? wood : 0x44332a) : (seed%2 ? ink : silver)
  const accent=classic?brass:color
  const stall=site.generic&&type==='produce'
  const apron=stall ? .26+(seed%4)*.078 : classic ? .49 : .32
  const awning=['coffee','bread','dining','flowers','produce'].includes(type)
  const badge=type==='medicine'&&site.category==='pharmacy'
  // Shallow solid reveals stop wall seams showing through adjacent tenants.
  box(0,.026,.153,width,top-.026,.15,frame)
  box(0,lintel,.252,width,board,.107,paint,sign)
  box(0,top-.053,.281,width,.053,.138,frame,metal)
  box(0,lintel-.03,.294,width,.056,.152,accent,metal)
  const pict=(badge||type==='salon') ? .57 : 0
  if(badge){
    const l=Math.min(.44,board*.7),u=-half+.35
    for(const [w,h] of [[l*.34,l],[l,l*.34]])face(u,lintel+(board-h)*.5,.268,w,h,0x33f087,glow)
  }
  if(type==='salon'){
    const u=-half+.31,y=lintel+.12,h=board-.24
    face(u,y,.263,.207,h,white)
    for(let i=0;i<4;i++){
      const v=y+h*i*.22
      quad([u-.103,v,.27],[u+.103,v+h*.085,.27],[u+.103,v+h*.21,.27],[u-.103,v+h*.125,.27],i%2?0x204b79:0xb13135)
    }
  }
  label(name,pict/2,lintel+board*.49,.269,width-pict-.36,board*1.08,letters,classic)
  if(awning){
    const n=Math.max(5,Math.round(width/(stall ? .24+(seed%5)*.064 : .31))|1)
    for(let i=0;i<n;i++){
      const l=-half+i*width/n,r=l+width/n
      const hue=stall&&seed%3===0?color:i%2?cream:color
      quad([l,lintel-.088,.482],[r,lintel-.088,.482],[r,lintel+.051,.224],[l,lintel+.051,.224],hue)
      face((l+r)*.5,lintel-.177,.482,r-l,.09,hue)
      if(!low)face((l+r)*.5,lintel-.159,.486,r-l,.009,brass)
    }
  }else if(!classic){
    face(0,lintel+.019,.259,width-.08,.025,color,sign)
    for(const k of [-1,1])face(k*(half-.095),.08,.264,.063,lintel-.086,color)
  }
  const pane=a.panes.get(type)
  for(const k of [-1,1]){
    const inside=door/2+.088,outside=half-.116
    const count=Math.max(1,Math.round((outside-inside)/2.21)),span=(outside-inside)/count
    box(k*(half-.045),0,.249,.09,lintel,.11,frame,metal)
    box(k*(inside+outside)/2,.031,.243,outside-inside+.035,apron-.035,classic? .099:.087,frame)
    for(let i=0;i<count;i++){
      const u=k*(inside+span*(i+.5)),h=lintel-apron-.065
      const display=stall&&k===1&&seed%3===1?a.panes.get('shelves'):
       i%3===2&&type==='shelves'?a.panes.get('produce'):pane
      // Crop narrower glass panes instead of squeezing the shop interior.
      const [l,b,r,t]=display,frac=clamp(span/h*.55,.26,1)
      const shift=(r-l)*(1-frac)*((i+(k>0?1:0)+seed)%4)/3
      const start=l+shift,end=start+(r-l)*frac,flip=stall&&(seed+i+(k>0?1:0))%2
      face(u,apron,.172,span,h,white,glass,[flip?end:start,b,flip?start:end,t])
      // A low crate and a small chalkboard set just inside the reveal.
      if(stall&&span>.74&&(k<0||seed%2===0)){
        const w=Math.min(span-.17,1.12)
        box(u,.204,.342,w,.29,.221,seed%2?0x725542:0x566948)
        face(u,.359,.353,w,.066,wood)
        face(u,.485,.345,w+.043,.042,0xb98d5d)
        face(u,.531,.267,w*.39,.193,0x293d32)
        for(let j=0;j<3;j++)face(u,.564+j*.054,.275,w*(.24-.045*j),.013,0xd4d3b5)
      }
      if(i)box(u-k*span/2,apron,.222,.056,h,.062,frame,metal)
      face(u,apron+h-.072,.18,span*.77,.017,classic?0xffd691:0xfff7dc,glow)
      if(!low){
        face(u,apron+.018,.196,span,.012,brass,metal)
        face(u-k*span*.42,apron,.185,.021,h,0x738a89,glass)
      }
    }
    const mid=k*(inside+outside)*.5
    box(mid,apron-.035,.297,outside-inside+.028,.056,.16,classic?brass:silver,metal)
    box(k*(door*.5+.039),.025,.275,.08,lintel-.026,.127,frame,metal)
  }
  // Door kick plate, handles and a recessed entrance.
  face(0,.039,.159,door,lintel-.119,white,glass,a.panes.get('entrance'))
  box(0,.018,.319,door+.138,.063,.17,silver,metal)
  box(0,.015,.488,door+.22,.043,.228,0x928e84)
  const mat=door*.5-.032
  quad([-mat,.063,.465],[mat,.063,.465],[mat,.063,.32],[-mat,.063,.32],0x32353a)
  if(!low)for(const d of [.35,.378,.406,.434])
    quad([-mat,.065,d],[mat,.065,d],[mat,.065,d-.006],[-mat,.065,d-.006],0x5c5b55)
  for(let i=0;i<(double?2:1);i++){
    const u=double?(i?1:-1)*door/4:0,w=double?door/2:door
    const handle=double?(i?1:-1)*.117:(seed%2?1:-1)*door*.33
    if(double&&i===1)box(0,.081,.217,.048,lintel-.106,.076,frame,metal)
    face(u,.084,.195,w-.047,.14,frame,metal)
    face(u,1.017,.196,w-.04,.048,accent,sign)
    box(handle,.835,.319,.035,.456,.034,classic?brass:silver,metal)
    if(!low)for(const y of [.838,1.254])box(handle,y,.31,.033,.036,.14,ink,metal)
  }
  if(type==='bank'&&width>4.1){
    const u=half-.56
    box(u,.18,.314,.759,1.619,.19,ink,metal)
    face(u,.257,.325,.69,1.47,silver,metal)
    face(u,1.18,.342,.504,.369,0x254652)
    face(u,1.22,.345,.406,.267,0x45b2db,sign)
    face(u,.638,.339,.398,.053,ink)
    box(u,.909,.398,.39,.069,.089,ink,metal)
  }
  if(classic&&!low&&width>4.3){
    for(const k of [-1,1]){
      const u=k*(half-.205)
      box(u,1.46,.318,.142,.352,.136,ink,metal)
      face(u,1.499,.328,.085,.261,0xffdb8a,glow)
      box(u,1.8,.352,.174,.039,.213,brass,metal)
    }
  }
}

// Cache only nearby geometry. The district may have hundreds of businesses,
// but neighbours on the same street share one indexed draw per spatial cell.
export function localShops(scene,city,low,cut){
  const entries=(city.data.businesses||[])
    .filter(s=>s.shelters||s.front&&!s.pinOnly&&!s.indoor&&!s.canopy&&s.category!=='fuel'&&s.door&&s.outside)
    .map(storefront).filter(e=>e.name)
  if(!entries.length)return ()=>{}
  const names=entries.concat({name:'AURELIA',classic:true},Object.values(stallSigns).map(name=>({name,classic:false})))
  const art=atlas(city.data.corner?names.concat(cornerSigns.map(name=>({name,classic:false}))):names,low)
  cut?.(art.material)
  const cells=new Map(),active=new Set(),size=64,range=low?122:187
  const key=(x,z)=>x*10000+z
  for(const entry of entries){
    const [x,z]=entry.site.door
    const ix=Math.floor(x/size),iz=Math.floor(z/size),id=key(ix,iz)
    if(!cells.has(id))cells.set(id,{x:(ix+.5)*size,z:(iz+.5)*size,items:[],mesh:null})
    cells.get(id).items.push(entry)
  }
  let px=Infinity,pz=Infinity
  return (x,z)=>{
    if((x-px)**2+(z-pz)**2<6**2)return
    px=x;pz=z
    const radius=range+size*.71
    for(const cell of active){
      const d=(cell.x-x)**2+(cell.z-z)**2
      cell.mesh.visible=d<radius**2
      if(d>(radius+98)**2){
        scene.remove(cell.mesh);cell.mesh.geometry.dispose()
        cell.mesh=null;active.delete(cell)
      }
    }
    const n=Math.ceil(radius/size)
    const ix=Math.floor(x/size),iz=Math.floor(z/size)
    for(let i=ix-n;i<=ix+n;i++)for(let j=iz-n;j<=iz+n;j++){
      const cell=cells.get(key(i,j))
      if(!cell||cell.mesh||(cell.x-x)**2+(cell.z-z)**2>=radius**2)continue
      const g=batch(art)
      for(const entry of cell.items)draw(g,art,entry,city,low)
      cell.mesh=g.build()
      scene.add(cell.mesh);active.add(cell)
    }
  }
}
