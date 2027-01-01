import {fieldShader} from './district-light.js?v=street30'
import {swatch} from './finishes.js?v=links51'
import {boulevardFace} from './yoanna.js?v=life52'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {drawCorner,drawNeighbour} from './vladigerov.js?v=life52'
import {arcade96,roofSections} from '../public-money/landmarks.js'
import {pitchFaces,roofFrame,slabBands} from './roofing.js?v=skyline1'

// One procedurally painted atlas for the entire district. One set of repeating
// windows serves many shapes, but blinds, repairs and balcony glazing vary.
const SIZE = 2048
const CELL = 128
const inset = 2
const wall = n => [(n % 4) * 512, Math.floor(n / 4) * 512, 512, 512]
const storefront = wall(7)
const stairs = [1536,0,128,512]
const portal = [1664,0,384,256]
const cellar = [1664,256,384,64]
const shingles = [1664,320,384,96]
const officeGlass = [1664,416,384,96]
const bay = n => [n * 256, 1024, 256, 512]
const concrete = n => [n*512,1536,512,256]
const shutter = n => [1024+n*256,1536,256,256]
const intercom = [1792,1536,128,128]
const notices = [1920,1536,128,128]
const canvasShade = [1792,1664,256,128]
const steelDoor = n => [1536+n*128,1536,128,256]
const alphabet = '0123456789АБВГДЕЖЗИКЛМНП'
const number = n => [(n%12)*80,1792+128*Math.floor(n/12),80,128]
const solid = [1000,1830,24,24]
const vent = [1024,1792,128,128]
const frontPanel = [1024,1932,256,108]
const tube = [968,1944,48,76]
const glassDoor = [1152,1792,128,128]
const service = [1280,1792,256,256]
const roofTile = [1536,1792,512,256]
// Different insulation campaigns, stair cores and unsynchronised repairs.
const limewash=[0xf1d5aa,0xe3c7b1,0xe1b293,0xbec5ba,0xf6e6c6,0xc4cfc5,0xc2cbdb]
const renewals=[0xcf704a,0xe6a348,0x71a4a7,0xaec481,0xab553d,0x628699,0x985e57]
const accents = [0xce9b64, 0x7d9c99, 0xb8684c, 0x8c9c86, 0x72889a, 0xd4997c, 0xe7bf79]
const fascia = [0x746d65,0x41494b,0x8e5849,0x7f847c,0xa69585,0xb7af9c]

