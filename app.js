'use strict';
const $=id=>document.getElementById(id);
const words=new Map(deck.map(x=>[x.w,x]));
const persistKey='gasyukt-v1', liveKey='gasyukt-round';
const warning=msg=>$('warning').textContent=msg;
const warnSave=()=>warning('一時モードです。記録画面で進捗を書き出せます。');
let data={format:'gasyukt-1',log:{},star:[]}, round=null, mode='type', focus=[];
function load(key){
  try{return JSON.parse(localStorage.getItem(key)||'null')}catch{warnSave();return null}
}
function save(){
  try{localStorage.setItem(persistKey,JSON.stringify(data));localStorage.setItem(liveKey,JSON.stringify(round))}catch{warnSave()}
}
const previous=load(persistKey);
if(study.valid(previous,words))data=previous;
const set=load('gasyukt-focus');
if(Array.isArray(set))focus=[...new Set(set.filter(w=>words.has(w)))];
if(focus.length){
  for(const id of ['pool','filter']){
    $(id).add(new Option('重点 '+focus.length+'語','focus'));
    if(id==='pool'){
      for(let n=0;n<Math.ceil(focus.length/24);n++)$(id).add(new Option('重点 '+(n*24+1)+'〜'+Math.min(n*24+24,focus.length),'set'+n));
      $(id).value='focus';
    }
  }
}
const savedRound=load(liveKey);
if(savedRound && ['type','choice','hear'].includes(savedRound.mode) &&
    [savedRound.list,savedRound.wrong].every(a=>Array.isArray(a)&&a.every(w=>words.has(w))) &&
    Number.isInteger(savedRound.index)&&savedRound.index>=0&&savedRound.index<savedRound.list.length)round=savedRound;
