const mk=require('./gas-mock.cjs'),assert=require('assert');
const S=mk(process.argv[2]),{call,X,state,sheets,sb,addRows}=S;let pass=0;
function test(name,fn){try{fn();pass++;console.log('✓ '+name)}catch(e){console.error('✗ '+name+' — '+e.message);process.exitCode=1}}
const header='BÀI TẬP: AEL 2.5\nLevel: 1\n';
test('parse dạng phân loại',()=>{const r=X.parseExercises(header+'#1 [PHÂN LOẠI]\nCâu hỏi: Put each word in the correct group.\nPhân loại: Food, Animals\nMục: apple | Food\ndog | Animals\nbanana | Food\ncat | Animals');assert.equal(r.items.length,1);assert.equal(r.items[0].t,'categorize');assert.equal(r.errors.length,0)});
test('parse dạng sửa lỗi',()=>{const r=X.parseExercises(header+'#1 [SỬA LỖI]\nCâu hỏi: Correct the sentence.\nCâu sai: She go to school every day.\nCâu đúng: She goes to school every day.');assert.equal(r.items[0].t,'error_fix');assert.equal(r.errors.length,0)});
test('parse dạng hoàn thành hội thoại',()=>{const r=X.parseExercises(header+'#1 [HOÀN THÀNH HỘI THOẠI]\nHội thoại: A: Hello! B: [[Nice to meet you]].\nCho trống: Nice to meet you');assert.equal(r.items[0].t,'dialogue_gap');assert.equal(r.errors.length,0)});
test('parse video comprehension HTTPS',()=>{const r=X.parseExercises(header+'#1 [VIDEO TRẮC NGHIỆM]\nVideo: https://cdn.example.org/a.mp4\nCâu hỏi: What does the speaker order?\nA. Tea\nB. Coffee\nĐáp án: B');assert.equal(r.items[0].t,'video_mcq');assert.equal(r.errors.length,0)});
test('reject video URL không an toàn',()=>{const r=X.parseExercises(header+'#1 [VIDEO TRẮC NGHIỆM]\nVideo: javascript:alert(1)\nCâu hỏi: Q?\nA. A\nB. B\nĐáp án: A');assert(r.errors.length>0)});
test('chấm đúng phân loại và giữ đáp án server-side',()=>{const x={t:'categorize',entries:[['apple','Food'],['dog','Animals']]};const z=X.grade(x,['Food','Animals']);assert.equal(z.sc,100);assert.equal(z.ok,true)});
test('chấm câu sửa lỗi',()=>assert.equal(X.grade({t:'error_fix',correct:'She goes home.'},'She goes home.').ok,true));
test('chấm hoàn thành hội thoại',()=>assert.equal(X.grade({t:'dialogue_gap',answer:['How are you?']},'How are you?').ok,true));
test('provider adapter tạo job và kiểm tra trạng thái',()=>{
 state.props.AVATAR_API_URL='https://avatar.example/api/videos';state.props.AVATAR_API_TOKEN='test-token';
 let mode='create';sb.UrlFetchApp.fetch=(url,opt)=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify(mode==='create'?{id:'provider-1',status:'processing',status_url:'https://avatar.example/api/jobs/1'}:{id:'provider-1',status:'completed',video_url:'https://cdn.example/video.mp4',captions_url:'https://cdn.example/captions.vtt'})});
 const c=call({a:'video_create',key:'tk',title:'Cafe dialogue',batch:'BATCH1',script:'A: Hello.\nB: Welcome to our cafe.'});assert(c.job_id&&c.status==='processing');
 mode='status';const r=call({a:'video_status',key:'tk',job_id:c.job_id});assert.equal(r.status,'completed');assert.equal(r.video_url,'https://cdn.example/video.mp4');assert.equal(sheets.VideoAssets.d.length,2); // header + asset
});
test('D-ID adapter tạo talk và polling đúng endpoint',()=>{
 state.props.AVATAR_PROVIDER='did';state.props.DID_API_KEY='did-test-key';state.props.DID_SOURCE_URL='https://assets.example/avatar.jpg';state.props.DID_VOICE_ID='en-US-JennyNeural';
 const calls=[];sb.UrlFetchApp.fetch=(url,opt)=>{calls.push({url,opt});const data=url.endsWith('/talks')?{id:'tlk_abc123',status:'created'}:{id:'tlk_abc123',status:'done',result_url:'https://result.d-id.com/video.mp4'};return{getResponseCode:()=>url.endsWith('/talks')?201:200,getContentText:()=>JSON.stringify(data)}};
 const c=call({a:'video_create',key:'tk',title:'Cafe dialogue',batch:'DIDBATCH',script:'A: Hello.\nB: Welcome to our cafe.'});assert(c.job_id);assert.equal(c.status,'queued');assert.equal(calls[0].url,'https://api.d-id.com/talks');assert.equal(calls[0].opt.headers.Authorization,'Basic did-test-key');const body=JSON.parse(calls[0].opt.payload);assert.equal(body.source_url,'https://assets.example/avatar.jpg');assert.equal(body.script.provider.voice_id,'en-US-JennyNeural');assert.equal(body.script.input,'Hello.\nWelcome to our cafe.');
 const r=call({a:'video_status',key:'tk',job_id:c.job_id});assert.equal(r.status,'completed');assert.equal(r.video_url,'https://result.d-id.com/video.mp4');assert.equal(calls[1].url,'https://api.d-id.com/talks/tlk_abc123');assert.equal(sheets.VideoAssets.d.length,3);
});
test('D-ID result URL được sao lưu Drive khi cấu hình thư mục',()=>{
 state.props.AVATAR_PROVIDER='did';state.props.DID_API_KEY='did-test-key';state.props.DID_SOURCE_URL='https://assets.example/avatar.jpg';state.props.AVATAR_DRIVE_FOLDER_ID='folder-test';state.props.AVATAR_DRIVE_SHARE='DOMAIN_WITH_LINK';
 let shared=false;sb.DriveApp={Access:{DOMAIN_WITH_LINK:'DOMAIN_WITH_LINK',ANYONE_WITH_LINK:'ANYONE_WITH_LINK'},Permission:{VIEW:'VIEW'},getFolderById:id=>({createFile:blob=>({setSharing:(a,p)=>{shared=a==='DOMAIN_WITH_LINK'&&p==='VIEW'},getId:()=> 'drive-file-1'})})};
 sb.UrlFetchApp.fetch=(url,opt)=>{if(url.endsWith('/talks'))return{getResponseCode:()=>201,getContentText:()=>JSON.stringify({id:'tlk_store123',status:'created'})};if(url.endsWith('/talks/tlk_store123'))return{getResponseCode:()=>200,getContentText:()=>JSON.stringify({id:'tlk_store123',status:'done',result_url:'https://result.d-id.com/store.mp4'})};return{getResponseCode:()=>200,getBlob:()=>({setName(){return this},getBytes:()=>[1,2,3]})};};
 const c=call({a:'video_create',key:'tk',title:'Store test',batch:'DRIVEBATCH',script:'This is a sufficiently long dialogue.'});const r=call({a:'video_status',key:'tk',job_id:c.job_id});assert(shared);assert.equal(r.video_url,'https://drive.google.com/uc?export=download&id=drive-file-1');
});
test('D-ID adapter chặn URL video không HTTPS',()=>{
 state.props.AVATAR_PROVIDER='did';state.props.DID_API_KEY='did-test-key';sb.UrlFetchApp.fetch=()=>({getResponseCode:()=>201,getContentText:()=>JSON.stringify({id:'tlk_bad123',status:'done',result_url:'http://bad.example/video.mp4'})});
 const r=call({a:'video_create',key:'tk',title:'Bad video',batch:'B2',script:'A: This is a sufficiently long script.'});assert(/không phải HTTPS/.test(r.error));
});

