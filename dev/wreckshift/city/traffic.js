import * as T from '../vendor/three.module.min.js';

const asphalt = 0x18202d, rubber = 0x131926, white = 0xeff4f5, alloy = 0xa2b4c0;
const glass = 0x254557, trim = 0x364b59, amber = 0xffae12, scarlet = 0xf02a17;
const cube = new T.BoxGeometry(), wheel = new T.CylinderGeometry(.5, .5, 1, 16).rotateZ(Math.PI / 2);
const material = new T.MeshLambertMaterial({vertexColors: true});
const models = new Map();

// Bake all trim, lights, glazing and wheels into one indexed mesh per vehicle.
// Local +Z points forward. The top of a box can be inset to form a windshield.
function model() {
    const positions = [], colors = [], indices = [];
    const tint = new T.Color();
    function part(x, y, z, width, height, depth, color, taper = 0, rear = 0, front = 0, shape = cube) {
        const first = positions.length / 3;
        const vertices = shape.attributes.position;
        tint.setHex(color);
        for (let i = 0; i < vertices.count; i++) {
            const u = vertices.getX(i), v = vertices.getY(i), w = vertices.getZ(i);
            const t = v + .5;
            positions.push(x + u * (width - taper*t), y + v*height, z + w*depth + (w < 0 ? rear : -front)*t);
            const shine = color === glass ? .5 + t*1.6 : 1;
            colors.push(tint.r*shine, tint.g*shine, tint.b*shine);
        }
        for (const i of shape.index.array) indices.push(first + i);
    }
    function finish(height, walk = false) {
        const geometry = new T.BufferGeometry();
        geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
        geometry.setIndex(indices);
        geometry.translate(0, -height/2, 0);
        geometry.computeVertexNormals();
        if (walk) {
            // Alternating feet and opposite arm swing, without separate draw calls for limbs.
            geometry.morphAttributes.position = [-1, 1].map(step => {
                const pose = geometry.attributes.position.clone();
                for (let i=0; i<pose.count; i++) {
                    const x = pose.getX(i), y = pose.getY(i) + height/2;
                    const side = Math.sign(x)*step;
                    const stride = Math.max(0, .59-y);
                    if (Math.abs(x) > .25 && y < .99) {
                        pose.setZ(i, pose.getZ(i) - side*(1-y)*.36);
                    } else if (stride) {
                        pose.setZ(i, pose.getZ(i) + side*stride*.5);
                        if (side > 0) pose.setY(i, pose.getY(i)+stride*.14);
                    }
                }
                return pose;
            });
        }
        return geometry;
    }
    return {part, finish};
}

