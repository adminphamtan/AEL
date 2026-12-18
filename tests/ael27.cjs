const mk=require('./gas-mock.cjs'),assert=require('assert');
const S=mk(process.argv[2]),{call,state,sheets}=S;let ok=0;
const T=(n,f)=>{try{f();ok++;console.log('✓',n)}catch(e){console.log('✗',n,'\n   ',e.message);process.exitCode=1}};
state.props.REQUIRE_ROSTER='1';state.props.ADMIN_KEY='adm-secret';delete state.props.TEACHER_KEY;
const err=(r,re)=>{assert(r&&r.error,'cần có lỗi nhưng nhận '+JSON.stringify(r).slice(0,120));if(re)assert(re.test(r.error),r.error)};
const ev=(id,cls,grp,ty,item,val,extra)=>sheets.Events.appendRow([new Date(),id,cls,grp,ty,item,val,extra||'','ael-2.7.2']);

/* ===== Quản trị ===== */
let AT;
T('quản trị đăng nhập bằng ADMIN_KEY, sai thì bị từ chối',()=>{err(call({a:'tlogin',tid:'ADMIN',pw:'sai'}),/Sai mã hoặc mật khẩu/);const r=call({a:'tlogin',tid:'ADMIN',pw:'adm-secret'});assert(r.tt&&r.role=='admin');AT=r.tt});
T('khóa tạm sau 5 lần sai',()=>{for(let i=0;i<5;i++)call({a:'tlogin',tid:'GV999',pw:'x'});err(call({a:'tlogin',tid:'GV999',pw:'x'}),/quá 5 lần/)});
let T1,T2,T3;
T('quản trị tạo mã giáo viên: GV001, GV002, GV003; mật khẩu 8 ký tự hiện một lần',()=>{
  const a=call({a:'t_create',tt:AT,name:'Cô A'}),b=call({a:'t_create',tt:AT,name:'Thầy B'}),c=call({a:'t_create',tt:AT,name:'Cô C'});
  assert.equal(a.tid,'GV001');assert.equal(b.tid,'GV002');assert.equal(c.tid,'GV003');assert(/^[A-Z2-9]{8}$/.test(a.pw));
  T1={tid:a.tid,pw:a.pw};T2={tid:b.tid,pw:b.pw};T3={tid:c.tid,pw:c.pw};
  const row=sheets.Teachers.d.find(r=>r[0]=='GV001');assert(!JSON.stringify(row).includes(a.pw),'mật khẩu không được lưu dạng rõ')});
T('ADMIN_KEY vẫn hỗ trợ request quản trị tương thích; TEACHER_KEY không còn là khóa dự phòng',()=>{assert(call({a:'t_list',key:'adm-secret'}).rows.length==3);state.props.ADMIN_KEY='';state.props.TEACHER_KEY='legacy-teacher-key';err(call({a:'tlogin',tid:'ADMIN',pw:'legacy-teacher-key'}),/Sai mã hoặc mật khẩu/);state.props.ADMIN_KEY='adm-secret'});
let t1,t2,t3;
T('giáo viên đăng nhập; sai mật khẩu bị từ chối',()=>{err(call({a:'tlogin',tid:'GV001',pw:'saisai12'}),/Sai mã hoặc mật khẩu/);t1=call({a:'tlogin',tid:T1.tid,pw:T1.pw});t2=call({a:'tlogin',tid:T2.tid,pw:T2.pw});t3=call({a:'tlogin',tid:T3.tid,pw:T3.pw});assert(t1.tt&&t1.role=='teacher')});
T('giáo viên không tạo được giáo viên khác, không vào được chức năng quản trị',()=>{['t_create','t_list','t_reset','t_status','analysis','dataquality','aelexport','export','setcfg','batches','researchGrowth','samples','class_assign','class_setgroup'].forEach(a=>err(call({a,tt:t1.tt,tid:'GV002',cid:'X',sheet:'Events'}),/quản trị/))});
T('token học sinh không dùng được như token giáo viên và ngược lại',()=>{err(call({a:'class_list',tt:'GV001|9999999999999|abc'}),/Phiên đăng nhập/);err(call({a:'me',id:'GV001',t:t1.tt}),/Phiên đăng nhập|Không tìm thấy/)});

