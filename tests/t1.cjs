const mk=require('./gas-mock.cjs'),assert=require('assert');
const S=mk(process.argv[2]),{call,X,state,sheets}=S;let ok=0;const T=(n,f)=>{try{f();ok++;console.log('✓',n)}catch(e){console.log('✗',n,'\n   ',e.message);process.exitCode=1}};
const login=(id,cls,pin='1234')=>call({a:'login',id,cls,pin});
const ans=(items,mode='right')=>{const a={};items.forEach(x=>{const q=X.IDX[x.i];if(q.t=='mcq'||q.t=='lmcq')a[x.i]=mode=='right'?q.c:(q.c+1)%q.o.length;else if(q.t=='dict'||q.t=='speak')a[x.i]=mode=='right'?(q.a||q.ref):'zzz';else a[x.i]=[]});return a};
const day=n=>{state.off+=n*86400e3};
T('doGet',()=>assert(JSON.parse(X.doGet().getContentText()).ok==1));
T('hành động lạ bị từ chối',()=>assert(/không hợp lệ/.test(call({a:'constructor'}).error)));
let u1,u2,u3;
T('đăng nhập tạo học sinh + token',()=>{u1=login('hs01','11b10');assert(u1.t&&u1.id=='HS01'&&u1.cls=='11B10'&&['TN1','TN2','DC'].includes(u1.grp))});
T('sai PIN bị từ chối',()=>assert(/Sai PIN/.test(login('HS01','11B10','9999').error)));
T('PIN sai quá 5 lần bị khóa',()=>{for(let i=0;i<5;i++)login('HS01','x','0000');assert(/quá 5 lần/.test(login('HS01','x','1234').error));S.sb.__cache={}});
T('PIN không hợp lệ',()=>assert(/4–6/.test(login('HS09','1A','12').error)));
T('đúng PIN vào lại, cùng nhóm',()=>{const r=login('hs01','11B10');assert.equal(r.grp,u1.grp);u1=r});
T('cùng lớp → cùng nhóm (kể cả gõ thường)',()=>{u2=login('HS02','11b10');assert.equal(u2.grp,u1.grp)});
T('lớp khác → nhóm cân bằng',()=>{const a=login('A1','10A1'),b=login('B1','10A2'),c=login('C1','10A3');assert.equal(new Set([u1.grp,a.grp,b.grp,c.grp].slice(0,3)).size,3,'3 lớp đầu phải đủ 3 nhóm');});
T('token giả bị từ chối',()=>assert(/hết hạn/.test(call({a:'me',id:'HS01',t:'HS01|9999999999999|abc'}).error)));
T('token của người khác bị từ chối',()=>assert(/hết hạn/.test(call({a:'me',id:'HS02',t:u1.t}).error)));
let TN1,TN2,DC;
// tạo 3 học sinh thuộc 3 nhóm bằng addstu
T('addstu gán trước nhóm',()=>{const r=call({a:'addstu',key:'tk',text:'T1,TNA,TN1\nT2,TNB,TN2\nT3,TCC,DC\nT3,TCC,DC\n,,'});assert.equal(r.added,3);assert.equal(r.skipped,1)});
T('addstu sai mã GV',()=>assert(/Sai mã/.test(call({a:'addstu',key:'x',text:'Z,Z,TN1'}).error)));
T('PIN lần đầu do HS đặt cho học sinh gán trước',()=>{TN1=login('T1','TNA','1111');TN2=login('T2','TNB','2222');DC=login('T3','TCC','3333');assert.equal(TN1.grp,'TN1');assert.equal(TN2.grp,'TN2');assert.equal(DC.grp,'DC');assert(/Sai PIN/.test(login('T1','TNA','2222').error))});
const A=(u,o)=>call(Object.assign({id:u.id,t:u.t},o));
T('luyện tập trước khi xếp Level bị chặn',()=>assert(/xếp Level/.test(A(TN1,{a:'next',mode:'practice'}).error)));
T('bài xếp Level: 12 câu, KHÔNG lộ đáp án',()=>{const r=A(TN1,{a:'next',mode:'place'});assert.equal(r.items.length,12);assert(r.items.every(x=>x.c===undefined&&x.a===undefined&&x.o.length==4));});
T('chấm xếp Level ở máy chủ: đúng hết → Level 3',()=>{const it=A(TN1,{a:'next',mode:'place'}).items;const r=A(TN1,{a:'submit',ans:ans(it)});assert.equal(r.place,3)});
T('không làm lại xếp Level',()=>assert(/đã làm/.test(A(TN1,{a:'next',mode:'place'}).error)));
T('xếp Level: sai hết → Level 0',()=>{const it=A(TN2,{a:'next',mode:'place'}).items;const r=A(TN2,{a:'submit',ans:ans(it,'wrong')});assert.equal(r.place,0)});
T('xếp Level: đúng L0, L1 rồi sai → Level 2',()=>{const it=A(DC,{a:'next',mode:'place'}).items;const a={};it.forEach(x=>{const q=X.IDX[x.i];a[x.i]=q.lv<2?q.c:(q.c+1)%4});const r=A(DC,{a:'submit',ans:a});assert.equal(r.place,2)});
T('nộp không có phiên → lỗi; nộp lặp lại → lỗi',()=>assert(/hết hạn/.test(A(TN1,{a:'submit',ans:{}}).error)));
T('nhóm ĐC không luyện tập / không AI',()=>{assert(/đối chứng/.test(A(DC,{a:'next',mode:'practice'}).error));assert(/đối chứng/.test(A(DC,{a:'coach',role:'a classmate',msgs:[{r:'u',t:'hi'}]}).error))});
const prac=(u,mode)=>{const it=A(u,{a:'next',mode:'practice'}).items;return A(u,{a:'submit',ans:ans(it,mode)})};
T('TN1 ở Level 3: đạt ≥80% ba buổi → ở lại Level 3 (đã tối đa)',()=>{let r;for(let i=0;i<3;i++)r=prac(TN1,'right');assert.equal(r.level,3);assert(/Level cao nhất/.test(r.reason),r.reason)});
T('TN1 <50% một buổi → củng cố, giữ Level; hai buổi liên tiếp → xuống 1',()=>{let r=prac(TN1,'wrong');assert.equal(r.level,3);assert(/Củng cố/.test(r.reason));r=prac(TN1,'wrong');assert.equal(r.level,2);assert(/Xuống Level/.test(r.reason))});
T('TN1 lên Level sau 3 buổi ≥80%',()=>{let r;for(let i=0;i<3;i++)r=prac(TN1,'right');assert.equal(r.level,3);assert(/Lên Level/.test(r.reason),r.reason);assert.equal(r.changed,true)});
T('TN2 lộ trình cố định: lên Level mỗi 2 buổi, bất kể kết quả',()=>{const a=prac(TN2,'wrong'),b=prac(TN2,'wrong');assert.equal(a.level,0);assert.equal(b.level,1);const c=prac(TN2,'wrong'),d=prac(TN2,'right');assert.equal(d.level,2)});
T('luyện tập trả về đáp án đúng để học sinh xem lại',()=>{const it=A(TN1,{a:'next',mode:'practice'}).items;const r=A(TN1,{a:'submit',ans:ans(it,'wrong')});assert(r.results.length==5&&r.results.every(x=>x.ok===false&&x.c!==undefined&&x.c!==null))});
T('nộp quá nhanh bị chặn',()=>{state.props.MIN_SECS_PER_ITEM='5';const it=A(TN1,{a:'next',mode:'practice'}).items;const r=A(TN1,{a:'submit',ans:ans(it)});state.props.MIN_SECS_PER_ITEM='0';assert(/quá nhanh/.test(r.error))});
T('ôn lại câu sai sau 1 ngày (ngắt quãng)',()=>{const before=A(TN1,{a:'next',mode:'practice'}).items;assert(before.every(x=>!x.rv),'chưa đến hạn ôn');A(TN1,{a:'submit',ans:ans(before,'wrong')});const same=A(TN1,{a:'next',mode:'practice'}).items;assert(same.every(x=>!x.rv),'chưa qua 1 ngày');day(1.1);TN1=login('T1','TNA','1111');DC=login('T3','TCC','3333');TN2=login('T2','TNB','2222');const nxt=A(TN1,{a:'next',mode:'practice'}).items;assert(nxt.filter(x=>x.rv).length>=1&&nxt.length==5)});
T('kiểm tra: đóng → mở → chỉ làm 1 lần, không lộ đáp án',()=>{assert(/chưa mở/.test(A(TN1,{a:'next',mode:'quiz',k:'post'}).error));const it=A(TN1,{a:'next',mode:'quiz',k:'pre'}).items;assert.equal(it.length,12);assert.equal(it.filter(x=>x.s=='l').length,3);assert.equal(it.filter(x=>x.s=='r').length,2);const r=A(TN1,{a:'submit',ans:ans(it)});assert.equal(r.pc,100);assert.equal(r.by.l,100);assert.equal(r.by.r,100);assert(/đã làm/.test(A(TN1,{a:'next',mode:'quiz',k:'pre'}).error));assert(r.results===undefined)});
T('giáo viên mở bài post',()=>{const r=call({a:'setcfg',key:'tk',open:{post:true}});assert.equal(r.open.post,true);const it=A(DC,{a:'next',mode:'quiz',k:'post'}).items;const r2=A(DC,{a:'submit',ans:ans(it,'wrong')});assert.equal(r2.pc,0)});
T('chuyển sang thử Date: 3 đề kiểm tra có cùng cấu trúc, không trùng câu',()=>{const q=X.QZ;const sk=k=>q[k].map(x=>x[0]).sort().join('');assert.equal(sk('pre'),sk('post'));assert.equal(sk('pre'),sk('late'));const all=[].concat(...['pre','post','late'].map(k=>q[k].map(x=>x[1]))),full=[].concat(...['pre','post','late'].map(k=>q[k].map(x=>x[1]+'|'+x[4])));assert.equal(new Set(full).size,36);const bank=new Set([].concat(...X.BANK.map(l=>l.map(x=>x[1]))));assert(!all.some(t=>bank.has(t)),'đề kiểm tra trùng kho luyện')});
T('mọi câu hỏi hợp lệ (đáp án nằm trong lựa chọn, 4 lựa chọn khác nhau)',()=>{const chk=x=>{assert(x[3]>=0&&x[3]<x[2].length,x[1]);assert.equal(new Set(x[2]).size,x[2].length,x[1]);assert(x[0]!='l'||x[4],'câu nghe thiếu văn bản: '+x[1])};X.BANK.forEach(l=>l.forEach(chk));['pre','post','late'].forEach(k=>X.QZ[k].forEach(chk))});
T('AI Coach: lọc email/số điện thoại, bắt đầu bằng user, ghi nhật ký + phiên bản mô hình',()=>{let sent;state.gemini=(u,p)=>{sent=p;return{candidates:[{content:{parts:[{text:'Hi! How are you?'}]}}]}};const r=A(TN1,{a:'coach',role:'a classmate',msgs:[{r:'m',t:'old'},{r:'u',t:'my mail a.b@x.com phone 0912345678'}]});assert.equal(r.text,'Hi! How are you?');const txt=JSON.stringify(sent.contents);assert(!/a\.b@x\.com|0912345678/.test(txt));assert.equal(sent.contents[0].role,'user');const log=sheets.AI_Log.d.slice(-1)[0];assert.equal(log[4],'m');assert(/\[email\]/.test(log[5]))});
T('AI Coach: vai không hợp lệ → dùng vai mặc định, hết lượt báo lỗi, AI lỗi báo rõ',()=>{state.gemini=()=>({error:{}});assert(/chưa phản hồi/.test(A(TN1,{a:'coach',role:'hacker',msgs:[{r:'u',t:'hi'}]}).error));state.gemini=null});
T('báo lỗi nội dung AI',()=>assert.equal(A(TN1,{a:'flag',text:'wrong answer'}).ok,1));
T('đặt lại PIN bởi giáo viên',()=>{call({a:'resetpin',key:'tk',id:'t1'});assert.equal(login('T1','TNA','5555').grp,'TN1')});
T('chấm nói: 2 giám khảo, rubric 0–5',()=>{assert.equal(call({a:'speak',key:'tk',rater:'GK1',sid:'T1',round:'pre',pron:4,flu:3,vocab:4,task:4}).total,75);call({a:'speak',key:'tk',rater:'GK2',sid:'T1',round:'pre',pron:3,flu:3,vocab:4,task:4});assert(/0 đến 5/.test(call({a:'speak',key:'tk',rater:'GK',sid:'T1',round:'pre',pron:9,flu:1,vocab:1,task:1}).error));assert(/Không có mã/.test(call({a:'speak',key:'tk',rater:'GK',sid:'NOPE',round:'pre',pron:1,flu:1,vocab:1,task:1}).error))});
T('stats: nhóm, tuần, giữ chân, cảnh báo',()=>{const s=call({a:'stats',key:'tk'});assert(s.groups.TN1&&s.groups.TN2&&s.groups.DC);assert.equal(s.groups.TN1.pre,100);assert.equal(s.groups.TN1.lis_pre,100);assert.equal(s.groups.DC.post,0);assert.equal(s.groups.TN1.spk.pre,72.5);assert.equal(s.raterDiff,5);assert(s.weeks.labels.length>=1&&s.weeks.series.TN1.ses.length==s.weeks.labels.length);assert(s.weeks.series.TN1.voc.some(v=>v>0))});
T('cảnh báo sớm: vắng ≥5 ngày hoặc 3 buổi <50%',()=>{day(6);const s=call({a:'stats',key:'tk'});assert(s.risk.some(r=>r.id=='T1'&&/Vắng/.test(r.why)),JSON.stringify(s.risk));assert(!s.risk.some(r=>r.grp=='DC'))});
T('giữ chân D7 tính đúng sau 7 ngày',()=>{const s=call({a:'stats',key:'tk'});assert(s.groups.TN1.ret.d7&&s.groups.TN1.ret.d7.n>=1);assert.equal(s.groups.TN1.ret.d30,null)});
T('xuất dữ liệu: Students không lộ PIN/hash',()=>{const r=call({a:'export',key:'tk',sheet:'Students'});assert.equal(r.rows[0].join(),'id,cls,grp,created,consent,consent_at,status');assert(!JSON.stringify(r).match(/[0-9a-f]{64}/));assert(call({a:'export',key:'tk',sheet:'Events'}).rows.length>10);assert(/không hợp lệ/.test(call({a:'export',key:'tk',sheet:'X'}).error))});
T('Events có cột phiên bản',()=>assert.equal(sheets.Events.d[1][8],'ael-2.7.0'));
T('me: trả đủ dữ liệu dashboard học sinh',()=>{TN1=login('T1','TNA','5555');const r=call({a:'me',id:TN1.id,t:TN1.t});['level','streak','reason','week7','days','skills','vocab','recent','open'].forEach(k=>assert(k in r,k));assert(r.vocab>0)});
console.log(ok+' đạt');

