// Original glazing studies for a low-floor bus. Interior lighting lives in
// the shared emission mask. Street reflections are added by the car shader.
export function transitFinish(c,lit,art,panel,rect){
 for(const id of ['riders','cabin','windscreen'])panel(art[id],(w,h)=>{
  const driver=id==='windscreen',doors=id==='cabin'
  const fill=(x,y,r,s,colour)=>{
   c.fillStyle=colour;c.beginPath();c.ellipse(x,y,r,s,0,0,Math.PI*2);c.fill()
  }
  const shade=c.createLinearGradient(0,0,0,h)
  for(const [a,b] of [[0,'#0e1620'],[.19,'#172232'],[.51,'#334455'],[.73,'#16252f'],[1,'#0c1820']])shade.addColorStop(a,b)
  rect(0,0,w,h,shade)
  // Far-side windows, suspended ceiling, seat tops and grab rails.
  for(let i=0;i<4;i++){
   const x=i*.28*w
   rect(x,h*.22,w*.255,h*.42,'#607279')
   rect(x,h*.28,w*.255,h*.018,'#263742')
   rect(x,h*.44,w*.255,h*.2,'#34414a')
   rect(x,h*.57,w*.255,h*.074,'#182c31')
  }
  rect(0,h*.128,w,h*.068,'#293338')
  for(const x of [.06,.56]){
   rect(w*x,h*.147,w*.37,2,'#abb8b4')
   lit.fillStyle='#b4af98';lit.fillRect(w*x,h*.147,w*.37,2.4)
  }
  const glow=lit.createLinearGradient(0,0,0,h)
  glow.addColorStop(0,'#080703');glow.addColorStop(.21,'#2e281f');glow.addColorStop(.77,'#050504')
  lit.globalCompositeOperation='lighter';lit.fillStyle=glow;lit.fillRect(0,0,w,h)
  for(const x of [.13,.51,.91]){
   rect(x*w,h*.16,3,h*.84,'#877144')
   rect(x*w,h*.21,4,8,'#243036')
  }
  function passenger(x,y,size,coat){
   c.save();c.translate(x,y);c.scale(size,size)
   fill(0,28,21,16,coat)
   rect(-7,1,14,22,'#674f49')
   fill(0,0,10,14,'#745e52');fill(-1,-6,11,10,'#25272c')
   fill(4,-2,7,10,'#23272a');fill(-5,2,2.6,3.8,'#947061')
   c.fillStyle=coat;c.beginPath();c.roundRect(-22,24,44,65,8);c.fill()
   c.restore()
  }
  if(driver){
   rect(0,h*.61,w,h*.39,'#192731')
   rect(w*.65,h*.33,w*.23,h*.57,'#202a33')
   passenger(w*.727,h*.44,1.28,'#263843')
   c.beginPath();c.ellipse(w*.72,h*.695,32,12,.06,0,Math.PI*2)
   c.strokeStyle='#11191f';c.lineWidth=5;c.stroke()
   rect(w*.49,h*.714,w*.47,h*.28,'#111f25')
   rect(0,h*.763,w,h*.22,'#182125')
   rect(w*.034,h*.63,24,39,'#9b9380');rect(w*.038,h*.66,21,8,'#59696a')
   rect(w*.074,0,6,h,'#192227')
   rect(w*.414,0,4,h,'#1b2528')
  }else if(!doors){
   for(const [x,y,s,b] of [[.23,.5,.95,'#32383c'],[.41,.56,1.26,'#634b3b'],[.83,.47,1.1,'#384b55']])
    passenger(x*w,y*h,s,b)
   for(let i=0;i<5;i++){
    const x=i*w*.221
    c.fillStyle='#142d39';c.beginPath();c.roundRect(x-9,h*.76,58,87,9);c.fill()
    rect(x,h*.78,34,3,'#63757d')
   }
  }else{
   rect(0,h*.68,w,h*.32,'#172831')
   rect(0,h*.87,w,3,'#6f6850')
  }
  // Diffuse double glazing and the soft reflection of a row of blocks.
  const glass=c.createLinearGradient(0,0,w*.04,h)
  for(const [at,col] of [[0,'#061322db'],[.34,'#1c344b7d'],[.68,'#11212d96'],[1,'#09131bc2']])glass.addColorStop(at,col)
  rect(0,0,w,h,glass)
  for(let i=0;i<9;i++){
   const x=i*w/8-10,y=h*(.26+.1*Math.sin(i*37))
   rect(x,y,w*.119,h*.46,'#10223230')
   for(let j=0;j<4;j++)rect(x+5,y+j*13,w*.065,4,'#a5bac119')
  }
  const sheen=c.createLinearGradient(0,0,w,h*.34)
  for(const [at,col] of [[0,'#ccdfe013'],[.26,'#c6d6e01f'],[.27,'#bdd0d305'],[.65,'#bec9d000'],[1,'#d7e5ea12']])sheen.addColorStop(at,col)
  rect(0,0,w,h,sheen)
  rect(0,0,w,5,'#0e1a22');rect(0,h-4,w,4,'#09151a')
 })
 // Linework following the white vine motif on Sofia orange buses.
 panel(art.vine,(w,h)=>{
  const wash=c.createLinearGradient(0,0,0,h)
  wash.addColorStop(0,'#d8561e');wash.addColorStop(.13,'#ed6925')
  wash.addColorStop(.8,'#e76824');wash.addColorStop(1,'#bd5825')
  rect(0,0,w,h,wash)
  c.strokeStyle='#ffead8';c.lineWidth=1.5
  for(let j=0;j<13;j++){
   c.save();c.translate(8+j*25,-4);c.rotate(j%2?.48:-.6)
   const d=15+(Math.sin(j*12.23)+1)*8
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(10,4,12,d*.7,0,d)
   c.bezierCurveTo(-10,d*.72,-9,6,0,0);c.stroke();c.restore()
  }
  for(let j=1;j<5;j++)rect(j*w/5,h*.92,6,1,'#f8bc74')
 })
}