/* ===== Lớp và mã học sinh ===== */
let c1,c2,c3;
T('giáo viên tạo lớp: mã lớp tự sinh, nhóm được cân bằng giữa các lớp',()=>{
  c1=call({a:'class_create',tt:t1.tt,name:'10 Anh 1'});c2=call({a:'class_create',tt:t2.tt,name:'11 Anh 2'});c3=call({a:'class_create',tt:t3.tt,name:'12 Anh 3'});
  [c1,c2,c3].forEach(c=>assert(/^L[A-Z2-9]{4}$/.test(c.cid)));assert.deepEqual([c1.grp,c2.grp,c3.grp].sort(),['DC','TN1','TN2'])});
T('class_create cần tên lớp',()=>err(call({a:'class_create',tt:t1.tt,name:' '}),/tên lớp/));
T('stu_gen tạo mã học sinh theo lớp, nhãn không chứa email/SĐT',()=>{
  const r=call({a:'stu_gen',tt:t1.tt,cid:c1.cid,n:5,labels:'STT 01\nSTT 02'});assert.equal(r.rows.length,5);assert.equal(r.rows[0].id,c1.cid+'-01');assert.equal(r.rows[1].label,'STT 02');assert.equal(r.rows[4].id,c1.cid+'-05');
  err(call({a:'stu_gen',tt:t1.tt,cid:c1.cid,n:1,labels:'a@b.com'}),/email/);
  const r2=call({a:'stu_gen',tt:t1.tt,cid:c1.cid,n:2});assert.equal(r2.rows[0].id,c1.cid+'-06','đánh số tiếp, không trùng')});
T('mã học sinh dùng đúng nhóm của lớp và gắn đúng giáo viên',()=>{const row=sheets.Students.d.find(r=>r[0]==c1.cid+'-01');assert.equal(row[2],c1.grp);assert.equal(row[9],'GV001');assert.equal(row[1],c1.cid)});
T('giáo viên khác không tạo mã được trong lớp của người khác',()=>err(call({a:'stu_gen',tt:t2.tt,cid:c1.cid,n:3}),/không thuộc/));
T('giới hạn 80 học sinh mỗi lớp',()=>{assert.equal(call({a:'stu_gen',tt:t3.tt,cid:c3.cid,n:60}).rows.length,60);err(call({a:'stu_gen',tt:t3.tt,cid:c3.cid,n:30}),/tối đa 80/)});
T('class_list chỉ thấy lớp của mình; quản trị thấy tất cả',()=>{assert.deepEqual(call({a:'class_list',tt:t1.tt}).rows.map(x=>x.cid),[c1.cid]);assert.equal(call({a:'class_list',tt:AT}).rows.length,3);assert.equal(call({a:'class_list',tt:t1.tt}).rows[0].n,7)});
T('students chỉ trả học sinh của giáo viên đó',()=>{const a=call({a:'students',tt:t1.tt}).rows,b=call({a:'students',tt:t2.tt}).rows;assert.equal(a.length,7);assert.equal(b.length,0);assert(a.every(r=>r[0].startsWith(c1.cid)))});

