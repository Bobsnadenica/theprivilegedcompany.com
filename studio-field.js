// One immutable grid, projected in the vertex shader. The same camera also renders the fallback frames.
// Each chapter interval has exactly two endpoints. Ease both speed and acceleration to zero there.
export function chapterBlend(progress, start) {
    const t = Math.max(0, Math.min(1, progress - start));
    return t * t * t * (10 + t * (-15 + 6 * t));
}

// One dotted calendar, projected onto the nearest pane with the same camera.
// The third coordinate distinguishes grid, binding and selected date.
function calendarPoints() {
    const points = [];
    function line(x, y, endX, endY, kind) {
        const n = Math.ceil(Math.hypot(endX-x, endY-y) * 90);
        for (let i=0; i<n; i++) points.push(x+(endX-x)*i/n, y+(endY-y)*i/n, kind);
    }
    line(-1, .56, 1, .56, 0);
    for (const x of [-.68, .68]) line(x, .85, x, 1.14, 1);
    for (let row=0; row<4; row++) {
        for (let col=0; col<7; col++) {
            const x=(col-3)*.255, y=.30-row*.34;
            if (row===1 && col===4) {
                for (let i=0; i<72; i++) {
                    const a=i/72*Math.PI*2;
                    points.push(x+.089*Math.cos(a), y+.158*Math.sin(a), 2);
                }
                line(x-.045,y,x-.012,y-.055,2);
                line(x-.012,y-.055,x+.046,y+.055,2);
            } else {
                line(x-.035,y,x+.035,y,1);
            }
        }
    }
    return new Float32Array(points);
}

