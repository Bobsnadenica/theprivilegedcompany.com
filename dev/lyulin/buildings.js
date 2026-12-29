import * as T from '../wreckshift/vendor/three.module.min.js'

// One procedurally painted atlas for the entire district. One set of repeating
// windows serves many shapes, but blinds, repairs and balcony glazing vary.
const SIZE = 2048
const CELL = 128
const inset = 2
const wall = n => [(n % 4) * 512, Math.floor(n / 4) * 512, 512, 512]
const bay = n => [n * 256, 1024, 256, 512]
const mural = n => [n * 256, 1536, 256, 256]
const storefront = n => [1024 + (n % 2) * 512, 1536 + Math.floor(n / 2) * 128, 512, 128]
const number = n => [n * 80, 1792, 80, 128]
const solid = [848, 1810, 100, 100]
const entry = n => [n * 160, 1920, 160, 128]
const skyline = [512,1920,512,128]
const accents = [0xe7a454, 0x579998, 0xd8694d, 0x6f9c82, 0x638dad, 0xd48771, 0xe7c779]
const shops = [
  ['ПЕКАРНА', '#bc502d'], ['АПТЕКА', '#178573'], ['КАФЕ', '#395d69'],
  ['ПАЗАР', '#d46928'], ['КНИГИ', '#49849a'], ['ЦВЕТЯ', '#b75560'],
  ['ПЛОДОВЕ', '#598341'], ['МАГАЗИН', '#315678']
]

