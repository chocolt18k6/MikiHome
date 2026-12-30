'use strict';
// Spoken from her point of view. The same walk can end in different rooms,
// and handing something in is a different intention from fetching it.
(()=>{
  const errands={
    groceries:'我去趟超市，买点菜回来。',bread:'我去便利店买点面包。',mail:'我出去取个快递。',
    flowers:'我去街角的花店看看。',park:'我去附近散个步。',river:'我去河边跑一会儿。',
    fruit:'我出门买点水果。',stationery:'我想去文具店逛逛。'
  };
  // The departure and the print on the board describe the same excursion.
  // A conversational plan also works for names like “东京巨蛋 · 午场”.
  const trips={
    shiba:'我去芝公园散散步。',gate:'我出门啦，今天想去浅草看看雷门。',
    crossing:'我想去涩谷拍一拍那个大路口。',station:'我去看看东京站的红砖楼。',
    sumida:'我去隅田川边走走，顺便看看吾妻桥。',harajuku:'我去原宿逛逛竹下通。',
    odaiba:'我想去台场的海边吹吹风。',tram:'我去荒川坐一趟小电车。',
    swan:'我去井之头公园看看天鹅船。',lotus:'我去上野绕着不忍池走一圈。',
    cats:'我去豪德寺看看招福猫。',glasshouse:'我去新宿御苑的大温室转转。',
    dome:'我去东京巨蛋看演出啦。',live:'我去高圆寺听乐队演出。',
    jelly:'我去墨田水族馆看水母。',stars:'我去池袋的天文馆看星星。',
    library:'我去图书馆挑几本书。',post:'我去街角的邮局看看明信片。',
    market:'我去筑地逛市场。',pool:'我去附近的泳池游几圈。',
    bay:'我去横滨港未来走走。',enoden:'我去镰仓，想拍一张海边的电车。',
    kawagoe:'我去川越的老街逛逛。',takao:'我去爬高尾山啦。',
    ginza:'我去银座四丁目逛一圈。',meiji:'我去明治神宫走走。',
    nezu:'我去根津神社看看。',akiba:'我去秋叶原逛电器街。',
    yanaka:'我去谷中银座逛逛。',meguro:'我去目黑川边散个步。',
    jimbo:'我去神保町淘几本旧书。',haneda:'我去羽田机场的展望台看飞机。',
    hama:'我去滨离宫的庭园走走。',wisteria:'我去龟户天神社看看。',
    tochou:'我想去都厅的展望室看看东京。',panda:'我去多摩动物公园转转。',
    showa:'我去昭和纪念公园走一走。',sumo:'我去两国的国技馆看相扑。',
    orchestra:'我去赤坂听音乐会啦。',cinema:'我去下北泽看场电影。',
    fossil:'我去上野的科学博物馆看看。',baseball:'我去神宫球场看比赛啦。',
    bakery:'我去代官山那家面包店看看。',laundry:'我去一趟自助洗衣店。',
    pottery:'我去区民馆上陶艺课。',soda:'我去高圆寺的老店喝杯奶油苏打。',
    enoshima:'我出门啦，今天去江之岛看灯塔。',chinatown:'我去横滨中华街找点好吃的。',
    daibutsu:'我去镰仓看大佛。',railway:'我去大宫的铁道博物馆逛逛。'
  };
  const lines={
    sleep:['我先去睡啦，晚安。','我去躺下了，你也早点休息。'],
    bath:['我去泡个澡。','我去洗个澡，待会儿见。'],
    wash:['我去洗漱一下。','我去洗把脸。'],wc:['我去一下洗手间。'],
    nap:['我去窗边眯一会儿。','有点困了，我去窗边躺一会儿。'],
    study:['我去电脑前查点资料。','我去整理一下今天的笔记。'],
    deskChat:['我去电脑上跟 ChatGPT 聊一会儿。'],
    deskPC:['我去游戏房打两局。','我去电脑上玩一会儿游戏。'],
    deskPad:['我去游戏房玩两局游戏。','我去电脑前打两局游戏。'],
    sillRead:['我想去窗边，把那本书再读几页。','我去游戏房的窗边看会儿书。'],
    sillNS:['我去窗边窝着玩会儿掌机。'],sillPhone:['我去窗边歇歇，看看手机。'],
    sillSide:['我去窗边躺着刷会儿手机。'],sillView:['我去游戏房坐坐，看看窗外。'],
    sillTea:['我去窗边慢慢喝杯茶。','我想捧着热茶去窗边坐一会儿。'],
    fridge:['我去收拾一下冰箱。','我去看看冰箱里还有些什么。'],
    window:['我去客厅看看窗外。','我想去窗前看看远处。'],
    floor:['我去落地窗边坐一会儿。'],text:['我去回个消息。','我去看看手机里的消息。'],
    reach:['我去客厅伸个懒腰。'],sway:['我去客厅活动一下腰。'],shoulder:['我去客厅松松肩膀。'],
    sofaCookie:['我去沙发那儿吃块曲奇。'],sofaChips:['我去沙发上吃点薯片。'],
    sofaListen:['我去沙发上听会儿歌。'],sofaPillow:['我去抱着靠枕看会儿动画。'],
    photo:['我去窗边拍张照片。','窗外真好看，我去拍一张。'],
    cleanDishes:['我去把餐具收一下。'],clearTea:['我去收一下窗边的茶杯。'],
    shelveSofa:['我去收一下沙发上的书。'],shelveNook:['我去把窗边那本书收起来。'],
    clearSnack:['我去收一下沙发旁的零食。'],recycle:['我去收拾一下空罐子。'],
    unpack:['我去拿刚带回来的东西。'],makeBed:['我回卧室理一下被子。'],
    wipePlace:['我去擦擦餐桌。'],cleanRug:['我去给客厅的地毯吸吸尘。'],
    foldLinen:['我去把毛巾叠好。'],changePoster:['我去给客厅换张海报。']
  };
  const sofa={
    read:['我去沙发上看会儿书。','我去客厅接着看那本书。'],
    play:['我想窝在沙发上玩一会儿掌机。'],pad:['我去客厅接上手柄玩两局。'],
    phone:['我去沙发上刷一会儿手机。','我去沙发上歇歇，看看手机。'],
    watch:['我去客厅看一集动画。','我去沙发上追会儿番。']
  };
  const putAway={
    clearTea:'我去厨房把茶杯洗了。',shelveNook:'我把这本书放回客厅的书架。',clearSnack:'我去把零食收进柜子里。',
    unpack:'我去餐桌那儿把东西拆开。'
  };
  const stroll={bed:'我去卧室转转。',studio:'我去游戏房转一圈。',kitchen:'我到厨房那边走走。',living:'我去客厅走走。'};
  Apt.departureLine=(life,to,spot)=>{
    const {scene,visit,minute}=life,{id}=scene;
    if(id==='out'){
      const place=Apt.tripPlaces?.[visit?.site];
      return errands[visit?.errand]||trips[visit?.site]||(place?'我出门啦，今天去'+place.name+'。':'我出门走走，回头见。');
    }
    if(id==='stroll')return stroll[to];
    if(id==='dine')return minute<630?'我去吃早饭啦。':minute<930?'我去吃午饭啦。':minute<1290?'我去吃晚饭啦。':'我去吃点东西。';
    if(id==='work')return life.atTableTogether?'我去餐桌那边，陪你一起专注。':'我去餐桌那儿用会儿电脑。';
    if(id==='coffee')return spot.name==='window'?'我去窗前慢慢喝这杯咖啡。':life.carry?'我去把咖啡杯放回去。':'我去冲杯咖啡。';
    if(id==='soda')return spot.name==='fridge'?'我去冰箱拿罐汽水。':spot.name==='island'?'我去把罐子放下。':
      to==='studio'?'我去游戏房喝会儿汽水。':'我去客厅慢慢喝这罐汽水。';
    if(life.task?.stage&&putAway[id])return putAway[id];
    const choices=lines[id==='napSide'?'nap':id]||sofa[scene.pose];
    // Leave the agenda, destination and gesture random streams untouched.
    const key=Math.imul(life.blinkSeed^Math.floor(life.now),0x4c957f2d)>>>0;
    return choices?.[key%choices.length]||stroll[to]||'我去忙一下，待会儿见。';
  };
})();
