'use strict';
(()=>{
  const jobs=Apt.chores={};
  function job(id,label,room,spot,kind,where,take,to='',finish=0){
    jobs[id]={id,label,room,spot,kind,where,take,to,finish};
    Apt.registerActivity(id,label,room,spot,'chore','','',{chore:true});
  }
  job('cleanDishes','收餐具，洗碗','kitchen','clearPlace','table','diningWN',4.69,'sink',9.48);
  job('clearTea','把茶杯拿去洗','studio','guest','tea','guest',3.34,'sink',6.38);
  job('shelveSofa','收起扶手上的书','living','armEnd','book','sofa',3.21,'lowShelf',3.54);
  job('shelveNook','收起窗边的书','studio','guest','book','guest',3.34,'lowShelf',3.54);
  job('clearSnack','收好零食，拂去碎屑','living','armSnack','snack','cookies',4.68,'provisions',3.17);
  job('recycle','回收空罐，擦去水印','kitchen','island','soda','island',4.54,'recycling',2.92);
  job('unpack','拆开带回家的东西','hall','bench','bag','parcel',3.14,'unpackAt',7.46);
  job('makeBed','抚平被子','bed','bedFoot','quilt','master',7.18);
  job('wipePlace','擦餐桌','kitchen','clearPlace','','',8.4);
  job('cleanRug','给客厅吸尘','living','vacStart','','',6.47,'vacEnd',6.78);
  job('foldLinen','叠毛巾','kitchen','laundryAt','','',9.37);
  job('changePoster','更换客厅海报','living','gallery','','',8.32);
  Apt.closeUps.poster={label:'更换海报',scene:'changePoster',age:.08,trace:true,focus:[.395,1.6,-.91]};
})();
