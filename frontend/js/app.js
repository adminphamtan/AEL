/* Dán URL Web app Apps Script (kết thúc bằng /exec) vào dòng dưới */
const API=(window.AEL_CONFIG&&window.AEL_CONFIG.API_URL)||'PASTE_APPS_SCRIPT_WEB_APP_URL';
const GL={TN1:'TN1 – Học thích ứng',TN2:'TN2 – Lộ trình cố định',DC:'ĐC – Chương trình của trường'};
const LV=['Khởi động','Nhận biết','Nghe hiểu','Giao tiếp ngắn']; // mô tả mức nội bộ của hệ thống, chưa quy đổi sang CEFR
const SK={v:'Từ vựng',g:'Ngữ pháp',l:'Nghe',s:'Nói',r:'Đọc',w:'Viết'};
const QN={pre:'Kiểm tra trước học',post:'Kiểm tra sau học',late:'Kiểm tra trễ (sau can thiệp 6 tuần)'};
const COL={TN1:'var(--c1)',TN2:'var(--c2)',DC:'var(--c3)'};
const me=()=>{try{return JSON.parse(sessionStorage.getItem('u')||'null')}catch(x){return null}};
const need=()=>{const u=me();if(!u)location.href='login.html';return u};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const f=v=>v==null?'–':v;
async function api(o){
 if(API.indexOf('PASTE')>=0)return{error:'Chưa cấu hình địa chỉ máy chủ: dòng đầu js/app.js phải là URL Web app dạng https://script.google.com/macros/s/.../exec'};
 const u=me();if(u&&!o.t){o.id=o.id||u.id;o.t=u.t}
 let t;try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),redirect:'follow'});t=await r.text()}catch(x){return{error:'Không kết nối được máy chủ (mạng hoặc URL sai).'}}
 let j;try{j=JSON.parse(t)}catch(x){return{error:/accounts\.google|signin|ServiceLogin/i.test(t)?'Web app chưa được chia sẻ cho "Bất kỳ ai" (Anyone).':'Máy chủ trả về trang HTML thay vì dữ liệu: kiểm tra URL /exec và đã triển khai Phiên bản mới.'}}
 if(j&&typeof j.error=='string'&&j.error.indexOf('Phiên đăng nhập')==0&&!/login\.html$/.test(location.pathname)){sessionStorage.removeItem('u');location.href='login.html'}
 return j}
