// E2E AEL 2.7.0: quy trình dữ liệu thật qua giao diện (danh sách → đồng thuận → PIN → đăng nhập → phân tích)
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const mk=require('./gas-mock.cjs');const S=mk(process.argv[2]);const {call,X,state}=S;state.props.REQUIRE_ROSTER='1';
const root=path.join(__dirname,'..','frontend'),MT={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const srv=http.createServer((rq,rs)=>{
 if(rq.url.startsWith('/exec')){rs.setHeader('Access-Control-Allow-Origin','*');if(rq.method=='POST'){let b='';rq.on('data',c=>b+=c);rq.on('end',()=>rs.end(X.doPost({postData:{contents:b}}).getContentText()))}else rs.end(X.doGet().getContentText());return}
 const p=path.join(root,rq.url.split('?')[0]=='/'?'index.html':decodeURIComponent(rq.url.split('?')[0]));if(!fs.existsSync(p)){rs.statusCode=404;return rs.end('nf')}
 rs.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');
 let body=fs.readFileSync(p);if(p.endsWith('config.js'))body='window.AEL_CONFIG={API_URL:"http://localhost:8766/exec"};';rs.end(body)}).listen(8766);
let ok=0;const T=(n,c)=>{if(c){ok++;console.log('✓',n)}else{console.log('✗',n);process.exitCode=1}};
(async()=>{const {chromium}=require('playwright');const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:1100,height:900}})).newPage(),errs=[];
 pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()=='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});pg.on('dialog',d=>d.accept());
 await pg.goto('http://localhost:8766/teacher.html');await pg.fill('#k','tk');await pg.click('text=Xem số liệu');await pg.waitForSelector('#app:not([hidden])');
 T('trang quản trị không còn mục dữ liệu minh họa',(await pg.$('#dml'))==null&&(await pg.$('#dm'))==null);
 await pg.click('#tb11');await pg.waitForSelector('#rsq table');
 T('báo chế độ nghiên cứu thật',/nghiên cứu thật/.test(await pg.textContent('#rsq')));
 await pg.fill('#rsl','RC-2026-001,11B1,TN1,Y\nRC-2026-002,11B1,TN2,Y\nRC-2026-003,11B2,DC');await pg.click('button:has-text("Thêm vào danh sách")');await pg.waitForFunction(()=>/Đã thêm 3/.test(document.getElementById('rsm').textContent));T('thêm 3 học sinh',true);
 await pg.fill('#rsc','RC-2026-003');await pg.fill('#rsf','IVd-03');await pg.click('button:has-text("Ghi nhận đồng thuận")');await pg.waitForFunction(()=>/Cập nhật 1/.test(document.getElementById('rsn').textContent));T('ghi nhận đồng thuận',true);
 await pg.click('button:has-text("Cấp PIN")');await pg.waitForSelector('#rspt table');const pins={};(await pg.$$eval('#rspt tr',r=>r.slice(1).map(x=>[x.children[0].textContent,x.children[2].textContent]))).forEach(([i,p])=>pins[i]=p);
 T('cấp 3 PIN 6 số',Object.keys(pins).length==3&&Object.values(pins).every(p=>/^\d{6}$/.test(p)));
 const lg=await br.newPage();lg.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 await lg.goto('http://localhost:8766/login.html');await lg.fill('#id','NOBODY');await lg.fill('#pin','123456');await lg.check('#ok');await lg.click('#go');await lg.waitForFunction(()=>/Lỗi/.test(document.getElementById('e').textContent));
 T('mã lạ bị từ chối trên giao diện',/chưa có trong danh sách/.test(await lg.textContent('#e')));
 await lg.fill('#id','RC-2026-001');await lg.fill('#pin',pins['RC-2026-001']);await lg.click('#go');await lg.waitForURL('**/welcome.html');T('học sinh có PIN đăng nhập được',true);
 await pg.bringToFront();await pg.click('#t11 button:has-text("Tải lại")');await pg.waitForFunction(()=>/Trong tập nghiên cứu/.test(document.getElementById('rsq').textContent));
 const q=await pg.textContent('#rsq');T('báo cáo chất lượng hiện cỡ mẫu nhỏ',/dưới 30/.test(q));
 await pg.click('button:has-text("Chạy phân tích")');await pg.waitForFunction(()=>/Hiệu ứng lớp|Lớp mỗi nhóm/.test(document.getElementById('ant').textContent));T('phân tích chạy không lỗi',true);
 await pg.fill('#rwi','RC-2026-002');await pg.fill('#rwr','Phụ huynh rút');await pg.click('button:has-text("Xác nhận rút lui")');await pg.waitForFunction(()=>/Đã ghi nhận/.test(document.getElementById('rwm').textContent));
 const r=call({a:'login',id:'RC-2026-002',cls:'11B1',pin:pins['RC-2026-002']});T('học sinh rút lui bị chặn',/dừng tham gia/.test(r.error||''));
 T('không lỗi console',errs.length==0);if(errs.length)console.log(errs.join('\n'));
 console.log(ok+' kiểm tra giao diện');await br.close();srv.close()})().catch(e=>{console.log(e);process.exit(1)});
