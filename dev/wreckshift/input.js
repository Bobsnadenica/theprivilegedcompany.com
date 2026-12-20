import * as T from './vendor/three.module.min.js';

const clamp=T.MathUtils.clamp;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function controls(canvas,{camera,renderer},actions){
    const pointers=new Map(),keys=new Set(),focus=new T.Vector3(),raycaster=new T.Raycaster();
    const aim=document.getElementById('aim');
    let yaw,pitch,scale,unit,level,pair,active=false,held=false,repeat=false,gesture=null;
    const center=()=>[innerWidth/2,innerHeight/2];
    function pose(shake=0){
        camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
        camera.position.multiplyScalar(220).add(focus);
        camera.lookAt(focus);
        if(shake){
            camera.translateX((Math.random()-.5)*shake*2);
            camera.translateY((Math.random()-.5)*shake*2);
        }
        camera.updateMatrixWorld();
    }
    function project(){
        const w=innerWidth,h=innerHeight;
        const compact=h<=560,mobile=w<=640;
        const top=compact?43:mobile?125:72;
        const bottom=compact?71:mobile?143:Math.min(159,132+w*.017);
        unit=Math.max(.65,Math.min(w/(mobile?91:98),Math.max(145,h-top-bottom)/(level===2?66:62)))*scale;
        camera.left=-w/(2*unit);camera.right=-camera.left;
        camera.top=(h+top-bottom)/(2*unit);camera.bottom=camera.top-h/unit;
        camera.updateProjectionMatrix();active=true;
    }
    function resize(){
        const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2950000/(innerWidth*innerHeight)));
        renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);project();
    }
    function reset(i){
        level=i;scale=1;yaw=Math.atan(.5);pitch=Math.atan(.64/Math.sqrt(1.25));
        focus.set(0,i===2?14.5:12.5,0);
        resize();pose();
    }
    function pan(dx,dy){
        const move=new T.Vector3(-dx/unit,dy/unit,0).applyQuaternion(camera.quaternion);
        focus.add(move);focus.clamp(new T.Vector3(-48,-4,-48),new T.Vector3(48,50,48));
        pose();active=true;
    }
    function zoom(factor,x=innerWidth/2,y=innerHeight/2){
        const before=scale;
        scale=clamp(scale*factor,.65,4.7);
        project();
        const multiplier=(1-scale/before);
        pan((x-innerWidth/2)*multiplier,(y-innerHeight/2)*multiplier);
    }
    function orbit(dx,dy){
        yaw-=dx*.007;pitch=clamp(pitch+dy*.006,.16,1.48);
        active=true;pose();
    }
    function ray(x,y){
        raycaster.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
        return raycaster.ray;
    }
    function stop(){
        keys.clear();pointers.clear();gesture=pair=null;
        held=repeat=false;aim.hidden=true;
    }
    function pinch(){
        const [a,b]=pointers.values();
        return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:distance(a,b)};
    }
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{
        if(actions.paused())return;
        e.preventDefault();aim.hidden=true;
        if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
        canvas.setPointerCapture(e.pointerId);
        const p={x:e.clientX,y:e.clientY};
        pointers.set(e.pointerId,p);
        repeat=false;
        if(pointers.size===1){
            gesture={...p,first:p,at:performance.now(),pan:e.button===2||e.button===1||e.shiftKey,moved:false};
        }else{
            gesture=null;
            pair=pinch();
        }
    });
    canvas.addEventListener('pointermove',e=>{
        if(!pointers.has(e.pointerId))return;
        const p={x:e.clientX,y:e.clientY};
        pointers.set(e.pointerId,p);
        if(pointers.size>=2){
            const next=pinch();
            if(pair&&pair.d>3){zoom(next.d/pair.d,next.x,next.y);pan(next.x-pair.x,next.y-pair.y);}
            pair=next;return;
        }
        if(!gesture)return;
        if(!gesture.moved&&distance(p,gesture.first)<5)return;
        const dx=p.x-gesture.x,dy=p.y-gesture.y;
        gesture.x=p.x;gesture.y=p.y;gesture.moved=true;
        if(repeat)return;
        if(gesture.pan)pan(dx,dy);else orbit(dx,dy);
    });
    canvas.addEventListener('pointerup',e=>{
        if(!pointers.has(e.pointerId))return;
        pointers.delete(e.pointerId);
        if(gesture&&!gesture.pan&&!gesture.moved&&!repeat)actions.fire(e.clientX,e.clientY);
        gesture=pair=null;repeat=false;
    });
    canvas.addEventListener('pointercancel',stop);
    canvas.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))stop();});
    canvas.addEventListener('wheel',e=>{
        e.preventDefault();
        zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-180,180)*.00165),e.clientX,e.clientY);
    },{passive:false});
    window.addEventListener('resize',resize);
    window.addEventListener('blur',stop);
    document.addEventListener('visibilitychange',stop);
    window.addEventListener('keyup',e=>{
        keys.delete(e.code);if(e.code==='Space')held=false;
    });
    window.addEventListener('keydown',e=>{
        if(e.metaKey||e.altKey||e.ctrlKey||actions.paused())return;
        if(e.target.closest?.('button,a')&&(e.code==='Space'||e.code==='Enter'))return;
        if(e.code==='Space')e.preventDefault();
        actions.unlock();
        if(e.code.startsWith('Arrow')){
            keys.add(e.code);aim.hidden=false;e.preventDefault();return;
        }
        if(e.repeat)return;
        if(/^Digit[1-5]$/.test(e.code)){
            canvas.focus({preventScroll:true});
            aim.hidden=false;actions.select(Number(e.code.slice(-1))-1);
        }
        else switch(e.code){
            case 'Space':aim.hidden=false;held=true;actions.fire(...center());break;
            case 'KeyE':actions.detonate();break;
            case 'KeyM':actions.mute();break;
            case 'KeyQ':actions.speed();break;
            case 'KeyF':reset(level);break;
            case 'KeyR':actions.reset();break;
            case 'Minus':zoom(.8);break;
            case 'Equal':zoom(1.25);break;
            case 'Escape':case 'KeyP':actions.menu();break;
            default:return;
        }
        e.preventDefault();
    });
    function update(dt,shake){
        active=false;
        if(keys.size){
            const x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
            const y=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
            orbit(x*dt*210,y*dt*185);
        }
        if(actions.rapid()){
            if(gesture&&!gesture.pan&&!gesture.moved&&performance.now()-gesture.at>145)repeat=true;
            if(repeat&&gesture)actions.fire(gesture.x,gesture.y);
            if(held)actions.fire(...center());
        }
        pose(shake);
    }
    return {get active(){return active||!!gesture||held||!!keys.size;},stop,reset,update,ray,zoom};
}
