'use strict';
// Distant bursts in the same metre coordinates and depth buffer as the
// district. Only their launch events live on the CPU. Each spark is a
// short analytic history sampled along a drag-and-gravity trajectory.
Apt.fireworkDisplay=(gl,program)=>{
  let fire,uniforms;
  function setup(){
    fire=program(`#version 300 es
      precision highp float;
      uniform mat4 vp;
      uniform vec4 shell; // origin and time since ignition
      uniform vec4 style; // radius, variant, seed, opacity
      uniform vec4 viewInfo;
      uniform vec3 tint,heart;
      out vec4 blaze;
      flat out float wide;
      float rand(float x){
        float v=fract((x+style.z)*.1031);
        v*=v+33.33;
        v*=v+v;
        return fract(v);
      }
      void main(){
        float i=float(gl_InstanceID),j=float(gl_VertexID);
        float t=shell.w,kind=style.y,r=style.x;
        vec3 point=shell.xyz;
        vec2 gust=viewInfo.zw;
        float width=0.,power=0.;
        wide=0.;
        vec3 hue=tint;
        float q=rand(i),q2=rand(i+722.21),q3=rand(i+589.3);
        if(i==0.){
          // A low, quickly fading flash, then a diffuse half-lit cloud.
          wide=1.;
          float a=max(0.,t);
          float fade=smoothstep(-.03,.043,t)*(1.-smoothstep(.021,2.92,t));
          width=r*(.39+1.78*(1.-exp(-2.6*a)));
          power=(.178+.67*exp(-17.*a))*fade;
          hue=mix(vec3(1.,.69,.328),tint,smoothstep(.034,.376,a));
          point.xz+=gust*a;
          if(j>0.){
            float theta=17.34*j+style.z;
            vec3 smoke=vec3(cos(theta),sin(theta),0.)*r*.465*(1.-exp(-2.*a));
            point+=smoke;
            point.y+=a*4.;
            width=r*(.52+.287*a);
            power=j<8.?.029*fade:0.;
            hue=mix(hue,vec3(.56,.592,.784),.64);
          }
          if(t<0.)power=0.;
        }else if(i==1.){
          // The lift charge spends most of its first second below
          // the skyline. Only the last handful of embers clear the roofs.
          float at=t-.015*j;
          float u=clamp(1.+at*.69,0.,1.);
          float ht=shell.y+127.;
          point.y-=ht*(1.-u)*(1.-.21*u);
          point.x+=(1.-u)*(27.*sin(style.z)+2.8*sin(u*23.));
          width=j<.5?6.3:3.5;
          power=(1.-smoothstep(-.06,.016,at))*(1.-j/18.)*smoothstep(.03,.32,u);
          hue=vec3(1.,.591,.263);
        }else{
          bool inner=mod(i,6.)<.5;
          float a=i*2.39996323+q*.155;
          float z=2.*fract((i-2.)/viewInfo.x)-1.;
          bool ring=kind==2.&&!inner;
          if(ring)z=(q-.5)*.111+.18*cos(a);
          float planar=sqrt(max(0.,1.-z*z));
          vec3 v=vec3(planar*cos(a),planar*sin(a),z);
          if(ring)v.y*=.842;
          bool willow=kind==1.;
          float tail=willow?1.087:kind==3.?.173:.526;
          float ago=j>16.5?0.:pow(j/16.,1.31)*tail;
          float raw=t-ago-.026*q;
          float age=max(0.,raw);
          float speed=(inner?.473:.982)*(willow?.693+.56*q2:.934+.119*q2);
          if(kind==3.)speed*=.42+.66*q;
          float friction=willow?1.59:2.056;
          float dist=(1.-exp(-age*friction))*r*speed;
          point+=v*dist;
          point.y-=(willow?13.9:9.43)*age*age;
          point.xz+=gust*(age*age*.3+ago*.4);
          float life=(willow?2.78:kind==3.?1.52:2.08)*(.863+.397*q3);
          float heat=1.-smoothstep(life*.39,life,age);
          vec3 white=vec3(1.,.846,.535);
          hue=inner?heart:tint;
          if(willow)hue=mix(vec3(1.,.52,.203),vec3(1.,.914,.609),q2);
          hue=mix(white,hue,smoothstep(.023,.28,age));
          hue=mix(hue,vec3(1.,.463,.168),.47*(1.-heat));
          float flicker=.791+.209*sin(15.*age+28.*q3);
          float grains=kind==3.?smoothstep(-.57,.42,cos(21.*age+i*1.62)):1.;
          power=heat*heat*flicker*grains*smoothstep(-.01,.049,raw);
          power*=j<.5?1.86:.93*exp(-2.14*ago/tail);
          width=(j<.5?6.64:3.94)*(.65+.539*q3)*(.62+.38*heat);
          if(j>16.5){
            width*=4.41;
            power*=.144;
            wide=1.;
          }
        }
        gl_Position=vp*vec4(point,1.);
        float pixels=viewInfo.y/max(1.,gl_Position.w);
        float size=width*pixels;
        gl_PointSize=clamp(size,wide>.5?2.31:1.59,wide>.5?318.:13.);
        if(power<=.001||gl_Position.w<1.){
          gl_Position=vec4(-3.,0.,0.,1.);gl_PointSize=1.;
        }
        blaze=vec4(hue,power*style.w*(wide>.5?1.:clamp(size*.95,.42,1.21)));
      }`,`#version 300 es
      precision highp float;
      in vec4 blaze;
      flat in float wide;
      out vec4 frag;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        if(d>1.)discard;
        float shape=wide>.5?exp(-3.9*d)*(1.-d):
          .82*exp(-9.7*d)+.36*exp(-2.9*d);
        frag=vec4(blaze.rgb,blaze.a*shape);
      }`);
    uniforms=Object.fromEntries(['vp','shell','style','viewInfo','tint','heart'].map(k=>[k,gl.getUniformLocation(fire,k)]));
  }
  // The overnight programme uses a slow rhythm. Launches do not start
  // in response to a camera change, and no sound cue is generated.
  const notes=[
    [0,-341,226,2015,143,0],[.72,367,205,2010,129,2],
    [3.92,297,275,2350,178,1],[6.73,-515,158,2151,118,3],
    [7.21,-321,186,2100,131,2],[8.01,-445,296,2260,179,0],
    [11.91,373,219,2120,148,0],[12.35,569,176,2184,115,3],
    [14.16,-301,251,2090,160,1],[17.72,322,269,2130,154,2],
    [18.24,479,174,2050,119,0],[21.46,484,223,2270,192,1],
    [22.19,-377,243,2050,173,0],[22.61,-625,202,2340,145,3],
    [23.14,259,172,2325,108,3]
  ];
  const palette=[[1,.328,.377],[.325,.838,1],[1,.66,.217],[.841,.449,1],[.353,1,.659],[1,.821,.488]];
  return (pose,env,height)=>{
    const level=env?.events?.fireworks;
    if(!(level>.003))return;
    if(!fire)setup();
    const u=uniforms,epoch=env.seconds+1.35,period=26.87,plan=env.events.seed;
    gl.useProgram(fire);
    gl.uniformMatrix4fv(u.vp,false,pose.far);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ZERO,gl.ONE);
    gl.depthMask(false);
    const wind=env.weather.wind;
    for(let n=0;n<notes.length;n++){
      const [start,x,y,range,radius,shape]=notes[n];
      const cycle=Math.floor((epoch-start+1.5)/period);
      const age=epoch-start-period*cycle;
      if(age< -1.5||age>(shape===1?4.57:3.37))continue;
      const key=plan+173*n+821*cycle,h=Math.sin(key),c=Math.abs(key)%palette.length;
      const count=shape===1?246:shape===2?152:shape===3?215:278;
      gl.uniform4f(u.viewInfo,count,height/(2*pose.lens[1]),2+13*wind,4*wind);
      gl.uniform4f(u.shell,x+57*h,y+19*Math.cos(key),-range,age);
      gl.uniform4f(u.style,radius*(1+.072*h),shape,key%1024,level);
      gl.uniform3fv(u.tint,palette[c]);
      gl.uniform3fv(u.heart,palette[(c+3+Math.abs(cycle)%2)%palette.length]);
      gl.drawArraysInstanced(gl.POINTS,0,18,count+2);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  };
};
