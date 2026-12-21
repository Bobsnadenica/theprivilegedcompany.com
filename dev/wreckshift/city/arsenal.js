import * as T from '../vendor/three.module.min.js';

const graphite=0x263344, gunmetal=0x434e5e, steel=0x798696, chrome=0xa9bbc7,
    rubber=0x0d1520, black=0x070b12, yellow=0xffb400, amber=0xe47c08,
    red=0xce3422, cyan=0x51efff, cream=0xf4eee1;
const tau=Math.PI*2;
const v=(x,y,z)=>new T.Vector3(x,y,z);

function paint(width,height,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    draw(canvas.getContext('2d'));
    const t=new T.CanvasTexture(canvas);
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    t.wrapS=t.wrapT=T.RepeatWrapping;
    return t;
}

function finishes() {
    // Surface grain and worn paint. Generated once, shared by every tool.
    let seed=8127;
    const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    const grain=paint(512,512,c=>{
        c.fillStyle='#fafafa';c.fillRect(0,0,512,512);
        for(let i=0;i<23000;i++){
            const size=i<410?1+random()*5:1;
            c.fillStyle=i<410?'#3434340a':'#20202021';
            c.fillRect(random()*512,random()*512,size,size);
        }
        for(let i=0;i<240;i++){
            c.fillStyle='#3c3b3630';c.fillRect(random()*512,random()*512,random()*8,.8);
        }
    });
    const ink=paint(1024,1024,c=>{
        function caption(x,y,w,h,top,sub,bg,fg){
            c.fillStyle=bg;c.fillRect(x,y,w,h);
            c.fillStyle=fg;c.font='900 112px Arial';c.fillText(top,x+34,y+137,w-60);
            c.font='bold 34px monospace';c.fillText(sub,x+40,y+206,w-76);
        }
        caption(0,0,768,256,'WS / 01','IMPACT   •   82 / 0194','#ffb920','#18202b');
        caption(0,256,768,256,'WS / 02','ROTARY   •   06 / 4831','#273446','#f3eee1');
        caption(0,512,768,256,'G R A V','FIELD GENERATOR   04','#142837','#79f9ff');
        caption(0,768,768,256,'REMOTE','LINK   ●     ONLINE','#123638','#74ffbf');
        for(let row=0;row<4;row++){
            const y=row*256;
            c.fillStyle='#101724';c.fillRect(768,y,256,256);
            c.fillStyle=['#ffb920','#f3eee1','#79f9ff','#88ffc4'][row];
            for(let x=784;x<1000;x+=random()*13+5)c.fillRect(x,y+30,random()*7+2,126);
            c.font='bold 29px monospace';c.fillText('A-98/547202',790,y+205);
        }
        for(let i=0;i<18000;i++){
            c.fillStyle='#252e3630';
            c.fillRect(random()*1024,random()*1024,random()*4,random()*3);
        }
    });
    return {
        metal:new T.MeshPhongMaterial({map:grain,vertexColors:true,specular:0x505664,shininess:47}),
        flat:new T.MeshPhongMaterial({map:grain,vertexColors:true,specular:0x191b21,shininess:17}),
        ink:new T.MeshBasicMaterial({map:ink,vertexColors:true}),
        lit:new T.MeshBasicMaterial({vertexColors:true})
    };
}

