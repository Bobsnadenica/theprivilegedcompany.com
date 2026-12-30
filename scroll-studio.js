import {createField,fieldLayout} from './studio-field.js?v=booking1';
import {createTourScore} from './studio-sound.js?v=mesh3';
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
const sheetFrames=12, lastFrame=143;

// The final chapter gets its own stopping point before the pinned stage releases.
export function exitBlend(distance, height) {
    const fraction = clamp(distance / Math.max(1, height * .72), 0, 1);
    return fraction * fraction * (3 - 2 * fraction);
}

// Cap backing pixels as well as device density on large and high-DPI screens.
export function fieldPixelRatio(width,height,density,webgl) {
    const pixelBudget=width<760?480000:1650000;
    return Math.min(density,webgl?1.5:1,Math.sqrt(pixelBudget/(width*height)));
}

// Pairs straddling a sheet boundary use the same interpolation as adjacent frames on one sheet.
export function sampledFrames(progress) {
    const position=clamp(progress/3,0,1)*lastFrame;
    const left=Math.floor(position);
    return {left,right:Math.min(lastFrame,left+1),blend:position-left};
}
// Button widths change with the language. Cache their centres on resize,
// then interpolate between them without a layout read on every scroll frame.
export function chapterMarker(centres, progress) {
    const position=clamp(progress,0,centres.length-1);
    const start=Math.floor(position), end=Math.ceil(position);
    return centres[start]+(centres[end]-centres[start])*(position-start);
}

// A direct chapter jump should only announce its endpoints. Native scrolling
// still drives every frame of the sculpture, including the intervening shapes.
export function visibleChapter(progress, jump) {
    if (!jump) return Math.round(progress);
    return Math.abs(progress-jump.to) <= Math.abs(progress-jump.from) ? jump.to : jump.from;
}

function framePlayer(canvas,refresh) {
    const ctx=canvas.getContext('2d');
    if(!ctx) return null;
    const cache=new Map();
    function sheet(format,index) {
        const url='/assets/field/'+format+'-'+index+'.webp?v=booking1';
        if(!cache.has(url)) {
            const image=new Image();
            image.onload=refresh;image.src=url;cache.set(url,image);
            if(cache.size>4)cache.delete(cache.keys().next().value);
        }
        return cache.get(url);
    }
    return (progress,time,x,y,dpr,departure,layout)=>{
        const format=layout.wide?'wide':'tall';
        const {left,right,blend}=sampledFrames(progress);
        function draw(frame,alpha){
            const img=sheet(format,Math.floor(frame/sheetFrames));
            if(!img.complete || !img.naturalWidth)return false;
            const w=img.naturalWidth/4,h=img.naturalHeight/3,slot=frame%sheetFrames;
            // The sculpture occupies the middle band of each sheet. Extend only
            // the landscape at the edges on tablets so the lettering stays clear.
            const width=canvas.width,height=canvas.height,sx=slot%4*w,sy=Math.floor(slot/4)*h;
            const scale=Math.min(width/w,height/h*(layout.wide?1.5:1.25));
            const dw=Math.round(w*scale),dh=Math.round(h*scale);
            const left=Math.round((width-dw)/2),top=Math.round((height-dh)*(layout.wide ? .5 : .36));
            ctx.globalAlpha=alpha;
            if(dw<width){
                const edge=Math.round(w*.05), margin=left+Math.round(edge*scale);
                ctx.drawImage(img,sx,sy,edge,h,0,top,margin,dh);
                ctx.drawImage(img,sx+edge,sy,w-2*edge,h,margin,top,width-2*margin,dh);
                ctx.drawImage(img,sx+w-edge,sy,edge,h,width-margin,top,margin,dh);
            }else if(dh<height){
                const edge=Math.round(h*.1), margin=top+Math.round(edge*scale);
                const end=top+dh-Math.round(edge*scale);
                ctx.drawImage(img,sx,sy,w,edge,0,0,width,margin);
                ctx.drawImage(img,sx,sy+edge,w,h-2*edge,0,margin,width,end-margin);
                ctx.drawImage(img,sx,sy+h-edge,w,edge,0,end,width,height-end);
            }else{
                ctx.drawImage(img,sx,sy,w,h,left,top,dw,dh);
            }
            return true;
        }
        const ready=draw(left,1);
        if(blend)draw(right,ready?blend:1);
        if(left%12>=8 && left<132)sheet(format,Math.floor(left/12)+1);
        ctx.globalAlpha=1;
    };
}

