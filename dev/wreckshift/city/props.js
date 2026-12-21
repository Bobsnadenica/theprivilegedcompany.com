// Local u is horizontal as seen from the road. Depth faces the viewer.
// Each assembly shares the same support graph and damage model as a shop.
function fixture(prop,x,z,face,build,base=.16){
    const nx=[0,1,0,-1][face],nz=[1,0,-1,0][face];
    return prop(x,z,block=>build((u,y,depth,w,h,d,c,mat='metal',sign='',role='trim')=>
        block(x+nz*u+nx*depth,base+y,z-nx*u+nz*depth,nx?d:w,h,nx?w:d,c,mat,0,role,sign)));
}

const iron=0x29384b, charcoal=0x12202b, brass=0xe0aa54, ivory=0xeee7d8;
const white=0xe8f0f3, orange=0xf15f1c, red=0xc83324, yellow=0xffb716, slate=0x536879;
const teal=0x087576, cyan=0x45ffe0, glass=0x427589, wood=0xb06d42;

function shelter(b,level){
    const color=[teal,orange,brass,0x265d9c][level];
    for(const i of [-1,1]){
        b(i*1.47,1.1,-.28,.11,2.2,.13,iron);
        b(i*1.47,1.1,.07,.07,2.18,.66,glass,'glass');
        b(i*1.47,.93,.1,.085,.085,.69,color);
        b(i*.76,.24,.02,.095,.48,.41,iron);
    }
    b(.4,.99,-.27,1.99,1.82,.06,glass,'glass');
    b(.4,1.03,-.27,2.04,.1,.09,color);
    b(0,2.27,0,3.15,.18,1.18,color);
    b(0,2.38,0,3.22,.065,1.22,iron);
    b(0,2.165,.38,2.91,.042,.085,ivory,'light');
    b(0,.49,.02,2.37,.092,.52,wood,'wood');
    b(0,.77,-.195,2.38,.38,.085,wood,'wood');
    // Backlit route board and a branching line diagram.
    b(-1.02,1.34,-.245,.81,1.62,.12,iron);
    b(-1.02,1.91,-.172,.65,.245,.04,color,'sign','BUS');
    b(-1.02,1.2,-.167,.67,1.05,.05,ivory);
    b(-1.1,1.2,-.13,.052,.77,.037,color);
    for(let i=0;i<4;i++)b(-1.1,.84+i*.24,-.102,.106,.08,.037,iron);
    b(-.94,1.32,-.13,.29,.05,.037,color);
}

function kiosk(b){
    b(0,.47,0,2.6,.94,.87,teal);
    b(0,.23,.44,2.5,.052,.04,yellow);
    b(0,.97,.07,2.8,.12,1.07,wood,'wood');
    b(0,1.57,-.38,2.55,1.16,.11,iron);
    for(const i of [-1,1])b(i*1.26,1.57,0,.1,1.18,.87,teal);
    for(let i=0;i<2;i++){
        b(-.2,1.04+i*.46,-.105,1.88,.055,.43,wood,'wood');
        for(let j=0;j<5;j++){
            const c=[yellow,red,ivory,0x33949f,orange][(j+2*i)%5];
            b(-.95+j*.36,1.26+i*.46,-.13,.3,.4,.32,c,'wood');
        }
    }
    b(.96,1.21,.2,.39,.39,.37,iron);
    b(.96,1.275,.397,.27,.12,.038,cyan,'light');
    b(0,2.24,0,2.88,.24,1.26,teal);
    for(let i=-3;i<=3;i++)b(i*.41,2.063,.57,.41,.13,.117,i%2?ivory:orange,'wood');
    b(0,2.45,.42,1.95,.49,.14,teal,'sign','NEWS');
}

function generator(b){
    b(0,.082,0,1.68,.17,.85,0x89969b,'concrete');
    b(0,.84,0,1.48,1.38,.74,slate);
    b(0,1.57,0,1.6,.11,.86,iron);
    b(-.28,.85,.39,.74,1.12,.07,iron);
    for(let i=0;i<4;i++)b(-.28,.48+i*.13,.43,.57,.052,.075,slate);
    b(-.28,1.2,.437,.61,.22,.036,orange,'sign','HV');
    b(.38,.85,.38,.48,1.12,.09,yellow).fuel=true;
    b(.38,1.14,.43,.34,.31,.06,iron);
    for(let i=0;i<3;i++)b(.28+i*.1,1.15,.465,.05,.105,.032,i===2?red:cyan,'light');
}

function workzone(b){
    for(const i of [-1,1]){
        b(i*.77,.09,0,.39,.18,.66,iron);
        b(i*.77,.56,0,.12,.91,.14,orange);
        b(i*.77,1.08,0,.16,.22,.16,yellow,'light');
    }
    b(0,.78,.08,2.09,.34,.15,white);
    for(let i=-2;i<=2;i++)b(i*.44,.78,.16,.24,.34,.035,orange);
    b(0,.4,.08,2.09,.16,.15,orange);
    b(1.48,.06,0,.58,.12,.58,charcoal);
    b(1.48,.235,0,.34,.26,.34,orange);
    b(1.48,.435,0,.247,.14,.247,white);
    b(1.48,.596,0,.156,.19,.156,orange);
}