// Combine authored parts into one indexed draw per finish and moving assembly.
// The viewmodel is built in local space with the muzzle along -Z.
function builder(parent,materials) {
    const batches={};
    const identity=new T.Quaternion(),tmp=v(),up=v(0,1,0),shade=new T.Color();
    const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'ZXY'));
    function add(geo,c,x,y,z,q=identity,mat='metal',row=0){
        const b=batches[mat]??={positions:[],normals:[],uv:[],colors:[],indices:[]};
        const offset=b.positions.length/3, a=geo.attributes;
        const col=shade.setHex(c);
        for(let i=0;i<a.position.count;i++){
            tmp.fromBufferAttribute(a.position,i).applyQuaternion(q);
            b.positions.push(x+tmp.x,y+tmp.y,z+tmp.z);
            tmp.fromBufferAttribute(a.normal,i).applyQuaternion(q);
            b.normals.push(tmp.x,tmp.y,tmp.z);
            b.colors.push(col.r,col.g,col.b);
            const u=a.uv.getX(i),t=a.uv.getY(i);
            if(mat==='ink')b.uv.push(.005+u*.99,1-(row+.986-.972*t)*.25);
            else b.uv.push(u,t);
        }
        for(const i of geo.index.array)b.indices.push(i+offset);
        geo.dispose();
    }
    function box(x,y,z,w,h,d,c,bevel=.004,q=identity,mat='metal'){
        const s=Math.min(bevel,w*.35,h*.35,d*.35);
        const g=s?new T.BoxGeometry(w,h,d,3,3,3):new T.BoxGeometry(w,h,d);
        if(s){
            const {position:p,normal:n}=g.attributes;
            // Cut the twelve exposed edges to catch the highlights.
            const size=[w,h,d],u=v(),m=v();
            for(let i=0;i<p.count;i++){
                u.fromBufferAttribute(p,i);m.fromBufferAttribute(n,i);
                for(let j=0;j<3;j++){
                    const val=u.getComponent(j),sgn=Math.sign(val);
                    const outside=Math.abs(val)>.4*size[j];
                    u.setComponent(j,(size[j]/2-(outside?0:s))*sgn);
                    if(outside)m.setComponent(j,m.getComponent(j)+sgn*.28);
                }
                // Pull the outermost points toward a rounded edge.
                if(m.lengthSq()>1.65){
                    for(let j=0;j<3;j++)if(Math.abs(m.getComponent(j))>0)
                        u.setComponent(j,u.getComponent(j)-Math.sign(u.getComponent(j))*s*.33);
                }
                m.normalize();
                p.setXYZ(i,u.x,u.y,u.z);n.setXYZ(i,m.x,m.y,m.z);
            }
        }
        add(g,c,x,y,z,q,mat);
    }
    function rod(a,b,r,c,segments=12,end=r,mat='metal'){
        const dir=b.clone().sub(a),center=a.clone().lerp(b,.5);
        const g=new T.CylinderGeometry(end,r,dir.length(),segments);
        add(g,c,center.x,center.y,center.z,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),mat);
    }
    const pipe=(z,len,r,c,x=0,y=0,segments=24,end=r,mat='metal')=>
        rod(v(x,y,z-len/2),v(x,y,z+len/2),r,c,segments,end,mat);
    const ball=(x,y,z,w,h,d,c,mat='flat')=>add(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z,identity,mat);
    const label=(x,y,z,w,h,row,q)=>add(new T.PlaneGeometry(w,h),0xffffff,x,y,z,q,'ink',row);
    // A cross section on the visible (left) side of a cylindrical housing.
    const wrap=(angle,r,z,w,h,d,c,bevel=.002,mat='metal')=>
        box(-r*Math.cos(angle),r*Math.sin(angle),z,w,h,d,c,bevel,rot(0,0,-angle),mat);
    function wire(pts,r,c,mat='metal'){
        const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)));
        add(new T.TubeGeometry(path,16,r,6,false),c,0,0,0,identity,mat);
    }
    function build(){
        for(const [name,b] of Object.entries(batches)){
            const g=new T.BufferGeometry();
            for(const [key,attr,width] of [['position',b.positions,3],['normal',b.normals,3],['color',b.colors,3],['uv',b.uv,2]])
                g.setAttribute(key,new T.Float32BufferAttribute(attr,width));
            g.setIndex(b.indices);
            const mesh=new T.Mesh(g,materials[name]);
            mesh.frustumCulled=false;
            parent.add(mesh);
        }
        return parent;
    }
    return {add,box,pipe,rod,rot,label,ball,wrap,wire,build};
}

