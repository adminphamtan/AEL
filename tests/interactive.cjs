const assert=require('assert');
const makeServer=require('./gas-mock.cjs');
const server=makeServer(process.argv[2]);
const {call,sheets}=server;
function login(id,grp){
  const r=call({a:'login',id,cls:'10A',pin:'1234'});
  assert(r.t,'login token missing');
  const row=sheets.Students.d.find(x=>x[0]===id);
  row[2]=grp;
  sheets.Events.appendRow([new Date(),id,'10A',grp,'place','',1,'','ael-2.5.8']);
  return {id,t:r.t};
}
function api(u,o){return call(Object.assign({},o,u))}
const tn1=login('IXTN1','TN1');
const d1=api(tn1,{a:'interactiveNext',mode:'diagnostic'});
assert.equal(d1.items.length,6);
assert(!('key' in d1.items[0])&&!('answer_key' in d1.items[0]));
assert.deepEqual(d1.items.map(x=>x.id),['D01','D02','D03','D04','D05','D06']);
const bank=sheets.InteractiveItems.d;
const keyFor=id=>JSON.parse(bank.find(r=>r[0]===id)[9]);
const wrong=api(tn1,{a:'interactiveAnswer',session_id:d1.sessionId,item_id:'D01',answer:['goes'],response_time_sec:12});
assert.equal(wrong.done,false);
const right=api(tn1,{a:'interactiveAnswer',session_id:d1.sessionId,item_id:'D01',answer:['go'],response_time_sec:10});
assert.equal(right.done,true);assert.equal(right.correct,true);
for(const it of d1.items.slice(1)){
  const r=api(tn1,{a:'interactiveAnswer',session_id:d1.sessionId,item_id:it.id,answer:keyFor(it.id),response_time_sec:10});
  assert.equal(r.done,true);assert.equal(r.correct,true);
}
const fin=api(tn1,{a:'interactiveFinish',session_id:d1.sessionId});
assert.equal(fin.accuracy,100);
assert.equal(sheets.InteractiveAttempts.d.length-1,7); // one retry + six final records
assert(sheets.SkillEvidence.d.length>1);
const p1=api(tn1,{a:'interactiveNext',mode:'practice'});
assert.equal(p1.items.length,6);
assert.equal(sheets.AdaptiveQueue.d.length,2);
assert(p1.focus);
assert.equal(sheets.AdaptationHistory.d.length-1,1);
assert.equal(sheets.AdaptationHistory.d[1][2],'TN1');
for(const it of p1.items){
  const r=api(tn1,{a:'interactiveAnswer',session_id:p1.sessionId,item_id:it.id,answer:keyFor(it.id),response_time_sec:8});
  assert.equal(r.done,true);assert.equal(r.correct,true);
}
api(tn1,{a:'interactiveFinish',session_id:p1.sessionId});
assert.equal(sheets.AdaptiveQueue.d[1][9],'completed');
const tn2=login('IXTN2','TN2');
const d2=api(tn2,{a:'interactiveNext',mode:'diagnostic'});
assert.deepEqual(d2.items.map(x=>x.id),d1.items.map(x=>x.id));
const p2=api(tn2,{a:'interactiveNext',mode:'practice'});
assert.equal(p2.items.length,6);
assert.equal(sheets.AdaptiveQueue.d.length,2); // TN2 adds no adaptive queue
assert.equal(sheets.AdaptationHistory.d.length-1,2);
assert.equal(sheets.AdaptationHistory.d[2][2],'TN2');
assert(sheets.AdaptationHistory.d[2][8].includes('Trình tự cố định'));
const dc=login('IXDC','DC');
const denied=api(dc,{a:'interactiveNext',mode:'practice'});
assert(denied.error&&denied.error.includes('đối chứng'));
const foreign=api(tn2,{a:'interactiveAnswer',session_id:d1.sessionId,item_id:'D01',answer:['go']});
assert(foreign.error);
console.log('AEL 2.5.8 Interactive mock tests passed: diagnostic, server-side key protection, retry, evidence, TN1 adaptive, TN2 fixed, DC restriction, session ownership.');
