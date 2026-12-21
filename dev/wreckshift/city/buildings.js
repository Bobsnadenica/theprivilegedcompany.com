// North is -Z. Each storey owns its eight perimeter piers and the ceiling above.
const iron = 0x253445, dark = 0x1b2532, trim = 0x465269, ivory = 0xf6e6c6;
const brass = 0xe59a42, limestone = 0xd8c6a9, concrete = 0x979da0, wood = 0xa26242;
const lamp = 0xffe69f, ice = 0xb9f9ff, red = 0xfb3c22, cyan = 0x35d7cc;
const brick = 0x9d4731, white = 0xe8e6de;

// Construction, shop, masonry, secondary finish, sign, evening accent.
// Alternate heights along each axis so the streets have distinct vanishing points.
const district = [
    ['loft',  'PRESS',   0x8e4633, iron,      0x073f50, cyan],
    ['deco',  'NORTH',   0xcfbfa0, dark,      0x193b48, lamp],
    ['tower', 'AXIS',    0x94a2aa, 0x344955,  0x006580, ice],
    ['flats', 'FLORA',   0xb77956, ivory,     0x22654e, lamp],

    ['tower', 'TIDE',    0xbab9ad, 0x374150,  0x076970, cyan],
    ['tower', 'APEX',    0xe4e7e2, 0x274159,  0x10425e, ice],
    ['loft',  'HOTEL',   0xbb6243, limestone, 0x9e2315, red],
    ['deco',  'AMBER',   0xe0c599, 0x345751,  0x136355, lamp],

    ['flats', 'HALL',    0xa45740, white,     0x143756, ice],
    ['loft',  'DELI',    0xb45130, 0xf4d9af,  0xa92118, lamp],
    ['deco',  'ORBIT',   0xf5dfb6, 0x206070,  0x06606f, lamp],
    ['tower', 'VECTOR',  0xa69f9b, 0x433945,  0x782d46, 0xff9473],

    ['deco',  'UNION',   0xc3b492, 0x4f4240,  0x8c362a, lamp],
    ['loft',  'WORKS',   brick,    iron,      0x8e3218, lamp],
    ['flats', 'CAFE',    0xb8805d, 0xffe0b0,  0x972d26, lamp],
    ['flats', 'ARCADE',  0x778481, 0xe3e1d4,  0x26505b, cyan]
];

// Each city has a different skyline, while shop locations remain familiar.
// L = brick loft, D = stepped stone, T = glass curtain wall, F = apartments.
const plans = [
    {heights:[5,10,16,5, 8,21,6,6, 8,5,7,18, 8,5,6,11]},
    {heights:[7,10,17,5, 8,8,19,6, 6,6,6,14, 10,4,8,11],styles:'LLTFLDTLFLFTLLLT'},
    {heights:[7,20,11,6, 18,11,24,7, 8,9,13,16, 8,5,6,9],styles:'FDTDDDDDFDDDDLLD'},
    {heights:[8,14,25,7, 10,32,12,10, 11,9,16,22, 6,4,6,8],styles:'DTTFTTTFTDTTTLFT'}
];
const styles={L:'loft',D:'deco',T:'tower',F:'flats'};
const portBrick=[0x963c2b,0x964f35,0xc9794a,0x762e24];
const stonework=[0xe4c598,0xf4debc,0xc5ac87,0x82766c];
const metals=[0xbec5ce,0x778698,0x39435d,0xdbc0b5];
const accents=[0x52fff0,0x61ceff,0xff5564,0xffb13e];

export function buildings(build,level=0) {
    const plan=plans[level];
    district.forEach(([original,name,stone,edge,paint,neon],i)=>{
        const x=(i%4)*32-48,z=Math.floor(i/4)*32-48;
        const count=plan.heights[i];
        const style=plan.styles?styles[plan.styles[i]]:original;
        const phase=(i+(i>>2)*3)%4;
        if(level===1){
            stone=style==='loft'?portBrick[phase]:[0x317177,0xb5c6c7,0x538aa2,0xd39867][phase];
            edge=phase===1?0x254652:iron;
            paint=phase%2?0xa0391f:0x124b59;
            neon=phase===3?cyan:0xff9743;
        }else if(level===2){
            stone=stonework[phase];
            edge=phase===1?0x583128:0x23403e;
            paint=phase===1?0x82341e:0x10514d;
            neon=0xffd671;
        }else if(level===3){
            stone=metals[phase];
            edge=phase%2?0x142636:0x242840;
            paint=phase%2?0x083652:0x1a2537;
            neon=accents[phase];
        }
        const site={cx:x,cz:z,id:i,level,count,style,name,stone,edge,paint,neon};
        const structure=build(x,z,block=>building(site,block));
        if(structure)Object.assign(structure,{name,storeys:count,height:1.30+count*3.5});
    });
}

