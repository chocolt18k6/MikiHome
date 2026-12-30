'use strict';
(()=>{
  const rice=0xfff3da,cream=0xfff3c9,yolk=0xffae16,green=0x79ad42,tomato=0xe14732;
  const salmon=0xf78457,dark=0x214337,toast=0xd68439,berry=0xa32f50;
  Apt.mealColors={rice,cream,yolk,green,tomato,salmon,dark,toast,berry};
  // The first three dishes are breakfast, the next three lunch, the last
  // three dinner. Rotate each course independently of the navigation RNG.
  Apt.dishes={
    yogurt:{rest:7,scoop:17,label:'莓果燕麦酸奶',side:'melon',bite:0xffe8df,bits:berry,bowl:0xb0d4db},
    soup:{rest:8,scoop:8,label:'南瓜浓汤配烤面包',side:'bread',bite:0xf8a732,bits:toast,bowl:0xfdf3df},
    chazuke:{rest:16,scoop:17,label:'梅子鲑鱼茶泡饭',side:'pickles',bite:rice,bits:salmon,bowl:0x386d85},
    omelet:{rest:21,scoop:33,label:'番茄酱蛋包饭',side:'salad',bite:0xffc32c,bits:tomato,bowl:0xfdf3e2,flat:true},
    curry:{rest:25,scoop:17,label:'彩蔬鸡肉咖喱饭',side:'pickles',bite:0xc16626,bits:rice,bowl:0x56827a},
    shrimp:{rest:34,scoop:32,label:'鲜虾什锦炒饭',side:'broth',bite:0xffdf89,bits:salmon,bowl:0xf8e2c5,flat:true},
    beef:{rest:34,scoop:29,label:'温泉蛋牛肉丼',side:'broth',bite:0xcc8250,bits:green,bowl:0x713337},
    mushroom:{rest:33,scoop:30,label:'芦笋蘑菇烩饭',side:'salad',bite:0xf2dfb7,bits:0x9d5f34,bowl:0x335454},
    salmon:{rest:34,scoop:32,label:'三文鱼牛油果丼',side:'pickles',bite:salmon,bits:rice,bowl:0x283751}
  };
})();
