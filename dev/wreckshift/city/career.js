export const jobs=[
    {names:['ORBIT','DELI'],quota:0,extra:25},
    {cranes:true,quota:0,extra:35},
    {names:['HOTEL','NORTH','TIDE'],quota:30,extra:55},
    {names:['APEX','AXIS','VECTOR'],quota:60,extra:80}
];
const key='wreckshift.career.1';
export function readStars(){
    function from(store){
        try{return JSON.parse(globalThis[store].getItem(key));}catch{return null;}
    }
    const saves=[from('localStorage'),from('sessionStorage'),globalThis.history?.state?.wreckshift];
    return jobs.map((_,i)=>Math.max(0,...saves.map(s=>{
        const n=s?.[i];return Number.isInteger(n)&&n>=0&&n<=3?n:0;
    })));
}
function save(stars){
    for(const store of ['localStorage','sessionStorage']){
        try{
            globalThis[store].setItem(key,JSON.stringify(stars));
            return store==='localStorage';
        }catch{}
    }
    return false;
}
export function unlocked(stars){
    const first=stars.findIndex(n=>!n);
    return first===-1?jobs.length-1:first;
}
export function career(query,stars=readStars()){
    const requested=Number(query.get('district'))-1,latest=unlocked(stars);
    const level=Number.isInteger(requested)&&requested>=0&&requested<=latest?requested:latest;
    return {level,stars,free:query.get('mode')==='free',temporary:false};
}

export function contract(run,city){
    const job=jobs[run.level];
    const targets=city.structures.filter(s=>job.cranes?s.crane:job.names.includes(s.name));
    // Removing only the penthouse doesn't count as clearing the address.
    const standing=s=>s.crane?!s.fallen:!(s.lost>=s.parts.length*.9);
    let earned=0;
    function update(percent){
        const left=targets.filter(standing);
        const complete=targets.length>0&&left.length===0&&percent>=job.quota;
        const rank=complete&&!run.free?1+Number(percent>=job.extra)+Number(percent>=100):0;
        const previous=earned;
        earned=Math.max(earned,rank);
        const reward=rank>0&&!run.stars[run.level];
        if(rank>run.stars[run.level]){
            const known=readStars();
            run.stars=known.map((n,i)=>Math.max(n,run.stars[i]));
            run.stars[run.level]=Math.max(run.stars[run.level],rank);
            run.temporary=!save(run.stars);
        }
        return {left,earned,reward,improved:earned>previous};
    }
    return {job,targets,update};
}
