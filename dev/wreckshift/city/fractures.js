import * as T from '../vendor/three.module.min.js';

const tile=192,columns=6,variants=3;
const stone=0,metal=1,timber=2,glass=3,slag=4,soot=5;
const tau=Math.PI*2,rand=Math.random;
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];

// A single atlas keeps decals off the network and out of the per-hit render loop.
function atlas(){
    const canvas=document.createElement('canvas');
    canvas.width=tile*columns;canvas.height=tile*variants;
    const c=canvas.getContext('2d');
    function path(points){
        c.beginPath();c.moveTo(...points[0]);
        for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    }
    function fill(points,color){
        path(points);c.closePath();c.fillStyle=color;c.fill();
    }
    function line(points,color,width){
        path(points);c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    function cloud(r,color,amount){
        const g=c.createRadialGradient(0,0,r*.17,0,0,r);
        g.addColorStop(0,color);g.addColorStop(1,'transparent');
        c.globalAlpha=amount;c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.globalAlpha=1;
    }
    function fracture(points,isGlass,width){
        c.save();c.translate(.4,1.3);
        line(points,isGlass?'#061d3980':'#ffe4b57a',width*1.35);
        c.restore();
        line(points,isGlass?'#d4f7ffef':'#181618ed',width);
    }
    function cracks(isGlass){
        // Uneven radial cracks with interrupted circumferential splinters.
        const count=isGlass?14:7;
        let last;
        for(let i=0;i<count;i++){
            const angle=tau*(i+rand()*.65)/count;
            const ray=[[0,0]],length=rand()*25+53;
            for(let j=1;j<=7;j++){
                const a=angle+(rand()-.5)*(isGlass?.12:.29);
                const r=length*j/7;
                const end=polar(a,r);
                ray.push(end);
                if(last&&isGlass&&j<5&&rand()<.64){
                    const bridge=[last[j],polar(a-.23,r*.78),end];
                    if(rand()<.4)fill([last[j-1],...bridge],'#b2f6ff42');
                    fracture(bridge,true,.78);
                }
                if(j>2&&j<6&&rand()<.5){
                    const branch=a+(rand()<.5?-1:1)*.27;
                    fracture([end,polar(branch,r+6),polar(branch+.07,r+18)],isGlass,.94);
                }
            }
            fracture(ray,isGlass,1.14);
            fracture(ray.slice(0,3),isGlass,2.3);
            last=ray;
        }
    }
    function paint(id){
        const smooth=id===metal,clear=id===glass,wood=id===timber,blast=id===soot;
        const radius=clear?8:blast?33:id===slag?29:smooth?24:21;
        if(!clear)cloud(blast?90:smooth?39:60,'#140f12',blast?.94:.75);
        if(clear||id===stone||blast)cracks(clear);
        if(wood)for(let i=0;i<14;i++){
            const x=rand()*40-20;
            const end=(rand()>.5?1:-1)*(45+rand()*39);
            fill([[x-3,0],[x+2,end],[x+3,0]],i%2?'#371b0ad4':'#f3c27abd');
        }
        // Split facets of the lip into a shaded inner wall and backlit flecks.
        const dark=wood?'#532b1c':smooth?'#17232d':'#463d38';
        const bright=smooth?'#deedff':wood?'#ffcd72':clear?'#dcfaff':'#c3b19f';
        const count=smooth?42:19;
        const rim=Array.from({length:count},(_,i)=>
            polar(i*tau/count,radius*(1+(rand()-.5)*(smooth?.12:.72))));
        const inner=rim.map(([x,y])=>[x*.62,y*.58+1.6]);
        for(let i=0;i<count;i++){
            const j=(i+1)%count;
            const a=rim[i],b=rim[j],lit=a[1]-a[0]*.28>0;
            const tone=lit?bright:dark;
            fill([a,b,inner[j],inner[i]],tone);
            if(!smooth)fill([a,b,inner[j]],rand()>.5?'#161c2791':'#fff9e42e');
            line([a,b],lit?dark:bright,smooth?2:1.6);
        }
        fill(inner,clear?'#0c305abb':'#0e1114');
        for(let i=0;i<(blast?220:55);i++){
            const a=rand()*tau,r=radius*(1+rand()**2*(blast?1.5:2));
            const [x,y]=polar(a,r);
            const size=(rand()+.14)*(blast?5:smooth?1.6:2.6);
            fill([[x,y],[x+size,y-.5],[x+size*.7,y-size*1.55]],rand()>.34?'#090d15b3':bright);
        }
        if(blast||id===slag)cloud(radius*1.45,'#0e0a09',.93);
        if(id===slag)cloud(28,'#110e0d',.87);
    }
    for(let i=0;i<columns;i++)for(let j=0;j<variants;j++){
        c.save();c.translate((i+.5)*tile,(j+.5)*tile);
        c.beginPath();c.rect(-tile/2,-tile/2,tile,tile);c.clip();
        paint(i);c.restore();
    }
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    return texture;
}

const extent={x:'w',y:'h',z:'d'};
const axes={x:['z','y'],y:['x','z'],z:['x','y']};

export function fractures(scene){
    const limit=globalThis.matchMedia?.('(pointer:coarse)').matches?144:256;
    const geometry=new T.BufferGeometry(),indices=[];
    const field=(name,width)=>{
        const attr=new T.BufferAttribute(new Float32Array(limit*4*width),width).setUsage(T.DynamicDrawUsage);
        geometry.setAttribute(name,attr);
        return attr;
    };
    const position=field('position',3),uv=field('uv',2),birth=field('birth',1);
    for(let i=0;i<limit*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3);
    geometry.setIndex(indices);
    const clock={value:0};
    const material=new T.MeshBasicMaterial({
        map:atlas(),transparent:true,depthWrite:false,polygonOffset:true,
        polygonOffsetFactor:-1,polygonOffsetUnits:-2
    });
    material.onBeforeCompile=shader=>{
        shader.uniforms.seconds=clock;
        shader.vertexShader='attribute float birth; varying float born;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\n born=birth;');
        shader.fragmentShader='uniform float seconds; varying float born;\n'+shader.fragmentShader.replace(
            '#include <map_fragment>',`
                #include <map_fragment>
                if(born>=0.){
                    float heat=1.-smoothstep(.0,2.25,seconds-born);
                    float d=distance(fract(vMapUv*vec2(${columns}.,${variants}.)),vec2(.5));
                    float ember=heat*(1.-smoothstep(.04,.31,d));
                    diffuseColor.rgb+=vec3(2.6,.32,.012)*ember*ember;
                    diffuseColor.rgb+=vec3(.8,.95,.46)*smoothstep(.67,.98,ember);
                    diffuseColor.a=max(diffuseColor.a,ember);
                }
            `);
    };
    const mesh=new T.Mesh(geometry,material);
    mesh.frustumCulled=false;mesh.visible=false;
    scene.add(mesh);
    const marks=[];
    let dirty=false;
    function imprint(hit,kind){
        const {item:b,p,n}=hit||{};
        if(!b?.s||b.gone||b.m==='leaf'||!p||!n)return;
        const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);
        const axis=x>=y&&x>=z?'x':y>=z?'y':'z';
        const side=Math.sign(n[axis]);
        if(!side||![p.x,p.y,p.z,b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite))return;
        const id=kind==='cutter'?slag:kind==='glass'||b.m==='glass'?glass:
            kind==='blast'?soot:b.m==='wood'?timber:['metal','sign','light'].includes(b.m)?metal:stone;
        const size=(id===slag?.52:id===glass?1.74:id===soot?2.45:kind==='pellet'?.38:.81)*(.88+rand()*.24);
        const prev=marks.at(-1);
        // Keep a held beam hot without stacking hundreds of decals in one spot.
        if(id===slag&&prev?.id===slag&&prev.b===b&&prev.side===side&&prev.axis===axis&&prev.p.distanceToSquared(p)<.0016){
            prev.born=clock.value;dirty=true;return;
        }
        if(marks.length>=limit)marks.shift();
        marks.push({b,p:new T.Vector3().copy(p),axis,side,size,id,row:Math.floor(rand()*variants),born:id===slag?clock.value:-1});
        dirty=true;
    }
    function write({b,p,axis,side,size,id,row,born},first){
        // Clip the physical quad to its owner, preserving the original UV scale.
        const [u,v]=axes[axis],su=axis==='x'?-side:axis==='z'?side:1,sv=axis==='y'?-side:1;
        const point=new T.Vector3();
        point[axis]=b[axis]+side*b[extent[axis]]*.5;
        const clip=(a,t)=>T.MathUtils.clamp(p[a]+t*size,b[a]-b[extent[a]]*.5,b[a]+b[extent[a]]*.5);
        for(let i=0;i<4;i++){
            point[u]=clip(u,su*(i===0||i===3?-.5:.5));
            point[v]=clip(v,sv*(i<2?-.5:.5));
            const du=(point[u]-p[u])*su/size,dv=(point[v]-p[v])*sv/size;
            position.setXYZ(first+i,point.x,point.y,point.z);
            uv.setXY(first+i,(id+.5+du)/columns,1-(row+.5-dv)/variants);
            birth.setX(first+i,born);
        }
    }
    function update(dt){
        clock.value+=dt;
        if(!dirty&&!marks.some(m=>m.b.gone||m.b.cuts))return;
        let count=0;
        for(const m of marks){
            if(m.b.gone||m.b.cuts)continue;
            write(m,count*4);
            marks[count++]=m;
        }
        marks.length=count;
        mesh.visible=!!count;
        geometry.setDrawRange(0,count*6);
        position.needsUpdate=uv.needsUpdate=birth.needsUpdate=true;
        dirty=false;
    }
    return {imprint,update};
}
