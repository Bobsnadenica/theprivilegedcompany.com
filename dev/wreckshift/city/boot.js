const get=id=>document.getElementById(id);
let lang=new URLSearchParams(location.search).get('lang');
if(!lang)try{lang=localStorage.getItem('tpc-language');}catch{}
const bg=lang==='bg';
if(bg)get('status').textContent='Строим града…';
function error(){
    get('loader').hidden=false;
    get('status').textContent=bg?'Градът не се зареди. Нужни са WebGL 2 и WebAssembly. Провери връзката и хардуерното ускорение.':'The city couldn’t load. It needs WebGL 2 and WebAssembly. Check your connection and hardware acceleration.';
    get('light').hidden=get('reload').hidden=false;
    get('light').textContent=bg?'Играй на островите':'Play Islands';
    get('light').href='islands.html?lang='+(bg?'bg':'en');
    get('reload').textContent=bg?'Презареди':'Reload';
    get('reload').onclick=()=>location.reload();
}
get('world').addEventListener('webglcontextlost',event=>{event.preventDefault();error();});
try{
    const {start}=await import('./game.js?v=4');
    await start(bg?'bg':'en');
    get('loader').hidden=true;
}catch(e){console.error(e);error();}
