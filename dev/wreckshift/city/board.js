import {Vector3} from '../vendor/three.module.min.js';
import {jobs,unlocked,contract} from './career.js';

const get=id=>document.getElementById(id);
const copy={
    en:{
        names:['Downtown','Portside','Grand Avenue','Crown Heights'],
        tasks:['Bring down ORBIT and DELI','Drop all three dock cranes','Topple HOTEL, NORTH and TIDE','Topple APEX, AXIS and VECTOR'],
        rewards:['10 remote charges','Faster reloads','Heavy rockets','Twin rockets'],
        goals:['Storefronts','Dock cranes','Landmarks','Skyscrapers'],
        map:'Districts',career:'Contracts',free:'Free play',locked:'Locked',back:'Back',
        next:'Next district',complete:'Contract complete',all:'All districts cleared',star:'Star earned',
        earn:'Unlock',save:'Progress saves in this browser.',temporary:'Storage unavailable. Progress may only last this session.',
        stars:'One star for the job. A second for extra damage. Three for 100%.',
        crane:'Crane',meter:'m',damage:'damage',
        rank:['Rookie','Operator','Specialist','Foreman','Demolition ace'],
        bonus:'Bonus',restart:'Changing districts rebuilds the city.'
    },
    bg:{
        names:['Център','Пристанище','Големият булевард','Върховете'],
        tasks:['Събори ORBIT и DELI','Събори трите пристанищни крана','Събори HOTEL, NORTH и TIDE','Събори APEX, AXIS и VECTOR'],
        rewards:['10 заряда','По-бързо презареждане','Тежки ракети','Двойни ракети'],
        goals:['Магазини','Кранове','Забележителности','Небостъргачи'],
        map:'Квартали',career:'Мисии',free:'Свободна игра',locked:'Заключено',back:'Назад',
        next:'Следващ квартал',complete:'Мисията е изпълнена',all:'Всички квартали са завършени',star:'Нова звезда',
        earn:'Награда',save:'Напредъкът се запазва в този браузър.',temporary:'Браузърът не може да запази напредъка за следващото посещение.',
        stars:'Една звезда за мисия, две за допълнителни щети и три за 100%.',
        crane:'Кран',meter:'м',damage:'щети',
        rank:['Новак','Оператор','Специалист','Бригадир','Майстор на разрушенията'],
        bonus:'Бонус',restart:'При смяна на квартала градът се строи наново.'
    }
};
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);