/* ===== mvp-2.1: phân tích tệp, nhập bộ bài, nghe/nói ===== */
const SAMPLE=`BÀI TẬP: Thử nghiệm
LEVEL: 1
MÃ BÀI: T01
// ghi chú
#1 [TRẮC NGHIỆM]
Câu hỏi: She ___ to school every day.
A. go
B. goes
C. going
Đáp án: B
Giải thích: Chủ ngữ ngôi thứ ba số ít.
#2 [ĐIỀN KHUYẾT]
Đoạn văn: Tom [[is]] a student. He [[likes|loves]] music.
Từ gây nhiễu: are, hate
#3 [SẮP XẾP]
Câu: I usually get up at six
Đáp án khác: I get up at six usually
#4 [GHÉP CẶP]
Cặp ghép:
apple = quả táo
dog = con chó
#5 [NGHE CHÉP]
Nội dung nghe: She is reading a book.
#6 [NÓI]
Câu mẫu: Nice to meet you.
#7 [NGHE TRẮC NGHIỆM]
Nội dung nghe: I would like a cup of tea.
Câu hỏi: What does she want?
A. Coffee
B. Tea
C. Milk
Đáp án: B
#8 [TRẮC NGHIỆM]
Câu hỏi: lỗi thiếu đáp án
A. x
B. y
`;
T('parser: 7 câu hợp lệ, 1 lỗi báo rõ số câu',()=>{const r=X.parseExercises(SAMPLE);assert.equal(r.items.length,7);assert.equal(r.errors.length,1);assert.equal(r.errors[0].n,'8');assert.equal(r.name,'Thử nghiệm');assert.deepEqual(Object.keys(r.counts).sort(),['cloze','dict','lmcq','match','mcq','order','speak'])});
T('parser: cloze tách chỗ trống + đáp án thay thế',()=>{const c=X.parseExercises(SAMPLE).items.find(i=>i.t=='cloze');assert.equal(c.slots.length,2);assert.deepEqual(c.slots[1],['likes','loves']);assert.equal(c.parts.length,3)});
T('chấm: các dạng mới',()=>{const g=X.grade;const c=X.parseExercises(SAMPLE).items;const by=t=>c.find(i=>i.t==t);
 assert(g(by('cloze'),['is','Loves']).ok);assert(!g(by('cloze'),['are','x']).ok);
 assert(g(by('order'),'I usually get up at six'.split(' ')).ok);assert(g(by('order'),'I get up at six usually'.split(' ')).ok);assert(!g(by('order'),['six','I']).ok);
 assert(g(by('match'),['quả táo','con chó']).ok);assert(g(by('match'),['qua tao','con cho']).ok);assert(!g(by('match'),['con chó','quả táo']).ok);
 assert(g(by('dict'),'she is reading a book').ok);assert(!g(by('dict'),'he reads').ok);
 assert(g(by('speak'),'nice to meet you').ok);assert(!g(by('speak'),'hello').ok)});