export function initScrollStudio() {
    const tour=document.getElementById('mesh-tour');
    if(!tour)return;
    const stage=tour.querySelector('.mesh-stage'), surface=tour.querySelector('.mesh-surface');
    const scenes=[...tour.querySelectorAll('.mesh-scene')],controls=tour.querySelector('.mesh-controls');
    const index=controls.querySelector('.mesh-index');
    const buttons=[...index.querySelectorAll('button')];
    let centres=[], jump=null;
    function measureIndex(){
        if(!live)return;
        centres=buttons.map(button=>button.offsetLeft+button.offsetWidth/2);
        index.style.setProperty('--marker',chapterMarker(centres,progress)+'px');
    }
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let canvas,draw,live=false,visible=false,pending=0,previous=0,elapsed=0,progress=0,target=0,dirty=true,hasDrawn=false;
    let x=0,y=0,px=0,py=0,webgl=false,top=0,travel=1,active=-1;
    let layout, height=1, pixelRatio=1, targetBlend=0, blend=0, appliedBlend=-1, starfieldPaused;
    function syncStarfield() {
        const pause = live && visible && blend === 0;
        if (pause === starfieldPaused) return;
        starfieldPaused = pause;
        document.dispatchEvent(new CustomEvent('tourvisibility', {detail:pause}));
    }
    const audioButton=controls.querySelector('.mesh-audio');
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio)audioButton.hidden=true;
    let score=null;
    function silence(){
        score?.close();
        score=null;
        audioButton.setAttribute('aria-pressed','false');
    }
    audioButton.onclick=async()=>{
        if(score)return silence();
        let playback;
        try {
            const context=new Audio({latencyHint:'playback'});
            playback=createTourScore(context);score=playback;
            await context.resume();
            if(score!==playback)return;
            playback.setDeparture(blend);
            playback.setChapter(Math.round(progress));
            audioButton.setAttribute('aria-pressed','true');
        } catch {if(score===playback)silence();}
    };
    function schedule(){if(live && visible && !document.hidden && !pending)pending=requestAnimationFrame(tick);}
    function refresh(){dirty=true;schedule();}
    function makeRenderer(useGL) {
        canvas=document.createElement('canvas');
        surface.replaceChildren(canvas);draw=null;
        if(useGL){try{draw=createField(canvas,innerWidth<760);}catch{/* Use the prerendered scene. */}}
        webgl=Boolean(draw);
        if(!draw){canvas=document.createElement('canvas');surface.replaceChildren(canvas);draw=framePlayer(canvas,refresh);}
        else canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();makeRenderer(false);resize();},{once:true});
        tour.dataset.renderer=webgl?'live':'sequence';
    }
    function scroll(){
        const distance=scrollY-top;
        target=clamp(distance/travel,0,1)*3;
        targetBlend=exitBlend(distance-travel,height);
        schedule();
    }
    function resize(){
        if(!live || !canvas)return;
        const width=stage.clientWidth;
        height=stage.clientHeight;
        if(!width || !height)return;
        layout=fieldLayout(width,height);
        pixelRatio=fieldPixelRatio(width,height,devicePixelRatio||1,webgl);
        const scaledWidth=Math.round(width*pixelRatio), scaledHeight=Math.round(height*pixelRatio);
        if(canvas.width!==scaledWidth || canvas.height!==scaledHeight){
            canvas.width=scaledWidth;canvas.height=scaledHeight;
        }
        top=tour.getBoundingClientRect().top+scrollY;
        travel=Math.max(1,tour.offsetHeight-height*1.72);scroll();refresh();
    }
    function updateChapter(){
        // A touch, wheel or scrollbar can interrupt a native smooth scroll.
        if(progress===target)jump=null;
        const chapter=visibleChapter(progress,jump);
        if(Math.abs(progress-chapter)<.25)score?.setChapter(chapter);
        index.style.setProperty('--marker',chapterMarker(centres,progress)+'px');
        if(chapter!==active || !hasDrawn){
            index.style.setProperty('--chapter-ink',chapter===3?'#b2dfff':chapter===2?'#99f2cd':'#e0f9a4');
        }
        scenes.forEach((scene,i)=>{
            const distance=i-progress;
            // Keep lines at their typeset width, especially near chapter boundaries.
            scene.style.transform='translate3d(0,'+(clamp(distance,-.55,.55)*4)+'svh,0)';
            if(chapter!==active || !hasDrawn){scene.inert=i!==chapter;buttons[i].setAttribute('aria-current',String(i===chapter));}
        });
        active=chapter;hasDrawn=true;
    }
    // Restore the accessible chapter before the router restores keyboard focus.
    // The observer runs later and cannot update inert in time for that focus call.
    tour.addEventListener('tourrestore',()=>{
        if(!live || !canvas)return;
        jump=null;
        resize();
        progress=target;blend=targetBlend;
        updateChapter();
    });
    function tick(now){
        pending=0;if(!live || !visible || document.hidden || document.body.dataset.route!=='home')return;
        const dt=previous?clamp((now-previous)/1000,0,.08):1/60;
        previous=now;elapsed+=dt;
        const before=progress;
        blend+=(targetBlend-blend)*(1-Math.exp(-dt*15));
        if(Math.abs(blend-targetBlend)<.0005)blend=targetBlend;
        syncStarfield();
        progress+= (target-progress)*(1-Math.exp(-dt*15));
        if(Math.abs(target-progress)<.0005)progress=target;
        px+=(x-px)*(1-Math.exp(-dt*7));py+=(y-py)*(1-Math.exp(-dt*7));
        const blendChanged=blend!==appliedBlend;
        if(blendChanged){
            stage.style.setProperty('--field-opacity', String(1-blend));
            stage.classList.toggle('field-cleared', blend>.57);
            score?.setDeparture(blend);
            appliedBlend=blend;
        }
        if(blend<1 && (webgl || dirty || blendChanged || before!==progress))draw?.(progress,elapsed,px,py,pixelRatio,blend,layout);
        dirty=false;
        if(before!==progress || !hasDrawn)updateChapter();
        if((webgl && blend<1) || progress!==target || blend!==targetBlend)schedule();
    }
    function configure(){
        jump=null;
        live=!motion.matches && innerHeight>=580;
        // Set the initial accessible chapter before the first animation frame.
        if(live)scenes.forEach((scene,i)=>{scene.inert=i!==Math.round(progress);});
        tour.classList.toggle('is-live',live);controls.hidden=!live;
        if(live){
            measureIndex();
            if(visible && !canvas)makeRenderer(true);
            hasDrawn=false;resize();progress=target;blend=targetBlend;schedule();
        }else{
            silence();cancelAnimationFrame(pending);pending=0;previous=0;
            scenes.forEach(s=>{s.inert=false;s.style.removeProperty('transform');});
        }
        syncStarfield();
    }
    buttons.forEach((button,i)=>button.addEventListener('click',()=>{
        jump=Math.abs(i-active)>1 ? {from:active,to:i} : null;
        window.scrollTo({top:top+travel*i/3,behavior:'smooth'});
    }));
    stage.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5;}},{passive:true});
    stage.addEventListener('pointerleave',()=>{x=y=0;});
    new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;previous=0;
        if(visible && live){
            if(!canvas)makeRenderer(true);
            resize();progress=target;blend=targetBlend;hasDrawn=false;schedule();
        }
        else{jump=null;silence();cancelAnimationFrame(pending);pending=0;}
        syncStarfield();
    }).observe(stage);
    new ResizeObserver(resize).observe(stage);
    const navObserver=new ResizeObserver(measureIndex);
    buttons.forEach(button=>navObserver.observe(button));
    window.addEventListener('pagehide',silence);
    window.addEventListener('scroll',scroll,{passive:true});
    matchMedia('(min-height:580px)').addEventListener('change',configure);
    document.addEventListener('visibilitychange',()=>{previous=0;if(document.hidden)silence();else refresh();});
    motion.addEventListener('change',configure);configure();
}
