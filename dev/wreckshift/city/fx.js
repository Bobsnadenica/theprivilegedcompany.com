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
            p.xy+=position.xy*a.w*vec2(1.,c.z);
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
            dust*=mix(vec3(1.),vec3(1.13,.61,.41),max(tint.z,0.));
            dust=mix(dust,vec3(.61,.85,1.)+.17*diffuse,max(-tint.z,0.));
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
            if(mode<.5||mode>3.5){
                // Camera-space forward is -Z. Preserve the quad's front
                // winding so projected streaks survive back-face culling.
                vec2 d=from.xy*to.z-to.xy*from.z;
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
            if(mode>3.5){
                float band=1.-abs(q.y);
                strength=(.29*band+.36*band*band)*smoothstep(-1.,-.51,q.x);
            }else if(mode<.5){
                float band=1.-abs(q.y);
                strength=(.25*band*band+.88*pow(band,12.))*smoothstep(-1.,-.1,q.x);
            }else{
                float d=length(q);
                if(d>1.)discard;
                if(mode>2.5){
                    // Brief glints off tumbling glass.
                    float axis=min(abs(q.x),abs(q.y));
                    strength=pow(1.-d,5.)+pow(1.-axis,24.)*(1.-d);
                }else strength=mode>1.5 ? pow(max(0.,1.-abs(d-.90)*10.),3.)
                                        : pow(1.-d,3.);
            }
            gl_FragColor=vec4(tint.rgb,tint.a*strength);
        }`);
}

// Shard proportions and taper are per instance, so glass, splinters and
// masonry share one draw call. Main debris collisions are handled by Rapier.
const shapes={
    glass:[1,.052,.74,.98],wood:[1.35,.125,.23,.69],metal:[1,.14,.56,.27],
    brick:[1,.42,.55,.09],concrete:[1,.72,.86,.27],leaf:[1,.08,.72,.55]
};
function fragments(scene,count){
    const geo=new T.BoxGeometry();
    const taper=new T.InstancedBufferAttribute(new Float32Array(count),1);
    geo.setAttribute('taper',taper.setUsage(T.DynamicDrawUsage));
    const material=new T.MeshLambertMaterial();
    material.onBeforeCompile=shader=>{
        shader.vertexShader='attribute float taper;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            transformed.z*=1.-(position.x+.5)*taper;
        `);
    };
    const bits=new T.InstancedMesh(geo,material,count);
    bits.count=0;bits.frustumCulled=false;
    bits.instanceMatrix.setUsage(T.DynamicDrawUsage);
    bits.setColorAt(0,new T.Color());
    bits.instanceColor.setUsage(T.DynamicDrawUsage);
    scene.add(bits);
    return {bits,taper};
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
    const {bits,taper}=fragments(scene,chips.items.length);
    const vents=pool(low?3:6);
    const lamp=new T.PointLight(0xff9f4b,0,20,2);
    scene.add(lamp);
    const visible=[],forward=V(),tmp=V(),obj=new T.Object3D(),color=new T.Color();
    const sun=V(-.72,.92,.48).normalize(),normal=V();
    const budget=n=>Math.ceil(n*(low?.6:1));
    function puff(p,life,size,dust,heat,opacity){
        const c=clouds.add(p,life);
        c.size=size;c.dust=dust;c.heat=heat;c.opacity=opacity;c.tone=0;c.stretch=1;
        c.angle=rand()*tau;c.spin=spread()*.78;
        c.v.set(0,0,0);
        return c;
    }
    function ray(p,mode,life,width,cold,power){
        const s=sparks.add(p,life);
        s.mode=mode;s.width=width;s.cold=cold;s.power=power;s.fixed=false;s.water=false;
        s.v.set(0,0,0);
        return s;
    }
    function shards(p,hex,count,material){
        const shape=shapes[material]||shapes.concrete,glass=material==='glass';
        const brick=material==='brick',heavy=brick||material==='concrete';
        const speed=glass?9:heavy?5:7;
        for(let i=0;i<budget(count);i++){
            const item=chips.add(p,1.1+rand()*1.2);
            item.v.set(spread()*speed,rand()*8-1,spread()*speed);
            item.size=(glass?.058:.047)+rand()**2*(brick?.29:glass?.31:.23);
            item.spin=spread()*15;item.phase=rand()*tau;item.lastGlint=0;
            item.shape=shape;
            item.kickup=heavy&&i%7===0;
            item.hex=hex;
        }
        if(brick||glass){
            const c=puff(p,brick?.83:.44,brick?2.45:1.55,1,0,brick?.63:.26);
            c.v.set(spread()*3,rand()*2,spread()*3);
            c.tone=brick?.93:-1;
        }
        if(material==='metal')scatter(p,5,12,false);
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
    function vent(p,water,r=0){
        const source=vents.add(p,water?3.5:4.7+rand()*1.7);
        const angle=rand()*tau;
        source.water=water;
        source.next=source.smoke=0;
        source.v.set(Math.cos(angle),0,Math.sin(angle));
        if(water)source.p.y=.03;
        else{
            // Burning debris lands beside the crater even for a vehicle
            // detonating in mid-air.
            source.p.addScaledVector(source.v,r*.56);
            source.v.y=-1;
        }
    }
    function updateVents(dt){
        for(const source of vents.items){
            if(!source.life)continue;
            source.age+=dt;
            if(source.age>source.life){source.life=0;continue;}
            const {p,v,water}=source;
            const strength=clamp((source.life-source.age)*.82);
            if(!water){
                v.y-=9.81*dt;
                p.y=Math.max(.15,p.y+v.y*dt);
            }
            if(source.age>=source.next){
                source.next=source.age+(water?.035:.078)*(low?1.42:1);
                if(water){
                    for(let i=0;i<3;i++){
                        const jet=ray(p,4,1.7,.16+rand()*.13,true,.5*strength);
                        jet.water=true;
                        const spray=i?1.32:.17;
                        jet.v.set(v.x*1.6+spread()*spray,(8+spread()*spray)*strength,v.z*1.6+spread()*spray);
                    }
                }else{
                    const c=puff(p,.42+rand()*.27,1.12+rand()*.78,.06,1.28,.97*strength);
                    c.stretch=1.5;
                    c.p.x+=spread()*.62;c.p.z+=spread()*.62;
                    c.v.set(spread(),3+rand()*2,spread());
                    ray(c.p,1,.21,3.8,false,.92*strength);
                    const ember=ray(c.p,0,.7+rand()*.4,.057,false,1.21*strength);
                    ember.v.set(spread()*2,3+rand()*6,spread()*2);
                }
            }
            if(source.age>=source.smoke){
                source.smoke=source.age+(low?.24:.16);
                if(water){
                    const mist=puff(p,.92,1.6,1,0,.33*strength);
                    mist.p.addScaledVector(v,.8);
                    mist.p.y+=strength*2.15;
                    mist.tone=-1;
                    mist.v.set(spread()*2,1.2,spread()*2);
                }else{
                    const smoke=puff(p,2.4,2.2+rand()*1.68,.07,.07,.72*strength);
                    smoke.p.y+=.74;
                    smoke.v.set(spread()*1.1,5.6,spread());
                    smoke.stretch=1.28;
                }
            }
        }
    }
    function event(type,p,a,b=0,material){
        if(type==='shards'){shards(p,a,b,material);return;}
        if(type==='hydrant'){vent(p,true);return;}
        if(type==='fuel')vent(p,false,a);
        const structural=type==='collapse'||type==='crash';
        const shot=type==='shot',cold=type==='pulse',dust=structural||type==='impact';
        const r=structural?Math.min(12,7+a*.17):a;
        if(dust){
            // Weight pushes a low rolling front out along the street.
            const n=budget(structural?23:10);
            for(let i=0;i<n;i++){
                const angle=i*tau/n, dx=Math.cos(angle),dz=Math.sin(angle);
                const c=puff(p,1.35+rand()*1.56,r*(.48+rand()*.78),.61+rand()*.39,0,.73);
                c.p.y=Math.max(.15,p.y-r*.14)+rand()*.9;
                if(structural){c.p.x+=dx*5.7;c.p.z+=dz*5.7;}
                c.age=-rand()*.13;
                c.stretch=.54+rand()*.42;
                c.v.set(dx*r*1.23,.65+rand()*r*.29,dz*r*1.23);
                if(structural&&i%3===0){
                    // The initial low pressure wave rolls under the slower,
                    // taller column of dust falling off the façade.
                    const column=puff(c.p,2.5+rand()*.62,6+rand()*2,.84,0,.59);
                    column.age=-.19-rand()*.35;
                    column.stretch=1.62;
                    column.v.set(dx*3,8+rand()*7,dz*3);
                    tmp.copy(c.p).addScaledVector(column.v,.66);
                    shards(tmp,0x938776,4,'concrete');
                }
            }
            shards(p,0x897864,21,'concrete');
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
            if(t<0)continue;
            c.p.addScaledVector(c.v,dt);
            c.v.multiplyScalar(Math.exp(-dt*2.7));
            c.p.y+=dt*(.31+c.size*.23)*c.stretch;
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
            b.setXYZW(i,heat,item.dust,item.tone,alpha);
            c.setXYZ(i,Math.cos(item.angle),Math.sin(item.angle),item.stretch);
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
            if(s.mode&&s.mode!==4){
                width*=s.mode===2?(1-t*t):(.49+.51*(1-Math.exp(-21*s.age)));
                intensity*=clamp(tmp.subVectors(s.p,camera.position).dot(forward)/width*2.1);
                tmp.copy(s.p);
            }else if(s.fixed){
                tmp.copy(s.v);
                if(!s.cold)s.p.lerp(s.v,t*.29);
            }else{
                s.v.y-=dt*(s.water?9.81:11);
                s.v.multiplyScalar(Math.exp(-dt*(s.water?.24:1.6)));
                s.p.addScaledVector(s.v,dt);
                if(s.p.y<0&&s.v.y<0){
                    if(s.water){s.life=0;continue;}
                    s.p.y=0;s.v.y*=-.38;
                }
                tmp.copy(s.p).addScaledVector(s.v,s.water?-.096:-.074);
                width*=1-t*.61;
            }
            a.setXYZW(n,tmp.x,tmp.y,tmp.z,width);
            b.setXYZW(n,s.p.x,s.p.y,s.p.z,s.mode);
            const white=s.mode===3?.87:s.water?.6:s.mode===1?.43:.15;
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
            const [x,y,z,cut]=item.shape;
            const glass=item.shape===shapes.glass;
            item.v.y-=dt*9.81;
            if(glass||item.shape===shapes.leaf)item.v.multiplyScalar(Math.exp(-dt*.83));
            item.p.addScaledVector(item.v,dt);
            if(item.p.y<item.size*y*.5&&item.v.y<0){
                item.p.y=item.size*y*.5;
                if(item.kickup&&item.v.y<-3){
                    const dust=puff(item.p,.59,.63+rand()*.65,1,0,.54);
                    dust.v.copy(item.v).multiplyScalar(.22);
                    dust.v.y=1.6;
                    if(item.shape===shapes.brick)dust.tone=.78;
                }
                item.kickup=false;
                item.v.y*=-.36;item.v.multiplyScalar(.71);item.spin*=.7;
            }
            obj.position.copy(item.p);
            item.phase+=item.spin*dt;
            obj.rotation.set(item.phase,item.phase*.62,item.phase*1.65);
            obj.scale.set(x,y,z).multiplyScalar(item.size*clamp((1-t)*4));
            obj.updateMatrix();
            color.setHex(item.hex);
            if(glass){
                // The normal of the long, flat face catches the sun only
                // when it bisects the viewing and lighting directions.
                normal.set(0,1,0).applyQuaternion(obj.quaternion);
                tmp.subVectors(camera.position,item.p).normalize().add(sun).normalize();
                const shine=clamp((Math.abs(normal.dot(tmp))-.88)*9);
                color.setRGB(.16+shine,.48+shine,.64+shine);
                if(shine>.79&&item.age>=item.lastGlint&&Math.abs(item.spin)>1){
                    ray(item.p,3,.115,.44+item.size*1.7,true,1.58);
                    item.lastGlint=item.age+.18;
                }
            }
            bits.setMatrixAt(n,obj.matrix);
            taper.setX(n,cut);
            bits.setColorAt(n++,color);
        }
        bits.count=n;
        if(n)bits.instanceMatrix.needsUpdate=bits.instanceColor.needsUpdate=taper.needsUpdate=true;
    }
    function update(dt){
        lamp.intensity*=Math.exp(-dt*15.3);
        if(lamp.intensity<.1)lamp.intensity=0;
        updateVents(dt);
        updateChips(dt);
        updateClouds(dt);
        updateSparks(dt);
    }
    return {event,update,tracer,trail};
}