function paint() {
  const page = document.createElement('canvas')
  page.width = page.height = SIZE
  const p = page.getContext('2d')
  // Linear relief atlas at half resolution. One GPU texture supplies bump
  // height in red, roughness in green and warm emitter radiance in blue.
  const relief=document.createElement('canvas')
  relief.width=relief.height=SIZE/2
  const finish=relief.getContext('2d',{alpha:false})
  finish.scale(.5,.5)
  function material(x,y,w,h,height,roughness,light=0){
    finish.fillStyle='rgb('+height+','+roughness+','+light+')'
    finish.fillRect(x,y,w,h)
  }
  material(0,0,SIZE,SIZE,134,212)
  let entropy = 3150
  const rand = () => (entropy = Math.imul(entropy, 1664525) + 1013904223 >>> 0) / 4294967296
  const rect = (x,y,w,h,fill) => {
    p.fillStyle = fill
    p.fillRect(x,y,w,h)
  }
  const shade = (top,bottom,y,h) => {
    const grad = p.createLinearGradient(0,y,0,y+h)
    grad.addColorStop(0,top)
    grad.addColorStop(1,bottom)
    return grad
  }
  const polygon = (fill,...v) => {
    p.beginPath()
    p.moveTo(v[0],v[1])
    for(let i=2;i<v.length;i+=2)p.lineTo(v[i],v[i+1])
    p.fillStyle = fill
    p.fill()
  }
  const circle = (x,y,r,fill) => {
    p.beginPath()
    p.arc(x,y,r,0,Math.PI*2)
    p.fillStyle = fill
    p.fill()
  }
  // Use the atlas' alpha channel as a glass mask. Curtains, frames and
  // masonry painted afterwards will not pick up the sky reflection.
  function glassMask(x,y,w,h){
    p.globalCompositeOperation='destination-out'
    rect(x,y,w,h,'#000000b5')
    p.globalCompositeOperation='source-over'
  }
  // One coordinate system per opening, continuous across mullions. A
  // quarter-resolution pair of bytes gives the ray a position on the glass.
  const span=SIZE/4,coords=new Uint8Array(span*span*2)
  function opening(x,y,w,h){
    const l=Math.max(0,Math.floor(x/4)),r=Math.min(span,Math.ceil((x+w)/4))
    const b=Math.max(0,Math.floor(y/4)),t=Math.min(span,Math.ceil((y+h)/4))
    for(let j=b;j<t;j++)for(let i=l;i<r;i++){
      const k=((span-1-j)*span+i)*2
      coords[k]=Math.max(1,Math.min(255,1+(i*4+2-x)*254/w))
      coords[k+1]=Math.max(1,Math.min(255,1+(y+h-j*4-2)*254/h))
    }
  }
  function window(x,y,w,h,panes,frame='#f4f3e5',shop=false) {
    if(!shop)opening(x,y,w,h)
    // Layered reveal, reflections, blinds, interior, highlights, outer sill.
    rect(x-4,y-4,w+8,h+9,'#342b292d')
    rect(x-5,y+h+3,w+10,12,shade('#4140445c','#514a4400',y+h+3,12))
    frame=rand()<.25&&!shop?'#978f7e':frame
    rect(x-2,y-2,w+4,h+4,'#58636b')
    rect(x,y,w,h,frame)
    const pane = (w-4) / panes
    const light = rand()
    const glass = shop ? ['#2a3743','#1c2528'] :
      light < .24 ? ['#182029','#423b36'] :
      light < .63 ? ['#41535f','#1f2c37'] :
      light < .92 ? ['#26323a','#506575'] : ['#605041','#aa8054']
    const color = shade(glass[0],glass[1],y,h)
    const home=light>.80&&y<1536&&!shop
    material(x-3,y-3,w+6,h+6,98,170)
    material(x,y,w,h,152,119)
    material(x-4,y+h,w+8,4,208,143)
    for (let i=0;i<panes;i++) {
      const o = x+4+pane*i, a = pane-4
      rect(o,y+4,a,h-8,color)
      glassMask(o,y+4,a,h-8)
      material(o,y+4,a,h-8,56,52+Math.round(light*20),shop?24:home?62:0)
      if(home){
        // A small pendant and warm pool of light behind a subset of panes.
        material(o,y+h*.38,a,h*.41,56,65,41)
        if(i===1){
          const c=o+a*.5
          rect(c-1,y+4,2,h*.33,'#202928')
          rect(c-5,y+h*.36,10,5,'#8e8879')
          material(c-5,y+h*.36,10,5,56,66,201)
        }
      }
      if(shop) {
        material(o+2,y+7,a-5,3,56,57,252)
        material(o+3,y+h*.35,a-6,2,56,61,122)
        rect(o+2,y+7,a-5,2.4,'#fff8dfdc')
        rect(o+4,y+h*.35,a-5,1.2,'#d7f0ff90')
        // Each atlas row is a different window display. Keep the fixtures
        // behind the glass so only mullions and handles catch the sunlight.
        const display=Math.floor((y-512)/CELL)
        const center=o+a*.5
        if(display===0) {
          rect(o,y+9,a,54,'#aca392')
          material(o,y+9,a,54,56,86,13)
          for(let l=10;l<64;l+=4)rect(o,y+l,a,1,'#716960')
          rect(o,y+70,a,11,'#484438')
        } else if(display===1) {
          rect(center-1,y+7,2,34,'#292822')
          rect(center-10,y+39,20,6,'#ad845c')
          rect(center-9,y+44,18,3,'#ffecbd')
          material(center-9,y+44,18,3,56,64,233)
          rect(o,y+65,a,3,'#a78461')
          rect(center-2,y+68,4,22,'#1c1c19')
          rect(o+5,y+69,3,18,'#7f715c')
          rect(o+1,y+69,12,2,'#ac8a63')
          if(i!==1){
            circle(center+4,y+56,6,'#426346')
            rect(center,y+60,8,6,'#b17f57')
          }
        } else if(display===2) {
          rect(o,y+47,a,2,'#ad9c84')
          for(let j=0;j<4;j++) {
            const start=o+2+j*7
            rect(start+3,y+47,1,7,'#8e8272')
            rect(start,y+54,6,16+rand()*12,['#515960','#b0a289','#9c6960','#7e8286'][Math.floor(rand()*4)])
          }
          rect(o,y+81,a,5,'#94795c')
        } else for(let l=0;l<3;l++) {
          const ty = y+h-13-l*10
          material(o,ty-7,a,9,56,74,8)
          rect(o,ty,a,2,'#d7c09d')
          for(let b=1;b<a-5;b+=4)rect(o+b,ty,3,-2-rand()*7,['#a27f56','#8a5847','#627c78','#bed0c4','#d8bc8e'][Math.floor(rand()*5)])
        }
      } else if (rand()<.26) {
        const width=a*(.26+rand()*.45)
        material(o,y+4,width,h-8,56,81,home?21:0)
        for(let l=0;l<width;l+=2)rect(o+l,y+4,2,h-8,rand()<.5?'#ddd7c6a9':'#efede2ba')
      }
      if(rand()<.38&&!shop) {
        const d = 8+rand()*(h-12)
        material(o,y+4,a,d,56,87,home?10:0)
        rect(o,y+4,a,d,'#d8cdb8')
        for(let line=6;line<d;line+=4)rect(o,y+line,a,1,'#6f635950')
      } else {
        const s=y+7+rand()*2
        polygon('#ced8df20',o,s,o+a,s,o+a,y+h*.61,o,y+h*.55)
      }
      rect(o,y+4,2,h-8,'#24364652')
      rect(o,y+4,a,7,'#16263d44')
      rect(o,y+4,a,2,'#19243960')
      if(shop||rand()<.19){
        material(o,y+h*.28,a,3,146,127)
        rect(o,y+h*.28,a,3,frame)
      }
    }
    rect(x,y,w,8,shade('#2b333774','#30333108',y,8))
    rect(x-4,y+h,w+8,3,'#e1e1dc')
    rect(x-4,y+h+3,w+8,2,'#686d7459')
  }
  rect(0,0,SIZE,SIZE,'#ffffff')
  const panels = ['#cecac1','#bebfbd','#eeeae2','#d8dfe0','#f0e2c5','#efeae1','#d5d9d8','#e3dfd2']
  function panel(x,y) {
    material(x,y,CELL,CELL,134,219)
    material(x,y,CELL,2,76,239)
    material(x,y,2,CELL,76,239)
    // Uneven aggregate, recessed expansion seams and runoff at seams.
    rect(x,y,CELL,CELL,rand()<.24?'#926f5027':'#5654580b')
    rect(x,y,CELL,10,shade('#45434120','#46443700',y,10))
    rect(x,y,CELL,1.6,'#6a665879')
    rect(x,y,1.4,CELL,'#61585360')
    rect(x+2,y,1,CELL,'#ffffff95')
    for(let i=0;i<17;i++){
      const n=x+rand()*120
      const d=rand()*65+8
      rect(n,y,1+rand()*5,d,shade('#604e4314','#4e453900',y,d))
    }
    for(let i=0;i<16;i++)rect(x+rand()*118,y+rand()*122,rand()*8,rand()*5,'#463e3620')
  }
  for(let k=0;k<8;k++) {
    if(k===3)continue
    const [ox,oy]=wall(k)
    for(let y=oy;y<oy+512;y+=CELL)for(let x=ox;x<ox+512;x+=CELL) {
      rect(x,y,CELL,CELL,panels[k])
      panel(x,y)
      if (k===7) {
        window(x+6,y+19,116,94,3,'#dcd0bb',true)
        rect(x,y,128,18,'#2d425a')
        rect(x,y+116,128,12,'#58636b')
      } else if(k===6 || k===4) {
        rect(x,y+14,128,85,k===6?'#405669':'#f6ead2')
        window(x+4,y+18,120,77,k===6?2:3,k===6?'#aabfc7':'#fdfbf4')
      } else {
        const w=k===1?72:k===5?57:82
        const h=k===5?79:62
        window(x+(128-w)/2,y+22,w,h,w>75?3:2)
        if(rand()<.17 && k!==5) {
          rect(x+39,y+78,42,10,'#7f4e3b')
          for(let i=43;i<81;i+=7) {
            circle(x+i,y+73,6,'#507154')
            circle(x+i,y+69+rand()*5,3,'#ff8368')
          }
        }
        if(rand()<.19 && k!==5) {
          // Air conditioning unit and its contact shadow
          rect(x+74,y+100,39,23,'#47443853')
          material(x+78,y+95,34,21,222,141)
          rect(x+78,y+95,34,21,'#ebede4')
          circle(x+90,y+105,8,'#83908c')
          for(let i=99;i<113;i+=3)rect(x+81,y+i,18,1,'#cad0bf')
        }
        if(rand()<.21) {
          rect(x+4,y+86,118,19,'#7c7c781d')
          for(let l=0;l<12;l++)rect(x+22+l*7,y+88,1.1,14,'#5a616825')
        }
        if (k===5)rect(x,y+14,128,4,'#fff9ec')
      }
    }
  }
  // Dedicated panels for access cores, glazing, ventilation and services.
  // This strip takes the space previously occupied by a fourth generic wall.
  const [tx,ty]=stairs
  for(let n=0;n<4;n++){
    const y=ty+n*128
    rect(tx,y,128,128,'#aaa79d')
    material(tx,y,128,128,94,195)
    rect(tx+9,y,110,128,'#333d43')
    rect(tx+14,y,100,121,'#e1e3d8')
    rect(tx+17,y+2,94,115,shade('#313d42','#759099',y,116))
    glassMask(tx+17,y+2,94,115)
    material(tx+17,y+2,94,115,52,98,n===2?47:3)
    polygon('#1927319a',tx+17,y+69,tx+110,y+14,tx+110,y+36,tx+17,y+92)
    for(const t of [46,78]){
      rect(tx+t,y,4,118,'#dcded6')
      material(tx+t,y,4,118,144,122)
    }
    for(const t of [32,79,115])rect(tx+14,y+t,100,4,'#e5e4dc')
    rect(tx,y+122,128,6,'#7b7971')
    rect(tx,y,4,128,'#e7e4dc')
  }
  {
    const [x,y,w,h]=portal
    rect(x,y,w,h,'#aaa69d')
    material(x,y,w,h,119,204)
    rect(x+23,y+9,w-46,h-9,'#292d2e')
    rect(x+30,y+14,w-60,h-14,'#5e7171')
    rect(x+35,y+19,w-70,25,'#253638')
    for(let i=0;i<3;i++){
      const left=x+35+i*107
      rect(left,y+47,100,201,'#303a3d')
      rect(left+4,y+50,92,193,'#46585d')
      if(i!==0){
        rect(left+9,y+54,82,116,shade('#5e727c','#1d2b37',y+54,116))
        glassMask(left+9,y+54,82,116)
        material(left+9,y+54,82,116,71,61,17)
        rect(left+9,y+98,82,4,'#344b51')
        rect(left+9,y+170,82,3,'#bac3b6')
        rect(left+9,y+190,82,41,'#24363b')
        rect(left+11,y+193,78,36,'#455358')
      }else{
        for(let l=0;l<8;l++)for(let j=0;j<2;j++){
          const a=left+7+j*44,b=y+56+l*13
          rect(a,b,42,12,'#bac0bb')
          rect(a+2,b+2,38,3,'#242b30')
          rect(a+4,b+7,17,3,'#e3dfd1')
        }
        rect(left+61,y+168,25,48,'#292d2e')
        for(let l=0;l<5;l++)rect(left+66,y+176+l*7,15,3,'#c7c6bb')
      }
    }
    rect(x+221,y+138,5,39,'#e4d7b6')
    rect(x+19,y+6,w-38,64,shade('#242723b4','#151b1e00',y+6,64))
  }
  {
    const [x,y,w,h]=cellar
    rect(x,y,w,h,'#9b9996')
    material(x,y,w,h,111,225)
    for(let i=0;i<3;i++){
      rect(x+128*i,y,2,h,'#737579')
      rect(x+128*i+35,y+15,54,24,'#1f282d')
      for(let j=0;j<8;j++)rect(x+128*i+39+j*6,y+15,2,24,'#827e71')
    }
    rect(x,y,w,16,shade('#26252292','#1b191700',y,16))
  }
  {
    const [x,y,w,h]=shingles
    rect(x,y,w,h,'#d9dce0')
    material(x,y,w,h,118,142)
    for(let j=0;j<32;j++){
      rect(x+j*12,y,3,h,'#818b91')
      rect(x+j*12+4,y,2,h,'#f3f5f8')
      material(x+j*12,y,4,h,68,124)
    }
    rect(x,y,w,23,shade('#191f256b','#10171a00',y,23))
  }
  {
    const [x,y,w,h]=officeGlass
    rect(x,y,w,h,'#314450')
    for(let j=0;j<6;j++){
      const u=x+j*64
      rect(u+2,y,60,h,shade('#415460',j%3===0?'#889da8':'#769099',y,h))
      glassMask(u+2,y,60,h)
      material(u+2,y,60,h,72,49,0)
      rect(u+2,y+68,60,2,'#283e49')
      rect(u+8,y+13,46,2,'#f1e4c96e')
    }
    rect(x,y,w,4,'#1e2c32')
    rect(x,y+91,w,4,'#1e2c32')
  }
  const rail = ['#cdcac1','#ae8f73','#788d8b','#e2cba8','#b47965','#83909a']
  for(let k=0;k<8;k++) {
    const [x,o]=bay(k)
    for(let y=o;y<o+512;y+=CELL) {
      if(k===7) {
        rect(x,y,256,128,'#d3cbbb')
        rect(x+10,y+12,236,116,'#425664')
        rect(x+15,y+18,226,110,['#a49684','#859e9e','#b9ae98','#637586'][(y-o)/128])
        for(let i=24;i<128;i+=7)rect(x+15,y+i,226,2,'#07192825')
        rect(x+97,y+107,62,4,'#40525d')
        continue
      }
      if(k===6) {
        rect(x,y,256,128,panels[(y-o)/128])
        rect(x,y,256,128,shade('#35424b58','#44474608',y,128))
        rect(x+72,y+20,112,108,'#434e52')
        window(x+77,y+26,102,97,2,'#c6c7b9')
        material(x+77,y+99,102,29,150,146)
        rect(x+77,y+99,102,29,'#374f5c')
        rect(x+120,y+75,3,17,'#e1ba76')
        rect(x+133,y+75,3,17,'#f2ce90')
        rect(x+199,y+60,14,24,'#616769')
        for(let i=0;i<3;i++)rect(x+202,y+65+i*6,7,2,'#d6d3bf')
        continue
      }
      rect(x,y,256,128,'#dcd6c7')
      rect(x+9,y,238,80,'#3b464d')
      if((k+(y-o)/CELL)%3!==0) {
        window(x+13,y+8,230,70,6)
      } else {
        rect(x+10,y+5,236,70,'#696967')
        window(x+34,y+19,94,63,3,'#bfc4bc')
        window(x+138,y+19,60,63,2,'#c6c5b7')
        rect(x+10,y,236,77,shade('#302a2b7f','#53483f1a',y,76))
        if(rand()<.45) {
          for(let i=1;i<6;i++)circle(x+24+i*8,y+65+rand()*10,8,'#506c42')
          rect(x+18,y+70,58,14,'#975339')
        }
      }
      material(x+7,y+75,242,49,164,188)
      material(x+7,y+75,242,3,212,100)
      const repair=(y-o)/CELL
      const color=repair===1&&k!==0?'#ece7db':repair===3&&k%2===0?'#a6ada8':rail[k]
      rect(x+7,y+76,242,46,color)
      rect(x+7,y+76,242,47,shade('#47373442','#f4e3db30',y+76,47))
      for(let j=0;j<12;j++)rect(x+10+rand()*222,y+77,rand()*3,rand()*31,'#45414a17')
      rect(x+7,y+77,242,3,'#6343374f')
      rect(x+7,y+75,242,2,'#f3e9d8')
      if(k===1||k===4)for(let i=20;i<239;i+=12)rect(x+i,y+80,2,41,'#282c4438')
      else rect(x+127,y+79,2,42,'#26354338')
      rect(x,y,256,21,shade('#27253070','#27253000',y,21))
      rect(x,y+122,256,5,'#e9e4d3')
    }
  }
  for(let i=0;i<2;i++){
    const [ox,oy]=concrete(i)
    for(let x=ox;x<ox+512;x+=128)for(let y=oy;y<oy+256;y+=128){
      rect(x,y,128,128,i===0?'#d7d4cb':'#f3efe6')
      panel(x,y)
    }
  }
  for(let i=0;i<2;i++){
    const [x,y]=shutter(i)
    rect(x,y,256,256,'#4b4743')
    rect(x+5,y+5,246,251,['#92938b','#827d77','#b7b1a6','#7f898f'][i])
    for(let l=0;l<40;l++){
      material(x+6,y+6+l*6,244,3,105,143)
      rect(x+6,y+6+l*6,244,1.5,'#25262070')
      rect(x+6,y+8+l*6,244,1,'#eae8dc7a')
    }
    rect(x,y,256,256,shade('#141b2180','#64544300',y,105))
    rect(x+96,y+226,64,5,'#424342')
    rect(x+7,y+5,4,251,'#2d362b4f')
    rect(x+245,y+5,4,251,'#fcfff359')
  }
  // Two unused shutter cells in the facade atlas. Enamel-steel entrance
  // doors, fluted glass, intercom and a noticeboard with tear-off tabs.
  for(let i=0;i<2;i++){
    const [x,y]=steelDoor(i)
    const steel=i?'#3e5a56':'#604337'
    rect(x,y,128,256,'#25272a')
    rect(x+5,y+4,118,248,steel)
    material(x,y,128,256,142,123)
    for(const offset of [11,67]){
      rect(x+offset,y+10,50,157,'#18262d')
      rect(x+offset+3,y+14,44,148,shade('#53676f','#2b373a',y+14,148))
      glassMask(x+offset+3,y+14,44,148)
      material(x+offset+3,y+14,44,148,68,64,32)
      for(let j=0;j<12;j++)rect(x+offset+4+j*3.6,y+14,1.3,148,'#e1ead929')
      for(let j=1;j<=4;j++)rect(x+offset,y+8+j*32,51,i?3:2,steel)
      if(i)for(let k=1;k<=2;k++)rect(x+offset+16*k,y+10,3,155,steel)
      rect(x+offset,y+173,50,67,'#18191780')
      rect(x+offset+3,y+176,46,61,steel)
      for(let j=0;j<7;j++)rect(x+offset+5+j*6,y+179,2,53,'#e9e9d536')
    }
    rect(x+63,y+4,2,244,'#151c25')
    rect(x+57,y+105,6,49,'#272c31')
    rect(x+57,y+106,3,44,'#e8e2c7')
    circle(x+59,y+157,3,'#cfbd91')
    rect(x,y,128,48,shade('#161f21bb','#181d2300',y,48))
  }
  {
    const [x,y]=intercom
    rect(x,y,128,128,'#2f4249')
    rect(x+6,y+6,116,116,'#c1c7bb')
    rect(x+14,y+13,100,26,'#242f39')
    for(let i=0;i<4;i++)rect(x+23,y+17+i*5,54,1,'#bcc8be')
    circle(x+97,y+25,7,'#6cb276')
    for(let i=0;i<6;i++)for(let j=0;j<2;j++){
      rect(x+13+j*53,y+46+i*12,50,11,'#5f635f')
      rect(x+15+j*53,y+47+i*12,33,8,'#ede7d3')
      circle(x+55+j*53,y+51+i*12,4,'#c6c3b9')
    }
    const [a,b]=notices
    rect(a,b,128,128,'#514738')
    rect(a+4,b+4,120,120,'#99795b')
    for(const [u,v,w,h,tone] of [[12,8,66,79,'#eeead9'],[74,25,42,63,'#e2cb87'],[22,79,59,39,'#c3d4d0']]){
      rect(a+u,b+v,w,h,tone)
      circle(a+u+w/2,b+v+3,2,'#954833')
      rect(a+u+7,b+v+9,w-14,4,'#46434a')
      for(let j=17;j<h-9;j+=5)rect(a+u+6,b+v+j,w-11-(j%3)*6,2,'#645f54')
      for(let j=8;j<w;j+=6)rect(a+u+j,b+v+h-9,1,9,'#514738')
    }
    const [s,t]=canvasShade
    rect(s,t,256,128,'#f9eee0')
    for(let i=0;i<256;i+=32){
      rect(s+i,t,17,128,'#918c83')
      rect(s+i+2,t,1,128,'#d4cdbf')
    }
    rect(s,t,256,128,shade('#24292688','#e4d7b925',t,128))
    rect(s,t+116,256,5,'#fff6dd')
  }
  p.textAlign='center'
  for(let i=0;i<alphabet.length;i++){
    const [x,y]=number(i)
    rect(x,y,80,128,'#164d83')
    p.font='bold 110px Arial,sans-serif'
    p.fillStyle='#fffbec'
    p.fillText(alphabet[i],x+40,y+104,70)
  }
  {
    const [x,y]=vent
    rect(x,y,128,128,'#e5e3d8')
    rect(x+4,y+4,120,120,'#b6b3a5')
    circle(x+59,y+62,51,'#313633')
    for(let a=7;a<53;a+=5){
      p.beginPath()
      p.arc(x+59,y+62,a,0,Math.PI*2)
      p.strokeStyle='#bcbeb6'
      p.lineWidth=1.6
      p.stroke()
    }
    circle(x+59,y+62,10,'#c4c6bc')
    rect(x+111,y+12,9,66,'#dae5e7')
  }
  {
    const [x,y]=glassDoor
    rect(x,y,128,128,'#36454b')
    window(x+5,y+4,118,118,2,'#a8a9a4')
    rect(x+56,y+61,2.4,28,'#efeee7')
    rect(x+70,y+61,2.4,28,'#f6efe3')
    rect(x+70,y+51,35,3,'#faf1d591')
  }
  {
    const [x,y]=service
    rect(x,y,256,256,'#6d7172')
    for(let i=0;i<8;i++){
      rect(x+4+i*31,y+4,29,245,'#838681')
      rect(x+6+i*31,y+4,2,245,'#dddacf99')
    }
    rect(x,y+5,256,128,shade('#212b3257','#00000000',y+5,128))
    rect(x+34,y+72,54,112,'#323a3e')
    for(let i=0;i<10;i++)rect(x+37,y+73+i*11,48,4,'#7f807b')
  }
  {
    const [x,y]=roofTile
    rect(x,y,512,256,'#734231')
    for(let row=0;row<16;row++)for(let col=0;col<40;col++){
      const u=x+col*12.8,v=y+row*16
      material(u,v,10,14,188,195)
      rect(u,v,12.8,14,rand()<.25?'#a95b3c':'#bc7859')
      rect(u,v,3,14,'#6c4838')
      rect(u+9,v,2,14,'#dc9175')
    }
  }
  {
    const [x,y,w,h]=frontPanel
    rect(x,y,w,h,shade('#d3d4d4','#ffffff',y,h))
    rect(x,y,w,4,'#545555')
    rect(x,y+h-5,w,5,'#484b4a')
    material(x,y,w,h,130,161)
    for(let i=0;i<256;i+=48){
      rect(x+i,y,1,h,'#52483c')
      rect(x+i+1,y,1,h,'#ffffff')
      material(x+i,y,2,h,60,152)
    }
  }
  material(...tube,136,104,245)
  const detail=new T.CanvasTexture(relief)
  detail.anisotropy=2
  const texture=new T.CanvasTexture(page)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  const rooms=new T.DataTexture(coords,span,span,T.RGFormat)
  rooms.minFilter=rooms.magFilter=T.LinearFilter
  rooms.needsUpdate=true
  return {texture,detail,rooms}
}