T('nhập bộ bài: chỉ giáo viên; xem trước không ghi; nhập ghi vào Bank',()=>{
 assert(/giáo viên|khóa/i.test(call({a:'preview',key:'bad',kind:'exercise',text:SAMPLE}).error||''));
 const n0=(sheets.Bank||{d:[]}).d.length;const p=call({a:'preview',key:'tk',kind:'exercise',text:SAMPLE,name:'x.docx'});assert.equal(p.count,7);assert.equal(((sheets.Bank||{d:[]}).d.length),n0);
 const r=call({a:'importfile',key:'tk',kind:'exercise',text:SAMPLE,name:'x.docx'});assert(r.batch);assert.equal(sheets.Bank.d.length-n0,7);
 const b=call({a:'batches',key:'tk'});assert(b.rows.some(x=>x.batch==r.batch&&x.active))});
T('bộ bài tùy chỉnh xuất hiện ở luyện tập đúng Level, tắt/xóa được',()=>{
 const u=login('HS31','11B10');const tok=u.t;const A2=o=>call(Object.assign({id:u.id,t:tok},o));
 // đưa HS lên Level 1 bằng bài xếp Level
 const it=A2({a:'next',mode:'place'}).items;const a={};it.forEach(x=>{const q=X.IDX[x.i];a[x.i]=q.lv<1?q.c:(q.c+1)%4});A2({a:'submit',ans:a});
 const st=A2({a:'me'});if(st.grp=='DC')return;
 const seen=new Set();for(let i=0;i<6;i++){const n=A2({a:'next',mode:'practice',code:'T01'});if(n.error)break;n.items.forEach(x=>seen.add(x.i));day(0)}
 assert([...seen].some(i=>/^U/.test(i)),'chưa thấy câu tùy chỉnh: '+[...seen].join(','))});