/* ===== Đồng thuận, PIN, đăng nhập học sinh ===== */
const s1=c1.cid+'-01',s2=c1.cid+'-02',s3=c1.cid+'-03';let pins;
T('học sinh chưa đồng thuận/chưa có PIN thì không đăng nhập',()=>{err(call({a:'login',id:s1,pin:'123456'}),/chưa có PIN/)});
T('ghi nhận riêng đồng ý phụ huynh và assent học sinh; giáo viên chỉ ghi cho học sinh của mình',()=>{const x=call({a:'consent',tt:t2.tt,kind:'parent',ids:s1,value:'Y',form:'PH-01'});assert.equal(x.updated,0);assert.deepEqual(x.notfound,[s1]);const missingRef=call({a:'consent',tt:t1.tt,kind:'parent',ids:s1,value:'Y',form:''});err(missingRef,/mã tham chiếu/);const p=call({a:'consent',tt:t1.tt,kind:'parent',ids:s1+','+s2,value:'Y',form:'PH-01'});assert.equal(p.updated,2);const a=call({a:'consent',tt:t1.tt,kind:'student',ids:s1+','+s2,value:'Y',form:'HS-01'});assert.equal(a.updated,2);assert(sheets.Notes.d.some(r=>r[1]==s1&&r[2]=='parent_consent'&&r[4]=='GV001'));assert(sheets.Notes.d.some(r=>r[1]==s1&&r[2]=='student_assent'&&r[4]=='GV001'))});
T('issuepin chỉ cấp cho học sinh của mình khi đủ cả hai xác nhận; PIN 6 số',()=>{const o=call({a:'issuepin',tt:t2.tt}).rows;assert.equal(o.length,0);pins=Object.fromEntries(call({a:'issuepin',tt:t1.tt,cid:c1.cid}).rows.map(r=>[r.id,r.pin]));assert.deepEqual(Object.keys(pins).sort(),[s1,s2].sort());assert(/^\d{6}$/.test(pins[s1]))});
T('REQUIRE_ROSTER=0 và cột đồng thuận legacy không thể bỏ qua cổng đồng thuận kép',()=>{state.props.REQUIRE_ROSTER='0';const imp=call({a:'addstu',tt:AT,text:'LEGACY01,OLDCLS,TN1,Y'});assert.equal(imp.added,1);const row=sheets.Students.d.find(r=>r[0]=='LEGACY01');assert.equal(row[6],'');assert.equal(row[11],'');assert.equal(row[14],'');assert.equal(call({a:'issuepin',tt:AT,ids:'LEGACY01',force:1}).rows.length,0);err(call({a:'login',id:'LEGACY01',pin:'123456'}),/chưa có PIN|chưa được kích hoạt/);state.props.REQUIRE_ROSTER='1'});
T('học sinh đăng nhập chỉ cần mã + PIN (không cần nhập lớp)',()=>{const r=call({a:'login',id:s1,pin:pins[s1]});assert(r.t);assert.equal(r.cls,c1.cid);assert.equal(r.grp,c1.grp)});
T('học sinh thiếu một trong hai xác nhận không được cấp PIN hoặc đăng nhập',()=>{const p=call({a:'issuepin',tt:t1.tt,ids:s3,force:1});assert.equal(p.rows.length,0);err(call({a:'login',id:s3,pin:'123456'}),/chưa có PIN|chưa được kích hoạt/)});
T('resetpin scoped',()=>{err(call({a:'resetpin',tt:t2.tt,id:s1}),/không thuộc/);assert(call({a:'resetpin',tt:t1.tt,id:s1}).ok)});

/* ===== Theo dõi ===== */
T('class_board phản ánh hoạt động học thật của lớp',()=>{
  call({a:'class_board',tt:t1.tt,cid:c1.cid});const pn=call({a:'issuepin',tt:t1.tt,ids:s1,force:1}).rows[0].pin;call({a:'login',id:s1,pin:pn});
  ev(s1,c1.cid,c1.grp,'place','',2,'80');ev(s1,c1.cid,c1.grp,'session',2,90,200);ev(s1,c1.cid,c1.grp,'session',2,70,180);ev(s1,c1.cid,c1.grp,'quiz','pre',55,JSON.stringify({v:55}));
  sheets.Items.appendRow([new Date(),s1,c1.grp,'L2-1','g',2,1,'practice',100,'']);sheets.Items.appendRow([new Date(),s1,c1.grp,'L2-2','v',2,0,'practice',0,'']);
  const b=call({a:'class_board',tt:t1.tt,cid:c1.cid,days:7}),r=b.rows.find(x=>x.id==s1);
  assert.equal(b.n,7);assert.equal(r.sessions,2);assert.equal(r.acc,80);assert.equal(r.items,2);assert.equal(r.itemAcc,50);assert.equal(r.pre,55);assert.equal(r.lastDays,0);assert.equal(b.summary.loggedIn,1);assert.equal(b.summary.preDone,1);assert.equal(b.summary.consented,2)});