function paint() {
  const page = document.createElement('canvas')
  page.width = page.height = SIZE
  const p = page.getContext('2d', {alpha:false})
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
  function window(x,y,w,h,panes,frame='#f4f3e5',shop=false) {
    // Layered reveal, reflections, blinds, interior, highlights, outer sill.
    rect(x-3,y-3,w+6,h+9,'#342b292d')
    rect(x-2,y-2,w+4,h+4,'#58636b')
    rect(x,y,w,h,frame)
    const pane = (w-4) / panes
    const light = rand()
    const glass = shop ? ['#6b8999','#293948'] :
      light < .24 ? ['#384e62','#63767b'] :
      light < .63 ? ['#658696','#a0b6b9'] :
      light < .92 ? ['#436578','#7d9ca9'] : ['#947967','#f4c278']
    const color = shade(glass[0],glass[1],y,h)
    for (let i=0;i<panes;i++) {
      const o = x+4+pane*i, a = pane-4
      rect(o,y+4,a,h-8,color)
      if(shop) {
        for(let l=0;l<3;l++) {
          const ty = y+h-13-l*10
          rect(o,ty,a,2,'#d7c09d')
          for(let b=2;b<a-5;b+=6)rect(o+b,ty,5,-4-rand()*4,['#e2a04b','#b96750','#82b8a5','#ead995'][Math.floor(rand()*4)])
        }
      } else if (rand()<.26) {
        rect(o,y+4,a*.3,h-8,'#ede6c490')
      }
      if(rand()<.38&&!shop) {
        const d = 8+rand()*(h-12)
        rect(o,y+4,a,d,'#d8cdb8')
        for(let line=6;line<d;line+=4)rect(o,y+line,a,1,'#6f635950')
      } else {
        polygon('#f6f7f415',o,y+h*.63,o+a,y+h*.3,o+a,y+h*.55,o,y+h*.88)
      }
      rect(o,y+4,2,h-8,'#24364652')
      rect(o,y+4,a,7,'#16263d44')
      rect(o,y+4,a,2,'#19243960')
      if(shop||rand()<.19)rect(o,y+h*.28,a,3,frame)
    }
    rect(x-4,y+h,w+8,3,'#f8f6df')
    rect(x-4,y+h+3,w+8,2,'#686d7459')
  }
  rect(0,0,SIZE,SIZE,'#ffffff')
  const panels = ['#e7e1d3','#d5d9d6','#f3e4c9','#b9d1d1','#f5d490','#f1e7d6','#e4e6e3','#e3dfd2']
  for(let k=0;k<8;k++) {
    const [ox,oy]=wall(k)
    for(let y=oy;y<oy+512;y+=CELL)for(let x=ox;x<ox+512;x+=CELL) {
      rect(x,y,CELL,CELL,panels[k])
      rect(x,y,CELL,CELL,rand()<.24?'#9c7d6120':'#52627308')
      rect(x,y,CELL,2,'#5b55412a')
      rect(x,y,2,CELL,'#61585325')
      rect(x+2,y,1,CELL,'#ffffff55')
      if (k===7) {
        window(x+6,y+19,116,94,3,'#dcd0bb',true)
        rect(x,y,128,18,'#2d425a')
        rect(x,y+116,128,12,'#58636b')
      } else if(k===6 || k===4) {
        rect(x,y+14,128,85,k===6?'#405669':'#f6ead2')
        window(x+4,y+18,120,77,k===6?2:3,k===6?'#aabfc7':'#fdfbf4')
      } else {
        const w=k===1?73:k===5?56:86
        const h=k===5?80:63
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
          rect(x+78,y+95,34,21,'#ebede4')
          circle(x+90,y+105,8,'#83908c')
          for(let i=99;i<113;i+=3)rect(x+81,y+i,18,1,'#cad0bf')
        }
        if (k===5)rect(x,y+14,128,4,'#fff9ec')
      }
    }
  }
  const rail = ['#c5c6b5','#d99761','#5c999e','#e9cc90','#d97b62','#6e879a']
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
      rect(x+7,y+76,242,46,rail[k])
      rect(x+7,y+77,242,3,'#6343374f')
      rect(x+7,y+75,242,2,'#f3e9d8')
      if(k===1||k===4)for(let i=20;i<239;i+=12)rect(x+i,y+80,2,41,'#282c4438')
      else rect(x+127,y+79,2,42,'#26354338')
      rect(x,y,256,21,shade('#27253070','#27253000',y,21))
      rect(x,y+122,256,5,'#e9e4d3')
    }
  }
  // Original wall paintings inspired by the colors of the local landscape.
  for(let i=0;i<4;i++) {
    const [x,y]=mural(i)
    p.save()
    p.translate(x,y)
    p.beginPath();p.rect(0,0,256,256);p.clip()
    rect(0,0,256,256,['#7db7bf','#e3a34f','#476d82','#56988b'][i])
    circle(i%2?175:87,93,55,'#ffe9b2')
    polygon('#df8066',-18,177,49,116,91,147,142,78,265,154,265,262,-20,262)
    polygon('#fff4d6',114,116,142,78,183,103,143,97,136,106,131,102)
    polygon('#457b7d',-12,145,131,218,263,112,259,260,-10,270)
    for(let k=-15;k<258;k+=24) {
      const h=65+Math.cos(k/46)*22
      polygon('#20465c',k,260,k+20,254-h,k+39,260)
    }
    for(let k=0;k<3;k++) {
      const bx=(i%2?45:162)+k*18, by=45-12*Math.sin(k*2)
      polygon('#f3f1df',bx,by,bx+10,by+3,bx+19,by,bx+10,by+6)
    }
    p.restore()
  }
  for(const [i,[title,color]] of shops.entries()) {
    const [x,y]=storefront(i)
    rect(x,y,512,128,color)
    rect(x,y+110,512,18,'#00000012')
    p.font='900 83px Arial, sans-serif'
    p.textAlign='center'
    p.fillStyle='#fffbec'
    p.fillText(title,x+256,y+94,455)
  }
  for(let i=0;i<10;i++) {
    const [x,y]=number(i)
    rect(x,y,80,128,'#355063')
    p.font='bold 110px Arial,sans-serif'
    p.fillStyle='#fff9eb'
    p.fillText(String(i),x+40,y+104,70)
  }
  for(let i=0;i<3;i++) {
    const [x,y]=entry(i)
    rect(x,y,160,128,'#294f6c')
    p.font='700 63px Arial,sans-serif'
    p.fillStyle='#ffffff'
    p.fillText('вх. '+'АБВ'[i],x+80,y+85,142)
  }
  // Enamel skyline sign for the arcade on the starting boulevard.
  const [x,y]=skyline
  rect(x,y,512,128,'#163f52')
  rect(x+7,y+7,498,114,'#ffecb4')
  rect(x+10,y+10,492,108,'#14626c')
  p.font='900 100px Arial, sans-serif'
  p.fillStyle='#ffedd2'
  p.fillText('ЛЮЛИН',x+303,y+99,365)
  circle(x+67,y+65,43,'#ffce60')
  polygon('#ff783a',x+16,y+104,x+35,y+65,x+48,y+72,x+72,y+43,x+117,y+104)
  polygon('#163f52',x+14,y+105,x+33,y+82,x+58,y+93,x+94,y+77,x+124,y+105)
  rect(x+16,y+105,108,2,'#ffecb4')
  const texture=new T.CanvasTexture(page)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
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
  let ox,oz,dx,dz
  const orient=(x,z,u,v)=>{ox=x;oz=z;dx=u;dz=v}
  function point(u,y,d,x,v,z,s,t,c) {
    pos.push(ox + dx*u - dz*d, y, oz + dz*u + dx*d)
    normal.push((x*dx-z*dz)*127, v*127, (x*dz+z*dx)*127)
    uv.push(s/SIZE, 1-t/SIZE)
    // Contact darkening, even on devices without shadow maps.
    const light=255*Math.min(1,.70+Math.max(0,y)*.061)
    tint.push(Math.round(c.r*light),Math.round(c.g*light),Math.round(c.b*light))
  }
  function quad(){
    const a=pos.length/3
    index.push(a,a+1,a+2,a,a+2,a+3)
  }
  function face(u,y,v,h,d,color,texture=solid) {
    const c=palette(color)
    const [x,t,w,r]=texture
    const l=x+inset, b=t+r-inset, k=x+w-inset, a=t+inset
    quad()
    point(u,y,d,0,0,1,l,b,c)
    point(v,y,d,0,0,1,k,b,c)
    point(v,h,d,0,0,1,k,a,c)
    point(u,h,d,0,0,1,l,a,c)
  }
  function side(u,y,h,d,e,color) {
    const c=palette(color),n=d>e?1:-1
    quad()
    point(u,y,d,n,0,0,897,1842,c)
    point(u,y,e,n,0,0,897,1842,c)
    point(u,h,e,n,0,0,897,1842,c)
    point(u,h,d,n,0,0,897,1842,c)
  }
  function cap(u,y,v,d,e,color) {
    const c=palette(color),n=d>e?1:-1
    quad()
    point(u,y,d,0,n,0,897,1842,c)
    point(v,y,d,0,n,0,897,1842,c)
    point(v,y,e,0,n,0,897,1842,c)
    point(u,y,e,0,n,0,897,1842,c)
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
      uv.push(.438,.1)
      tint.push(c.r*255,c.g*255,c.b*255)
    }
    for (const [a,b,d] of T.ShapeUtils.triangulateShape(points,[]))
      index.push(start+d,start+b,start+a)
  }
  function finish(mat){
    if (!pos.length)return null
    const geo=new T.BufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true))
    geo.setAttribute('color',new T.Uint8BufferAttribute(tint,3,true))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  return {orient,face,side,cap,ledge,roof,finish}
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

