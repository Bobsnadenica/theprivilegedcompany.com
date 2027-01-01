// OSM objects from the same Sofia extract as district.json. The wall endpoints
// are on those footprints. Door centres and fittings are game interpretations.
// [OSM id, map name, block, outline seed, facade, door fraction, width]
const namesBG={Sesame:'сезам сесам',WinBet:'уинбет',Alphawin:'алфауин',Imperia:'империя',efbet:'ефбет',Rio:'рио'}
const halls=[
 ['w1149818688','Sesame',6097,522,[389.5,-18,375,-28],.5,16.9],
 ['n7255726577','WinBet',1868,677,[-224.5,148.5,-248,181.5],.81,12],
 ['n12632940867','Alphawin',251,488,[1952.5,128.5,1926.5,109.5],.23,11],
 ['n13316199791','Imperia',1309,478,[1092.5,625.5,1104.5,610],.5,13],
 ['w1442855129','efbet',6323,717,[915,455.5,895.5,482],.5,15],
 ['n4588625697','Rio',627,729,[1320,542.5,1309,556],.53,8.8]
]

export function arcadeFronts(district,facts){
 const entries=[]
 for(const [id,title,block,seed,front,fraction,width] of halls){
  if(district.blocks[block]?.[2]!==seed)continue
  const [a,b,c,d]=front,dx=c-a,dz=d-b,length=Math.hypot(dx,dz)
  const outside=[dz/length,-dx/length],door=[a+dx*fraction,b+dz*fraction]
  const landmark=block===6097
  if(!facts[block])facts[block]={kind:'retail',levels:1,height:landmark?5.7:4.7,roof:'flat',colour:'#393641'}
  const name='Aurelia · '+title,approach=landmark?4.38:3.6
  entries.push({id,brand:'Aurelia',category:'casino',name,block,door,front,width,outside,searchTerms:namesBG[title],
   x:door[0]+outside[0]*approach,z:door[1]+outside[1]*approach,tilt:landmark?-.19:-.1,
   bg:name+(landmark?' · Метро Люлин · „Царица Йоанна“ 66 до „Годеч“':''),
   en:name+(landmark?' · Lyulin metro · 66 Tsaritsa Yoanna Blvd near Godech':''),
   source:'https://www.openstreetmap.org/'+(id[0]==='n'?'node':'way')+'/'+id.slice(1)})
 }
 return entries
}