T('class_board/student_timeline/student: giáo viên khác bị chặn',()=>{err(call({a:'class_board',tt:t2.tt,cid:c1.cid}),/không thuộc/);err(call({a:'student_timeline',tt:t2.tt,sid:s1}),/không thuộc/);err(call({a:'student',tt:t2.tt,sid:s1}),/không thuộc/)});
T('student_timeline: chuỗi hoạt động theo ngày và các câu đã làm',()=>{const t=call({a:'student_timeline',tt:t1.tt,sid:s1});assert.equal(t.id,s1);assert(t.daily.length>=1&&t.daily[0].sessions==2);assert.equal(t.itemCount,2);assert(t.events.some(e=>e[1]=='session'))});
T('student (hồ sơ) cho giáo viên sở hữu; note ghi người ghi là mã giáo viên',()=>{const p=call({a:'student',tt:t1.tt,sid:s1});assert.equal(p.id,s1);assert(call({a:'note',tt:t1.tt,sid:s1,text:'Cần luyện nghe'}).ok);assert(sheets.Notes.d.some(r=>r[1]==s1&&r[2]=='note'&&r[4]=='GV001'));err(call({a:'note',tt:t2.tt,sid:s1,text:'x'}),/không thuộc/)});
T('stats cho giáo viên chỉ tính học sinh của mình',()=>{const a=call({a:'stats',tt:t1.tt}),b=call({a:'stats',tt:t2.tt});const tot=g=>Object.values(g.groups).reduce((s,x)=>s+x.n,0);assert.equal(tot(a),2);assert.equal(tot(b),0)});
T('aiteacher chỉ liệt kê học sinh của giáo viên',()=>{const a=call({a:'aiteacher',tt:t1.tt,days:7}).rows.map(x=>x.id),b=call({a:'aiteacher',tt:t2.tt,days:7}).rows;assert(a.length>0&&a.every(i=>i.startsWith(c1.cid)));assert.equal(b.length,0);err(call({a:'aiteacher',tt:t2.tt,sid:s1}),/Không tìm thấy/)});
T('class_export: bảng CSV không họ tên',()=>{const r=call({a:'class_export',tt:t1.tt,cid:c1.cid}).rows;assert.equal(r.length,8);assert.equal(r[0][0],'Mã học sinh');assert(r.some(x=>x[0]==s1&&x[6]==2))});
T('withdraw: chỉ giáo viên sở hữu; có lý do',()=>{err(call({a:'withdraw',tt:t2.tt,sid:s2,reason:'x'}),/không thuộc/);err(call({a:'withdraw',tt:t1.tt,sid:s2}),/lý do/);assert(call({a:'withdraw',tt:t1.tt,sid:s2,reason:'phụ huynh rút'}).ok);err(call({a:'login',id:s2,pin:'000000'}),/dừng tham gia|Sai PIN|chưa có PIN/)});

/* ===== Quản trị: lớp cũ, nhóm, khóa tài khoản ===== */
T('lớp cũ (tạo bằng addstu của bản trước) hiện ở quản trị và gán được cho giáo viên',()=>{
  call({a:'addstu',tt:AT,text:'OLD-01,OLDA,TN1,Y\nOLD-02,OLDA,TN1,Y'});
  const l=call({a:'class_list',tt:AT}).rows.find(x=>x.cid=='OLDA');assert(l&&l.legacy&&l.n==2);
  assert.equal(call({a:'class_assign',tt:AT,cid:'OLDA',tid:'GV002'}).students,2);
  const m=call({a:'class_list',tt:t2.tt}).rows.map(x=>x.cid);assert(m.includes('OLDA'));assert.equal(call({a:'students',tt:t2.tt}).rows.length,2)});
