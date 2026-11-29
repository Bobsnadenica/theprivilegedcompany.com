// One static mesh. The rotation, surface normals and studio reflections change with scroll.
const vertex = `
attribute vec3 position, normal;
attribute float material;
uniform vec3 angles;
uniform float aspect, scale;
varying mediump vec3 world, faceNormal;
varying mediump vec2 uv;
varying mediump float finish;
vec3 rotate(vec3 p) {
    vec3 c=cos(angles), s=sin(angles);
    p.xz=mat2(c.y,-s.y,s.y,c.y)*p.xz;
    p.yz=mat2(c.x,s.x,-s.x,c.x)*p.yz;
    p.xy=mat2(c.z,s.z,-s.z,c.z)*p.xy;
    return p;
}
void main() {
    world=rotate(position);
    faceNormal=rotate(normal);
    uv=vec2(position.x*.5+.5,.5-position.y*.5);
    finish=material;
    float depth=5.4-world.z;
    gl_Position=vec4(world.x*scale/aspect,world.y*scale,-world.z*.35,depth/5.4);
}`;
const fragment = `
precision mediump float;
uniform sampler2D atlas;
varying mediump vec3 world, faceNormal;
varying mediump vec2 uv;
varying mediump float finish;
void main() {
    vec3 n=normalize(faceNormal), eye=normalize(vec3(0.,0.,5.4)-world);
    vec3 reflected=reflect(-eye,n);
    vec3 key=normalize(vec3(-2.4,3.2,3.)-world);
    float diffuse=.53+.48*max(dot(n,key),0.);
    // Two broad softboxes, one neutral and one warm, reflected across the bevels.
    float strip=exp(-7.*abs(reflected.x+.32))*smoothstep(-.75,.65,reflected.y);
    float soft=pow(max(0.,dot(reflected,normalize(vec3(.77,.34,.55)))),7.);
    float rim=pow(1.-max(0.,dot(n,eye)),3.);
    vec3 light=vec3(.65,.75,.87)*strip+vec3(1.,.77,.46)*soft;
    vec2 tile=clamp(uv,.001,.999)*.5;
    vec3 base;
    float shine;
    if(finish<.5) {
        base=texture2D(atlas,tile).rgb;
        float sweep=reflected.x-.48*reflected.y+.11*world.x;
        float silk=smoothstep(-.94,-.44,sweep)*(1.-smoothstep(-.43,.32,sweep));
        base*=.80+.56*silk;
        shine=.68*base.r;
    }else if(finish<1.5) {
        base=texture2D(atlas,tile+vec2(.5,0.)).rgb; shine=.12;
    }else if(finish<2.5) {
        base=texture2D(atlas,tile+vec2(0.,.5)).rgb; shine=mix(.09,.67,smoothstep(.33,.65,base.r));
    }else if(finish<3.5) {
        base=vec3(.55,.58,.57); shine=.86;
    }else if(finish<4.5) {
        base=vec3(.13,.24,.19); shine=.19;
    }else if(finish<5.5) {
        base=vec3(.24,.225,.18); shine=.23;
    }else {
        base=vec3(.07,.075,.07); shine=.12;
    }
    gl_FragColor=vec4(base*diffuse+light*shine+vec3(.17,.16,.13)*rim*shine,1.);
}`;

export function chipMesh() {
    const vertices=[];
    function triangle(a,b,c,material) {
        const ab=b.map((v,i)=>v-a[i]), ac=c.map((v,i)=>v-a[i]);
        const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
        const length=Math.hypot(...normal);
        if(!length)return;
        const unit=normal.map(v=>v/length);
        for(const p of [a,b,c])vertices.push(...p,...unit,material);
    }
    function solid(outline,layers,side,top,bottom) {
        const rings=layers.map(([z,scale])=>outline.map(([x,y])=>[x*scale,y*scale,z]));
        for(let k=1;k<rings.length;k++){
            const low=rings[k-1],high=rings[k];
            for(let i=0;i<low.length;i++){
                const j=(i+1)%low.length;
                triangle(low[i],low[j],high[j],side);
                triangle(low[i],high[j],high[i],side);
            }
        }
        const first=rings[0],last=rings[rings.length-1];
        for(let i=0;i<outline.length;i++){
            const j=(i+1)%outline.length;
            triangle([0,0,last[i][2]],last[i],last[j],top);
            triangle([0,0,first[i][2]],first[j],first[i],bottom);
        }
    }
    const board=[[-.94,-1],[.94,-1],[1,-.94],[1,.94],[.94,1],[-.94,1],[-1,.94],[-1,-.94]];
    solid(board,[[-.043,.99],[-.036,1],[.022,1],[.029,.99]],4,1,2);
    const lid=[[-.72,-.84],[.72,-.84],[.78,-.78],[.78,-.63],[.87,-.63],[.87,.63],[.78,.63],[.78,.78],[.72,.84],[-.72,.84],[-.78,.78],[-.78,.63],[-.87,.63],[-.87,-.63],[-.78,-.63],[-.78,-.78]];
    solid(lid,[[.03,1.025],[.062,1.025]],6,6,6);
    solid(lid,[[.062,1],[.09,1.015],[.145,.985],[.177,.95]],3,0,3);

    // Ceramic capacitors are raised from the board, with a metal termination at each end.
    function block(x,y,z,width,height,depth,material){
        const box=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*width/2,y+b*height/2]);
        const low=box.map(p=>[...p,z]),high=box.map(p=>[...p,z+depth]);
        for(let i=0;i<4;i++){
            const j=(i+1)%4;
            triangle(low[i],low[j],high[j],material);
            triangle(low[i],high[j],high[i],material);
        }
        triangle(high[0],high[1],high[2],material);triangle(high[0],high[2],high[3],material);
        triangle(low[0],low[2],low[1],material);triangle(low[0],low[3],low[2],material);
    }
    function capacitor(x,y,z,w,h,d){
        block(x,y,z,w,h,d,5);
        for(const end of [-1,1])block(x+end*w*.41,y,z-.001,w*.19,h+.002,d+.002,3);
    }
    for(let col=0;col<4;col++)for(let row=0;row<7;row++)capacitor((col-1.5)*.157,(row-3)*.086,-.082,.117,.051,.039);
    for(const side of [-1,1])for(let i=0;i<6;i++)capacitor((i-2.5)*.15,side*.916,.029,.076,.035,.021);
    return new Float32Array(vertices);
}

export function createProcessor(canvas,materials) {
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
    if(!gl)return null;
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);gl.compileShader(shader);
        gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
    gl.useProgram(program);
    const mesh=chipMesh(),buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    for(const [name,size,offset] of [['position',3,0],['normal',3,12],['material',1,24]]){
        const location=gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,28,offset);
    }
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,materials);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const angles=gl.getUniformLocation(program,'angles'),aspect=gl.getUniformLocation(program,'aspect'),scale=gl.getUniformLocation(program,'scale');
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    return {
        draw(progress){
            const ratio=canvas.width/canvas.height;
            gl.viewport(0,0,canvas.width,canvas.height);
            gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            gl.uniform1f(aspect,ratio);
            const turn=-.40+progress*2*Math.PI;
            gl.uniform1f(scale,Math.min(.73-.105*Math.sin(turn)**2,.68*ratio));
            gl.uniform3f(angles,-.50+.14*Math.sin(progress*Math.PI),turn,-.20+.10*Math.sin(progress*2*Math.PI));
            gl.drawArrays(gl.TRIANGLES,0,mesh.length/7);
        },
        dispose(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
    };
}