function vehicle(kind, paint) {
    const {part:p, finish} = model();
    const bus = kind === 'bus', van = kind === 'van', taxi = kind === 'cab';
    const width = bus ? 2.22 : van ? 2.05 : 1.86;
    const length = bus ? 7.72 : van ? 5.36 : 4.38;
    const height = bus ? 2.97 : van ? 2.62 : taxi ? 1.69 : 1.51;
    const x = width/2, z = length/2;
    const radius = bus ? .43 : van ? .375 : .335;
    const belt = bus ? 1.15 : van ? 1.03 : .91;
    const axle = z - (bus ? 1.61 : van ? 1.03 : .78);
    p(0,.29,0,width-.28,.24,length-.1,asphalt);
    p(0,(belt+.31)*.5,0,width,belt-.31,length,paint,.08,.08,.16);
    for (const end of [-1,1]) {
        p(0,.37,end*z,width-.14,.155,.09,trim);
        p(0,.47,end*(z+.05),.49,.145,.05,end===1?white:0xffbb1d);
        if (end===1) {
            p(0,.7,z-.045,width*.45,.265,.14,asphalt);
            p(0,.73,z+.03,width*.43,.037,.015,alloy);
        }
        for (const side of [-1,1]) {
            // Fenders and flush alloy rims.
            const tx = side*(x-.06), tz = end*axle;
            p(tx,.48,tz,.17,radius*1.38,2.13*radius,asphalt,0,.13,.13);
            for (const [offset, scale, c] of [[0,2,rubber],[.139,1.22,alloy],[.153,.81,trim],[.16,.43,white]]) {
                p(tx+side*offset,radius,tz,offset ? .02 : .27,scale*radius,scale*radius,c,0,0,0,wheel);
            }
            p(side*(x-.31),.72,end*(z-.055),.45,.21,.15,asphalt);
            p(side*(x-.33),.74,end*(z+.025),.345,.116,.025,end===1?0xfff9d5:scarlet);
            p(side*(x-.124),.74,end*(z+.025),.065,.116,.025,amber);
        }
    }
    if (bus) {
        p(0,1.87,0,width,1.46,length-.15,asphalt);
        p(0,2.67,0,width+.035,.24,length-.11,paint);
        p(0,2.848,-.7,1.4,.225,3.8,white);
        p(0,1.78,z-.08,width-.21,1.065,.038,glass);
        p(0,1.87,-z+.08,width-.27,.87,.038,glass);
        p(0,2.45,z-.047,.99,.072,.036,amber);
        for (const side of [-1,1]) {
            p(side*x,1.135,0,.024,.15,length-.19,white);
            for (let j = -3; j <= 3; j++) {
                const door = side===-1 && (j===0||j===3);
                p(side*x,1.86,j*1.056,.038,1.01,.964,glass);
                if (door) {
                    p(side*x,1.24,j*1.056,.09,2.09,1.02,asphalt);
                    for (const a of [-1,1]) p(side*(x+.046),1.45,j*1.056+a*.242,.02,1.5,.4,glass);
                }
            }
        }
        for (let j=-4;j<=4;j++)p(0,1.048+j*.06,-z-.01,1.2,.032,.05,asphalt);
    } else if (van) {
        p(0,1.56,-.88,width,2.05,3.61,paint,.035);
        p(0,1.53,1.73,width-.1,1.07,1.57,glass,.17,0,.46);
        p(0,2.105,1.51,width-.26,.14,1.33,paint);
        for (const side of [-1,1]) {
            p(side*x,1.48,-.88,.032,.24,3.48,0xe05b23);
            p(side*x,1.28,-.88,.032,.064,3.48,trim);
            p(side*(x-.05),1.56,.98,.12,1.13,.14,paint);
            p(side*.445,1.51,-z-.012,.853,1.65,.018,alloy);
            p(side*.445,1.53,-z-.026,.78,1.56,.018,white);
            p(side*.14,1.32,-z-.046,.08,.27,.055,trim);
        }
    } else {
        p(0,1.16,-.19,1.78,.53,3.18,glass,.303,.54,.79);
        p(0,1.451,-.31,1.505,.1,1.96,paint,.09,.09,.11);
        p(0,.922,1.67,1.737,.084,.78,paint,.055,0,.05);
        p(0,.91,-1.906,1.73,.11,.44,paint);
        for (const side of [-1,1]) {
            p(side*.814,1.161,-.32,.19,.543,.094,asphalt);
            p(side*.814,1.161,-1.385,.18,.535,.82,paint,.05,.535,0);
            p(side*.915,.82,.39,.025,.04,.18,alloy);
            p(side*.915,.82,-.79,.025,.04,.18,alloy);
            p(side*.91,.42,0,.067,.111,2.01,trim);
            if(taxi) {
                for(let j=0;j<14;j++)p(side*.925,.602+.078*(j%2),j*.14-.91,.02,.081,.14,asphalt);
            }
        }
        if (taxi) {
            p(0,1.533,-.23,.848,.068,.36,asphalt);
            p(0,1.614,-.23,.747,.165,.29,0xffd340,.08,.036,.036);
            for (let j=-2;j<=2;j++) p(j*.099,1.604,-.373,.056,.071,.3,asphalt);
        }
    }
    for (const side of [-1,1]) {
        p(side*(x+.037),belt+.135,z-(bus ? .315 : van ? .692 : 1.168),.243,.147,.175,asphalt);
    }
    return {geometry:finish(height),width:width+.11,length,height};
}

