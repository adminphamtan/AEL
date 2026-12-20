const vm=require('vm'),fs=require('fs'),crypto=require('crypto');
function makeServer(codePath){
  const sheets={};
  class Sheet{constructor(n){this.n=n;this.d=[]}
    getLastRow(){return this.d.length}
    getLastColumn(){return this.d.reduce((m,r)=>Math.max(m,r.length),0)}
    appendRow(r){this.d.push(r.slice())}
    deleteRows(a,n){this.d.splice(a-1,n)}
    getRange(r,c,nr=1,nc=1){const s=this;return{
      getValues(){const o=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(s.d[r-1+i]||[])[c-1+j];row.push(v===undefined?'':v)}o.push(row)}return o},
      setNumberFormat(){return this},setValue(v){s.d[r-1]=s.d[r-1]||[];s.d[r-1][c-1]=v;return this},setValues(v){for(let i=0;i<nr;i++){s.d[r-1+i]=s.d[r-1+i]||[];for(let j=0;j<nc;j++)s.d[r-1+i][c-1+j]=v[i][j]}return this}}}
    getDataRange(){const s=this;return{getValues:()=>s.d.map(r=>{const o=r.slice();while(o.length<s.getLastColumn())o.push('');return o})}}}
  const state={off:0,gemini:null,props:{TEACHER_KEY:'tk',GEMINI_KEY:'k',MODEL:'m',MIN_SECS_PER_ITEM:'0',REQUIRE_ROSTER:'0'}};
  const RD=Date;
  class D extends RD{constructor(...a){a.length?super(...a):super(RD.now()+state.off)}static now(){return RD.now()+state.off}}
  const sb={console,Date:D,JSON,Math,Object,Array,String,Number,Promise,RegExp,Error,
    SpreadsheetApp:{getActive:()=>({getSheetByName:n=>sheets[n]||null,insertSheet:n=>sheets[n]=new Sheet(n)})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({s,setMimeType(){return this},getContentText(){return s}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>state.props[k]??null,setProperty:(k,v)=>{state.props[k]=v}})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    CacheService:{getScriptCache:()=>{const m=sb.__cache=sb.__cache||{};return{get:k=>m[k]??null,put:(k,v)=>{m[k]=v},remove:k=>{delete m[k]}}}},
    Session:{getScriptTimeZone:()=>'Asia/Ho_Chi_Minh'},
    Utilities:{
      DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},
      computeDigest:(a,t)=>[...crypto.createHash('sha256').update(t).digest()].map(b=>b>127?b-256:b),
      computeHmacSha256Signature:(t,k)=>[...crypto.createHmac('sha256',k).update(t).digest()].map(b=>b>127?b-256:b),
      getUuid:()=>crypto.randomUUID(),
      formatDate:(d,tz,f)=>new RD(d.getTime()+7*3600e3).toISOString().slice(0,10)},
    UrlFetchApp:{fetch:(u,o)=>({getContentText:()=>JSON.stringify(state.gemini?state.gemini(u,JSON.parse(o.payload)):{candidates:[{content:{parts:[{text:'Nice! What do you like?'}]}}]})})}};
  vm.createContext(sb);
  const code=fs.readFileSync(codePath,'utf8')+'\n;globalThis.__x={doPost,doGet,IDX,BANK,QZ,H,buildStats,parseExercises,parseLesson,grade,wscore,aelExport};';
  vm.runInContext(code,sb);
  const X=sb.__x;
  const call=o=>JSON.parse(X.doPost({postData:{contents:JSON.stringify(o)}}).getContentText());
  const addRows=(name, rows)=>{const sh=sheets[name]||(sheets[name]=new Sheet(name));rows.forEach(r=>sh.appendRow(r));return sh;};
  return{call,X,state,sheets,sb,addRows};
}
module.exports=makeServer;