function building(g,block,fine) {
  const [kind,floors,seed]=block
  const hash=mix(seed)
  const fh=levels[kind], top=floors*fh
  const apt=kind===1, shop=kind===4, garage=kind===3
  const accent=accents[hash%accents.length], paint=whites[(hash>>>8)%whites.length]
  const points=[]
  for(let i=3;i<block.length;i+=2)points.push(new T.Vector2(block[i],block[i+1]))
  if(!T.ShapeUtils.isClockWise(points))points.reverse()
  if(!fine)g.roof(points,top,roofs[seed%roofs.length])
  let longest=0,main=0
  for(let i=0;i<points.length;i++){
    const len=points[i].distanceTo(points[(i+1)%points.length])
    if(len>longest){longest=len;main=i}
  }
  const along=points[(main+1)%points.length].clone().sub(points[main]).normalize()
  const variant=apt?(hash>>>10)%4:kind===2?4:shop?6:5
  let painted=false
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length]
    const len=a.distanceTo(b)
    if(len<.1)continue
    const x=(b.x-a.x)/len,z=(b.y-a.y)/len
    const across=Math.abs(x*along.x+z*along.y)<.22
    const face=mix(hash+i)
    const blade=apt&&across&&len<18&&longest>len*1.25 && hash%5!==0
    const closed=len<2.1||blade||garage&&len<3
    const width=Math.max(1,Math.round(len/(apt?3.5:shop?3:3.3)))
    const street=shop&&len>6&&(i===main||face%4===0)
    const mixed=apt&&len>18&&face%8===0
    const ground=street||mixed
    const shopsPerWall=Math.max(1,Math.round(len/19))
    const base=ground?1:0
    g.orient(a.x,a.y,x,z)
    if(!fine) {
      if(closed) {
        g.face(0,0,len,top,0,blade&&len>6&&hash%3===0?accent:paint)
      } else if(garage) {
        tile(g,0,0,len,top,width*2,floors,bay(7),2,tints[hash%tints.length])
      } else {
        if(ground)tile(g,0,0,len,fh,width,1,wall(7),4,WHITE)
        if(floors>base)tile(g,0,base*fh,len,top-base*fh,width,floors-base,wall(variant),4,paint)
      }
      if(len>3&&!garage) {
        g.face(0,0,len,ground?.19:.43,.014,0x777e81)
        g.face(0,top-.24,len,top,.025,shop?accent:0xb6b8b2)
      }
      if(blade&&len>=7&&!painted&&floors>=5){
        painted=true
        const stripe=Math.min(3.2,len*.19)
        g.face(0,.43,stripe,top-.24,.03,accent)
        if(hash%4===0){
          const h=Math.min(top-4,len*1.55)
          g.face(.1,2,len-.1,2+h,.065,WHITE,mural(face%4))
        }else{
          // Illustrative block numbers, never used for navigation.
          const digits=String(101+hash%895)
          const w=Math.min(len*.168,2.1), u=(len-w*3+stripe)*.5
          for(let j=0;j<3;j++)
            g.face(u+j*w,top-5*w,u+(j+1)*w,top-3.4*w,.085,WHITE,number(+digits[j]))
        }
      }
      if(ground){
        const w=len/shopsPerWall
        for(let j=0;j<shopsPerWall;j++){
          const id=((face>>>7)+j*3)%shops.length, stripe=fh*.76, c=(j+.5)*w
          const ink=parseInt(shops[id][1].slice(1),16)
          g.face(j*w,stripe,(j+1)*w,fh+.1,.055,ink)
          const size=Math.min(fh*1.18,w-.6)
          g.face(c-size/2,stripe,c+size/2,fh+.1,.12,WHITE,storefront(id))
          g.face(c-1.23,0,c+1.23,fh*.69,.086,WHITE,[1606,1024+6,115,122])
        }
      }
      continue
    }

    if(garage||len<2.1)continue
    // Close-range trim, doors and metal entrance canopies.
    if(len>5.5) {
      g.ledge(0,len,top-.15,top+.11,.23,shop?accent:0xe2e1d6)
    }
    if(closed)continue
    if(ground) {
      g.ledge(.06,len-.06,fh*.69,fh*.76,.78,0xf8ebd3)
      const n=Math.floor(len/.6)
      const w=len/shopsPerWall
      for(let j=1;j<n;j+=2){
        const id=((face>>>7)+Math.floor(.6*j/w)*3)%shops.length
        const ink=parseInt(shops[id][1].slice(1),16)
        g.face(.06+j*.6,fh*.69,.06+(j+1)*.6,fh*.76,.8,ink)
      }
      for(let j=0;j<shopsPerWall;j++)g.ledge(j*w,j*w+.35,0,fh*.69,.25,0xe7dcb6)
    }
    if (!ground && (i===main || apt&&len>21)){
      const n=Math.max(1,Math.floor(len/22))
      for(let j=0;j<n;j++){
        const c=(j+.5)*len/n, w=Math.min(len*.46,2.12)
        g.face(c-w,0,c+w,fh,.055,WHITE,[1536,1024+(face%4)*128,256,128])
        g.ledge(c-w,c+w,fh*.84,fh*.913,.94,accent)
        if(w>1.5)g.face(c-w+.1,1.73,c-w+.82,2.3,.085,WHITE,entry(j%3))
      }
    }
    if(!apt||floors<3||len<8.5)continue
    const stacks=Math.max(1,Math.round(len/14))
    const offset=.57+((seed%5)*.069)
    for(let j=0;j<stacks;j++){
      const left=(j+.5)*len/stacks
      const w=Math.min(2.7,len/stacks*.24)
      const u=left-w,v=left+w,h=(floors-1)*fh
      const style=j%2===0?hash%6:(face>>>8)%6
      if(hash%3!==0)g.face(u-.31,fh,v+.31,top,.046,accent)
      tile(g,u,fh,v-u,h,2,floors-1,bay(style),2,WHITE,offset)
      g.side(u,fh,top,0,offset,accent)
      g.side(v,fh,top,offset,0,accent)
      g.cap(u,top,v,offset,0,0xcbd0cc)
      g.cap(u,fh,v,0,offset,0x8e918c)
      g.face(u-.10,fh-.12,v+.1,fh,.11+offset,0xcacbc1)
    }
    if(i===main) {
      // Short vent stacks just behind the roof line. Narrow strips are
      // visible as aerials against the sky even at street level.
      const m=len*.28
      g.ledge(m,m+1.5,top,top+1.1,-.68,0x9ea4a3,-1.7)
      g.ledge(m-.1,m+1.6,top+1.1,top+1.25,-.6,0x59626b,-1.8)
      if(hash%3!==0){
        const h=top+3.4,n=len*.77
        g.face(n,top,n+.11,h,0,0x576370)
        g.face(n-.86,h-.39,n+.89,h-.32,0,0x65727a)
        g.face(n-.66,h-.79,n+.71,h-.72,0,0x65727a)
      }
    }
  }
  // Decorative local landmark, independent of mapped names and addresses.
  if(!fine&&shop&&seed===851&&block[3]===-446.5){
    g.orient(-435.4,448.4,.189,-.982)
    g.ledge(-6,-5.7,top,top+5,.04,0x364854,-.33)
    g.ledge(5.7,6,top,top+5,.04,0x364854,-.33)
    g.ledge(-9.1,9.1,top+4.25,top+8.85,.15,0x364854,-.27)
    g.face(-9,top+4.3,9,top+8.8,.19,WHITE,skyline)
  }
}

// Cull coarse cells before the frustum test. Fine meshes are built on first
// approach; a bounded cache keeps a cross-district drive light on mobile.
export function createBuildings(scene,blocks) {
  const size=136
  const cells=new Map()
  const mat=new T.MeshLambertMaterial({map:paint(),vertexColors:true})
  for(const block of blocks) {
    let cx=0,cz=0,n=0
    for(let i=3;i<block.length;i+=2){
      cx+=block[i];cz+=block[i+1];n++
    }
    const key=Math.floor(cx/n/size)+':'+Math.floor(cz/n/size)
    if(!cells.has(key))cells.set(key,{blocks:[]})
    cells.get(key).blocks.push(block)
  }
  function build(cell,fine) {
    const buf=batch()
    for(const block of cell.blocks)building(buf,block,fine)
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
