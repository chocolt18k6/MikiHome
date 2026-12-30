uniform vec2 acting;
vec3 expressionLight(vec3 color,int material){
 // A soft reflected plane inside the mouth and a warmer line at the lip break.
 // The actual inner mesh still determines the edge of the opening.
 if(material==7&&resting.y<1.377&&resting.y>1.32&&abs(resting.x)<.036&&resting.z>.043){
    float l=dot(color,vec3(.212,.681,.107));
    float low=1.-smoothstep(.13,.68,l);
    float tongue=smoothstep(.231,.526,color.r-color.g)*smoothstep(.466,.784,color.r);
    color=mix(color,vec3(.635,.333,.332)*(.77+.47*l),low*.684);
    color=mix(color,color*vec3(.959,.879,.837)+vec3(.133,.247,.222),tongue*.96);
 }
 if(material==9 && acting.x>0.){
   // Draw in curved corneal UVs so eyelids truly crop the star in profile.
   vec2 q=(u-.5)*43.-vec2(.87,-.27);
   float time=seconds*.62831853;
   float radius=1.+.076*sin(3.*time)+.038*sin(6.*time+.41);
   vec2 p=abs(q)/vec2(8.1,10.4)/radius;
   float edge=pow(p.x,.446)+pow(p.y,.446);
   float aa=clamp(fwidth(edge)*.48,.017,.18);
   float star=1.-smoothstep(.998-aa,1.+aa,edge);
   float haze=exp(-.064*dot(q,q));
   float inner=1.-smoothstep(.62,.96,edge);
   vec3 pigment=mix(vec3(1.,.969,.735),vec3(1.,1.,.965),inner);
   vec3 C=color+vec3(.249,.155,.213)*haze;
   C=mix(C,pigment,star);
   C+=vec3(.254,.244,.205)*exp(-.36*dot(q,q));
   vec2 mini=abs(q-vec2(-3.11,6.17))/vec2(1.55,2.4);
   float st=pow(mini.x,.52)+pow(mini.y,.52);
   C+=vec3(.88,.78,.47)*(1.-smoothstep(.76,1.27,st));
   color=mix(color,C,acting.x);
 }
 if((material==6||material==7||material==9)&&acting.y>0.){
   float h=(1.75387-resting.y)/.00127;
   float fall=(1.-smoothstep(271.,296.,h))*smoothstep(198.,239.,h);
   float plane=smoothstep(.009,.054,resting.z);
   float alpha=acting.y*fall*plane;
   if(material==6){
     vec3 t=color*vec3(.678,.674,.731)+vec3(.082,.063,.078);
     color=mix(color,t,alpha);
   }else color=mix(color,color*vec3(.78,.756,.91),alpha);
 }
 return color;
}
