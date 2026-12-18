/* Trình hiển thị các dạng bài: mcq, lmcq, cloze, order, match, dict, speak.
   Kéo thả bằng chuột (HTML5) và bấm-để-điền (dùng được trên điện thoại, bàn phím). */
const Items=(()=>{
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
function audioBar(text,max){const w=el('p','');let n=0;const b1=el('button','g','🔊 Nghe'),b2=el('button','g','🐢 Nghe chậm'),inf=el('small','','');
 const go=slow=>{if(max&&n>=max){return}n++;say(text,slow);upd()};const upd=()=>{if(max){inf.textContent=' Còn '+Math.max(0,max-n)+' lượt nghe';if(n>=max){b1.disabled=b2.disabled=true}}};
 b1.onclick=()=>go(false);b2.onclick=()=>go(true);w.append(b1,b2,inf);upd();return w}
/* ----- động cơ ô trống + ngân hàng từ ----- */
function slotEngine(host,slotsHtml,bank,onChange,opt){opt=opt||{};
 const S=slotsHtml.map(()=>null),chips=bank.map((t,i)=>({i,t,at:-1}));let drag=null;
 const bankEl=el('div','bank'),slotEls=[];let init=true;
 const render=()=>{bankEl.innerHTML='';chips.forEach(c=>{if(c.at<0)bankEl.append(mk(c))});slotEls.forEach((se,k)=>{se.innerHTML='';const c=S[k]!=null?chips[S[k]]:null;se.className='slot'+(c?' full':'');if(c)se.append(mk(c))});if(opt.empty)bankEl.classList.toggle('done',!bankEl.children.length);if(!init&&onChange)onChange()};
 const mk=c=>{const b=el('span','chip',esc(c.t));b.draggable=true;b.tabIndex=0;b.setAttribute('role','button');
  b.ondragstart=e=>{drag=c;e.dataTransfer.setData('text/plain',c.t);e.dataTransfer.effectAllowed='move'};
  const tap=()=>{if(c.at>=0){S[c.at]=null;c.at=-1}else{const k=S.indexOf(null);if(k<0)return;S[k]=c.i;c.at=k}render()};
  b.onclick=tap;b.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();tap()}};return b};
 const put=(c,k)=>{if(!c)return;if(S[k]!=null){chips[S[k]].at=-1}if(c.at>=0)S[c.at]=null;S[k]=c.i;c.at=k;render()};
 slotsHtml.forEach((h,k)=>{const se=el('span','slot');se.ondragover=e=>{e.preventDefault();se.classList.add('over')};se.ondragleave=()=>se.classList.remove('over');se.ondrop=e=>{e.preventDefault();se.classList.remove('over');put(drag,k);drag=null};slotEls.push(se)});
 bankEl.ondragover=e=>e.preventDefault();bankEl.ondrop=e=>{e.preventDefault();if(drag&&drag.at>=0){S[drag.at]=null;drag.at=-1;render()}drag=null};
 render();init=false;
 return{bankEl,slotEls,get:()=>S.map(i=>i==null?'':chips[i].t),full:()=>S.every(i=>i!=null),S}}
/* ----- từng dạng ----- */
function mcq(x,host,st,o){const lm=x.t=='lmcq';host.append(el('p','q',esc(x.q)));if(lm||x.s=='l')host.append(audioBar(x.u,o.maxPlays));
 const box=el('div','');x.o.forEach((t,j)=>{const b=el('button','g opt',esc(t));b.onclick=()=>{st.v=j;[...box.children].forEach((c,k)=>c.classList.toggle('sel',k==j));o.change&&o.change()};box.append(b)});host.append(box)}
function cloze(x,host,st,o){host.append(el('p','note','Kéo từ xuống chỗ trống (hoặc bấm vào từ để điền).'));if(x.q)host.append(el('p','',esc(x.q)));
 const para=el('p','para');const eng=slotEngine(host,x.parts.slice(1).map(()=>''),x.bank,()=>o.change&&o.change());
 x.parts.forEach((p,k)=>{para.append(document.createTextNode(p));if(k<x.n)para.append(eng.slotEls[k])});host.append(para,eng.bankEl);
 st.get=()=>eng.get();st.ready=()=>eng.full()}
