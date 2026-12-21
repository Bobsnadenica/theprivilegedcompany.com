const get=id=>document.getElementById(id);
const words={
    en:{
        title:'First-person city demolition',damage:'City damage',play:'Play',hint:'WASD to move · Mouse to aim · Click to fire',
        swipe:'Drag to aim · Hold the arrows to fly',drag:'Drag to aim · Click to fire',lock:'Hold Space to fly · Esc for controls',
        slow:'Slow motion (Q)',pause:'Pause',audio:'Sound (M)',jump:'Jump or fly',fire:'Fire',resume:'Resume',
        respawn:'Back to street',reset:'Rebuild city',confirm:'Confirm reset',sensitivity:'Look sensitivity',
        islands:'Islands mode',hub:'All games',tools:['Rocket launcher','Shredder','Remote charges','Gravity cannon','Plasma cutter','Breach shotgun','Cluster launcher','Orbital strike'],
        hint4:'Hold fire and trace an opening · 32 m',hint5:'Close-range spread · 27 m',hint6:'Splits into five projectiles in flight',hint7:'Mark a surface for a strike from above',
        grab:'Grab',throw:'Throw',gripHint:'F to grab a car or rubble · F again to throw',empty:'Aim at a vehicle, rubble or a loose fixture within 40 m',
        detonate:'Detonate',miss:'Aim at a surface',limit:'Detonate your charges first',
        collapse:'Structural failure',result:'Buildings destabilized',complete:'City leveled',place:'Fire to plant a charge',
        desktop:[['Walk / sprint','WASD / Shift'],['Look / fire','Mouse / click'],['Jump / fly','Tap / hold Space'],['Tool','1–8 / wheel'],['Grab / throw','F'],['Districts','L'],['Detonate','E / right click'],['Slow motion / sound','Q / M']],
        mobile:[['Move / aim','Stick / drag'],['Jump / fly','Tap / hold ↑'],['Fire / place charge','Crosshair'],['Grab / throw','Gravity cannon'],['Slow motion','Stopwatch']]
    },
    bg:{
        title:'Разрушаване на град от първо лице',damage:'Щети',play:'Играй',hint:'WASD за движение · Прицели се с мишката · Кликни за изстрел',
        swipe:'Плъзни за прицелване · Задръж стрелките за полет',drag:'Плъзни за прицелване · Кликни за изстрел',lock:'Задръж интервала за полет · Esc за меню',
        slow:'Забавен каданс (Q)',pause:'Пауза',audio:'Звук (M)',jump:'Скок или полет',fire:'Стрелба',resume:'Продължи',
        respawn:'На улицата',reset:'Нов град',confirm:'Потвърди',sensitivity:'Чувствителност',
        islands:'Острови',hub:'Всички игри',tools:['Ракетомет','Картечница','Заряди','Гравитационно оръдие','Плазмен резак','Разбиваща пушка','Касетъчен гранатомет','Орбитален удар'],
        hint4:'Задръж и изрежи отвор · до 32 м',hint5:'Разпръснат изстрел · до 27 м',hint6:'Разделя се на пет снаряда във въздуха',hint7:'Посочи място за удар от орбита',
        grab:'Хвани',throw:'Хвърли',gripHint:'F за захват на кола или отломка · F за хвърляне',empty:'Прицели се в автомобил, отломка или предмет до 40 м',
        detonate:'Взриви',miss:'Прицели се в повърхност',limit:'Първо взриви зарядите',
        collapse:'Срутване',result:'Сгради със срутени етажи',complete:'Градът е разрушен',place:'Стреляй, за да заложиш заряд',
        desktop:[['Движение / спринт','WASD / Shift'],['Прицел / изстрел','Мишка / клик'],['Скок / полет','Интервал / задръж'],['Оръжие','1–8 / колелце'],['Хвани / хвърли','F'],['Квартали','L'],['Взривяване','E / десен бутон'],['Забавяне / звук','Q / M']],
        mobile:[['Ходене / прицел','Стик / плъзгане'],['Скок / полет','Докосни / задръж ↑'],['Изстрел / заряд','Мерник'],['Хвани / хвърли','Оръдие 4'],['Забавяне','Хронометър']]
    }
};
export function controls(lang,actions){
    const canvas=get('world'),menu=get('menu'),buttons=[...get('belt').children];
    const keys=new Set(),pad=get('pad'),state={yaw:actions.view[0],pitch:actions.view[1],dx:0,dy:0,tool:0,fire:false,tap:false,slow:false};
    let text=words[lang],touch=matchMedia('(pointer:coarse)').matches;
    let active=false,muted=false,drag=null,thumb=null,up=false,jx=0,jz=0,charges=0,noticeTimer;
    const target=document.body.classList;
    target.toggle('touch',touch);
    function tell(key,duration=1900){
        clearTimeout(noticeTimer);
        get('caption').textContent=text[key];
        noticeTimer=setTimeout(()=>get('caption').textContent='',duration);
    }
    function updateCharges(n){
        charges=n;
        get('trigger').hidden=!n;
        get('trigger').textContent=(touch?'':'[E] ')+text.detonate+' × '+n;
        get('ammo').textContent=state.tool===2?n+'/'+actions.capacity():'∞';
    }
    function updateGrip(holding){
        const label=(touch?'':'[F] ')+(holding?text.throw:text.grab);
        if(get('grab').textContent!==label)get('grab').textContent=label;
        get('grab').hidden=state.tool!==3||!active;
        get('grab').classList.toggle('loaded',holding);
    }
    function grip(){
        if(state.tool!==3)select(3);
        if(!actions.grip())tell('empty');
        else get('caption').textContent='';
    }
    function select(i){
        state.tool=i;
        buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
        get('tool').textContent=text.tools[i];
        updateCharges(charges);
        actions.select(i);
        if(i>=4)tell('hint'+i,2100);
        if(i===2)tell('place');
        if(i===3&&!touch)tell('gripHint',2900);
        if(active&&!menu.open)canvas.focus({preventScroll:true});
    }
    function localize(){
        text=words[lang];
        actions.board.localize(lang);
        document.title='Wreckshift · '+text.title;
        document.documentElement.lang=lang;
        get('lang').textContent=lang==='bg'?'EN':'БГ';
        get('hub').href='../index.html?lang='+lang;
        get('islands').href='islands.html?lang='+lang;
        document.querySelectorAll('[data-t]').forEach(e=>e.textContent=text[e.dataset.t]);
        document.querySelectorAll('[data-label]').forEach(e=>e.title=text[e.dataset.label]);
        buttons.forEach((b,j)=>b.title=text.tools[j]);
        document.querySelectorAll('button[title]').forEach(b=>b.setAttribute('aria-label',b.title));
        get('hint').textContent=touch?text.swipe:text.hint;
        get('help').replaceChildren();
        for(const [name,value] of (touch?text.mobile:text.desktop)){
            const label=document.createElement('dt'),key=document.createElement('dd');
            label.textContent=name;key.textContent=value;get('help').append(label,key);
        }
        get('stat').textContent=text.result+' · '+actions.stats();
        get('tool').textContent=text.tools[state.tool];
        updateCharges(charges);
    }
    const locked=()=>document.pointerLockElement===canvas;
    function enter(request=true){
        const first=!active;
        if(menu.open)menu.close();
        active=true;
        target.add('playing');
        get('entry').hidden=true;
        canvas.focus({preventScroll:true});
        actions.enable(!muted);
        if(first)actions.board.begin();
        if(first)tell(touch?'swipe':'lock',3000);
        if(touch||!request||locked())return;
        if(!canvas.requestPointerLock){tell('drag');return;}
        try{canvas.requestPointerLock()?.catch(()=>tell('drag'));}catch{tell('drag');}
    }
    function center(){
        jx=jz=0;thumb=null;
        pad.firstElementChild.style.transform='';
    }
    function pause(map=false){
        if(menu.open)return;
        keys.clear();center();drag=null;
        up=state.fire=state.tap=false;
        if(locked())document.exitPointerLock();
        actions.enable(false);
        get('stat').textContent=text.result+' · '+actions.stats();
        get('reset').textContent=text.reset;
        actions.board.map(map);
        menu.showModal();
    }
    function look(x,y,pointer=false){
        const scale=get('sens').valueAsNumber*.01*(pointer?.0021:2.9/Math.min(innerHeight,innerWidth));
        state.yaw-=x*scale;
        state.pitch=Math.min(1.55,Math.max(-1.55,state.pitch-y*scale));
        state.dx+=x;state.dy+=y;
    }
    const slow=()=>get('slow').setAttribute('aria-pressed',state.slow=!state.slow);
    const audio=()=>{
        muted=!muted;
        actions.enable(!muted);
        get('audio').setAttribute('aria-pressed',!muted);
        get('audio').firstElementChild.firstElementChild.setAttribute('href',muted?'#mute':'#sound');
    };
    get('audio').onclick=audio;
    get('slow').onclick=slow;
    get('start').onclick=get('resume').onclick=()=>enter();
    get('pause').onclick=()=>pause();
    get('grab').onclick=grip;
    get('districts').onclick=()=>actions.board.map(true);
    get('objective').onclick=get('win').onclick=get('selectLevel').onclick=()=>pause(true);
    get('respawn').onclick=()=>{actions.respawn();state.yaw=-.185;state.pitch=.115;enter();};
    get('reset').onclick=()=>{
        if(get('reset').textContent===text.confirm)location.reload();
        else get('reset').textContent=text.confirm;
    };
    get('lang').onclick=()=>{
        lang=lang==='bg'?'en':'bg';
        const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(history.state,'',url);
        localize();
    };
    menu.oncancel=e=>{
        e.preventDefault();
        if(!get('plans').hidden)actions.board.map(false);
        else if(!active)menu.close();
        else enter(false);
    };
    get('trigger').onclick=actions.detonate;
    buttons.forEach((b,j)=>b.onclick=()=>select(j));
    document.addEventListener('pointerlockchange',()=>{if(!locked()&&active)pause();});
    document.addEventListener('pointerlockerror',()=>tell('drag'));
    window.addEventListener('blur',()=>{if(active)pause();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});
    window.addEventListener('keydown',e=>{
        if(e.ctrlKey||e.altKey||e.metaKey||menu.open)return;
        const k=e.code;
        if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();return;}
        if(k==='KeyL'){pause(true);return;}
        if(k==='KeyF'&&!e.repeat){if(!active)enter(false);grip();return;}
        if(!active&&k==='Space'&&document.activeElement?.tagName==='BUTTON')return;
        if(!['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','Space','KeyQ','KeyM','KeyE','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8'].includes(k))return;
        e.preventDefault();
        if(e.repeat)return;
        if(k==='KeyQ'){slow();return;}
        if(k==='KeyM'){audio();return;}
        if(k==='KeyE'){actions.detonate();return;}
        if(k.startsWith('Digit')){select(+k.slice(-1)-1);return;}
        if(!active)enter(false);
        else canvas.focus({preventScroll:true});
        keys.add(k);
    });
    window.addEventListener('keyup',e=>keys.delete(e.code));
    canvas.onwheel=e=>{
        if(menu.open)return;
        e.preventDefault();
        select((state.tool+buttons.length+Math.sign(e.deltaY))%buttons.length);
    };
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onpointerdown=e=>{
        if(menu.open)return;
        if(e.pointerType==='touch'&&!touch){touch=true;target.add('touch');localize();}
        if(e.button===2){actions.detonate();return;}
        if(e.button!==0)return;
        if(!active){enter();return;}
        if(locked()){state.fire=state.tap=true;return;}
        if(!touch&&canvas.requestPointerLock)enter();
        canvas.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
    };
    document.addEventListener('mousemove',e=>{if(locked()&&!menu.open)look(e.movementX,e.movementY,true);});
    canvas.onpointermove=e=>{
        if(locked()||drag?.id!==e.pointerId)return;
        const x=e.clientX-drag.x,y=e.clientY-drag.y;
        drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(x)+Math.abs(y);
        look(x,y);
    };
    window.addEventListener('pointerup',e=>{
        if(e.pointerType==='mouse'&&e.button===0)state.fire=false;
        if(drag?.id===e.pointerId){
            if(drag.d<7&&!touch)state.tap=true;
            drag=null;
        }
    });
    canvas.onpointercancel=()=>{drag=null;state.fire=false;};
    function held(button,change){
        button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);change(true);};
        button.onlostpointercapture=()=>change(false);
    }
    held(get('fire'),v=>{if(v)state.tap=true;state.fire=v;});
    held(get('boost'),v=>up=v);
    pad.onpointerdown=e=>{
        pad.setPointerCapture(e.pointerId);thumb=e.pointerId;pad.onpointermove(e);
    };
    pad.onpointermove=e=>{
        if(e.pointerId!==thumb)return;
        const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
        const d=Math.max(r.width*.32,Math.hypot(x,z));
        jx=x/d;jz=z/d;
        pad.firstElementChild.style.transform=`translate(${jx*r.width*.29}px,${jz*r.width*.29}px)`;
    };
    pad.onlostpointercapture=center;
    function motion(){
        const side=jx+keys.has('KeyD')-keys.has('KeyA'),forward=keys.has('KeyW')-keys.has('KeyS')-jz;
        const cos=Math.cos(state.yaw),sin=Math.sin(state.yaw);
        const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?9.5:touch?7:5.5)/Math.max(1,Math.hypot(side,forward));
        return {x:(side*cos-forward*sin)*speed,z:(-side*sin-forward*cos)*speed,jump:up||keys.has('Space')};
    }
    const tape=get('tape');
    for(let i=0;i<16;i++){
        const span=document.createElement('span');
        span.textContent=['N','NE','E','SE','S','SW','W','NW'][(i+4)%8];tape.append(span);
    }
    localize();select(0);
    function cooldowns(waits,cycle){
        buttons.forEach((b,i)=>{
            if(waits[i]>0)b.style.setProperty('--wait',Math.min(1,waits[i]/cycle(i)));
            else if(b.style.length)b.style.removeProperty('--wait');
        });
    }
    return {state,menu,tell,motion,updateCharges,updateGrip,cooldowns,refresh:()=>updateCharges(charges)};
}
