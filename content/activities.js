'use strict';
(()=>{
  const scenes=Apt.activities=Object.create(null);
  // All activity records share a stable id, a room, an approach and a pose.
  const add=Apt.registerActivity=(id,label,room,spot,pose,prop='',screen='',more={})=>{
    if(!id||!label||!spot||!pose||!room||scenes[id])throw Error('Invalid or duplicate activity: '+id);
    scenes[id]={id,label,room,spot,pose,prop,screen,...more};
  };
  add('sleep','晚安','bed','master','sleep','','',{lying:true});
  add('bath','洗澡','hall','bath','private');
  add('wash','洗漱','hall','wash','private');
  add('wc','去洗手间','hall','wc','private');
  add('out','出门走走','hall','door','out');
  add('stroll','在家散步','living','wander','walk');
  add('nap','仰卧小憩','studio','guest','sleep','','',{lying:true});
  add('napSide','侧身小憩','studio','guest','sleep','','',{lying:true,side:true});
  add('study','查资料，写观察笔记','studio','desk','study','','study');
  add('deskChat','在电脑上使用 ChatGPT','studio','desk','study','','study',{chat:true});
  add('deskPC','键鼠打游戏','studio','desk','pc','','game');
  add('deskPad','用手柄打游戏','studio','desk','pad','pad','game');
  add('sillRead','窗边看书','studio','guest','read','book');
  add('sillNS','窝着玩掌机','studio','guest','play','console');
  add('sillPhone','窗边看手机','studio','guest','phone','phone');
  add('sillSide','侧躺看手机','studio','guest','phone','phone','',{lying:true,side:true});
  add('sillView','倚窗发呆','studio','guest','view');
  add('sillTea','在窗边捧杯热茶','studio','guest','tea','porcelain');
  add('coffee','冲咖啡，去窗前喝','kitchen','machine','coffee','mocha');
  add('fridge','整理冰箱','kitchen','fridge','fridge');
  add('dine','坐下来吃饭','kitchen','diningWN','meal','spoon');
  add('work','餐桌前用笔记本电脑','kitchen','diningWN','work');
  add('soda','取汽水，边走边喝','kitchen','fridge','soda','can');
  add('window','站在窗前','living','window','view');
  add('floor','坐在落地窗边','living','floor','floor');
  add('text','站着回消息','living','mobile','phone','phone');
  add('reach','向上舒展','living','mat','reach');
  add('sway','伸展侧腰','living','mat','sway');
  add('shoulder','放松肩颈','living','mat','shoulder');
  add('sofaCookie','慢慢吃曲奇','living','sofa','snack','cookies');
  add('sofaChips','吃几片薯片','living','sofa','snack','crisps','',{crisps:true});
  add('sofaListen','戴耳机听歌','living','sofa','listen','headset');
  add('sofaPillow','抱着靠枕看动画','living','sofa','watch','pillow','film',{pillow:true});
  for(const [suffix,name,pose,prop,screen,extra] of [
    ['Book','坐着读书','read','book'],['Prone','趴着读书','read','book','',{prone:true}],
    ['Phone','坐着刷手机','phone','phone'],['Back','躺着刷手机','phone','phone','',{lying:true}],
    ['Side','侧躺刷手机','phone','phone','',{side:true}],
    ['NS','坐着玩掌机','play','console'],['NSProne','趴着玩掌机','play','console','',{prone:true}],
    ['Pad','坐着玩电视游戏','pad','pad','game'],['PadSide','侧躺玩电视游戏','pad','pad','game',{side:true}],
    ['Film','坐着看动画','watch','','film'],['FilmSide','侧躺看动画','watch','','film',{side:true}],
    ['Curl','抱膝看动画','watch','','film',{curl:true}]
  ])add('sofa'+suffix,name,'living','sofa',pose,prop,screen,
    {...extra,lying:!!(extra?.side||extra?.prone||extra?.lying)});
})();
