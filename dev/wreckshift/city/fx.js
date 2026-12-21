import * as T from '../vendor/three.module.min.js';

const rand=Math.random, spread=()=>rand()*2-1, tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const V=(x,y,z)=>new T.Vector3(x,y,z);

// Bake the density, lighting and turbulence fields just once. The same billow
// cools through white, amber and soot without switching animation frames.
let plume;
function cloudMap(){
    if(plume)return plume;
    const size=192, data=new Uint8Array(size*size*4);
    const field=Float32Array.from({length:256*256},rand);
    const sample=(x,y)=>field[(x&255)+((y&255)<<8)];
    const mix=(a,b,t)=>a+(b-a)*t;
    const smooth=x=>x*x*(3-2*x);
    function noise(x,y){
        const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
        return mix(mix(sample(i,j),sample(i+1,j),u),mix(sample(i,j+1),sample(i+1,j+1),u),v);
    }
    for(let i=0;i<size*size;i++){
        const x=(i%size+.5)*2/size-1,y=((i/size|0)+.5)*2/size-1;
        const r=Math.sqrt(x*x+y*y), j=i*4;
        let n=0,f=3.7,amp=.48;
        for(let l=0;l<6;l++){
            n+=amp*(noise(x*f+l*9,y*f)-.5);
            f*=2.02;amp*=.57;
        }
        const density=clamp((.88-r+n*.70)*2.1);
        data[j]=255*density;
        data[j+1]=255*clamp(.53+n*1.52);
        data[j+2]=255*clamp(1-r);
        data[j+3]=255*smooth(density)*clamp((1-r)*9);
    }
    plume=new T.DataTexture(data,size,size);
    plume.generateMipmaps=true;
    plume.magFilter=T.LinearFilter;
    plume.minFilter=T.LinearMipmapLinearFilter;
    plume.needsUpdate=true;
    return plume;
}