function order(x,host,st,o){host.append(el('p','note','Kéo các từ vào khung để ghép thành câu đúng (hoặc bấm vào từng từ theo thứ tự).'));if(x.q)host.append(el('p','','Nghĩa: <i>'+esc(x.q)+'</i>'));
 const row=el('div','answer');const eng=slotEngine(host,x.bank.map(()=>''),x.bank,()=>o.change&&o.change());eng.slotEls.forEach(s=>row.append(s));host.append(row,eng.bankEl);
 st.get=()=>eng.get();st.ready=()=>eng.full()}
function match(x,host,st,o){host.append(el('p','note','Ghép mỗi vế bên trái với vế phải đúng (kéo thả hoặc bấm).'));
 const t=el('div','mt');const eng=slotEngine(host,x.left,x.bank,()=>o.change&&o.change());x.left.forEach((l,k)=>{const r=el('div','mrow');r.append(el('span','ml',esc(l)),eng.slotEls[k]);t.append(r)});host.append(t,eng.bankEl);
 st.get=()=>eng.get();st.ready=()=>eng.full()}
function dict(x,host,st,o){host.append(el('p','',esc(x.q)),audioBar(x.u,o.maxPlays));const i=el('input');i.type='text';i.placeholder='Gõ câu bạn nghe được';i.autocomplete='off';i.spellcheck=false;i.oninput=()=>{st.v=i.value;o.change&&o.change()};host.append(i);st.get=()=>st.v||'';st.ready=()=>(st.v||'').trim().length>0}
function speak(x,host,st,o){host.append(el('p','',esc(x.q)),el('p','ref','<b>'+esc(x.ref)+'</b>'));
 const p=el('p','');const b0=el('button','g','🔊 Nghe mẫu');b0.onclick=()=>say(x.ref);const b1=el('button','','🎙 Bấm và nói'),inf=el('p','note',''),tr=el('p','tr','');p.append(b0,b1);host.append(p,tr,inf);
 let tries=0,t0=0,rec=null;st.v='';st.talk=0;
 b1.onclick=()=>{if(rec){try{rec.stop()}catch(e){}return}if(tries>=3)return;tries++;t0=Date.now();b1.textContent='⏹ Đang nghe… bấm để dừng';tr.textContent='';
  rec=listen(r=>{if(r.err)inf.innerHTML='<span class="bad">'+esc(r.err)+'</span>';if(r.text){tr.innerHTML='Hệ thống nghe được: <b>'+esc(r.text)+'</b>';st.v=r.text}
   if(r.end){st.talk+=Math.round((Date.now()-t0)/1000);rec=null;b1.textContent=tries>=3?'Đã hết 3 lượt':'🎙 Nói lại';b1.disabled=tries>=3;inf.innerHTML=(inf.innerHTML.indexOf('bad')>0?inf.innerHTML:'Lượt '+tries+'/3. Có thể nói lại, hệ thống lấy lượt gần nhất.');o.change&&o.change()}});if(!rec){rec=null;b1.textContent='🎙 Bấm và nói'}};
 st.get=()=>st.v||'';st.ready=()=>!!(st.v||'').trim()}