function supportHand(b,x,y,z,elbow=v(-.45,-.49,.18)){
    const {box,rod,ball,rot}=b;
    const center=v(x,y,z);
    const point=(a,b,c)=>center.clone().add(v(a,b,c));
    const wrist=point(-.044,-.042,.058);
    const arm=(n)=>elbow.clone().lerp(wrist,n);
    rod(elbow,arm(.88),.104,0x334354,16,.077,'flat');
    for(let i=0;i<6;i++)rod(arm(.38+i*.08),arm(.423+i*.08),.091-i*.002,0x263747,16,.094-i*.002,'flat');
    rod(arm(.76),arm(.92),.086,rubber,16,.078);
    rod(arm(.786),arm(.819),.087,yellow,16,.085);
    rod(arm(.88),arm(.905),.081,steel,16,.079);
    rod(arm(.91),wrist,.070,graphite,16,.056,'flat');
    ball(x,y,z,.067,.078,.057,0x18202d);
    box(x-.036,y-.008,z+.007,.056,.104,.096,graphite,.014,rot(.23,0,-.16),'flat');
    // Four bent fingers and reinforced pads wrap around the front grip.
    for(let i=0;i<4;i++){
        const a=point(-.043,.044-i*.029,-.021),b=point(.007,.047-i*.027,-.064+i*.003),c=point(.053,.046-i*.026,-.036);
        const r=.0165-i*.0007;
        rod(a,b,r,0x202832,9,r,'flat');rod(b,c,r,rubber,9,r-.001,'flat');
        ball(b.x,b.y,b.z,r,r,r,0x323947);
        box(a.x-.004,a.y,a.z,.023,.023,.03,gunmetal,.005,rot(0,-.3,0),'flat');
    }
    const base=point(-.036,.022,.035),knuckle=point(-.054,.066,0),tip=point(-.032,.084,-.041);
    rod(base,knuckle,.024,0x1d2634,12,.022,'flat');
    rod(knuckle,tip,.023,graphite,12,.018,'flat');
    ball(knuckle.x,knuckle.y,knuckle.z,.023,.023,.023,0x334150);
    ball(tip.x,tip.y,tip.z,.018,.018,.018,graphite);
    box(x-.064,y+.007,z+.017,.009,.025,.048,rubber,.003,rot(.22,0,-.14));
}

function plate(b,row,angle,z,r,width,height,edge=graphite){
    const c=Math.cos(angle),s=Math.sin(angle);
    b.wrap(angle,r,z,.017,height+.012,width+.013,edge,.003);
    b.label(-c*(r+.009),s*(r+.009),z,width,height,row,b.rot(0,-Math.PI/2,-angle));
}
function bolts(b,angle,r,z){
    const dx=-Math.cos(angle),dy=Math.sin(angle);
    const p=d=>v(dx*d,dy*d,z);
    b.rod(p(r),p(r+.003),.008,rubber,10);
    b.rod(p(r+.003),p(r+.006),.006,steel,6);
    b.rod(p(r+.006),p(r+.0065),.0025,black,6);
}
function reflex(b,z,y){
    const {box,pipe}=b;
    box(0,y,z,.082,.022,.14,graphite);
    box(0,y+.016,z,.074,.019,.082,black);
    for(const x of [-.032,.032]){
        box(x,y+.046,z,.012,.054,.03,gunmetal);
        box(x,y+.046,z+.016,.008,.052,.003,graphite,0);
        box(x,y+.043,z+.018,.006,.003,.001,cyan,0,undefined,'lit');
    }
    box(0,y+.073,z,.067,.01,.03,graphite);
    pipe(z,.039,.005,0xff412a,0,y+.032,8,.005,'lit');
    pipe(z,.027,.014,rubber,-.047,y+.02,12);
}