function building({cx,cz,id,level,count,style,name,stone,edge,paint,neon},block) {
    const loft = style === 'loft', deco = style === 'deco', tower = style === 'tower';
    const masonry = loft || style==='flats' ? 'brick' : 'concrete';
    const side = cx < 0 ? 1 : 3;
    const front = cz < 32 ? 0 : 2;
    const port=level===1, gilded=level===2, financial=level===3;
    const windows = financial?[0x224471,0x4a6684,0x21395b,0x246e8d]
        : port?[0x223e4d,0x274758,0x376077,0x3e5770]
        : tower ? [0x36738e,0x5698b2,0x477f96,0x24526d]
        : deco ? [0x265a65,0x38727b,0x337481,0x204653]
        : [0x365466,0x263e50,0x4a7483,0x1c3744];
    let floor = 0, base = .16, span = 8, height = 4.64;
    function box(x,y,z,w,h,d,c,mat='metal',role='trim',label) {
        block(cx+x,base+y,cz+z,w,h,d,c,mat,floor,role,label);
    }

    // Local u points right as viewed from the pavement; depth points out.
    // Using the same bay coordinates on opposing streets keeps openings lined up.
    function facade(face) {
        const nx = [0,1,0,-1][face], nz = [1,0,-1,0][face];
        const storefront = face===side || face===front;
        const wall = (u,y,depth,w,h,d,c,m='metal',role='trim',label) =>
            box((span+depth)*nx + u*nz,y,(span+depth)*nz - u*nx,
                nx ? d : w,h,nx ? w : d,c,m,role,label);

        // The distant storeys use wider curtain-wall panels. Every pane, fin,
        // spandrel and slab is still a separate breakable collider.
        if(floor>=3){
            const width=span-.68;
            const key=face*7+id*13+floor*19;
            const mechanical=tower && floor%7===5;
            const belt=mechanical || (deco && floor%5===4);
            for(const sign of [-1,1]){
                const u=sign*span*.5;
                const sill=loft?1.15:deco?.93:tower?.52:.87;
                const lit=(key+sign*7)%17===1;
                wall(u,sill*.5,0,width,sill,.32,tower||deco?edge:stone,masonry,'wall');
                if(mechanical){
                    wall(u,1.86,-.05,width,2.68,.22,dark,'metal','wall');
                    for(let n=0;n<4;n++)wall(u,.95+n*.61,.13,width,.16,.19,trim);
                }else{
                    const tint=windows[(key+(sign+1)/2)%4];
                    wall(u,(3.2+sill)*.5,-.09,width,3.2-sill,.15,lit?0xffce8a:tint,lit?'light':'glass','window');
                    const color=deco?brass:loft?iron:financial?edge:stone;
                    wall(u,1.6,.03,loft?.46:.2,3.2,.31,color,loft?'brick':'metal','wall');
                    if(loft||deco)wall(u,2.62,.08,width,.12,.17,color);
                }
                if(deco||tower){
                    // Vertical fluting reads continuously across the podium.
                    wall(sign*span,1.75,.41,.38,3.5,.24,deco?brass:stone);
                }else if(!loft && face===front && sign===(floor%2?1:-1)){
                    wall(u,.07,.63,width,.19,1.52,edge,'concrete');
                    wall(u,.59,1.3,width,.95,.1,0x527582,'glass','window');
                    wall(u,1.11,1.3,width,.09,.16,edge);
                }
            }
            if(tower||deco)wall(0,1.75,.42,.18,3.5,.2,neon,'light');
            if(belt||loft||financial){
                wall(0,3.29,.19,2*span+.5,.24,.63,loft?edge:deco?brass:stone);
                if(belt||financial)wall(0,3.3,.52,2*span+.36,.1,.04,neon,'light');
            }
            if(floor===count-1&&storefront){
                wall(0,1.7,.58,span*1.27,2.3,.40,paint,'sign','trim',name);
                wall(0,.52,.62,span*1.35,.14,.46,neon,'light');
            }
            return;
        }

        for(let bay=0;bay<4;bay++){
            const u=(bay-1.5)*span/2;
            const key=(id*31+face*17+bay*13+floor*7);
            const tint=windows[(key+(key>>3))%4];
            const w=span/2-.38;
            if(floor===0) {
                // A glass transom over a real opening on both high streets.
                // On the eastern kerb the loading crates sit in front of bay 1.
                const entrance=storefront && bay===(face===front?2:cx<0?3:1);
                const frame=loft?iron:deco?edge:trim;
                wall(u,3.8,0,w,1.08,.44,stone,masonry,'wall');
                wall(u,2.88,-.08,w,.68,.14,tint,'glass','window');
                wall(u,2.52,.04,w,.12,.28,frame);
                if(entrance) {
                    for(const k of [-1,1]){
                        wall(u+k*(w/4+.48),1.23,-.08,w/2-.96,2.46,.13,tint,'glass','window');
                        wall(u+k*.98,1.23,.02,.1,2.46,.32,frame);
                    }
                    wall(u,2.35,.03,2,.08,.28,neon,'light');
                    wall(u,.02,-.52,1.95,.04,1.02,iron);
                } else {
                    wall(u,.23,0,w,.46,.44,edge,'concrete','wall');
                    wall(u,1.46,-.08,w,2,.15,tint,'glass','window');
                    wall(u,1.46,.03,.095,2,.24,frame);
                    wall(u,.48,.06,w,.09,.5,frame);
                }
                if(port && storefront){
                    wall(u,3.08,.7,span*.5,.21,1.31,iron);
                    wall(u,2.94,1.31,span*.5,.22,.11,brass);
                    for(let n=0;n<4;n++)wall(u+(n-1.5),2.93,1.38,.49,.21,.03,dark);
                    wall(u,2.9,.75,1.7,.18,.19,lamp,'light');
                } else if(loft && storefront){
                    // Canvas valance, alternating stitched strips, scalloped edge.
                    for(let stripe=0;stripe<6;stripe++){
                        const fabric=stripe%2===0 ? paint : ivory;
                        const a=u+(stripe-2.5)*span/12;
                        wall(a,3.05,.72,span/12,.13,1.28,fabric,'wood');
                        wall(a,2.85,1.3,span/12,.29,.12,fabric,'wood');
                    }
                } else if(storefront){
                    wall(u,3.06,.76,span/2,.21,1.35,frame);
                    wall(u,3.065,1.445,span/2,.09,.04,neon,'light');
                    wall(u,2.948,.95,1.7,.03,.11,lamp,'light');
                    if(gilded){
                        wall(u,2.95,1.48,span*.5,.14,.19,brass);
                        for(let i=0;i<5;i++)wall(u+(i-2)*.75,2.84,1.45,.12,.15,.12,lamp,'light');
                    }
                }
                if(!storefront && bay===1){
                    wall(u,1.43,.12,w,2.2,.22,concrete,'metal','wall');
                    for(let h=.58;h<2.4;h+=.28)wall(u,h,.25,w-.16,.075,.09,trim);
                }
            }else if(loft){
                wall(u,.44,0,w,.88,.44,stone,masonry,'wall');
                wall(u,2.88,0,w,.64,.44,stone,masonry,'wall');
                wall(u,1.72,-.09,w,1.68,.16,tint,'glass','window');
                wall(u,.83,.08,w+.07,.14,.56,edge,'concrete');
                wall(u,2.61,.045,w+.05,.18,.5,edge,'concrete');
                wall(u,1.72,.035,.075,1.68,.18,iron);
                wall(u,2.14,.04,w,.075,.19,iron);
                if(key%5===1) {
                    // Wall-mounted AC unit and intake grille.
                    wall(u+.7,1.01,.36,.91,.49,.59,0xada89e);
                    wall(u+.7,1.01,.67,.67,.31,.05,trim);
                }
            }else if(deco) {
                wall(u,.45,-.04,w,.9,.27,edge,'metal','wall');
                wall(u,2.05,-.13,w,2.3,.16,tint,'glass','window');
                wall(u,2.05,.0,.13,2.3,.19,brass);
                wall(u,.91,.0,w,.1,.33,brass);
                wall(u,2.73,.0,w,.08,.19,iron);
                if(bay===1 || bay===2)wall(u,.47,.115,w-.35,.38,.07,dark);
            }else if(tower){
                // Curtain wall with coloured spandrels, metal mullions and
                // occasional illuminated offices behind the reflective panels.
                wall(u,.37,-.08,w,.74,.28,edge,'metal','wall');
                for(const k of [-1,1]){
                    const on=key%11===1 && k===1;
                    wall(u+k*w*.25,1.97,-.12,w*.5,2.46,.12,
                        on?0xffcc88:k===1?tint:windows[key%4],on?'light':'glass','window');
                }
                wall(u,1.97,-.015,.085,2.46,.16,edge);
                wall(u,.74,.015,w,.06,.22,stone);
            }else {
                wall(u,.37,0,w,.74,.44,stone,masonry,'wall');
                wall(u,2.91,0,w,.58,.44,stone,masonry,'wall');
                wall(u,1.68,-.08,w,1.88,.18,tint,'glass','window');
                wall(u-.46,1.68,.04,.12,1.88,.2,edge);
                if(bay===((floor+face)%2?1:2) || bay===0){
                    wall(u,.12,.66,w+.3,.24,1.42,edge,'concrete');
                    wall(u,.68,1.27,w+.16,.91,.12,0x57747d,'glass','window');
                    wall(u,1.17,1.27,w+.22,.1,.16,iron);
                    for(const k of [-1,1])wall(u+k*w*.5,.68,1.27,.09,.91,.12,iron);
                    if(key%3) {
                        wall(u+.67,.45,.82,.86,.48,.52,wood,'wood');
                        wall(u+.67,.86,.82,.77,.45,.48,0x507348,'wood');
                    }
                }
            }
        }

        // Secondary webs are masonry. Only the eight full-depth corner and
        // centre posts below are structural columns.
        for(let k=-1;k<=1;k+=2){
            wall(k*span/2,(height-.3)/2,0,.38,height-.3,.5,
                floor===0 || !tower ? stone : edge, masonry,'wall');
            if(deco || tower)wall(k*span/2,height*.5,.33,.15,height,.28,deco?brass:stone);
        }
        for(const k of [-1,0,1]) {
            if(floor===0){
                wall(k*span,.37,.31,.83,.74,.23,edge,'concrete');
                wall(k*span,3.95,.34,.81,.62,.22,edge,'concrete');
                if(storefront){
                    wall(k*span,2.36,.41,.23,.87,.31,iron);
                    wall(k*span,2.36,.58,.12,.65,.065,lamp,'light');
                }
            } else if(deco || tower) {
                wall(k*span,height*.5,.42,.29,height,.29,deco?brass:stone);
                if(k===0 || floor===count-1)wall(k*span,height*.5,.58,.087,height,.055,neon,'light');
            } else if(loft) {
                wall(k*span,3.04,.32,.79,.32,.26,edge,'concrete');
                wall(k*span,1.63,.32,.26,2.46,.16,stone,'brick');
            }
        }
        if(!floor && storefront){
            // Sign faces are deliberately clear of awnings and pier caps.
            wall(0,3.78,.53,5.23,1.21,.38,iron);
            wall(0,3.78,.75,5,1.04,.13,paint,'sign','trim',name);
            for(const k of [-1,1]) {
                wall(k*5.36,3.54,.48,4.95,.12,.15,neon,'light');
                if(deco)wall(k*5.36,3.92,.48,4.95,.08,.15,brass);
            }
        }
        if(!floor && storefront){
            // Shopfront post boxes, hours plaque, door kick plates and
            // under-canopy lanterns stay attached to the shopfront assembly.
            const entrance=face===front?2:cx<0?3:1;
            const u=(entrance-1.5)*span/2;
            wall(u-1.44,1.56,.061,.55,.69,.14,iron);
            for(let i=0;i<3;i++)wall(u-1.44,1.72-i*.16,.144,.34-i*.054,.044,.035,ivory);
            for(const k of [-1,1]){
                wall(u+k*1.06,1.09,.24,.1,.83,.14,gilded?brass:edge);
                wall(u+k*1.4,.15,.07,.85,.3,.2,edge);
                if(gilded||financial)wall(u+k*1.02,1.26,.15,.067,2.52,.04,neon,'light');
            }
            if(financial||gilded){
                for(const k of [-1,1]){
                    const x=k*6.55;
                    wall(x,3.75,.56,.67,.94,.18,paint);
                    wall(x,3.76,.70,.34,.65,.13,neon,'light');
                    wall(x,3.76,.78,.08,.91,.08,gilded?brass:edge);
                }
            }
        }
        if(floor===1 && face===side && (Math.abs(cx)===16 || loft)){
            // A double-sided blade on brackets above the traffic signal.
            const u=(cx<0?-1:1)*(span-.66);
            const h=name.length*.86+.28, y=1.68+h/2;
            for(const dy of [1.84,2.93])wall(u,dy,.31,.16,.17,.7,iron);
            wall(u,y,.88,.29,h,1.14,iron);
            for(let j=0;j<name.length;j++){
                wall(u,y+((name.length-1)/2-j)*.86,.88,.34,.86,1.03,paint,'sign','trim',name[j]);
            }
            wall(u,y,1.44,.37,h-.24,.08,neon,'light');
            for(const sign of [-1,1])wall(u,y+sign*h*.5,.88,.41,.13,1.24,brass);
        }
        if(floor===1 && face===front && port){
            // Dockside hoist rails and chain above the freight bay.
            wall(-4,2.5,1.34,.4,.43,2.72,edge);
            wall(-4,2.32,2.53,.39,.39,.44,brass);
            wall(-4,1.43,2.53,.085,1.91,.085,iron);
            wall(-4,.42,2.53,.42,.23,.21,brass);
        }
        if(floor===1 && face===front && gilded){
            // Stepped overdoor with a fan of brass rays.
            for(let n=-4;n<=4;n++){
                const h=2.7-Math.abs(n)*.42;
                wall(2+n*.37,h*.5,.35,.29,h,.55,Math.abs(n)%2?brass:stone);
            }
            wall(2,.18,.45,3.72,.38,.84,edge);
            wall(2,.3,.89,3.65,.12,.063,neon,'light');
        }
        if(loft && face===(side+2)%4 && floor>0){
            wall(-1, .05,.77,5,.12,1.25,iron);
            wall(-1,1.12,1.34,5,.085,.095,iron);
            for(let u=-3.45;u<=1.5;u+=.7)wall(u,.62,1.34,.066,1,.066,iron);
            for(let u=0;u<=.7;u+=.7)wall(u,-1.7,1.35,.11,3.5,.11,iron);
            for(let j=1;j<=9;j++)wall(.35,-j*.35,1.35,.65,.06,.09,iron);
        }
    }

    function ceiling(){
        const r=span+(deco?.4:tower?.19:.34);
        const cut=[-r,-3.9,0,3.9,r];
        const finish=tower?edge:loft&&floor<count-1?stone:ivory;
        for(let x=0;x<4;x++)for(let z=0;z<4;z++){
            const x1=(x===1 && (z===1||z===2))?-1.35:cut[x];
            box((x1+cut[x+1])/2,height-.15,(cut[z]+cut[z+1])/2,
                cut[x+1]-x1,.3,cut[z+1]-cut[z],finish,'concrete','slab');
        }
        // Every flight has 20 cm risers and a clear return aisle beside it.
        const n=Math.ceil(height/.2),run=6.4/n,rise=height/n;
        for(let j=0;j<n;j++){
            box(-2.625,(j+1)*rise-.16,3.9-(j+.5)*run,2.55,.32,run,j%5===0?0xc19453:0x747881,'concrete');
        }
        box(-2.625,height-.15,-3.2,2.55,.3,1.4,concrete,'concrete','slab');
        for(const z of [-2.4,2.4])box(1.38,height-.35,z,.29,.10,1.55,ice,'light');
    }

    function interiors(){
        // Furniture stays clear of the stairway, perimeter doors, and aisles.
        if(floor===0){
            for(const z of [-2.9,2.9]){
                box(4.6,.53,z,2.7,1.06,1.04,edge,'concrete','wall');
                box(4.6,1.13,z,2.92,.15,1.16,wood,'wood');
                box(4.6,1.38,z,.58,.34,.24,iron);
                box(4.6,1.39,z-.131,.49,.24,.036,cyan,'light');
                box(4.6,3.97,z,.07,.76,.07,iron);
                box(4.6,3.51,z,1.33,.23,.38,lamp,'light');
            }
            box(-5.7,1.13,-1.2,.5,2.26,3.38,wood,'wood','wall');
            for(let j=0;j<4;j++){
                box(-5.32,.37+j*.54,-1.2,.35,.075,3.39,iron);
                for(let k=0;k<4;k++)box(-5.3,.58+j*.54,k*.79-2.43,.32,.35,.55,
                    [paint,brass,ivory,edge][(j+k)%4],'wood');
            }
            // The first shop window is a street-facing display case.
            // It breaks into separate shelves and individually coloured goods.
            const z=front===0?7.1:-7.1;
            const x=front===0?-5.1:5.1;
            box(x,.34,z,3.8,.68,.94,paint,'wood');
            box(x,.74,z,3.91,.13,1.08,edge);
            if(port){
                for(let n=0;n<3;n++){
                    box(x+n-1,1.24,z,.79,.9,.72,wood,'wood');
                    for(const k of [-1,1])box(x+n-1,1.24+k*.33,z,.82,.09,.75,iron);
                }
            }else if(tower||financial){
                for(const k of [-1,1]){
                    box(x+k*.88,1.25,z,1.4,.91,.2,iron);
                    box(x+k*.88,1.25,z+Math.sign(z)*.11,1.24,.74,.03,neon,'light');
                }
            }else{
                for(let n=0;n<7;n++){
                    const h=.34+n%3*.13;
                    box(x+(n-3)*.51,.79+h*.5,z,.43,h,.52,[ivory,brass,paint,red][n%4],'wood');
                }
            }
            return;
        }
        // A numbered landing points to the return aisle. The open strip at
        // x=0 runs the full length of the building, even on the narrow tiers.
        box(-2.625,1.63,.24-span,2.1,.54,.15,paint,'sign','trim',
            String(floor+1).padStart(2,'0')+'  →');
        const z=floor%2 ? 2 : -2;
        if(tower&&floor%7===5){
            // A ventilated mechanical floor with two rows of equipment.
            for(const sign of [-1,1]){
                const z=sign*2.7;
                box(3.43,1.31,z,2.4,2.62,1.34,dark,'metal','wall');
                for(let n=0;n<6;n++)box(3.43,.34+n*.38,z-sign*.68,2.11,.12,.08,n===4?neon:trim,n===4?'light':'metal');
            }
            box(3.43,2.85,0,1.26,.52,6.32,trim);
        }else if(tower||floor%3===0){
            // Workstations.
            box(3,.39,z,2.43,.78,.85,wood,'wood');
            box(3,.81,z,2.79,.11,1.03,edge,'wood');
            box(3,1.23,z,1.16,.75,.22,iron);
            box(3,1.26,z+.12,1,.56,.035,0x497ba5,'light');
            box(3,.88,z+.35,.72,.05,.22,iron);
            box(3,.31,z+1.16,.19,.62,.19,trim);
            box(3,.61,z+1.16,.66,.14,.67,paint,'wood');
            box(3,1.03,z+1.48,.69,.79,.14,paint,'wood');
        }else if(floor%3===1){
            // Upholstered bench and low table.
            box(3.92,.31,z,1.04,.62,3.54,paint,'wood');
            box(4.29,.89,z,.31,.54,3.54,paint,'wood');
            box(2.12,.24,z,.79,.48,1.86,wood,'wood');
        }else{
            for(let i=0;i<2;i++){
                box(3,.58,z+i*1.6,2.35,1.16,1.18,wood,'wood');
                box(3,.65,z+i*1.6,2.38,.13,1.21,iron);
            }
        }
    }

    function roof(){
        const y=height;
        // Segmented parapet and cap, with rooftop equipment behind it.
        for(const sign of [-1,1])for(let n=0;n<4;n++){
            const u=(n-1.5)*span/2;
            box(u,y+.36,sign*span,span/2,.72,.44,stone,masonry,'wall');
            box(u,y+.76,sign*span,span/2,.1,.52,edge);
            box(sign*span,y+.36,u,.44,.72,span/2,stone,masonry,'wall');
            box(sign*span,y+.76,u,.52,.1,span/2,edge);
        }
        if(tower || deco) {
            // Offset mechanical room and stepped crown, away from the stair.
            box(2.65,y+1.50,0,3.4,3,5,edge,'metal','wall');
            box(2.65,y+3.1,0,3.8,.22,5.4,stone,'concrete');
            for(let i=0;i<6;i++)box(2.65,y+.48+i*.39,2.52,3,.18,.18,iron);
            box(2.65,y+4.0,0,2.3,1.66,3.2,stone,'concrete','wall');
            box(2.65,y+4.92,0,2.26,.24,3.24,neon,'light');
            if(gilded){
                // Three-tier lanterns mirror the stepped stonework below.
                for(let n=0;n<3;n++){
                    const r=2.62-.61*n;
                    box(2.65,y+5.87+1.74*n,0,r,1.68,r,stone,'concrete');
                    box(2.65,y+6.65+1.74*n,0,r+.12,.17,r+.12,brass);
                    for(const k of [-1,1])box(2.65,y+5.87+1.74*n,k*r*.5,.34,1.6,.1,neon,'light');
                }
                for(const x of [-1,1])for(const z of [-1,1]){
                    box(x*span,y+1.54,z*span,.87,3.08,.87,edge);
                    box(x*span,y+3.46,z*span,.61,.8,.61,lamp,'light');
                }
                box(2.65,y+13,0,.25,5.75,.25,brass);
                box(2.65,y+15.93,0,.24,.21,.24,lamp,'light');
            }else if(count>=15){
                // Paired antenna blades, cooling vanes and aircraft lights.
                for(const k of [-1,1]){
                    const h=k===-1?6.55:10.64;
                    box(2.65,y+5+h*.5,k*1.08,.56,h,.54,stone);
                    box(2.65,y+5+h*.5,k*1.38,.21,h,.08,neon,'light');
                    box(2.65,y+5.13+h,k*1.08,.43,.27,.43,red,'light');
                }
                for(let n=0;n<5;n++)box(2.65,y+5.75+1.13*n,0,.38,.28,2.48,trim);
                box(2.65,y+17.1,1.08,.12,3,.12,iron);
                box(2.65,y+18.63,1.08,.19,.19,.19,red,'light');
            }else{
                box(2.65,y+7.13,0,.26,4.22,.26,iron);
                box(2.65,y+9.32,0,.31,.32,.31,red,'light');
            }
        }else{
            for(let i=0;i<2;i++){
                box(3.55,y+.7,3-i*4,2.5,1.4,2.35,concrete);
                box(3.55,y+1.45,3-i*4,2.15,.12,2.04,iron);
                for(let n=0;n<6;n++)box(3.55,y+1.54,2.18-i*4+n*.32,1.88,.08,.09,trim);
            }
            if(port){
                // Reclaimed mill stacks, with individually breakable bands.
                for(const sign of [-1,1]){
                    const x=sign*4.85,z=-5.15;
                    const courses=sign===1?7:5;
                    box(x,y+.67,z,2.34,1.34,2.34,iron);
                    for(let n=0;n<courses;n++){
                        const w=1.61-n*.068;
                        box(x,y+2.09+n*1.5,z,w,1.5,w,n%3===2?ivory:brick,'brick','wall');
                        box(x,y+2.79+n*1.5,z,w+.14,.12,w+.14,dark);
                    }
                    box(x,y+1.52+courses*1.5,z,1.3,.36,1.3,iron);
                    box(x,y+1.79+courses*1.5,z,.98,.18,.98,red,'light');
                }
            }else if(loft){
                // Square timber cistern on a steel gantry.
                for(const x of [3.7,5.9])for(const z of [-4.3,-6.5])box(x,y+1.27,z,.24,2.54,.24,iron);
                box(4.8,y+4.2,-5.4,3.04,3.4,3.04,wood,'wood','wall');
                for(let i=0;i<3;i++)box(4.8,y+2.9+i*1.25,-5.4,3.15,.13,3.15,dark);
                box(4.8,y+5.98,-5.4,3.34,.18,3.34,iron);
            }
        }
    }

    for(floor=0;floor<count;floor++){
        height=floor===0?4.64:3.5;
        span=8;
        if(tower && floor>=3)span-=.77;
        if(gilded && deco && floor>=4)span-=.73;
        if((tower||deco) && floor>=count-2)span-=1.09;
        for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
            if(!x&&!z)continue;
            box(x*span,(height-.3)/2,z*span,.68,height-.3,.68,
                tower?edge:stone,loft?'brick':'concrete','column');
        }
        for(let face=0;face<4;face++)facade(face);
        ceiling();
        interiors();
        if(floor===count-1)roof();
        base+=height;
    }
}