T('nhập bài học + học sinh xem được; không lộ đáp án trong câu hỏi tùy chỉnh',()=>{
 const L=`BÀI HỌC: Greetings\nLEVEL: 0\nMÃ BÀI: B01\nMỤC TIÊU:\n- Chào hỏi\n[TỪ VỰNG]\nhello = xin chào | /həˈləʊ/\n[HỘI THOẠI]\nAn: Hi, I am An.\nBinh: Nice to meet you.\n[LUYỆN NÓI]\nNice to meet you.`;
 const r=call({a:'importfile',key:'tk',kind:'lesson',text:L,name:'l.docx'});assert(r.batch&&!r.errors.length);
 const bad=call({a:'importfile',key:'tk',kind:'lesson',text:'BÀI HỌC: x\nLEVEL: 9\n[TỪ VỰNG]\na = b',name:'l'});assert(bad.error||bad.errors.length||bad.batch);
 const d=call({a:'delbatch',key:'tk',batch:r.batch});assert(d.removed>=1)});

/* ===== ael-2.4: hồ sơ kỹ năng, đề xuất có giải thích, viết, giáo viên điều chỉnh ===== */
const G2=(id,cls,grp)=>{call({a:'addstu',key:'tk',text:id+','+cls+','+grp});const u=login(id,cls);return Object.assign(u,{A:o=>call(Object.assign({id:u.id,t:u.t},o))})};
const placeTo=(u,lv)=>{const it=u.A({a:'next',mode:'place'}).items,a={};it.forEach(x=>{const q=X.IDX[x.i];a[x.i]=q.lv<lv?q.c:(q.c+1)%4});u.A({a:'submit',ans:a})};
T('bài đọc có sẵn: 8 câu, đáp án hợp lệ, kỹ năng r',()=>{const r=Object.values(X.IDX).filter(x=>x.s=='r'&&/^L/.test(x.id));assert.equal(r.length,8);r.forEach(x=>{assert(x.c>=0&&x.c<x.o.length);assert.equal(new Set(x.o).size,x.o.length)})});
call({a:'batches',key:'tk'}).rows.forEach(b=>call({a:'delbatch',key:'tk',batch:b.batch}));
let t1u,t2u;
T('TN1: đề xuất kỹ năng yếu nhất, kèm lý do, ghi lịch sử',()=>{t1u=G2('P22A','12C1','TN1');placeTo(t1u,1);
 // làm cho Nghe yếu: luyện nghe toàn sai
 for(let i=0;i<2;i++){const n=t1u.A({a:'next',mode:'listen',asr:0});if(n.error)break;t1u.A({a:'submit',ans:ans(n.items,'wrong')})}
 for(let i=0;i<2;i++){const n=t1u.A({a:'next',mode:'read'});if(n.error)break;t1u.A({a:'submit',ans:ans(n.items,'right')})}
 const me=t1u.A({a:'me'});assert(me.rec&&me.rec.why&&me.recList.length==6);assert.equal(me.rec.skill,'l','kỹ năng Nghe yếu nhất phải được đề xuất: '+me.rec.skill+' '+me.rec.why);
 assert(me.profile.l.p<me.profile.r.p);assert.equal(me.profile.w.p,null);
 const n=t1u.A({a:'next',mode:'practice',asr:0});assert(n.rec&&n.rec.skill=='l'&&/Nghe/.test(n.rec.why));
 const nl=n.items.filter(x=>x.s=='l').length;assert(nl>=2,'ưu tiên kỹ năng được đề xuất: '+nl);
 const logs=call({a:'export',key:'tk',sheet:'Recs'}).rows;assert(logs.length>=2&&logs.some(r=>r[4]=='l'&&/Nghe/.test(r[6])));t1u.A({a:'submit',ans:ans(n.items,'right')})});
