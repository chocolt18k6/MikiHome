'use strict';
// These are entry points to the real activities, with their existing hand
// targets, cloth, cues and lighting. Replays use the same action clocks.
(()=>{
  const shots={
    snapshot:{trace:true,label:'窗边留影',scene:'photo',age:1.64,
      eye:[1.712,1.499,-4.018],aim:[1.635,1.385,-4.485],fov:52,frame:1.46},
    print:{trace:true,label:'展示板上的窗景',scene:'sillView',age:3.18,
      eye:[-1.755,1.975,-2.392],aim:[-2.258,1.989,-2.389],fov:34.5,frame:1.21},
    travelBoard:{trace:true,outing:true,label:'拍立得展示板',scene:'sillView',age:6.71,
      eye:[-1.403,1.819,-2.296],aim:[-2.281,1.806,-2.294],fov:53,frame:.85},
    souvenirShelf:{trace:true,label:'电视柜的新朋友',scene:'sillView',age:6.3,
      eye:[1.116,.695,-3.115],aim:[.619,.518,-3.192],fov:30,frame:1.21},
    keptTicket:{trace:true,label:'夹住一张票根',scene:'sillRead',age:4.2,
      eye:[-1.828,1.535,-2.415],aim:[-2.268,1.486,-2.389],fov:36,frame:1.12},
    bakeryBreakfast:{trace:true,label:'面包店的第二天',scene:'dine',age:1.05,
      eye:[3.512,1.298,-.009],aim:[3.397,.838,.449],fov:42,frame:1.51},
    newTeacup:{trace:true,label:'用带回来的杯子泡茶',scene:'sillTea',age:4.64,
      eye:[-.435,1.139,-4.502],aim:[-1.825,.928,-4.119],fov:35,frame:1.22},
    travelMagnets:{trace:true,outing:true,label:'冰箱贴',scene:'sofaBook',age:6.73,
      eye:[4.669,1.425,3.031],aim:[4.663,1.384,3.978],fov:54,frame:.81},
    festiveRoom:{trace:true,label:'客厅的布置',scene:'sofaBook',age:6.12,
      eye:[3.663,1.292,-1.185],aim:[.559,1.061,-2.301],fov:46.3,frame:1.74},
    festiveTable:{trace:true,label:'茶几上的心意',scene:'sofaBook',age:4.72,
      eye:[3.486,1.157,-2.162],aim:[2.856,.49,-2.909],fov:38.1,frame:1.59},
    hanging:{trace:true,label:'窗边小挂饰',scene:'sillView',age:6.59,
      eye:[-1.078,2.302,-3.745],aim:[-.809,2.314,-4.42],fov:41,frame:.85},
    quilt:{trace:true,label:'被角上的四季',scene:'sleep',age:5.25,
      eye:[-5.096,1.536,-3.275],aim:[-5.084,.713,-2.32],fov:39.6,frame:1.54},
    shelve:{trace:true,label:'合上书放好',scene:'sofaBook',age:11.15,
      eye:[2.65,1.25,-.684],aim:[3.826,.797,-1.621],fov:47,frame:1.42},
    setTea:{trace:true,label:'把茶放回窗边',scene:'sillTea',age:11.15,
      eye:[-.83,1.309,-3.15],aim:[-1.554,.84,-4.302],fov:44,frame:1.42},
    seated:{profile:true,label:'餐椅侧面',scene:'dine',age:1.145,
      eye:[1.495,.674,.148],aim:[0,.645,.142],fov:51.5,frame:.91},
    sofaDrape:{profile:true,label:'沙发侧卧',scene:'sofaSide',age:4.8,
      eye:[1.198,1.306,.358],aim:[.015,.602,.05],fov:43.9,frame:1.77},
    dress:{outfit:'classic',label:'窗前舒肩',scene:'shoulder',age:.34,
      eye:[1.201,1.051,1.85],aim:[.104,.818,.008],fov:45.5,frame:.83},
    lounge:{outfit:'lounge',label:'靠窗歇脚',scene:'floor',age:3.85,
      eye:[1.17,.909,1.14],aim:[.019,.511,.106],fov:44.2,frame:1.39},
    knit:{outfit:'winter',label:'捧一杯暖茶',scene:'sillTea',age:1.79,
      eye:[.553,1.204,.981],aim:[-.027,.872,-.124],fov:46,frame:1.11},
    bedtime:{outfit:'pajamas',label:'睡前读几页',scene:'sofaBook',age:9.5,
      eye:[.439,1.12,1.593],aim:[-.021,.618,-.104],fov:47,frame:.92},
    seaBreeze:{outfit:'marine',label:'迎着晨光伸腰',scene:'sway',age:2.68,
      eye:[.292,1.234,1.558],aim:[0,1.15,0],fov:51.5,frame:1.41},
    blossoms:{outfit:'petal',label:'窗边读几页',scene:'sillRead',age:4.2,
      eye:[.284,1.317,1.139],aim:[-.029,.884,-.05],fov:39,frame:1.23},
    corduroy:{outfit:'trench',label:'出门前松松肩',scene:'shoulder',age:1.24,
      eye:[.772,1.16,1.68],aim:[.02,1.108,0],fov:38,frame:1.08},
    plaid:{outfit:'duffle',label:'暖和的格纹围巾',scene:'reach',age:.733,
      eye:[.09,1.258,1.545],aim:[0,1.127,0],fov:41,frame:1.05}
  };
  for(const [id,{eye,aim,fov,frame,...clip}] of Object.entries(shots))
    Apt.closeUps[id]={...clip,album:true};
  Apt.albumView=(key,hero)=>{
    const {eye,aim,fov,frame,trace}=shots[key];
    if(trace)return {eye,aim,fov,frame};
    const world=Apt.rotation(hero.yaw,hero.x,hero.z);
    return {eye:Apt.transform(world,eye),aim:Apt.transform(world,aim),fov,frame};
  };
})();
