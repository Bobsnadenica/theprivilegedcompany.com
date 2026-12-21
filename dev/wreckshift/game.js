import * as T from './vendor/three.module.min.js';
import {World,coords,SEA} from './world.js';
import {harbor} from './harbor.js';
import {foundry,highrise} from './islands.js';
import {createScene} from './scene.js';
import {effects} from './effects.js';
import {Sound} from './sound.js';
import {tools,copy} from './text.js';
import {controls} from './input.js';

const $=id=>document.getElementById(id);
const read=key=>{try{return localStorage.getItem('wreckshift-'+key);}catch{return null;}};
const save=(key,v)=>{try{localStorage.setItem('wreckshift-'+key,v);}catch{}};
const levels=[harbor,foundry,highrise];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches;
const point=({x,y,z})=>new T.Vector3(x,y,z);

export function start(lang){
    const panel=$('panel'),canvas=$('world');
    const view=createScene(canvas);
    const sound=new Sound();
    const fx=effects(view,sound,reduced);
    const {camera}=view;
    let world,level=0,tool=0,slow=false,muted=read('muted')==='1';
    let time=0,shake=0,cooldown=0,first=true,shown=0,best=0;
    let toastUntil=0,hintUntil=0,chain=0,lastFuel=-1;
    let charges=[],events=[],labels=[],targets=[];
    let text=copy[lang];
    const controlsUI=controls(canvas,view,{
        paused:()=>panel.open,rapid:()=>tool===1,
        fire,select,detonate,menu:()=>panel.open?panel.close():modal('settings'),
        reset:()=>modal('confirm'),speed,mute,unlock
    });

    function unlock(){if(!muted)sound.enable(true);}
    function mute(){
        muted=!muted;save('muted',muted?'1':'0');
        sound.enable(!muted);if(!muted)sound.play('select');
        $('sound').setAttribute('aria-pressed',String(!muted));
        $('sound').querySelector('use').setAttribute('href',muted?'#i-mute':'#i-sound');
    }
    function speed(){
        slow=!slow;
        $('slow').setAttribute('aria-pressed',String(slow));
        sound.play('select');
    }
    function toast(message){
        $('toast').textContent=message;
        $('toast').hidden=false;toastUntil=performance.now()+2200;
    }
    function info(message){
        if(shown>=80)return;
        $('hint').textContent=message;
        hintUntil=performance.now()+2900;
        $('hint').hidden=false;$('help').hidden=true;
    }
    function refreshCharges(){
        $('next').hidden=shown<80 || charges.length>0;
        $('next').textContent=text.next+' →';
        $('boom').hidden=!charges.length;
        $('boom').textContent=`${text.boom} · ${charges.length}`;
        if(charges.length){$('help').hidden=$('hint').hidden=true;hintUntil=0;}
    }
    function localize(){
        text=copy[lang];
        document.documentElement.lang=lang;
        document.title=lang==='bg'?'Wreckshift · 3D игра за разрушаване':'Wreckshift · 3D Demolition Sandbox';
        for(const el of document.querySelectorAll('[data-t]'))el.textContent=text[el.dataset.t];
        for(const id of ['slow','center','plus','minus','pause','reset','sound','tools','close']){
            $(id).title=text[id];$(id).setAttribute('aria-label',text[id]);
        }
        canvas.setAttribute('aria-label',text.play);
        $('place').textContent=text.places[level];
        $('fill').parentElement.setAttribute('aria-label',text.damage);
        $('island').title=text.island;
        $('city').href='./?lang='+lang;
        $('city').textContent=lang==='bg'?'Градът':'City FPS';
        $('hub').href='../index.html?lang='+lang;
        $('language').textContent=text.language;
        $('controls').textContent=touch?text.touch:text.controls;
        $('shoot').textContent=touch?text.tap:text.shoot;
        $('zoom').textContent=touch?text.pinch:text.zoom;
        $('sound').querySelector('use').setAttribute('href',muted?'#i-mute':'#i-sound');
        $('sound').setAttribute('aria-pressed',String(!muted));
        $('tools').replaceChildren();$('guide').replaceChildren();
        tools.forEach((key,i)=>{
            const b=document.createElement('button');
            b.className='tool';
            b.title=text.tips[i];
            b.setAttribute('aria-label',text.tool[i]);b.setAttribute('aria-pressed',String(tool===i));
            b.innerHTML=`<small aria-hidden="true">${i+1}</small><img alt="" src="icons/${key}.svg"><span>${text.tool[i]}</span>`;
            b.onclick=()=>select(i);$('tools').append(b);
            const row=document.createElement('div');
            row.innerHTML=`<img alt="" src="icons/${key}.svg"><span>${text.tips[i]}</span>`;
            $('guide').append(row);
        });
        refreshCharges();
        $('hint').hidden=$('toast').hidden=true;
        $('help').hidden=!first||charges.length>0;
        $('heading').textContent=text.paused;
    }
    function select(i){
        tool=i;
        [...$('tools').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
        if(!charges.length)info(text.tips[i]);
        sound.play('select');
    }
    function modal(which){
        controlsUI.stop();
        for(const id of ['levels','settings','confirm'])$(id).hidden=id!==which;
        $('heading').textContent=which==='settings'?text.paused:which==='levels'?text.island:text.reset;
        if(which==='levels'){
            $('levels').replaceChildren();
            text.places.forEach((name,i)=>{
                const b=document.createElement('button');
                b.className='plate level';b.setAttribute('aria-current',String(level===i));
                const record=Number(read('best'+i))||0;
                b.innerHTML=`<img src="level-${i}.jpg" alt=""><span>${name}<small>${text.record} · ${record}%</small></span>`;
                b.onclick=()=>{if(level!==i)load(i);panel.close();};
                $('levels').append(b);
            });
        }
        panel.showModal();
    }
    document.addEventListener('pointerdown',unlock,{passive:true});
    $('sound').onclick=mute;
    $('reset').onclick=()=>modal('confirm');
    $('island').onclick=()=>modal('levels');
    $('pause').onclick=()=>modal('settings');
    $('slow').onclick=speed;
    $('restart').onclick=()=>{load(level);panel.close();toast(text.ready);};
    $('back').onclick=$('close').onclick=()=>panel.close();
    panel.onclose=()=>canvas.focus({preventScroll:true});
    panel.onclick=e=>{
        const rect=panel.getBoundingClientRect();
        if(e.target===panel && (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))panel.close();
    };
    $('language').onclick=()=>{
        lang=lang==='bg'?'en':'bg';
        const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
        localize();
    };
    $('boom').onclick=detonate;
    $('next').onclick=()=>load((level+1)%levels.length);
    $('minus').onclick=()=>controlsUI.zoom(.8);
    $('plus').onclick=()=>controlsUI.zoom(1.25);
    $('center').onclick=()=>controlsUI.reset(level);
    function load(i){
        fx.reset();view.clear();
        $('labels').replaceChildren();
        labels=[];charges=[];events=[];targets=[];
        time=shake=cooldown=shown=chain=0;lastFuel=-1;
        level=i;first=true;
        best=Number(read('best'+i))||0;
        world=new World(levels[i]);
        view.sync(world);
        $('place').textContent=text.places[i];
        $('toast').hidden=$('hint').hidden=true;$('help').hidden=false;
        $('fill').style.width=$('percent').textContent='0%';
        $('fill').parentElement.setAttribute('aria-valuenow',0);
        refreshCharges();controlsUI.reset(level);
        view.render(time);
    }
    function projectLabels(){
        const pos=new T.Vector3();
        for(let i=labels.length-1;i>=0;i--){
            const label=labels[i];
            const t=(time-label.at)/.94;
            if(t>=1){label.node.remove();labels.splice(i,1);continue;}
            pos.copy(label.p).project(camera);
            const x=(pos.x*.5+.5)*innerWidth,y=(.5-pos.y*.5)*innerHeight;
            label.node.style.opacity=Math.min(1,3-3*t);
            label.node.style.transform=`translate(${x}px,${y-24-(reduced?0:t*72)}px) translate(-50%,-100%)`;
        }
        for(const {p,node} of [...charges,...targets]){
            pos.copy(p).project(camera);
            node.style.transform=`translate(${(pos.x*.5+.5)*innerWidth}px,${(.5-pos.y*.5)*innerHeight}px)`;
        }
    }
    // Help players spot the last fragments among the rocks, even on a phone.
    function locateFragments(){
        for(const target of targets)target.node.remove();
        targets=[];
        for(const i of world.cells){
            if(world.type[i]<=1)continue;
            const p=new T.Vector3(...coords(i));
            if(p.y<=SEA||targets.some(t=>t.p.distanceToSquared(p)<81))continue;
            const node=document.createElement('span');
            node.className='target';$('labels').append(node);targets.push({p,node});
            if(targets.length===6)break;
        }
    }
    function score(p,delta){
        if(delta>25){
            // Stacked vortex pulses and nearby chain blasts share a single counter.
            const pos=p.clone().project(camera);
            let label=labels.find(l=>{
                const prev=l.p.clone().project(camera);
                return Math.abs(prev.x-pos.x)*innerWidth<210 && Math.abs(prev.y-pos.y)*innerHeight<152;
            });
            if(!label){
                const node=document.createElement('span');
                node.className='points';
                $('labels').append(node);
                label={node,p,at:time,delta:0};labels.push(label);
            }
            label.at=Math.max(label.at,time-.28);
            label.delta+=delta;
            label.node.textContent='+'+label.delta;
        }
        const value=world.damage;
        if(value>=95 && delta>0)locateFragments();
        if(value===shown)return;
        $('fill').style.width=$('percent').textContent=value+'%';
        $('fill').parentElement.setAttribute('aria-valuenow',value);
        if(value>best){best=value;save('best'+level,value);}
        if((shown<80&&value>=80)||value===100){
            toast(value===100?text.perfect:text.clear);sound.play('clear');
            $('hint').hidden=true;$('next').hidden=charges.length>0;
        }
        shown=value;
    }
    function later(delay,run){events.push({at:time+delay,run});}

    // Resolve direct damage, delayed fuel explosions and loads that have lost their supports.
    function explode(at,r,kind){
        const {x,y,z}=at;
        const before=world.remaining;
        const pull=kind==='vortex',crash=kind==='crumble',shot=kind==='shredder';
        const {lost,fuel}=world.blast(x,y,z,r,pull);
        if(!pull&&!crash)fx.blast(at,r);
        if(!lost.length){
            if(!pull&&!crash)fx.splash(at,r);
            return;
        }
        if(!reduced)shake=Math.max(shake,Math.min(1,r*.07));
        if(kind==='fuel'){
            chain=time-lastFuel<.6?chain+1:1;
            lastFuel=time;
            if(chain>1&&shown<80)toast(text.chain+' ×'+chain);
        }
        if(!shot&&!pull&&!crash)sound.play('blast',Math.min(1.2,r/8));
        fx.scatter(world,lost,at,r,pull);
        const groups=world.unsupported();
        let meshes=0;
        for(const cells of groups){
            if(cells.length>=12&&meshes++<14){
                fx.fall(world,cells,at,pull,(p,size)=>explode(p,size,'crumble'));
            }else{
                fx.scatter(world,cells,at,2,pull);
            }
            for(const i of cells){
                if(world.type[i]===7)fuel.push(coords(i));
                world.remove(i);
            }
        }
        for(const [a,b,c] of fuel)later(.12+Math.random()*.15,()=>explode(new T.Vector3(a,b,c),8.5,'fuel'));
        score(at,before-world.remaining);
    }
    function detonate(){
        if(!charges.length)return;
        for(const [i,{node,p}] of charges.entries()){
            node.remove();later(i*.075,()=>explode(p,11.4,'tnt'));
        }
        charges=[];refreshCharges();sound.play('fuse');
    }
    function fire(x,y){
        if(panel.open||time<cooldown)return;
        const ray=controlsUI.ray(x,y);
        const hit=world.trace(ray.origin,ray.direction);
        const key=tools[tool];
        if(!hit){
            const p=ray.at((SEA-ray.origin.y)/ray.direction.y,new T.Vector3());
            fx.splash(p);sound.play('splash',.44);cooldown=time+.16;
            if(first)info(text.aim);
            return;
        }
        const at=point(hit);
        if(first)$('toast').hidden=true;
        $('help').hidden=$('hint').hidden=true;first=false;
        cooldown=time+[.25,.092,.13,.8,1.05][tool];
        if(key==='tnt'){
            if(charges.length>=6){toast(text.full);return;}
            const node=document.createElement('img');node.src='icons/tnt.svg';node.alt='';node.className='marker';
            $('labels').append(node);charges.push({p:at,node});sound.play('place');refreshCharges();
        }else if(key==='vortex'){
            sound.play('vortex');
            fx.vortex(at,1.65);
            for(let i=1;i<=5;i++)later(.105*i,()=>explode(at,3*i,key));
        }else{
            const big=key==='meteor',fast=key==='shredder';
            const from=at.clone();
            if(big)from.add(new T.Vector3(18,76,-14));
            else{
                from.addScaledVector(ray.direction,-48);
                from.add(new T.Vector3(-.5,-1,0).applyQuaternion(camera.quaternion).multiplyScalar(59));
            }
            sound.play(fast?'shot':key);
            fx.projectile(from,at,key,big?.58:fast?.055:.19,()=>{
                explode(at,big?15:fast?2.8:8.2,key);
                if(big){
                    for(let i=0;i<5;i++){
                        const a=i*2.51;
                        later(.09+.07*i,()=>explode(at.clone().add(new T.Vector3(9*Math.cos(a),-6,9*Math.sin(a))),6.5,'impact'));
                    }
                }
            });
        }
    }

    localize();load(0);
    let last=performance.now();
    function frame(now){
        requestAnimationFrame(frame);
        if(panel.open||document.hidden){last=now;return;}
        const real=Math.min(.06,(now-last)/1000);
        // With only water moving, draw fewer frames and leave the GPU idle.
        if(!events.length&&!fx.active&&!shake&&!controlsUI.active&&!labels.length&&real<.032)return;
        last=now;
        const dt=real*(slow?.24:1);
        time+=dt;
        for(let i=events.length-1;i>=0;i--){
            if(events[i].at>time)continue;
            const event=events.splice(i,1)[0];event.run();
        }
        fx.update(dt,world);
        if(world.dirty.size)view.sync(world);
        controlsUI.update(real,shake);
        shake=shake<.01?0:shake*Math.exp(-dt*11);
        projectLabels();
        if(now>toastUntil)$('toast').hidden=true;
        if(now>hintUntil&&!$('hint').hidden){$('hint').hidden=true;$('help').hidden=!first||charges.length>0;}
        view.render(reduced?0:time);
    }
    requestAnimationFrame(frame);
}