// Indexed quads share the atlas material. Coordinates are expressed along
// each wall (u, height, depth), with positive depth pointing out to the street.
const colors = new Map()
function palette(hex) {
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex))
  return colors.get(hex)
}
function batch() {
  const pos=[], uv=[], normal=[], tint=[], index=[]
  let ox,oz,dx,dz,occupancy
  const orient=(x,z,u,v)=>{ox=x;oz=z;dx=u;dz=v}
  function point(u,y,d,x,v,z,s,t,c) {
    pos.push(ox + dx*u - dz*d, y, oz + dz*u + dx*d)
    normal.push((x*dx-z*dz)*127, v*127, (x*dz+z*dx)*127)
    uv.push(s/SIZE, 1-t/SIZE)
    // Contact darkening, even on devices without shadow maps.
    const light=255*Math.min(1,.70+Math.max(0,y)*.061)
    tint.push(Math.round(c.r*light),Math.round(c.g*light),Math.round(c.b*light),occupancy)
  }
  function quad(){
    const a=pos.length/3
    // Shared across the quad so a blind or a light never changes mid-pane.
    occupancy=mix((ox*157+oz*619+a*131)|0)&255
    index.push(a,a+1,a+2,a,a+2,a+3)
  }
  function face(u,y,v,h,d,color,texture=solid) {
    const c=palette(color)
    const [x,t,w,r]=texture
    const l=x+inset, b=t+r-inset, k=x+w-inset, a=t+inset
    quad()
    // Tubes and shop windows stay on even in a mostly unlit building.
    if(texture===tube || (x===storefront[0] && t>=storefront[1] && t<storefront[1]+512))occupancy=255
    point(u,y,d,0,0,1,l,b,c)
    point(v,y,d,0,0,1,k,b,c)
    point(v,h,d,0,0,1,k,a,c)
    point(u,h,d,0,0,1,l,a,c)
  }
  function side(u,y,h,d,e,color) {
    const c=palette(color),n=d>e?1:-1
    quad()
    point(u,y,d,n,0,0,1012,1842,c)
    point(u,y,e,n,0,0,1012,1842,c)
    point(u,h,e,n,0,0,1012,1842,c)
    point(u,h,d,n,0,0,1012,1842,c)
  }
  function cap(u,y,v,d,e,color) {
    const c=palette(color),n=d>e?1:-1
    quad()
    point(u,y,d,0,n,0,1012,1842,c)
    point(v,y,d,0,n,0,1012,1842,c)
    point(v,y,e,0,n,0,1012,1842,c)
    point(u,y,e,0,n,0,1012,1842,c)
  }
  function ledge(u,v,y,h,d,color,e=0) {
    face(u,y,v,h,d,color)
    cap(u,h,v,d,e,color)
    cap(u,y,v,e,d,color)
    side(u,y,h,e,d,color)
    side(v,y,h,d,e,color)
    if(e!==0)face(v,y,u,h,e,color)
  }
  // A sloped fabric awning, with the same UV/lighting as the facade.
  function awning(u,v,y,d,color){
    const shade=palette(color),[x,t,w,h]=canvasShade
    quad()
    point(u,y-.53,d+.8,0,.81,.58,x+2,t+h-2,shade)
    point(v,y-.53,d+.8,0,.81,.58,x+w-2,t+h-2,shade)
    point(v,y,d,0,.81,.58,x+w-2,t+2,shade)
    point(u,y,d,0,.81,.58,x+2,t+2,shade)
    face(u,y-.67,v,y-.53,d+.799,color,[x,t+85,w,43])
    face(u,y-.55,v,y-.52,d+.814,0x64645b)
  }
  function roof(points,y,color,underside=false) {
    const c=palette(color),start=pos.length/3
    for (const pt of points) {
      pos.push(pt.x,y,pt.y)
      normal.push(0,underside?-127:127,0)
      uv.push(.4941,.1)
      tint.push(c.r*255,c.g*255,c.b*255,255)
    }
    for (const [a,b,d] of T.ShapeUtils.triangulateShape(points,[])){
      if(underside)index.push(start+a,start+b,start+d)
      else index.push(start+d,start+b,start+a)
    }
  }
  function pitch(s){
    const edge=s.sides[s.main],frame=roofFrame(s.points,edge)
    orient(edge.a.x,edge.a.y,edge.dx,edge.dz)
    pitchFaces(frame,T.ShapeUtils.triangulateShape(s.points,[]),s.pitch,s.rise,(poly,n,end)=>{
      const start=pos.length/3,scale=Math.hypot(...n)||1
      const color=palette(end?s.paint:s.roof)
      occupancy=255
      for(const [x,z,rise] of poly){
        const u=(x-frame.left)/frame.width,v=(z-frame.back)/frame.depth
        point(x,s.top+rise,z,n[0]/scale,n[1]/scale,n[2]/scale,
          end?1012:roofTile[0]+3+u*506,end?1842:roofTile[1]+3+v*250,color)
      }
      for(let j=2;j<poly.length;j++){
        if(end)index.push(start,start+j-1,start+j)
        else index.push(start,start+j,start+j-1)
      }
    })
  }
  function finish(mat){
    if (!pos.length)return null
    const geo=new T.BufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true))
    geo.setAttribute('color',new T.Uint8BufferAttribute(tint,4,true))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  return {orient,face,side,cap,ledge,awning,roof,pitch,finish}
}

const whites=[0xfffefa,0xf6e6cb,0xe5edec,0xf4f5ea,0xe3e4de,0xffefdf]
const roofs=[0x69787c,0x697585,0x928e84,0x776e64]
const WHITE=0xffffff
const levels=[3.05,3.05,3.5,2.85,4]
const tints=[0xfff9e9,0xb0cac5,0xe9c588,0xfff3e7,0xf5bd99,0xbfcfdd,0xede3bf,0xe2d6c9]
const newRender=[0xfaf7ef,0xf5ecdc,0xf8efe4,0xf9f8ed,0xe9e9df,0xe0e7e9,0xeee9d9]
// Muted aggregate, old plaster and painted lime render. Keep known
// finishes ahead of illustrative variation, including hand-built landmarks.
const slabTints=[0xd6cdbd,0xc6ced1,0xe6d4ba,0xd1d4c6,0xe8ddd0,0xeee8d7,0xd4cdcd]
const cores=[0x944f45,0x567985,0x91a493,0xc79651,0x78838b,0x977363,0x66867f,0x919ba4]
function mix(n) {
  n=Math.imul(n^(n>>>16), 0x7feb352d)
  n=Math.imul(n^(n>>>15), 0x846ca68b)
  return (n^(n>>>16))>>>0
}

// Tile by floor and by room. Truncate UVs at the building edges to avoid
// stretched windows. Each full tile paints up to sixteen windows in two faces.
function tile(g,x,y,w,h,cols,floors,atlas,sw,tone,d=0) {
  const cw=w/cols, fh=h/floors
  for(let col=0;col<cols;col+=sw) {
    for(let row=0;row<floors;row+=4) {
      const n=Math.min(sw,cols-col),f=Math.min(4,floors-row)
      g.face(x+col*cw,y+row*fh,x+(col+n)*cw,y+(row+f)*fh,d,tone,
        [atlas[0],atlas[1]+(4-f)*CELL,n*CELL,f*CELL])
    }
  }
}

const namedColors={white:0xffffff,grey:0xd6d2c8,gray:0xd6d2c8,blue:0x8eabc4,
  beige:0xe9dfce,red:0xb87861,yellow:0xe7c978,brown:0x967964,
  green:0x9cb09f,orange:0xdfa279,cream:0xf6e6c6,pink:0xd7b5af}
