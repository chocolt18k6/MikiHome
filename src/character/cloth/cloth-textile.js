'use strict';
// A tile of woven crepe. One repeat covers about a hand's width on
// the cloth. Build colour, height slopes and yarn lustre together,
// before generating the mip chain. No artwork or network fetch.
Apt.skirtTextile=function(gl){
  const size=768,threads=size/4;
  const height=new Float32Array(size*size),rgba=new Uint8ClampedArray(4*height.length);
  let seed=602021;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
  function noise(n){
    const samples=Float32Array.from({length:n},rand);
    return Float32Array.from({length:size},(_,i)=>{
      const t=n*i/size,a=t|0,f=t-a;
      return samples[a]+(samples[(a+1)%n]-samples[a])*f*f*(3-2*f);
    });
  }
  const warp=noise(threads),weft=noise(threads);
  const wa=noise(38),wb=noise(32),driftX=noise(7),driftY=noise(9);
  const yarn=Float32Array.from({length:size},(_,i)=>Math.cos((i-1.5)*Math.PI*.5));
  for(let j=0,i=0;j<size;j++)for(let k=0;k<size;k++,i++){
    const x=(k+size+Math.round(driftX[j]*2+wb[j]*.4))%size;
    const y=(j+size+Math.round(driftY[k]*2+wa[k]*.4))%size;
    const over=((x>>2)^(y>>2))&1;
    const a=yarn[x],b=yarn[y],grain=rand(),tow=rand();
    const profile=(over?a:b)*.65+.17*(a+b);
    const tone=(over?warp[x]:weft[y])+.65*grain;
    const slub=wa[k]*.65+wb[j]*.44+driftY[k]*wb[j];
    height[i]=profile*.56+.33*tone+.39*tow+.23*slub;
    rgba[4*i]=128+39*profile+56*tone+31*tow+18*slub;
    rgba[4*i+3]=128+(over?49:-49)+50*grain+61*tow;
  }
  for(let j=0,i=0;j<size;j++)for(let k=0;k<size;k++,i++){
    rgba[4*i+1]=128+85*(height[k?i-1:i+size-1]-height[k<size-1?i+1:i+1-size]);
    rgba[4*i+2]=128+85*(height[j?i-size:i+size*(size-1)]-height[j<size-1?i+size:i-size*(size-1)]);
  }
  const t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(rgba.buffer));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');
  if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,
     Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t;
};

Apt.skirtLight=`
in vec3 silkInfo; // layer id, signed depth of a fold, contact
uniform sampler2D skirtWeave;
float skirtBand(float dist,float width,float pixel){
  return 1.-smoothstep(width-pixel,width+pixel,abs(dist));
}
vec3 sheerFabric(vec3 base,vec3 normal,vec3 L,float shadow){
  bool top=silkInfo.x<1.5;
  vec2 st=u*vec2(8.,top?1.42:1.22);
  vec4 yarn=texture(skirtWeave,st)-.5;
  vec4 fleck=texture(skirtWeave,st*vec2(.25,.2)+vec2(.435,.176))-.5;
  vec4 nap=texture(skirtWeave,st*vec2(.125,.081)+vec2(.031,.879))-.5;
  // Local yarn directions from the material coordinates on the folded
  // surface. This also works in the reflected image in the windows.
  vec2 du=dFdx(st),dv=dFdy(st);
  vec3 dx=rot*dFdx(world),dy=rot*dFdy(world);
  float flip=sign(du.x*dv.y-du.y*dv.x);
  vec3 T=(dx*dv.y-dy*du.y)*flip,B=(dy*du.x-dx*dv.x)*flip;
  T*=inversesqrt(1e-17+dot(T,T));B*=inversesqrt(1e-17+dot(B,B));
  float line=(1.-u.y)*(top?179.:152.);
  float pixel=max(.15,.55*fwidth(line));
  float loop=cos(st.x*6.283185*13.);
  float wave=line-.76*loop;
  float roll=1.-smoothstep(4.6-pixel,4.6+pixel,wave);
  float seam=skirtBand(wave-4.45,.42,pixel);
  float cord=skirtBand(line-1.,.65,pixel);
  float scallop=skirtBand(line-2.56+.82*cos(st.x*6.283185*13.),.34,pixel);
  float along=st.x*35.;
  float stitch=mix(.54,.5+.5*sin(6.283185*along),1.-smoothstep(.15,.65,fwidth(along)));
  vec3 N=normalize(normal+.27*(yarn.g*T+yarn.b*B)+.08*(fleck.g*T+fleck.b*B));
  float key=dot(L,N);
  float silk=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),6.);
  float edge=pow(1.-clamp(abs(N.z),0.,1.),2.);
  float gather=silkInfo.y;
  float valley=1.-.32*smoothstep(.04,.87,-gather);
  float topShade=top?mix(.78,1.,smoothstep(.0,.22,u.y)):
    .62+.38*smoothstep(.09,.37,u.y);
  float soft=.96+.23*key+.066*N.y+.063*gather;
  float occlusion=valley*topShade*(1.-.23*shadow)*(1.-.19*silkInfo.z);
  vec3 dye=base*vec3(1.02,1.,.977);
  vec3 rgb=dye*soft*(1.+.56*yarn.r+.147*fleck.r+.063*nap.r);
  // Wide, low contrast sheen across the warp rather than a plastic
  // reflection. The last few millimetres are folded over and stitched.
  rgb+=vec3(.03,.029,.039)*(.73+1.17*yarn.a)*(.85*silk+.66*edge);
  rgb*=1.-.30*roll-.22*seam;
  rgb+=vec3(.087,.072,.082)*(seam*stitch+.69*cord+.63*scallop)*max(.1,1.+.4*key+yarn.r);
  return rgb*occlusion;
}
`;