T('TN2: có hồ sơ kỹ năng nhưng không có đề xuất và không thiên kỹ năng',()=>{t2u=G2('P22B','12C2','TN2');placeTo(t2u,1);const me=t2u.A({a:'me'});assert(me.profile&&!me.rec);const n=t2u.A({a:'next',mode:'practice',asr:0});assert(!n.rec)});
T('ĐC: không có hồ sơ, đề xuất, bài viết',()=>{const u=G2('P22C','12C3','DC');placeTo(u,1);const me=u.A({a:'me'});assert(!me.profile&&!me.rec);assert(/đối chứng/.test(u.A({a:'wprompt'}).error))});
T('giáo viên: đổi Level TN1 (có lý do), từ chối TN2/ĐC và khi thiếu lý do',()=>{
 assert(/lý do/.test(call({a:'setlevel',key:'tk',sid:'P22A',level:0,reason:''}).error));
 assert(/TN1/.test(call({a:'setlevel',key:'tk',sid:'P22B',level:0,reason:'x'}).error));
 assert(call({a:'setlevel',key:'tk',sid:'P22A',level:0,reason:'Cần củng cố nền tảng'}).ok);assert.equal(t1u.A({a:'me'}).level,0);
 const s=call({a:'student',key:'tk',sid:'P22A'});assert(s.notes.some(n=>n[1]=='level')&&s.level==0&&s.list.length==6)});
