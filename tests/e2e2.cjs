const http=require('http'),fs=require('fs'),path=require('path');
const mk=require('./gas-mock.cjs');const S=mk(process.argv[2]);const {call,X,state}=S;state.props.MIN_SECS_PER_ITEM='0';
call({a:'addstu',key:'tk',text:'S1,11B10,TN1'});
const MT={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((rq,rs)=>{
 if(rq.url.startsWith('/exec')){rs.setHeader('Access-Control-Allow-Origin','*');if(rq.method=='POST'){let b='';rq.on('data',c=>b+=c);rq.on('end',()=>rs.end(X.doPost({postData:{contents:b}}).getContentText()))}else rs.end(X.doGet().getContentText());return}
 if(rq.url.startsWith('/cdn/')){const m={'jszip.min.js':'jszip/dist/jszip.min.js','pdf.min.js':'pdfjs-dist/build/pdf.min.js','pdf.worker.min.js':'pdfjs-dist/build/pdf.worker.min.js'}[rq.url.slice(5)];rs.setHeader('Content-Type','text/javascript');return rs.end(fs.readFileSync(path.join(__dirname,'node_modules',m)))}
 let p=path.join(__dirname,'site',rq.url.split('?')[0]=='/'?'index.html':decodeURIComponent(rq.url.split('?')[0]));if(!fs.existsSync(p)){rs.statusCode=404;return rs.end('nf')}
 rs.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');rs.end(fs.readFileSync(p))}).listen(8765);
const INIT=`window.__said=[];window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{speak(u){window.__said.push(u.text)},cancel(){}},configurable:true});
window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=()=>{setTimeout(()=>{this.onresult&&this.onresult({results:[Object.assign([{transcript:window.__asr||''}],{isFinal:true})]});setTimeout(()=>this.onend&&this.onend(),30)},60)};this.stop=()=>{}};`;
(async()=>{await new Promise(r=>setTimeout(r,300));const {chromium}=require('playwright');const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1100,height:900}});
 await ctx.addInitScript(INIT);
 await ctx.route('https://cdnjs.cloudflare.com/**',r=>{const f=r.request().url().split('/').pop();r.fulfill({status:302,headers:{location:'http://localhost:8765/cdn/'+f}})});
 const pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()=='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});pg.on('dialog',d=>d.accept());
 const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)process.exitCode=1};const B='http://localhost:8765/';
 // ---- giáo viên tải tệp
 await pg.goto(B+'teacher.html');await pg.fill('#k','tk');await pg.click('text=Xem số liệu');await pg.waitForSelector('#tabs button');await pg.click('#tb6');
 const up=async(kind,file)=>{await pg.selectOption('#uk',kind);await pg.setInputFiles('#uf',path.join(__dirname,'../mvp/khkt/mau/'+file));await pg.click('text=Đọc và xem trước');await pg.waitForSelector('#up p',{timeout:15000});return pg.textContent('#up')};
 let t=await up('exercise','Mau-bai-tap.pdf');ok(/10 câu hợp lệ/.test(t)&&!/lỗi/.test(t),'PDF bài tập: xem trước 10 câu — '+t.slice(0,90));
 t=await up('exercise','Mau-bai-tap.docx');ok(/10 câu hợp lệ/.test(t),'DOCX bài tập: xem trước 10 câu');await pg.screenshot({path:'s_teacher_up.png',fullPage:true});
 await pg.click('#upgo');await pg.waitForSelector('text=Đã nhập');ok(true,'nhập bài tập');
 t=await up('lesson','Mau-bai-hoc.docx');ok(/Level 1/.test(t)&&/từ vựng: 6/.test(t),'DOCX bài học: xem trước');await pg.click('#upgo');await pg.waitForFunction(()=>/Đã nhập/.test(document.getElementById('um').textContent));
 await pg.waitForSelector('#bt tr:nth-child(3)');ok((await pg.textContent('#bt')).includes('Daily routines'),'danh sách bộ bài hiện 2 mục');
 // ---- học sinh
 await pg.evaluate(()=>localStorage.clear());await pg.goto(B+'login.html');await pg.fill('#id','s1');await pg.fill('#pin','4321');await pg.fill('#cls','11b10');await pg.check('#ok');await pg.click('#go');await pg.waitForURL('**/index.html');
 await pg.click('a.btn:has-text("Làm bài xếp Level")');
 // xếp Level: chọn đáp án cuối để ở Level thấp nhất? chọn đáp án ngẫu nhiên rồi chỉnh state ở máy chủ
 for(let i=0;i<12;i++){await pg.waitForSelector('.opt');await pg.click('.opt >> nth=0');await pg.click('#nx')}
 await pg.waitForSelector('#msg a');
 // đưa học sinh lên Level 1 bằng cách ghi trực tiếp vào bảng sự kiện là không an toàn; dùng bài xếp Level kết quả hiện có và thêm batch ở mọi Level
 const lv=+((await pg.textContent('#msg')).match(/Level: (\d)/)||[0,0])[1];console.log('  Level sau xếp:',lv);
 await pg.goto(B+'index.html');await pg.waitForFunction(()=>!/Mở sau khi/.test(document.getElementById('ls').textContent),null,{timeout:8000});const ls=await pg.textContent('#ls');console.log('  Bài học hiển thị:',ls.slice(0,80));
 ok(lv>=1?/Daily routines/.test(ls):/Chưa có bài học/.test(ls),'danh sách bài học theo Level');
 if(lv<1){console.log('  (Level 0: bỏ qua phần học bài, kiểm tra riêng bên dưới)')}
 await pg.screenshot({path:'s_index2.png',fullPage:true});
 if(lv>=1){await pg.click('#ls a');await pg.waitForTimeout(1500);await pg.waitForSelector('.vtab',{timeout:3000});ok((await pg.textContent('#b')).includes('get up'),'bài học hiển thị từ vựng');
  await pg.click('.vtab button >> nth=0');const sd=await pg.evaluate(()=>window.__said);console.log('  said',JSON.stringify(sd));ok(sd.includes('get up'),'bấm 🔊 đọc từ vựng');
  await pg.evaluate(()=>{window.__asr='I usually get up at six o clock'});await pg.click('button:has-text("Đọc theo") >> nth=0');await pg.waitForSelector('#sp0 .w-ok',{timeout:5000});ok(true,'luyện nói theo mẫu: phản hồi từng từ')}

 // ---- luyện tập theo mã bài: đủ 8 câu, mọi dạng
 const SAMPLE=require('fs').existsSync('/tmp/sample.json')?0:0;
 await pg.goto(B+'learn.html?code=B1-DR');await pg.waitForSelector('#b .para,#b .answer,#b .mt,#b input[type=text],#b .ref,#b .opt,#b .bank',{timeout:8000}).catch(async e=>{console.log('DBG2',JSON.stringify(errs),await pg.evaluate(()=>document.getElementById('b').innerHTML.slice(0,700)));throw e});await pg.waitForTimeout(300);
 const seen=new Set();let n=0,dragDone=0;
 const ANS={'is':0};
 for(;n<12;n++){
  const cls=await pg.evaluate(()=>document.querySelector('#b .para')?'cloze':document.querySelector('#b .answer')?'order':document.querySelector('#b .mt')?'match':document.querySelector('#b input[type=text]')?'dict':document.querySelector('#b .ref')?'speak':document.querySelector('#b .opt')?'mcq':'none');
  if(cls=='none')break;if(!seen.has(cls))await pg.screenshot({path:'demo_'+cls+'.png'});seen.add(cls);
  if(cls=='mcq'){await pg.click('#b .opt >> nth=1')}
  else if(cls=='cloze'){const w=await pg.locator('#b .bank .chip').allTextContents();const n0=w.length;
    // kéo thả thật cho chỗ trống đầu tiên: chip "get" nếu có
    const slots=pg.locator('#b .slot');const chip=pg.locator('#b .bank .chip',{hasText:/^get$/});
    if(await chip.count()){await chip.first().dragTo(slots.first());dragDone++}
    for(const t of ['is','brush','have','goes','likes','get']){const c=pg.locator('#b .bank .chip',{hasText:new RegExp('^'+t+'$')});if(await c.count()&&await pg.locator('#b .slot:not(.full)').count())await c.first().click()}
    while(await pg.locator('#b .slot:not(.full)').count()&&await pg.locator('#b .bank .chip').count())await pg.locator('#b .bank .chip').first().click()}
  else if(cls=='order'){while(await pg.locator('#b .bank .chip').count())await pg.locator('#b .bank .chip').first().click()}
  else if(cls=='match'){while(await pg.locator('#b .bank .chip').count())await pg.locator('#b .bank .chip').first().click()}
  else if(cls=='dict'){await pg.click('#b button:has-text("Nghe")');const sd=await pg.evaluate(()=>window.__said.slice(-1)[0]);await pg.fill('#b input[type=text]',sd||'')}
  else if(cls=='speak'){const ref=await pg.textContent('#b .ref b');await pg.evaluate(r=>{window.__asr=r},ref);await pg.click('#b button:has-text("Bấm và nói")');await pg.waitForSelector('#b button:has-text("Nói lại")')}
  await pg.click('#nx');
  if(await pg.locator('#msg a.btn').count())break;
  await pg.waitForTimeout(80)}
 await pg.waitForSelector('#msg a.btn',{timeout:8000}).catch(async e=>{console.log('DBG',n,[...seen].join(','),await pg.evaluate(()=>document.getElementById('msg').innerText+'|'+document.getElementById('b').innerText.slice(0,200)));throw e});
 const html=await pg.innerHTML('#b');console.log('  dạng đã gặp:',[...seen].join(','),'| kéo thả thật:',dragDone,'| câu:',n+1);
 ok(/Kết quả/.test(html),'kết quả sau khi làm bài tùy chỉnh');await pg.screenshot({path:'s_custom.png',fullPage:true});
 ok(seen.size>=4,'gặp ít nhất 4 dạng bài khác nhau');
 // chế độ nói + nghe
 await pg.goto(B+'learn.html?m=speak');await pg.waitForSelector('#b .ref');let sp=0;for(let i=0;i<10;i++){if(!(await pg.locator('#b .ref').count()))break;const ref=await pg.textContent('#b .ref b');await pg.evaluate(r=>{window.__asr=r},ref);await pg.click('#b button:has-text("Bấm và nói")');await pg.waitForSelector('#b button:has-text("Nói lại")');await pg.click('#nx');sp++;await pg.waitForTimeout(60)}
 await pg.waitForSelector('#msg a.btn');ok(/Kết quả: 100%/.test(await pg.textContent('#b')),'luyện nói: đọc đúng → 100% ('+sp+' câu)');
 await pg.goto(B+'learn.html?m=listen');await pg.waitForSelector('#b .opt, #b input[type=text]');ok((await pg.textContent('#pg')).includes('Nghe'),'luyện nghe: toàn câu kỹ năng Nghe');
 await pg.goto(B+'index.html');await pg.waitForSelector('#kpi');ok(/phút nói/.test(await pg.textContent('#kpi')),'dashboard HS có phút nói tiếng Anh');
 const st=call({a:'stats',key:'tk'});console.log('  talk TN1:',st.groups.TN1.talk,'spkacc',st.groups.TN1.spkacc,'lisacc',st.groups.TN1.lisacc);ok(st.groups.TN1.spkacc!=null,'stats có độ khớp luyện nói');

 // ---- 2.2: hồ sơ 4 kỹ năng, gợi ý có lý do, luyện viết, giáo viên can thiệp
 await pg.goto(B+'index.html');await pg.waitForSelector('#pf:not([hidden]) svg');ok(true,'trang học: radar hồ sơ 4 kỹ năng');
 ok(/Gợi ý hôm nay/.test(await pg.textContent('#rec')),'trang học: gợi ý kèm lý do');await pg.screenshot({path:'demo_profile.png',fullPage:true});
 await pg.goto(B+'learn.html');await pg.waitForSelector('.rec');ok(/ưu tiên/.test(await pg.textContent('.rec')),'luyện tập: banner nêu kỹ năng ưu tiên');await pg.screenshot({path:'demo_rec.png'});
 await pg.goto(B+'write.html');await pg.waitForSelector('#tx');await pg.fill('#tx','My name is Lan and I am a student. I like English because it is useful and fun for me. Every day I listen to short songs, I read simple stories and I practise speaking with my friends after school because we want to travel one day.');await pg.waitForFunction(()=>!document.getElementById('go').disabled);await pg.click('#go');await pg.waitForSelector('.rec');
 ok(/Đã lưu/.test(await pg.textContent('#msg')),'luyện viết: lưu và nhận xét hỗ trợ');await pg.screenshot({path:'demo_write.png'});
 await pg.goto(B+'teacher.html');await pg.waitForSelector('#tabs button');await pg.click('#tb7');await pg.fill('#ps','S1');await pg.click('button:has-text("Xem hồ sơ")');await pg.waitForSelector('#pv:not([hidden]) #prd svg');
 ok(/Điểm ưu tiên/.test(await pg.textContent('#prc')),'giáo viên: hồ sơ HS có bảng lý do đề xuất');await pg.fill('#plr','Demo can thiệp');await pg.click('button:has-text("Đặt Level")');await pg.waitForFunction(()=>/Đã lưu/.test(document.getElementById('pm').textContent));
 await pg.waitForFunction(()=>/Giáo viên đặt Level|level/.test(document.getElementById('pnl').textContent));ok(true,'giáo viên: đặt Level có ghi nhật ký');await pg.screenshot({path:'demo_teacher_profile.png',fullPage:true});
 await pg.click('#tb0');ok(await pg.locator('#grad svg').count()==1,'tổng quan: radar theo nhóm');await pg.screenshot({path:'demo_overview.png',fullPage:true});
 console.log(errs.length?errs.join('\n'):'  không có lỗi console');ok(!errs.length,'không lỗi trình duyệt');await br.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
