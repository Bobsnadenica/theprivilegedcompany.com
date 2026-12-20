const get=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
let lang=query.get('lang');
if(!lang)try{lang=localStorage.getItem('tpc-language');}catch{}
const bg=lang==='bg';
if(bg)get('status').textContent='Строим острова…';
function error(){
    get('loader').hidden=false;
    get('status').textContent=bg?'Играта изисква WebGL 2. Провери връзката и хардуерното ускорение на браузъра.':'The game needs WebGL 2. Check your connection and browser hardware acceleration.';
    get('reload').hidden=false;
    get('reload').textContent=bg?'Презареди':'Reload';
    get('reload').onclick=()=>location.reload();
}
get('world').addEventListener('webglcontextlost',event=>{event.preventDefault();error();});
try{
    const {start}=await import('./game.js');
    start(bg?'bg':'en');
    get('loader').hidden=true;
}catch(e){console.error(e);error();}