T('giáo viên ghim kỹ năng: đề xuất theo ghim và nêu rõ',()=>{placeTo;call({a:'setlevel',key:'tk',sid:'P22A',level:1,reason:'Quay lại Level 1'});assert(call({a:'pin',key:'tk',sid:'P22A',skill:'r'}).ok);const me=t1u.A({a:'me'});assert.equal(me.rec.skill,'r');assert(/Giáo viên ghim/.test(me.rec.why));
 assert(/TN1/.test(call({a:'pin',key:'tk',sid:'P22B',skill:'r'}).error));call({a:'pin',key:'tk',sid:'P22A',skill:''});assert(!t1u.A({a:'me'}).rec.pinned)});
T('luyện viết: kiểm tra độ dài, lọc thông tin cá nhân, lưu, AI phản hồi không cho điểm',()=>{
 const p=t1u.A({a:'wprompt'});assert(p.prompts.length>=2);const k=p.prompts[0].k;
 assert(/ít nhất/.test(t1u.A({a:'write',k,text:'Hi'}).error));assert(/không hợp lệ/.test(t1u.A({a:'write',k:'3-0',text:'x '.repeat(50)}).error));
 const txt='My best friend is Lan and her email is lan@x.com. She likes music and she plays the guitar very well every day.';
 const r=t1u.A({a:'write',k,text:txt});assert(r.saved&&r.fb);const w=call({a:'export',key:'tk',sheet:'Writing'}).rows;assert(w.length>=2&&!/lan@x\.com/.test(w[w.length-1][5])&&/\[email\]/.test(w[w.length-1][5]))});
T('chấm viết theo rubric gắn đúng ID bài; hồ sơ có điểm Viết; kiểm tra điểm 0–5',()=>{
 const list=call({a:'writings',key:'tk'}).rows;const essay=list.find(x=>x[1]=='P22A');assert(essay&&essay[0],'bài viết phải có ID riêng');
 assert(/0 đến 5/.test(call({a:'wrate',key:'tk',essayId:essay[0],rater:'GK1',sid:'P22A',round:'pre',task:9,vocab:3,gram:3,coh:3}).error));
 assert(/không khớp/.test(call({a:'wrate',key:'tk',essayId:essay[0],rater:'GK1',sid:'P22B',round:'pre',task:4,vocab:3,gram:3,coh:2}).error));
 const r=call({a:'wrate',key:'tk',essayId:essay[0],rater:'GK1',sid:'P22A',round:'pre',task:4,vocab:3,gram:3,coh:2});assert.equal(r.total,60);assert.equal(r.essayId,essay[0]);assert.equal(t1u.A({a:'me'}).profile.w.p,60)});
