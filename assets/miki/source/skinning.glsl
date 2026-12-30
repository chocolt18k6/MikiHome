layout(location=7) in vec4 joints;
layout(location=8) in vec4 weights;
layout(location=9) in vec4 blink;
layout(location=10) in vec4 softBlink;
layout(location=11) in vec4 smile;
layout(location=12) in vec4 speak;
layout(location=13) in vec4 outgoing;
layout(location=14) in vec4 eyelidTravel;
layout(location=15) in vec4 winkSmile;
layout(location=5) in vec4 obliqueL;
layout(location=6) in vec4 obliqueR;
uniform vec2 correction;
uniform bool animated;
uniform float clothWeight[20];
bool clothVertex(){return eyelidTravel.w>1.5;}
vec4 mixCloth(){
 ivec4 i=ivec4(winkSmile);
 return vec4(clothWeight[i.x],clothWeight[i.y],clothWeight[i.z],clothWeight[i.w]);
}
vec3 clothNormal(){
 if(!clothVertex())return vec3(0.);
 return vec3(softBlink.w,smile.w,speak.w)*clothWeight[13]+mat4x3(obliqueR.xyz,softBlink.xyz,speak.xyz,eyelidTravel.xyz)*mixCloth();
}
uniform float winkWeight;
uniform vec2 transition;
uniform highp sampler2D skinPose;
uniform vec4 expressionWeights;
vec3 perform(){
 if(clothVertex())return vec3(obliqueL.w,obliqueR.w,blink.w)*clothWeight[13]+mat4x3(obliqueL.xyz,blink.xyz,smile.xyz,outgoing.xyz)*mixCloth();
 vec3 movement=mat4x3(blink.xyz,softBlink.xyz,smile.xyz,speak.xyz)*expressionWeights+winkSmile.xyz*winkWeight;
 return mix(outgoing.xyz,movement+transition.y*eyelidTravel.xyz,transition.x)+correction.x*obliqueL.xyz+correction.y*obliqueR.xyz;
}
// Storing the 105 bone transforms in a texture also works on phones which
// support only the minimum of 256 vertex uniform vectors.
mat4 joint(int i){
 return mat4(texelFetch(skinPose,ivec2(0,i),0),texelFetch(skinPose,ivec2(1,i),0),
             texelFetch(skinPose,ivec2(2,i),0),texelFetch(skinPose,ivec2(3,i),0));
}
mat4 skinMatrix(){
 if(!animated)return mat4(1.);
 ivec4 j=ivec4(joints);
 mat4 t=joint(j.x)*weights.x;
 if(weights.y>0.)t+=joint(j.y)*weights.y;
 if(weights.z>0.)t+=joint(j.z)*weights.z;
 if(weights.w>0.)t+=joint(j.w)*weights.w;
 return t;
}
