'use strict';
const study = (() => {
  const date = (n=0, stamp=Date.now()) => new Date(stamp+32400000+n*86400000).toISOString().slice(0,10);
  const norm = s => s.normalize('NFKC').trim().replaceAll('’',"'").toLowerCase();
  const check = (input,key) => norm(input)===norm(key);
  const grade = (r={}, ok, now=Date.now()) => {
    const streak=ok?(r.streak||0)+1:0;
    return {streak,tries:(r.tries||0)+1,correct:(r.correct||0)+Number(ok),
      next:date([0,1,3,7,14,30][Math.min(streak,5)],now),last:date(0,now)};
  };
  function shuffle(list){
    const a=[...list];
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function valid(value,known) {
    if(value?.format!=='gasyukt-1'||!Array.isArray(value.star)||!value.star.every(w=>known.has(w)))return false;
    if(!value.log||typeof value.log!=='object'||Array.isArray(value.log))return false;
    const iso=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
    return Object.entries(value.log).every(([w,r])=>known.has(w)&&r&&
      [r.streak,r.tries,r.correct].every(n=>Number.isSafeInteger(n)&&n>=0)&&
      r.streak<=r.correct&&r.correct<=r.tries&&iso(r.next)&&iso(r.last));
  }
  return {date,check,grade,shuffle,valid};
})();
if(typeof module!=='undefined')module.exports=study;