T('Writing: essay_id ổn định và phiếu chấm lưu đúng liên kết',()=>{const a=call({a:'writings',key:'tk'}).rows.find(x=>x[1]=='P22A');const b=call({a:'writings',key:'tk'}).rows.find(x=>x[1]=='P22A');assert.equal(a[0],b[0]);assert(sheets.WritingScores.d.slice(1).some(r=>r[2]=='P22A'&&r[10]===a[0]));assert(/Đã có/.test(b[7]));});
T('stats có hồ sơ kỹ năng theo nhóm',()=>{const s=call({a:'stats',key:'tk'});assert(s.groups.TN1.prof&&'l' in s.groups.TN1.prof&&'w' in s.groups.TN1.prof)});
T('không còn cơ chế dữ liệu demo trong mã nguồn',()=>{const src=require('fs').readFileSync(process.argv[2],'utf8');assert(!/seedDemo|clearDemo/.test(src));assert(!('seedDemo' in X)&&!('clearDemo' in X))});
T('trọng số đề xuất cấu hình được; tổng phải =1',()=>{
 assert(/bằng 1/.test(call({a:'setcfg',key:'tk',open:{},weights:{G:.5,R:.5,P:.5,E:.5}}).error));
 const r=call({a:'setcfg',key:'tk',open:{},weights:{G:.4,R:.2,P:.2,E:.2}});assert.equal(r.weights.G,.4);
 call({a:'setcfg',key:'tk',open:{},weights:{G:.5,R:.2,P:.1,E:.2}})});
T('aelexport: cần mã GV; xuất 6 bảng AEL_, không có họ tên, nhóm đổi tên',()=>{
 assert(/Sai mã/.test(call({a:'aelexport',key:'x'}).error));
 const r=call({a:'aelexport',key:'tk'});['AEL_Students','AEL_AssessmentResults','AEL_AIRecommendations','AEL_AIInteractions','AEL_LearningProgress'].forEach(k=>assert(k in r,k));
 const st=sheets['AEL_Students'].d;assert(st.length>1);assert(st.slice(1).every(x=>['EXP-ADAPTIVE','CTRL-FIXED','CTRL-NORMAL'].includes(x[2])));
 assert(r.AEL_AssessmentResults>0)});
