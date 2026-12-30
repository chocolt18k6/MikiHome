'use strict';
// A small day wardrobe shared by the live rig and the offscreen camera.
// Bodies and sleeve heads use the same seams and support weights as her loungewear.
(()=>{
  const {sin,cos,tau,PI,mix,rgb}=Apt;
  Apt.coatFront=({id,cut,front,edge,bodice,mat,weight,top,neck,body,trim,band,stitch,H,cloth})=>{
    const tint=(c,f)=>rgb(c).map(x=>x*f);
    const panel=(curve,c=body,m=cloth,n=14,h=18)=>{
      cut.grid(n,h,c,m,(u,v)=>{
        const p=curve(u,v);
        return [p,bodice(p),p.slice(0,2),typeof c==='function'?c(u,v):c];
      });
    };
    function bead(x,y,z,r,c,tag=mat.pearl,n=10){
      const p=front(x,y,z);
      cut.bead(p,r,c,tag,bodice(p),n);
    }
    function stand(w,y,end,c){
      const placket=(u,v)=>front(w*(u-.5),mix(y,end,v),.004+.002*sin(u*PI));
      panel(placket,c,cloth,6,38);
      for(const a of [0,1])edge(t=>placket(a,t),.00126,tint(c,.81),34);
    }
    function pocket(s,y,w,h){
      const patch=(u,v)=>front(s*(.064+w*(u-.5)),y+h*v+.008*Math.abs(2*u-1)**3*(1-v),.005+.004*sin(PI*u)*sin(PI*v));
      panel(patch,(u,v)=>tint(body,v>.72?1.05:.94),cloth,12,12);
      for(const u of [0,1])edge(t=>patch(u,t),.0011,tint(body,.76),12);
      edge(t=>patch(t,0),.0011,stitch,12);
      edge(t=>patch(t,.73),.0019,band,12);
      edge(t=>patch(t,.79),.00072,stitch,12);
    }
    if(id==='marine'){
      // Sailor collar, parallel rows of soutache and a folded silk neckerchief.
      const red=0xc4534d;
      for(const s of [-1,1]){
        const collar=(u,v)=>{
          const a=.113*v+.005*(1-v),b=.036*v;
          return front(s*mix(a,b,u),1.126+.137*v+.014*(1-u)*sin(PI*v),.006+.004*sin(PI*u));
        };
        panel(collar,band,cloth,12,25);
        for(const u of [.122,.241])edge(t=>collar(u,t),.00165,trim,26);
        edge(t=>collar(1,t),.0018,0x253957,22);
        const staff=(u,v)=>front(s*(.004+.036*v+.014*sin(PI*v)+.012*(u-.5)),1.14+.117*v,.014+.003*sin(PI*u));
        panel(staff,red,mat.fleece,6,16);
        const bow=(u,v)=>{
          const q=(u-.5)*(.012+.024*v);
          return front(s*(.004+.028*v+q),1.14-(s>0?.075:.058)*v+.54*q,.013+.006*sin(PI*u)+.003*sin(PI*v));
        };
        panel(bow,(u,v)=>tint(red,1-.165*Math.abs(u-.48)),mat.fleece,8,14);
        edge(t=>bow(t,.9),.0014,0xffbd87,12);
        edge(t=>bow(.33,t),.0011,0xa43e3f,16);
      }
      bead(0,1.141,.021,[.014,.012,.009],0xe97559,mat.fleece,16);
      bead(0,1.141,.03,[.005,.005,.002],0xfccb73);
    }else if(id==='petal'){
      stand(.023,H+.001,1.223,band);
      for(let i=0;i<6;i++){
        const y=1.185-i*.044;
        bead(0,y,.007,[.0068,.0068,.002],0xb95c65);
        bead(0,y,.01,[.0053,.0053,.0039],trim);
      }
      for(const s of [-1,1]){
        const collar=(u,v)=>{
          const a=.047+.012*cos(PI*v)-.004*Math.cos(10*PI*v);
          const x=.004+.036*v+(a-.009)*sin(PI*v*.7)*(1-u);
          const y=1.218+.046*v-(.02+.003*cos(12*PI*v))*sin(PI*v)*(1-u)+.005*u;
          return front(s*x,y,.008+.005*sin(PI*u));
        };
        panel(collar,trim,mat.knit,9,30);
        edge(t=>collar(0,t),.0023,0xfff9e8,38);
        edge(t=>collar(.23,t),.0011,0xe4b391,34);
        const y=1.021;
        edge(t=>front(s*(.031+.067*t),y+.014*t,.005),.0047,band,14);
        edge(t=>front(s*(.031+.067*t),y+.014*t+.0035,.007),.0016,trim,14);
      }
      // Tiny two-tone embroidered flowers and sprigs, concentrated at the yoke.
      for(const [x,y,z] of [[.057,1.162,1],[.034,1.135,.73],[.079,1.144,.61],[-.062,1.156,.75],[-.042,1.169,.54]]){
        edge(t=>front(x-.007*z*sin(PI*t),y-.026*z*t,.005),.00125,0x688770,9);
        for(const a of [-1,1])bead(x+a*.009*z-.006,y-.016*z+a*.003,.006,[.006*z,.003*z,.002],0x82a274,mat.fleece,8);
        for(let i=0;i<5;i++){
          const a=tau*i/5;
          bead(x+.008*z*sin(a),y+.008*z*cos(a),.008,[.0058*z,.0056*z,.0026],x<0?0xbf5061:trim,mat.fleece,8);
        }
        bead(x,y,.011,[.0046*z,.0046*z,.0029],0xe6a647);
      }
    }else if(id==='trench'){
      const insert=(u,v)=>front(.127*v*(u-.5),1.112+.151*v,.0044);
      panel(insert,trim,mat.rib);
      stand(.04,H,1.12,0xb56b3b);
      for(const s of [-1,1]){
        pocket(s,1.056,.069,.076);
        const fold=(u,v)=>{
          const x=.014+.069*v+.017*sin(PI*v);
          return front(s*mix(x,.002+.032*v,u),1.105+.155*v+.018*(u-.56)*sin(PI*v),.009+.005*sin(u*PI));
        };
        panel(fold,0x915033,14);
        edge(t=>fold(.067,t),.0011,stitch);
        edge(t=>fold(1,t),.0019,band);
        const collar=(u,v)=>front(s*(.034+.066*v+.007*sin(v*PI)-.015*u),1.26-.037*v-.05*u*v,.017+.003*sin(u*PI));
        panel(collar,0x854329,14);
        edge(t=>collar(t,1),.0017,0x693525,16);
        edge(t=>collar(1,t),.0014,stitch,16);
        bead(.064*s,1.123,.011,[.005,.005,.0019],0xb57942);
      }
      for(let i=0;i<4;i++){
        const y=1.096-.053*i;
        bead(0,y,.009,[.008,.008,.0025],0x5c3124);
        bead(0,y,.012,[.004,.004,.002],0xc68445);
      }
    }else{
      stand(.034,H,1.232,band);
      for(const s of [-1,1])pocket(s,.941,.075,.078);
      const leather=0x8a4631;
      for(let i=0;i<3;i++){
        const y=1.147-i*.059;
        for(const s of [-1,1]){
          const tab=(u,v)=>front(s*(.037+.019*v),y+(.012+.022*v)*(u-.5),.009);
          panel(tab,leather,mat.fleece,5,5);
          edge(t=>tab(t,.83),.00091,0xc39875,6);
          for(const k of [-1,1])edge(t=>front(s*(.042-.038*t),y+k*(.004+.003*sin(PI*t)),.011+.003*sin(t*PI)),.00225,0xce925c,10);
        }
        edge(t=>front(.005+.009*t,y+.036*(t-.5),.017),t=>.0039+.0028*t,trim,10,mat.pearl);
      }
      // A short checked scarf. The two turns sit on the top of the coat,
      // so they follow its collar without being attached to the jaw.
      const red=0xbf464b;
      cut.grid(64,18,red,15,(u,v)=>{
        const a=u*tau,k=cos(a),r=.069+.009*sin(v*PI)+.003*cos(3*PI*v+3*a)+.002*sin(5*a)-.009*v;
        const y=1.231+.058*v-.025*Math.max(0,k)**3-.012*sin(a)+.008*sin(3*a+.8*v);
        const p=[sin(a)*r,y,.01+k*(r+.036*(1-v)*Math.max(0,k))];
        return [p,weight(top,neck,.16*v),[u*.435,.088*v],tint(red,.912+.112*sin(4*PI*v+a))];
      },true);
      const fall=(u,v)=>front(.052+.062*(u-.5)+.013*sin(PI*v),1.238-.139*v+.013*u,.015+.006*sin(PI*u*3)+.006*sin(PI*v));
      panel(fall,red,15,14,19);
      for(let i=1;i<14;i++)edge(t=>front(.021+i*.0044+.002*t,1.1+i*.00097-t*.012,.016),.0017,red,4);
    }
  };
})();