function launcher(b) {
    const {box,pipe,wrap,wire}=b;
    pipe(-.34,1.08,.113,graphite);
    // Flared nose, pressure bands and safety paint.
    pipe(-.92,.1,.132,gunmetal,0,0,24,.115);
    pipe(-.957,.056,.14,rubber);
    pipe(-.932,.009,.141,steel);
    pipe(-.916,.013,.134,graphite);
    pipe(-.837,.13,.117,yellow);
    for(let i=0;i<3;i++)pipe(-.863+i*.037,.017,.119,black);
    for(let i=0;i<3;i++)pipe(-.745+i*.037,.021,.12,gunmetal);
    pipe(-.602,.097,.115,black);
    for(let i=0;i<16;i++)wrap(tau*i/16,.114,-.602,.015,.022,.082,gunmetal,.002);
    pipe(-.537,.036,.128,graphite);
    pipe(-.517,.009,.129,steel);
    pipe(-.311,.392,.126,yellow);
    pipe(-.126,.04,.127,amber);
    for(const z of [-.478,-.16]){
        pipe(z,.032,.13,rubber);
        pipe(z+.014,.008,.133,steel);
        for(let j=0;j<5;j++)bolts(b,j*.408,.129,z-.006);
    }
    for(const a of [-.38,.19,1.07,1.54,2.1])wrap(a,.125,-.322,.01,.013,.291,amber);
    plate(b,0,.62,-.321,.127,.252,.063);
    for(let j=0;j<7;j++){
        wrap(1.30,.126,-.238-j*.028,.012,.039,.012,graphite,.002);
        wrap(-.12,.126,-.238-j*.028,.012,.028,.012,rubber,.002);
    }
    box(0,.134,-.43,.052,.022,.54,black);
    for(let i=0;i<19;i++)box(0,.15,-.683+i*.027,.059,.011,.014,gunmetal,.001);
    reflex(b,-.39,.162);
    pipe(-.037,.139,.129,graphite);
    for(let i=0;i<10;i++)wrap(i*tau/10,.131,-.036,.027,.076,.123,gunmetal,.008);
    pipe(.05,.022,.15,rubber);
    pipe(.08,.048,.153,yellow);
    for(let i=0;i<12;i++){
        const a=tau*i/12;
        wrap(a,.145,.09,.028,.045,.052,rubber,.003);
        bolts(b,a,.158,.09);
    }
    pipe(.12,.046,.138,gunmetal);
    pipe(.121,.019,.141,rubber);
    pipe(.15,.024,.131,graphite);
    pipe(.314,.31,.123,rubber);
    for(let i=0;i<6;i++)pipe(.17+i*.029,.017,.127,gunmetal);
    for(let i=0;i<6;i++){
        const a=tau*i/6;
        wrap(a,.132,.304,.011,.058,.271,graphite,.003);
        bolts(b,a,.137,.188);
    }
    box(-.053,.131,.013,.087,.028,.117,black,.004,b.rot(0,0,.386));
    for(let j=0;j<4;j++)box(-.058,.145,-.028+j*.022,.06,.008,.01,steel,.002,b.rot(0,0,.386));
    for(const dz of [0,.013])wire([[-.103,.072,-.487+dz],[-.12,.081,-.53],[-.102,.089,-.618],[-.079,.088,-.665]],.006,dz?black:red);
    box(-.13,.052,-.057,.042,.044,.118,black);
    for(let i=0;i<5;i++)box(-.152,.055,-.095+i*.019,.004,.022,.01,cyan,0,undefined,'lit');
    box(-.026,-.121,-.544,.105,.084,.144,black);
    box(-.052,-.18,-.529,.061,.14,.065,graphite);
    supportHand(b,-.073,-.189,-.521);
}

