// Run with node --test tests.cjs
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const m=require('./model.js');
const cards=JSON.parse(fs.readFileSync('deck.js','utf8').replace(/^const deck = /,'').trim().slice(0,-1));
const words=new Set(cards.map(x=>x.w));
test('unique deck entries with Japanese glosses and one gap',()=>{
  assert.equal(words.size,178);
  for(const x of cards){
    assert.equal(x.e.split('*').length,2);
    assert.match(x.m,/[^ -~]/);assert.ok(x.t&&x.ipa&&x.j);
    assert.equal(new URL(x.url).protocol,'https:');
    assert.ok(m.check(x.a,x.a.toUpperCase()));
  }
});
test('spelling accepts case and typographic apostrophes, checks inflection',()=>{
  assert.ok(m.check(" Doctor’s ","doctor's"));assert.ok(!m.check('break','broke'));
});
test('review dates at midnight in Japan',()=>{
  let t=Date.parse('2026-12-31T15:00:01Z');
  assert.equal(m.date(0,t),'2027-01-01');
  let r;
  for(const d of [1,3,7,14,30,30]){r=m.grade(r,true,t);assert.equal(r.next,m.date(d,t))}
  r=m.grade(r,false,t);assert.equal(r.streak,0);assert.equal(r.next,m.date(0,t));assert.equal(r.correct,6);
});
test('restore only known words and valid attempts',()=>{
  const state={format:'gasyukt-1',star:['factor'],log:{factor:m.grade({},true)}};
  assert.ok(m.valid(state,words));assert.ok(!m.valid({...state,star:['unknown-word']},words));
  assert.ok(!m.valid({...state,log:{factor:{}}},words));
});
test('shuffle preserves entries and leaves original intact',()=>{
  const a=[1,2,3,4];assert.deepEqual(m.shuffle(a).sort(),a);assert.deepEqual(a,[1,2,3,4]);
});
test('all offline files present',()=>{
  const s=fs.readFileSync('sw.js','utf8');
  for(const f of ['index.html','style.css','app.js','deck.js','model.js','manifest.webmanifest','icon.svg','touch.png']){
    assert.ok(fs.existsSync(f)&&s.includes(f));
  }
});