test('Canva MP4 được gắn vào đúng bài học mà không cần API video',()=>{
 const lesson='BÀI HỌC: Canva lesson\nLevel: 1\n[HỘI THOẠI]\nA: Hello\nB: How are you?';
 const imp=call({a:'importfile',key:'tk',kind:'lesson',text:lesson,name:'canva.docx'});assert(imp.batch);
 let sharingCalls=0;sb.DriveApp={Access:{DOMAIN_WITH_LINK:'DOMAIN_WITH_LINK',ANYONE_WITH_LINK:'ANYONE_WITH_LINK'},Permission:{VIEW:'VIEW'},getFileById:id=>({getMimeType:()=> 'video/mp4',getSize:()=>1024,setSharing:()=>sharingCalls++})};
 const before=(sheets.VideoAssets.d||[]).length;const r=call({a:'video_attach',key:'tk',batch:imp.batch,title:'Canva dialogue',url:'https://drive.google.com/file/d/abcdefghijk123456789/view'});
 assert.equal(r.ok,1);assert.equal(r.sharing,'UNCHANGED');assert.equal(sharingCalls,0);assert.equal(sheets.VideoAssets.d.length,before+1);assert.equal(sheets.VideoAssets.d[sheets.VideoAssets.d.length-1][1],imp.batch);assert(/uc\?export=download/.test(r.video_url));
});
test('Canva handoff chỉ chấp nhận MP4 và Drive link hợp lệ',()=>{
 const imp=call({a:'importfile',key:'tk',kind:'lesson',text:'BÀI HỌC: Canva lesson\nLevel: 1\n[HỘI THOẠI]\nA: Hello\nB: How are you?',name:'canva.docx'});
 sb.DriveApp={getFileById:()=>({getMimeType:()=> 'application/pdf',getSize:()=>100})};
 assert(/không phải MP4/.test(call({a:'video_attach',key:'tk',batch:imp.batch,url:'https://drive.google.com/file/d/abcdefghijk123456789/view'}).error));
 assert(/Chỉ chấp nhận liên kết Google Drive/.test(call({a:'video_attach',key:'tk',batch:imp.batch,url:'https://example.com/video.mp4'}).error));
});

