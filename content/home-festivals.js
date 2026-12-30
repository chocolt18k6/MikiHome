'use strict';
// Simulation days are civil dates, already localised by the apartment clock.
// No second timezone conversion and no network or OS locale dependency.
(()=>{
  Apt.festivals={
    christmas:'圣诞节',valentine:'情人节',birthday:'生日',qixi:'七夕',lunar:'春节'
  };
  Apt.festivalNotes={
    christmas:'12 月 24、25 日 · 松树、姜饼屋和热可可。',
    valentine:'2 月 14 日 · 玫瑰、心形巧克力盒和手写信。',
    birthday:'4 月 11 日 · 草莓蛋糕、气球和礼物。',
    qixi:'7 月 7 日和农历七月初七 · 许愿竹、星空和果子。',
    lunar:'除夕至正月初六 · 红灯笼、年桔和红包。'
  };
  const dayMs=86400000;
  // Civil month * 100 + day for 正月初一 and 七月初七 (skip leap months).
  // HKO Gregorian–Lunar conversion tables, https://www.hko.gov.hk/en/gts/time/conversion.htm
  // Some ICU versions disagree by a day even for near dates such as 2027-02-06.
  const dates=[
    [205,806],[124,825],[212,815],[201,804],[122,822],[209,811],[129,731],[218,819],[207,807],[126,826], // 2000
    [214,816],[203,806],[123,823],[210,813],[131,802],[219,820],[208,809],[128,828],[216,817],[205,807], // 2010
    [125,825],[212,814],[201,804],[122,822],[210,810],[129,829],[217,819],[206,808],[126,826],[213,816], // 2020
    [203,805],[123,824],[211,812],[131,801],[219,820],[208,810],[128,828],[215,817],[204,807],[124,826], // 2030
    [212,814],[201,803],[122,822],[210,811],[130,731],[217,819],[206,808],[126,827],[214,816],[202,805], // 2040
    [123,823],[211,812],[201,801],[219,820],[208,810],[128,829],[215,817],[204,806],[124,825],[212,814], // 2050
    [202,802],[121,821],[209,811],[129,801],[217,819],[205,808],[126,827],[214,816],[203,804],[123,823], // 2060
    [211,812],[131,802],[219,820],[207,810],[127,828],[215,818],[205,806],[124,824],[212,814],[202,803], // 2070
    [122,821],[209,811],[129,731],[217,819],[206,808],[126,826],[214,815],[203,805],[124,823],[210,812], // 2080
    [130,802],[218,821],[207,809],[127,828],[215,817],[205,806],[125,824],[212,813],[201,803],[121,822], // 2090
    [209,812], // 2100
  ];
  let lunar;
  function lunarNumber(day){
    if(lunar===undefined){
      try{
        const f=new Intl.DateTimeFormat('en-US-u-ca-chinese',{timeZone:'UTC',month:'numeric',day:'numeric'});
        lunar=f.resolvedOptions().calendar==='chinese'?f:null;
      }catch{lunar=null}
    }
    if(!lunar)return 0;
    const parts=lunar.formatToParts(day*dayMs);
    const num=type=>Number(parts.find(p=>p.type===type)?.value);
    return num('month')*100+num('day');
  }
  Apt.lunarWeek=day=>{
    const d=new Date(day*dayMs),year=d.getUTCFullYear();
    if(d.getUTCMonth()>1)return false;
    const first=dates[year-2000]?.[0];
    if(first){
      const offset=day-Date.UTC(year,Math.floor(first/100)-1,first%100)/dayMs;
      return offset>=-1&&offset<=5;
    }
    const n=lunarNumber(day);
    return n>=101&&n<=106||lunarNumber(day+1)===101;
  };
  Apt.festivalAt=day=>{
    const d=new Date(day*dayMs),md=100*(d.getUTCMonth()+1)+d.getUTCDate();
    if(md===1224||md===1225)return 'christmas';
    if(md===214)return 'valentine';
    if(md===411)return 'birthday';
    if(md===707)return 'qixi';
    if(md<=226&&Apt.lunarWeek(day))return 'lunar';
    if(md>=725&&md<=831){
      const date=dates[d.getUTCFullYear()-2000]?.[1];
      if(date?md===date:lunarNumber(day)===707)return 'qixi';
    }
    return null;
  };
})();