function facadeTint(raw,fallback) {
  const name=String(raw).toLowerCase().trim()
  if(/^#[a-f0-9]{6}$/.test(name))return parseInt(name.slice(1),16)
  return Object.hasOwn(namedColors,name)?namedColors[name]:fallback
}
function address(g,ref,center,middle,size,d){
  if(!ref)return
  const digits=String(ref).trim().toUpperCase().replace(/A$/,'А')
  if(!/^\d{1,4}[А-ЯA-Z]?$/.test(digits))return
  const code=[...digits].map(c=>alphabet.indexOf(c))
  if(code.includes(-1))return
  const u=center-code.length*size*.5
  g.face(u-size*.17,middle-size*.91,u+size*(code.length+.17),middle+size*.91,d,0xdedbc8)
  for(let j=0;j<code.length;j++)
    g.face(u+j*size,middle-size*.8,u+(j+1)*size,middle+size*.8,d+.035,WHITE,number(code[j]))
}

// Sofia council's BS-69-Sf section 42–3112–223 drawings use a 3.60 m
// structural bay and 1.20 m loggias. Apply those proportions only to likely
// panel sections. Storeys, overall heights and access points prefer map data.
export function roofStructure(data,index){
  if(data.blocks[index])return profile(data.blocks[index],data.facts?.[index]||{})
}
function profile(block,fact,shops){
  const [kind,estimated,seed]=block
  const points=[]
  for(let i=3;i<block.length;i+=2)points.push(new T.Vector2(block[i],block[i+1]))
  if(!T.ShapeUtils.isClockWise(points))points.reverse()
  const area=Math.abs(T.ShapeUtils.area(points))
  const known=fact.kind&&fact.kind!=='yes'
  let use=known?fact.kind:fact.model
  // An untyped outline could be a one-storey shed, not a row of flats.
  // Keep the zoning assumptions out of the places index and public records.
  if(!use&&!shops?.length&&!fact.ref&&!fact.look&&!fact.entrances?.length){
    if(fact.zone==='industrial')use=area<68?'shed':'industrial'
    else if(fact.zone==='commercial'||fact.zone==='retail')use=area>110?'commercial':'service'
    else if(fact.zone==='residential'&&kind===0&&area<250&&(!fact.levels||fact.levels<=3))use='house'
  }
  const floors=Math.max(1,Math.min(45,Math.round(Number(fact.levels)||fact.levelHint||estimated)))
  const cottage=['house','detached','semidetached_house'].includes(use)
  const office=use==='office'||fact.material==='glass'
  const residential=kind===1||use==='apartments'||use==='residential'||fact.style==='panel'
  const retail=!office&&!residential&&(['retail','commercial','kiosk','supermarket'].includes(use)||!!shops?.length)
  const education=['school','university','college','kindergarten','hospital'].includes(use)
  const industrial=['warehouse','industrial','hangar','manufacture','sports_centre','fire_station'].includes(use)
  const canopy=use==='roof'||use==='carport'
  const garage=use==='garage'||use==='garages'
  const serviceBox=!cottage&&!retail&&!residential&&!industrial&&!canopy&&!garage&&(kind===3||use==='service'||use==='shed')
  const home=residential&&!office&&!cottage
  // Height alone is a poor proxy for prefab construction, particularly
  // for compact, unnumbered apartment houses along the boulevards.
  const panel=home&&floors<10&&(fact.style==='panel'||(!fact.style&&floors>=4&&floors<=9&&area>160&&
    fact.material!=='brick'&&(!fact.roof||fact.roof==='flat')&&(fact.ref||fact.material==='concrete'||(floors>=7&&area>700))))
  const tower=home&&floors>=10
  // Edges describe the actual outline, including recesses, returns and steps.
  const sides=points.map((a,i)=>{
    const b=points[(i+1)%points.length]
    const len=a.distanceTo(b),dx=(b.x-a.x)/(len||1),dz=(b.y-a.y)/(len||1)
    return {a,b,len,dx,dz,coverage:null,entries:null,shops:null}
  })
  let main=0
  for(let i=1;i<sides.length;i++)if(sides[i].len>sides[main].len)main=i
  const longest=sides[main].len
  const shape=fact.roof||(cottage?(seed%3?'hipped':'gabled'):fact.attic?'hipped':'flat')
  const pitch=['hipped','gabled','pyramidal','half-hipped','round','quadruple_saltbox'].includes(shape)&&area>9?shape:null
  const depth=area/Math.max(longest,1)
  const rise=pitch?Math.min(Math.max(1,depth*.23),fact.attic?3.9:3.15):0
  let estimate=floors*levels[kind]
  if(panel)estimate=floors*2.8+1.12
  else if(tower)estimate=floors*2.86+1.02
  else if(education)estimate=floors*3.35+.4
  else if(industrial)estimate=Math.max(4.6,floors*3.9)
  else if(garage||serviceBox)estimate=floors*2.62
  const height=Number(fact.height)
  const top=height>rise+1.5&&height<=180?height-rise:estimate
  // The compact map only stores way ID modulo 997. Combine it with a
  // fixed footprint anchor so that nearby slabs don't share every detail.
  const colorway=mix(seed+Math.imul(Math.round(points[0].x*2),5171)+Math.imul(Math.round(points[0].y*2),271))
  const renewed=(panel||tower)&&!fact.colour&&colorway%9===0
  const fresh=!panel&&home&&(!tower||fact.material==='brick')&&(!fact.ref||fact.material==='brick')
  const compact=fresh&&floors>=4&&floors<=9&&area<=700&&!pitch&&!fact.style&&!fact.ref
  const roof=facadeTint(fact.roofColour||fact.look?.roof,pitch?[0xffe6d2,0xf5c1a8,0xdaaa95][seed%3]:
    industrial?0x9ca5a6:panel?0x959293:tower?0x818994:roofs[seed%roofs.length])
  const paint=facadeTint(fact.colour||fact.look?.paint,fact.material==='brick'?0xd5a387:
    cottage?limewash[colorway%limewash.length]:renewed?0xfff5dc:
    panel?slabTints[colorway%slabTints.length]:tower?[0xe8ecf1,0xffefd7,0xd4dce4][seed%3]:education?0xfff3dc:whites[seed%whites.length])
  // A continuous elevation uses a consistent finish. Small repairs and
  // different glazing remain local to each apartment in the atlas.
  const accent=facadeTint(fact.look?.trim||fact.colour,education?(use==='kindergarten'?0xe2a44a:0xaa6954):
    compact?[0xb39784,0x9a8072,0xb19a84,0xa6a7a4,0x778292][colorway%5]:
    (tower||panel)&&!renewed&&!fresh?cores[(colorway>>>7)%cores.length]:
    renewed||fresh?renewals[(colorway>>>3)%renewals.length]:accents[seed%accents.length])
  const s={fact,seed,floors,area,points,sides,main,longest,top,roof,pitch,rise,paint,accent,cottage,
    home,panel,tower,office,retail,education,industrial,canopy,garage,serviceBox,fresh,compact,renewed,
    core:(colorway>>>11)%4}
  if(panel||fact.look?.bands){
    const frame=roofFrame(points,sides[main])
    s.bands=slabBands(s,frame)
    if(s.bands?.length>1)s.frame=frame
  }
  return s
}

// Pick up the same section on opposite facades, even where individual
// balcony returns split the perimeter into a dozen short edges.
function section(s,e,u){
  if(!s.frame)return 0
  const {left,width,local}=s.frame
  const x=local(e.a.x+e.dx*u,e.a.y+e.dz*u)[0]
  return Math.min(s.bands.length-1,Math.max(0,Math.floor((x-left)*s.bands.length/width)))
}
function sectionTrim(s,e,u){
  const k=section(s,e,u)
  return !k||s.fact.colour||s.fact.look?.trim?s.accent:renewals[mix(s.seed+37*k)%renewals.length]
}

const along=(s,x,z)=>(x-s.a.x)*s.dx+(z-s.a.y)*s.dz
const normal=(s,x,z)=>(z-s.a.y)*s.dx-(x-s.a.x)*s.dz
const key=p=>(Math.round(p.x*2)+12000)*25000+Math.round(p.y*2)

// Coincident wall sections need a roof step, never a pair of opposed windows.
// Index endpoints once. This also handles a long edge split across neighbours.
function survey(blocks,facts,fronts){
  const corners=new Map()
  const structures=blocks.map((b,i)=>profile(b,facts[i]||{},fronts.get(i)))
  for(const s of structures){
    for(const edge of s.sides){
      if(edge.len<.1)continue
      for(const p of [edge.a,edge.b]){
        const index=key(p)
        const matches=corners.get(index)
        if(matches)for(const other of matches){
          if(other.dx*edge.dx+other.dz*edge.dz>-.998)continue
          const a=along(edge,other.a.x,other.a.y),b=along(edge,other.b.x,other.b.y)
          const u=Math.max(0,b),v=Math.min(edge.len,a)
          if(v-u<.28)continue
          const c=Math.max(0,along(other,edge.b.x,edge.b.y)),d=Math.min(other.len,along(other,edge.a.x,edge.a.y))
          ;(edge.coverage??=[]).push([u,v,other.top])
          ;(other.coverage??=[]).push([c,d,s.top])
        }
        edge.top=s.top
        if(!matches)corners.set(index,[edge])
        else matches.push(edge)
      }
    }
  }
  for(const [id,s] of structures.entries()){
    const {sides,points}=s
    for(const [i,e] of sides.entries()){
      const {len,a}=e
      e.finish=mix(key(a)^s.seed)
      const prior=points[(i+points.length-1)%points.length],after=points[(i+2)%points.length]
      const before=-normal(e,prior.x,prior.y),next=-normal(e,after.x,after.y)
      e.projected=len>2.45&&len<8.2&&before>.39&&next>.39&&Math.max(before,next)<2.35
      e.recessed=before<-.35&&next<-.35
      if(s.panel&&len>7.5&&len<17.5){
        let min=0,max=len,depth=0
        for(const t of points){
          const u=along(e,t.x,t.y)
          min=Math.min(min,u);max=Math.max(max,u)
          depth=Math.max(depth,-normal(e,t.x,t.y))
        }
        e.blind=depth>len*1.35&&(max-min<len*1.6||Math.min(before,next)>12&&len<14)
      }
      if(e.coverage){
        const sorted=[0,len,...e.coverage.flatMap(([l,r])=>[l,r])].sort((a,b)=>a-b)
        e.runs=[]
        for(let j=1;j<sorted.length;j++){
          const l=sorted[j-1],r=sorted[j]
          if(r-l<.025)continue
          let base=0
          for(const [x,y,h] of e.coverage)if(l>=x&&r<=y)base=Math.max(base,h)
          e.runs.push([l,r,base])
        }
      }
    }
    const blocked=(e,k)=>e.coverage?.some(([l,r])=>k>l-.1&&k<r+.1)
    function closest(x,z,outside){
      let edge,k,best=Infinity
      for(const e of sides){
        if(e.len<1.6)continue
        if(outside&&outside[1]*e.dx-outside[0]*e.dz<.92)continue
        const u=Math.min(e.len,Math.max(0,along(e,x,z)))
        if(blocked(e,u))continue
        const d=Math.hypot(e.a.x+u*e.dx-x,e.a.y+u*e.dz-z)+Math.max(0,2.4-e.len)
        if(d<best){best=d;edge=e;k=u}
      }
      if(best<2)return [edge,k]
    }
    for(const store of fronts.get(id)||[]){
      const found=closest(...store.door,store.outside)
      if(!found)continue
      const [edge,k]=found
      const w=Math.min(edge.len,store.width||14)
      const u=Math.min(edge.len-w,Math.max(0,k-w/2))
      ;(edge.shops??=[]).push([u,u+w])
    }
    for(const [x,z] of s.fact.entrances||[]){
      const found=closest(x,z)
      if(!found)continue
      const [edge,k]=found
      if(edge.shops?.some(([u,v])=>k>u-1.6&&k<v+1.6))continue
      ;(edge.entries??=[]).push(k)
    }
    // A single, coherent access elevation when ground access was not mapped.
    // Choose a useful exposed face instead of a short end on a surveyed slab.
    if(!s.fact.entrances?.length&&(!fronts.has(id)||s.fact.godech)){
      let choice=null,score=0
      for(const e of sides){
        if(e.coverage||e.blind||e.len<2.1||e.projected||e.shops)continue
        const face=s.fact.front
        const facing=face?e.dx*face[1]-e.dz*face[0]:0
        const rank=face&&e.len>=3.2&&facing>.88?30+Math.min(14,e.len)*facing:
          s.garage&&s.longest<8?1/Math.max(.15,Math.abs(e.len-3.25)):
          e.len*(s.home&&e.dx<0?1.18:1)*(e.recessed?1.3:1)
        if(rank>score){score=rank;choice=e}
      }
      if(choice){
        const n=s.panel?Math.max(1,Math.round(choice.len/21.6)):1
        choice.entries=Array.from({length:n},(_,i)=>(i+.5)*choice.len/n)
      }
    }
  }
  return structures
}

function panels(g,l,r,y,h,n,tone){
  const cols=Math.max(1,Math.round((r-l)/3.6))
  for(let col=0;col<cols;col+=4)for(let f=0;f<n;f+=2){
    const w=Math.min(4,cols-col),k=Math.min(2,n-f)
    g.face(l+(r-l)*col/cols,y+h*f/n,l+(r-l)*(col+w)/cols,y+h*(f+k)/n,0,tone,
      [0,1536,w*CELL,k*CELL])
  }
}

function entrance(g,s,u,v,h,fine){
  const w=v-u,c=(u+v)*.5
  const cap= Math.min(2.94,h-.05)
  const door=s.office||s.retail?glassDoor:portal
  if(!fine){
    g.face(u,0,v,h,.064,WHITE,door)
    return
  }
  g.ledge(u-.08,v+.08,cap-.12,cap+.07,1.31,s.accent)
  g.face(u-.075,cap-.17,v+.075,cap-.116,1.32,0x646e6d)
  g.ledge(u,u+.13,0,cap-.12,.41,0xccc6b9)
  g.ledge(v-.13,v,0,cap-.12,.41,0xccc6b9)
  g.ledge(u,v,0,.12,1,0x99978f)
  g.ledge(u,v,.12,.24,.68,0xb7b5b0)
  g.face(c-.36,cap-.27,c+.36,cap-.2,.10,WHITE,tube)
  if(w>1.92&&s.home){
    if((s.panel||s.tower)&&w>2.42){
      // Paired dark doors set behind the concrete portal, with mailboxes
      // to the left. Keep the surveyed block number readable above it.
      const style=mix(s.seed+Math.round(u*255))
      const left=u+w*.365,right=u+w*.796
      g.face(left,.21,right,cap-.283,.093,WHITE,steelDoor(style%2))
      g.ledge(left-.04,left,.23,cap-.26,.142,0x525850)
      g.ledge(right,right+.04,.23,cap-.26,.142,0x525850)
      g.face(u+w*.181,1.14,u+w*.304,1.62,.107,WHITE,intercom)
      if(style%3!==1)g.face(u+w*.809,1.21,v-.142,1.851,.107,WHITE,notices)
      g.face(u-.03,cap-.359,v+.03,cap+.018,1.328,0x676863)
      g.face(u-.03,cap-.322,v+.03,cap-.04,1.331,s.accent)
      g.face(u+.23,cap-.39,u+.68,cap-.335,1.342,WHITE,tube)
      g.face(u+.13,.097,v-.13,.125,1.01,0x66635f)
      g.face(u+.13,.215,v-.13,.248,.691,0xe2dfd3)
      address(g,s.fact.ref,c,cap-.166,.216,1.349)
    }else address(g,s.fact.ref,c,cap-.035,.104,1.34)
  }
  if(s.education&&w>2.6){
    for(const x of [u+.14,v-.24])g.ledge(x,x+.1,0,cap-.08,1.15,0x57595b,1.03)
    if(s.fact.look?.number){
      // Recessed gate, enamel number and the narrow lip above the canopy.
      g.ledge(u-.12,v+.12,cap+.07,cap+.17,1.34,0x585e60)
      g.face(u+.23,.34,u+.54,cap-.15,.17,0x505c60)
      g.face(v-.54,.34,v-.23,cap-.15,.17,0x505c60)
      address(g,s.fact.look.number,c,cap+.023,.213,1.37)
    }
  }
  if(s.home&&s.floors>=5){
    // Put the lift head above its own shaft, independent of footprint order.
    g.ledge(u+.05,v-.05,s.top,s.top+1.94,-.68,0xafa99c,-3.22)
    g.face(u+.05,s.top,v-.05,s.top+1.94,-.65,WHITE,service)
    g.ledge(u-.11,v+.11,s.top+1.94,s.top+2.17,-.55,0x63696b,-3.33)
  }
}
// Lyulin 8: the projection belongs to the outline when mapped. Behind each
// rail, fit either a recessed wall or a later enclosed balcony, flat by flat.
function godechGallery(g,s,e,u,v,base,fh,floors,fine){
  const w=v-u,style=s.fact.gallery
  const depth=e.projected?.115:style==='r'?1.08:style==='m'?.89:1.19
  const exposed=style==='g'?14:style==='m'?38:68
  const span=w>5.2?2:1,step=w/span
  const end=base+floors*fh
  if(!fine){
    g.side(u,base,end,0,depth,s.paint)
    g.side(v,base,end,depth,0,s.paint)
    g.cap(u,base,v,0,depth,0x78797a)
    g.cap(u,end,v,depth,0,s.paint)
    g.ledge(u-.045,v+.045,end-.11,end+.13,depth+.19,0xaca99f)
  }
  for(let n=0;n<floors;n++){
    const y=base+fh*n
    if(!fine)g.ledge(u,v,y,y+.12,depth+.08,0xd1cdc0)
    for(let i=0;i<span;i++){
      const l=u+step*i,r=l+step
      const k=mix(e.finish+Math.round(l*91)+n*271)
      const open=k%100<exposed
      const paint=[s.paint,0xe5ddd1,0xc0c7c3,0xf5f2e6,0xcbd6cb,s.accent][(k>>>8)%6]
      const frame=(k>>>10)%5?0xefece0:0x554843
      const sill=y+fh*(open?.34:.392)
      const inset=open?.018:depth
      if(!fine){
        const t=bay((k>>>5)%6)
        g.face(l,y+.12,r,y+fh,inset,WHITE,[t[0],t[1]+CELL*((k>>>12)%4),256,CELL])
        g.face(l,y+.12,r,sill,depth+.019,open?0xa9a59a:paint,concrete(k%2))
        g.face(l,sill-.05,r,sill+.035,depth+.047,0x686966)
        if(!open){
          for(const j of [l,r-.068])g.face(j,sill,j+.068,y+fh,depth+.045,frame)
        }
        continue
      }
      if(open){
        g.ledge(l,r,sill+.16,sill+.21,depth+.15,0x404547,depth+.035)
        for(let x=l+.10;x<r;x+=.29)g.face(x,y+.135,x+.028,sill+.17,depth+.11,0x515254)
        if((k>>>3)%3===1&&step>2.42)g.awning(l+.12,r-.12,y+fh-.083,depth+.06,k%2?0x799455:0xc9a866)
      }else{
        const panes=Math.max(2,Math.round(step/((k>>>6)%2?.92:1.14)))
        const upper=y+fh-.16
        for(let j=1;j<panes;j++){
          const x=l+step*j/panes
          g.face(x-.029,sill,x+.029,upper,depth+.059,frame)
        }
        if(k%3)g.face(l,upper-.39,r,upper-.338,depth+.06,frame)
        g.face(l,upper,r,upper+.105,depth+.05,frame)
        if(k%6===0){
          const x=l+.13
          g.ledge(x,x+.78,y+.31,y+.8,depth+.31,0xbfbeb0,depth)
          g.face(x,y+.31,x+.78,y+.8,depth+.32,WHITE,vent)
        }
      }
    }
  }
}


function loggia(g,s,e,u,v,y,fh,floors,fine){
  if(s.fact.gallery&&v-u>2.1)return godechGallery(g,s,e,u,v,y,fh,floors,fine)
  const high=y+fh*floors,w=v-u
  if(s.compact&&!e.projected&&w>2&&fh>2.2){
    // Keep the windows set back behind open balconies on short elevations.
    const depth=.94
    if(!fine)g.face(u,y,v,high,0,s.accent)
    for(let i=0;i<floors;i++){
      const b=y+i*fh
      if(!fine){
        g.face(u+.19,b+.1,v-.19,b+fh*.84,.034,WHITE,[officeGlass[0],officeGlass[1],192,96])
        g.ledge(u,v,b,b+.17,depth,s.paint)
        g.face(u,b+.17,v,b+.98,depth-.037,0x758289)
        g.side(u,b+.17,b+.98,0,depth,0x6a7479)
        g.side(v,b+.17,b+.98,depth,0,0x6a7479)
      }else{
        g.face(u,b+.98,v,b+1.052,depth,0x353c44)
        for(let x=u+.09;x<v;x+=1.13)g.face(x,b+.17,x+.046,b+1.04,depth,0x454947)
      }
    }
    return
  }
  const depth=e.projected?.095:s.panel?1.18:s.tower?.94:.75
  const tone=s.renewed||s.fresh?sectionTrim(s,e,u):s.tower?0xd4d8d6:0xd9d6c9
  if(!fine){
    // Use the surveyed projection once. A plan already tracing a loggia
    // should not get a second metre-deep balcony projecting out from it.
    g.side(u,y,high,0,depth,tone)
    g.side(v,y,high,depth,0,tone)
    g.cap(u,high,v,depth,0,tone)
    g.cap(u,y,v,0,depth,0x83837e)
    for(let n=0;n<floors;n+=4){
      const f=Math.min(4,floors-n)
      const style=(e.finish+Math.round(u*2)+n/4)%6
      const tile=bay(style)
      g.face(u,y+fh*n,v,y+fh*(n+f),depth,WHITE,[tile[0],tile[1],256,f*CELL])
      for(let i=0;i<f;i++){
        const key=mix(e.finish+(n+i)*43+Math.round(u*97))
        const uniform=s.renewed||s.fresh
        if(!uniform&&(s.fact.colour||key%5>=2))continue
        const color=uniform?s.accent:key%3?tints[(key>>>5)%tints.length]:0xfffbf1
        g.face(u,y+fh*(n+i+.045),v,y+fh*(n+i+.383),depth+.016,color,concrete(1))
      }
    }
    return
  }
  for(const x of [u,v-.092])g.face(x,y,x+.092,high,depth+.025,tone)
  // Slab lips, rail caps and utility units cast contact shadows. In enclosed
  // loggias the varied frame and renovation finishes are baked into the atlas.
  for(let n=0;n<floors;n++){
    const f=y+fh*n
    g.face(u-.03,f-.089,v+.03,f+.05,depth+.1,0xd7d5cb)
    g.cap(u-.03,f-.089,v+.03,depth-.025,depth+.1,0x929087)
    g.face(u,f+fh*.388,v,f+fh*.41,depth+.043,0x4c5352)
    const appliance=mix(e.finish+n*43+Math.round(u*97))
    // Individual open balustrades, laundry, flower boxes, blinds and air conditioners.
    if(w>2.35&&!s.fresh&&appliance%13===0){
      const width=Math.min(w-.3,3.8)
      const left=appliance%2===0?u+.15:v-.15-width
      g.awning(left,left+width,f+fh-.076,depth+.059,[0xb35141,0x4f897a,0xe1ad57,0xdcc49e][appliance%4])
    }else if(w>2.35&&(s.fresh||appliance%7<2)){
      g.ledge(u+.02,v-.02,f+.97,f+1.026,depth+.19,0x384343,depth+.073)
      for(let j=u+.14;j<v-.05;j+=.345)g.face(j,f+.066,j+.033,f+.99,depth+.159,0x41494b)
      if(!s.fresh&&appliance%2===0){
        g.ledge(u+.33,u+1.33,f+.756,f+.996,depth+.34,0x884530,depth+.18)
        for(let j=0;j<4;j++)g.face(u+.36+j*.225,f+.995,u+.57+j*.225,f+1.14+.09*(j%2),depth+.29,0x537444)
      }
    }else if(w>2.45&&appliance%9===1&&!s.renewed){
      const high=f+fh*.733
      g.face(u,high,v,high+.014,depth+.29,0x40342f)
      for(let i=0;i<4;i++){
        const a=u+.19+i*(w-.24)/4
        const hue=[0xeee7d9,0x324d68,0x9c4a49,0xe9c579,0xb5c6c3][(appliance+i)%5]
        g.face(a,high-.48-.14*(i%3),a+w*.158,high+.018,depth+.3,hue)
      }
    }else if(w>2.45&&appliance%5===1){
      const l=appliance%2===0?v-1.11:u+.23
      g.ledge(l,l+.84,f+.26,f+.82,depth+.31,0xb7b9b2,depth)
      g.face(l,f+.26,l+.84,f+.82,depth+.32,WHITE,vent)
    }
  }
}

function apartments(g,s,e,l,r,base,fh,floors,fine){
  const length=r-l,top=base+floors*fh
  const columns=Math.max(1,Math.round(length/(s.panel?3.6:3.26)))
  const w=length/columns
  const fullBay=e.projected&&!e.entries&&!e.shops
  const broad=s.panel&&!e.entries&&e.dx>-.24
  function windows(left,right){
    if(right<=left)return
    if(fine){
      if(w<2.1)return
      // Outside blinds, individual sill caps and sunshades for upper
      // flats. Leave the existing balcony and staircase runs unobstructed.
      for(let j=left;j<right;j++){
        const x=l+(j+.5)*w,span=w*(s.tower?.286:.32)
        const seed=mix(e.finish+Math.round(x*37))
        for(let i=base<1?1:0;i<floors;i++){
          const code=mix(seed+i*313)
          if(code%10>=3)continue
          const y=base+fh*i,head=y+fh*.84
          if(code%10===0){
            const bottom=head-fh*(.09+((code>>>6)%6)*.059)
            const tone=[0xc9cbc5,0xe5e4d7,0x9ca5a5,0xe9ddc9][(code>>>10)%4]
            g.face(x-span,bottom,x+span,head,.135,tone)
            g.face(x-span,bottom-.04,x+span,bottom,.15,0x424e50)
            for(let h=bottom+.089;h<head-.055;h+=.104)
              g.face(x-span,h,x+span,h+.012,.142,0x909795)
          }else if(!s.fresh&&code%7===1&&fh>2.42){
            g.awning(x-span,x+span,head+.095,.131,[0x417064,0xc69150,0x657a8b,0xc97054][(code>>>12)%4])
          }else{
            const h=y+fh*.331
            g.cap(x-span,h,x+span,.22,.07,0xe1dfd3)
            g.face(x-span,h-.054,x+span,h,.22,0xc1bdb5)
          }
        }
      }
      if(!(s.panel||s.tower)||base>=1)return
      // Pavement-level projecting sills and grilles on individual flats.
      for(let j=left;j<right;j++){
        const x=l+(j+.5)*w,y=base+fh*.325,span=w*.323
        const detail=mix(e.finish+Math.round(x*37))
        g.face(x-span,y,x+span,y+.057,.176,0xd1d2c8)
        g.cap(x-span,y+.057,x+span,.176,0,0xeee9db)
        if(detail%4===0){
          const top=base+fh*.824
          for(let k=0;k<11;k++){
            const u=x-span+span*.2*k
            g.face(u-.016,y+.048,u+.016,top,.158,0x33403e)
          }
          for(const h of [y+.31,top-.19])g.face(x-span,h,x+span,h+.039,.163,0x35413c)
        }else if(detail%5===1){
          g.ledge(x-.59,x+.59,y+.059,y+.254,.31,0x9b5035,.085)
          for(let i=0;i<5;i++){
            const u=x-.55+i*.218
            g.face(u,y+.245,u+.191,y+.383+.052*(i%3),.269,0x597447)
            g.face(u+.066,y+.344,u+.141,y+.415,.278,i%2?0xe75451:0xf9b6aa)
          }
        }
      }
      return
    }
    for(let j=left;j<right;j+=4){
      const count=Math.min(4,right-j)
      // Stagger the first band so curtains and planters don't line up
      // across an entire slab assembled from many adjacent short edges.
      const firstBand=1+mix(e.finish+Math.round(l+w*j))%4
      for(let f=0;f<floors;){
        const n=Math.min(f?4:firstBand,floors-f)
        // Different panels can be insulated together by a flat owner.
        // Shift the UV sample within the row instead of repeating a vertical
        // line of identical curtains / air conditioners on all floors.
        const variation=mix(e.finish+f*113+Math.round((l+w*j)*91))
        const batch=wall(s.tower?1:s.panel?((variation>>>7)&1):2)
        const offset=(variation>>>5)%(5-count)
        const row=(variation>>>10)%(5-n)
        const k=s.frame&&section(s,e,l+(j+count*.5)*w)
        const tone=k&&!s.fact.colour&&!s.fact.look?.paint?newRender[mix(s.seed+k*121)%newRender.length]:s.paint
        g.face(l+j*w,base+fh*f,l+(j+count)*w,base+(f+n)*fh,0,tone,
          [batch[0]+CELL*offset,batch[1]+CELL*row,CELL*count,CELL*n])
        if(s.renewed||s.fresh){
          if(s.compact||(j+f+s.seed)%3!==1){
            const first=s.compact?0:(variation>>>4)%count, width=Math.min(s.fresh&&!s.compact?2:1,count-first)
            g.face(l+(j+first)*w,base+fh*f,l+(j+first+width)*w,base+fh*(f+n),.032,sectionTrim(s,e,l+j*w),
              [batch[0]+CELL*(offset+first),batch[1]+CELL*row,CELL*width,CELL*n])
          }
        }else if((s.panel||s.tower)&&(!s.fact.colour||s.fact.gallery)){
          // Separate renovations often run horizontally across neighbouring
          // rooms of a single flat. Vary their span and leave uninsulated gaps.
          for(let level=0;level<n;level++){
            const key=mix(variation+level*591)
            if(key%100>=(count===1?29:56))continue
            const first=(key>>>7)%count,width=Math.min(1+(key>>>11)%3,count-first)
            const x=l+(j+first)*w,y=base+(f+level)*fh,repair=wall(2)
            const color=s.fact.gallery?[0xd4e5e2,0xfff9ec,0xfffefe,0xead6c1,0xdde8ca][(key>>>16)%5]:key%4?tints[(key>>>16)%tints.length]:WHITE
            g.face(x,y,x+width*w,y+fh,.077,color,
              [repair[0]+CELL*((key>>>12)%(5-width)),repair[1]+CELL*((key>>>21)%4),CELL*width,CELL])
          }
        }
        f+=n
      }
    }
  }
  if(fullBay){
    loggia(g,s,e,l,r,base,fh,floors,fine)
  }else if(columns<3||floors<=2){
    windows(0,columns)
  }else{
    // Room-sized subdivisions on simplified outlines. Entrance façades have
    // smaller stacks, sunny façades paired loggias, towers use corner stacks.
    const sections=Math.max(1,Math.round(columns/(s.tower?5:6)))
    for(let j=0;j<sections;j++){
      const left=Math.round(columns*j/sections),right=Math.round(columns*(j+1)/sections)
      const count=(s.fact.gallery?s.fact.gallery==='g':broad)&&right-left>=4?2:1
      const k=s.tower?(j===0?left:right-count):left+Math.floor((right-left-count)/(2+s.seed%3))
      windows(left,k)
      const u=l+w*k,v=u+count*w
      if(!fine)g.face(u,base,v,base+fh,0,s.paint,[0,0,CELL*count,CELL])
      loggia(g,s,e,u,v,base+fh,fh,floors-1,fine)
      windows(k+count,right)
    }
  }
  if(!fine&&base<1){
    for(let i=0;i<columns;i+=3){
      const n=Math.min(3,columns-i)
      g.face(l+i*w,0,l+(i+n)*w,base,.024,0xcacbc6,[cellar[0],cellar[1],128*n,cellar[3]])
    }
  }
  if(!fine&&top<s.top-.02)g.face(l,top,r,s.top,.01,s.paint,concrete(1))
}

function elevation(g,s,e,left,right,base,fh,floors,fine){
  const len=right-left
  if(len<.01)return
  const top=s.top,finish=s.paint
  if(len<1.88){
    if(!fine)g.face(left,base<1?0:base,right,top,0,finish,concrete(0))
    return
  }
  if(s.cottage){
    const count=Math.max(1,Math.round(len/3.6))
    if(!fine){
      tile(g,left,base,len,fh*floors,count,floors,wall(5),4,finish)
      g.face(left,base,right,base+.43,.077,0x857869,concrete(0))
    }else if(len>2.6){
      for(let j=0;j<count;j++){
        const x=left+(j+.5)*len/count,w=len/count*.272
        for(let n=0;n<floors;n++){
          const y=base+fh*n
          g.ledge(x-w,x+w,y+fh*.166,y+fh*.197,.213,0xf4ddc0)
          if(s.core===1||s.core===3){
            // Timber shutters and stone lintels on smaller detached homes.
            const tone=s.core===1?0x516853:0x80513b
            for(const a of [x-w*1.35,x+w*.89]){
              g.face(a,y+fh*.205,a+w*.46,y+fh*.833,.075,tone)
              for(const h of [.31,.71])g.face(a,y+fh*h,a+w*.46,y+fh*h+.064,.09,0x493e37)
            }
            g.ledge(x-w*1.4,x+w*1.4,y+fh*.84,y+fh*.878,.128,0xe9d8bd)
          }
          if(n&&j===0&&s.seed%3&&w>.88){
            g.ledge(x-w*1.41,x+w*1.41,y-.14,y,.94,0xaaa799)
            g.ledge(x-w*1.41,x+w*1.41,y+.79,y+.851,.918,0x403632,.85)
            for(let k=x-w*1.41;k<x+w*1.42;k+=.211)g.face(k,y,k+.038,y+.813,.89,0x513b33)
          }
        }
      }
    }
    return
  }
  if(s.home){
    apartments(g,s,e,left,right,base,fh,floors,fine)
    return
  }
  const shop=s.retail&&base<1
  const rooms=Math.max(1,Math.round(len/(s.education?3.75:3.15)))
  if(shop&&!fine){
    const count=Math.max(1,Math.round(len/3.3))
    for(let i=0;i<count;i+=4){
      const n=Math.min(4,count-i)
      g.face(left+len*i/count,0,left+len*(i+n)/count,fh,0,WHITE,
        [storefront[0],storefront[1]+((s.seed+i/4)%4)*CELL,n*CELL,CELL])
    }
    g.face(left,fh*.76,right,fh,.058,fascia[s.seed%fascia.length],frontPanel)
  }
  const start=shop?1:0
  if(floors>start&&!fine){
    if(s.office){
      for(let i=0;i<floors;i++){
        const y=base+i*fh,count=Math.max(1,Math.round(len/7.8))
        g.face(left,y,right,y+fh,0,0x9ca5a5,frontPanel)
        for(let j=0;j<count;j++)g.face(left+len*j/count,y+.18*fh,left+len*(j+1)/count,y+.98*fh,.025,WHITE,officeGlass)
      }
    }else{
      const k=s.education?4:s.retail?6:5
      tile(g,left,base+start*fh,len,fh*(floors-start),rooms,floors-start,wall(k),4,finish)
      if(s.fact.campus===40){
        for(let i=0;i<floors;i++){
          const y=base+i*fh
          g.face(left,y,right,y+.227*fh,.04,0xffc33d)
          g.face(left,y+.858*fh,right,y+fh,.04,0xfff9e9)
        }
        for(let i=0;i<=rooms;i++){
          const x=left+len*i/rooms
          g.face(Math.max(left,x-.14),base,Math.min(right,x+.14),top,.061,0xfff8ec)
        }
      }else if(s.fact.campus===56){
        // Pale lintel, ochre aprons and warm mullions between classrooms.
        for(let i=0;i<floors;i++){
          const y=base+i*fh
          g.face(left,y,right,y+.204*fh,.027,0xe4b374)
          g.face(left,y+.876*fh,right,y+fh,.027,0xf5eddb)
        }
        for(let i=1;i<rooms;i++){
          const x=left+len*i/rooms
          g.face(x-.062,base,x+.062,top,.033,0xb87b60)
        }
      }else if(s.education&&s.fact.look){
        const n=s.fact.look.number
        const nursery=s.fact.kind==='kindergarten'
        const band=n==='97'?.32:n==='96'?.16:nursery?.13:.226
        for(let i=0;i<floors;i++){
          const y=base+i*fh
          g.face(left,y,right,y+fh*band,.03,nursery?s.paint:s.accent)
          g.face(left,y+fh*.866,right,y+fh,.03,nursery?s.accent:0xfff3dd)
        }
        for(let i=1;i<rooms;i++){
          const x=left+len*i/rooms,w=n==='96'?.19:.097
          g.face(x-w,base,x+w,top,.045,n==='96'||nursery?s.accent:0xfff5e1)
        }
      }
    }
  }
  if(!fine){
    g.face(left,base,right,base+(shop?.17:.38),.052,0xa2a19a)
    return
  }
  if(s.education||s.office){
    const spacing=s.office?2:s.fact.kind==='kindergarten'?1:3
    for(let i=0;i<rooms;i+=spacing){
      const x=left+i*len/rooms
      const tone=s.office?0x5d696e:s.fact.kind==='kindergarten'&&!s.fact.look?[0x78a4a6,0xc57750,0xe7bd62][i%3]:s.accent
      g.ledge(x,x+(s.office?.109:.26),base,top,.16,tone)
    }
    for(let i=0;i<floors;i++){
      const y=base+i*fh+fh*(s.office?.18:.23)
      g.ledge(left,right,y-.12,y,.21,s.office?0x626e74:0xe9e5db)
    }
  }
  if(shop&&len>3){
    const style=(s.seed+Math.floor(left*7))%5
    g.ledge(left,right,fh*.709,fh*.765,style<2?.92:.42,s.accent)
    const bays=Math.ceil(len/3.4),span=len/bays
    for(let i=0;i<bays;i++){
      const a=left+span*i,b=a+span
      if((s.seed+i)%4===0){
        g.face(a,.018,b,fh*.712,.066,0xb3b4ad,shutter(s.seed%2))
        g.face(a,.22,b,.294,.078,0x555351)
      }else if(style<2){
        const n=Math.ceil(span/.39)
        for(let j=0;j<n;j++)
          g.face(a+j*span/n,fh*.607,a+(j+1)*span/n,fh*.734,.928,j%2?0xefead6:fascia[s.seed%fascia.length])
      }else if((i+s.seed)%2){
        g.face(a,fh*.146,b,fh*.221,.081,fascia[s.seed%fascia.length])
        for(let j=0;j<3;j++)g.face(a+.15+j*.32,1.022,a+.39+j*.32,1.398,.076,[0xe6bb59,0x9d3e2e,0xeceadf][j])
      }
      g.ledge(a,a+.114,0,fh*.715,.208,0x616668)
    }
  }
}

function faceRun(g,s,e,l,r,hidden,fine){
  const len=r-l,top=s.top
  if(hidden){
    if(!fine&&top>hidden)g.face(l,hidden,r,top,0,s.paint,concrete(0))
    return
  }
  if(s.canopy){
    if(!fine){
      g.face(l,top-.24,r,top,.01,0x7d8383)
      g.ledge(l,l+.113,0,top,.091,0x777e81,-.03)
    }
    return
  }
  const base=s.home?Math.min(.64,top*.08):0
  const cornice=s.home?Math.min(.48,top*.064):0
  const fh=(top-base-cornice)/s.floors
  const blank=e.blind&&!e.entries&&!e.shops
  if(!fine){
    if(len>2.9)g.face(l,top-.16,r,top,.048,0xbbbdbb)
  }else if(len>4.7){
    const color=s.rise?0x695144:0xc9cbca
    g.ledge(l,r,top-.1,top+.085,s.rise?.36:.185,color)
    if(len>8&&s.home&&!e.shops){
      g.ledge(l+.16,l+.24,.15,top,.117,0x929b99)
      for(let y=.8;y<top;y+=5.6)g.face(l+.142,y,l+.256,y+.062,.134,0x545e61)
      if(s.bands){
        // Sheet-metal flashing and expansion joints on long panel facades.
        g.ledge(l,r,top+.085,top+.142,.21,0x67696a)
        for(let x=l+21.6;x<r-1;x+=21.6){
          if(e.entries?.some(k=>Math.abs(k-x)<2))continue
          g.ledge(x-.064,x+.064,base,top-.11,.118,0x646665)
        }
      }
    }
  }
  if(blank||len<1.63){
    if(!fine){
      if(len<1.63)g.face(l,0,r,top,0,s.paint,concrete(0))
      else{
        panels(g,l,r,base,fh*s.floors,s.floors,s.paint)
        g.face(l,0,r,base,.02,0x898b85)
        g.face(l,top-cornice,r,top,.02,0xd1d0c8)
        if(s.fact.godech){
          const strip=Math.min(3.84,len*.31)
          g.face(l,base,l+strip,top-cornice,.04,s.fact.endBand,concrete(1))
          for(let j=1;j<s.floors;j++){
            const y=base+fh*j
            g.face(l,y,l+strip,y+.092,.052,0xe4ddca)
          }
          g.face(l+strip,top-fh*.40,r,top-cornice,.038,0x938f86,concrete(0))
          g.face(r-.24,base,r,top-fh*.57,.034,0xe5e2d9)
        }else if((s.panel||s.tower)&&!s.fact.colour&&!s.fact.look&&s.core<2){
          const x=s.core===0?l:r-len*.21
          g.face(x,base,x+len*.21,top-cornice,.028,s.accent,concrete(1))
          g.face(l,top-cornice-.74,r,top-cornice,.034,s.accent)
          g.face(x+len*.055,base,x+len*.083,top-cornice,.041,0xe8decb)
        }else if(s.renewed||s.seed%2===1){
          const y=base+fh*(s.floors-3)
          g.face(l,y,r,y+fh,.031,s.accent,concrete(1))
          g.face(l,y+fh,r,y+fh*2,.031,0xe1ba71,concrete(0))
        }
        address(g,s.fact.ref,(l+r)*.5,top-3.85,Math.min(len*.116,1.52),.066)
      }
    }
    return
  }
  if(s.garage||s.industrial||s.serviceBox){
    if(fine&&len>2.7&&top>2){
      // Raised door jambs, split metal gates and service eaves.
      g.face(l,.016,r,.23,.066,0x7d7e76)
      if(e.entries&&!e.shops&&s.garage){
        const count=Math.max(1,Math.round(len/3.18)),w=len/count
        for(let j=0;j<count;j++){
          const x=l+(j+.5)*w
          g.ledge(x-w*.5,x-w*.5+.09,0,top-.12,.114,0xbdb9aa)
          g.face(x-.021,.04,x+.021,top*.881,.084,0x27373a)
          g.ledge(x-.17, x+.11,.96,1.02,.133,0x4c5051)
        }
      }else if(s.industrial&&len>6){
        for(let x=l+.18;x<r-.15;x+=6.2)g.ledge(x,x+.135,.14,top,.185,0x727d7b)
        if(e.entries)g.ledge(l+.08,l+4.57,Math.min(top*.87,4.35),Math.min(top*.87,4.35)+.13,1.04,s.accent)
      }
    }
    if(!fine){
      if(s.garage&&e.entries&&!e.shops){
        const units=Math.max(1,Math.round(len/3.18))
        for(let j=0;j<units;j++){
          const tile=[1792,1024+((s.seed+j)%4)*128,256,128]
          g.face(l+len*j/units,0,l+len*(j+1)/units,top,0,s.paint,tile)
        }
      }else{
        const facing=s.industrial?shingles:concrete(1)
        const n=Math.max(1,Math.round(len/9))
        for(let i=0;i<n;i++)g.face(l+i*len/n,0,l+(i+1)*len/n,top,0,s.paint,facing)
        if(e.entries&&!e.shops){
          const width=Math.min(s.industrial?4.1:1.55,len*.76)
          g.face(l+.12,0,l+.12+width,Math.min(top*.87,4.35),.035,WHITE,s.industrial?shutter(0):service)
        }
        if(s.industrial&&top>4.4){
          for(let j=0;j<n;j++)
            g.face(l+(j+.1)*len/n,top-1.47,l+(j+.9)*len/n,top-.54,.029,WHITE,officeGlass)
        }
      }
    }
    return
  }
  const cuts=[]
  for(const [a,b] of e.shops||[])if(a<r&&b>l)cuts.push([Math.max(l,a),Math.min(r,b),true])
  for(const x of e.entries||[]){
    if(x<l||x>r)continue
    const width=Math.min(len,s.home?3.18:s.education?4.8:s.office?3.65:2.55)
    const u=Math.max(l,Math.min(r-width,x-width*.5))
    if(!cuts.some(([a,b])=>a<u+width&&b>u))cuts.push([u,u+width,false])
  }
  let last=l
  const end=base+fh
  for(const [a,b,store] of cuts.sort((p,q)=>p[0]-q[0])){
    const start=Math.max(last,a)
    if(start>=b)continue
    elevation(g,s,e,last,start,base,fh,s.floors,fine)
    if(store){
      if(!fine)g.face(start,0,b,end,0,s.paint,concrete(1))
      if(s.floors>1)elevation(g,s,e,start,b,end,fh,s.floors-1,fine)
    }else{
      entrance(g,s,start,b,end,fine)
      if(s.floors>1){
        if(s.home){
          const trimColor=sectionTrim(s,e,(start+b)*.5)
          if(!fine){
            const w=b-start,trim=w*[.195,.128,.255,.17][s.core]
            g.face(start,end,b,top,0,trimColor,concrete(1))
            tile(g,start+trim,end,w-trim*2,fh*(s.floors-1),1,s.floors-1,stairs,1,WHITE,.072)
          }else{
            for(const x of [start,b-.15])g.ledge(x,x+.15,end,top,.215,trimColor)
            if((s.panel||s.tower)&&b-start>2.42){
              // Recessed stair glazing, precast side fins and enamel
              // number plate visible above the parked cars.
              const center=(start+b)/2
              for(const x of [start+.14,b-.32]){
                g.ledge(x,x+.18,end,top+.23,.49,0xece9dc)
                g.face(x,end,x+.18,top+.23,.499,trimColor)
              }
              if(s.core===1||s.core===3){
                g.ledge(center-.052,center+.052,end,top,.187,0xd9d8ce)
              }
              for(let i=1;i<s.floors;i++){
                const y=base+i*fh
                g.ledge(start+.21,b-.21,y,y+(s.core===2?.37:.15),.245,s.core===2?trimColor:0xe3e1d7)
                if(s.fact.godech){
                  const frame=s.fact.gallery==='g'?0xededdf:0x989d99
                  g.face(start+.17,y+fh-.43,b-.17,y+fh-.35,.237,frame)
                  // Recessed landing windows between full-width precast sills.
                  g.ledge(start+.16,b-.16,y+.14,y+.23,.42,0xcac9be)
                  g.face(start+.24,y+.28,b-.24,y+.56,.115,trimColor,concrete(0))
                  g.face(center-.028,y+.53,center+.028,y+fh,.205,0xf0f0ea)
                }
                if(s.core===3)g.face(start+.32,y+.18,b-.32,y+.52,.16,0x6f8792)
              }
              g.ledge(start-.05,b+.05,top-.11,top+.32,.53,0xe0ded4)
              if(s.floors>=6)address(g,s.fact.ref,center,top-.52*fh,Math.min(.53,(b-start)*.172),.265)
            }
          }
        }else elevation(g,s,e,start,b,end,fh,s.floors-1,fine)
      }else if(!fine&&end<top)g.face(start,end,b,top,0,s.paint)
    }
    last=b
  }
  elevation(g,s,e,last,r,base,fh,s.floors,fine)
}

function siteFrame(g,s,fine){
  // Scaffolding is a visual convention, not a construction schedule. Never
  // infer a final height from the procedural fallback used for nearby houses.
  const height=Math.min(15,Number(s.fact.levels)||2)*2.87
  if(!fine)g.roof(s.points,.16,0x988875)
  for(const e of s.sides){
    if(e.len<.16)continue
    g.orient(e.a.x,e.a.y,e.dx,e.dz)
    if(!fine){
      for(let y=.12;y<height;y+=2.87){
        g.ledge(0,e.len,y,y+.237,.12,0xa59a8b,-1.34)
        g.face(0,y+.23,e.len,y+2.86,-1.29,0x353639)
      }
      const n=Math.ceil(e.len/4)
      for(let i=0;i<n;i++)g.ledge(i*e.len/n,i*e.len/n+.241,0,height,.04,0xc6bdb0,-.29)
      g.face(0,0,e.len,1.93,.178,0x678187,shutter(0))
    }else{
      for(let y=2.98;y<height;y+=2.87){
        g.face(0,y+.656,e.len,y+.735,.147,0xce7826)
        g.face(0,y+.948,e.len,y+1.018,.148,0xe7b741)
      }
      for(let j=.1;j<e.len;j+=2.21)g.face(j,0,j+.086,height+.477,.224,0x60534b)
      for(let j=.11;j<e.len;j+=1.36)g.face(j,1.102,j+.66,1.235,.218,0xffedc4)
    }
  }
}

function schoolArcade(g,s,fine){
  const {dx,dz,columns,depths}=arcade96
  g.orient(...arcade96.point(0,0),dx,dz)
  if(fine){
    for(const v of [3,8])for(const x of [-10,-3.5,3.5,10])
      g.face(x-.54,3.08,x+.54,3.17,-v,WHITE,tube)
    g.ledge(-2.2,2.2,3.06,3.76,.18,0x964237)
    address(g,'96',0,3.4,.33,.204)
    return
  }
  for(const v of depths)for(const x of columns)
    g.ledge(x-.23,x+.23,0,3.24,.23-v,s.paint,-v-.23)
  g.ledge(-13,13,3.18,s.top,-.02,s.roof,-11.98)
  for(const side of [1,-1]){
    g.orient(...arcade96.point(0,side===1?0:12),dx*side,dz*side)
    const fh=(s.top-3.18)/2
    tile(g,-13,3.18,26,2*fh,8,2,wall(4),4,s.paint)
    for(let i=0;i<8;i++){
      const x=-13+i*3.25
      g.face(x,3.18,x+.44,s.top,.026,s.accent)
    }
    for(const y of [3.18,3.18+fh,s.top-.52])
      g.face(-13,y,13,y+.52,.05,s.paint)
  }
}

// Separate high court and low foyer. The exposed first bays stand for the
// works in the yard. The cladding follows the published design rendering.
function sportsHall(g,s,fine){
  if(!fine)g.roof(s.points,s.top,0x69757c)
  for(const e of s.sides){
    g.orient(e.a.x,e.a.y,e.dx,e.dz)
    const w=e.len,front=w>35&&e.dx>0,h=s.top
    if(!fine){
      g.face(0,0,w,h,0,0x565960)
      g.ledge(0,w,h-.25,h+.035,.115,0x303d48)
      g.face(0,0,w,.46,.028,0x9b9791)
      if(w>12){
        g.face(.2,front?.46:5.7,w-.2,front?3.6:8.42,.036,0x344c61)
        const n=Math.ceil(w/2.5)
        for(let i=1;i<n;i++)g.face(w*i/n-.046,.08,w*i/n+.046,h-.24,.066,0x33373b)
        g.face(0,4.52,w,4.64,.075,0x2d3842)
      }
    }else if(w>12){
      for(let y=front?.7:5.88;y<(front?3.6:8.42);y+=.36)
        g.ledge(.17,w-.17,y,y+.142,.15,y<2?0x858580:0xf7b340,.06)
      for(let x=0;x<w;x+=5.92)g.face(x,.2,x+.073,h,.092,0x313a41)
    }
  }
}

function building(g,s,fine){
  if(s.fact.look?.number==='96')schoolArcade(g,s,fine)
  // Covered stands use their own six-sided roofs, counters and shutters.
  if(s.fact.style==='market-stall')return
  if(s.fact.style==='vladigerov-51'){drawCorner(g,s,fine,officeGlass);return}
  if(s.fact.hall){sportsHall(g,s,fine);return}
  if(s.fact.kind==='construction'||s.fact.kind==='building_site'){siteFrame(g,s,fine);return}
  if(fine&&s.longest>4){
    const edge=s.sides[s.main],x=s.longest*.36,y=s.top
    g.orient(edge.a.x,edge.a.y,edge.dx,edge.dz)
    if(s.cottage){
      const top=y+s.rise*.86+1.07
      g.ledge(x,x+.658,y,top,-1.04,0x905140,-1.64)
      g.ledge(x-.079,x+.729,top,top+.139,-.955,0x5c514b,-1.727)
    }else if(s.home&&s.floors>=4){
      g.ledge(x,x+.055,y,y+3.46,-1.62,0x424749,-1.673)
      g.ledge(x-.91,x+.71,y+3.04,y+3.078,-1.616,0x5b6163,-1.678)
      for(let i=-3;i<=2;i++)g.ledge(x+i*.27,x+i*.27+.029,y+3.061,y+3.094,-1.37,0x768182,-1.901)
      if(s.tower||s.floors>7)for(let k=0;k<3;k++){
        const u=x+1.84+k*.655
        g.ledge(u,u+.259,y,y+1.6,-1.246,0xaeb3af,-1.568)
        g.ledge(u-.064,u+.326,y+1.6,y+1.688,-1.19,0x565b57,-1.641)
      }
    }
  }
  if(!fine){
    if(s.rise)g.pitch(s)
    else if(s.bands){
      const points=s.points.map(p=>[p.x,p.y])
      for(const {ring,colour} of roofSections(points,s.bands))
        g.roof(ring.map(([x,z])=>new T.Vector2(x,z)),s.top,facadeTint(colour,s.roof))
    }
    else g.roof(s.points,s.top,s.roof)
  }
  for(const e of s.sides){
    if(e.len<.1)continue
    g.orient(e.a.x,e.a.y,e.dx,e.dz)
    if(s.fact.style==='yoanna-65'||s.fact.style==='metro-tower'){
      boulevardFace(g,s,e,fine,officeGlass,storefront)
    }else if(s.fact.style==='filipovsko-40'&&e.a.y===-687.5&&e.b.y===-682){
      drawNeighbour(g,s,e,fine,officeGlass)
    }else if(e.runs){
      for(const [l,r,hidden] of e.runs)faceRun(g,s,e,l,r,hidden,fine)
    }else faceRun(g,s,e,0,e.len,0,fine)
  }
}

function surface(field) {
  const {texture,detail,rooms}=paint()
  const plaster=swatch('paint')
  const mat=new T.MeshStandardMaterial({
    map:texture,vertexColors:true,metalness:0,roughness:1,
    roughnessMap:detail,bumpMap:detail,bumpScale:.44
  })
  // Reuse the standard roughness sample for emissive lighting. Opaque
  // vertex alpha varies the lit flats by wall section across repeated tiles.
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,field.uniforms)
    shader.uniforms.roomUV={value:rooms}
    shader.uniforms.plaster=plaster
    shader.uniforms.streetLight=mat.userData.streetLight??={value:1}
    shader.vertexShader='varying vec3 districtPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n districtPoint=position;')
    shader.fragmentShader=fieldShader+'uniform sampler2D roomUV,plaster; uniform float streetLight; varying vec3 districtPoint;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
      float roomLight=texelRoughness.b;
      float lamp=smoothstep(.35,.8,roomLight);
      float occupancy=smoothstep(.28,.65,vColor.a);
      vec3 warmth=mix(vec3(1.,.51,.19),vec3(1.,.79,.52),lamp);
      totalEmissiveRadiance=warmth*occupancy*roomLight*(.42+.86*streetLight)*(.98+1.62*lamp);
      `).replace('#include <opaque_fragment>',`
      vec3 eye = cameraPosition-districtPoint;
      float rangeToWall = length(eye);
      float closeup = 1.0-smoothstep(12.0,65.0,rangeToWall);
      float glass=saturate((1.0-sampledDiffuseColor.a)*1.45);
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      if(closeup>0.0) {
        vec2 face=vec2(abs(n.x)>abs(n.z)?districtPoint.z:districtPoint.x,districtPoint.y);
        float chalk=texture2D(plaster,face*.34).r;
        float plinth=1.-smoothstep(.07,1.22,face.y);
        // Stretch the same plaster vertically for rain runoff under ledges.
        float runoff=texture2D(plaster,face*vec2(1.34,.068)).r;
        float streak=smoothstep(.57,.84,1.29-runoff);
        float weather=clamp((chalk-.66)*1.14-.3*plinth-streak*(.076+.1*plinth),-.49,.2);
        // Broad stains stay aligned with the actual wall. Use filtered
        // plaster in deep shade, too, without adding grit to window glass.
        float weathering=texture2D(plaster,face*vec2(.093,.047)).r;
        float mineral=smoothstep(.43,.75,weathering)*smoothstep(.0,.56,plinth+streak*.56);
        float plasterWeight=closeup*(1.-glass)*(1.-abs(n.y));
        outgoingLight*=1.+plasterWeight*weather;
        outgoingLight*=mix(vec3(1.),vec3(.80,.737,.643),mineral*plasterWeight*.51);
      }
      // The base of a facade meets the pavement. Lamps and shop fronts
      // light up the lower floors, including behind the parked vehicles.
      if(districtPoint.y<10. && rangeToWall<150.){
        vec4 street=neighbourhood(districtPoint.xz+n.xz*1.1);
        outgoingLight*=1.-street.g*.46*(1.-smoothstep(.0,3.8,districtPoint.y));
        outgoingLight+=street.b*districtNight*vec3(1.,.51,.18)
          *(.064+diffuseColor.rgb*.61)*(1.-smoothstep(.8,9.8,districtPoint.y));
      }
      if(glass>.015){
        vec3 viewDir=eye/max(rangeToWall,.01);
        vec3 r=reflect(-viewDir,n);
        float glancing=1.0-abs(dot(viewDir,n));
        float rim=glancing*glancing;
        vec3 reflection=streetSky(r);
        float sky=smoothstep(-.06,.08,r.y);
        float opposite=0.;
        if(rangeToWall<75. && r.y<.89 && r.y>-.11)
          opposite=skyline(districtPoint+n*.38,r)*(1.-smoothstep(52.,75.,rangeToWall));
        vec3 pavement=mix(vec3(.061,.076,.068),vec3(.012,.017,.024),districtNight);
        reflection=mix(pavement,reflection,sky*(1.-.86*opposite));
        float glare=pow(max(0.,dot(r,districtSun)),512.);
        reflection+=vec3(1.,.74,.44)*glare*3.*(1.-opposite)*(1.-districtNight);
        // Trace the eye ray to the first side, floor, ceiling or back wall
        // inside a shallow room. Furniture stays behind the moving frame.
        vec2 uv=texture2D(roomUV,vMapUv).rg;
        float id=fract(vColor.a*51.31+dot(floor(vMapUv*16.),vec2(.132,.621)));
        if(uv.x>.01 && uv.y>.01 && abs(n.y)<.7 && rangeToWall<84.){
          vec2 pos=uv*2.-1.;
          vec3 tangent=normalize(vec3(n.z,0.,-n.x));
          vec2 ray=vec2(-dot(tangent,viewDir)*.78,-viewDir.y)/max(.08,abs(dot(n,viewDir)));
          vec2 dist=(1.-pos*sign(ray))/max(abs(ray),vec2(.0001));
          float depth=1.55+id;
          float travel=min(depth,min(dist.x,dist.y));
          vec2 wall=pos+ray*travel;
          float back=step(depth,travel);
          float ceiling=step(.994,wall.y);
          float wallLight=.58+.42*back+.16*ceiling;
          float lampX=(id-.5)*.81;
          vec2 lamp=pos+ray*.68-vec2(lampX,.59);
          float pendant=(1.-smoothstep(.045,.133,length(lamp*vec2(.76,1.3))))*step(.69,travel);
          float falloff=1.-.42*min(1.,length(wall-vec2(lampX,.58))*.61);
          float furniture=1.-smoothstep(-.49,-.40,wall.y+.28*step(.39,abs(wall.x-lampX)));
          float shade=1.-smoothstep(.06,.13,abs(abs(wall.x+.19)-.3));
          wallLight*=1.-.72*furniture-.22*back*shade*step(.0,wall.y)*step(wall.y,.43);
          float curtain=smoothstep(.71+.17*id,.93+.05*id,abs(pos.x));
          float folds=.77+.14*sin(64.*pos.x);
          vec3 colour=id>.83?vec3(.51,.76,1.):mix(vec3(1.,.41,.13),vec3(1.,.69,.38),id);
          float livedIn=smoothstep(.56,.60,fract(id*4.37+vColor.a))*(.016+.95*districtNight);
          vec3 interior=mix(vec3(.013,.019,.027),vec3(.071,.064,.06),id)*wallLight*(1.-.9*districtNight);
          interior+=colour*livedIn*(falloff*wallLight*.79+2.6*pendant);
          interior=mix(interior,folds*(colour*livedIn*.57+vec3(.043)),curtain);
          outgoingLight=mix(outgoingLight,interior,glass*(.96-.96*smoothstep(42.,84.,rangeToWall)));
        }
        // A thin sky catch on upper panes, subdued on the ground floor.
        float openSky=smoothstep(1.7,18.,districtPoint.y)*(1.-districtNight);
        outgoingLight=mix(outgoingLight,reflection,glass*(.14+.52*rim+.066*id+.073*districtWet+.068*openSky));
      }
      #include <opaque_fragment>`)
  }
  return mat
}

