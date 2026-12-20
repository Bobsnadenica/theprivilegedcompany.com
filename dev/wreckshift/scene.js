import * as T from './vendor/three.module.min.js';
import { SIDE, LAYER, SEA, index } from './world.js';

const axes=[1,LAYER,SIDE], base=new T.Color();
// Faces share vertices only within one quad, for crisp normals and corner occlusion.
export function surface(world,cells) {
    const {type,rgb}=world;
    const pos=[], normals=[], colors=[], indices=[];
    const p=[0,0,0], n=[0,0,0], uv=[0,0,0];
    for(let k=0;k<cells.length;k++){
        const i=cells[k];
        if(!type[i])continue;
        p[0]=i%SIDE-49;p[1]=Math.floor(i/LAYER)-6;p[2]=Math.floor(i/SIDE)%SIDE-49;
        base.setHex(rgb[i]);
        const shade=.91+(Math.imul(i,1597334677)>>>24)*.00068;
        for(let axis=0;axis<3;axis++)for(let sign=-1;sign<=1;sign+=2){
            const out=i+sign*axes[axis];
            if(type[out])continue;
            const a=(axis+(sign===1?1:2))%3,b=3-axis-a;
            const v=pos.length/3;
            n[axis]=sign;uv[axis]=sign;
            for(let c=0;c<4;c++){
                uv[a]=c===0||c===3?-1:1;
                uv[b]=c<2?-1:1;
                const s=uv[a]*axes[a],t=uv[b]*axes[b];
                const occlusion=(type[out+s]?1:0)+(type[out+t]?1:0)+(type[out+s+t]?1:0);
                const f=shade*(1-occlusion*.145);
                pos.push(p[0]+uv[0]*.5,p[1]+uv[1]*.5,p[2]+uv[2]*.5);
                normals.push(n[0],n[1],n[2]);
                colors.push(base.r*f,base.g*f,base.b*f);
            }
            n[axis]=0;
            indices.push(v,v+1,v+2,v,v+2,v+3);
        }
    }
    if(!indices.length)return null;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Int8BufferAttribute(normals,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    return geo;
}

function ocean(){
    const pixels=new Uint8Array(SIDE*SIDE);
    const depth=new T.DataTexture(pixels,SIDE,SIDE,T.RedFormat);
    const clock={value:0};
    const material=new T.MeshLambertMaterial();
    material.onBeforeCompile=shader=>{
        shader.uniforms.uTime=clock;
        shader.uniforms.uShore={value:depth};
        shader.vertexShader='varying vec2 seaPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n seaPos = position.xz;');
        shader.fragmentShader=`
          uniform float uTime;
          uniform sampler2D uShore;
          varying vec2 seaPos;
          float hash(vec2 p) {return fract(52.982 * fract(dot(p,vec2(.06711, .00584))));}
          float shallow(vec2 p) {
            vec2 uv=(p+49.5)/98.;
            return texture2D(uShore,clamp(uv,0.,1.)).r;
          }
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          vec2 p=seaPos;
          float dist=length(p*vec2(.84,1.))*.012;
          float t=uTime;
          vec2 tiles=floor(p*.45);
          float surface=0.5+0.22*sin(tiles.y*.33+t*.76+tiles.x*.17)+.13*sin(tiles.x*.84+tiles.y*.65+t)+.15*hash(tiles);
          float edge=shallow(p);
          float nearLand=0.;
          float foam=0.;
          for(int i=0;i<8;i++){
            float a=float(i)*.7854;
            vec2 off=vec2(sin(a),cos(a));
            foam=max(foam,shallow(p+off*(1.+.4*sin(t*1.8+p.x*.78+p.y*.47))));
            nearLand+=shallow(p+off*4.)+shallow(p+off*8.);
          }
          vec3 water=mix(vec3(.012,.49,.59),vec3(.007,.19,.42),smoothstep(.26,1.12,dist+.11*surface));
          water=mix(water,vec3(.055,.81,.65),min(.8,nearLand*.065));
          water*=.91+.2*surface;
          vec2 rip=vec2(p.x*.31-p.y*.16,p.y*1.2+p.x*.57);
          vec2 cell=floor(rip);
          float sparkle=hash(cell);
          float crest=sin(t*1.85+sparkle*213.);
          if(sparkle>.898 && crest>.1 && fract(rip.y)<.43 && abs(fract(rip.x)-.5)<.44*crest)
             water+=vec3(.51,.68,.67)*pow(crest,5.)*smoothstep(.90,1.,sparkle);
          water=mix(water,vec3(.68,1.,1.),min(.92,foam*(.56+.4*surface)+edge*.1));
          diffuseColor.rgb=water;
        `);
    };
    const mesh=new T.Mesh(new T.PlaneGeometry(1300,1300).rotateX(-Math.PI/2),material);
    mesh.position.y=SEA;
    mesh.receiveShadow=true;
    function update(world){
        pixels.fill(0);
        for(let z=-48;z<48;z++)for(let x=-48;x<48;x++){
            if(world.type[index(x,-2,z)])pixels[(z+49)*SIDE+x+49]=255;
        }
        depth.needsUpdate=true;
    }
    return {mesh,clock,update};
}

export function createScene(canvas) {
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,800);
    scene.background=new T.Color(0x298ac7);
    const sun=new T.DirectionalLight(0xfff0d7,2.38);
    sun.position.set(-38,82,47);
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:200});
    sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048);
    sun.shadow.bias=-.00023;
    sun.shadow.normalBias=.09;
    sun.shadow.radius=2;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const sky=new T.HemisphereLight(0xfffaff,0xacc7ff,1.94);
    scene.add(sun,sky);
    const sea=ocean();
    scene.add(sea.mesh);
    const material=new T.MeshLambertMaterial({vertexColors:true});
    const chunks=new Map();
    function sync(world){
        for(const key of world.dirty){
            const prev=chunks.get(key);
            if(prev){prev.geometry.dispose();scene.remove(prev);chunks.delete(key);}
            const cells=world.chunks.get(key);
            if(!cells)continue;
            const geometry=surface(world,cells);
            if(!geometry)continue;
            const chunk=new T.Mesh(geometry,material);
            chunk.castShadow=chunk.receiveShadow=true;
            scene.add(chunk);chunks.set(key,chunk);
        }
        world.dirty.clear();
        sea.update(world);
        renderer.shadowMap.needsUpdate=true;
    }
    function clear(){
        for(const m of chunks.values()){m.geometry.dispose();scene.remove(m);}
        chunks.clear();
    }
    function render(time){sea.clock.value=time;renderer.render(scene,camera);}
    return {scene,renderer,camera,clear,sync,render,material};
}
