'use strict';
// Render the air outside the two facades after the city, before glazing.
// Instanced quads have permanent seeds. Changing the camera, intensity or
// time of day never reassigns a flake to a different trajectory.
Apt.precipitation=program=>{
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 origin;
    layout(location=1) in vec4 traits;
    uniform mat4 vp;
    uniform vec2 pixels;
    uniform vec4 flow; // seconds, integrated wind, current wind, pixels per radian
    uniform vec3 layer; // precipitation strength, reciprocal capacity, night
    uniform bool snow;
    out vec2 uv;
    flat out vec4 tint;
    flat out float softness;
    void main(){
      gl_Position=vec4(2.,2.,2.,1.);
      float t=flow.x,wind=flow.y,amount=layer.x;
      float size=traits.x*traits.x;
      float phase=6.2831853*origin.w;
      float speed=snow?.34+.41*traits.y+.13*size:3.92+2.86*traits.y+size;
      // Each particle follows a continuous path in metres. Wind is integrated
      // once on the CPU. Small eddies bend the path slowly, independently.
      float drift=snow?.28+.41*traits.z:speed*(.31+.11*traits.z);
      vec3 shift=vec3(wind*drift,-speed*t,-wind*drift*.54);
      if(snow){
        float wave=(.32+.27*traits.w)*t+phase;
        shift.x+=.153*sin(wave)+.082*sin(.23*t+2.*phase);
        shift.z+=.091*cos(wave*.76+phase);
      }else{
        shift.x+=.12*sin(.82*t+phase);
      }
      const vec3 span=vec3(37.,22.,34.);
      vec3 local=mod(origin.xyz*span+shift,span)-.5*span;
      vec3 p=local+vec3(1.,1.4,-3.);
      float outside=max(p.x-5.5,-4.8-p.z);
      if(outside<.045)return;
      vec4 clip=vp*vec4(p,1.);
      if(clip.w<.16||any(greaterThan(abs(clip.xy),vec2(1.28*clip.w))))return;
      // Seamless wrapping happens only in the fully faded outer shell.
      vec3 edge=.5*span-abs(local);
      float fade=smoothstep(.05,.48,outside)*smoothstep(0.,2.3,min(min(edge.x,edge.y),edge.z));
      fade*=smoothstep(0.,.085,amount-float(gl_InstanceID)*layer.y);
      float ppm=flow.w/clip.w;
      float near=1.-smoothstep(1.65,7.8,clip.w);
      uv=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
      vec2 delta;
      if(snow){
        float radius=(.009+.0215*size)*ppm*(.81+.36*amount);
        float blur=.91+near*(1.24+2.1*size);
        float px=radius+blur;
        softness=clamp(blur/px,.19,1.);
        vec2 shape=uv*vec2(.82+.31*traits.z,.88+.27*traits.y);
        delta=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*shape*px;
        float a=(.78+.21*traits.w)*min(1.,2.12*radius/blur)*(.98-.28*near);
        tint=vec4(mix(vec3(1.),vec3(.835,.899,1.),layer.z),a*fade);
      }else{
        // The streak follows the projected velocity, including perspective
        // when looking through the return window or down towards the street.
        vec3 velocity=vec3(flow.z*drift,-speed,-.54*flow.z*drift);
        vec4 v=vp*vec4(velocity,0.);
        vec2 along=(v.xy-clip.xy/clip.w*v.w)*pixels*.5/clip.w;
        float lengthPx=length(along);
        along/=max(.001,lengthPx);
        float halfSpan=lengthPx*(.012+.012*traits.w)*(.75+.46*amount)+.64;
        float width=(.0018+.0026*size)*ppm;
        float blur=.75+near*.66;
        delta=along*uv.y*halfSpan+vec2(-along.y,along.x)*uv.x*(width+blur);
        softness=blur/(width+blur);
        float a=(.36+.34*traits.z)*min(1.,2.55*width/blur);
        tint=vec4(mix(vec3(.946,.982,1.),vec3(.763,.85,.977),layer.z),a*fade);
      }
      clip.xy+=delta*2.*clip.w/pixels;
      // Depth .92 separates all room geometry from the distant city.
      gl_Position=vec4(clip.xy,.84*clip.w,clip.w);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform bool snow;
    in vec2 uv;
    flat in vec4 tint;
    flat in float softness;
    out vec4 frag;
    void main(){
      float profile;
      if(snow){
        float d=length(uv);
        profile=1.-smoothstep(max(0.,.72-1.24*softness),1.,d);
        profile*=1.-.24*d;
      }else{
        profile=1.-smoothstep(.19*(1.-softness),1.,abs(uv.x));
        profile*=1.-smoothstep(.15,.98,abs(uv.y-.02));
      }
      frag=vec4(tint.rgb,tint.a*profile);
    }`;
  const p=program(vertex,fragment),vao=gl.createVertexArray();
  const capacity={rain:40800,snow:26400},rng=Apt.seed(108719);
  const seeds=Float32Array.from({length:capacity.rain*8},()=>rng());
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,seeds,gl.STATIC_DRAW);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
    gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  const uniform=name=>gl.getUniformLocation(p,name);
  const vp=uniform('vp'),pixels=uniform('pixels'),flow=uniform('flow'),layer=uniform('layer'),snow=uniform('snow');
  return (cam,env,width,height,night)=>{
    const w=env.weather;
    gl.useProgram(p);gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(vp,false,cam.vp);
    gl.uniform2f(pixels,width,height);
    gl.uniform4f(flow,env.seconds,env.windTravel,w.wind,height*.5/cam.lens[1]);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    for(const type of ['rain','snow']){
      const amount=w[type],count=capacity[type];
      if(amount<=.008)continue;
      gl.uniform1i(snow,+(type==='snow'));
      gl.uniform3f(layer,amount,1/count,night);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.ceil(count*amount));
    }
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  };
};