// Cull coarse cells before the frustum test. Fine meshes are built on first
// approach; a bounded cache keeps a cross-district drive light on mobile.
export function createBuildings(scene,blocks,facts={},shops=[],shells,cut) {
  const size=136
  const cells=new Map()
  const fronts=new Map()
  for(const shop of shops){
    if(!fronts.has(shop.block))fronts.set(shop.block,[])
    fronts.get(shop.block).push(shop)
  }
  const structures=survey(blocks,facts,fronts)
  if(shells)for(const [id,s] of structures.entries()){
    const key=s.fact.footprint??id
    if(!shells.has(key))shells.set(key,[])
    shells.get(key).push(s)
  }
  const mat=surface(scene.userData.lightField)
  mat.userData.streetLight={value:1}
  mat.onBeforeRender=()=>{mat.userData.streetLight.value=scene.userData.streetLight??1}
  cut?.(mat)
  for(const [id,block] of blocks.entries()) {
    let cx=0,cz=0,n=0
    for(let i=3;i<block.length;i+=2){
      cx+=block[i];cz+=block[i+1];n++
    }
    const key=Math.floor(cx/n/size)+':'+Math.floor(cz/n/size)
    if(!cells.has(key))cells.set(key,{blocks:[]})
    cells.get(key).blocks.push(id)
  }
  function finish(buf,fine) {
    const result=buf.finish(mat)
    if(result) {
      result.name=fine?'Lyulin architectural details':'Lyulin buildings'
      result.visible=false
      scene.add(result)
    }
    return result
  }
  for(const cell of cells.values()) {
    const buf=batch()
    for(const id of cell.blocks)building(buf,structures[id],false)
    cell.body=finish(buf,false)
    const box=new T.Box3().setFromBufferAttribute(cell.body.geometry.attributes.position)
    cell.x0=box.min.x;cell.z0=box.min.z;cell.x1=box.max.x;cell.z1=box.max.z
  }
  return buildingWindow(cells.values(),batch,(buf,id)=>building(buf,structures[id],true),
    buf=>finish(buf,true),mesh=>{scene.remove(mesh);mesh.geometry.dispose()})
}

