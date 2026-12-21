import * as T from '../vendor/three.module.min.js';

const vec=()=>new T.Vector3(),random=Math.random,spin=Math.PI*2;
const amber=0xff7312,red=0xff361b,yellow=0xffc545,lime=0xd4ff47,violet=0x9a3dff,ice=0x70e9ff;
const LINE=0,SPARK=1,FLASH=2,RING=3,GROUND=4,RETICLE=5;

// Streaks, flashes, shock waves and the rotating targeting reticle are
// instances of a single quad. Use the same display colours as the main FX.
function lights(scene,limit){
    const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
    const [a,b,c]=['origin','other','tint'].map(name=>{
        const attr=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
        geometry.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
        return attr;
    });
    const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
        blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
        vertexShader:`
            attribute vec4 origin,other,tint;
            varying vec2 q;
            varying vec4 color;
            varying vec3 effect;
            void main(){
                q=position.xy*2.;
                color=tint;
                effect=vec3(other.w,other.x,other.y);
                vec4 p=modelViewMatrix*vec4(origin.xyz,1.);
                if(other.w<1.5){
                    vec4 endPoint=modelViewMatrix*vec4(other.xyz,1.);
                    vec2 d=p.xy*endPoint.z-endPoint.xy*p.z;
                    vec2 perp=vec2(-d.y,d.x)/max(.000001,length(d));
                    p=mix(p,endPoint,uv.x);
                    // Prevent thin tracers disappearing at range.
                    p.xy+=perp*position.y*max(origin.w,-p.z*.008);
                }else if(other.w>2.5&&other.w<4.5){
                    p+=modelViewMatrix*vec4(position.x*origin.w,0.,position.y*origin.w,0.);
                }else{
                    p.xy+=position.xy*origin.w;
                }
                gl_Position=projectionMatrix*p;
            }`,
        fragmentShader:`
            varying vec2 q;
            varying vec4 color;
            varying vec3 effect;
            const float TAU=6.2831853;
            void main(){
                vec3 rgb=color.rgb;
                float mode=effect.x;
                float power,alpha;
                if(mode<1.5){
                    float y=abs(q.y);
                    float band=max(0.,1.-y);
                    float centre=1.-smoothstep(.0,.32,y);
                    float falloff=mode<.5?1.:smoothstep(-1.,.61,q.x);
                    power=(.53*band*band+.66*centre)*falloff;
                    alpha=(.30*band*band+.66*centre)*falloff;
                    rgb=mix(rgb,vec3(1.,.98,.93),1.-smoothstep(.0,.135,y));
                }else if(mode<2.5){
                    float d=length(q);
                    float glow=max(0.,1.-d);
                    float halo=max(0.,1.-min(abs(q.x),abs(q.y))*1.6);
                    power=pow(glow,3.)+.44*pow(halo,35.)*glow;
                    alpha=power*.36;
                    rgb=mix(rgb,vec3(1.),pow(glow,11.));
                }else{
                    float r=length(q);
                    float aa=clamp(fwidth(r),.001,.065);
                    if(r>1.)discard;
                    if(mode<3.5){
                        float band=abs(r-.87);
                        power=exp(-19.*band)*.62+1.-smoothstep(.012,.019+aa,band);
                        alpha=power*.45;
                    }else{
                        // Countdown sweeps clockwise; outer notches and four
                        // brackets stay visible when the ground is edge-on.
                        float angle=atan(q.x,q.y+.00001)/TAU;
                        float t=effect.y;
                        float a=fract(angle+effect.z);
                        float ticks=step(.73,fract(a*24.));
                        float bracket=step(.54,fract(a*4.));
                        float ring=1.-smoothstep(.016,.017+aa,abs(r-.82));
                        float rim=1.-smoothstep(.026,.027+aa,abs(r-.95));
                        float dots=1.-smoothstep(.041,.042+aa,abs(r-.68));
                        float charge=1.-smoothstep(.011,.012+aa,abs(r-.13-.38*t));
                        float progress=step(fract(angle),t);
                        float line=ring*(.28+progress*.72)+rim*bracket+dots*ticks*.8+charge*.85;
                        float glow=max(.0,1.-abs(r-.82)*6.);
                        power=line+.28*glow;
                        alpha=line*.79+.21*glow;
                        rgb=mix(rgb,vec3(.82,.92,1.),ring*progress*.88+charge*.42);
                    }
                }
                gl_FragColor=vec4(rgb*power*color.a,min(.99,alpha*color.a));
            }`
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.renderOrder=8;mesh.frustumCulled=false;mesh.visible=false;
    scene.add(mesh);
    let used=0;
    function put(type,at,end,size,rgb,strength){
        if(used===limit||strength<.01)return;
        a.setXYZW(used,at.x,at.y,at.z,size);
        b.setXYZW(used,end.x,end.y,end.z,type);
        c.setXYZW(used,(rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255,strength);
        used++;
    }
    function finish(){
        geometry.instanceCount=used;
        mesh.visible=used!==0;
        if(used)for(const attr of [a,b,c]){
            attr.clearUpdateRanges();
            attr.addUpdateRange(0,4*used);
            attr.needsUpdate=true;
        }
        used=0;
    }
    return {put,finish};
}

export function weaponFX(scene,camera){
    const small=matchMedia('(pointer:coarse)').matches;
    const {put,finish}=lights(scene,small?224:420);
    const sparks=Array.from({length:small?76:150},()=>({p:vec(),v:vec(),life:0}));
    // Longer-lived flashes are sampled at render time, not simulation step time.
    const trails=Array.from({length:64},()=>({a:vec(),b:vec(),life:0}));
    const a=vec(),b=vec(),hit=vec(),up=vec().set(0,1,0);
    const count=n=>small?Math.ceil(n*.55):n;
    let particle=0,trail=0,clock=0,cutting=false;
    function linger(kind,p,end,life,width,color){
        const fx=trails[trail++%trails.length];
        fx.a.copy(p);fx.b.copy(end);fx.age=0;fx.kind=kind;fx.life=life;fx.width=width;fx.color=color;
    }
    function spray(p,num,speed,width,color){
        for(let i=0;i<num;i++){
            const item=sparks[particle++%sparks.length];
            item.p.copy(p);
            const theta=random()*spin,r=speed*(.2+.8*random());
            item.v.set(Math.sin(theta)*r,(random()-.16)*speed,Math.cos(theta)*r);
            item.age=0;item.life=.15+.32*random();
            item.width=width*(.72+.54*random());
            item.color=color;
        }
    }
    function impact(p){
        // Move sparks just off the struck surface to avoid clipping them.
        return hit.copy(p).lerp(camera.position,Math.min(.13,.12/Math.max(.01,camera.position.distanceTo(p))));
    }
    function beam(start,end,contact=true){
        const power=.91+.08*Math.sin(clock*49);
        put(LINE,start,end,.151,amber,power*.85);
        put(LINE,start,end,.034,yellow,power);
        if(!contact)return;
        const p=impact(end);
        put(FLASH,p,p,1.5,amber,1.36);
        put(FLASH,p,p,.47,0xffdb94,1.2);
        cutting=true;
    }
    function scatter(start,ends){
        for(const end of ends){
            linger(SPARK,start,end,.115,.086,red);
            const p=impact(end);
            linger(FLASH,p,p,.105,.76,amber);
            spray(p,count(3),6,.05,yellow);
        }
        linger(FLASH,start,start,.096,.68,amber);
    }
    function burst(p){
        linger(FLASH,p,p,.24,5.9,amber);
        linger(FLASH,p,p,.14,3.8,lime);
        linger(RING,p,p,.32,9.3,lime);
        spray(p,count(33),14,.094,lime);
        spray(p,count(17),11,.11,amber);
    }
    function mark(point,remaining){
        const t=Math.max(0,Math.min(1,remaining/1.65));
        const p=impact(point);
        const speed=clock*.17;
        const radius=Math.min(8.7,1.4+p.distanceTo(camera.position)*.095);
        a.copy(p);a.y+=.05;
        b.set(t,speed,0);
        put(GROUND,a,b,radius*2,violet,1.2);
        // Keep a small upright sight on façades even at street level.
        put(RETICLE,p,b,radius*.61,violet,1.05);
        put(FLASH,p,p,radius*.84,violet,.84);
        b.copy(p);b.y=176;
        put(LINE,p,b,.12+(1-t)*.24,violet,.89);
        for(let i=0;i<6;i++){
            const theta=speed*6+i*spin/6;
            const off=radius*(.29+t*.62);
            a.set(p.x+off*Math.cos(theta),p.y,p.z+off*Math.sin(theta));
            b.copy(a);b.y+=.31+(1-t)*.7;
            put(SPARK,b,a,.105,ice,.92);
        }
    }
    function strike(point,top){
        const p=impact(point);
        a.set(p.x,top,p.z);
        linger(LINE,p,a,.56,6.8,violet);
        linger(FLASH,p,p,.43,17,violet);
        linger(FLASH,p,p,.22,10,ice);
        linger(RING,p,p,.54,32,ice);
        spray(p,count(72),29,.19,violet);
        spray(p,count(32),22,.11,ice);
    }
    function lance(fx,t){
        const p=fx.a,top=fx.b,core=1-t*t;
        put(LINE,p,top,fx.width*core,violet,1.1*(1-t));
        put(LINE,p,top,2.4*core,0xd78aff,1.14*core);
        put(LINE,p,top,.88*core,0xf5ebff,.96*core);
        // A sheath of spiralling plasma peels away from the core.
        const n=small?20:36;
        const h=Math.min(top.y-p.y,59);
        for(let j=0;j<2;j++){
            for(let i=0;i<=n;i++){
                const v=i/n;
                const theta=(v*2+t+j*.5)*spin;
                const radius=(.81+1.93*t)*(1+v);
                b.set(p.x+radius*Math.cos(theta),p.y+h*v,p.z+radius*Math.sin(theta));
                if(i>0)put(LINE,a,b,.37*core,j?ice:violet,(1-v)*core);
                a.copy(b);
            }
        }
    }
    function update(dt){
        clock+=dt;
        if(cutting){
            spray(hit,count(Math.min(9,Math.ceil(dt*230))),6.7,.048,random()>.5?amber:yellow);
            cutting=false;
        }
        for(const fx of trails){
            if(!fx.life)continue;
            const t=fx.age/fx.life;
            if(fx.kind===LINE)lance(fx,t);
            else if(fx.kind===RING)put(RING,fx.a,fx.a,fx.width*(.08+t),fx.color,1.24*(1-t));
            else{
                a.lerpVectors(fx.a,fx.b,t*.88);
                put(fx.kind,a,fx.b,fx.width*(1+t*.42),fx.color,(1-t)*1.31);
            }
            fx.age+=dt;
            if(fx.age>=fx.life)fx.life=0;
        }
        for(const s of sparks){
            if(!s.life)continue;
            const t=s.age/s.life;
            a.copy(s.p).addScaledVector(s.v,-.024);
            put(SPARK,a,s.p,s.width,s.color,1.18*(1-t));
            s.v.y-=19*dt;s.p.addScaledVector(s.v,dt);
            s.age+=dt;
            if(s.age>=s.life||s.p.y< -1.6)s.life=0;
        }
        finish();
    }
    return {beam,scatter,burst,mark,strike,update};
}
