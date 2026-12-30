'use strict';
// These bindings are the interface expected by the original viewer's classic scripts.
let gl, model, buffer, draw=()=>{}, lightKey='';
// Programs are linked once. Cache even inactive uniforms (null) without
// retaining programs after their owning renderer has been released.
const programUniforms=new WeakMap();
function loc(p,k){
  let locations=programUniforms.get(p);
  if(!locations){locations=new Map();programUniforms.set(p,locations)}
  if(!locations.has(k))locations.set(k,gl.getUniformLocation(p,k));
  return locations.get(k);
}
function tex(){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  for(const i of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,i,gl.CLAMP_TO_EDGE);
  for(const i of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,i,gl.NEAREST);
  return t;
}
// The jaw is part of the same surface as the throat. When she looks
// down, sharing its lower rim with Neck pulls the chin off its own arc.
// Transfer only the neck's influence, fading out above the choker and
// behind the jaw. Keep the bind shape, expressions and all other weights.
Apt.supportJaw=({positions,joints,weights},slot)=>{
  const head=slot('Head'),neck=slot('Neck');
  function fade(t){t=Apt.clamp(t);return t*t*(3-2*t)}
  for(let j=0,i=0;j<joints.length;j+=4,i+=3){
    const x=Math.abs(positions[i]),y=positions[i+1],z=positions[i+2];
    if(y<=1.305||y>1.38)continue;
    const lift=fade((y-1.305+.31*Math.max(0,z-.044))/.026);
    const lock=lift*fade((z+.61*x-.017)/.042);
    if(lock===0)continue;
    let from=-1,to=-1;
    for(let q=j;q<j+4;q++){
      if(joints[q]===neck&&weights[q]>0)from=q;
      if(joints[q]===head||(!weights[q]&&to<0))to=q;
    }
    if(from<0||to<0)continue;
    const shift=weights[from]*lock;
    weights[from]-=shift;
    joints[to]=head;weights[to]+=shift;
  }
};
// The profile shapes were authored for a nearly level camera. Evaluate
// the ray from the face to the lens in the live head frame, even while
// she rolls on her side. Looking down the head axis needs no lateral bias.
Apt.profileTurn=(camera,head)=>{
  const view=Apt.times(camera,head);
  const p=Apt.transform(view,[0,1.412,.052]);
  const [x,y,z]=[0,4,8].map(i=>-(view[i]*p[0]+view[i+1]*p[1]+view[i+2]*p[2]));
  const radius=Math.hypot(x,z);
  if(radius<.001||z<=0)return 0;
  const angle=Math.atan2(-x,z),yaw=Math.abs(angle);
  const fade=t=>{t=Apt.clamp(t);return t*t*(3-2*t)};
  const profile=fade(yaw/.58)*fade((1.46-yaw)/.84);
  return Math.sign(angle)*.34*profile*fade(1.22-1.38*Math.abs(y)/radius);
};
Apt.loadMiki=async function(renderer,files) {
  const {times,rotation,mat3,unit,transform,view,clamp}=Apt;
  const root='assets/miki/';
  async function resource(path,binary=false){
    let data;
    if(files){
      data=files.find(f=>f.webkitRelativePath.split('/').slice(1).join('/')===path);
      if(!data)throw Error('找不到 '+path+'，请选择 assets/miki 文件夹。');
    }else{
      data=await fetch(root+path);
      if(!data.ok)throw Error('无法读取 '+root+path);
    }
    return binary?data.arrayBuffer():data.text();
  }
  function script(name){
    return new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src=root+'source/'+name+'.js';
      tag.onload=resolve;tag.onerror=()=>reject(Error('未能载入 '+tag.src));
      document.head.appendChild(tag);
    });
  }
  const includes=['skinning.glsl','stage_light.glsl','nylon.glsl','emotes.glsl'];
  const [raw,template,...sources]=await Promise.all([
    resource('Miki-LOD2.glb',true),resource('source/view.html'),...includes.map(k=>resource('source/'+k))
  ]);
  const header=new DataView(raw),length=header.getUint32(12,true);
  model=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,length)));
  buffer=i=>{
    const v=model.bufferViews[i];
    return new Uint8Array(raw,28+length+(v.byteOffset||0),v.byteLength);
  };
  // The release scripts and shaders are read-only inputs to this demo.
  // Share the former cross-fade attributes with Alert, Pout and Gasp.
  // Facial meshes have a free fourth slot for a single-eye wink on prints.
  // Garments and their piping take the early cloth branch in both passes.
  const accents=Apt.faceWeights?new Float32Array(3):null;
  const skinSource=accents?sources[0]
    .replace('vec3 perform(){','layout(location=4) in vec3 clayNormal;uniform vec3 homeEmote;vec3 perform(){')
    .replace('+winkSmile.xyz*winkWeight;', '+clayNormal*winkWeight;')
    .replace('return mix(outgoing.xyz,movement+transition.y*eyelidTravel.xyz,transition.x)+',
      'return movement+mat3(outgoing.xyz,eyelidTravel.xyz,winkSmile.xyz)*homeEmote+'):sources[0];
  function shader(id){
    const start='const '+id+'=`',offset=template.indexOf(start);
    if(offset<0)throw Error('角色着色器版本不匹配');
    return template.slice(offset+start.length).split('`;')[0]
      .replace('${skinSource}',skinSource)
      .replace(/\/\*#include ([\w.]+)\*\//g,(_,name)=>sources[includes.indexOf(name)]);
  }
  // The colour and shadow passes sample the same simulated cloth.
  // Keep the previous analytic drape for live comparison in the viewer.
  const slotOf=name=>model.skins[0].joints.findIndex(i=>model.nodes[i].name===name);
  const drape=`
    ${Apt.foamField||''}
    ${Apt.foamField?`#define SOFT_SEAT
    uniform mat4 toRoom;
    uniform float padType;
    uniform float pouchAngle;
`:''}
    uniform vec4 sitting; // thigh angle, hip Y, hip Z, cushion height
    #ifdef SOFT_SEAT
    ${Apt.foldRibbon||''}
    float fabricTop(vec3 v){
      vec3 p=(toRoom*vec4(v,1.)).xyz;
      bool sofa=padType==1.,sill=padType==2.;
      float top=sofa?.409:sill?.4355:.468;
      // A dangling foot can be well below the seat. Follow the rounded
      // lip only inside the footprint, as on the separate wardrobe meshes.
      float inset=sofa?min(p.x-3.667,min(-1.224-p.z,p.z+3.526)):
        sill?min(-3.8115-p.z,1.129-abs(p.x+1.118)):1.;
      if(inset<-.13||v.y<top-.16)return -.1;
      float rim=sofa?.078:.051;
      float edge=max(0.,rim-inset-.003);
      vec2 d=abs(p.xz-(sofa?vec2(4.015,-1.492):sill?vec2(-1.883,-4.095):vec2(-5.433,-2.313)));
      if(sill)d.x+=bolsterShift()*smoothstep(-1.924,-1.712-bolsterShift(),p.x);
      vec2 extent=sofa?vec2(.2565,.1865):sill?vec2(.1815,.237):vec2(.2165,.355);
      float border=max(d.x-extent.x,d.y-extent.y);
      float pillow=1.-smoothstep(-.071,.012,border);
      float blanket=sofa?.020*(1.-smoothstep(.175,.21,abs(p.z+2.713))):
        sill?.021*(1.-smoothstep(.22,.261,abs(p.x+.396))):.015*(1.-smoothstep(.16,.196,abs(p.x+5.072)));
      float bottom=top+blanket-dent(p.xz,false).x;
      float support=(sofa?.498:sill?.5285:.545)-dent(p.xz,true).x;
      float level=mix(bottom,max(support,bottom),pillow)-edge*edge*(.52+.14*edge/rim)/rim;
      return mix(v.y-.03,level,smoothstep(top-.16,top-.084,v.y));
    }
    #endif
    uniform int surface;
    uniform float bedRest;
    uniform float rollRest;
    uniform bool sideRest;
    uniform vec2 biteJaw;
    uniform float legFold;
    uniform vec4 chairFrame; // transverse axis, origin on the pad
    uniform vec4 chairPad;   // half-extents, edge radius, bolster height
    uniform vec3 legs[4];
    // Patella, KneeRoll and DeepFlex are already in perform(). Rebuild
    // their fully flexed surface at the heart pose's bend, retaining the
    // seated leg's own twist. Then distribute just the extra bend across
    // the joint instead of compressing the same rows of skin twice.
    uniform vec3 ankles[2];
    uniform float heartHalf;
    mat3 capNormal=mat3(1.);
    mat3 kneeNormal=mat3(1.);
    float kneeWeight=0.;
    mat3 hinge(float a){
      float c=cos(a),s=sin(a);
      return mat3(1.,0.,0.,0.,c,s,0.,-s,c);
    }
    vec3 bendKnee(vec3 p,vec3 rest,vec3 skinned){
      int i=p.x>0.?1:0;
      int tibia=i==1?${slotOf('Shin.L')}:${slotOf('Shin.R')};
      int femur=i==1?${slotOf('Thigh.L')}:${slotOf('Thigh.R')};
      vec3 hingePoint=vec3(sign(p.x)*.06223,.48133,.01143);
      float h=p.y-hingePoint.y;
      if(abs(h)>.112)return skinned;
      vec3 k=legs[2*i+1];
      vec3 thigh=normalize(legs[2*i]-k),shin=normalize(k-ankles[i]);
      float extra=.5*acos(clamp(dot(thigh,shin),-1.,1.))-heartHalf;
      if(extra<=0.)return skinned;
      vec3 along=normalize(thigh+shin),radial=normalize(shin-thigh);
      mat3 basis=mat3(cross(along,radial),along,radial);
      float w=dot(weights,vec4(equal(ivec4(joints),ivec4(tibia))));
      mat3 upper=hinge(extra)*transpose(basis)*mat3(joint(femur));
      mat3 lower=hinge(-extra)*transpose(basis)*mat3(joint(tibia));
      // The front turns over a short patellar plane. The back of the
      // knee folds over a wider interval so the tissue stays ordered.
      float front=smoothstep(-.023,.036,p.z);
      float lengthScale=mix(.079,.050,front);
      float turn=-extra*sign(h)*smoothstep(0.,lengthScale,abs(h));
      kneeNormal=basis*hinge(turn)*(upper*(1.-w)+lower*w);
      kneeWeight=smoothstep(0.,.041,extra)*(1.-smoothstep(.080,.112,abs(h)));
      vec3 posed=k+kneeNormal*(rest-hingePoint);
      // Keep the showcase fold. Shape the back of the calf in shin
      // coordinates, so the upper contour follows the leg even at 93°.
      float rear=1.-smoothstep(-.028,.017,p.z);
      float lateral=abs(p.x)-.06223-.107*h;
      float fold=h+.23*lateral;
      float core=1.-smoothstep(.021,.088,abs(fold));
      float hollow=exp(-pow(abs(fold/.010),2.));
      float pressure=.59+.41*smoothstep(.04,.162,extra);
      float cushion=pressure*rear*core;
      posed-=radial*cushion*(.0115-.0026*hollow);
      posed+=basis[0]*sign(p.x)*lateral*.072*cushion;

      vec3 back=normalize(shin*dot(radial,shin)-radial);
      float down=dot(k-posed,shin);
      float depth=dot(posed-k,back);
      float width=dot(posed-k,basis[0]);
      float u=clamp((down-.045)/.063,0.,1.);
      float arc=.049+.010*u*u*(3.-2.*u);
      float radius=arc-10.*width*width;
      float blend=(1.-smoothstep(-.021,.002,p.z))*pressure*smoothstep(-.004,.016,-h)
        *(1.-smoothstep(.015,.041,abs(lateral)))
        *(1.-smoothstep(.070,.106,-fold));
      float seam=exp(-pow(abs((h+.009)/.019),2.));
      posed+=blend*(back*(radius-depth)-shin*(.004*seam));
      // Match the normal to the slope of the same continuous profile.
      float slope=.010*6.*u*(1.-u)/.063;
      vec3 profile=normalize(back+shin*slope+basis[0]*(20.*width));
      kneeNormal=kneeNormal*(1.-.48*blend)+outerProduct(profile,vec3(0.,0.,-1.))*(.48*blend);
      return mix(skinned,posed,kneeWeight);
    }
    float lapAngle=0.;
    // Drape one continuous ring around both raised thighs. Use the
    // original radial relief to keep the pleats and the scalloped trim.
    vec3 tuckedSkirt(vec3 p,vec3 base){
      vec2 radial=p.xz*vec2(.78,1.);
      float r=max(length(radial),.001);
      vec2 u=radial/r;
      float h=clamp((.944-p.y)/.231,0.,1.07);
      float fluting=clamp(r-(.094+.091*h),-.041,.022)*.43;
      float side=smoothstep(-.067,.067,p.x);
      vec2 axis=normalize(mix((legs[1]-legs[0]).yz,(legs[3]-legs[2]).yz,side));
      vec2 up=vec2(axis.y,-axis.x);
      float front=smoothstep(-.68,.74,u.y);
      // The light trim curls inward at the knee. Close the hem from
      // below as each foot leaves the floor, keeping the two sides in step.
      float rim=smoothstep(.64,1.03,h);
      float along=mix(-.073+.36*h,.137+.19*h,front);
      float lining=smoothstep(.66,.985,-u.y)*h*h;
      float outward=u.y*(.129+fluting-.042*h-.022*rim)+.017*lining;
      vec2 yz=along*axis+outward*up;
      // Keep the side pleats outside the outer thigh and let the
      // underside follow the tuck below the knees.
      float x=u.x*(.177+.006*h+fluting-.044*rim);
      float attach=smoothstep(.012,.21,h);
      lapAngle=mix(lapAngle,atan(axis.x,axis.y)+1.571,attach*legFold);
      vec3 ring=mix(base,vec3(x,sitting.yz+yz),attach);
      // Roll the front out from the fitted waist across the tops
      // of the thighs before it drops around the outer seams.
      ring.x+=sign(p.x)*.023*smoothstep(.026,.083,abs(p.x))*(1.-smoothstep(.1,.38,h))*attach;
      #ifdef SOFT_SEAT
      // The back pleats spread under the sitting bones when the knees
      // come up. Keep a continuous seam between the waist and the hem.
      float seatFold=smoothstep(.016,.245,h)*(1.-smoothstep(.34,.79,h))*
                     (1.-smoothstep(-.84,.124,u.y));
      ring.y-=.078*seatFold;
      ring.z-=.026*seatFold;
      #endif
      return ring;
    }
    // Shared drape for prone poses and the waistband outside the flounces.
    vec3 turnedSkirt(vec3 p,vec3 base){
      float h=clamp((.944-p.y)/.226,0.,1.09);
      vec2 radial=p.xz*vec2(.78,1.);
      float r=max(.001,length(radial));
      vec2 u=radial/r;
      float ripple=clamp(r-(.095+.089*h),-.044,.024)*.364;
      float reach=.936;
      #ifdef SOFT_SEAT
      // The hem follows the raised thigh farther when the knees separate.
      reach+=.11*smoothstep(.12,.34,length(legs[3]-legs[1]));
      #endif
      float s=clamp(-.152+reach*h,0.,.927);
      vec3 rLeg=mix(legs[0],legs[1],s),lLeg=mix(legs[2],legs[3],s);
      vec3 wing=normalize(lLeg-rLeg);
      vec3 normal=normalize(cross(wing,legs[0]+legs[2]-legs[1]-legs[3]));
      vec3 at=mix(rLeg,lLeg,u.x*.5+.5)
        +wing*u.x*(.094+ripple)+normal*u.y*(.117-.025*h+ripple);
      at.y-=.021*smoothstep(.39,.96,h);
      return mix(base,at,rollRest*smoothstep(.04,.35,h));
    }
    // Follow a section across both thighs. Keep the distance along the
    // fabric monotone, including the part behind the hip joint.
    vec3 pleatNormal=vec3(0.);
    float pleatBlend=0.;
    vec3 sideSkirt(vec3 p,vec3 base,float panel){
      bool outer=panel==1.;
      float blend=smoothstep(0.,.78,rollRest);
      float back=smoothstep(.015,.097,-p.z);
      float fall=1.-smoothstep(.853,.956+.033*back,p.y);
      // Let the top knee draw the front hem forward. The back edge
      // stays near the cushion as the legs change their angle.
      float s=(.896-p.y)*4.62-.061*(1.-smoothstep(.703,.769,p.y));
      float apron=smoothstep(.02,.132,p.z)*(1.-smoothstep(.754,.84,p.y));
      s+=.079*apron;
      vec3 right=mix(legs[0],legs[1],s),left=mix(legs[2],legs[3],s);
      vec3 across=normalize(left-right);
      vec3 along=normalize(legs[1]+legs[3]-legs[0]-legs[2]);
      vec3 front=normalize(cross(along,across));
      vec2 radial=p.xz*vec2(.78,1.);
      float r=max(.001,length(radial));
      vec2 u=radial/r;
      float drop=smoothstep(.0,.75,s);
      // Preserve the original pleats and leave room for the turned-in
      // underside of each hem. Panel 3 is the short inner lining.
      float ridge=(r-(.106+.073*drop))*(panel==3.?.22:.42);
      float layer=outer?.024+.028*back:panel==3.?-.031:0.;
      float reverse=1.-smoothstep(-.36,.24,dot(normal.xz,u));
      if(surface==0)layer-=reverse*(outer?.012:.008);
      if(panel==2.)layer-=.014*smoothstep(.035,.122,-p.z);
      float width=.102-.023*drop+layer+ridge;
      float depth=.109-.020*drop+layer+ridge;
      depth-=(outer?.032:.047)*smoothstep(.022,.105,-p.z)*(1.-smoothstep(.04,.49,s));
      depth-=.014*drop*(1.-abs(u.x));
      // A soft wave down the free edge echoes the original pleat grain.
      float grain=14.*u.x+3.*u.y+2.4*s;
      float wave=sin(grain);
      depth+=.005*wave*smoothstep(-.13,.19,s);
      float spread=u.x*(1.+.29*u.y*u.y);
      vec3 at=mix(right,left,.5+.5*spread)+across*u.x*width+front*u.y*depth;
      at.y-=.009*drop;
      float nearKnee=smoothstep(-.22,.26,across.y*u.x);
      at.z+=apron*mix(-.019,.057,nearKnee);
      at.y-=.014*apron*(1.-nearKnee);
      at.z-=.004*smoothstep(.2,.85,s)*smoothstep(.0,.72,u.y)*wave;
      pleatBlend=blend*fall;
      vec2 slope=normal.xz*vec2(1.28,1.);
      float flute=dot(slope,vec2(-u.y,u.x))*.65;
      flute+=.32*u.y*cos(grain)*smoothstep(-.13,.19,s);
      vec2 n=u+vec2(-u.y,u.x)*flute;
      pleatNormal=normalize(across*n.x+front*n.y-along*.07);
      // Sparse triangles span the whole back panel up to the waist.
      // Round the rear seam so these chords clear the layer beneath.
      vec3 result=mix(base,at,pleatBlend);
      if(outer)result-=front*(.015*blend*back*smoothstep(.86,.943,p.y)*(1.-smoothstep(.949,.994,p.y)));
      return result;
    }
    vec3 foldCloth(vec3 p,vec3 rest,vec3 skinned){
      if(sitting.x<=0.)return skinned;
      if(surface==8)return bendKnee(p,rest,skinned);
      if(surface!=0 && surface!=4)return skinned;
      int jointID=int(joints.x);
      bool skirt=jointID==${slotOf('Hips')} || (jointID>=${slotOf('HemBack.L')} && jointID<=${slotOf('ScallopSide.R')});
      bool sash=jointID>=${slotOf('Streamer.L')} && jointID<=${slotOf('StreamerTip.R')};
      if(!sash && !skirt)return skinned;
      float panel=sideRest&&skirt&&clayNormal.x<4.?clayNormal.x:0.;
      float f=smoothstep(0.,1.47,sitting.x);
      if(skirt){
        vec3 base=skinned;
        float front=smoothstep(-.022,.099,rest.z);
        float hem=1.-smoothstep(.89,.954,rest.y);
        float a=sitting.x*.964*front;
        float h=rest.y-.942,d=rest.z-.067;
        vec2 lap=vec2(.095+h*cos(a)+d*sin(a)*(1.-.746*f),
          .067+d*cos(a)-h*sin(a)*(1.+.156*f));
        // Let the unweighted trim hang beyond the palms rather than
        // continuing along the tangent of the upper leg.
        lap.x-=.044*f*f*smoothstep(.135,.335,lap.y);
        float cover=smoothstep(0.,.34,sitting.x)*front*hem;
        // While reclining, the hip already carries part of the thigh
        // rotation. Ease the standing hem back in as the legs straighten.
        cover*=1.-smoothstep(.35,.89,bedRest);
        lapAngle=a*cover;
        skinned.yz=mix(skinned.yz,sitting.yz+lap,cover);
        skinned.x*=1.-.116*hem*f*(1.-bedRest);
        // The pleats settle along the extended legs on the bed.
        float extend=smoothstep(.48,.94,bedRest)*(1.-smoothstep(.538,.83,rest.y));
        skinned.z+=.061*extend;
        skinned.y-=.02*extend*front;
        if(legFold>0.)skinned=mix(skinned,tuckedSkirt(p,base),legFold);
        // Project the inner folds out of a tapered thigh capsule. Both
        // endpoints come from the *current* solved leg, not a fixed pose.
        if(panel>0.)skinned=sideSkirt(p,skinned,panel);
        else if(rollRest>0.)skinned=turnedSkirt(p,skinned);
        int i=skinned.x<0. ? 0 : 2;
        if(rollRest>0.){
          vec3 a=legs[1]-legs[0],b=legs[3]-legs[2];
          vec3 da=skinned-legs[0]-a*clamp(dot(skinned-legs[0],a)/dot(a,a),0.,1.);
          vec3 db=skinned-legs[2]-b*clamp(dot(skinned-legs[2],b)/dot(b,b),0.,1.);
          i=dot(da,da)<dot(db,db)?0:2;
        }
        vec3 axis=normalize(legs[i+1]-legs[i]);
        float t=dot(skinned-legs[i],axis);
        vec3 radial=skinned-(legs[i]+t*axis);
        float radius=mix(.087+.022*legFold,.066,smoothstep(.093,.275,t));
        if(panel>0.){
          float edge=1.-smoothstep(.18,.318,t);
          float extra=panel==3.?0.:panel==2.?.012:.027;
          float inner=surface==0&&panel!=3.?.005*(1.-smoothstep(-.36,.24,dot(normal.xz,normalize(p.xz)))):0.;
          // Maintain separation even when the roll starts on her back.
          radius=.058+.021*edge+extra-inner;
        }
        float clearance=max(radius-length(radial),0.);
        skinned+=radial/max(.0001,length(radial))*clearance*smoothstep(-.029,.024,t)
                *smoothstep(0.,.30,sitting.x)*hem;
      }
      if(sash){
        skinned.y-=.158*rollRest*smoothstep(.015,.184,skinned.z);
        #ifdef SOFT_SEAT
        float lay=smoothstep(.61,1.,pouchAngle)*smoothstep(.011,.121,skinned.z);
        float ridge=sitting.y+.126+.009*sin(skinned.z*25.);
        skinned.y-=lay*max(skinned.y-ridge,0.)*.916;
        #endif
      }
      float edge=mix(smoothstep(.159,.201,-skinned.z),1.,smoothstep(.1,.53,bedRest));
      edge=max(edge,legFold);
      float plane=sitting.w;
      #ifdef SOFT_SEAT
      if(padType>0.)plane=fabricTop(skinned);
      #endif
      if(panel>0.){
        // Let the bottom pleats spread against the cushion without
        // folding the compressed surface back through itself.
        float gap=skinned.y-plane-(panel==1.?.005:panel==2.?.010:.014);
        float press=.5*(sqrt(gap*gap+(panel==3.?.00006:.00024))-gap);
        skinned.y+=press;
        if(panel==3.)return skinned;
        skinned.x+=.26*press*clamp(6.*(legs[1].x+legs[3].x),-1.,1.)*smoothstep(-.04,.09,p.z)*pleatBlend;
        skinned.z-=.16*press*pleatBlend;
        return skinned;
      }
      if(sideRest&&sash){
        // The free end of the waist ribbon falls behind the skirt.
        float loose=(1.-smoothstep(.555,.845,p.y))*smoothstep(.46,1.,rollRest);
        skinned.y=mix(skinned.y,plane+.011+.005*sin(44.*p.y),loose);
        skinned.z-=.053*loose;
      }
      float seam=sash?.015:.007;
      #ifdef SOFT_SEAT
      seam=mix(seam,sash?.006:.002,legFold);
      #endif
      float gather=max(0.,plane+seam-skinned.y)*edge;
      skinned.y+=gather*(sash?1.03:1.08);
      skinned.z-=gather*(sash?.44:.22);
      if(sash)skinned.x+=sign(rest.x)*.51*gather;
      #ifdef SOFT_SEAT
      if(sash)skinned=foldTie(skinned);
      #endif
      return skinned;
    }

    vec3 seamNormal=vec3(0.);
    vec3 seamColor=vec3(.228,.204,.208);
    float seamBlend=0.;
    #ifdef SOFT_SEAT
    // Pose the outer shoulder on a rounded join from collarbone to upper
    // arm. The two garment pieces share a profile, even under arm twist.
    vec3 roundShoulder(vec3 p,vec3 q,vec3 pivot,vec3 dir,bool sleeve,mat3 chest,float side){
      float across=smoothstep(.52,.94,dir.z)*smoothstep(.01,.029,pivot.z);
      if(sleeve){
        q.x-=.004*across*smoothstep(1.183,1.23,p.y);
      }else{
        // Reaching across the body spreads the back of the jacket over
        // the shoulder blade. Taper to the strap and the side seam.
        float fan=smoothstep(.068,.12,abs(p.x))*smoothstep(1.172,1.235,p.y)
                  *(1.-smoothstep(.0,.044,p.z));
        q.x+=.018*across*fan;
        q.z-=.006*across*fan;
      }
      vec3 d=q-pivot;
      float span=length(d);
      float mask=sleeve?smoothstep(1.176,1.198,p.y):
                  smoothstep(.057,.085,abs(p.x))*smoothstep(1.18,1.216,p.y);
      mask*=1.-smoothstep(.057,.104,span);
      if(mask<.001)return q;

      // Distances to two tapered volumes. Flatten the clavicle section
      // vertically relative to its depth and keep the sleeve round.
      vec3 root=vec3(-.066,-.005-.8*(pivot.y-1.237),.009-.54*pivot.z);
      vec3 back=d+vec3(0.,0.,.016*across);
      vec3 scale=vec3(1.,1.,.77);
      float t=clamp(dot(back*scale,root*scale)/dot(root*scale,root*scale),0.,1.);
      vec3 torso=(back-root*t)*scale;
      float bodyLength=max(.0001,length(torso));
      float bodyDist=bodyLength-mix(.036,.046,t);
      vec3 bodyNormal=torso*scale/bodyLength+vec3(.145,0.,0.);
      float h=clamp(dot(d,dir),0.,.11);
      vec3 arm=d-h*dir;
      float armLength=max(.0001,length(arm));
      float armDist=armLength-.039+.025*h;
      vec3 armNormal=arm/armLength+.025*dir;

      // A smooth minimum rounds the intersection. Blend the normals
      // across a slightly wider strip to retain a soft fabric highlight.
      float radius=.026+.010*across;
      float w=clamp(.5+.5*(bodyDist-armDist)/radius,0.,1.);
      float dist=mix(bodyDist,armDist,w)-radius*w*(1.-w);
      float acrossSeam=smoothstep(-.036,.036,bodyDist-armDist);
      vec3 n=mix(bodyNormal,armNormal,acrossSeam);
      // Stretch the upper contour away from the collar for an open arm.
      float spread=smoothstep(.42,.91,dir.x);
      float cap=spread*(1.-smoothstep(.004,.045,abs(d.x)));
      n=mix(n,vec3(.13-dir.y*.48,d.y*22.,d.z*20.),.70*cap);
      vec3 blade=d+vec3(.027,0.,.002);
      n=mix(n,blade/max(.001,length(blade)),.55*across*(1.-smoothstep(.0,.052,d.z)));
      n/=max(.001,length(n));
      mask*=smoothstep(-.039,-.019,dist);
      seamNormal=chest*vec3(side*n.x,n.yz);
      seamBlend=.955*mask;

      // Preserve the clearance between both layers at the armhole.
      float inset=sleeve?0.:.009*smoothstep(.0,.026,-dot(p-vec3(side*.063,1.223,.007),normal));
      float move=clamp(-dist,sleeve?-.010:0.,.013)*.74-inset;
      move+=cap*(sleeve?-.0025:.003);
      return q+n*mask*move;
    }
    // The jacket and sleeve are separate shells. Work in chest space so
    // both follow the same underarm curve even when she leans or turns.
    vec3 joinSleeve(vec3 p,vec3 v){
      if(surface!=0 || abs(p.x)<.057 || p.y<1.09 || p.y>1.282 || abs(p.z)>.078)return v;
      float side=sign(p.x);
      int arm=side>0.?${slotOf('UpperArm.L')}:${slotOf('UpperArm.R')};
      bool sleeve=int(joints.x)==arm;
      if(!sleeve && int(joints.x)!=${slotOf('UpperChest')} && int(joints.x)!=${slotOf('Chest')} && int(joints.x)!=${slotOf('Underarm.R')})return v;
      mat4 chest=joint(${slotOf('UpperChest')});
      mat3 local=transpose(mat3(chest));
      mat4 upper=joint(arm);
      vec3 dir=local*mat3(upper)*normalize(vec3(side*.231,-.971,-.066));
      dir.x*=side;
      float high=smoothstep(.0,1.,dir.y);
      float pull=smoothstep(-.85,-.22,dir.y)*smoothstep(-.08,.68,dir.x+high*.6);
      vec3 q=local*(v-chest[3].xyz);
      q.x*=side;

      vec3 pivot=local*((upper*vec4(side*.1143,1.237,0.,1.)).xyz-chest[3].xyz);
      pivot.x*=side;
      vec3 shaped=roundShoulder(p,q,pivot,dir,sleeve,mat3(chest),side);
      v+=mat3(chest)*vec3(side*(shaped.x-q.x),shaped.yz-q.yz);
      q=shaped;
      if(pull<.001)return v;
      // The fold follows the forward component of the arm. Its tangent
      // bisects the gap between the side seam and the inside of the sleeve.
      float depth=q.z-.005-.01*high-.02*dir.z;
      if(abs(depth)>=.067)return v;
      float amount=pull*(1.-smoothstep(.01,.062,abs(depth)));
      float dy=clamp(dir.y,-.74,.96);
      vec2 under=vec2(dy,-sqrt(1.-dy*dy));
      vec2 flank=normalize(vec2(1.,-.146));
      vec2 bisector=normalize(flank+under);
      vec2 tangent=vec2(-bisector.y,bisector.x);
      vec2 anchor=vec2(.11+.013*high,1.203+.014*max(0.,dy)+.030*high*high);
      vec2 d=q.xy-anchor;
      float along=dot(d,tangent);
      float band=pull*(1.-smoothstep(.018,.067,abs(depth)));
      vec2 shift=vec2(0.);
      if(sleeve){
        // Fade out above the armband in the bind pose.
        float sleeveRoot=smoothstep(1.176,1.198,p.y);
        float inner=1.-smoothstep(.003,.042,-dot(d,under));
        float weight=sleeveRoot*inner*(1.-smoothstep(-.005,.074,along));
        shift=vec2(-.011-.009*high,-.013)*amount*weight;
        shift-=under*weight*amount*clamp(dot(d,under)+.003,-.01,.02)*.48;
        band*=sleeveRoot*(1.-smoothstep(.017,.057,-dot(d,under)));
      }else{
        float area=smoothstep(.066,.094,abs(p.x))*(1.-smoothstep(1.247,1.277,p.y));
        float edge=amount*area*smoothstep(-.09,.019,d.y)*(1.-smoothstep(.011,.066,d.y));
        // Keep the inward-facing lining just inside the outer fabric.
        float lining=smoothstep(.0,.65,-side*normal.x);
        shift.x=(.024+.004*max(-side,0.)-.012*high-.004*lining)*edge;
        shift.y=amount*area*.010*(1.-smoothstep(.011,.108,abs(d.y+.038)));
        band*=smoothstep(.066,.092,abs(p.x));
      }
      // Match shading across the two meshes without hiding the weave.
      float seam=dot(d+shift,tangent);
      band*=1.-smoothstep(.021,.067,abs(seam));
      vec2 n=mix(flank,under,smoothstep(-.040,.043,seam));
      vec3 underNormal=mat3(chest)*normalize(vec3(side*n.x,n.y,depth*(15.+6.*smoothstep(-.02,.025,seam))));
      // The underarm fold takes precedence where both corrections meet.
      float fold=.966*band;
      seamBlend=mix(seamBlend,1.,fold);
      float share=fold/max(seamBlend,.0001);
      seamColor=mix(seamColor,vec3(.179,.159,.166),share);
      seamNormal=mix(seamNormal,underNormal,share);
      return v+mat3(chest)*vec3(side*shift.x,shift.y,0.);
    }
    #endif
    uniform bool clothActive;
    uniform bool homeSuit;
    uniform highp sampler2D clothPose;
    vec3 silk=vec3(0.);
    uniform highp sampler2D chainPose;
    uniform bool chainActive;
    vec3 seatCloth(vec3 p,vec3 rest,vec3 skinned){
      if(surface==3&&chainActive&&clayNormal.x>0.){
        int i=int(clayNormal.x)-1;
        mat4 ring=mat4(texelFetch(chainPose,ivec2(0,i),0),texelFetch(chainPose,ivec2(1,i),0),
                       texelFetch(chainPose,ivec2(2,i),0),texelFetch(chainPose,ivec2(3,i),0));
        pleatNormal=normalize(transpose(inverse(mat3(ring)))*normal);
        pleatBlend=1.;
        return (ring*vec4(p,1.)).xyz;
      }
      ${Apt.wardrobeSkin||''}
      // Support the pillow at the skull, never by flattening separate
      // parts of the lips, eyes or cheeks against its height field.
      if(surface==6||surface==7||surface==9){
        if(surface!=9&&p.y<1.38&&p.z>.015){
          float front=smoothstep(.015,.073,p.z)*(1.-smoothstep(.021,.062,abs(p.x)));
          float jaw=front*smoothstep(1.303,1.328,p.y)*(1.-smoothstep(1.341,1.373,p.y));
          vec3 delta=vec3(.00088*biteJaw.x,-.00216*biteJaw.y,-.00046*biteJaw.y);
          skinned+=mat3(joint(${slotOf('Head')}))*delta*jaw;
        }
        return skinned;
      }
      if(clothActive&&surface==0&&clayNormal.x<0.){
        // Both the cloth and the lower edge of the original waistband
        // use the same vertex position in the colour and shadow passes.
        int i=int(-1.-clayNormal.x);
        return texelFetch(clothPose,ivec2(2*(i%128),i/128),0).xyz;
      }
      if(clothActive&&(surface==0||surface==4)&&clayNormal.x>0.){
        int i=int(clayNormal.y);
        ivec2 texel=ivec2(2*(i%128),i/128);
        vec4 yarn=texelFetch(clothPose,texel+ivec2(1,0),0);
        pleatNormal=yarn.xyz;
        pleatBlend=1.;
        vec4 panel=texelFetch(clothPose,texel,0);
        if(clayNormal.x<=3.)silk=vec3(clayNormal.x,yarn.w,panel.w);
        return panel.xyz;
      }
      // The animated waistband belongs to the bodice. Never apply
      // the legacy seated skirt deformation to its remaining rows.
      if(clothActive&&surface==0&&int(joints.x)==${slotOf('Hips')}&&p.y>.994)return skinned;
      vec3 v=foldCloth(p,rest,skinned);
      if(clothActive&&legFold>0.&&(surface==8||surface==1)&&abs(p.x)<.16&&p.y>.66&&p.y<1.07){
        // Pressure, twist and the rise of the leading knee must all agree
        // on both sides of the centre seam, on both meshes.
        mat4 belt=joint(${slotOf('Hips')});
        float side=smoothstep(-.032,.032,p.x);
        vec3 axis=normalize(mix(legs[1]-legs[0],legs[3]-legs[2],side));
        vec3 front=normalize(cross(axis,belt[0].xyz));
        float bridge=smoothstep(.755,.8,p.y)*(1.-smoothstep(.847,.907,p.y));
        if(bridge>0.){
          mat4 leg=(1.-side)*joint(${slotOf('Thigh.R')})+side*joint(${slotOf('Thigh.L')});
          float share=(1.-smoothstep(.775,.868,p.y))*mix(.44,1.,smoothstep(0.,.05,abs(p.x)));
          vec3 base=mix((belt*vec4(rest,1.)).xyz,(leg*vec4(rest,1.)).xyz,share);
          v=mix(v,base,bridge*legFold);
        }
        // Pressure follows the thigh normal as the pelvis rolls. A
        // world-down offset can push the front of a raised thigh out.
        float crease=smoothstep(.66,.733,p.y)*(1.-smoothstep(.793,.849,p.y));
        v-=front*.018*crease*smoothstep(.012,.049,p.z)*legFold;
        float t=smoothstep(.766,.845,p.y)*(1.-smoothstep(.996,1.07,p.y))*legFold;
        float lean=smoothstep(.11,.68,axis.y);
        float ease=.042*smoothstep(-.022,.028,p.z)*lean;
        v-=mat3(belt)*vec3((.11+.13*lean)*p.x,0.,.126*p.z+ease)*t;
        // Seat the existing upper edge inside the sash when the pelvis
        // rolls back. Neither leg opening nor skirt hem is moved by this.
        if(surface==8 && p.y>.89){
          float top=smoothstep(.89,.931,p.y)*smoothstep(-.011,.029,p.z);
          vec3 rim=mat3(belt)*vec3(.046*p.x,.069,.14*p.z+.002);
          v+=rim*top*legFold;
        }
      }
      #ifdef SOFT_SEAT
      // Keep the sleeve head full even as the arm turns away from the
      // torso. Shape the cap in upper-arm space, taper to the original
      // folds before the band, and carry the inner seam up with the arm.
      if(surface==0 && p.y>1.155 && (int(joints.x)==${slotOf('UpperArm.R')} || int(joints.x)==${slotOf('UpperArm.L')})){
        mat3 chest=mat3(joint(${slotOf('UpperChest')}));
        mat3 sleeve=mat3(joint(int(joints.x)));
        float side=sign(p.x);
        vec3 axis=normalize(vec3(.231*side,-.971,-.066));
        vec3 outer=normalize(vec3(.971*side,.231,0.));
        vec3 back=cross(axis,outer);
        vec3 d=rest-vec3(.1143*side,1.237,0.);
        vec3 direction=sleeve*axis;
        float raised=smoothstep(-.42,.94,dot(direction,chest[1]));
        float lift=smoothstep(.03,.93,1.-dot(direction,chest*axis));
        float h=dot(d,axis);
        float f=clamp((h+.005)/.077,0.,1.);
        float cap=1.-f*f*(3.-2.*f);
        float gain=.115+.32*lift;
        float size=cap*gain;
        vec3 seam=transpose(sleeve)*chest*vec3(-.015*side,.005,0.)*raised;
        vec3 radial=dot(d,outer)*outer+.48*dot(d,back)*back;
        vec3 offset=(radial+axis*(min(h,0.)*.72))*gain+seam;
        v+=sleeve*offset*cap;

        // Inverse transpose of the taper in sleeve space. The derivative
        // of the cap carries the highlight into the straight upper sleeve.
        float slope=-6.*f*(1.-f)/.077;
        vec3 tangent=axis*(1.+(h<0. ? .72*size : 0.))+offset*slope;
        vec3 a=outer/(1.+size);
        vec3 b=back/(1.+.48*size);
        mat3 radialNormal=outerProduct(a,outer)+outerProduct(b,back);
        capNormal=radialNormal+outerProduct(axis,axis-radialNormal*tangent)/dot(axis,tangent);
      }
      v=joinSleeve(p,v);
      #endif
      if(clothActive && sitting.x>0. && (surface==1||surface==8) && abs(p.x)<.18){
        // On a rigid seat the rest mesh can extend a few millimetres
        // through the top. Redistribute this contact on the underside
        // of the thighs to leave space for the two compressed tiers.
        float knee=mix(.532,.486,smoothstep(.03,.51,bedRest));
        float cover=smoothstep(knee,knee+.068,p.y)*(1.-smoothstep(.82,.90,p.y));
        if(cover>0. && v.y<sitting.w+.15){
          float pad=sitting.w;
          if(chairPad.x>0.){
            // The free thigh passes beyond the rounded front lip. Let
            // the contact pressure die away over one soft-tissue radius.
            vec2 side=chairFrame.xy;
            vec2 offset=abs(vec2(dot(v.xz,side),dot(v.xz,vec2(-side.y,side.x)))+chairFrame.zw);
            vec2 inside=chairPad.xy-offset;
            float inset=min(inside.x,inside.y);
            pad+=chairPad.w*smoothstep(.169,.206,offset.x);
            float covered=smoothstep(-.041,chairPad.z+.018,inset);
            float weight=smoothstep(-.073,chairPad.z,inset)*cover*smoothstep(.1,.76,sitting.x);
            float depth=pad+.004+.015*covered-v.y;
            float lift=.5*(depth+sqrt(depth*depth+.000016))*smoothstep(-.018,.0,depth);
            v.y+=lift*weight;
          }else{
          #ifdef SOFT_SEAT
            if(padType>0.)pad=fabricTop(v);
          #endif
            v.y+=max(0.,pad+.019-v.y)*cover*smoothstep(.1,.76,sitting.x);
          }
        }
      }
      #ifdef SOFT_SEAT
      if(padType>0.&&v.y<sitting.w+.175){
        // Only loose seams and contact patches reach the support layer.
        // Preserve the volume of the arms and head above the soft surface.
        float floorY=fabricTop(v);
        float gap=.004;
        if(sideRest&&(surface==1||surface==8)){
          float underHem=smoothstep(.49,.615,p.y)*(1.-smoothstep(.821,.90,p.y));
          gap+=.020*underHem*smoothstep(.08,.5,rollRest);
        }
        float rise=max(0.,floorY+gap-v.y);
        float supported=max(smoothstep(.29,.55,bedRest),legFold);
        // Let the cushion take any remaining load. A shin or shoe must
        // never be squashed to fit a plane while passing over the edge.
        float shin=1.-smoothstep(.47,.55,p.y);
        float softRise=rise/(1.+rise*48.);
        v.y+=mix(rise,softRise,shin*(1.-smoothstep(.25,.55,bedRest)))*supported;
        return v;
      }
      #endif
      if(bedRest>0.){
        // Keep the trailing braid, ribbon and sleeve folds on the bedding.
        float pillow=smoothstep(.54,.69,-v.z)*(1.-smoothstep(.276,.355,abs(v.x)));
        float h=sitting.w+.012+.075*pillow;
        float w=smoothstep(.35,.58,bedRest);
        v.y+=w*max(0.,h-v.y);
      }
      return v;
    }
    vec3 lapNormal(vec3 n){
      float c=cos(lapAngle),s=sin(lapAngle);
      return vec3(n.x,c*n.y+s*n.z,c*n.z-s*n.y);
    }`;
  const adapt=src=>{
    if(accents)src=src.replace(/layout\(location=4\) in vec3 clayNormal;(?!uniform vec3 homeEmote)/g,'');
    return src.replace('void main(){',drape+'\nvoid main(){');
  };
  const vertex=adapt(shader('vs'))
    .replace('mat4 deformation=skinMatrix();',Apt.homeWardrobe?'mat4 deformation=m==10?mat4(1.):skinMatrix();':'$&')
    .replace('uniform vec3 center;', 'uniform vec3 center;uniform mat4 mvp;')
    .replace('vec3 sculpted=(deformation*vec4(p+perform(),1.)).xyz;',
      'vec3 original=p+perform();vec3 sculpted=seatCloth(p,original,(deformation*vec4(original,1.)).xyz);')
    .replace('n=rot*mat3(deformation)*(','n=rot*lapNormal(mat3(deformation)*capNormal*(')
    .replace('normal+clothNormal());legAxis','normal+clothNormal()));legAxis')
    .replace('legAxis.xy=roll*legAxis.xy;', 'n=mix(n,rot*pleatNormal,pleatBlend);n=mix(n,rot*seamNormal,seamBlend);n=mix(n,rot*kneeNormal*(normal+clothNormal()),kneeWeight);legAxis.xy=roll*legAxis.xy;')
    .replace('out float flexion;', 'out float flexion;out float shoulderMix;out vec3 silkInfo;')
    .replace('c=color;u=uv;', 'shoulderMix=seamBlend;silkInfo=silk;c=mix(color,seamColor,seamBlend*.97);u=uv;')
    .replace('gl_Position=vec4(v.xy/frame,-v.z*.64,1.);','gl_Position=mvp*vec4(sculpted,1.);');
  const fragment=shader('fs')
    .replace('out vec4 frag;',Apt.skirtLight+(Apt.wardrobeLight||'')+'\nout vec4 frag;')
    .replace('if(m==6) C*=texture(tex,u).rgb;',Apt.wardrobeNeck||'$&')
    .replace('if(m==0)C*=texture(cloth,u).rrr;', 'if(m==0&&silkInfo.x<.5)C*=texture(cloth,u).rrr;')
    .replace('in float flexion;', 'in float flexion;in float shoulderMix;')
    // A smoothed shoulder normal can graze the camera as the arm swings.
    // Keep that highlight on the visible side, with a wider light ramp.
    .replace('else if(N.z<0.) N=-N;',`
      else if(shoulderMix>.01)N=normalize(vec3(N.xy,max(.006,N.z)));
      else if(N.z<0.)N=-N;`)
    .replace('smoothstep(.11,.173,d)', 'smoothstep(.11-.22*shoulderMix,.173+.22*shoulderMix,d)')
    .replace('smoothstep(.62,.66,d)', 'smoothstep(.62-.13*shoulderMix,.66+.13*shoulderMix,d)')
    .replace('uniform int finish;', 'uniform int finish;uniform vec3 sunset;uniform vec3 printTint;uniform vec4 daylight;uniform float lampOff;uniform vec4 coldLight;uniform vec4 hemShade[2];uniform bool clothActive;')
    .replace('frag.a=(216.+39.*edgeWeight)/255.;',`
      if(silkInfo.x>.5)frag.rgb=sheerFabric(C,N,L,shadowStrength);
      ${Apt.wardrobeLight?'if(m==10)frag.rgb=houseFabric(C,N,L,shadowStrength);':''}
      float edge=pow(1.-clamp(N.z,0.,1.),2.6)*max(0.,dot(N,normalize(sunset)));
      if(m==6||m==1)frag.rgb*=vec3(.976,.954,.957);
      vec3 tint=mix(vec3(1.,.965,.955),vec3(.987,1.,1.025),daylight.y);
      tint=mix(tint,vec3(.936,.867,.898),daylight.z);
      frag.rgb=frag.rgb*tint+daylight.x*(
        mix(vec3(.28,.158,.086),vec3(.16,.19,.231),daylight.y)*edge+
        .042*vec3(1.,.65,.4)*max(0.,dot(sunset,N)));
      float lampRim=pow(1.-clamp(N.z,0.,1.),2.2);
      frag.rgb+=daylight.w*lampRim*(vec3(.148,.087,.039)*max(0.,N.y)
        +vec3(.047,.068,.129)*max(0.,-N.x));
      // A broad, dim vertical panel inside the open refrigerator.
      // Use the same local position for her face, hands and jacket.
      if(coldLight.w>0.){
        vec3 d=coldLight.xyz-world;
        d.y*=.54;
        float r=dot(d,d);
        float panel=max(0.,dot(N,rot*d)*inversesqrt(r+.022));
        float spill=coldLight.w*exp(-2.41*r)*(.15+.85*panel);
        frag.rgb+=vec3(.083,.145,.181)*spill*(1.-.44*frag.rgb);
      }
      if(clothActive&&(m==1||m==8)&&resting.y<.832&&abs(resting.x)<.18){
        vec4 plane=hemShade[resting.x>0.?1:0];
        float shade=1.-smoothstep(-.071,.061,dot(world,plane.xyz)-plane.w);
        shade*=smoothstep(.476,.568,resting.y);
        frag.rgb*=mix(vec3(1.),m==1?vec3(.51,.455,.49):vec3(.68,.64,.69),shade);
      }
      frag.rgb*=mix(vec3(1.),vec3(.456,.485,.621),lampOff);
      frag.rgb*=1.+printTint;
      frag.a=1.;`);
  const depthVS=adapt(shader('shadowVS').replace('uniform mat3 lightMatrix;','uniform mat4 mvp;layout(location=1) in vec3 normal;layout(location=4) in vec3 clayNormal;')
    .replace(/void main\(\)[\s\S]*/, 'void main(){vec3 v=p+perform();gl_Position=mvp*vec4(seatCloth(p,v,(skinMatrix()*vec4(v,1.)).xyz),1.);}'));
  const paint=renderer.program(vertex,fragment);
  const depth=renderer.program(depthVS,shader('shadowFS'));
  const self=renderer.shadowMap(1024);
  const layers=await Promise.all([...model.images,{name:'Silk-light',bufferView:
    model.materials.find(m=>m.name==='Graphite silk').extras.silkLight}].map(async img=>{
    const image=await createImageBitmap(new Blob([buffer(img.bufferView)],{type:'image/png'}));
    const t=tex();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    if(img.name!=='Amethyst')for(const u of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,u,gl.REPEAT);
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    image.close();
    const name={Amethyst:'tex',Iris:'gem',Knit:'knit',Twill:'cloth',Calfskin:'hideTex',Silk:'fibers','Silk-light':'filamentField'}[img.name];
    return [name,t];
  }));
  await script('web_motion');await script('plait');await script('garment');
  Apt.relaxMotion(performances,skinOrder,slotOf);
  const stepPose=Apt.stepRig(skinOrder,slotOf,performances.tide.matrices);
  let transfer=null,lastCut=-1;
  const sitPose=Apt.seatRig(skinOrder,slotOf),sitting=new Float32Array(4);
  const homePose=Apt.homeRig?.(skinOrder,slotOf);
  const loadPads=Apt.pressureRig?.(skinOrder,slotOf);
  const restBraid=Apt.restBraid?.(skinOrder,slotOf);
  const slideBag=Apt.satchelRig(skinOrder,slotOf);
  let pressure,padType=0,pouchAngle=0;
  let lampOff=0,rollRest=0,sideRest=false;
  const coldLight=new Float32Array(4);
  const tracks=['Thigh.R','Shin.R','Thigh.L','Shin.L','Foot.R','Foot.L'].map(n=>{
    const [i,,...p]=skinOrder.find(([k])=>k===slotOf(n)*16);
    return {i,p};
  });
  // The raised left knee in the showcase is held at sample 55 (frame 56).
  const reference=performances.heart.matrices.subarray(55*boneCount*16);
  const [hip,knee,ankle]=[2,3,5].map(j=>{
    const {i,p}=tracks[j];
    return transform(reference.subarray(i),p);
  });
  const heartHalf=.5*Math.acos(Apt.dot(unit(Apt.sub(hip,knee)),unit(Apt.sub(knee,ankle))));
  const points=new Float32Array(18),legs=points.subarray(0,12),ankles=points.subarray(12);
  performanceMats=cycle.matrices;
  theatre=true;
  let shared;
  function stream(slot,array,components=3,type=gl.FLOAT,normalized=false){
    const target=slot<0?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
    const gpu=gl.createBuffer();
    gl.bindBuffer(target,gpu);gl.bufferData(target,array,gl.STATIC_DRAW);
    if(shared)shared.push([target,gpu,slot,components,type,normalized]);
    if(slot<0)return;
    gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,components,type,normalized,0,0);
  }
  const materials=['Tailoring','Porcelain','Graphite silk','Metalwork','Linework','Leather','Amethyst','Ivory','Nylon','Iris'];
  // The sleeve caps are separate islands. At full elevation a linear
  // blend with the collarbone used to fold each cap through its centre.
  // Rebind just the runtime copy and let the jacket follow the clavicle
  // at the outer shoulder, tapering to the original weights by the neck.
  function sleeveBinding({positions,joints,weights}){
    const chest=slotOf('UpperChest');
    for(const side of ['.R','.L']){
      const clav=slotOf('Clavicle'+side),arm=slotOf('UpperArm'+side);
      for(let j=0,i=0;j<joints.length;j+=4,i+=3){
        const x=positions[i]*(side==='.L'?1:-1),y=positions[i+1];
        if(x<.051||y<1.164||y>1.3)continue;
        if(joints[j]===clav||joints[j]===arm){
          joints[j]=arm;weights.set([1,0,0,0],j);
        }else if(joints[j]===chest&&weights[j+3]===0){
          const fade=clamp((x-.051)/.056)*clamp((y-1.164)/.064)*(1-clamp((y-1.268)/.032));
          const w=weights[j]*fade*fade*(3-2*fade);
          weights[j]-=w;weights[j+3]=w;joints[j+3]=clav;
        }
      }
    }
  }
  function fittedSkin(mesh){
    const face=mesh.name==='Face • Skin';
    const strap=mesh.name==='Leather'||mesh.name==='Metalwork';
    if(!face&&!(homePose&&(mesh.name==='Tailoring'||strap)))return null;
    const data=name=>model.accessors[mesh.primitives[0].attributes[name]].bufferView;
    const positions=floats(data('POSITION'));
    const joints=buffer(data('JOINTS_0')).slice(),weights=floats(data('WEIGHTS_0')).slice();
    if(face)Apt.supportJaw({positions,joints,weights},slotOf);
    else if(strap)Apt.strapBinding({positions,joints,weights},slotOf);
    else sleeveBinding({positions,joints,weights});
    return {JOINTS_0:joints,WEIGHTS_0:weights};
  }
  const cloth=Apt.clothRig(skinOrder,slotOf);
  // Slot 4 (clay normals) is unused on cloth and piping.
  function skirtPanels(vao,p,fabric){
    const pos=floats(model.accessors[p.attributes.POSITION].bufferView);
    const bones=buffer(model.accessors[p.attributes.JOINTS_0].bufferView);
    const idx=model.accessors[p.indices],view=buffer(idx.bufferView);
    const Index=idx.componentType===gl.UNSIGNED_INT?Uint32Array:Uint16Array;
    const ids=new Index(raw,view.byteOffset+(idx.byteOffset||0),idx.count);
    const labels=Apt.clothPanels(pos,bones,ids,fabric,slotOf);
    const norm=floats(model.accessors[p.attributes.NORMAL].bufferView);
    if(!fabric){
      stream(4,cloth.attach(labels,pos,norm,true),2);
      // The old scallop outlines follow the moulded panels. The new
      // rolled edges and stitching live in the replacement mesh's UVs.
      const other=[];
      for(let i=0;i<ids.length;i+=3){
        const label=labels[ids[i]];
        if(label!==1&&label!==2)other.push(ids[i],ids[i+1],ids[i+2]);
      }
      const indices=new Uint16Array(ids.length+other.length);
      indices.set(ids);indices.set(other,ids.length);
      return {indices,bodyCount:other.length,count:0};
    }
    // Keep the unchanged body/sleeve stream in both modes. Only the new
    // panels need a separate VAO; their normals and positions come from
    // the pose texture, so no additional joint/morph streams are needed.
    const colors=floats(model.accessors[p.attributes.COLOR_0].bufferView);
    const uv=floats(model.accessors[p.attributes.TEXCOORD_0].bufferView);
    const cut=Apt.refineFabric(ids,labels,pos,norm,colors,uv);
    const bindings=cloth.attach(cut.ids,cut.pos,cut.norm,false);
    stream(4,cut.waistband(bindings),1);
    const fabricVAO=gl.createVertexArray();
    gl.bindVertexArray(fabricVAO);
    stream(0,cut.pos);stream(1,cut.norm);stream(2,cut.color);stream(3,cut.uv,2);
    stream(4,bindings,2);
    stream(-1,cut.triangles);
    gl.bindVertexArray(vao);
    const indices=new Uint16Array(ids.length+cut.other.length);
    indices.set(ids);indices.set(cut.other,ids.length);
    return {vao:fabricVAO,indices,bodyCount:cut.other.length,count:cut.triangles.length};
  }
  const wardrobe=homePose&&Apt.homeWardrobe?.(gl,skinOrder,slotOf);
  let classic=true,chain;
  const handViews=new Map();
  const pieces=model.meshes.map(mesh=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const p=mesh.primitives[0];
    const fitted=fittedSkin(mesh);
    const capture=Apt.photoWeights&&renderer.travel&&mesh.name==='Porcelain';
    if(capture)shared=[];
    const fabric=mesh.name==='Tailoring'||mesh.name==='Linework'?
      skirtPanels(vao,p,mesh.name==='Tailoring'):null;
    for(const [key,slot] of Object.entries({POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,JOINTS_0:7,WEIGHTS_0:8})){
      const a=model.accessors[p.attributes[key]];
      if(a)stream(slot,fitted?.[key]||buffer(a.bufferView),Number(a.type[3]),a.componentType,!!a.normalized);
    }
    if(mesh.extras?.garment)bindDrape(mesh);
    else if(p.targets){
      const expressions=accents?{Alert:13,Pout:14,Gasp:15,'Wink.L':4}:{'Wink.L':15};
      for(const [key,slot] of Object.entries({Blink:9,JoyBlink:10,Smile:11,A:12,...expressions,'Turn.L':5,'Turn.R':6})){
        const t=p.targets[mesh.extras.targetNames.indexOf(key)];
        if(!t)continue;
        const a=model.accessors[t.POSITION],values=new Float32Array(a.count*3);
        if(a.bufferView!==undefined)values.set(floats(a.bufferView));
        if(a.sparse){
          const {indices,values:spec,count}=a.sparse;
          const type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[indices.componentType];
          const ids=new type(raw,buffer(indices.bufferView).byteOffset+(indices.byteOffset||0),count);
          const delta=new Float32Array(raw,buffer(spec.bufferView).byteOffset+(spec.byteOffset||0),3*count);
          for(let j=0;j<count;j++)values.set(delta.subarray(3*j,3*j+3),3*ids[j]);
        }
        stream(slot,values);
      }
    }
    const index=model.accessors[p.indices],piece={vao,index,fabric,id:materials.indexOf(model.materials[p.material].name)};
    const ids=buffer(index.bufferView);
    if(mesh.name==='Metalwork'){
      const data=key=>model.accessors[p.attributes[key]].bufferView;
      chain=Apt.chainRig(skinOrder,slotOf,{
        positions:floats(data('POSITION')),
        indices:new Uint16Array(raw,ids.byteOffset+(index.byteOffset||0),index.count),
        joints:fitted?.JOINTS_0||buffer(data('JOINTS_0')),
        weights:fitted?.WEIGHTS_0||floats(data('WEIGHTS_0'))
      });
      stream(4,chain.labels,1);
    }
    let elements=fabric?.indices||ids;
    if(wardrobe){
      const src=fabric?.indices||new Uint16Array(raw,ids.byteOffset+(index.byteOffset||0),index.count);
      elements=wardrobe.register(piece,mesh,src,()=>[
        floats(model.accessors[p.attributes.POSITION].bufferView),buffer(model.accessors[p.attributes.JOINTS_0].bufferView)
      ]);
    }
    stream(-1,elements);gl.bindVertexArray(null);
    if(shared){
      // Reuse all streams except the fine finger weights. Keep the
      // original VAO and household poses untouched.
      const vao=gl.createVertexArray(),links=shared;
      shared=null;gl.bindVertexArray(vao);
      for(const [target,gpu,slot,n,type,norm] of links)if(slot!==8){
        gl.bindBuffer(target,gpu);
        if(slot<0)continue;
        gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,n,type,norm,0,0);
      }
      const data=name=>model.accessors[p.attributes[name]].bufferView;
      const positions=floats(data('POSITION')),joints=buffer(data('JOINTS_0'));
      const skin=Apt.photoWeights(positions,joints,floats(data('WEIGHTS_0')),slotOf);
      stream(8,skin,4);gl.bindVertexArray(null);
      // At most three additional views, lazily fitted for the left,
      // right and double V. Depth and colour must see the same hand.
      const signs=[vao];
      handViews.set(piece.vao,(sign,frame)=>{
        if(signs[sign])return signs[sign];
        const fit=Apt.fitSign({positions,joints,weights:skin,
          normals:floats(data('NORMAL')),colors:floats(data('COLOR_0')),
          triangles:new Uint16Array(raw,ids.byteOffset+(index.byteOffset||0),index.count)},slotOf,frame,sign);
        const view=gl.createVertexArray();gl.bindVertexArray(view);
        for(const [target,gpu,attr] of links)if(attr<0)gl.bindBuffer(target,gpu);
        stream(0,fit.points);stream(1,fit.directions);stream(2,fit.tint);
        stream(7,fit.bones,4,gl.UNSIGNED_BYTE);stream(8,fit.skin,4);
        gl.bindVertexArray(null);signs[sign]=view;
        return view;
      });
    }
    return piece;
  });
  const skirtWeave=Apt.skirtTextile(gl);
  const chainTexture=tex(),links=chain.data.length/16;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,links,0,gl.RGBA,gl.FLOAT,null);
  const clothData=cloth.finish(),clothTexture=tex(),clothHeight=clothData.length/1024;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,clothHeight,0,gl.RGBA,gl.FLOAT,null);
  const key=unit([-.48,.76,.59]);
  const worldKey=renderer.sun;
  let actor,faceToCamera,basis,profile=0,idleTime=0,elapsed=0,rest=0,legFold=0;
  const biteJaw=new Float32Array(2);
  function update(dt,travel,hero,camera){
    const previous=classic;
    classic=wardrobe?.select(hero.life)??true;
    elapsed+=dt;
    idleTime=(idleTime+dt*performances.tide.fps)%performances.tide.frames;
    if(hero.life&&lastCut!==hero.life.cutId){
      // Preview and clock jumps relocate the actor instantly. Seed the next
      // step from a standing pose, never from the previous bed or sofa.
      lastCut=hero.life.cutId;
      transfer=null;splice=null;take='tide';cycle=performances.tide;
      performanceMats=cycle.matrices;faceCurves=cycle.face;tideFrame=idleTime;
      repaintKey='';samplePlay();
    }
    const s=hero.seat;
    const gathering=hero.pivot||s?.stage==='turn';
    const moving=hero.bend||travel>dt*(take==='walk'?.051:.09);
    const next=moving?'walk':'tide';
    const walking=next==='walk';
    if(next!==take){
      // Tapping a key again while settling is a continuation. The
      // standard launch assumes a fully planted, wider idle stance.
      const resume=walking&&transfer!==null;
      const phase=resume?transfer.phase:stepPose.start;
      transfer={resume,pose:upload.slice(),face:lids.slice(),wink:wink[0],braid:0,phase:tideFrame,
        elapsed:0,duration:resume?.16:walking?stepPose.landing:.48};
      take=next;cycle=performances[take];performanceMats=cycle.matrices;faceCurves=cycle.face;
      tideFrame=walking?phase:idleTime;
    }
    if(transfer){
      transfer.elapsed+=walking?travel:dt*(hero.pivot?.gatherRate??(gathering?1.6:1));
      splice=transfer.elapsed<transfer.duration?transfer:null;
      if(!splice&&(!walking||transfer.resume||transfer.elapsed>=stepPose.release))transfer=null;
    }
    tideFrame=(tideFrame+(walking?travel*Apt.stride.frames/Apt.stride.length:dt*cycle.fps))%cycle.frames;
    if(hero.bend)tideFrame=(hero.bend.base+hero.bend.at+cycle.frames)%cycle.frames;
    hero.walkPhase=walking?tideFrame:null;
    // A paused pose or camera cut can be redrawn with zero time elapsed.
    // Always start the household layer from the unmodified source pose.
    if(hero.life&&dt===0)repaintKey='';
    samplePlay();
    rest=s?.rest||0;
    const floorFold=s?.home&&s.place.kind==='floor'?clamp((s.down-.28)/.493):0;
    const lift=Math.max(floorFold,clamp((s?.tuck||0)/.158)),extend=clamp((rest-.44)/.5);
    legFold=lift*lift*(3-2*lift)*(1-extend*extend*(3-2*extend));
    if(rest>0&&!hero.life){
      const f=clamp((rest-.762)/.192),sleep=f*f*(3-2*f);
      lids[0]+=sleep*(1-lids[0]);lids[1]*=1-sleep;wink[0]*=1-sleep;
    }
    sitting.fill(0);
    if(transfer&&(!s||gathering))stepPose.apply(upload,transfer,walking);
    if(hero.bend)stepPose.corner(upload,hero.bend);
    const turning=hero.pivot?.progress>0;
    if(turning)stepPose.pivot(upload,hero.pivot);
    const steering=(walking||hero.pivot)&&!s&&Math.abs(hero.look)>.0005;
    if(steering)stepPose.steer(upload,hero.look);
    if(s){
      const idle=sitPose(upload,s,elapsed);
      if(s.blend<1)mixPose(idle,s.blend);
    }
    lampOff=hero.life?.blackout||0;
    sideRest=!!hero.life?.scene.side&&hero.life.weight>0;
    rollRest=hero.life&&(hero.life.scene.prone||hero.life.scene.side)?hero.life.weight:0;
    if(hero.life){
      homePose(upload,hero);
      if(!wardrobe?.poseBraid(upload,hero))restBraid(upload,hero);
      Apt.faceWeights(hero.life.moment,hero.life,lids,accents);
      wink[0]=0;
    }
    if(classic){
      if(hero.life||s)slideBag(upload,hero.life,s);
      gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,chainTexture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,links,gl.RGBA,gl.FLOAT,chain.update(upload));
    }
    if(s){
      if(s.down>0){
        for(const [k,{i,p}] of tracks.entries())points.set(transform(upload.subarray(i),p),3*k);
        const p=legs.subarray(9);
        const h=s.hipHeight;
        const angle=Math.atan2(p[2]+s.back,h-p[1]);
        const pad=cloth.enabled&&s.place.kind==='chair'?(s.place.id==='desk'?.011:.003):0;
        sitting.set([angle*clamp(s.down/.056),h,-s.back,s.place.seat+pad]);
      }
    }
    if(hero.life||s||transfer||steering||turning||hero.bend){
      plantSoles();
      // Keep the visible mesh, clothing and both shadow passes in sync.
      gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,matrixTexture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,boneCount,gl.RGBA,gl.FLOAT,upload);
    }
    actor=rotation(hero.yaw,hero.x,hero.z);
    const door=clamp(((hero.life?.fridge||0)-.042)/.673);
    coldLight[3]=door*door*(3-2*door);
    if(door>0){
      const dx=4.666-hero.x,dz=4.127-hero.z;
      coldLight[0]=dx*actor[0]+dz*actor[2];
      coldLight[1]=1.376;
      coldLight[2]=dx*actor[8]+dz*actor[10];
    }
    if(hero.life){
      padType=!s?.foam?0:s.place.kind==='sofa'?1:s.place.kind==='daybed'?2:3;
      const release=clamp((rollRest-.34)/.61);
      pouchAngle=release*release*(3-2*release)*(hero.life.scene.prone?1.026:padType===2?-.385:0);
      pressure=loadPads(upload,actor,hero,dt);
    }
    wardrobe?.update(upload,hero,actor,dt);
    // A different seated pose may have been reached in trousers. Treat
    // the first skirt update as a camera cut when the original cut returns.
    if(classic&&cloth.update(previous?dt:0,upload,hero,actor,pressure)){
      gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,clothTexture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,clothHeight,gl.RGBA,gl.FLOAT,clothData);
    }
    faceToCamera=times(camera.view,actor);
    const mat=faceToCamera;
    const localLight=unit([0,4,8].map(i=>mat[i]*key[0]+mat[i+1]*key[1]+mat[i+2]*key[2]));
    const axes=view([0,0,0],localLight);
    basis=times([1.42,0,0,0,0,1.00,0,0,0,0,-.86,0,0,0,0,1],axes);
    profile=Apt.profileTurn(mat,upload.subarray(crownSlot*16));
    biteJaw[0]=hero.life?.jawShift||0;biteJaw[1]=hero.life?.jawDrop||0;
    if(wardrobe?.suit)return wardrobe.suit.feet;
    const feet=[];
    for(const i of [0,6]){
      const foot=transform(actor,[0,1,2].map(j=>(soles[i+j]+soles[i+j+3])*.000635));
      feet.push(...foot);
    }
    return feet;
  }
  function render(p,mvp){
    gl.useProgram(p);uploadMotion(p);gl.uniformMatrix4fv(loc(p,'mvp'),false,mvp);
    if(accents)gl.uniform3fv(loc(p,'homeEmote'),accents);
    gl.uniform2f(loc(p,'correction'),Math.max(profile,0),Math.max(-profile,0));
    gl.uniform2fv(loc(p,'biteJaw'),biteJaw);
    renderer.bind(p,'clothPose',10,clothTexture);
    gl.uniform1i(loc(p,'clothActive'),classic&&cloth.enabled);
    if(wardrobe)gl.uniform1i(loc(p,'homeSuit'),!classic);
    gl.uniform4fv(loc(p,'sitting'),sitting);
    if(pressure){
      gl.uniform1f(loc(p,'padType'),padType);
      gl.uniform1f(loc(p,'pouchAngle'),pouchAngle);
      gl.uniformMatrix4fv(loc(p,'toRoom'),false,actor);
      gl.uniform4fv(loc(p,'loads[0]'),pressure);
    }
    gl.uniform1f(loc(p,'bedRest'),rest);
    gl.uniform1f(loc(p,'rollRest'),rollRest);
    gl.uniform1i(loc(p,'sideRest'),sideRest);
    gl.uniform1f(loc(p,'legFold'),legFold);
    gl.uniform4fv(loc(p,'chairFrame'),cloth.form.chairFrame);
    gl.uniform4fv(loc(p,'chairPad'),cloth.form.chairPad);
    if(sitting[0]>0){
      gl.uniform3fv(loc(p,'legs[0]'),legs);
      gl.uniform3fv(loc(p,'ankles[0]'),ankles);
      gl.uniform1f(loc(p,'heartHalf'),heartHalf);
    }
    drawPieces(p,wardrobe?.pieces||pieces,cloth.enabled);
  }
  function drawPieces(p,list,simulate,winkValue=null,sign=0,frame=null){
    renderer.bind(p,'chainPose',12,chainTexture);
    gl.uniform1i(loc(p,'chainActive'),classic&&winkValue===null);
    for(const {vao,index,id,fabric,offset=0} of list){
      if(winkValue!==null)gl.uniform1f(loc(p,'winkWeight'),fabric||id===3||id===10?0:winkValue);
      gl.uniform1i(loc(p,'surface'),id);
      if(p===depth&&id===4)continue;
      if(p===paint)gl.uniform1i(loc(p,'m'),id);
      gl.bindVertexArray(winkValue!==null&&handViews.get(vao)?.(sign,frame)||vao);
      if(fabric&&simulate){
        gl.drawElements(gl.TRIANGLES,fabric.bodyCount,gl.UNSIGNED_SHORT,offset+index.count*2);
        if(!fabric.count)continue;
        gl.bindVertexArray(fabric.vao);
        gl.drawElements(gl.TRIANGLES,fabric.count,gl.UNSIGNED_SHORT,0);
      }else gl.drawElements(gl.TRIANGLES,index.count,index.componentType,offset);
    }
    gl.bindVertexArray(null);
  }
  function portrait(camera){
    gl.useProgram(paint);
    const u=name=>loc(paint,name);
    // A reflected view uses the same skin pose with mirrored camera axes.
    gl.uniformMatrix3fv(u('rot'),false,mat3(times(camera.view,actor)));
    gl.uniformMatrix3fv(u('lightMatrix'),false,mat3(basis));
    gl.uniformMatrix3fv(u('headAxes'),false,mat3(upload.subarray(crownSlot*16)));
    gl.uniform4fv(u('daylight'),renderer.clock.sky);
    gl.uniform3f(u('printTint'),0,0,0);
    gl.uniform1f(u('lampOff'),lampOff);
    gl.uniform4fv(u('hemShade[0]'),cloth.form.shade);
    renderer.bind(paint,'skirtWeave',11,skirtWeave);
    gl.uniform4fv(u('coldLight'),coldLight);
    gl.uniform3fv(u('keyDir'),key);gl.uniform3fv(u('sunset'),transform(camera.view,worldKey,0));
    // Use the modelled lip corners. The stage profile stroke uses body yaw,
    // so it would draw across the cheeks during a head turn or a roll.
    gl.uniform2f(u('banking'),1,0);gl.uniform1f(u('repose'),0);
    [...layers,['shadow',self.texture]].forEach(([n,t],i)=>renderer.bind(paint,n,i,t));
    render(paint,times(camera.vp,actor));
  }
  if(wardrobe&&renderer.travel&&Apt.printSubject){
    // Leave the active walk, expression and sleeve/cloth simulations alone.
    // Prints reuse the static geometry and shaders with a separate palette.
    let capture;
    renderer.travel.figure=(shot,lighting,target,size)=>{
      capture??=Apt.printSubject({gl,renderer,order:skinOrder,slot:slotOf,wardrobe:wardrobe.fork(),
        paint,depth,drawPieces,skirtWeave,layers,pattern:cloth.pattern.bindings,
        stance:performances.tide.matrices.subarray(9*boneCount*16,10*boneCount*16),
        heart:reference.subarray(0,boneCount*16)});
      capture(shot,lighting,target,size);
    };
  }
  return {cloth,update,portrait,cast:vp=>render(depth,times(vp,actor)),selfShadow(){
    self.begin();const offset=rotation(0);offset[13]=-.79;
    render(depth,times(basis,offset));
  }};
};