const due=x=>data.log[x.w]?.next<=study.date();
const starred=x=>data.star.includes(x.w);
function select(pool){
  if(pool==='focus')return focus.map(w=>words.get(w));
  if(pool.startsWith('set')){const n=Number(pool.slice(3))*24;return focus.slice(n,n+24).map(w=>words.get(w))}
  return deck.filter(x=>pool==='all'||(pool==='due'&&due(x))||(pool==='star'&&starred(x))||(pool==='new'&&!data.log[x.w]));
}
function say(text){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return warning('端末の英語音声が利用できません。綴り・4択で練習してください。');
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang='en-US';u.rate=.9;
  u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))warning('音声を再生できません。端末の言語と音量を確認してください。')};
  speechSynthesis.speak(u);
}
function row(x){
  return '<div class="entry"><h2>'+x.w+' <small>/'+x.ipa+'/</small></h2><b>'+x.m+'</b><p class="line">'+
    x.e.replace('*','<strong>'+x.a+'</strong>')+'</p><p>'+x.j+'</p><p>'+x.t+'</p><div class="row"><button data-sound="'+x.w+'">単語</button><button data-sentence="'+x.w+'">例文</button><button data-star="'+x.w+'">'+(starred(x)?'★ 登録済み':'☆ 保存')+'</button><a target="_blank" rel="noopener noreferrer" href="'+x.url+'">辞典</a></div></div>';
}
function listing(list){
  return list.map(x=>'<details><summary>'+x.w+' <span>'+x.m+'</span></summary>'+row(x)+'</details>').join('');
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  const {star,sound,sentence,type}=el.dataset;
  if(sound)say(sound);
  if(sentence){const x=words.get(sentence);say(x.e.replace('*',x.a))}
  if(star){
    data.star=data.star.includes(star)?data.star.filter(w=>w!==star):[...data.star,star];
    save();
    document.querySelectorAll('[data-star="'+star+'"]').forEach(b=>b.textContent=data.star.includes(star)?'★ 登録済み':'☆ 保存');
    if($('filter').value==='star')book();
  }
  if(type){mode=type;setup()}
});
function setup(){
  const n=Object.keys(data.log).length, remaining=deck.filter(due).length;
  $('summary').textContent='学習済み '+n+' / '+deck.length+'語　復習 '+remaining+'語';
  $('headline').textContent=remaining?'今日の復習は'+remaining+'語。':'語形まで、思い出す。';
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.type===mode));
  const list=select($('pool').value), count=Math.min(list.length,Number($('size').value));
  $('how').textContent=({type:'和訳に合う英単語を、文に合う形で入力。',choice:'太字の単語の意味を選ぶ。',hear:'英文を再生し、空欄の語を聞き取って入力。'})[mode];
  $('start').disabled=!count;
  $('start').textContent=count?count+'問で始める':'該当する単語がありません';
  $('resume').hidden=!round;
  if(round)$('resume').textContent='続きから再開　'+(round.index+1)+' / '+round.list.length;
  const pairs=[['factor / factory','売上が変わる要因は factor。製品を作る工場は factory。'],['nearby / nearly','近くの店は a nearby store。ほぼ全てなら nearly all。'],['quiet / quite / quit','静かな部屋は a quiet room。かなり難しいなら quite hard。やめるなら quit。'],['experience / experiment','職務経験は work experience。実験するなら run an experiment。']];
  const pair=pairs[Number(study.date().slice(-2))%pairs.length];
  $('pair').innerHTML='<b>'+pair[0]+'</b><p>'+pair[1]+'</p>';
}
$('pool').onchange=$('size').onchange=setup;
$('start').onclick=()=>{
  if(round&&!confirm('途中のセットを終了して新しく始めますか？ 採点済みの記録は残ります。'))return;
  const pool=$('pool').value, src=select(pool);
  const priority=x=>due(x)?0:data.log[x.w]?2:1;
  const a=pool.startsWith('set')?src:study.shuffle(src).sort((a,b)=>priority(a)-priority(b));
  begin(a.slice(0,Number($('size').value)).map(x=>x.w));
};
function begin(list){if(!list.length)return;round={list,index:0,wrong:[],mode};save();question()}
$('resume').onclick=()=>{if(round){mode=round.mode;question()}};
function stage(active){
  $('quiz').hidden=!active;$('setup').hidden=active;$('pair').hidden=active;
  document.querySelector('.hero').hidden=active;
  window.scrollTo(0,0);
}
const q=$('quiz');
function question(){
  stage(true);
  const {index,list}=round,x=words.get(list[index]),choice=mode==='choice',hear=mode==='hear';
  q.innerHTML='<div class="row"><b>'+(index+1)+' / '+list.length+'</b><button id="pause">中断して保存</button></div>'+
    '<div class="bar"><i style="width:'+100*index/list.length+'%"></i></div>'+
    (hear?'<button data-sentence="'+x.w+'">英文を再生</button>':'')+
    '<p class="line" lang="en">'+x.e.replace('*',choice?'<strong>'+x.a+'</strong>':'______')+'</p>'+
    (choice?'<p>太字の意味を選ぼう。</p><div class="answers" id="answers"></div>':
      (hear?'':'<p>'+x.j+'</p>')+'<form id="answer"><input required id="typed" aria-label="解答" placeholder="英語で入力" lang="en" autocapitalize="off" spellcheck="false" autocomplete="off" autocorrect="off"><button>採点</button></form><button id="hint">頭文字</button> ')+
    '<button id="skip">わからない</button>';
  $('pause').onclick=()=>{stage(false);setup()};
  $('skip').onclick=()=>answer(x,false,'未回答');
  if(choice){
    const alt=study.shuffle(deck.filter(y=>y.m!==x.m)).slice(0,3);
    for(const y of study.shuffle([...alt,x])){
      const b=document.createElement('button');b.textContent=y.m;b.onclick=()=>answer(x,x===y,y.m);
      $('answers').append(b);
    }
  }else{
    $('hint').onclick=e=>e.target.textContent=x.a[0]+' … '+x.a.length+'文字';
    $('answer').onsubmit=e=>{e.preventDefault();const s=$('typed').value;answer(x,study.check(s,x.a),s)};
  }
}
function answer(x,ok,input){
  const prev=data.log[x.w],r=round;
  if(!ok)r.wrong.push(x.w);
  data.log[x.w]=study.grade(prev,ok);
  r.index++;
  if(r.index===r.list.length)round=null;
  save();
  q.innerHTML='<div class="result '+(ok?'':'error')+'">'+(ok?'正解':'正答')+'　'+x.a+'</div><div id="given"></div>'+
    row(x)+'<button id="next" class="go">'+(round?'次の問題':'結果を見る')+'</button>'+
    (!ok&&input!=='未回答'&&mode==='type'?'<p><button id="accept">別解として正解にする</button></p>':'');
  $('given').textContent='あなたの解答　'+input;
  if($('accept'))$('accept').onclick=()=>{r.wrong.pop();r.index--;round=r;data.log[x.w]=prev;answer(x,true,input)};
  $('next').onclick=()=>round?question():finish(r);
  window.scrollTo(0,0);
}
function finish(r){
  const m=r.wrong.length,n=r.list.length;
  q.innerHTML='<h1>'+ (n-m)+' / '+n+' 問正解</h1><p>'+Math.round(100*(n-m)/n)+'%　誤答 '+m+'問</p>'+
    (m?'<button id="retry" class="go">誤答だけをもう一度</button>':'<p>次回の復習日は「記録」で確認できます。</p>')+
    '<p><button id="end">設定に戻る</button></p>'+listing(r.wrong.map(w=>words.get(w)));
  if(m)$('retry').onclick=()=>begin(study.shuffle(r.wrong));
  $('end').onclick=()=>{stage(false);setup()};
  window.scrollTo(0,0);
}
function book(){
  const s=$('find').value.toLowerCase().trim();
  const a=select($('filter').value).filter(x=>[x.w,x.a,x.m,x.t,x.j,x.e].join(' ').toLowerCase().includes(s));
  $('count').textContent=a.length+'件';$('list').innerHTML=listing(a);
}
$('find').oninput=$('filter').onchange=book;
function record(){
  const logs=Object.values(data.log);
  const sum=k=>logs.reduce((s,r)=>s+r[k],0);
  const days={};
  for(const r of logs){const k=r.next<=study.date()?'今日まで':r.next;days[k]=(days[k]||0)+1}
  $('numbers').innerHTML='<h2>これまでの練習</h2><p><strong>'+logs.length+'</strong> / '+deck.length+' 語　正解 '+sum('correct')+' / '+sum('tries')+' 回</p>'+
  '<p>今日取り組んだ単語 '+logs.filter(r=>r.last===study.date()).length+' 語　保存 '+data.star.length+' 語</p><b>次の復習</b>'+
  (logs.length?Object.keys(days).sort((a,b)=>a==='今日まで'?-1:b==='今日まで'?1:a.localeCompare(b)).map(k=>'<div>'+k+'　'+days[k]+'語</div>').join(''):'<p>採点後に復習予定が表示されます。</p>');
}
$('export').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.download='gasyukt-'+study.date()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('import').onchange=async e=>{
  try{
    const file=e.target.files[0];if(!file)return;
    const v=JSON.parse(await file.text());
    if(!study.valid(v,words))throw Error();
    if(!confirm('現在の記録を読み込んだデータと置き換えますか？'))return;
    data={format:v.format,star:v.star,log:v.log};round=null;save();stage(false);record();$('status').textContent='読み込みました。';
  }catch{$('status').textContent='このアプリで書き出したJSONファイルを選んでください。'}
  finally{e.target.value=''}
};
function page(){
  const id=['#record','#book'].includes(location.hash)?location.hash.slice(1):'practice';
  document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id);
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id));
  if(id==='book')book();if(id==='record')record();if(id==='practice'&&q.hidden)setup();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',page);page();
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='オフライン用の準備ができました。音声と辞典は接続が必要な場合があります。').catch(()=>$('offline').textContent='この環境ではオンラインで利用してください。');
}