const vertex = `
precision highp float;
attribute vec3 vertexData;
uniform vec4 scene; // chapter position, clock, aspect ratio, pixel ratio
uniform vec2 pointer;
uniform vec3 morph;
uniform float departure;
uniform vec3 framing; // screen centre in clip space and uniform sculpture scale
uniform mediump float surface;
varying mediump vec3 tint;
varying mediump float power;
float hash(vec2 v){return fract(sin(dot(v,vec2(41.73,18.27)))*13758.41);}
float wave(vec2 p,float time){
    return .65*sin(p.x*.47+p.y*.31+time*.18)
        +.35*sin(p.x*.83-p.y*.43+sin(p.y*.3+time*.12))
        +.23*cos(p.y*.81+p.x*.29-time*.11);
}
vec3 pane(vec2 border,float stack){
    return vec3(border.x*2.3+stack*.85,border.y*1.25+stack*.68,6.6+stack*2.+border.x*.8);
}
void main(){
    vec2 uv=vertexData.xy;
    float progress=scene.x, time=scene.y;
    float seed=hash(uv);
    float travel=progress*15.+time*.18;
    bool exhibit=surface<.5 && seed>.65;
    float z=1.05+(surface>.5 || exhibit ? uv.y*34. : mod(uv.y*34.-travel,34.));
    float x=(uv.x-.5)*39.;
    vec2 location=vec2(x,z+travel);
    float w=wave(location,time);
    float valley=smoothstep(1.,9.,abs(x));
    float y=-1.9+w*(.5+valley*.86)+valley*.85;
    vec3 point=vec3(x,y,z);
    float first=morph.x, second=morph.y, third=morph.z;
    bool calendar=surface>1.5;
    float stack=0.;
    if(calendar){
        point=pane(uv,-.5);
    }else if(exhibit){
        float a=uv.x*6.2831853;
        // Trace the upper and lower halves in the same left-to-right order as the signal path.
        float u=uv.x, side=fract(uv.y*5.)<.5?-1.:1.;
        vec2 border=vec2(clamp((u-.12)/.76,0.,1.)*2.-1.,
                         side*clamp(min(u,1.-u)/.12,0.,1.));
        stack=floor(uv.y*5.)/4.-.5;
        vec3 panes=pane(border,stack);
        vec3 form=panes;
        if(second>0.){
            // Keep each panel edge ordered left to right as its particles bend into the wave.
            float lane=(floor(uv.y*12.)/11.-.5)*(1.-smoothstep(.45,1.,u));
            float phase=a*1.15+lane*2.8+time*.26;
            vec3 flow=vec3((u-.5)*6.8,.76*sin(phase)+lane*1.65,6.4+.88*cos(phase));
            form=mix(panes,flow,second);
        }
        if(third>0.){
            // Map each strand to a semicircle. Both hemispheres start at the same end of the wave.
            float row=uv.y*15.;
            float arc=floor(fract(row)*4.);
            float latitude=(floor(row)/14.-.5)*3.14159;
            float longitude=(u-.5)*3.14159;
            float hemisphere=mod(arc,2.)<1.?-1.:1.;
            float radius=1.63*cos(latitude);
            vec3 globe=vec3(radius*sin(longitude),1.63*sin(latitude),hemisphere*radius*cos(longitude));
            if(arc>=2.)globe.xy=vec2(-globe.y,globe.x);
            float yaw=.48+.32*sin(time*.18);
            globe.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*globe.xz;
            globe.z+=6.2;
            form=mix(form,globe,third);
        }
        point=mix(point,form,first);
        if(departure>0.){
            float release=smoothstep(seed*.24,.78+seed*.22,departure);
            float angle=atan(point.y,point.x+.0001)+release*(.52+seed*.68);
            point.xy+=vec2(cos(angle),sin(angle))*(1.4+seed*2.3)*release;
            point.z-=release*(.8+seed*1.7);
        }
    }else if(surface<.5 && seed<.14)point.y+=seed*42.;
    point.x+=.27*sin(travel*.16)+pointer.x*.22;
    point.y+=pointer.y*.11;
    float lens=1.8;
    vec2 projected=vec2(point.x*lens/scene.z,point.y*lens);
    vec2 screen=projected+vec2(0.,.12*point.z);
    if(exhibit || calendar){
        // Keep the landscape full bleed. Move only the forming object and
        // retain perspective and round proportions on narrow screens.
        screen=mix(screen,projected*framing.z+framing.xy*point.z,first);
    }
    gl_Position=vec4(screen,0.,point.z);
    gl_PointSize=scene.w*clamp((4.5+seed*13.)/point.z,.82,5.2);
    float ridge=smoothstep(-1.1,1.,w);
    float mist=exp(-point.z*.065);
    vec3 lime=vec3(.71,.90,.23), jade=vec3(.21,.92,.66), blue=vec3(.34,.71,.98);
    tint=mix(mix(lime,jade,second),blue,third);
    tint=mix(tint,vec3(.99,.78,.44),smoothstep(0.,.7,departure));
    float light=0.;
    if(first<1.){
        float band=z-7.5-1.6*sin(.64*x+time*.34);
        float highlight=sin(x*.6-time*1.1)*.5+.5;
        light=(1.-first)*(.22+.78*highlight*highlight)/(1.+band*band*3.);
    }
    if(calendar){
      float selected=step(1.5,vertexData.z);
      float on=smoothstep(.88,1.,first)*(1.-smoothstep(0.,.10,second));
      float ripple=.5+.5*sin(time*2.4);
      power=on*(.43+.4*selected);
      gl_PointSize=scene.w*(2.+min(vertexData.z,1.)*2.+selected*ripple);
      tint=mix(vec3(.86,.95,.75),vec3(.69,1.,.25),selected);
    }else if(surface>.5){
      power=(.013+.36*ridge*ridge)*mist*smoothstep(1.,2.,z)*(1.-smoothstep(32.,35.,z));
      tint=mix(tint,vec3(.34,.51,.20),.28);
      power+=.12*light;
    }else{
      power=(.32+.94*seed)*mist*(.59+.69*ridge);
      if(seed>.14){
        power+=light*.84;
        tint=mix(tint,vec3(1.,.98,.77),light);
        gl_PointSize*=1.+light;
      }
      if(exhibit){
        // Recess the paper behind the selected date. Carry the confirmation
        // down the signal strands and let it travel around the final globe.
        float rear=smoothstep(-.5,-.25,stack)*first*(1.-second);
        float signal=fract(uv.x-time*.22);
        float pulse=1.-smoothstep(.0,.105,min(signal,1.-signal));
        pulse*=second*(1.-departure);
        power=mix(power,.42+.56*seed,first)*(1.-rear*.88);
        power*=1.+pulse*.45;
        gl_PointSize*=1.+pulse*.6;
        tint=mix(tint,vec3(.92,.94,.79),first*.28+pulse*.26);
      }
    }
}`;
const fragment = `
precision mediump float;
uniform mediump float surface;
varying mediump vec3 tint; varying mediump float power;
void main(){
    float strength=power;
    if(surface<.5 || surface>1.5){vec2 p=gl_PointCoord*2.-1.;strength*=1.-smoothstep(.04,1.,dot(p,p));}
    gl_FragColor=vec4(tint*strength,1.);
}`;

