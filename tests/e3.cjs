const http=require('http'),fs=require('fs'),path=require('path');
const mk=require('./gas-mock.cjs');const S=mk(process.argv[2]);const {call,X,state}=S;state.props.MIN_SECS_PER_ITEM='0';
call({a:'addstu',key:'tk',text:'S1,11B10,TN1'});
const MT={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((rq,rs)=>{
 if(rq.url.startsWith('/exec')){rs.setHeader('Access-Control-Allow-Origin','*');if(rq.method=='POST'){let b='';rq.on('data',c=>b+=c);rq.on('end',()=>rs.end(X.doPost({postData:{contents:b}}).getContentText()))}else rs.end(X.doGet().getContentText());return}
 if(rq.url.startsWith('/cdn/')){const m={'jszip.min.js':'jszip/dist/jszip.min.js','pdf.min.js':'pdfjs-dist/build/pdf.min.js','pdf.worker.min.js':'pdfjs-dist/build/pdf.worker.min.js'}[rq.url.slice(5)];rs.setHeader('Content-Type','text/javascript');return rs.end(fs.readFileSync(path.join(__dirname,'node_modules',m)))}
 let p=path.join(__dirname,'site',rq.url.split('?')[0]=='/'?'index.html':decodeURIComponent(rq.url.split('?')[0]));if(!fs.existsSync(p)){rs.statusCode=404;return rs.end('nf')}
 rs.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');rs.end(fs.readFileSync(p))}).listen(8765);

(async()=>{await new Promise(r=>setTimeout(r,300));const {chromium}=require('playwright');const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1100,height:900}});
 const pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()=='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});pg.on('dialog',d=>d.accept('Đã đối chiếu dữ liệu gốc'));
 const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)process.exitCode=1};const B='http://localhost:8765/';
 const u=call({a:'login',id:'S1',cls:'11B10',pin:'4321'});const A=o=>call(Object.assign({id:u.id,t:u.t},o));
 const it=A({a:'next',mode:'place'}).items;const a={};it.forEach(x=>{const q=X.IDX[x.i];a[x.i]=q.t=='mcq'||q.t=='lmcq'?q.c:(q.a||q.ref||[])});A({a:'submit',ans:a});
 await ctx.addInitScript(s=>localStorage.setItem('u',s),JSON.stringify({id:u.id,cls:u.cls,grp:u.grp,t:u.t}));
 // ---- ô viết không cho dán
 await pg.goto(B+'write.html');await pg.waitForSelector('#tx');
 const r1=await pg.evaluate(()=>{const t=document.getElementById('tx');const dt=new DataTransfer();dt.setData('text/plain','copied text from AI');const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});t.dispatchEvent(ev);return{prevented:ev.defaultPrevented,v:t.value}});
 ok(r1.prevented&&r1.v=='','dán (paste) vào ô viết bị chặn');
 await pg.focus('#tx');await pg.keyboard.press('Control+V');ok((await pg.inputValue('#tx'))=='','Ctrl+V bị chặn');
 const r2=await pg.evaluate(()=>{const t=document.getElementById('tx');const dt=new DataTransfer();dt.setData('text/plain','dragged text');const ev=new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true});t.dispatchEvent(ev);return ev.defaultPrevented&&t.value==''});ok(r2,'kéo thả văn bản vào ô bị chặn');
 const r3=await pg.evaluate(()=>{const p=document.querySelector('main p');const ev=new ClipboardEvent('copy',{bubbles:true,cancelable:true});p.dispatchEvent(ev);return ev.defaultPrevented});ok(r3,'sao chép nội dung đề bị chặn');
 ok(await pg.evaluate(()=>getComputedStyle(document.querySelector('main p')).userSelect=='none'),'văn bản đề không chọn được');
 await pg.type('#tx','I get up at six every day. I have breakfast with my family and then I go to school by bike. In the morning I study maths, literature and English. In the afternoon I do my homework and help my mother cook dinner. After dinner I read a book or watch a short film. I usually go to bed at ten because I want to be healthy and ready for the next day at school.',{delay:5});ok((await pg.inputValue('#tx')).length>40,'gõ tay vẫn bình thường');
 ok(await pg.evaluate(()=>document.getElementById('tx').getAttribute('spellcheck')=='false'&&document.getElementById('tx').getAttribute('data-gramm')=='false'),'tắt gợi ý chính tả/Grammarly ở ô viết');
 await pg.click('#go');await pg.waitForSelector('.rec');ok(true,'nộp bài viết');
 await pg.waitForTimeout(4600);
 const g=S.sheets['Events'].d.filter(r=>r[4]=='guard'&&r[1]=='S1');ok(g.length>=2&&g.some(r=>r[7]=='paste')&&g.some(r=>r[7]=='copy'),'máy chủ nhận số lần dán/sao chép: '+g.map(r=>r[7]+'×'+r[6]).join(','));
 ok(!S.sheets['Events'].d.some(r=>String(r[7]).includes('copied text')||String(r[7]).includes('dragged')),'không gửi nội dung đã dán');
 ok(S.sheets['Events'].d.some(r=>r[4]=='wtime'&&r[1]=='S1'),'ghi thời gian gõ bài viết');
 // ---- AI Coach: ô chat không cho dán
 await pg.goto(B+'coach.html');await pg.waitForSelector('#in');const r4=await pg.evaluate(()=>{const t=document.getElementById('in');const dt=new DataTransfer();dt.setData('text/plain','x');const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});t.dispatchEvent(ev);return ev.defaultPrevented&&t.value==''});ok(r4,'ô chat AI Coach không cho dán');
 // ---- thẻ Giáo viên AI nhắc học sinh
 await pg.goto(B+'index.html');await pg.waitForSelector('#tt:not([hidden])',{timeout:6000});ok(/không cho dán/.test(await pg.textContent('#tm')),'thẻ "Giáo viên AI nhắc bạn" hiện lời nhắc');await pg.screenshot({path:'d24_student.png',fullPage:true});
 // ---- giáo viên: tab Giáo viên AI
 await pg.evaluate(()=>localStorage.clear());await pg.goto(B+'teacher.html');await pg.fill('#k','tk');await pg.click('text=Xem số liệu');await pg.waitForSelector('#tabs button');await pg.click('#tb8');await pg.waitForSelector('#at tr:nth-child(2)');
 ok(/S1/.test(await pg.textContent('#at')),'tab Giáo viên AI liệt kê học sinh S1');await pg.click('#at tr:nth-child(2)');await pg.waitForSelector('#ax:not(:empty)');ok(/chưa kết luận/.test(await pg.textContent('#ax')),'tóm tắt theo quy tắc, không kết luận gian lận');await pg.screenshot({path:'d24_aiteacher.png',fullPage:true});
 // ---- nhật ký
 state.props.DIARY_KEY='nk';await pg.goto(B+'nhatky.html');await pg.fill('#dk','nk');await pg.click('text=Mở nhật ký');await pg.waitForSelector('#app:not([hidden])');
 await pg.fill('#au','HS A');await pg.fill('#ro','Thiết kế phiếu khảo sát');await pg.fill('#ct','Thiết kế phiếu khảo sát khả dụng SUS bản tiếng Việt cho lớp 11.');await pg.fill('#me','Thảo luận nhóm; Google Forms');await pg.fill('#rs','Bản nháp 10 câu');await pg.fill('#ev','anh-01.png');await pg.click('text=Ghi vào nhật ký');
 await pg.waitForSelector('#tb tr:nth-child(2)');ok(/Thiết kế phiếu khảo sát/.test(await pg.textContent('#tb'))&&/hợp lệ/.test(await pg.textContent('#vf')),'ghi mục nhật ký và chuỗi băm hợp lệ');
 await pg.fill('#tk','tk');await pg.click('text=Mở nhật ký');await pg.waitForSelector('#mo button');await pg.click('#mo button');await pg.waitForSelector('#mo .ok');ok(true,'giáo viên xác nhận tháng');await pg.screenshot({path:'d24_diary.png',fullPage:true});
 ok(errs.length==0,'không lỗi console: '+errs.join(' | '));
 await br.close();srv.close();process.exit(process.exitCode||0)})();
