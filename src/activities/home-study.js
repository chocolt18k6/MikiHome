'use strict';
// A quiet study session. Both hands, the keys, the mouse and the on-screen
// insertion point use the same press schedule, including pauses to think.
(()=>{
  const {PI,sin,cos,clamp}=Apt;
  const ramp=x=>{x=clamp(x);return x*x*(3-2*x)};
  const rise=(x,a,b)=>ramp((x-a)/(b-a));
  const pulse=(u,a,b,d,e)=>rise(u,a,b)*(1-rise(u,d,e));
  const cycle=36;
  const sequence=[0,6,2,5,1,7,4,3,8,1,6,2,3,8,5,0,7,1,6,3,5,8,2];
  const keys=[];
  for(const start of [3.28,18.26]){
    let t=start;
    for(let i=0;i<34;i++){
      keys.push([t,sequence[(keys.length*3)%sequence.length]]);
      t+=.208+(i*.053)%.081+(i%10===9?.321:0);
    }
  }
  Apt.study=(age,w=1,leaving=false,chat=false,seed=0)=>{
    const t=age%cycle;
    // Key pressure fades quickly. When standing up, lift the hand from
    // its current spot instead of flying back to the mouse during release.
    const typing=pulse(t,1.84,3.04,28.25,29.62)*(leaving?1:w);
    const think=pulse(t,13.16,14.84,16.47,18.12);
    const glance=pulse(t,2.13,2.78,3.36,4.13)+pulse(t,21.4,22,22.49,23.37);
    const scan=pulse(t,0,.99,2,3.1)+pulse(t,11,12.81,16.24,18.21)+pulse(t,28.51,29.88,34.7,36);
    const press=Array(9).fill(0);
    let count=0;
    for(const [at,key] of keys){
      if(t>=at+.073)count++;
      if(t>=at&&t<=at+.22)press[key]=pulse(t,at,at+.085,at+.115,at+.22)*w;
    }
    const move=pulse(t,0,.61,1.23,1.84)+pulse(t,29.62,31,34.55,36);
    const mouse=Apt.add(Apt.playMouse,[-.013*sin(t*1.31)*move*w,0,.021*sin(t*2.39)*move*w]);
    const clicks=[(pulse(t,1.02,1.12,1.18,1.29)+pulse(t,31.1,31.21,31.28,31.4)+
      pulse(t,33.4,33.5,33.6,33.71))*w,0];
    const page=Math.floor(age/cycle);
    const topic=chat?((seed>>>0)+page)%talks.length:-1;
    return {kind:'pc',study:true,mouse,clicks,press,typing,glance,think,scan,count,t,page,topic};
  };

  // Fictional off-line conversations. The last stroke of each phrase sends
  // it. Between phrases the reply appears while she looks up from the keys.
  const talks=[
    ['窗台上的薄荷','薄荷长得太高了，怎么让它变成小小的一丛？','在一对叶子的上方剪下顶梢，等两侧长出新芽。','剪下的那一小枝，也可以留着吗？','可以插在清水里，等新根长出来，再种进小盆。'],
    ['晚霞的颜色','今天的晚霞好漂亮。用哪几种颜色画比较好？','试试杏子橙、淡粉和灰紫，把最亮的橙色留在地平线。','那远处的楼群呢？','用深靛蓝画剪影，留几扇小窗，点上一点暖黄。'],
    ['周末的野餐','想带着饭团去野餐，还有什么好带的小菜？','玉子烧、黄瓜卷和小番茄，装在一起颜色也很可爱。','只有一只便当盒，怎么摆呢？','饭团靠一侧排好，用生菜隔开小菜，空隙放小番茄。'],
    ['给照片起名字','拍到一只在车站打瞌睡的猫，帮我想个标题吧。','《下一班是春天》怎么样？像是它正在等一个好梦。','再来一个短一点的，好吗？','《候梦室》。把候车室留给那只睡着的小猫。'],
    ['雨天的房间','下雨了，有什么安静的事可以在家做？','挑几张最近拍的照片，在背面写下当时听见的声音。','有一张是从天桥上拍的电车。','可以写「伞沿还在滴水，绿灯亮起，一列车经过」。'],
    ['月亮和星星','想画一本很小的月相手帐，该从哪里开始？','每晚画一个小圆，把亮的部分留白，旁边记下时间。','要是有一天乌云挡住了月亮呢？','就给那一天画一片云吧。看不见的晚上也是记录。'],
    ['海边的散步','去海边散步，想拍一组有故事感的照片。','试试三个镜头，先拍远处的灯塔，再拍沙滩上的脚印。','最后一个镜头应该拍什么？','等一朵浪花退下去，拍脚印被水轻轻抹平的那一刻。'],
    ['书架上的空位','书架空出了一小格，摆点什么好呢？','一张旅行照片和一本喜欢的书，旁边给小熊留个位子。','有一只紫色的兔子也想坐在那里。','让它和小熊挨着坐，像在一起翻那本书。']
  ];
  const sent=[keys[33][0]+.073,keys[67][0]+.073];
  Apt.deskDialogue=({topic,t,count})=>{
    const [title,q1,a1,q2,a2]=talks[topic];
    const rows=[],second=count>=34;
    for(const [i,q,a] of [[0,q1,a1],[1,q2,a2]]){
      if(count<(i+1)*34)break;
      rows.push([q,a.slice(0,Math.floor(a.length*clamp((t-sent[i]-.48)/2.62)))]);
    }
    const draft=count===68?'':second?q2:q1;
    return {title,rows,draft:draft.slice(0,Math.ceil(draft.length*(count%34)/33))};
  };

  // A reference sheet and her own notes, with a new page every session.
  const journal=[
    ['海边的潮汐','TIDE TABLE','沿着栈桥走到尽头，水面比昨天更近。记下今天看见的浪线，明天再去看看。傍晚有一艘白色小船，从灯塔下慢慢经过。','海风与潮位','#36899a','#f5ad73'],
    ['月亮和星图','MOON DIARY','把每天同一时刻的月亮画在这里。今天能看见细细的月牙，云缝里还有几颗星星。下次试着把窗外的天际线也画下来。','夜空观察','#695da1','#f8c577'],
    ['窗边的小花园','PLANT LOG','换了靠窗的位置，薄荷又长出了几片嫩叶。下次浇水前先摸一摸土，给每一盆画个小标签。等天气放晴再拍几张照片。','叶片与光照','#507c65','#f0906e']
  ];
  Apt.studyScreen=()=>{
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=400;
    const c=canvas.getContext('2d'),ink='#343952';
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const round=(x,y,w,h,r,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
    const ellipse=(x,y,w,h,a,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);c.fill()};
    function text(s,x,y,size,col,bold=false){
      c.fillStyle=col;c.font=(bold?'600 ':'')+size+'px "Microsoft YaHei", sans-serif';c.fillText(s,x,y);
    }
    function conversation(input){
      const {topic,t}=input,{title,rows,draft}=Apt.deskDialogue(input);
      const bright='#f4f3f2',muted='#b3b4bd',soft='#3b3c43',mint='#8de0c7';
      rect(0,0,960,400,'#232429');rect(0,0,192,400,'#18191e');
      round(17,18,22,18,4,bright);round(19,20,18,14,3,'#18191e');rect(24,19,2,16,bright);
      text('新聊天',53,34,17,bright,true);
      text('对话',19,82,15,muted);
      round(8,96,176,37,9,soft);
      for(let i=0;i<6;i++)text(talks[(topic+talks.length-i)%talks.length][0],20,121+i*37,17,i?muted:bright);
      ellipse(31,364,16,16,0,'#94769c');text('M',24,370,16,bright,true);text('Miki',60,370,17,bright,true);
      text('ChatGPT',219,36,24,bright,true);
      text('⌄',335,31,20,muted);text('•••',902,34,16,muted);
      const field=rows.length?319:213;
      if(!rows.length)text('有什么可以帮忙的？',462,174,26,bright,true);
      for(const [i,[q,a]] of rows.entries()){
        const y=57+i*123,x=855-19*q.length;
        round(x-15,y,19*q.length+30,44,20,soft);
        text(q,x,y+29,19,bright);
        if(!a){
          const r=5+1.8*sin(11*t);ellipse(305,y+81,r,r,0,bright);
        }else{
          text(a,294,y+84,19,bright);
          if(t-sent[i]<3.1)ellipse(302+c.measureText(a).width,y+77,4,4,0,mint);
        }
      }
      round(271,field,611,58,27,soft);
      rect(291,field+28,18,2,bright);rect(299,field+20,2,18,bright);
      text(draft||'有问题，尽管问',329,field+36,19,draft?bright:muted);
      if(t%1<.58&&input.count<68)rect(329+(draft?c.measureText(draft).width:0),field+18,2,23,bright);
      ellipse(851,field+29,18,18,0,draft?bright:'#85848c');
      c.lineWidth=2.7;c.strokeStyle='#232429';c.beginPath();
      c.moveTo(851,field+39);c.lineTo(851,field+20);c.moveTo(843,field+28);c.lineTo(851,field+20);c.lineTo(859,field+28);c.stroke();
      text(title,534,field+76,13,muted);
      return canvas;
    }
    let last='';
    return (input,reset)=>{
      if(!input?.study)return null;
      const {page,count,t,mouse,think}=input;
      const frame=input.topic+' '+page+' '+Math.floor(t*12);
      if(!reset&&last===frame)return null;
      last=frame;
      if(input.topic>=0)return conversation(input);
      const topic=page%journal.length;
      const [title,caption,notes,category,color,highlight]=journal[topic];
      const paper='#d7cec1',white='#fffefe';
      rect(0,0,960,400,'#333b55');
      for(let i=0;i<3;i++)ellipse(19+i*19,15,5,5,0,['#f88471',highlight,'#83d6bd'][i]);
      text('NOTES     /     '+caption,404,19,13,white,true);
      round(12,32,425,356,14,'#1e283e');round(446,32,501,356,14,paper);
      text(category,36,77,25,white,true);
      round(292,53,111,30,15,color);text('REF.  0'+(topic+1),317,74,16,white,true);
      round(36,104,376,146,9,color);
      if(topic===0){
        ellipse(304,148,24,24,0,'#ffda96');
        for(let j=0;j<4;j++){
          c.fillStyle=['#95d7d7','#679fb8','#5b76a3','#414e7d'][j];
          c.beginPath();c.moveTo(36,250);
          for(let i=0;i<=376;i+=4)c.lineTo(36+i,178+j*16+12*sin(i*.038+j*1.1));
          c.lineTo(412,250);c.closePath();c.fill();
        }
      }else if(topic===1){
        for(let i=0;i<19;i++)ellipse(47+(i*53)%357,118+(i*41)%113,1.6,1.6,0,white);
        for(let i=0;i<5;i++){
          ellipse(83+69*i,175,25,25,0,'#fff7c8');
          if(i!==2)ellipse(83+69*i+(2-i)*11,175,24,25,0,color);
        }
      }else{
        for(let i=0;i<4;i++){
          const x=89+i*87;
          rect(x,138,3,81,paper);
          for(let j=0;j<5;j++){
            const s=j%2?1:-1;
            ellipse(x+12*s,140+13*j,18,7,-s*.55,j%3?'#9bce8a':'#e4d678');
          }
          round(x-19,201,39,29,4,highlight);
        }
      }
      for(let i=0;i<15;i++){
        const h=26+19*sin(i*.37+page)+10*cos(1.73*i);
        round(37+25*i,351-h,16,h,3,i===Math.floor(t*.5)%15?highlight:color);
      }
      rect(35,355,375,2,'#8795b5');
      text('0'+(topic+1)+'    /    '+caption,479,72,16,color,true);
      text(title,479,119,31,ink,true);
      rect(479,136,421,2,'#dbd5d0');
      const n=Math.min(count,notes.length);
      for(let i=0;i<4;i++){
        const y=179+40*i;
        rect(479,y+10,416,1,'#b5afa6');
        text(notes.slice(0,n).slice(20*i,20*i+20),479,y,20,ink);
      }
      if(t%1<.62||think>.1)rect(479+n%20*20,160+40*Math.floor(n/20),2.5,24,color);
      round(478,339,417,7,4,'#ddd9d0');round(478,339,417*n/notes.length,7,4,color);
      const x=225+(mouse[2]-Apt.playMouse[2])*4983,y=236+(mouse[0]-Apt.playMouse[0])*4340;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+25);c.lineTo(x+12,y+15);c.lineTo(x+21,y+12);c.closePath();
      c.lineWidth=2;c.strokeStyle=ink;c.stroke();c.fillStyle=white;c.fill();
      return canvas;
    };
  };
})();