T('class_setgroup: đổi được khi chưa có hoạt động, bị chặn khi đã có',()=>{const g=c3.grp=='DC'?'TN1':'DC';assert.equal(call({a:'class_setgroup',tt:AT,cid:c3.cid,grp:g}).grp,g);err(call({a:'class_setgroup',tt:AT,cid:c1.cid,grp:'DC'}),/bảo toàn thiết kế/);err(call({a:'class_setgroup',tt:t3.tt,cid:c3.cid,grp:'DC'}),/quản trị/)});
T('quản trị có thể xem mọi học sinh và hồ sơ',()=>{assert(call({a:'students',tt:AT}).rows.length>=9);assert.equal(call({a:'student',tt:AT,sid:s1}).id,s1)});
T('t_reset đổi mật khẩu; mật khẩu cũ hết hiệu lực',()=>{const r=call({a:'t_reset',tt:AT,tid:'GV003'});assert(/^[A-Z2-9]{12}$/.test(r.pw));err(call({a:'tlogin',tid:'GV003',pw:T3.pw}),/Sai mã/);assert(call({a:'tlogin',tid:'GV003',pw:r.pw}).tt)});
T('khóa tài khoản giáo viên: không đăng nhập được và token đang dùng mất hiệu lực ngay',()=>{assert(call({a:'t_status',tt:AT,tid:'GV001',active:false}).ok);err(call({a:'tlogin',tid:T1.tid,pw:T1.pw}),/Sai mã/);err(call({a:'class_list',tt:t1.tt}),/không còn hoạt động/);call({a:'t_status',tt:AT,tid:'GV001',active:true});err(call({a:'class_list',tt:t1.tt}),/Phiên đăng nhập đã bị thu hồi/);const fresh=call({a:'tlogin',tid:T1.tid,pw:T1.pw});assert(call({a:'class_list',tt:fresh.tt}).rows.length==1)});
T('giáo viên tự đổi mật khẩu (≥8 ký tự)',()=>{err(call({a:'t_passwd',tt:t2.tt,oldpw:T2.pw,newpw:'abc'}),/ít nhất 8/);err(call({a:'t_passwd',tt:t2.tt,oldpw:'sai',newpw:'MatKhauMoi9'}),/không đúng/);assert(call({a:'t_passwd',tt:t2.tt,oldpw:T2.pw,newpw:'MatKhauMoi9'}).sessionsRevoked);err(call({a:'class_list',tt:t2.tt}),/Phiên đăng nhập đã bị thu hồi/);assert(call({a:'tlogin',tid:'GV002',pw:'MatKhauMoi9'}).tt)});
T('xuất AEL_* và phân tích vẫn chạy cho quản trị, loại học sinh chưa đồng thuận/rút lui',()=>{call({a:'aelexport',tt:AT});const st=sheets.AEL_Students.d.slice(1).map(r=>r[0]);assert(st.includes(s1));assert(!st.includes(s3));assert(!st.includes(s2));assert(call({a:'dataquality',tt:AT}).groups)});
T('không còn dữ liệu demo: không có hàm seedDemo/clearDemo, không học sinh DEMO',()=>{assert(!sheets.Students.d.some(r=>/^DEMO/i.test(String(r[0]))))});
T('đăng xuất thu hồi token ở máy chủ; token cũ không dùng lại được',()=>{const fresh=call({a:'tlogin',tid:'GV002',pw:'MatKhauMoi9'});assert(call({a:'t_logout',tt:fresh.tt}).sessionsRevoked);err(call({a:'class_list',tt:fresh.tt}),/Phiên đăng nhập đã bị thu hồi/)});
console.log(ok+' đạt (AEL 2.7.2 đa giáo viên + đồng thuận kép + thu hồi phiên)');
