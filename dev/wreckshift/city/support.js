// Build the contact graph only when a building is first hit. A short gap
// allowance connects recessed signs, glazing and their frames.
function connect(s){
    const sorted=s.parts.slice().sort((a,b)=>(a.y-a.h*.5)-(b.y-b.h*.5));
    const gap=.145;
    for(const a of sorted)a.neighbors=[];
    for(let i=0;i<sorted.length;i++){
        const a=sorted[i],top=a.y+a.h*.5+gap;
        for(let j=i+1;j<sorted.length;j++){
            const b=sorted[j];
            if(b.y-b.h*.5>top)break;
            if(Math.abs(a.x-b.x)>(a.w+b.w)*.5+gap||Math.abs(a.z-b.z)>(a.d+b.d)*.5+gap)continue;
            a.neighbors.push(b);
            b.neighbors.push(a);
        }
    }
    s.anchors=sorted.filter(b=>b.y-b.h*.5<.19);
    s.revision=0;
}

export function detach(s,hasGround,drop){
    if(!s.anchors)connect(s);
    const stamp=++s.revision,open=[];
    for(const b of s.anchors){
        if(!b.gone&&hasGround(b)){b.stamp=stamp;open.push(b);}
    }
    for(let i=0;i<open.length;i++){
        for(const b of open[i].neighbors){
            if(b.gone||b.stamp===stamp)continue;
            b.stamp=stamp;open.push(b);
        }
    }
    for(const b of s.parts)if(!b.gone&&b.stamp!==stamp)drop(b);
}
