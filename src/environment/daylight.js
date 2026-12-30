'use strict';
// A stylised summer day. Game time is independent of animation and navigation.
Apt.clock=()=>{
  const {PI,sin,cos,clamp}=Apt;
  const lat=35.65*PI/180,tilt=21*PI/180,bearing=Apt.observer.bearing*PI/180;
  let dayMinutes=12;
  const state={minutes:0,paused:false,tower:0,sun:[0,0,0],sky:new Float32Array(4),set,advance,
    get dayMinutes(){return dayMinutes},
    setDayMinutes(value){
      if(![12,30,60].includes(value))return;
      dayMinutes=value;
    }
  };
  function ease(t){t=clamp(t);return t*t*(3-2*t)}
  function set(minutes){
    state.minutes=((minutes%1440)+1440)%1440;
    // Local solar noon near 11:42. Rotate east/up/north into room coordinates.
    const a=(state.minutes-702)*PI/720;
    const east=-cos(tilt)*sin(a),north=cos(lat)*sin(tilt)-sin(lat)*cos(tilt)*cos(a);
    const up=sin(lat)*sin(tilt)+cos(lat)*cos(tilt)*cos(a);
    const {sun,sky}=state;
    sun[0]=east*cos(bearing)-north*sin(bearing);
    sun[1]=up;
    sun[2]=-east*sin(bearing)-north*cos(bearing);
    // Direct sunlight, high sun, dark sky and electric light are staggered.
    sky[0]=ease((up+.012)/.115);
    sky[1]=ease((up-.135)/.33);
    sky[2]=1-ease((up+.183)/.214);
    sky[3]=1-ease((up+.009)/.291);
    // Ordinary summer Landmark Light, from sunset to midnight.
    state.tower=state.minutes<720?0:(1-ease((up+.028)/.04))*ease(1440-state.minutes);
  }
  function advance(seconds){
    if(!state.paused&&seconds>0)set(state.minutes+seconds*24/dayMinutes);
  }
  set(17*60+50);
  return state;
};

// Bake a low-frequency light field once. Each texel stores intensity and
// the first directional moment so the shader can shade curved surfaces
// without looping over all the bulbs in the apartment at every pixel.
Apt.lampVolume=room=>{
  const width=96,height=24,depth=80,scale=8;
  const values=new Float32Array(width*height*depth*4);
  const walls=room.walls.filter(w=>w.symbol!=='window');
  for(const {x,y,z,power,radius} of room.lamps){
    const reach=radius*radius;
    for(let k=0;k<depth;k++){
      const dz=z+5-(k+.5)/scale;
      if(Math.abs(dz)>=radius)continue;
      for(let i=0;i<width;i++){
        const dx=x+6-(i+.5)/scale,flat=dx*dx+dz*dz;
        if(flat>=reach)continue;
        // Reject an entire vertical column if a partition blocks the lamp.
        const ix=1/(dx||1e-8),iz=1/(dz||1e-8);
        if(walls.some(w=>{
          const u=(x-w.x)*ix,v=(z-w.z)*iz;
          const r=w.w*Math.abs(ix),s=w.d*Math.abs(iz);
          return Math.max(u-r,v-s,0)<Math.min(u+r,v+s,1);
        }))continue;
        for(let j=0;j<height;j++){
          const dy=y-(j+.5)/scale,d2=flat+dy*dy;
          if(d2>=reach)continue;
          const falloff=1-d2/reach;
          const energy=power*falloff*falloff/(1+d2*1.18);
          const f=energy/Math.sqrt(.027+d2),offset=4*(i+width*(j+height*k));
          values[offset]+=dx*f;values[offset+1]+=dy*f;
          values[offset+2]+=dz*f;values[offset+3]+=energy;
        }
      }
    }
  }
  const data=new Uint8ClampedArray(values.length);
  for(let i=0;i<values.length;i++)data[i]=i%4===3?values[i]*85:128+values[i]*48;
  return {width,height,depth,data:new Uint8Array(data.buffer)};
};