function head(){const u=me(),h=$('h');if(h)h.innerHTML='<a href="index.html" style="text-decoration:none;color:inherit"><b>🌐 AEL Research</b> <small style="opacity:.7">Học tiếng Anh cùng AI</small></a><span>'+(u?esc(u.id)+' · '+esc(u.cls)+' · <a href="#" onclick="localStorage.removeItem(\'u\');location.href=\'login.html\'">Thoát</a>':'')+'</span>'}
document.addEventListener('DOMContentLoaded',head);
/* Biểu đồ SVG nhỏ, không dùng thư viện ngoài */
function lineChart(el,labels,series,opt){opt=opt||{};const W=640,H=220,L=36,B=26,T=10,R=10,names=Object.keys(series);let mx=0;names.forEach(n=>series[n].forEach(v=>{if(v!=null&&v>mx)mx=v}));mx=opt.max||Math.max(1,Math.ceil(mx*1.15*10)/10);
 const X=i=>L+(labels.length>1?i*(W-L-R)/(labels.length-1):(W-L-R)/2),Y=v=>T+(H-T-B)*(1-v/mx);let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(opt.title||'Biểu đồ')+'">';
 for(let k=0;k<=4;k++){const v=mx*k/4,y=Y(v);s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" stroke="var(--b)"/><text x="'+(L-4)+'" y="'+(y+4)+'" text-anchor="end" font-size="11" fill="var(--m)">'+(+v.toFixed(1))+'</text>'}
 labels.forEach((l,i)=>{if(labels.length<=14||i%Math.ceil(labels.length/14)==0)s+='<text x="'+X(i)+'" y="'+(H-8)+'" text-anchor="middle" font-size="11" fill="var(--m)">'+esc(l)+'</text>'});
 names.forEach(n=>{let d='',pts='';series[n].forEach((v,i)=>{if(v==null)return;d+=(d?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pts+='<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="3" fill="'+COL[n]+'"/>'});s+='<path d="'+d+'" fill="none" stroke="'+COL[n]+'" stroke-width="2"/>'+pts});
 el.innerHTML=s+'</svg><div class="legend">'+names.map(n=>'<span><i style="background:'+COL[n]+'"></i>'+esc(GL[n]||n)+'</span>').join('')+'</div>'}
function barRows(el,rows,max){el.innerHTML=rows.map(r=>'<div class="brow"><span>'+esc(r[0])+'</span><div class="btrack"><div class="bar" style="width:'+Math.max(0,Math.min(100,(r[1]||0)/(max||100)*100))+'%;background:'+(r[2]||'var(--p)')+'"></div></div><b>'+(r[1]==null?'–':r[1])+'</b></div>').join('')}
function say(text,slow){if(!('speechSynthesis' in window)){alert('Trình duyệt này không đọc to được. Hãy dùng Chrome hoặc Edge.');return}const s=new SpeechSynthesisUtterance(text);s.lang='en-US';s.rate=slow?.65:.85;speechSynthesis.cancel();speechSynthesis.speak(s)}

/* Nhận dạng giọng nói của trình duyệt (Chrome/Edge). Âm thanh do dịch vụ của trình duyệt xử lý, hệ thống chỉ nhận lại văn bản. */
const ASR=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(cb){ // cb({text,final,err,end})
 if(!ASR){cb({err:'Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge.',end:1});return null}
 const r=new ASR();r.lang='en-US';r.interimResults=true;r.maxAlternatives=1;r.continuous=false;let last='';
 r.onresult=e=>{let t='',fin=false;for(let i=0;i<e.results.length;i++){t+=e.results[i][0].transcript+' ';if(e.results[i].isFinal)fin=true}last=t.trim();cb({text:last,final:fin})};
 r.onerror=e=>cb({err:e.error=='not-allowed'||e.error=='service-not-allowed'?'Chưa cho phép dùng micro. Hãy bấm biểu tượng khóa trên thanh địa chỉ và cho phép micro.':e.error=='no-speech'?'Không nghe thấy tiếng. Hãy nói gần micro hơn.':'Lỗi nhận dạng giọng nói ('+e.error+').',end:1});
 r.onend=()=>cb({text:last,end:1});
 try{r.start()}catch(x){cb({err:'Không bật được micro.',end:1});return null}
 return r}

/* Biểu đồ radar 4 kỹ năng (Nghe trên, Nói phải, Đọc dưới, Viết trái); giá trị 0–100 hoặc null (chưa có dữ liệu) */
function radar(el,series,opt){opt=opt||{};const ax=['l','s','r','w'],W=300,C=150,R=100;
 const pt=(i,v)=>{const a=-Math.PI/2+i*Math.PI/2,r=R*(v==null?0:v)/100;return [C+r*Math.cos(a),C+r*Math.sin(a)]};
 let g='<svg viewBox="0 0 '+W+' '+W+'" role="img" aria-label="'+esc(opt.title||'Hồ sơ năng lực 4 kỹ năng')+'" style="max-width:340px;width:100%">';
 [25,50,75,100].forEach(l=>{g+='<polygon points="'+ax.map((_,i)=>pt(i,l).join(',')).join(' ')+'" fill="none" stroke="var(--b)"/>'});
 ax.forEach((k,i)=>{const p=pt(i,100),q=pt(i,118);g+='<line x1="'+C+'" y1="'+C+'" x2="'+p[0]+'" y2="'+p[1]+'" stroke="var(--b)"/><text x="'+q[0]+'" y="'+(q[1]+4)+'" text-anchor="middle" font-size="12" fill="var(--t)">'+SK[k]+'</text>'});
 series.forEach(s=>{const pts=ax.map((k,i)=>pt(i,s.v[k])).map(p=>p.join(',')).join(' ');g+='<polygon points="'+pts+'" fill="'+s.color+'" fill-opacity=".18" stroke="'+s.color+'" stroke-width="2"/>'+ax.map((k,i)=>s.v[k]==null?'':'<circle cx="'+pt(i,s.v[k])[0]+'" cy="'+pt(i,s.v[k])[1]+'" r="3.5" fill="'+s.color+'"/>').join('')});
 el.innerHTML=g+'</svg>'+(series.length>1?'<div class="legend">'+series.map(s=>'<span><i style="background:'+s.color+'"></i>'+esc(s.name)+'</span>').join('')+'</div>':'')}