// World-space proportions stay round. Leave room beside or below for the chapter text.
export function fieldLayout(width, height) {
    const wide = width > 760 && width / height >= 1.1;
    return wide
        ? { wide, x: .48, y: .01, scale: .39, globeGain: .22, limit: 1.03 }
        : { wide, x: 0, y: .28, scale: .7, globeGain: .26, limit: height < 680 ? .45 : .56 };
}

export function createField(canvas, compact=false) {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
    if(!gl) return null;
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source); gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader); gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const cols=compact?148:244, rows=compact?100:145;
    const grid=new Float32Array(cols*rows*2);
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const i=(y*cols+x)*2;
        grid[i]=x/cols;grid[i+1]=y/rows;
    }
    // The terrain samples a continuous height field as the camera advances.
    const indices=[];
    // The low-frequency landscape needs fewer triangles than the particle sculptures need points.
    const stride=3;
    for(let y=0;y<rows-1;y+=stride)for(let x=0;x<cols-1;x+=stride){
        const nextX=Math.min(x+stride,cols-1), nextRow=Math.min(y+stride,rows-1)*cols;
        const left=y*cols+x, right=y*cols+nextX;
        indices.push(left,nextRow+x,right,right,nextRow+x,nextRow+nextX);
    }
    const calendar=calendarPoints();
    const calendarBuffer=gl.createBuffer(), gridBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,calendarBuffer); gl.bufferData(gl.ARRAY_BUFFER,calendar,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer); gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const coord=gl.getAttribLocation(program,'vertexData');
    gl.enableVertexAttribArray(coord);
    const scene=gl.getUniformLocation(program,'scene'),pointer=gl.getUniformLocation(program,'pointer'),surface=gl.getUniformLocation(program,'surface');
    const departure=gl.getUniformLocation(program,'departure');
    const morph=gl.getUniformLocation(program,'morph');
    const framing=gl.getUniformLocation(program,'framing');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.clearColor(.022,.030,.038,1);
    return (progress,time,x=0,y=0,dpr=1,blend=0,layout)=>{
        gl.uniform1f(departure,blend);
        const globe=chapterBlend(progress,2);
        gl.uniform3f(morph,chapterBlend(progress,0),chapterBlend(progress,1),globe);
        const aspect=canvas.width/canvas.height;
        gl.uniform3f(framing,layout.x,layout.y,Math.min(layout.limit,aspect*(layout.scale+layout.globeGain*globe)));
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform4f(scene,progress,time,canvas.width/canvas.height,dpr);gl.uniform2f(pointer,x,y);
        gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);
        gl.vertexAttribPointer(coord,2,gl.FLOAT,false,0,0);
        gl.uniform1f(surface,1);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
        gl.uniform1f(surface,0);gl.drawArrays(gl.POINTS,0,cols*rows);
        if (progress>.7 && progress<1.3) {
            gl.bindBuffer(gl.ARRAY_BUFFER,calendarBuffer);
            gl.vertexAttribPointer(coord,3,gl.FLOAT,false,0,0);
            gl.uniform1f(surface,2);
            gl.drawArrays(gl.POINTS,0,calendar.length/3);
        }
    };
}