function walker(paint) {
    const {part:p,finish}=model();
    for(const side of [-1,1]){
        p(side*.136,.354,0,.127,.53,.133,trim);
        p(side*.136,.262,0,.181,.22,.186,white);
        p(side*.136,.077,.047,.21,.147,.316,asphalt);
        p(side*.326,.742,0,.127,.449,.141,trim);
        p(side*.326,.571,0,.164,.206,.179,paint);
        p(side*.326,.956,0,.186,.166,.223,white);
    }
    p(0,.8,0,.421,.456,.34,paint);
    p(0,.838,-.221,.356,.38,.148,asphalt);
    p(0,.845,.175,.203,.13,.029,white);
    p(0,1.043,0,.178,.168,.18,trim);
    p(0,1.278,0,.506,.382,.403,white,.056,.03,.03);
    p(0,1.286,.18,.449,.234,.08,asphalt);
    for(const side of [-1,1]){
        p(side*.086,1.29,.226,.047,.093,.017,0x52ffff);
        p(side*.255,1.278,0,.052,.203,.143,paint);
    }
    return {geometry:finish(1.47,true),width:.73,height:1.47,length:.61};
}

function courier(paint) {
    const {part:p,finish}=model();
    p(0,.211,0,.73,.407,.62,0xc0864e);
    p(0,.211,0,.134,.412,.631,0xf6c991);
    p(0,.556,0,.88,.26,.787,paint,.091,.052,.051);
    p(0,.509,.387,.435,.148,.113,asphalt);
    p(0,.523,.448,.161,.066,.021,0x67fbff);
    for(const i of [-1,1])for(const j of [-1,1]){
        p(i*.428,.594,j*.422,.512,.094,.135,asphalt);
        p(i*.693,.7,j*.422,.222,.222,.222,paint);
        p(i*.693,.824,j*.422,.71,.041,.087,trim);
        p(i*.812,.68,j*.422,.035,.101,.144,j===1?white:scarlet);
    }
    return {geometry:finish(.85),width:2.08,length:1.08,height:.85};
}

// Arc-length routes with rounded right turns. The six circuits use disjoint
// lanes. Only the straight sections cross, each at a signal.
function circuit(x,z,x1,z1,inset,radius) {
    const legs=[], lights=[];
    let length=0, px=x+inset+radius, pz=z+inset;
    for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
        const run=(dx?x1-x:z1-z)-2*(inset+radius);
        legs.push({x:px,z:pz,dx,dz,start:length,run});
        for(let crossing=-32;crossing<=32;crossing+=32){
            const distance=dx?(crossing-px)*dx:(crossing-pz)*dz;
            if(distance>0&&distance<run)lights.push({at:length+distance,ns:!!dz});
        }
        px+=dx*(run+radius)-dz*radius;
        pz+=dz*(run+radius)+dx*radius;
        length+=run+Math.PI*radius/2;
    }
    function sample(s,out){
        let n=3;
        while(n>0&&legs[n].start>s)n--;
        const l=legs[n], local=s-l.start;
        const turn=Math.max(0,local-l.run)/radius;
        const sn=Math.sin(turn), cs=Math.cos(turn);
        const f=Math.min(l.run,local)+sn*radius, r=(1-cs)*radius;
        out.x=l.x+f*l.dx-r*l.dz;out.z=l.z+f*l.dz+r*l.dx;
        out.dx=cs*l.dx-sn*l.dz;out.dz=cs*l.dz+sn*l.dx;
    }
    return {length,lights,legs,sample,members:[]};
}

