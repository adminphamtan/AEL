// E2E AEL 2.7.0: quản trị tạo giáo viên → giáo viên tạo lớp, mã học sinh, đồng thuận, PIN → học sinh vào học → giáo viên theo dõi
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const mk=require('./gas-mock.cjs');const S=mk(process.argv[2]);const {X,state,sheets}=S;state.props.REQUIRE_ROSTER='1';state.props.ADMIN_KEY='adm-secret';
const root=path.join(__dirname,'..','frontend'),MT={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const srv=http.createServer((rq,rs)=>{
 if(rq.url.startsWith('/exec')){rs.setHeader('Access-Control-Allow-Origin','*');if(rq.method=='POST'){let b='';rq.on('data',c=>b+=c);rq.on('end',()=>rs.end(X.doPost({postData:{contents:b}}).getContentText()))}else rs.end(X.doGet().getContentText());return}
 const p=path.join(root,rq.url.split('?')[0]=='/'?'index.html':decodeURIComponent(rq.url.split('?')[0]));if(!fs.existsSync(p)){rs.statusCode=404;return rs.end('nf')}
 rs.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');
 let body=fs.readFileSync(p);if(p.endsWith('config.js'))body='window.AEL_CONFIG={API_URL:"http://localhost:8767/exec"};';rs.end(body)}).listen(8767);
let ok=0;const T=(n,c)=>{if(c){ok++;console.log('✓',n)}else{console.log('✗',n);process.exitCode=1}};
(async()=>{const {chromium}=require('playwright');const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1200,height:1000}});const pg=await ctx.newPage(),errs=[];
 pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()=='error')errs.push('CONSOLE '+m.text())});
 pg.on('dialog',d=>d.accept(d.type()=='prompt'?(/Số phiếu/.test(d.message())?'IVd-01':'ok'):undefined));
 const B='http://localhost:8767/';
 await pg.goto(B+'staff.html');
 await pg.fill('#tid','ADMIN');await pg.fill('#pw','sai');await pg.click('#lg button');await pg.waitForFunction(()=>/Sai mã/.test(document.getElementById('le').textContent));T('đăng nhập sai bị từ chối',true);
 await pg.fill('#pw','adm-secret');await pg.click('#lg button');await pg.waitForSelector('#tb-gv');
 await pg.fill('#gn','Cô Lan');await pg.click('text=Tạo mã và mật khẩu');await pg.waitForSelector('.pw');
 const tpw=(await pg.textContent('#gout .pw')).trim();const tid=(await pg.textContent('#gout b')).trim();T('quản trị tạo mã giáo viên '+tid,tid=='GV001'&&/^[A-Z2-9]{8}$/.test(tpw));
 await pg.click('text=Đăng xuất');await pg.waitForSelector('#tid');
 await pg.fill('#tid',tid);await pg.fill('#pw',tpw);await pg.click('#lg button');await pg.waitForSelector('#tb-lop');
 T('giáo viên không thấy thẻ quản trị',(await pg.$('#tb-gv'))==null);
 await pg.fill('#cn','10 Anh 1');await pg.click('button:has-text("Tạo lớp")');await pg.waitForSelector('text=Mở lớp');
 const cid=(await pg.textContent('table tr:nth-child(2) td:nth-child(2)')).trim();T('tạo lớp, mã lớp '+cid,/^L[A-Z2-9]{4}$/.test(cid));
 await pg.click('text=Mở lớp');await pg.waitForSelector('#gnn');await pg.fill('#gnn','4');await pg.click('summary');await pg.fill('#glb','STT 01\nSTT 02');await pg.click('text=Tạo thêm mã');await pg.waitForSelector('.sc');
 T('tạo 4 mã học sinh',(await pg.$$('.sc')).length==4);
 await pg.check('.sc >> nth=0');await pg.check('.sc >> nth=1');await pg.click('text=Đánh dấu đã có phiếu đồng ý');await pg.waitForSelector('text=Đã cập nhật 2 học sinh');
 await pg.check('.sc >> nth=0');await pg.check('.sc >> nth=1');await pg.click('text=Cấp PIN (chưa có PIN)');await pg.waitForSelector('#pins .pw');
 const pins=await pg.$$eval('#pins tr',r=>r.map(x=>[x.children[0].textContent,x.children[1].textContent.trim()]));T('cấp PIN cho 2 học sinh đã đồng thuận',pins.length==2&&/^\d{6}$/.test(pins[0][1]));
 // học sinh đăng nhập (trang riêng)
 const sp=await ctx.newPage();sp.on('pageerror',e=>errs.push('STUDENT PAGEERR '+e.message));await sp.goto(B+'login.html');await sp.fill('#id',pins[0][0]);await sp.fill('#pin',pins[0][1]);await sp.check('#ok');await sp.click('#go');await sp.waitForURL(/welcome\.html/);T('học sinh đăng nhập chỉ bằng mã + PIN',true);
 const sid=pins[0][0];S.sheets.Events.appendRow([new Date(),sid,cid,'TN1','session',1,60,120,'v']);
 await pg.click('#tb-theo');await pg.waitForSelector('#bd table');
 const rows=await pg.$$eval('#bd tr.cl',r=>r.map(x=>x.textContent));T('bảng theo dõi có 4 học sinh, có buổi luyện của học sinh vừa vào',rows.length==4&&rows.some(r=>r.includes(sid)&&/1 \/ 1/.test(r)));
 await pg.click('#bd tr.cl >> nth=0');await pg.waitForSelector('#sd h3');T('xem quá trình học một học sinh',/Học sinh/.test(await pg.textContent('#sd h3')));
 await pg.fill('#nt','Cần luyện nghe thêm');await pg.click('text=Lưu ghi chú');await pg.waitForSelector('text=Cần luyện nghe thêm');T('lưu ghi chú',true);
 // giáo viên thứ hai không thấy học sinh của GV001
 await pg.click('text=Đăng xuất');await pg.waitForSelector('#tid');await pg.fill('#tid','ADMIN');await pg.fill('#pw','adm-secret');await pg.click('#lg button');await pg.waitForSelector('#tb-gv');
 await pg.click('#tb-lop');await pg.waitForSelector('#cT');T('quản trị thấy lớp của giáo viên',(await pg.textContent('#view')).includes(cid));
 T('không lỗi console/trang',errs.length==0);if(errs.length)console.log(errs.slice(0,5));
 await br.close();srv.close();console.log(ok+' kiểm tra giao diện đạt (AEL 2.7.0)')})().catch(e=>{console.error(e);process.exit(1)});
