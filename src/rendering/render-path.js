'use strict';
// Compare the direct pass with depth prewriting, visible room ranges and
// clipped mirrors as one unit. Never switch resolution or materials here.
Apt.renderPath=()=>{
  const decisions=new Map();
  let key=null,stage=null,depth=false,settle=0,age=0,last=false;
  let supported=false,limit=60;
  function reset(){
    key=stage=null;depth=false;settle=age=0;
  }
  function remember(choice){
    depth=last=choice;stage=null;
    if(decisions.size>=32)decisions.delete(decisions.keys().next().value);
    decisions.set(key,choice);
  }
  function start(trial,base){
    depth=trial;age=0;
    stage={trial,base,times:[]};
  }
  function select(id,stationary){
    if(id===null){reset();return false}
    // With no timing extension a result only describes the observed cap.
    if(!supported)id+='/'+limit;
    if(key!==id){
      key=id;stage=null;settle=0;
      depth=decisions.get(id)??last;
    }
    if(!stationary){
      // Do not carry an unfinished trial through a long camera movement.
      settle=age=0;stage=null;
      return depth=decisions.get(id)??last;
    }
    if(decisions.has(key))return depth;
    if(++settle===4)start(false,0);
    // An implementation exposing the extension can still stop returning
    // valid samples (disjoint clock, driver reset). Do not hold auto forever.
    if(stage&&++age>75)remember(last);
    return depth;
  }
  function sample(ticket,ms){
    if(!stage||stage!==ticket||!(ms>0&&ms<250))return;
    const t=stage.times;
    t.push(ms);
    if(t.length<(supported?7:18))return;
    t.sort((a,b)=>a-b);
    const cost=supported?t[3]:t.slice(1,-1).reduce((a,b)=>a+b,0)/(t.length-2);
    if(!stage.trial){
      // Extra geometry costs more than it saves on fast GPUs. Without a
      // timer, compare actual cadence only if the requested rate is missed.
      if(cost<(supported?7.5:1030/(limit||60)))remember(false);
      else start(true,cost);
    }else{
      remember(cost<stage.base*(supported?.94:.90));
    }
  }
  return {select,reset,sample,
    set timed(value){supported=value},
    elapsed(dt,cap){
      if(supported)return;
      if(limit!==cap){limit=cap;reset()}
      if(age>2)sample(stage,dt*1000);
    },
    get testing(){return !!stage},
    get ticket(){return age>2?stage:null},
    get depth(){return depth}
  };
};

// The same position transform as the rigid room surfaces in light.js.
// Displaced surfaces, disappearing photo cells and the flame never occlude
// other geometry in this pass. Furniture and walls retain their original
// LESS depth test in the subsequent colour pass, including coplanar details.
Apt.opaqueDepth=({gl,program,home})=>{
  const shader=program('#version 300 es\n'+
    'layout(location=0) in vec3 position;layout(location=3) in float material;\n'+
    'uniform mat4 vp;void main(){gl_Position=material<30.?vp*vec4(position,1.):vec4(0.,0.,2.,1.);}',
    '#version 300 es\nprecision highp float;void main(){}');
  const vp=gl.getUniformLocation(shader,'vp');
  return (matrix,ranges,panes,revision)=>{
    gl.useProgram(shader);gl.uniformMatrix4fv(vp,false,matrix);
    gl.colorMask(false,false,false,false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(0,4);
    home(ranges);
    if(panes.length){
      // Bias glass toward the eye, so even a depth tie is considered visible.
      gl.depthMask(false);
      gl.polygonOffset(0,-4);
      for(const pane of panes)pane.covered=pane.occlusion.test(revision,pane.draw);
      gl.depthMask(true);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.colorMask(true,true,true,true);
  };
};