export function arsenal(){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.01,8);
    const materials=finishes(),mount=new T.Group();
    scene.add(mount,new T.HemisphereLight(0xfffcf4,0x899ebf,1.7));
    for(const [color,strength,x,y,z] of [[0xffebcc,2.1,-3,6,1],[0xb5dcff,2.8,4,3,-4]]){
        const light=new T.DirectionalLight(color,strength);light.position.set(x,y,z);scene.add(light);
    }
    const models=[];
    const glow=new T.Sprite(new T.SpriteMaterial({
        map:paint(128,128,c=>{
            const g=c.createRadialGradient(64,64,0,64,64,64);
            for(const [p,a] of [[0,1],[.12,.96],[.23,.62],[.41,.2],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
            c.fillStyle=g;c.fillRect(0,0,128,128);
            c.strokeStyle='rgba(255,255,255,.55)';
            for(let i=0;i<13;i++){
                const angle=tau*i/13,d=i%3===0?55:33;
                c.beginPath();c.moveTo(64,64);
                c.lineTo(64+Math.sin(angle)*d,64+Math.cos(angle)*d);c.stroke();
            }
        }),blending:T.AdditiveBlending,depthWrite:false,transparent:true
    }));
    const lamp=new T.PointLight(0xff7c1c,0,.9);
    mount.add(glow,lamp);
    let current=-1,t=0,cycle=0,amount=0,recoil=0,draw=0,aspect=1,spin=0,flash=0;
    let dx=0,dy=0;
    function select(i){
        if(i===current)return;
        draw=current<0?0:1;
        if(!models[i]){
            const group=new T.Group(),parts=builder(group,materials);
            const rotation=[launcher,minigun,detonator,gravity][i](parts,group,materials);
            models[i]={root:parts.build(),rotation};
        }
        if(current>=0)mount.remove(models[current].root);
        current=i;
        mount.add(models[i].root);
        glow.position.set(0,0,[-1.02,-1.18,0,-1.074][i]);
        lamp.position.set(-.2,.14,glow.position.z+.07);
        glow.material.color.setHex(i===3?0x52eeff:0xffa53a);
        lamp.color.copy(glow.material.color);
        recoil=flash=spin=0;
    }
    function resize(width,height){
        aspect=width/height;
        camera.aspect=aspect;
        const ratio=Math.min(1,Math.sqrt(aspect/1.53));
        camera.zoom=ratio;
        camera.setViewOffset(width,height,0,-height*.30*(1-ratio),width,height);
        camera.updateProjectionMatrix();
    }
    function fire(){
        recoil=[1,.25,.16,.68][current];
        spin=current===1?20:5;
        flash=1;
    }
    function update(dt,gait=0,swayX=0,swayY=0){
        t+=dt;
        cycle+=dt*(6+4*gait);
        amount+=(gait-amount)*(1-Math.exp(-dt*12));
        draw=Math.max(0,draw-dt*4.4);
        const kick=recoil,travel=draw*draw;
        const sway=1-Math.exp(-dt*13);
        dx+=(swayX-dx)*sway;
        dy+=(swayY-dy)*sway;
        const x=.305+Math.sin(cycle)*.017*amount-dx*.024;
        const y=-.245-Math.abs(Math.cos(cycle))*.015*amount+.003*Math.sin(t*2)+dy*.015;
        const setback=current===2?.2+(1-camera.zoom)*.34:0;
        mount.position.set(x,y-travel*.36,-.61-setback+kick*.1);
        mount.rotation.set(.053+kick*.068-travel*.45+dy*.018,.082+dx*.016,-.11+.015*Math.sin(t*1.1)+amount*.032*Math.sin(cycle));
        const active=models[current];
        if(active.rotation)active.rotation.rotation.z+=dt*(spin+(current===3?1.5:0));
        glow.visible=flash>0&&current!==2;
        glow.material.rotation=t*75;
        glow.material.opacity=flash;
        glow.scale.setScalar((current===1?.92:1.55)*(.6+flash*.52));
        lamp.intensity=glow.visible?flash*.45:0;
        spin*=Math.exp(-dt*3);
        recoil*=Math.exp(-dt*10);
        flash=Math.max(0,flash-dt*11);
    }
    select(0);update(0);
    return {scene,camera,select,fire,update,resize};
}

function minigun(b,group,materials){
    const rotary=new T.Group(),r=builder(rotary,materials);
    group.add(rotary);
    r.pipe(-.713,.776,.051,graphite);
    for(let i=0;i<6;i++){
        const a=tau*i/6,x=.089*Math.cos(a),y=.089*Math.sin(a);
        r.pipe(-.735,.778,.034,steel,x,y,12);
        r.pipe(-1.104,.094,.038,graphite,x,y,12);
        r.pipe(-1.082,.011,.04,chrome,x,y,12);
        r.pipe(-.473,.1,.036,gunmetal,x,y,12);
    }
    for(const z of [-1.025,-.694,-.39]){
        r.pipe(z,.077,.14,graphite);
        r.pipe(z-.025,.01,.142,steel);
        r.pipe(z+.026,.009,.142,black);
        r.pipe(z,.032,.141,z===-.694?yellow:gunmetal);
        for(let i=0;i<6;i++){
            const a=tau*i/6;
            r.wrap(a,.141,z,.019,.053,.054,graphite,.004);
            bolts(r,a,.15,z);
        }
    }
    r.build();
    const {box,pipe,wire}=b;
    pipe(-.178,.356,.157,graphite,0,0,12);
    for(const z of [-.314,-.096])pipe(z,.058,.165,amber,0,0,12);
    for(let i=0;i<14;i++){
        const theta=i*tau/14;
        b.wrap(theta,.157,-.211,.019,.057,.147,gunmetal,.004);
        b.wrap(theta,.166,-.209,.011,.025,.121,black);
        bolts(b,theta,.166,-.264);
    }
    plate(b,1,.62,-.203,.169,.219,.055);
    box(0,.15,-.179,.122,.053,.388,black,.012);
    for(let i=0;i<12;i++)
        box(0,.181,-.336+.026*i,.099,.011,.016,steel,.002);
    for(const x of [-.042,.042]){
        box(x,.204,-.333,.009,.064,.043,graphite);
        box(x,.234,-.336,.009,.009,.041,red,.001);
        box(x,.232,-.314,.008,.008,.004,yellow,0,undefined,'lit');
    }
    pipe(.002,.119,.173,gunmetal);
    pipe(.024,.031,.18,rubber);
    pipe(.118,.115,.185,graphite,0,0,12);
    pipe(.29,.26,.175,gunmetal,0,0,12);
    pipe(.197,.035,.186,yellow,0,0,12);
    for(let i=0;i<6;i++)pipe(.236+.028*i,.014,.177,graphite,0,0,12);
    for(let j=0;j<12;j++){
        b.wrap(j*tau/12,.18,.148,.014,.078,.073,steel,.003);
        bolts(b,j*tau/12,.186,.139);
        const a=tau*(j+.5)/12;
        b.wrap(a,.172,.31,.016,.047,.155,black);
        bolts(b,a,.18,.249);
    }
    for(let i=0;i<12;i++)b.wrap(i*tau/12,.182,.098,.021,.063,.17,graphite,.003);
    for(const x of [-.098,-.06,.06,.098])
        box(x,.151,.044,.025,.047,.09,gunmetal);
    box(0,.175,.057,.094,.057,.133,yellow,.006);
    box(-.13,.141,.064,.053,.019,.157,steel,.005, b.rot(0,0,.73));
    for(let i=0;i<6;i++)b.wrap(.81,.202,.003+i*.024,.011,.042,.016,black,.003);
    for(let i=0;i<4;i++)box(0,.205,.013+i*.023,.068,.011,.008,black,0);
    // Exposed belt, brass rounds and retaining clips.
    box(-.17,-.026,-.117,.12,.123,.23,graphite,.014);
    for(let i=0;i<9;i++){
        const d=i*.23;
        const x=-.204-.129*Math.sin(d),y=-.013-.129*(1-Math.cos(d));
        pipe(-.096,.172,.016,0xb57931,x,y,12);
        pipe(-.194,.024,.009,0xcc6c38,x,y,12,.015);
        pipe(-.115,.039,.018,gunmetal,x,y,10);
        pipe(-.021,.009,.017,0xefd591,x,y,12);
        pipe(-.009,.008,.015,0x996733,x,y,12);
        pipe(-.004,.003,.006,0xe7be77,x,y,8);
    }
    wire([[-.144,.062,-.197],[-.182,.081,-.099],[-.178,.097,.083]],.009,rubber);
    box(-.041,-.131,-.303,.091,.11,.102,black);
    box(-.081,-.172,-.303,.085,.083,.192,gunmetal);
    supportHand(b,-.172,-.168,-.318,v(-.51,-.47,.05));
    return rotary;
}

function detonator(b){
    const {box,ball,pipe,rod,rot,label,wire}=b;
    const x=-.035,z=-.04;
    // Right fist holding a guarded, rubberised transmitter.
    rod(v(.34,-.43,.17),v(.01,-.123,.013),.086,graphite,14,.061,'flat');
    rod(v(.14,-.249,.069),v(.074,-.187,.038),.083,black,14,.072);
    rod(v(.13,-.234,.063),v(.11,-.217,.055),.085,yellow,14,.081);
    ball(.022,-.108,-.011,.095,.073,.064,rubber);
    box(x,-.034,z,.179,.278,.081,graphite,.02);
    box(x,-.034,z+.039,.154,.244,.017,yellow,.008);
    box(x,-.039,z+.047,.138,.212,.013,gunmetal,.004);
    box(x,.047,z+.057,.142,.077,.031,black);
    label(x,.05,z+.073,.125,.057,3);
    for(let j=0;j<4;j++){
        box(x-.047+j*.03,-.002,z+.054,.019,.008,.004,j===3?0xff3939:0x5effbe,.001,undefined,'lit');
        ball(-.116,-.127+j*.034,-.018,.024,.018,.036,graphite);
        box(-.121,-.128+j*.034,.007,.022,.021,.011,gunmetal);
    }
    // Guard rails and thumb button.
    for(const u of [-.06,.06]){
        box(x+u,-.065,.024,.013,.105,.041,rubber);
        box(x+u,-.036,.047,.013,.048,.01,yellow);
    }
    pipe(.029,.031,.047,black,x,-.069,20);
    pipe(.046,.015,.039,steel,x,-.069,20);
    pipe(.062,.025,.034,red,x,-.069,20);
    pipe(.074,.006,.03,0xff4b27,x,-.069,20);
    // Thick insulated glove with the thumb resting next to the button.
    const tip=v(x+.033,-.096,.085);
    rod(v(.069,-.127,.005),tip,.035,0x1d2634,12,.025,'flat');
    ball(tip.x,tip.y,tip.z,.026,.026,.026,graphite);
    box(.028,-.106,.075,.039,.012,.043,gunmetal,.004,rot(.4,-.54,-.84));
    for(let i=0;i<3;i++)box(x,-.131+i*.006,z+.057,.056,.003,.002,black,0);
    rod(v(-.102,.085,z),v(-.102,.145,z),.017,graphite);
    rod(v(-.102,.145,z),v(-.102,.283,z),.012,rubber,12,.007);
    for(let j=0;j<4;j++)rod(v(-.102,.12+j*.009,z),v(-.102,.124+j*.009,z),.016,steel);
    rod(v(-.102,.256,z),v(-.102,.269,z),.009,yellow);
    for(let j=0;j<2;j++) {
        const a=x+.018+j*.039;
        rod(v(a,.104,z),v(a,.128,z),.016,black);
        rod(v(a,.113,z),v(a,.124,z),.017,j?red:steel);
    }

    // Left-hand charge pack.
    const ox=-.597;
    for(let j=0;j<3;j++){
        const a=ox+(j-1)*.056;
        rod(v(a,-.2,0),v(a,.054,0),.032,red,14);
        rod(v(a,.054,0),v(a,.066,0),.032,0x7d2018,14);
        rod(v(a,.066,0),v(a,.078,0),.014,gunmetal);
    }
    for(const y of [.021,-.11])box(ox,y,0,.191,.051,.081,graphite,.009);
    for(const y of [.012,-.125])box(ox,y,0,.194,.013,.083,yellow,.004);
    box(ox,-.041,.039,.132,.064,.027,rubber);
    label(ox,-.041,.053,.118,.049,3);
    for(let j=0;j<3;j++){
        const a=ox+(j-1)*.056;
        wire([[a,.078,0],[a,.109+.013*j,.011],[a+.018,.081,.048],[ox+.039,-.021,.061]],.0036,[yellow,black,red][j]);
    }
    supportHand(b,ox+.01,-.177,.018,v(-.93,-.496,.153));
}

function gravity(b,group,materials){
    const glow=0x65faff,teal=0x236584;
    const cage=new T.Group(),rotor=builder(cage,materials);
    group.add(cage);
    const {pipe,box,wrap,wire}=b;
    pipe(-.601,.624,.079,gunmetal);
    pipe(-.679,.379,.087,teal);
    for(let j=0;j<8;j++){
        const z=-.83+j*.043;
        pipe(z,.026,.109,glow,0,0,24,.109,'lit');
        pipe(z-.018,.018,.113,graphite);
    }
    for(let j=0;j<3;j++){
        const a=tau*j/3;
        rotor.wrap(a,.136,-.752,.034,.054,.473,rubber,.009);
        rotor.wrap(a,.157,-.741,.019,.063,.447,cream,.008);
        rotor.wrap(a,.169,-.743,.006,.026,.293,teal,.004);
        rotor.wrap(a,.172,-.743,.004,.012,.241,glow,.002,'lit');
        rotor.wrap(a,.143,-.993,.063,.079,.094,steel,.009);
        rotor.wrap(a,.144,-1.039,.056,.07,.029,black,.007);
        rotor.wrap(a,.116,-1.032,.021,.049,.043,cyan,.003,'lit');
        for(const z of [-.591,-.905])bolts(rotor,a,.164,z);
    }
    for(const z of [-.472,-.895]){
        rotor.pipe(z,.065,.132,graphite);
        rotor.pipe(z+.011,.017,.14,cyan,0,0,24,.14,'lit');
        rotor.pipe(z-.014,.019,.146,steel);
    }
    rotor.build();
    pipe(-.271,.338,.138,cream);
    pipe(-.413,.068,.154,gunmetal);
    pipe(-.374,.032,.15,glow,0,0,24,.15,'lit');
    pipe(-.336,.041,.148,steel);
    pipe(-.094,.039,.144,black);
    pipe(-.064,.021,.151,teal);
    pipe(-.046,.018,.149,glow,0,0,24,.149,'lit');
    plate(b,2,.61,-.211,.137,.2,.069);
    for(const j of [0,1.19,1.85]){
        wrap(j,.142,-.211,.018,.059,.172,graphite);
        for(let i=0;i<6;i++)wrap(j,.151,-.272+i*.024,.004,.042,.012,cyan,.001,'lit');
    }
    box(0,.13,-.106,.062,.047,.446,graphite);
    reflex(b,-.151,.159);
    pipe(.061,.191,.163,graphite,0,0,16);
    for(let i=0;i<12;i++){
        const a=i*tau/12;
        wrap(a,.164,.035,.03,.067,.124,cream,.01);
        wrap(a,.18,.04,.008,.02,.088,steel,.003);
        bolts(b,a,.182,.017);
    }
    pipe(.106,.021,.183,black);
    pipe(.13,.027,.169,teal);
    pipe(.154,.041,.16,gunmetal);
    pipe(.235,.116,.149,graphite);
    pipe(.326,.173,.147,teal);
    for(let i=0;i<11;i++)pipe(.188+i*.022,.011,.154,i%3===0?cyan:gunmetal,0,0,24,.154,i%3===0?'lit':'metal');
    for(let i=0;i<8;i++){
        const a=tau*i/8;
        wrap(a,.16,.28,.024,.057,.295,graphite,.006);
        wrap(a,.175,.28,.007,.026,.26,steel,.003);
        bolts(b,a,.177,.169);
    }
    wire([[-.126,-.034,-.277],[-.175,-.074,-.251],[-.201,-.047,-.117],[-.159,-.037,.033]],.019,rubber);
    box(-.055,-.146,-.349,.089,.111,.108,black);
    supportHand(b,-.126,-.191,-.351);
    return cage;
}
