import * as T from '../vendor/three.module.min.js';

import {scars} from './scars.js';

const materials=['concrete','metal','brick','glass','light','wood','sign','road','leaf'];
const box=new T.BoxGeometry(1,1,1);
const dummy=new T.Object3D(),color=new T.Color();
export const low=globalThis.matchMedia?.('(pointer:coarse)').matches??false;
function texture(size,height=size){
    const c=document.createElement('canvas');c.width=size;c.height=height;
    const g=c.getContext('2d',{alpha:false}),t=new T.CanvasTexture(c);
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    return [g,t];
}
function asphalt(){
    const [g,t]=texture(2048);
    g.scale(2048/140,2048/140);g.translate(70,70);
    g.fillStyle='#414750';g.fillRect(-70,-70,140,140);
    for(const x of [-48,-16,16,48])for(const z of [-48,-16,16,48]){
        g.fillStyle='#868988';g.fillRect(x-10,z-10,20,20);
        for(let i=-10;i<10;i+=2)for(let k=-10;k<10;k+=2){
            g.fillStyle=Math.random()>.5?'#bfbcb1':'#c6c3b9';g.fillRect(x+i+.03,z+k+.03,1.94,1.94);
        }
        g.strokeStyle='#e2dace';g.lineWidth=.25;g.strokeRect(x-9.85,z-9.85,19.7,19.7);
    }
    for(let axis=0;axis<2;axis++){
        for(const x of [-64,-32,0,32,64])for(const z of [-48,-16,16,48]){
            for(const sign of [-1,1]){
                const a=x+sign*5.45;
                g.fillStyle='#f9b632';
                g.fillRect(x+sign*.17-.065,z-6,.13,12);
                g.fillStyle='#c9c7bc';g.fillRect(a,z-9,.12,18);
                for(let l=-4.85;l<5.2;l+=.91)g.fillRect(x+l,z+sign*8.9-.94,.52,1.88);
                g.fillRect(x+(sign>0?.1:-5.2),z+sign*6.9,5.1,.26);
                g.fillStyle='#1f2c35';g.fillRect(a-.25,z+2,.5,.88);
                for(let j=0;j<6;j++){g.fillStyle='#727574';g.fillRect(a-.17,z+2.06+j*.14,.35,.05);}
            }
        }
        g.rotate(Math.PI/2);
    }
    const pixels=g.getImageData(0,0,2048,2048);
    for(let i=0;i<pixels.data.length;i+=4){
        const n=(Math.random()-.5)*18;
        for(let k=0;k<3;k++)pixels.data[i+k]+=n;
    }
    g.putImageData(pixels,0,0);
    t.flipY=false;
    return t;
}
function signs(blocks){
    const names=[...new Set(blocks.filter(b=>b.sign).map(b=>b.sign))];
    const [g,t]=texture(2048,4096);t.flipY=false;
    g.fillStyle='#000';g.fillRect(0,0,2048,2048);
    names.forEach((name,i)=>{
        const x=i%4*512,y=Math.floor(i/4)*128;
        g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
        g.font='900 86px Arial,sans-serif';
        if(name.length===1){
            g.save();g.translate(x+256,y+67);g.scale(4,1);g.fillText(name,0,0,110);g.restore();
        }else g.fillText(name,x+256,y+67,460);
    });
    return {t,names};
}
function grainTexture(){
    const [g,t]=texture(256),pixels=g.createImageData(256,256);
    for(let i=0;i<pixels.data.length;i+=4){
        const c=196+Math.random()*59;
        pixels.data.set([c,c,c,255],i);
    }
    g.putImageData(pixels,0,0);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    return t;
}

