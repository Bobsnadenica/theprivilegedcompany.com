import * as T from '../wreckshift/vendor/three.module.min.js'

// One procedurally painted atlas for the entire district. One set of repeating
// windows serves many shapes, but blinds, repairs and balcony glazing vary.
const SIZE = 2048
const CELL = 128
const inset = 2
const wall = n => [(n % 4) * 512, Math.floor(n / 4) * 512, 512, 512]
const storefront = wall(7)
const bay = n => [n * 256, 1024, 256, 512]
const concrete = n => [n*512,1536,512,256]
const shutter = n => [1024+n*256,1536,256,256]
const alphabet = '0123456789АБВГДЕЖЗИКЛМНП'
const number = n => [(n%12)*80,1792+128*Math.floor(n/12),80,128]
const solid = [1000,1830,24,24]
const vent = [1024,1792,128,128]
const frontPanel = [1024,1932,256,108]
const tube = [968,1944,48,76]
const glassDoor = [1152,1792,128,128]
const service = [1280,1792,256,256]
const roofTile = [1536,1792,512,256]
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
  function window(x,y,w,h,panes,frame='#f4f3e5',shop=false) {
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
  const panels = ['#dbd6cd','#cbc9c4','#f2eada','#d8dfe0','#f0e2c5','#efeae1','#d5d9d8','#e3dfd2']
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
      if(rand()<.48) {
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
      rect(x+7,y+76,242,46,rail[k])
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
  for(let i=0;i<4;i++){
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
  p.textAlign='center'
  for(let i=0;i<alphabet.length;i++){
    const [x,y]=number(i)
    rect(x,y,80,128,'#425361')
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
  return {texture,detail}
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
  function roof(points,y,color) {
    const c=palette(color),start=pos.length/3
    for (const pt of points) {
      pos.push(pt.x,y,pt.y)
      normal.push(0,127,0)
      uv.push(.4941,.1)
      tint.push(c.r*255,c.g*255,c.b*255,255)
    }
    for (const [a,b,d] of T.ShapeUtils.triangulateShape(points,[]))
      index.push(start+d,start+b,start+a)
  }
  function pitch(points,main,y,rise,paint,shape){
    // Rectangle in clockwise view from above, two hips or gable ends.
    const corners=points.map((_,j)=>points[(main+j)%4])
    const ridgeA=corners[0].clone().lerp(corners[3],.5)
    const ridgeB=corners[1].clone().lerp(corners[2],.5)
    const inset=shape==='gabled'?0:shape==='pyramidal'?.5:.23
    const left=ridgeA.clone().lerp(ridgeB,inset)
    const right=ridgeB.clone().lerp(ridgeA,inset)
    const tips=[right,right,left,left]
    for(let i=0;i<4;i++){
      const a=corners[i], b=corners[(i+1)%4]
      const prev=tips[(i+3)%4], tip=tips[i]
      const across=prev!==tip&&inset<.5
      const e=new T.Vector3(b.x-a.x,0,b.y-a.y)
      const t=new T.Vector3(tip.x-a.x,rise,tip.y-a.y)
      const n=e.cross(t).normalize().multiplyScalar(127)
      const gable=!across&&shape==='gabled'
      const color=palette(gable?paint:WHITE)
      const start=pos.length/3
      function put(point,h,u,v){
        pos.push(point.x,h,point.y)
        normal.push(n.x,n.y,n.z)
        uv.push(gable?.4941:(roofTile[0]+3+u*506)/SIZE,gable?.1:(3+v*250)/SIZE)
        tint.push(color.r*255,color.g*255,color.b*255,255)
      }
      put(a,y,0,0);put(b,y,1,0);put(tip,y+rise,across?1-inset:.5,1)
      index.push(start,start+1,start+2)
      if(across){
        put(prev,y+rise,inset,1)
        index.push(start,start+2,start+3)
      }
    }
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
  return {orient,face,side,cap,ledge,roof,pitch,finish}
}

const whites=[0xfffefa,0xf6e6cb,0xe5edec,0xf4f5ea,0xe3e4de,0xffefdf]
const roofs=[0x69787c,0x697585,0x928e84,0x776e64]
const WHITE=0xffffff
const levels=[3.05,3.05,3.5,2.85,4]
const tints=[0xfaf0d9,0xc0e1dc,0xdfd5c6,0xffdeb7,0xf2d1bd,0xccdeec]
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

function building(g,block,fine,fact={},shops) {
  const [kind,estimated,seed]=block
  const hash=mix(seed)
  const floors=Math.max(1,Math.min(40,Math.round(Number(fact.levels)||estimated)))
  const cottage=['house','detached','semidetached_house'].includes(fact.kind)
  const hall=['warehouse','industrial','hangar','manufacture'].includes(fact.kind)
  const apt=kind===1 || kind===0&&floors>4
  const shop=kind===4&&!hall&&fact.kind!=='office',garage=kind===3
  const accent=accents[hash%accents.length]
  const paint=facadeTint(fact.colour,fact.material==='brick'?0xd3a186:whites[(hash>>>8)%whites.length])
  const points=[]
  for(let i=3;i<block.length;i+=2)points.push(new T.Vector2(block[i],block[i+1]))
  if(!T.ShapeUtils.isClockWise(points))points.reverse()
  let longest=0,main=0
  for(let i=0;i<points.length;i++){
    const len=points[i].distanceTo(points[(i+1)%points.length])
    if(len>longest){longest=len;main=i}
  }
  const along=points[(main+1)%points.length].clone().sub(points[main]).normalize()
  // The longest uninterrupted edge can be the short end wall. On surveyed
  // blocks the long façades are often split by dozens of small balcony bays.
  const acrossAxis=new T.Vector2(-along.y,along.x)
  let low=Infinity,high=-Infinity
  for(const p of points){
    const distance=p.dot(acrossAxis)
    low=Math.min(low,distance)
    high=Math.max(high,distance)
  }
  const depth=high-low
  const variant=fact.material==='glass'?6:apt?(hash>>>10)%4:kind===2?4:kind===4?6:5
  const pitched=points.length===4&&(fact.roof?['hipped','gabled','pyramidal','half-hipped'].includes(fact.roof):cottage)
  const rise=pitched?Math.min(longest*.16,3.3):0
  const mapped=Number(fact.height)
  const top=mapped>rise+1.5&&mapped<=180?mapped-rise:floors*levels[kind]
  const fh=top/floors
  if(!fine){
    if(pitched)g.pitch(points,main,top,rise,paint,fact.roof)
    else g.roof(points,top,roofs[seed%roofs.length])
  }
  let marked=false
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length]
    const len=a.distanceTo(b)
    if(len<.1)continue
    const x=(b.x-a.x)/len,z=(b.y-a.y)/len
    const across=Math.abs(x*along.x+z*along.y)<.22
    const face=mix(hash+i)
    const end=across?len>=depth*.78&&longest>len*1.25:len>=longest*.8&&depth>len*1.25
    const blade=apt&&end&&len<18&&(fact.ref||hash%5!==0)
    const closed=len<2.1||blade||garage&&len<3
    const width=Math.max(1,Math.round(len/(apt?3.4:shop?3:3.3)))
    // Reserve the mapped entrance wall for its own glazing and awning.
    // Footprint orientation can be reversed when we compute the roof.
    const mappedFront=shops?.some(({door:[u,v],outside:[nx,nz]})=>{
      const k=(u-a.x)*x+(v-a.y)*z
      return nz*x-nx*z>.96&&k>-.1&&k<len+.1&&Math.abs((v-a.y)*x-(u-a.x)*z)<.15
    })
    const ground=shop&&len>6&&(mappedFront||i===main||face%3===0)
    const stores=Math.max(1,Math.round(len/15))
    const base=ground?1:0
    g.orient(a.x,a.y,x,z)
    if(!fine) {
      if(closed || hall){
        const tone=blade&&len>6&&hash%3===0?accent:paint
        const n=Math.max(1,Math.round(len/4)),h=Math.max(1,Math.ceil(floors/2))
        for(let l=0;l<h;l++)
          g.face(0,l*top/h,len,(l+1)*top/h,0,tone,[face%2*512,1536,Math.min(n,4)*128,256])
        if(hall&&len>8) {
          const w=Math.min(len*.3,4)
          g.face(1.5,0,1.5+w,Math.min(top*.89,3.8),.04,WHITE,shutter(face%4))
        }
      } else if(garage) {
        if(i===main || len>7)tile(g,0,0,len,top,width*2,floors,bay(7),2,tints[hash%tints.length])
        else g.face(0,0,len,top,0,paint,concrete(seed%2))
      } else {
        if(ground)for(let j=0;j<stores;j++){
          const w=len/stores, count=Math.round(w/3)
          const display=(face+j*7)%4
          for(let k=0;k<count;k+=4){
            const n=Math.min(count-k,4)
            g.face(j*w+k*w/count,0,j*w+(k+n)*w/count,fh,0,WHITE,
              [storefront[0],storefront[1]+display*CELL,n*CELL,CELL])
          }
        }
        if(floors>base)tile(g,0,base*fh,len,top-base*fh,width,floors-base,wall(variant),4,paint)
      }
      if(len>3&&!garage) {
        g.face(0,0,len,ground?.19:.51,.025,0x939391,concrete(1))
        g.face(0,top-.24,len,top,.044,hall?accent:0xb6b8b2)
      }
      if(blade&&len>=7&&!marked&&floors>=3){
        marked=true
        const stripe=Math.min(3.2,len*.19)
        g.face(0,.52,stripe,top-.25,.033,accent,concrete(1))
        address(g,fact.ref,(len+stripe)*.5,top-4,Math.min(len*.116,1.32),.072)
      }
      if(ground&&!mappedFront){
        const w=len/stores
        for(let j=0;j<stores;j++){
          const id=((face>>>7)+j*3)%fascia.length, stripe=fh*.76, c=(j+.5)*w
          g.face(j*w,stripe,(j+1)*w,fh,.055,fascia[id],frontPanel)
          g.face(c-1.10,0,c+1.10,fh*.69,.086,WHITE,glassDoor)
          if(w>12&&(face+j)%4===0)g.face(j*w+.2,0,c-1.15,fh*.69,.062,WHITE,shutter(j%4))
        }
      }
      continue
    }

    if(garage||len<2.1)continue
    if(len>5.5) {
      g.ledge(0,len,top-.15,top+.11,pitched?.46:.23,pitched?0x594434:0xd8d9d4)
      g.face(0,top+.07,len,top+.17,pitched?.48:.245,0x5c6366)
      // Exterior downspouts with wall brackets.
      if(len>10||i===main) {
        g.ledge(.25,.36,.15,top,.13,0x8f9a99)
        for(let y=.8;y<top;y+=5.8)g.face(.225,y,.39,y+.07,.14,0x4c575c)
      }
    }
    if(closed||hall)continue
    if(ground&&!mappedFront) {
      const w=len/stores
      for(let j=0;j<stores;j++){
        const c=(j+.5)*w
        const awning=j%2===0?.85:1.55
        g.ledge(j*w+.03,(j+1)*w-.1,fh*.69,fh*.76,awning,fascia[(face+j)%fascia.length])
        g.face(j*w+.03,fh*.736,(j+1)*w-.1,fh*.751,awning+.016,0x939a96)
        g.face(j*w+.03,fh*.685,(j+1)*w-.1,fh*.696,awning+.041,0x3a4247)
        g.ledge(j*w,j*w+.35,0,fh*.69,.25,0xd3cec4)
        g.ledge(c-1.45,c+1.45,0,.11,.44,0xaaaaa8)
        g.ledge(c-1.19,c-1.1,0,fh*.72,.18,0x454947)
        g.ledge(c+1.10,c+1.19,0,fh*.72,.18,0x454947)
        g.ledge(c-1,c+1,fh*.696,fh*.728,awning+.025,0x64645f)
        g.face(c-.92,fh*.699,c+.92,fh*.721,awning+.035,WHITE,tube)
        if(j%2===0&&w>9) {
          g.ledge(c+2.10,c+2.22,0,fh*.69,awning,0x687174,awning-.12)
          g.ledge(c-2.22,c-2.10,0,fh*.69,awning,0x687174,awning-.12)
        }
      }
    }
    if(!ground && !mappedFront && (i===main || apt&&len>21)){
      const n=Math.max(1,Math.floor(len/22))
      for(let j=0;j<n;j++){
        const c=(j+.5)*len/n, w=Math.min(len*.46,2.12)
        g.face(c-w,0,c+w,fh,.055,WHITE,[1536,1024+(face%4)*128,256,128])
        g.ledge(c-w,c+w,fh*.84,fh*.913,1.33,accent)
        if((face+j)%3===0)g.face(c-.36,fh*.803,c+.36,fh*.838,.12,WHITE,tube)
        g.ledge(c-w,c-w+.18,0,fh*.84,.64,0xd9d3c4)
        g.ledge(c+w-.18,c+w,0,fh*.84,.64,0xd9d3c4)
        g.ledge(c-w,c+w,0,.13,.92,0xb9b7b0)
        g.ledge(c-w,c+w,.13,.25,.58,0xb9b7b0)
        if(w>1.5)address(g,fact.ref,c-w+.66,2,.19,.085)
      }
    }
    if(!apt||floors<3||len<8.5)continue
    const stacks=Math.max(1,Math.round(len/14))
    const offset=.83+((seed%5)*.064)
    for(let j=0;j<stacks;j++){
      const left=(j+.5)*len/stacks
      const w=Math.min(2.6,len/stacks*.24)
      const u=left-w,v=left+w,h=(floors-1)*fh
      const style=j%2===0?hash%6:(face>>>8)%6
      if(hash%3!==0)g.face(u-.31,fh,v+.31,top,.046,accent)
      tile(g,u,fh,v-u,h,2,floors-1,bay(style),2,WHITE,offset)
      g.side(u,fh,top,0,offset,accent)
      g.side(v,fh,top,offset,0,accent)
      g.cap(u,top,v,offset,0,0xcbd0cc)
      g.cap(u,fh,v,0,offset,0x8e918c)
      // Slab lips, rail caps and utility units cast true contact shadows.
      for(let floor=1;floor<floors;floor++){
        const y=floor*fh
        const h=mix(face+j*53+floor)
        g.face(u-.10,y-.10,v+.1,y+.04,offset+.13,0xd9d6cd)
        g.cap(u-.1,y-.10,v+.1,offset-.08,offset+.13,0xa8a7a5)
        g.cap(u-.1,y+.04,v+.1,offset+.13,offset-.08,0xc5c4ba)
        g.face(u,y+fh*.391,v,y+fh*.42,offset+.065,0x515859)
        if(h%3===0) {
          const start=(h%2===0?v-1.11:u+.23), level=y+.28
          g.ledge(start,start+.82,level,level+.58,offset+.36,0xb3b6b0,offset)
          g.face(start,level,start+.82,level+.58,offset+.37,WHITE,vent)
        }
      }
    }
    if(i===main&&!pitched) {
      const m=len*.28
      g.ledge(m,m+1.5,top,top+1.1,-.68,0x9ea4a3,-1.7)
      g.ledge(m-.1,m+1.6,top+1.1,top+1.25,-.6,0x59626b,-1.8)
      if(len>12&&floors>=6) {
        const c=len*.57
        g.ledge(c-2,c+2,top,top+2.51,-1,0xb7b6aa,-3.64)
        g.face(c-2,top,c+2,top+2.51,-.99,WHITE,service)
        g.ledge(c-2.1,c+2.1,top+2.51,top+2.71,-.89,0x697176,-3.76)
      }
      if(hash%3!==0){
        const h=top+3.4,n=len*.77
        g.face(n,top,n+.11,h,0,0x576370)
        g.face(n-.86,h-.39,n+.89,h-.32,0,0x65727a)
        g.face(n-.66,h-.79,n+.71,h-.72,0,0x65727a)
      }
    }
  }
}

function surface() {
  const {texture,detail}=paint()
  const mat=new T.MeshStandardMaterial({
    map:texture,vertexColors:true,metalness:0,roughness:1,
    roughnessMap:detail,bumpMap:detail,bumpScale:.44
  })
  // Reuse the standard roughness sample for emissive lighting. Opaque
  // vertex alpha varies the lit flats by wall section across repeated tiles.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 districtPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n districtPoint=position;')
    shader.fragmentShader='varying vec3 districtPoint;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
      float roomLight=texelRoughness.b;
      float lamp=smoothstep(.35,.8,roomLight);
      float occupancy=smoothstep(.28,.65,vColor.a);
      vec3 warmth=mix(vec3(1.,.51,.19),vec3(1.,.79,.52),lamp);
      totalEmissiveRadiance=warmth*occupancy*roomLight*(.98+1.62*lamp);
      `).replace('#include <opaque_fragment>',`
      vec3 eye = cameraPosition-districtPoint;
      float rangeToWall = length(eye);
      float closeup = 1.0-smoothstep(12.0,65.0,rangeToWall);
      if(closeup>0.0) {
        vec3 cell=floor(districtPoint*36.0);
        vec3 grain=fract(cell*vec3(.1031,.1030,.0973));
        grain+=dot(grain,grain.yzx+33.33);
        float grit=fract((grain.x+grain.y)*grain.z);
        outgoingLight*=1.0+closeup*(grit-.5)*.105;
      }
      float glass=saturate((1.0-sampledDiffuseColor.a)*1.45);
      if(glass>.015){
        vec3 viewDir=eye/max(rangeToWall,.01);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec3 r=reflect(-viewDir,n);
        float glancing=1.0-abs(dot(viewDir,n));
        float rim=glancing*glancing;
        float sky=smoothstep(-.05,.35,r.y);
        vec3 reflection=mix(vec3(.055,.078,.084),vec3(.39,.55,.73),sky);
        // A broken skyline with a hint of opposite windows and trees.
        vec3 q=districtPoint+r*38.0;
        float ridge=fract(52.98*fract(dot(floor(q.xz*.052),vec2(.067,.029))));
        float shadow=1.0-smoothstep(.04,.16,r.y-.21*ridge);
        reflection=mix(reflection,vec3(.066,.081,.09),shadow*.73);
        float facet=fract(52.98*fract(dot(floor(districtPoint*.31),vec3(.067,.029,.145))));
        // Keep only a restrained street reflection over the sky probe.
        outgoingLight=mix(outgoingLight,reflection,glass*(.045+.19*rim+.035*facet));
      }
      #include <opaque_fragment>`)
  }
  return mat
}

// Cull coarse cells before the frustum test. Fine meshes are built on first
// approach; a bounded cache keeps a cross-district drive light on mobile.
export function createBuildings(scene,blocks,facts={},shops=[]) {
  const size=136
  const cells=new Map()
  const fronts=new Map()
  for(const shop of shops){
    if(!fronts.has(shop.block))fronts.set(shop.block,[])
    fronts.get(shop.block).push(shop)
  }
  const mat=surface()
  for(const [id,block] of blocks.entries()) {
    let cx=0,cz=0,n=0
    for(let i=3;i<block.length;i+=2){
      cx+=block[i];cz+=block[i+1];n++
    }
    const key=Math.floor(cx/n/size)+':'+Math.floor(cz/n/size)
    if(!cells.has(key))cells.set(key,{blocks:[]})
    cells.get(key).blocks.push(id)
  }
  function build(cell,fine) {
    const buf=batch()
    for(const id of cell.blocks)building(buf,blocks[id],fine,facts[id],fronts.get(id))
    const result=buf.finish(mat)
    if(result) {
      result.name=fine?'Lyulin architectural details':'Lyulin buildings'
      result.visible=false
      scene.add(result)
    }
    return result
  }
  for(const cell of cells.values()) {
    cell.body=build(cell,false)
    const box=new T.Box3().setFromBufferAttribute(cell.body.geometry.attributes.position)
    cell.x0=box.min.x;cell.z0=box.min.z;cell.x1=box.max.x;cell.z1=box.max.z
  }
  let px=Infinity,pz=Infinity
  return function updateBuildings(x,z) {
    if((px-x)**2+(pz-z)**2<9)return
    px=x;pz=z
    for(const cell of cells.values()) {
      const r2=Math.max(0,cell.x0-x,x-cell.x1)**2+Math.max(0,cell.z0-z,z-cell.z1)**2
      cell.body.visible=r2<440**2
      if(r2<151**2&&cell.fine===undefined)cell.fine=build(cell,true)
      if(cell.fine){
        cell.fine.visible=r2<135**2
        if(r2>345**2){
          scene.remove(cell.fine)
          cell.fine.geometry.dispose()
          cell.fine=undefined
        }
      }
    }
  }
}