export function traffic(scene){
    const actors=[], cars=[], probe={};
    let clock=0;
    function add(route,kind,color,at,cruise,altitude=0){
        const bot=kind==='bot', drone=kind==='drone';
        const key=kind+color;
        if(!models.has(key))models.set(key,bot?walker(color):drone?courier(color):vehicle(kind,color));
        const {geometry,width,height,length}=models.get(key);
        const mesh=new T.Mesh(geometry,material);
        mesh.receiveShadow=true;
        scene.add(mesh);
        const a={mesh,half:new T.Vector3(),active:true,type:bot||drone?'bot':'car',color,
            route,bot,drone,altitude,cruise,origin:at%route.length,number:actors.length,
            w:width*.5,h:height*.5,d:length*.5};
        actors.push(a);
        if(!bot&&!drone)cars.push(a);
        route.members.push(a);
    }

    const rides=[
        ['cab',0xffb400],['sedan',0xc3342e],['van',white],['sedan',0x1d7db6],
        ['bus',0x159999],['sedan',0xe8ecf1],['cab',0xffb400],['sedan',0x353c51],
        ['van',0x568583],['sedan',0x246e65],['bus',0x236ebc],['sedan',0xe35e18]
    ];
    // The first car in each circuit is deliberately framed in the main street.
    function fleet(bounds,n,leg,offset,first){
        const path=circuit(...bounds,2.45,4.6);
        for(let i=0;i<n;i++){
            const [kind,paint]=rides[(first+i*5)%rides.length];
            add(path,kind,paint,path.legs[leg].start+offset+i*path.length/n,kind==='bus'?8.1:9.4+(i%3)*.65);
        }
    }
    fleet([0,-64,32,64],7,3,38,0);
    fleet([-64,-64,0,64],8,1,80,1);
    fleet([-32,0,64,32],5,2,44,0);
    fleet([-32,-32,64,0],5,0,12,10);
    fleet([32,32,64,64],2,0,7,3);
    fleet([32,-64,64,-32],2,0,13,9);

    const jackets=[0x57c2c9,0xffab1a,0xe64624,0x80b849,0x3684bf];
    for(let x=-64;x<64;x+=32)for(let z=-64;z<64;z+=32){
        const path=circuit(x,z,x+32,z+32,5.18,1.63);
        const id=(x+64)/32+(z+64)/8;
        const pace=1.18+(id%3)*.14;
        add(path,'bot',jackets[id%5],id*13.9,pace);
        if(Math.abs(x+16)===16&&Math.abs(z+16)===16){
            add(path,'bot',jackets[(id+2)%5],id*13.9+path.length*.5,pace);
        }
    }
    add(circuit(-32,-32,32,32,2.4,6),'drone',amber,139,5.4,9.3);
    add(circuit(0,-64,64,64,2.4,6),'drone',white,33,6.1,11.3);

    // The sun's shadow map is cached for buildings. Use one draw call for
    // moving contact shadows and omit them on broken stretches of road.
    const alpha=new Uint8Array(32*32*4).fill(255);
    for(let i=0;i<32*32;i++){
        const x=(i%32-15.5)/15.5, z=((i>>5)-15.5)/15.5;
        alpha[4*i+3]=155*(1-T.MathUtils.smoothstep(x**4+z**4,.05,1));
    }
    const map=new T.DataTexture(alpha,32,32);
    map.minFilter=map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    const shadows=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),
        new T.MeshBasicMaterial({map,color:0x101827,transparent:true,depthWrite:false}),actors.length);
    shadows.frustumCulled=false;
    shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(shadows);
    const stamp=new T.Object3D();
    function groundShadows(){
        let n=0;
        for(const a of actors){
            if(!a.active||a.drone||a.inHole)continue;
            stamp.position.set(a.x,.019,a.z);
            stamp.rotation.y=a.mesh.rotation.y;
            stamp.scale.set(a.w*2.9,1,a.d*2.6);
            stamp.updateMatrix();
            shadows.setMatrixAt(n++,stamp.matrix);
        }
        shadows.count=n;
        shadows.instanceMatrix.needsUpdate=true;
    }

    function pose(a){
        a.route.sample(a.s,a);
        let y=a.altitude+a.h;
        if(a.bot){
            const swing=Math.sin(a.s*4.85), phase=Math.min(1,a.speed);
            y+=.041*Math.abs(swing)*phase;
            a.mesh.morphTargetInfluences[0]=Math.max(0,-swing)*phase;
            a.mesh.morphTargetInfluences[1]=Math.max(0,swing)*phase;
        }
        if(a.drone)y+=Math.sin(clock*2.7+a.number)*.14;
        a.mesh.position.set(a.x,y,a.z);
        a.mesh.rotation.set(a.drone ? .09 : 0,Math.atan2(a.dx,a.dz),0);
        const dx=Math.abs(a.dx),dz=Math.abs(a.dz);
        a.half.set(a.w*dz+a.d*dx,a.h,a.w*dx+a.d*dz);
    }
    function reset(){
        clock=0;
        for(const a of actors){
            a.active=a.mesh.visible=true;
            a.s=a.origin;a.speed=a.cruise;a.wait=a.number*.005;a.clear=Infinity;
            a.inHole=false;
            pose(a);
        }
        groundShadows();
    }

    const carProbes=[.6,2.25,4.6,7.2], footProbes=[.55,1.12];
    function drive(a,dt,player,blocked){
        const {route,cruise}=a;
        let space=Infinity;
        // A vehicle that has passed the stop line clears the junction on amber.
        if(!a.bot){
            // A stalled car or a queue on the cross street can occupy a junction
            // well after its signal changes. Yield before entering its lane.
            for(const b of cars){
                if(!b.active||a===b||a.route===b.route)continue;
                const x=b.x-a.x,z=b.z-a.z;
                if(Math.abs(x)>19||Math.abs(z)>19)continue;
                const cross=Math.abs(a.dx*b.dz-a.dz*b.dx);
                if(cross<.99)continue;
                const along=a.dx*x+a.dz*z;
                if(along>0 && Math.abs(a.dx*z-a.dz*x)<a.w+b.d+.35)
                    space=Math.min(space,Math.max(0,along-a.d-b.w-.65));
            }
            const phase=clock%16;
            for(const light of route.lights){
                const timing=light.ns?phase:(phase+8)%16;
                if(timing<6.7)continue;
                const line=(light.at-a.s+route.length)%route.length-7.35-a.d;
                if(line>=-.06)space=Math.min(space,Math.max(0,line));
            }
        }
        for(const b of route.members){
            if(b===a||!b.active)continue;
            const gap=(b.s-a.s+route.length)%route.length-a.d-b.d-(a.bot ? .42 : 1.55);
            space=Math.min(space,Math.max(0,gap));
        }
        if(player && player.y>-.5&&player.y<2*a.h+1.66){
            const x=player.x-a.x,z=player.z-a.z;
            const along=a.dx*x+a.dz*z;
            if(along>=0 && Math.abs(a.dx*z-a.dz*x)<a.w+.37)
                space=Math.min(space,Math.max(0,along-a.d-.61));
        }
        // Stagger the road probes so a crater checks only a few lanes per frame.
        a.wait-=dt;
        if(a.wait<=0 && blocked){
            a.wait=a.bot ? .32 : .12;
            a.inHole=blocked(a.x,.15,a.z);
            a.clear=Infinity;
            for(const range of a.bot ? footProbes : carProbes){
                route.sample((a.s+a.d+range)%route.length,probe);
                if(blocked(probe.x,a.h,probe.z)){
                    a.clear=range-.33;
                    break;
                }
            }
        }
        space=Math.min(space,a.clear);
        const brake=a.bot?3:7.8;
        const desired=Math.min(cruise,Math.sqrt(Math.max(0,2*brake*space)));
        a.speed+=Math.max(-brake*dt,Math.min((a.bot?2:3.85)*dt,desired-a.speed));
        const move=Math.min(space,a.speed*dt);
        if(move<.00001)a.speed=0;
        a.s=(a.s+move)%route.length;
        a.clear-=move;
    }

    function update(dt,player,blocked){
        clock+=dt;
        for(const a of actors){
            if(!a.active)continue;
            if(a.drone)a.s=(a.s+dt*a.cruise)%a.route.length;
            else drive(a,dt,player,blocked);
            pose(a);
        }
        groundShadows();
    }
    reset();
    return {actors,update,reset};
}
