// Metres, Y up. The street grid is also used by traffic, the pavement shader and navigation.
import {buildings} from './buildings.js?v=3';
import {streetFurniture,docks} from './props.js';

export function district(level=0){
    const blocks=[],structures=[],signals=[];
    let seed=147;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function structure(cx,cz,fn,kind='building'){
        const s={cx,cz,kind,parts:[],floors:[]};
        structures.push(s);
        function block(x,y,z,w,h,d,c,m='concrete',floor=0,role='wall',sign=''){
            const b={x,y,z,w,h,d,c,m,floor,role,sign,s};
            s.parts.push(b);blocks.push(b);
            const layer=s.floors[floor]??={columns:[],slabs:[],parts:[]};
            layer.parts.push(b);
            if(role==='column')layer.columns.push(b);
            if(role==='slab')layer.slabs.push(b);
            return b;
        }
        fn(block);
        return s;
    }
    function prop(x,z,fn){return structure(x,z,fn,'prop');}
    // Separate two-metre tiles also let explosions tear holes in roads and sidewalks.
    structure(0,0,block=>{
        for(let x=-69;x<70;x+=2)for(let z=-69;z<70;z+=2){
            const r=Math.min(Math.abs(x-32*Math.round(x/32)),Math.abs(z-32*Math.round(z/32)));
            const top=r<6?0:.16;
            block(x,(top-1.6)/2,z,2,1.6+top,2,0xffffff,'road',0,'ground');
        }
    },'ground');
    buildings(structure,level);
    function tree(x,z){
        prop(x,z,b=>{
            const h=3.25+random()*.68;
            b(x,.38,z,1.21,.45,1.21,0x89949a,'concrete');
            b(x,.605,z,1.12,.05,1.12,0x4a3834,'wood');
            b(x,h/2+.6,z,.34,h,.36,0x644435,'wood',0,'column');
            const autumn=[.35,.2,.77,.1][level];
            const palette=random()<autumn?[0xd15623,0xee7621,0xffac20]:[0x356342,0x52863f,0x98b748];
            const nx=32*Math.round(x/32)-x,nz=32*Math.round(z/32)-z;
            const edge=(axis,v)=>Math.abs(axis)<8?Math.sign(axis)*1.38+v*.17:v*.55;
            // Project the canopy over the road, clear of the storefront awnings.
            const dx=Math.abs(nx)<8?Math.sign(nx):0, dz=Math.abs(nz)<8?Math.sign(nz):0;
            b(x+dx*.55,h+.14,z+dz*.55,dx?1.2:.26,.24,dz?1.2:.26,0x644435,'wood');
            for(let i=0;i<11;i++){
                const a=i*2.39,r=i<8?1.12:.45,tier=i<4?0:i<8?1:2;
                const size=1.6+random()*.8;
                b(x+edge(nx,r*Math.cos(a)),h+tier*.83+random()*.58,z+edge(nz,r*Math.sin(a)),size,size*.85,size,palette[tier],'leaf');
            }
        });
    }
    function light(x,z,dx,dz,signal){
        prop(x,z,b=>{
            const metal=[0x344351,0x5c5b52,0x735433,0x273953][level], h=signal?5.85:7.3;
            b(x,.47,z,.46,.66,.46,metal,'metal');
            b(x,h/2+.16,z,.17,h,.17,metal,'metal',0,'column');
            b(x+dx*1.6,h,z+dz*1.6,.15+3.3*Math.abs(dx),.16,.15+3.3*Math.abs(dz),metal,'metal');
            const a=x+dx*3.1,c=z+dz*3.1;
            if(signal){
                b(a,h-.55,c,dx?.57:.36,1.42,dz?.57:.36,0xe09924,'metal');
                b(a,h-.55,c,dx?.46:.39,1.31,dz?.46:.39,0x192331,'metal');
                for(let i=0;i<3;i++){
                    const bulb=b(a,h-.15-.4*i,c,dx?.25:.41,.23,dz?.25:.41,0x272d32,'light');
                    signals.push({bulb,ns:!!dx,i});
                }
            }else{
                b(a,h,c,.45+.86*Math.abs(dx),.23,.45+.86*Math.abs(dz),metal,'metal');
                b(a,h-.135,c,.35+.8*Math.abs(dx),.05,.35+.8*Math.abs(dz),0xfff2d3,'light');
            }
        });
    }
    function equipment(x,z,n){
        prop(x,z,b=>{
            if(n%2){
                b(x,.71,z,.8,1.1,.8,0xd2291c,'metal',0,'column').fuel=true;
                for(const y of [.35,.85,1.15])b(x,y,z,.82,.11,.82,y===.85?0xffdb4d:0x491e24,'metal');
                b(x+.2,1.32,z,.17,.12,.17,0x3f3739,'metal');
            }else{
                b(x,.74,z,1.08,1.16,1.08,0xb68756,'wood',0,'column');
                for(const y of [.33,1.19])b(x,y,z,1.12,.13,1.12,0x705238,'wood');
                for(const i of [-1,1])b(x+i*.34,.74,z,.076,1.19,1.14,0x41444a,'metal');
            }
        });
    }
    let id=0;
    for(const x of [-48,-16,16,48])for(const z of [-48,-16,16,48]){
        for(const sign of [-1,1]){
            tree(x+sign*9.76,z+sign*4.9);
            tree(x-sign*6.08,z+sign*9.76);
            light(x+sign*9.38,z+sign*8.6,sign,0,true);
            light(x-sign*8.6,z+sign*9.38,0,sign,true);
            light(x+sign*9.76,z-sign*3.65,sign,0,false);
        }
        const side=x>0?-1:1;
        for(let i=0;i<3;i++)equipment(x+side*9.39,z+1.25*i,i+1);
        // Keep the side entrance clear and the hydrant visible at the corner.
        const a=x+9.62,c=z-7.56;
        prop(a,c,b=>{
            b(a,.65,c,.33,1,.33,0xea3815,'metal',0,'column').hydrant=true;
            b(a,.79,c,.45,.25,.73,0xde2f10,'metal');
            b(a,1.13,c,.42,.18,.42,0xffae0e,'metal');
            b(a,1.26,c,.15,.09,.15,0x383c46,'metal');
        });
        streetFurniture(prop,x,z,id++,level);
    }
    if(level===1)docks(prop);
    return {blocks,structures,signals};
}