function videoMcq(x,host,st,o){const v=el('video','video-question');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=x.video;v.style.width='100%';v.style.maxHeight='360px';host.append(v,el('p','q',esc(x.q)));const box=el('div','');x.o.forEach((t,j)=>{const b=el('button','g opt',esc(t));b.onclick=()=>{st.v=j;[...box.children].forEach((c,k)=>c.classList.toggle('sel',k==j));o.change&&o.change()};box.append(b)});host.append(box)}
function categorize(x,host,st,o){host.append(el('p','q',esc(x.q)));const wrap=el('div','');const sels=[];x.entries.forEach((entry,i)=>{const row=el('label','cat-row');row.append(el('span','',esc(entry)));const sel=el('select','');sel.append(new Option('Chọn nhóm…',''));x.categories.forEach(c=>sel.append(new Option(c,c)));sel.onchange=()=>{st.v=sels.map(s=>s.value);o.change&&o.change()};sels.push(sel);row.append(sel);wrap.append(row)});host.append(wrap);st.get=()=>sels.map(s=>s.value);st.ready=()=>sels.every(s=>!!s.value)}
function errorFix(x,host,st,o){host.append(el('p','q',esc(x.q)),el('p','note','Câu cần sửa: '+esc(x.wrong)));const i=el('input');i.type='text';i.placeholder='Viết lại câu đúng bằng tiếng Anh';i.maxLength=250;i.oninput=()=>{st.v=i.value;o.change&&o.change()};host.append(i);st.get=()=>st.v||'';st.ready=()=>(st.v||'').trim().length>0}
function dialogueGap(x,host,st,o){const para=el('p','para');const m=x.dialogue.match(/\[\[(.+?)\]\]/);const before=x.dialogue.split(/\[\[.+?\]\]/);para.append(document.createTextNode(before[0]||''));const i=el('input');i.type='text';i.placeholder='Your reply';i.style.maxWidth='220px';i.oninput=()=>{st.v=i.value;o.change&&o.change()};para.append(i,document.createTextNode(before.slice(1).join('')||''));host.append(el('p','note','Hoàn thành lượt lời còn thiếu.'),para);st.get=()=>st.v||'';st.ready=()=>(st.v||'').trim().length>0}

const R={mcq,lmcq:mcq,video_mcq:videoMcq,categorize,error_fix:errorFix,dialogue_gap:dialogueGap,cloze,order,match,dict,speak};
function render(x,host,o){o=o||{};const st={v:null,get(){return this.v},ready(){return this.v!=null}};host.innerHTML='';(R[x.t]||mcq)(x,host,st,o);return st}
/* ----- kết quả sau khi chấm ----- */
function result(x,z){const ok=z.ok,h=[];h.push('<div class="res '+(ok?'r-ok':'r-bad')+'"><b>'+(ok?'✓ Đúng':'✗ Chưa đúng')+'</b>'+(x.t!='mcq'&&x.t!='lmcq'?' ('+z.sc+'%)':''));
 if(x.t=='mcq'||x.t=='lmcq'||x.t=='video_mcq'){h.push(' <span>'+esc(x.q)+'</span>'+(ok?'':'<br>Đáp án: <b>'+esc(x.o[z.c])+'</b>')+(x.t=='lmcq'&&!ok&&x.u?'<br><small>Nội dung nghe: '+esc(x.u)+'</small>':''))}
 else if(x.t=='categorize'){h.push('<br>'+x.entries.map((e,k)=>esc(e)+' → <b>'+esc(z.c[k])+'</b>').join('<br>'))}
 else if(x.t=='error_fix'||x.t=='dialogue_gap'){h.push('<br>Đáp án: <b>'+esc(z.c)+'</b>')}
 else if(x.t=='cloze'){h.push('<br>Đáp án: <b>'+z.c.map(esc).join(' · ')+'</b>')}
 else if(x.t=='order'){h.push('<br>Câu đúng: <b>'+esc(z.c)+'</b>')}
 else if(x.t=='match'){h.push('<br>'+x.left.map((l,k)=>esc(l)+' = <b>'+esc(z.c[k])+'</b>').join('<br>'))}
 else{h.push('<br>'+(z.d||[]).map(w=>'<span class="'+(w.ok?'w-ok':'w-bad')+'">'+esc(w.w)+'</span>').join(' ')+'<br><small>Mẫu: '+esc(z.c)+'</small>')}
 if(z.exp)h.push('<br><small>💡 '+esc(z.exp)+'</small>');h.push('</div>');return h.join('')}
return{render,result}})();
