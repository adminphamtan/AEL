// E2E AEL 2.8.0 trang giáo viên: quản trị tạo giáo viên → giáo viên tạo lớp, mã học sinh, đồng thuận, PIN → học sinh vào học → giáo viên theo dõi
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const mk=require('./gas-mock.cjs');const S=mk(process.argv[2]);const {X,state,sheets}=S;state.props.REQUIRE_ROSTER='1';state.props.ADMIN_KEY='adm-secret';
const root=path.join(__dirname,'..','frontend'),MT={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const srv=http.createServer((rq,rs)=>{
 if(rq.url.startsWith('/exec')){rs.setHeader('Access-Control-Allow-Origin','*');if(rq.method=='POST'){let b='';rq.on('data',c=>b+=c);rq.on('end',()=>rs.end(X.doPost({postData:{contents:b}}).getContentText()))}else rs.end(X.doGet().getContentText());return}
 const p=path.join(root,rq.url.split('?')[0]=='/'?'index.html':decodeURIComponent(rq.url.split('?')[0]));if(!fs.existsSync(p)){rs.statusCode=404;return rs.end('nf')}
 rs.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');
 let body=fs.readFileSync(p);if(p.endsWith('config.js'))body='window.AEL_CONFIG={API_URL:"http://localhost:8768/exec"};';rs.end(body)}).listen(8768);
let ok=0;const T=(n,c)=>{if(c){ok++;console.log('✓',n)}else{console.log('✗',n);process.exitCode=1}};
(async()=>{const {chromium}=require('playwright');const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1200,height:1000}});const pg=await ctx.newPage(),errs=[];
 pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()=='error')errs.push('CONSOLE '+m.text())});
 pg.on('dialog',d=>d.accept(d.type()=='prompt'?(/Số phiếu/.test(d.message())?'IVd-01':'ok'):undefined));

 const B='http://localhost:8768/';const SS=process.env.SHOTS||'';
 await pg.goto(B+'staff.html');
 await pg.fill('#tid','ADMIN');await pg.fill('#pw','adm-secret');await pg.click('#lg button');await pg.waitForSelector('#tb-gv');await pg.click('#tb-gv');
 await pg.fill('#gn','Cô Lan');await pg.click('text=Tạo mã và mật khẩu');await pg.waitForSelector('.pw');
 const tpw=(await pg.textContent('#gout .pw')).trim(),tid=(await pg.textContent('#gout b')).trim();
 await pg.click('text=Đăng xuất');await pg.waitForSelector('#tid');await pg.fill('#tid',tid);await pg.fill('#pw',tpw);await pg.click('#lg button');await pg.waitForSelector('.hcard');
 T('trang chủ giáo viên có 4 thẻ',(await pg.$$('.hcard')).length==4);
 const ht=await pg.textContent('#view');T('4 thẻ đúng tên',['Tổng quan','Lớp học','Studio học liệu','Nghiên cứu'].every(x=>ht.includes(x)));
 if(SS)await pg.screenshot({path:SS+'/home.png'});
 await pg.click('#tb-lop');await pg.waitForSelector('#cn');await pg.fill('#cn','10 Anh 1');await pg.selectOption('#cGrade',{index:1});await pg.click('button:has-text("Tạo lớp")');await pg.waitForSelector('text=Mở lớp');
 const cid=await pg.evaluate(async()=>{const r=await sapi({a:'class_list'});return r.rows[r.rows.length-1].cid||r.rows[r.rows.length-1][0]});T('tạo lớp '+cid,!!cid);
 const call=o=>JSON.parse(X.doPost({postData:{contents:JSON.stringify(o)}}).getContentText());
 const AD=call({a:'tlogin',tid:'ADMIN',pw:'adm-secret'}).tt;call({a:'class_setgroup',tt:AD,cid,grp:'DC'});
 const seed=await pg.evaluate(async c=>{const g=await sapi({a:'stu_gen',cid:c,n:2});const ids=g.rows.map(r=>r.id);await sapi({a:'consent',kind:'parent',ids:ids.join(','),value:'Y',form:'PH'});await sapi({a:'consent',kind:'student',ids:ids.join(','),value:'Y',form:'HS'});const p=await sapi({a:'issuepin',ids:ids.join(',')});return {ids,pins:p.rows}},cid);
 T('tạo mã + đồng thuận + PIN qua giao diện API',seed.ids.length==2);
 await pg.evaluate(c=>go('lop').then(()=>openCls&&openCls(c)),cid).catch(()=>{});
 await pg.evaluate(id=>stu(CURC||'',id),seed.ids[0]).catch(()=>{});
 await pg.click('#tb-ov');await pg.waitForSelector('.stat');T('Tổng quan có thẻ số liệu',(await pg.$$('.stat>div')).length>=3);
 if(SS)await pg.screenshot({path:SS+'/overview.png'});
 await pg.click('#tb-hl');await pg.waitForSelector('#hf');
 await pg.setInputFiles('#hf',path.join(__dirname,'data','mau-bai-tap.txt'));
 await pg.waitForSelector('#previewBox .note',{timeout:8000});
 const pv=await pg.textContent('#previewBox');T('tải tệp bài tập và xem trước (có đếm dạng câu hỏi)',/Trắc nghiệm|Điền khuyết/.test(pv)&&/Không phát hiện lỗi/.test(pv));
 if(SS)await pg.screenshot({path:SS+'/studio.png'});
 await pg.evaluate(async([c,id])=>{await openStu(c,id)},[cid,seed.ids[0]]);await pg.waitForSelector('#nt');
 T('lớp ĐC: không được gửi nhận xét cho học sinh',await pg.$eval('#nv',e=>e.disabled));
 await pg.fill('#nt','Ghi chú nội bộ cho nghiên cứu');await pg.click('button:has-text("Lưu")');await pg.waitForSelector('text=Ghi chú nội bộ cho nghiên cứu');T('lưu ghi chú nội bộ cho lớp ĐC',true);
 const sg=call({a:'class_setgroup',tt:AD,cid,grp:'TN1'});T('quản trị đổi lớp sang TN1 '+(sg.error||''),!sg.error);
 await pg.evaluate(async([c,id])=>{await openStu(c,id)},[cid,seed.ids[0]]);await pg.waitForSelector('#nt');
 await pg.fill('#nt','Cần luyện nghe thêm, tiến bộ phần từ vựng');await pg.check('#nv');await pg.click('button:has-text("Lưu")');await pg.waitForSelector('text=nhận xét gửi học sinh');
 T('lưu nhận xét hiển thị cho học sinh (TN1)',true);
 const pr=seed.pins.find(r=>(r.id||r[0])==seed.ids[0]);const pin=String(pr.pin||pr[1]||'');
 const stok=call({a:'login',id:seed.ids[0],pin}).t;for(const st of ['welcome','discover','journey'])call({a:'orientationSave',id:seed.ids[0],t:stok,step:st,status:'done'});call({a:'orientationSave',id:seed.ids[0],t:stok,step:'challenge',status:'skipped'});call({a:'orientationSave',id:seed.ids[0],t:stok,step:'complete',status:'done'});
 const sp=await ctx.newPage();sp.on('pageerror',e=>errs.push('STUDENT '+e.message));await sp.goto(B+'login.html');await sp.fill('#id',seed.ids[0]);await sp.fill('#pin',pin);await sp.check('#ok');await sp.click('#go');await sp.waitForTimeout(1500);
 await sp.goto(B+'index.html');await sp.waitForTimeout(1500);await sp.waitForSelector('#fb:not([hidden])',{timeout:8000});T('học sinh TN1 thấy nhận xét của giáo viên',/luyện nghe thêm/.test(await sp.textContent('#fbl')));
 T('nhận xét không lộ mã giáo viên',!/GV\\d+/.test(await sp.textContent('#fbl')));
 if(SS)await pg.screenshot({path:SS+'/student.png',fullPage:true});
 T('không lỗi console/trang',errs.length==0);if(errs.length)console.log(errs.slice(0,5));
 await br.close();srv.close();console.log(ok+' kiểm tra giao diện đạt (AEL 2.8.0)')})().catch(e=>{console.error(e);process.exit(1)});