export function board(run,city){
    const {level}=run,mission=contract(run,city);
    const pin=new Vector3(),projected=new Vector3();
    let text,latest,free=run.free,lastCount=-1,lastCranes=-1,notice,active=false;
    const plans=get('plans'),list=get('districtList');
    function task(i){
        const q=jobs[i].quota;
        return text.tasks[i]+(q?' · '+q+'% '+text.damage:'');
    }
    function choose(i){
        const url=new URL(location.href);
        url.searchParams.set('district',i+1);
        if(free)url.searchParams.set('mode','free');else url.searchParams.delete('mode');
        history.replaceState({wreckshift:run.stars},'',url);
        location.reload();
    }
    function drawMap(){
        const total=run.stars.reduce((sum,n)=>sum+n,0);
        const rank=run.stars.filter(Boolean).length;
        get('rank').textContent=text.rank[rank]+'   ·   ★ '+total+' / 12';
        get('mapHelp').textContent=(free?text.restart:text.stars)+' '+(run.temporary?text.temporary:text.save);
        list.replaceChildren();
        get('jobs').setAttribute('aria-pressed',!free);
        get('free').setAttribute('aria-pressed',free);
        jobs.forEach((job,i)=>{
            const b=document.createElement('button');
            b.disabled=i>unlocked(run.stars);
            b.className='level';
            if(i===level&&free===run.free)b.setAttribute('aria-current','true');
            b.innerHTML='<img alt=""><span class="place"><strong></strong><span></span><small></small></span><b></b>';
            b.firstChild.src='city/district-'+i+'.jpg';
            b.querySelector('strong').textContent='0'+(i+1)+'   '+text.names[i];
            b.querySelector('.place span').textContent=free&&!b.disabled?text.free:task(i);
            b.querySelector('small').textContent=b.disabled?text.locked+' · '+text.names[i-1]+' ★':
                (run.stars[i]?'✓ ':text.earn+' · ')+text.rewards[i];
            b.lastChild.textContent=b.disabled?'—':stars(run.stars[i]);
            b.onclick=()=>choose(i);
            if(i===level&&free===run.free&&active)b.onclick=()=>get('resume').click();
            list.append(b);
        });
    }
    function map(open){
        get('menu').setAttribute('aria-labelledby',open?'mapTitle':'paused');
        plans.hidden=!open;get('settingsPanel').hidden=open;
        get('menu').classList.toggle('mapOpen',open);
        if(open){free=run.free;drawMap();}
        get('menu').scrollTop=0;
        if(get('menu').open)get(open?'back':'resume').focus({preventScroll:true});
    }
    get('jobs').onclick=()=>{free=false;drawMap();};
    get('free').onclick=()=>{free=true;drawMap();};
    get('back').onclick=()=>map(false);
    function localize(lang){
        text=copy[lang];
        for(const node of document.querySelectorAll('[data-board]'))node.textContent=text[node.dataset.board];
        get('district').textContent='0'+(level+1)+'  /  '+text.names[level];
        get('goal').textContent=run.free?text.free:task(level);
        get('objective').title=text.map+' (L)';
        get('districts').title=text.map+' (L)';
        get('rank').textContent='';
        lastCount=-1;
    }
    function pinTarget(camera){
        const marker=get('marker');
        marker.hidden=true;
        if(!active||!latest.left.length||run.free)return;
        // Guide the player to the nearest surviving pier on a marked building.
        let nearest=Infinity,building;
        for(const s of latest.left){
            const floor=s.floors.find(f=>f.columns.some(c=>!c.gone));
            if(!floor)continue;
            for(const b of floor.columns){
                if(b.gone)continue;
                const y=b.y-b.h/2+1.3;
                const d=(b.x-camera.position.x)**2+(b.z-camera.position.z)**2+(y-camera.position.y)**2;
                if(d<nearest){nearest=d;building=s;pin.set(b.x,y,b.z);}
            }
        }
        if(!building)return;
        projected.copy(pin).project(camera);
        const distance=Math.round(Math.sqrt(nearest));
        const label=(building.name||text.crane)+' · '+distance+' '+text.meter;
        const x=projected.x,y=projected.y;
        const front=projected.z<=1&&projected.z>=-1;
        const show=front&&Math.abs(x)<.94&&Math.abs(y)<.78;
        const arrow=show?'':(x*(front?1:-1)<0?'  ◀':'  ▶');
        const line=label+arrow;
        if(get('pointer').textContent!==line)get('pointer').textContent=line;
        if(!show||nearest<4||x*x+y*y<.008)return;
        marker.hidden=false;
        marker.style.transform='translate('+((1+x)*innerWidth/2-8)+'px,'+((1-y)*innerHeight/2-8)+'px) rotate(45deg)';
    }
    function update(sim,camera){
        let improved=false;
        if(run.free)return false;
        const cranes=level===1?mission.targets.filter(s=>s.fallen).length:0;
        if(lastCount!==sim.damage||cranes!==lastCranes){
            lastCount=sim.damage;lastCranes=cranes;
            latest=mission.update(sim.percentage);
            const {left,earned,reward}=latest;
            const count=mission.targets.length;
            const metric=text.goals[level]+'  '+(count-left.length)+'/'+count;
            const bonus=earned===1?mission.job.extra:100;
            get('goal').textContent=!active?task(level):earned?stars(earned)+'   '+(earned<3?text.bonus+' '+bonus+'%':text.complete):
                metric+(mission.job.quota?'  ·  '+mission.job.quota+'% '+text.damage:'');
            get('objective').classList.toggle('won',earned>0);
            if(!left.length)get('pointer').textContent=earned?(level<3?text.next:text.map):text.damage+' '+Math.floor(sim.percentage)+'%';
            improved=latest.improved;
            if(improved){
                const win=get('win');
                get('next').textContent=(document.body.classList.contains('touch')?'':'[L] ')+(level===3?text.map:text.next);
                get('success').textContent=earned>1?text.star:level===3?text.all:text.complete;
                get('reward').textContent=reward?'✓ '+text.rewards[level]:stars(earned);
                win.hidden=false;
                clearTimeout(notice);
                notice=setTimeout(()=>win.hidden=true,4200);
                if(run.temporary)history.replaceState({wreckshift:run.stars},'',location.href);
            }
        }
        pinTarget(camera);
        return improved;
    }
    return {map,localize,update,begin(){active=true;lastCount=-1;}};
}