// Keep the full silhouette in memory. Prepare balcony and facade detail
// a street ahead, yielding between buildings. Never add a partial batch.
export function buildingWindow(entries,make,append,finish,dispose) {
  const cells=Array.from(entries),pending=[]
  let px=Infinity,pz=Infinity,lastLean,lastRun=false,lastYaw=0
  function advance(cell,immediate){
    if(!cell.buffer){cell.buffer=make();cell.cursor=0}
    while(cell.cursor<cell.blocks.length){
      append(cell.buffer,cell.blocks[cell.cursor++])
      if(!immediate)return false
    }
    cell.fine=finish(cell.buffer)
    cell.buffer=null
    return true
  }
  function range(cell,x,z){
    return Math.max(0,cell.x0-x,x-cell.x1)**2+Math.max(0,cell.z0-z,z-cell.z1)**2
  }
  return function updateBuildings(x,z,lean=false,vehicle,snap=false){
    const speed=vehicle?.speed||0
    const moving=Math.abs(speed)>(lastRun?5:7)
    const distance=(px-x)**2+(pz-z)**2
    const yaw=vehicle?.yaw||0
    if(snap||distance>=9||lastLean!==lean||moving!==lastRun||moving&&Math.cos(yaw-lastYaw)<.97){
      px=x;pz=z;lastLean=lean;lastRun=moving;lastYaw=yaw
      pending.length=0
      // Predict both forward and reverse travel. Keep the current window
      // populated on turns. Only detail geometry needs to be built here.
      const offset=moving?Math.max(-90,Math.min(90,speed*2.6)):0
      const aheadX=x+Math.sin(yaw)*offset,aheadZ=z+Math.cos(yaw)*offset
      const radius=lean?94:135,outer=(radius+50)**2
      for(const cell of cells){
        const r2=range(cell,x,z)
        cell.body.visible=r2<(lean?360:440)**2
        const near=r2<(radius+(vehicle&&cell.fine?.visible?18:0))**2
        if(cell.fine===undefined){
          // Starting or teleporting needs a complete view. Braking at
          // a junction must never flush the entire construction queue.
          if(near&&(!vehicle||snap||distance>120**2))advance(cell,true)
          else{
            const ahead=moving?range(cell,aheadX,aheadZ):r2
            if(Math.min(r2,ahead)<outer){
              cell.priority=near?r2:outer+Math.min(r2,ahead)
              pending.push(cell)
            }else cell.buffer=null
          }
        }
        if(cell.fine){
          cell.fine.visible=near
          if(r2>345**2){
            dispose(cell.fine)
            cell.fine=undefined
          }
        }
      }
      pending.sort((a,b)=>b.priority-a.priority)
    }
    if(!pending.length)return
    // Spread a dense block over several frames. Submit at most one new
    // mesh for upload per frame, even on a long straight road.
    const cell=pending[pending.length-1]
    const end=performance.now()+(lean ? .7 : 1)
    for(let i=0;i<4;i++){
      if(advance(cell,false)){
        pending.pop()
        if(cell.fine)cell.fine.visible=range(cell,x,z)<(lean?94:135)**2
        break
      }
      if(!vehicle||performance.now()>=end)break
    }
  }
}