function finishMaterial(signAtlas,level,mask){
    const mat=new T.MeshLambertMaterial();
    const pavement=asphalt(),grain=grainTexture();
    mat.onBeforeCompile=shader=>{
        shader.uniforms.night={value:[0,.13,.48,.89][level]};
        shader.uniforms.soot={value:mask};
        shader.uniforms.street={value:pavement};shader.uniforms.noiseMap={value:grain};shader.uniforms.ads={value:signAtlas.t};
        shader.vertexShader=`
          attribute vec2 part;
          varying vec2 styleId;
          varying vec3 wsPoint;
          varying vec3 wsNorm;
          varying vec2 labelUV;
          varying float seed;
        `+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          styleId=part;
          seed=fract(sin(float(gl_InstanceID)*152.47)*633.25);
          wsPoint=(instanceMatrix*vec4(position,1.)).xyz;
          wsNorm=normalize(mat3(instanceMatrix)*normal);
          labelUV=uv;
        `);
        shader.fragmentShader=`
          varying vec2 styleId;
          varying vec3 wsPoint;
          varying vec3 wsNorm;
          varying vec2 labelUV;
          varying float seed;
          uniform sampler2D street,ads,noiseMap,soot;
          uniform float night;
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 n=abs(wsNorm);
          vec2 uv0=n.y>.6?wsPoint.xz:vec2(n.z>.6?wsPoint.x:wsPoint.z,wsPoint.y);
          float detail=texture2D(noiseMap, uv0*.39).r;
          float power=1.-step(9.,styleId.x);
          float id=mod(styleId.x,10.);
          if(id==7.){
            diffuseColor.rgb=n.y>.65?texture2D(street,wsPoint.xz/140.+.5).rgb:vec3(.09,.083,.073);
            float grime=texture2D(soot,wsPoint.xz/140.+.5).r;
            diffuseColor.rgb*=mix(.72+.38*detail,.10+.23*detail,grime);
            if(n.y<.65)diffuseColor.rgb*=.48+.92*detail;
            vec2 streetUV=mod(wsPoint.xz+16.,32.)-16.;
            float lane=min(abs(streetUV.x),abs(streetUV.y));
            float tyre=abs(abs(lane-2.8)-.8);
            diffuseColor.rgb*=.88+.12*smoothstep(.04,.31,tyre);
            float wet=smoothstep(.65,.94,texture2D(noiseMap,wsPoint.xz*.011).r);
            vec3 ray=normalize(wsPoint-cameraPosition);
            float gloss=pow(1.-abs(ray.y),6.)*night*.31*wet;
            totalEmissiveRadiance+=gloss*mix(vec3(.18,.42,.64),vec3(.73,.38,.21),smoothstep(3.,6.,lane));
          }else if(id==3.){
            vec3 R=reflect(normalize(wsPoint-cameraPosition),wsNorm);
            float stripe=step(.51,fract((R.x+R.z)*5.))*step(.54,fract(R.y*8.));
            vec3 sky=mix(vec3(.085,.17,.24),vec3(.78,.93,.97),smoothstep(.0,.79,R.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,sky,.35+stripe*.10);
            float pane=seed;
            vec2 edge=min(labelUV,1.-labelUV);
            float rim=smoothstep(.004,.023,min(edge.x,edge.y));
            diffuseColor.rgb*=mix(.53,1.,rim);
            totalEmissiveRadiance+=diffuseColor.rgb*.14;
            totalEmissiveRadiance+=power*night*smoothstep(.70,.77,pane)*rim*mix(vec3(.3,.72,1.),vec3(1.,.51,.13),step(.88,pane))*.91;
          }else if(id==4.){
            diffuseColor.rgb*=mix(.12,1.,power);
            totalEmissiveRadiance=power*diffuseColor.rgb*(1.65+night*1.9);
          }else if(id==6.){
            vec2 tile=vec2(mod(styleId.y,4.),floor(styleId.y/4.));
            float ink=texture2D(ads,(tile+vec2(labelUV.x,1.-labelUV.y))/vec2(4.,32.)).r;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),ink);
            totalEmissiveRadiance+=power*diffuseColor.rgb*(.25+night*.61);
          }else{
            diffuseColor.rgb*=.72+.40*detail;
            if(id==2.){
              vec2 b=uv0*vec2(2.6,6.4);
              b.x+=mod(floor(b.y),2.)*.5;
              vec2 mortar=smoothstep(vec2(.01),fwidth(b)+.03,fract(b));
              float strength=1.-smoothstep(.17,.6,length(fwidth(b)));
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.335,.28),(1.-mortar.x*mortar.y)*strength*.38);
              diffuseColor.rgb*=.89+.21*fract(sin(dot(floor(b),vec2(82.36,131.7)))*1244.);
            }
            if(id==8.) diffuseColor.rgb*=.65+.46*texture2D(noiseMap,uv0*.056).r;
          }
        `);
    };
    return mat;
}

// Grouped instancing keeps intact buildings out of the CPU animation loop.
export function cityMeshes(scene,structures,blocks,level=0){
    const marks=scars(scene,blocks,low);
    const atlas=signs(blocks),material=finishMaterial(atlas,level,marks.texture);
    const batches=[];
    for(const s of structures){
        if(s.kind==='prop')continue;
        batches.push(s.parts);
    }
    const props=structures.filter(s=>s.kind==='prop').flatMap(s=>s.parts);
    batches.push(props.filter(p=>p.m!=='leaf'),props.filter(p=>p.m==='leaf'));
    for(const pieces of batches){
        const g=pieces[0].m==='leaf'?new T.IcosahedronGeometry(.61,1):box.clone();
        const styles=new T.InstancedBufferAttribute(new Float32Array(pieces.length*2),2);
        g.setAttribute('part',styles);
        const mesh=new T.InstancedMesh(g,material,pieces.length);
        mesh.castShadow=mesh.receiveShadow=true;
        pieces.forEach((b,i)=>{
            b.mesh=mesh;b.slot=i;
            dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();
            mesh.setMatrixAt(i,dummy.matrix);
            mesh.setColorAt(i,color.setHex(b.c));
            styles.setXY(i,Math.max(0,materials.indexOf(b.m)),Math.max(0,atlas.names.indexOf(b.sign)));
        });
        mesh.computeBoundingSphere();mesh.boundingSphere.radius+=55;
        scene.add(mesh);
    }
    return marks;
}
const gone=new T.Matrix4().makeScale(0,0,0);
export function hide(b){b.mesh.setMatrixAt(b.slot,gone);b.mesh.instanceMatrix.needsUpdate=true;}
export function recolor(b,hex){b.mesh.setColorAt(b.slot,color.setHex(hex));b.mesh.instanceColor.needsUpdate=true;}

// Each contract has its own time of day, from midday to blue hour.
const light=[
    [0xfeeccf,0x478bd7,0xfffcf6,0xffe2b9,2.77,0xfffaff,0xd1d8ea,1.89,0xe7dcd2],
    [0xffd5a5,0x267996,0xffe5b3,0xffcf97,2.9,0xc0eaff,0xc0bdc1,1.98,0xe5ccbb],
    [0xff9967,0x5c539c,0xffb396,0xffab5a,3.35,0xdbcbff,0xdca59c,1.49,0xe4a2a3],
    [0x715ba2,0x081234,0x624f8f,0x92bfff,1.33,0x91b4fe,0x9085b9,1.04,0x5d6192]
];
function skyline(scene,colors,sunDir){
    const uniforms={sunDir:{value:sunDir}};
    for(const [i,name] of ['horizon','zenith','mist'].entries())uniforms[name]={value:new T.Color(colors[i])};
    const sky=new T.Mesh(new T.SphereGeometry(480,40,18),new T.ShaderMaterial({
        uniforms,side:T.BackSide,depthWrite:false,
        vertexShader:`varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`
            uniform vec3 horizon,zenith,mist,sunDir;
            varying vec3 wp;
            float hash(vec2 p){return fract(sin(dot(p,vec2(34.15,78.365)))*849.17);}
            float noise(vec2 p){
                vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
                return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
            }
            void main(){
                vec3 d=normalize(wp-cameraPosition);
                vec3 sun=normalize(sunDir);
                float a=max(dot(d,sun),0.);
                float h=max(.0,d.y);
                vec3 col=mix(horizon,zenith,pow(smoothstep(.0,.93,h),.41));
                vec2 uv=d.xz*2.7/(h+.16);
                float clouds=noise(uv)*.54+noise(uv*2.4)*.26+noise(uv*5.2)*.14+noise(uv*11.)*.06;
                col=mix(col,mist,.84*smoothstep(.51,.76,clouds)*smoothstep(.02,.4,h));
                col+=mist*(pow(a,9.)*.33+pow(a,320.)*.96+3.*smoothstep(.9988,.9994,a));
                gl_FragColor=vec4(col,1.);
                #include <colorspace_fragment>
            }
        `
    }));
    sky.renderOrder=-5;scene.add(sky);
    // Distant coastline beyond the playable city.
    for(let layer=0;layer<2;layer++){
        const geo=new T.CylinderGeometry(171+layer*52,180+layer*52,30,128,1,true);
        const p=geo.attributes.position;
        for(let i=0;i<p.count;i++){
            const a=Math.atan2(p.getX(i),p.getZ(i));
            p.setY(i,p.getY(i)<0?-17:9+layer*14+Math.sin(7*a+layer)*6+Math.cos(15*a)*4+Math.sin(27*a)*2);
        }
        scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:layer?0x9dabbb:0x859eab})));
    }
    const ocean=new T.Mesh(new T.PlaneGeometry(670,670),new T.MeshBasicMaterial({color:0x418fa7}));
    ocean.rotation.x=-Math.PI/2;ocean.position.y=-3.6;scene.add(ocean);
}
export function graphics(canvas,level=0){
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1,.045,700);
    const colors=light[level];
    scene.fog=new T.FogExp2(colors[8],.0066);
    const sun=new T.DirectionalLight(colors[3],colors[4]);
    sun.target.position.set(0,35,0);scene.add(sun.target);
    const dir=new T.Vector3(...[[-78,100,52],[63,76,-53],[-58,32,-71],[36,60,-45]][level]).normalize();
    sun.position.copy(dir).multiplyScalar(216).add(sun.target.position);
    sun.shadow.mapSize.setScalar(low?1536:3072);
    Object.assign(sun.shadow.camera,{left:-103,right:103,bottom:-104,top:141,near:1,far:395});
    sun.shadow.bias=-.00015;sun.shadow.normalBias=.044;sun.shadow.radius=1.6;
    sun.castShadow=true;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    renderer.autoClear=false;
    scene.add(sun,new T.HemisphereLight(colors[5],colors[6],colors[7]));
    skyline(scene,colors,dir);
    const base=new T.Mesh(new T.BoxGeometry(140,2,140),new T.MeshLambertMaterial({color:0x615448}));
    base.position.y=-2.6;base.receiveShadow=true;scene.add(base);
    function resize(){
        camera.aspect=innerWidth/innerHeight;
        camera.fov=camera.aspect<1?83:72;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1.6:2,Math.sqrt((low?1100000:2300000)/(innerWidth*innerHeight))));
        renderer.setSize(innerWidth,innerHeight,false);
    }
    resize();
    return {renderer,scene,camera,resize};
}