test('video endpoints yêu cầu mã giáo viên',()=>assert(/mã giáo viên/.test(call({a:'video_jobs'}).error)));
test('xuất dữ liệu nghiên cứu có đủ L/S/R/W và V/G; gộp điểm nhiều giám khảo',()=>{
 call({a:'addstu',key:'tk',text:'RTEST,11B10,TN1'});
 addRows('Events',[['ts','id','cls','grp','type','item','value','extra','ver'],[new Date(),'RTEST','11B10','TN1','quiz','pre',80,JSON.stringify({v:80,g:70,l:90,r:60}),'ael-2.5.3']]);
 addRows('Speaking',[['ts','rater','id','round','pron','flu','vocab','task','total','note'],[new Date(),'GK1','RTEST','pre',4,4,4,4,80,''],[new Date(),'GK2','RTEST','pre',5,4,4,5,90,'']]);
 addRows('WritingScores',[['ts','rater','id','round','task','vocab','gram','coh','total','note'],[new Date(),'GK1','RTEST','pre',4,4,4,4,80,''],[new Date(),'GK2','RTEST','pre',5,4,4,5,90,'']]);
 addRows('AI_Log',[['ts','id','grp','role','model','prompt','response','flag'],[new Date(),'RTEST','TN1','a classmate','test-model','My name is Example Student','Hello Example Student','']]);
 call({a:'aelexport',key:'tk'});
 const ar=sheets.AEL_AssessmentResults.d.slice(1).filter(r=>r[1]=='RTEST');
 const skills=ar.map(r=>r[3]).sort();assert.deepEqual(skills,['G','L','R','S','V','W']);
 const srow=ar.find(r=>r[3]=='S'),wrow=ar.find(r=>r[3]=='W');assert.equal(srow[4],85);assert.equal(wrow[4],85);assert.equal(srow[5],'GK1+GK2');
 const ai=sheets.AEL_AIInteractions.d[1];assert(!String(ai[3]).includes('Example Student'));assert(!String(ai[4]).includes('Example Student'));
});
test('xuất AI_Log dạng vận hành cũng ẩn prompt và response',()=>{
 const r=call({a:'export',key:'tk',sheet:'AI_Log'});assert(r.rows.length>=2);assert(/ĐÃ ẨN/.test(r.rows[1][5]));assert(/ĐÃ ẨN/.test(r.rows[1][6]));
});
console.log(pass+' AEL 2.5 tests passed');
