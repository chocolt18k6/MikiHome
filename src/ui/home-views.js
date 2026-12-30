'use strict';
Apt.rooms={living:'客厅',kitchen:'餐厨',studio:'游戏房',bed:'主卧',hall:'玄关',private:'洗漱中',outside:'外出中'};
const homeViews=(rows,frame=1.59)=>rows.map(([id,group,title,eye,aim,fov,portraitYaw=0])=>({
  id,group,title,eye,aim,fov,frame,portraitYaw,
  room:Object.keys(Apt.rooms).find(k=>Apt.rooms[k]===group)}));
// Daily labels refer to the eye, not the subject. The last number biases the
// heading (degrees) on portrait screens where both ends of a room cannot fit.
Apt.dailyViews=homeViews([
  ['kitchen','餐厨','餐桌旁',[3.76,1.63,1.76],[2.017,0.822,-0.544],61,15],
  ['sofa','客厅','沙发旁',[4.598,1.322,-3.515],[1.34,0.686,-1.344],62.5,-18],
  ['living','客厅','电视旁',[0.832,1.68,-4.286],[3.628,0.851,-0.296],52,2],
  ['studio','游戏房','门口',[0.116,1.742,-0.494],[-1.344,0.927,-2.666],57.8,3],
  ['sill','游戏房','窗边榻',[-0.045,1.303,-4.403],[-1.488,0.924,-1.88],45,0],
  ['bed','主卧','床边',[-5.366,1.671,-4.362],[-4.46,0.734,-1.754],55.4,-2]
],16/9);
Apt.dailyViewFor=({room,spot,phase,scene})=>{
  const walking=phase==='walk'||phase==='arrive';
  if(room==='studio')return !walking&&spot.name==='desk'?'sill':'studio';
  if(room==='bed')return 'bed';
  if(room==='kitchen'){
    if(spot.name==='diningWN'||spot.name==='clearPlace')return 'kitchen';
    // The TV-side camera sees over the island while she makes coffee.
    return spot.name==='kitchen'?'sofa':'living';
  }
  if(room==='living'){
    if(spot.name==='gallery')return 'sofa';
    if(spot.name==='window'||spot.name==='panorama'||spot.name==='floor')return 'kitchen';
    if(!walking&&scene.spot==='sofa'&&scene.screen&&!scene.lying)return 'sofa';
    return 'living';
  }
  // Keep the current room on screen during brief transitions through the hall.
  return null;
};
Apt.views=homeViews([
  ['living','客厅','全景',[.824,1.806,1.208],[2.515,.968,-2.372],55],
  ['sofa','客厅','沙发',[1.522,1.325,-1.135],[3.97,.818,-2.133],47],
  ['view','客厅','落地窗',[2.883,1.246,-.217],[1.963,.801,-3.683],50],
  ['tv','客厅','电视',[5.129,1.429,-.685],[2.407,.932,-2.923],53],
  ['pillow','客厅','靠枕',[1.415,1.73,-1.772],[4.013,.701,-2.335],38],
  ['table','餐厨','餐桌',[4.81,1.429,-.724],[3.029,1.014,.315],43],
  ['kitchen','餐厨','料理台',[.553,1.877,.128],[2.963,1.111,3.184],58],
  ['fridge','餐厨','冰箱',[5.324,1.612,3.069],[4.743,1.135,3.637],67],
  ['studio','游戏房','全景',[-.088,1.591,-.282],[-1.213,1.042,-2.78],61],
  ['desk','游戏房','电脑桌',[-1.73,1.428,-.683],[-1.761,1.045,-1.931],55],
  ['sill','游戏房','窗边榻',[-1.094,1.385,-2.111],[-1.094,.916,-4.124],44],
  ['bed','主卧','床边',[-2.666,1.744,-.519],[-4.538,.952,-2.548],57],
  ['sleep','主卧','枕畔',[-3.759,1.778,-1.002],[-4.829,.759,-2.362],45],
  ['hall','玄关','门厅',[.018,1.795,.262],[-.548,1.025,3.368],53],
  ['passage','玄关','走廊',[1.153,1.775,1.213],[-2.287,1.167,.772],54]
]);
Apt.viewFor=life=>{
  const {scene,room,spot}=life;
  const walking=life.phase==='walk'||life.phase==='arrive';
  if(room==='studio')return walking?'studio':spot.name==='desk'?'desk':spot.name==='guest'?'sill':'studio';
  if(room==='bed')return scene.id==='sleep'&&life.phase==='stay'?'sleep':'bed';
  if(room==='hall'||room==='outside'||room==='private')return scene.id==='wc'||scene.id==='out'?'hall':'passage';
  if(room==='kitchen')return walking?'kitchen':spot.name==='fridge'?'fridge':scene.pose==='meal'?'table':'kitchen';
  if(walking)return 'living';
  if(scene.spot==='sofa'){
    if(life.phase==='remote'||!scene.lying&&!scene.curl&&scene.screen&&life.phase==='stay'&&life.age<16)return 'tv';
    return scene.lying?'pillow':'sofa';
  }
  return ['window','panorama','floor'].includes(spot.name)?'view':'living';
};
// Portraits use actor space. Object close-ups use fixed room coordinates. They are available only in
// the inspection panel and never take control of a daily camera.
const momentViews={
  message:[[-0.495,0.958,0.409],[0,0.951,-0.218],40],
  pages:[[0.535,1.111,0.382],[0,0.948,-0.154],44],
  distance:[[-0.22,1.26,0.856],[0,1.001,0.054],39.2],
  play:[[0.485,1.174,0.201],[0,1.09,-0.25],43],
  film:[[-0.581,1.043,0.233],[0,1.014,-0.327],35],
  hair:[[0.276,1.39,0.62],[0,1.371,0.042],45],
  tired:[[-0.186,1.143,0.357],[0,1.029,-0.335],37],
  yawn:[[-0.515,1.073,0.264],[0,1.013,-0.356],36],
  settle:[[0.475,1.111,0.494],[0,0.992,-0.074],42],
  sideRoll:[[-1.31,1.20,.315],[-.069,.585,.057],41.5,1.83],
  proneRoll:[[.974,1.68,.264],[.037,.518,.023],44,1.84],
  shift:[[-0.72,0.887,0.868],[0,0.633,-0.124],56],
  wake:[[-0.353,1.154,0.378],[0,1.067,-0.381],38.5],
  taste:[[0.482,1.118,0.255],[-0.021,1.044,-0.191],44.5],
  coffee:[[-.433,1.441,.64],[.018,1.335,.089],44],
  tea:[[.51,1.18,.621],[-.02,.975,.14],48],
  together:[[-.635,1.28,.675],[0,1.04,.088],41.5,1.52],
  notes:[[.53,1.308,.338],[.026,.963,-.145],53],
  cookie:[[.403,1.11,.44],[-.003,.94,-.22],45],
  chips:[[-.386,1.086,.382],[.008,.948,-.21],46],
  headset:[[-.442,1.106,.576],[0,.928,-.284],43],
  cuddle:[[-.602,1.182,.765],[-.113,.835,-.176],46]
};
const objectViews={
  poster:{eye:[1.411,1.506,.568],aim:[.565,1.477,-.965],fov:55,frame:1.08},
  chat:{eye:[-1.487,1.321,-1.415],aim:[-2.164,1.12,-1.78],fov:46,frame:1.56},
  skyline:{eye:[2.68,1.49,-4.64],aim:[2.558,1.426,-5.64],fov:39,frame:1.03},
  pantry:{eye:[4.614,1.407,3.731],aim:[4.685,1.373,4.19],fov:101,frame:.58},
  service:{eye:[3.09,1.216,.602],aim:[3.335,.867,.441],fov:44,frame:1.56},
  tvShow:{eye:[2.11,1.239,-3.251],aim:[.505,1.19,-3.47],fov:35.5,frame:1.71},
  brew:{eye:[3.345,1.338,1.869],aim:[2.931,1.157,2.263],fov:44,frame:1}
};
Apt.closeUpView=(key,hero)=>{
  if(Apt.closeUps?.[key]?.album&&Apt.albumView)return Apt.albumView(key,hero);
  if(Apt.closeUps?.[key]?.memory&&Apt.memoryView)return Apt.memoryView(key,hero);
  if(objectViews[key])return objectViews[key];
  const [eye,aim,fov,frame=.94]=momentViews[key];
  const world=Apt.rotation(hero.yaw,hero.x,hero.z);
  return {eye:Apt.transform(world,eye),aim:Apt.transform(world,aim),fov,frame};
};
Apt.fixedView=(view,aspect)=>{
  const {eye,aim,fov,frame=1.59}=view;
  const back=Apt.unit(Apt.sub(eye,aim)),matrix=Apt.view(eye,back);
  const span=Math.tan(fov*Apt.PI/360),t=Math.min(span*Math.max(1,frame/aspect),1.23);
  const projection=(n,f)=>Apt.times(Apt.perspective(2*Math.atan(t),aspect,n,f),matrix);
  return {eye,view:matrix,lens:[aspect*t,t,0],vp:projection(.036,34),far:projection(6,4800),first:false};
};