// One camera-facing quad batch per blend mode. Colours below are display
// values for the city's direct sRGB framebuffer.
function batch(scene,limit,additive,vertexShader,fragmentShader){
    const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    const attrs=['a','b','c'].map(key=>{
        const attr=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
        geometry.setAttribute(key,attr.setUsage(T.DynamicDrawUsage));
        return attr;
    });
    const material=new T.ShaderMaterial({
        uniforms:{plume:{value:cloudMap()}},transparent:true,depthWrite:false,
        blending:additive?T.AdditiveBlending:T.NormalBlending,
        vertexShader:'attribute vec4 a,b,c;varying vec2 q;varying vec4 tint;\n'+vertexShader,
        fragmentShader:'varying vec2 q;varying vec4 tint;\n'+fragmentShader
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.renderOrder=additive?7:6;
    scene.add(mesh);
    return {attrs,finish(count){
        mesh.visible=!!count;
        geometry.instanceCount=count;
        if(count)for(const attr of attrs)attr.needsUpdate=true;
    }};
}

function billows(scene,limit){
    return batch(scene,limit,false,`
        varying vec2 uvCloud;
        void main(){
            q=position.xy*2.;
            uvCloud=mat2(c.x,c.y,-c.y,c.x)*position.xy+.5;
            vec4 p=modelViewMatrix*vec4(a.xyz,1.);
            p.xy+=position.xy*a.w;
            tint=b;
            gl_Position=projectionMatrix*p;
        }`,`
        uniform sampler2D plume;
        varying vec2 uvCloud;
        void main(){
            vec4 tex=texture2D(plume,uvCloud);
            float alpha=tex.a*tint.a;
            if(alpha<.005)discard;
            float density=tex.r, turbulence=tex.g;
            float diffuse=clamp(.5+.43*q.y-.18*q.x+.71*(turbulence-.5),0.,1.);
            vec3 soot=mix(vec3(.073,.065,.062),vec3(.39,.385,.39),diffuse);
            vec3 dust=mix(vec3(.38,.343,.315),vec3(.93,.88,.79),diffuse);
            vec3 col=mix(soot,dust,tint.y);
            float heat=abs(tint.x)*(.68*tex.b+.55*turbulence+.26*density);
            vec3 flames=mix(vec3(.92,.10,.018),vec3(1.,.61,.045),smoothstep(.24,.63,heat));
            if(tint.x<0.)flames=mix(vec3(.03,.24,.68),vec3(.06,.97,1.),smoothstep(.16,.62,heat));
            flames=mix(flames,vec3(1.,1.,.88),smoothstep(.61,.96,heat));
            col=mix(col,flames,smoothstep(.04,.31,heat));
            gl_FragColor=vec4(col,alpha);
        }`);
}

function lights(scene,limit){
    return batch(scene,limit,true,`
        varying float mode;
        void main(){
            vec4 from=modelViewMatrix*vec4(a.xyz,1.),to=modelViewMatrix*vec4(b.xyz,1.);
            tint=c;
            q=position.xy*2.;
            mode=b.w;
            vec4 p=from;
            if(mode<.5){
                vec2 d=to.xy*from.z-from.xy*to.z;
                vec2 side=vec2(-d.y,d.x)/max(.000001,length(d));
                p=mix(from,to,uv.x);
                p.xy+=side*position.y*a.w;
            }else{
                p.xy+=position.xy*a.w;
            }
            gl_Position=projectionMatrix*p;
        }`,`
        varying float mode;
        void main(){
            float strength;
            if(mode<.5){
                float band=1.-abs(q.y);
                strength=(.25*band*band+.88*pow(band,12.))*smoothstep(-1.,-.1,q.x);
            }else{
                float d=length(q);
                if(d>1.)discard;
                strength=mode>1.5 ? pow(max(0.,1.-abs(d-.90)*10.),3.)
                                 : pow(1.-d,3.);
            }
            gl_FragColor=vec4(tint.rgb,tint.a*strength);
        }`);
}

// Fixed pools keep chain reactions bounded and reuse the oldest slots.
function pool(size){
    const items=Array.from({length:size},()=>({p:V(),v:V(),life:0}));
    let cursor=0;
    return {items,add(p,life){
        const item=items[cursor++%size];
        item.p.copy(p);item.life=life;item.age=0;
        return item;
    }};
}

export function effects(scene,camera){
    const low=matchMedia('(pointer:coarse)').matches;
    const clouds=pool(low?76:144), sparks=pool(low?128:272),chips=pool(low?144:300);
    const haze=billows(scene,clouds.items.length),glow=lights(scene,sparks.items.length);
    const bits=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),chips.items.length);
    bits.count=0;bits.frustumCulled=false;
    bits.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(bits);
    const lamp=new T.PointLight(0xff9f4b,0,20,2);
    scene.add(lamp);
    const visible=[],forward=V(),tmp=V(),obj=new T.Object3D(),color=new T.Color();
    const budget=n=>Math.ceil(n*(low?.6:1));
    function puff(p,life,size,dust,heat,opacity){
        const c=clouds.add(p,life);
        c.size=size;c.dust=dust;c.heat=heat;c.opacity=opacity;
        c.angle=rand()*tau;c.spin=spread()*.78;
        c.v.set(0,0,0);
        return c;
    }
    function ray(p,mode,life,width,cold,power){
        const s=sparks.add(p,life);
        s.mode=mode;s.width=width;s.cold=cold;s.power=power;s.fixed=false;
        s.v.set(0,0,0);
        return s;
    }
    function shards(p,hex,count){
        for(let i=0;i<budget(count);i++){
            const item=chips.add(p,.68+rand()*1.14);
            item.v.set(spread()*6,rand()*8-1,spread()*6);
            item.size=.04+Math.pow(rand(),2)*.24;
            item.spin=spread()*11;
            item.hex=hex;
        }
    }
    function scatter(p,n,speed,cold){
        for(let i=0;i<budget(n);i++){
            const s=ray(p,0,.24+rand()*.63,.066+rand()*.14,cold,1.35);
            s.v.set(spread(),spread()+.45,spread()).normalize().multiplyScalar(speed*(.47+rand()*.79));
            if(cold){
                s.p.addScaledVector(s.v,.31);
                s.v.negate().multiplyScalar(1.37);
                s.life=.32;
            }
        }
    }
    function event(type,p,a,b=0){
        if(type==='shards'){shards(p,a,b);return;}
        const structural=type==='collapse'||type==='crash';
        const shot=type==='shot',cold=type==='pulse',dust=structural||type==='impact';
        const r=structural?Math.min(12,7+a*.17):a;
        if(dust){
            // Weight pushes a low rolling front out along the street.
            const n=budget(structural?23:10);
            for(let i=0;i<n;i++){
                const angle=i*tau/n, dx=Math.cos(angle),dz=Math.sin(angle);
                const c=puff(p,1.35+rand()*1.56,r*(.48+rand()*.78),.61+rand()*.39,0,.84);
                c.p.y=Math.max(.15,p.y-r*.14)+rand()*.9;
                if(structural){c.p.x+=dx*5.7;c.p.z+=dz*5.7;}
                c.v.set(dx*r*1.23,1.1+rand()*r*.59,dz*r*1.23);
            }
            shards(p,0x897864,21);
            scatter(p,10,r*1.53,false);
            return;
        }
        const n=budget(shot?2:cold?10:17);
        for(let i=0;i<n;i++){
            const size=r*(.53+rand()*.56),flame=i===0?1.9:.65+rand()*.98;
            const c=shot?puff(p,.28+rand()*.32,size,.92,.35,.68):
                cold?puff(p,.55+rand()*.5,size,.53,-flame,.68):
                puff(p,1.28+rand()*1.48,size,.06+rand()*.29,flame,.98);
            c.v.set(spread(),spread()+.5,spread()).normalize().multiplyScalar(r*(i?1.06+rand()*.88:.26));
            if(cold){c.p.addScaledVector(c.v,.38);c.v.multiplyScalar(-1.48);}
        }
        if(!shot&&b>0){
            for(let i=0;i<budget(7);i++){
                const c=puff(p,1+rand()*.95,r*.8,.92,0,.58);
                c.v.set(spread()*r*2,rand()*1.9,spread()*r*2);
            }
        }
        scatter(p,shot?7:54,shot?9:r*4.28,cold);
        ray(p,1,shot?.105:.38,r*3.3,cold,1.35);
        if(cold)ray(p,2,.37,2*r,true,1.21);
        const intensity=shot?8:17*r*r;
        if(lamp.intensity<intensity){
            lamp.position.copy(p);
            lamp.position.lerp(camera.position,Math.min(.28,.65/Math.max(.01,p.distanceTo(camera.position))));
            lamp.intensity=intensity;
            lamp.distance=3*r;
            lamp.color.setHex(cold?0x49efff:0xff9b3a);
        }
    }
    function trail(pos){
        const c=puff(pos,.43+rand()*.22,.68+rand()*.43,.87,.49,.5);
        c.v.set(spread()*.32,rand()*.51,spread()*.32);
    }
    function tracer(start,end,kind){
        const pulse=kind==='pulse';
        const s=ray(start,0,pulse?.2:.078,pulse?.56:.134,pulse,1.72);
        s.v.copy(end);
        s.fixed=true;
    }
    function updateClouds(dt){
        visible.length=0;
        camera.getWorldDirection(forward);
        for(const c of clouds.items){
            if(!c.life)continue;
            c.age+=dt;
            const t=c.age/c.life;
            if(t>=1){c.life=0;continue;}
            c.p.addScaledVector(c.v,dt);
            c.v.multiplyScalar(Math.exp(-dt*2.7));
            c.p.y+=dt*(.31+c.size*.23);
            c.p.x+=dt*c.age*.44;
            c.angle+=dt*c.spin;
            c.depth=tmp.subVectors(c.p,camera.position).dot(forward);
            c.width=c.size*(.21+.53*(1-Math.exp(-11*c.age))+.65*t);
            if(c.depth>c.width*.46)visible.push(c);
        }
        // Render back to front and fade out near the eye to bound overdraw.
        visible.sort((a,b)=>b.depth-a.depth);
        const [a,b,c]=haze.attrs;
        for(let i=0;i<visible.length;i++){
            const item=visible[i],t=item.age/item.life;
            const heat=item.heat*Math.exp(-(item.heat<0?4.6:3.85)*item.age);
            const alpha=item.opacity*(1-t*t)*(1-t*t)*clamp((item.depth/item.width-.46)*1.58);
            a.setXYZW(i,item.p.x,item.p.y,item.p.z,item.width);
            b.setXYZW(i,heat,item.dust,0,alpha);
            c.setXY(i,Math.cos(item.angle),Math.sin(item.angle));
        }
        haze.finish(visible.length);
    }
    function updateSparks(dt){
        let n=0;
        const [a,b,c]=glow.attrs;
        for(const s of sparks.items){
            if(!s.life)continue;
            s.age+=dt;
            const t=s.age/s.life;
            if(t>=1){s.life=0;continue;}
            let intensity=s.power*(1-t),width=s.width;
            if(s.mode){
                width*=s.mode===2?(1-t*t):(.49+.51*(1-Math.exp(-21*s.age)));
                intensity*=clamp(tmp.subVectors(s.p,camera.position).dot(forward)/width*2.1);
                tmp.copy(s.p);
            }else if(s.fixed){
                tmp.copy(s.v);
                if(!s.cold)s.p.lerp(s.v,t*.29);
            }else{
                s.v.y-=dt*11;
                s.v.multiplyScalar(Math.exp(-dt*1.6));
                s.p.addScaledVector(s.v,dt);
                if(s.p.y<0&&s.v.y<0){
                    s.p.y=0;s.v.y*=-.38;
                }
                tmp.copy(s.p).addScaledVector(s.v,-.074);
                width*=1-t*.61;
            }
            a.setXYZW(n,tmp.x,tmp.y,tmp.z,width);
            b.setXYZW(n,s.p.x,s.p.y,s.p.z,s.mode);
            const white=s.mode===1?.43:.15;
            c.setXYZW(n,s.cold?white:1,s.cold?.81:.59,s.cold?1:white,intensity);
            n++;
        }
        glow.finish(n);
    }
    function updateChips(dt){
        let n=0;
        for(const item of chips.items){
            if(!item.life)continue;
            item.age+=dt;
            const t=item.age/item.life;
            if(t>=1){item.life=0;continue;}
            item.v.y-=dt*13;
            item.p.addScaledVector(item.v,dt);
            if(item.p.y<0&&item.v.y<0){
                item.p.y=0;item.v.y*=-.36;item.v.multiplyScalar(.71);item.spin*=.7;
            }
            obj.position.copy(item.p);
            obj.rotation.set(item.spin*item.age,item.spin+t*3,item.spin*2-t*5);
            obj.scale.set(1,.31,.64).multiplyScalar(item.size*clamp((1-t)*4));
            obj.updateMatrix();
            bits.setMatrixAt(n,obj.matrix);
            bits.setColorAt(n++,color.setHex(item.hex));
        }
        bits.count=n;
        if(n)bits.instanceMatrix.needsUpdate=bits.instanceColor.needsUpdate=true;
    }
    function update(dt){
        lamp.intensity*=Math.exp(-dt*15.3);
        if(lamp.intensity<.1)lamp.intensity=0;
        updateClouds(dt);
        updateSparks(dt);
        updateChips(dt);
    }
    return {event,update,tracer,trail};
}