function clock(b){
    b(0,.17,0,.92,.34,.82,iron);
    b(0,.39,0,.75,.115,.67,brass);
    b(0,.65,0,.61,.42,.55,iron);
    b(0,1.35,0,.39,1.25,.42,iron);
    for(const i of [-1,1])b(i*.215,1.31,0,.07,1.03,.47,brass);
    b(0,1.96,0,1.12,.13,.73,brass);
    b(0,2.57,0,1.17,1.13,.65,iron);
    b(0,2.56,0,.959,.96,.69,brass);
    b(0,2.56,0,.83,.83,.72,ivory,'light');
    for(const i of [-1,1]){
        b(i*.35,2.56,0,.098,.045,.737,iron);
        b(0,2.56+i*.35,0,.045,.1,.737,iron);
    }
    b(0,2.71,0,.045,.34,.755,iron);
    b(-.107,2.56,0,.252,.052,.755,iron);
    for(let i=0;i<3;i++)b(0,3.18+i*.105,0,1.34-i*.315,.109,.74-i*.087,i%2?iron:brass);
    b(0,3.61,0,.16,.46,.17,ivory,'light');
}

function ticker(b){
    b(0,.09,0,2.28,.18,.54,iron);
    for(const i of [-1,1])b(.84*i,.48,0,.125,.79,.27,slate);
    b(0,1.5,0,2.67,1.37,.29,charcoal);
    b(0,1.967,.15,2.48,.35,.04,iron,'sign','MARKET');
    b(0,.99,.15,2.31,.036,.034,slate);
    const values=[4,5,7,5,3,4,5,2,4,6,9,7,10];
    for(let i=0;i<values.length;i++){
        const h=values[i]*.07;
        b(-1+i/6,1+h*.5,.16,.11,h,.04,values[i]<values[i-1]?0xff3f29:cyan,'light');
    }
    b(0,2.221,0,2.74,.092,.43,slate);
}

// Shelters and kiosks fit between the 8 m façade and the 10 m kerb.
// Locate them opposite the entrance, without constricting the robot circuit.
export function streetFurniture(prop,x,z,id,level){
    const front=z<32?1:-1;
    const variant=(id+Math.floor(id/4))%4;
    const shop=[
        [shelter,kiosk,shelter,workzone],
        [workzone,shelter,generator,workzone],
        [clock,shelter,clock,kiosk],
        [ticker,generator,shelter,ticker]
    ][level][variant];
    const frontFace=front>0?0:2;
    fixture(prop,x-front*(shop===clock?2.54:.96),z+front*(shop===clock?9.97:9.38),frontFace,b=>shop(b,level));
    const reverse=front>0?2:0;
    fixture(prop,x+front*2.35,z-front*9.34,reverse,variant%2?generator:workzone);
}

function container(b,u,y,d,c){
    // Separate steel panels expose the hollow interior when punched through.
    for(const i of [-1,1]){
        b(u,y+1.25+i*1.19,d,6.1,.13,2.4,iron);
        b(u+i*2.98,y+1.25,d,.13,2.4,2.33,c);
        b(u,y+1.25,d+i*1.11,5.91,2.32,.14,c);
        b(u+i*2.82,y+1.25,d+1.19,.095,2.41,.1,iron);
    }
    for(let i=0;i<9;i++)b(u-2.45+i*.605,y+1.25,d+1.18,.085,2.12,.08,c);
    b(u-1.6,y+1.88,d+1.24,2.11,.48,.045,iron,'sign','PORT');
}

function crane(b){
    const paint=0xe8701c;
    for(const i of [-1,1])for(const j of [-1,1]){
        b(i*5,.25,j*1.15,1.46,.5,1.23,iron);
        b(i*5,10.75,j*1.15,.74,20.5,.73,paint,'metal','','column');
        for(let k=0;k<4;k++)b(i*5,.96+k*.6,j*1.15,.78,.32,.78,iron);
        if(j===1)for(let k=1;k<=4;k++)b(i*5,k*5,0,.65,.36,2.86,paint);
    }
    // A trussed boom and glazed operator cab, carrying a suspended load.
    for(const i of [-1,1]){
        for(const y of [21.3,23.44])b(0,y,i*1.14,32,.65,.47,paint);
        for(let k=-15;k<=15;k+=3)b(k,22.43,i*1.14,.35,1.92,.37,paint);
        b(i*15.65,23.96,1.14,.34,.48,.35,red,'light');
    }
    for(let k=-15;k<=15;k+=5)b(k,21.37,0,.51,.55,2.38,iron);
    b(5,21.25,1.86,3.24,.39,2.57,iron);
    b(5,22.61,2.17,2.71,2.37,1.81,glass,'glass');
    b(5,23.91,2.11,3.04,.24,2.09,ivory);
    b(5,24.21,2.11,.36,.47,.36,yellow,'light');
    b(0,22.4,1.4,5.63,1.54,.21,charcoal,'sign','PORT');
    b(10,21,0,2.45,.54,3.2,iron);
    for(const i of [-1,1])b(10+i*.96,16.18,0,.086,9.21,.086,charcoal);
    b(10,11.44,0,5.92,.34,1.29,yellow);
    container(b,10,8.805,0,teal);
}

export function docks(prop){
    for(const [x,z,face] of [[0,-67,0],[67,0,3],[0,67,2]]){
        fixture(prop,x,z,face,crane,0).crane=true;
        const sign=face===2?-1:1;
        for(const i of [-1,1])for(let n=0;n<3;n++){
            const u=sign*i*(18.5+n*6.28),paint=[0x287a95,red,0xceb649][n];
            fixture(prop,x+(z?u:0),z+(x?u:0),face,b=>{
                container(b,0,0,0,paint);
                if(n===1)container(b,0,2.52,0,slate);
            },0);
        }
    }
}
