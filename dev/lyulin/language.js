// UI language belongs to the player. Case IDs, addresses, user notes, monetary
// amounts, voice cues and the world simulation keep their original values.
export let bg=true
let english
export const t=value=>bg?value:english.translate(value)
export const exact=value=>bg||!Object.hasOwn(english.english,value)?value:english.english[value]
const letters='a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sht a y yu ya'.split(' ')
// Bulgarian omits ы and э from the Cyrillic Unicode range.
const alphabet='абвгдежзийклмнопрстуфхцчшщъьюя'
export function latin(s){
 return s.replace(/[А-Яа-я]/g,c=>{
  const l=letters[alphabet.indexOf(c.toLowerCase())]
  if(!l)return c
  return c===c.toLowerCase()?l:l[0].toUpperCase()+l.slice(1)
 })
}
export function streetName(road){
 if(!road.name)return bg?'Люлин · София':'Lyulin · Sofia'
 if(bg)return road.name
 const name=road.name.replace(/^(бул\.|ул\.|пл\.)\s*/,'')
 const numbered=name.match(/^(\d+)(?:-ва|-ра|-та|-ма|-ти|-ви|-ри)$/)
 if(numbered)return 'Street '+numbered[1]
 const ending=road.name.startsWith('бул.')?' Blvd':road.name.startsWith('пл.')?' Square':' St'
 return road.en||latin(name)+ending
}
export function homeAddress(life,city){
 if(bg)return life.address
 const {home}=life
 const road=city.street(home.x,home.z,true)
 return 'Block '+latin(String(home.brand))+(road.name?', near '+streetName(road):'')
}
function saved(){
 try{return localStorage.getItem('lyulin.lang')}catch{return null}
}
export function languageFor(search,stored){
 const lang=new URLSearchParams(search).get('lang')
 return lang==='bg'||lang==='en'?lang:stored==='en'?'en':'bg'
}

// Most of the phone, help panels and game overlays render dynamic HTML.
// Translate their display nodes, never HTML strings, input values or URLs.
// Only observe text/label changes in English, not camera, position or style.
const savedText=new WeakMap()
const properties=['aria-label','title','alt','placeholder']
function localise(node){
 if(node.nodeType===3){
  const element=node.parentElement
  if(!element||element.closest('textarea,[translate=no],script,style,noscript,[contenteditable]'))return
  const old=savedText.get(node)
  const source=old&&node.data===old.label?old.source:node.data
  const label=element.hasAttribute('data-exact')?exact(source):t(source)
  if(label===node.data)return
  if(element.tagName==='OPTION'&&!element.hasAttribute('value'))element.value=element.value
  savedText.set(node,{source,label})
  node.data=label
 }else if(node.nodeType===1){
  if(node.closest('[translate=no]'))return
  for(const name of properties){
   const attribute=node.getAttributeNode(name)
   if(!attribute)continue
   const old=savedText.get(attribute)
   const source=old&&attribute.value===old.label?old.source:attribute.value
   const label=t(source)
   if(attribute.value===label)continue
   savedText.set(attribute,{source,label})
   attribute.value=label
  }
 }
}
function subtree(node){
 localise(node)
 if(!node.firstChild)return
 const walk=document.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT)
 while(walk.nextNode())localise(walk.currentNode)
}
async function install(){
 const bar=document.getElementById('language'),art=document.querySelector('#start .key-art')
 const title=document.title
 const observer=new MutationObserver(changes=>{
  observer.disconnect()
  for(const change of changes){
   if(change.type==='childList'){
    for(const node of change.addedNodes)if(node.isConnected)subtree(node)
   }else if(change.target.isConnected)localise(change.target)
  }
  observe()
 })
 const observe=()=>observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:properties})
 let request=0
 async function set(lang,clicked=false){
  const id=++request
  document.getElementById('languageError').textContent=''
  art.src=lang==='en'?'./title-en.webp?v=parks1':'./title.webp?v=city1'
  if(lang==='en'){
   try{english??=await import('./english.js?v=morning1')}
   catch{
    if(id!==request)return
    lang='bg'
    art.src='./title.webp?v=city1'
    document.getElementById('languageError').textContent='English unavailable. Select English to retry.'
   }
  }
  if(id!==request)return
  observer.disconnect()
  bg=lang==='bg'
  document.documentElement.lang=lang
  document.title=bg?title:'Lyulin City · Follow the money in Sofia'
  document.getElementById('back').href='../index.html?lang='+lang
  for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.lang===lang))
  if(english)subtree(document.body)
  if(!bg)observe()
  if(clicked){
   const url=new URL(location.href)
   url.searchParams.set('lang',lang)
   history.replaceState(history.state,'',url)
  }
  if(clicked||new URLSearchParams(location.search).get('lang')===lang){
   try{localStorage.setItem('lyulin.lang',lang)}catch{}
  }
 }
 for(const button of bar.children)button.onclick=()=>set(button.dataset.lang,true)
 await set(languageFor(location.search,saved()))
}
if(typeof document!=='undefined'&&document.getElementById('language'))await install()