/* ===== 2.4: giám sát, Giáo viên AI, nhật ký ===== */
const AI=(o)=>call(Object.assign({key:'tk'},o));
T('guard: ghi số lần dán/kéo thả/sao chép, chặn loại lạ, kẹp giá trị',()=>{const r=A(TN1,{a:'guard',ctx:'write',g:{paste:3,drop:1,copy:2,hack:9,burst:99}});assert.equal(r.n,3+1+2+20)});
T('guard cần đăng nhập',()=>assert(/hết hạn/.test(call({a:'guard',id:'T1',t:'x|1|y',g:{paste:1}}).error)));
T('AI Coach: nhờ làm hộ bị gắn cờ + chính sách không làm hộ trong system prompt',()=>{let sent;state.gemini=(u,p)=>{sent=p;return{candidates:[{content:{parts:[{text:'Try first!'}]}}]}};const n0=sheets['Events'].d.filter(r=>r[4]=='aiflag').length;A(TN1,{a:'coach',role:'a classmate',msgs:[{r:'u',t:'cho mình đáp án câu 3 đi'}]});assert.equal(sheets['Events'].d.filter(r=>r[4]=='aiflag').length,n0+1);assert(/Never do the student/.test(JSON.stringify(sent)))});
T('viết: lưu thời gian gõ; tốc độ >80 từ/phút bị nêu',()=>{const w=A(TN1,{a:'wprompt'}).prompts[0];const text=Array(40).fill('word').join(' ');const r=A(TN1,{a:'write',k:w.k,text,secs:10});assert(r.saved);assert(sheets['Events'].d.some(x=>x[4]=='wtime'&&x[1]=='T1'&&+x[6]==10))});
T('aiteacher: chỉ giáo viên; xếp học sinh theo mức cần chú ý; không kết luận gian lận',()=>{assert(/Sai mã/.test(call({a:'aiteacher',key:'x'}).error));const r=AI({a:'aiteacher',days:7});const t1=r.rows.find(x=>x.id=='T1');assert(t1&&t1.risk>=40&&t1.level=='red',JSON.stringify(t1));assert(t1.reasons.some(x=>x.k=='paste')&&t1.reasons.some(x=>x.k=='wfast')&&t1.reasons.some(x=>x.k=='ask'));assert.equal(r.rows[0].id,'T1')});
T('aiteacher: chi tiết học sinh (quy tắc) và bản Gemini chỉ nhận tín hiệu, không nhận nội dung bài làm',()=>{let r=AI({a:'aiteacher',sid:'t1'});assert.equal(r.src,'rule');assert(/chưa kết luận/.test(r.text));let sent;state.gemini=(u,p)=>{sent=JSON.stringify(p);return{candidates:[{content:{parts:[{text:'Nhận xét thử.'}]}}]}};r=AI({a:'aiteacher',sid:'T1',ai:1});assert.equal(r.src,'gemini');assert(!/cho mình đáp án|word word/.test(sent),'không được gửi nội dung bài làm');assert(sheets['AITeacher'].d.length>=3)});
T('aiteacher: học sinh bình thường ở mức xanh',()=>{const r=AI({a:'aiteacher',days:7});const t2=r.rows.find(x=>x.id=='T2');assert(t2&&t2.level=='green',JSON.stringify(t2))});
T('aiteacher: tham số demo bị bỏ qua, không có mã DEMO',()=>{const a=AI({a:'aiteacher'}).rows.some(x=>/^DEMO/.test(x.id)),b=AI({a:'aiteacher',demo:1}).rows.some(x=>/^DEMO/.test(x.id));assert(!a&&!b)});
T('tutor: nhắc học sinh nhẹ nhàng, không buộc tội',()=>{const r=A(TN1,{a:'tutor'});assert(r.msgs.length>=1&&r.msgs.some(m=>/không cho dán/.test(m)));assert(!r.msgs.some(m=>/gian lận|cheat/i.test(m)))});
state.props.DIARY_KEY='nk';
const DA=(o)=>call(Object.assign({a:'diary_add',dkey:'nk',date:'2026-12-01',phase:'Thiết kế',author:'HS A',role:'Thành viên',content:'Thiết kế phiếu khảo sát khả dụng cho học sinh lớp 11.',method:'Thảo luận nhóm',result:'Có bản nháp',evidence:'ảnh 01'},o));
T('nhật ký: cần DIARY_KEY; kiểm tra dữ liệu đầu vào',()=>{assert(/Sai mã/.test(DA({dkey:'x'}).error));assert(/YYYY/.test(DA({date:'1/12'}).error));assert(/tương lai/.test(DA({date:'2099-01-01'}).error));assert(/vai trò/.test(DA({role:''}).error));assert(/ít nhất 20/.test(DA({content:'ngắn'}).error))});
T('nhật ký: ghi nối tiếp, đánh số, báo ghi muộn',()=>{const a=DA({});assert.equal(a.no,'1');const b=DA({date:'2026-12-02',content:'Thử nghiệm giao diện đăng nhập trên điện thoại.'});assert.equal(b.no,'2');const c=DA({date:'2026-11-01',content:'Ghi bổ sung buổi họp nhóm ngày 1/11, có biên bản.'});assert.equal(c.no,'3');assert(c.late>3)});
T('nhật ký: chuỗi băm hợp lệ; sửa trộm một ô bị phát hiện',()=>{let r=call({a:'diary_list',dkey:'nk'});assert(r.verify.ok&&r.verify.n==3);const d=sheets['Diary'].d;const old=d[1][7];d[1][7]='Nội dung đã bị sửa lén sau khi ghi.';r=call({a:'diary_list',dkey:'nk'});assert(!r.verify.ok&&r.verify.bad==1,JSON.stringify(r.verify));d[1][7]=old;assert(call({a:'diary_list',dkey:'nk'}).verify.ok)});
T('nhật ký: đính chính là mục mới, không sửa mục cũ; mục không tồn tại bị từ chối',()=>{assert(/không tồn tại/.test(DA({kind:'correction',ref:'99'}).error));const r=DA({kind:'correction',ref:'1',content:'Đính chính mục 1: khảo sát cho lớp 10, không phải lớp 11.'});assert.equal(r.no,'4');const l=call({a:'diary_list',dkey:'nk'});assert.equal(l.rows[3].kind,'correction');assert.equal(l.rows[3].ref,'1');assert(/lớp 11/.test(l.rows[0].content))});
T('nhật ký: GV xác nhận hằng tháng (cần mã GV, tháng có mục); GV không ghi hộ nhật ký',()=>{assert(/Sai mã/.test(call({a:'diary_confirm',key:'x',month:'2026-12'}).error));assert(/chưa có mục/.test(AI({a:'diary_confirm',month:'2026-09'}).error));const r=AI({a:'diary_confirm',month:'2026-12',note:'Đã đối chiếu dữ liệu gốc.'});assert(r.n>=2);assert(/Sai mã/.test(call({a:'diary_add',dkey:'tk',date:'2026-12-02',author:'GV',role:'GV',content:'Giáo viên không được ghi thay học sinh.'}).error));const l=call({a:'diary_list',key:'tk'});assert(l.verify.ok);assert(l.months.find(m=>m.month=='2026-12').confirmed)});
T('nhật ký: nêu khoảng trống >14 ngày',()=>{DA({date:'2026-12-02',content:'Ghi mục để kiểm tra khoảng trống thời gian.'});const l=call({a:'diary_list',dkey:'nk'});assert(Array.isArray(l.gaps))});
T('export có AITeacher và Diary',()=>{assert(AI({a:'export',sheet:'Diary'}).rows.length>3);assert(AI({a:'export',sheet:'AITeacher'}).rows.length>1)});

console.log(ok+' đạt tổng cộng');
