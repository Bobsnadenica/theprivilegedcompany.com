// One immutable grid, projected in the vertex shader. The same camera also renders the fallback frames.
const vertex = `
precision highp float;
attribute vec2 uv;
uniform vec4 scene; // chapter position, clock, aspect ratio, pixel ratio
uniform vec2 pointer;
uniform float departure;
uniform mediump float surface;
varying mediump vec3 tint;
varying mediump float power;
float hash(vec2 v){return fract(sin(dot(v,vec2(41.73,18.27)))*13758.41);}
float wave(vec2 p,float time){
    return .65*sin(p.x*.47+p.y*.31+time*.18)
        +.35*sin(p.x*.83-p.y*.43+sin(p.y*.3+time*.12))
        +.23*cos(p.y*.81+p.x*.29-time*.11);
}
void main(){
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
    float first=smoothstep(.08,.47,progress);
    float second=smoothstep(1.17,1.88,progress);
    float third=smoothstep(2.18,2.9,progress);
    if(exhibit){
        float a=uv.x*6.2831853;
        // Trace the upper and lower halves in the same left-to-right order as the signal path.
        float u=uv.x, side=fract(uv.y*5.)<.5?-1.:1.;
        vec2 border=vec2(clamp((u-.12)/.76,0.,1.)*2.-1.,
                         side*clamp(min(u,1.-u)/.12,0.,1.));
        float stack=floor(uv.y*5.)/4.-.5;
        vec3 panes=vec3(border.x*2.3+stack*.85,border.y*1.25+stack*.68,6.6+stack*2.+border.x*.8);
        vec3 form=panes;
        if(progress<1.){
            // Fold lines straighten into the frames of the interface.
            float fold=1.-smoothstep(.52,.98,progress);
            float line=floor(uv.y*25.)/24.-.5;
            vec3 crease=vec3((u-.5)*5.3,line*2.2+(.56-abs(2.*u-1.))*.97,6.5+abs(2.*u-1.)*1.15+line*.9);
            form=mix(panes,crease,fold);
        }else if(progress<2.){
            float lane=floor(uv.y*12.)/11.-.5;
            float signal=(u-.5)*6.8;
            float elbow=clamp(signal+1.65+lane*.85,0.,1.4)-clamp(signal-.58+lane*.85,0.,1.4);
            vec3 circuit=vec3(signal,elbow-.69+lane*1.45,6.6+lane*.8);
            form=mix(panes,circuit,smoothstep(1.02,1.49,progress));
        }
        if(progress>1.5){
            // Many inputs, one output: lane spacing and phase both converge downstream.
            float lane=(floor(uv.y*12.)/11.-.5)*(1.-smoothstep(.45,1.,u));
            float phase=a*1.15+lane*2.8+time*.26;
            vec3 flow=vec3((u-.5)*6.8,.76*sin(phase)+lane*1.65,6.4+.88*cos(phase));
            form=mix(form,flow,smoothstep(1.5,1.98,progress));
        }
        if(progress>2.02){
            // Each participant keeps one family of rings. The orbits open on their own axes.
            float family=step(.5,uv.y), band=fract(uv.y*2.);
            float spread=smoothstep(2.53,2.99,progress);
            float latitude=(floor(band*15.)/14.-.5)*3.14159;
            float radius=mix(1.75+(band-.5)*.28,1.63*cos(latitude),spread);
            float pitch=mix(1.14,1.5708,spread);
            vec3 ring=vec3(radius*cos(a),radius*sin(a)*cos(pitch)+1.63*sin(latitude)*spread,radius*sin(a)*sin(pitch));
            float tilt=mix(mix(.66,-.66,family),family*1.5708,spread);
            ring.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*ring.xy;
            float yaw=spread*(.48+.32*sin(time*.18));
            ring.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*ring.xz;
            ring.z+=6.2;
            form=mix(form,ring,smoothstep(2.02,2.49,progress));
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
    float exhibitAspect=min(1.,scene.z*1.25);
    point.x*=mix(1.,exhibitAspect,exhibit?first:0.);
    gl_Position=vec4(point.x*lens/scene.z,point.y*lens+.12*point.z,0.,point.z);
    gl_PointSize=scene.w*clamp((4.5+seed*13.)/point.z,.82,5.2);
    float ridge=smoothstep(-1.1,1.,w);
    float mist=exp(-point.z*.065);
    vec3 lime=vec3(.71,.90,.23), jade=vec3(.21,.92,.66), blue=vec3(.34,.71,.98);
    tint=mix(mix(lime,jade,second),blue,third);
    tint=mix(tint,vec3(.99,.78,.44),smoothstep(0.,.7,departure));
    if(surface>.5){
      power=(.013+.36*ridge*ridge)*mist*smoothstep(1.,2.,z)*(1.-smoothstep(32.,35.,z));
      tint=mix(tint,vec3(.34,.51,.20),.28);
    }else{
      power=(.32+.94*seed)*mist*(.59+.69*ridge);
      if(exhibit){power=mix(power,.42+.56*seed,first);tint=mix(tint,vec3(.92,.94,.79),first*.28);}
    }
}`;
const fragment = `
precision mediump float;
uniform mediump float surface;
varying mediump vec3 tint; varying mediump float power;
void main(){
    float strength=power;
    if(surface<.5){vec2 p=gl_PointCoord*2.-1.;strength*=1.-smoothstep(.04,1.,dot(p,p));}
    gl_FragColor=vec4(tint*strength,1.);
}`;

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
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const coord=gl.getAttribLocation(program,'uv');
    gl.enableVertexAttribArray(coord);gl.vertexAttribPointer(coord,2,gl.FLOAT,false,0,0);
    const scene=gl.getUniformLocation(program,'scene'),pointer=gl.getUniformLocation(program,'pointer'),surface=gl.getUniformLocation(program,'surface');
    const departure=gl.getUniformLocation(program,'departure');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.clearColor(.022,.030,.038,1);
    return (progress,time,x=0,y=0,dpr=1,blend=0)=>{
        gl.uniform1f(departure,blend);
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform4f(scene,progress,time,canvas.width/canvas.height,dpr);gl.uniform2f(pointer,x,y);
        gl.uniform1f(surface,1);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
        gl.uniform1f(surface,0);gl.drawArrays(gl.POINTS,0,cols*rows);
    };
}
