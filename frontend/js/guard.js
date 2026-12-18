/* AEL Research – Rào chắn dán/kéo thả + ghi nhận hành vi làm bài.
   Chỉ ĐẾM số lần, không gửi nội dung. Đây là biện pháp răn đe và tạo bằng chứng, không thể chặn tuyệt đối
   (học sinh vẫn có thể chụp màn hình hoặc tự gõ lại); giáo viên đối chiếu thêm bằng Giáo viên AI và quan sát trực tiếp. */
(function(){
 const SEL='textarea,input[type=text],input[type=search],input:not([type])';
 const isF=t=>t&&t.matches&&t.matches(SEL);
 const ctx=(()=>{const n=location.pathname.replace(/.*\//,'').replace('.html','');return({write:'write',coach:'coach',quiz:'quiz',learn:'learn',lesson:'lesson'})[n]||'other'})();
 let K={},timer=0,toastEl=0;
 function toast(m){if(!toastEl){toastEl=document.createElement('div');toastEl.setAttribute('role','status');toastEl.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#173b67;color:#fff;padding:10px 16px;border-radius:10px;z-index:99;font-size:14px;max-width:90vw;display:none';document.body.appendChild(toastEl)}toastEl.textContent=m;toastEl.style.display='block';clearTimeout(toastEl._t);toastEl._t=setTimeout(()=>toastEl.style.display='none',3500)}
 function count(k){K[k]=(K[k]||0)+1;if(!timer)timer=setTimeout(flush,4000)}
 function flush(){timer=0;const g=K;K={};if(!Object.keys(g).length)return;try{if(typeof me=='function'&&me())api({a:'guard',ctx:ctx,g:g})}catch(e){}}
 const NOPASTE='Ô này không cho dán. Hãy tự gõ câu trả lời của bạn nhé.';
 document.addEventListener('paste',e=>{if(isF(e.target)){e.preventDefault();count('paste');toast(NOPASTE)}},true);
 document.addEventListener('drop',e=>{if(isF(e.target)){e.preventDefault();count('drop');toast(NOPASTE)}},true);
 document.addEventListener('dragover',e=>{if(isF(e.target))e.preventDefault()},true);
 document.addEventListener('beforeinput',e=>{if(isF(e.target)&&/^insertFrom(Paste|PasteAsQuotation|Drop|Yank)$/.test(e.inputType||'')){e.preventDefault();count('paste');toast(NOPASTE)}},true);
 document.addEventListener('keydown',e=>{if(isF(e.target)&&(((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()=='v')||(e.shiftKey&&e.key=='Insert'))){e.preventDefault();count('paste');toast(NOPASTE)}},true);
 document.addEventListener('copy',e=>{if(!isF(e.target)){e.preventDefault();count('copy')}},true);
 const len=new WeakMap();
 document.addEventListener('input',e=>{const t=e.target;if(!isF(t))return;const n=t.value.length,p=len.get(t)||0;len.set(t,n);if(n-p>25&&e.inputType!='insertCompositionText'&&!/^delete/.test(e.inputType||''))count('burst')},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)count('blur')});
 addEventListener('pagehide',()=>{if(!Object.keys(K).length)return;try{const u=me();if(u&&navigator.sendBeacon)navigator.sendBeacon(API,new Blob([JSON.stringify({a:'guard',ctx:ctx,g:K,id:u.id,t:u.t})],{type:'text/plain;charset=utf-8'}))}catch(e){}});
 document.addEventListener('DOMContentLoaded',()=>{document.body.classList.add('guard');
  const mark=()=>document.querySelectorAll(SEL).forEach(i=>{i.setAttribute('autocomplete','off');i.setAttribute('autocorrect','off');i.setAttribute('autocapitalize','off');i.setAttribute('spellcheck','false');i.setAttribute('data-gramm','false');i.setAttribute('data-enable-grammarly','false')});
  mark();new MutationObserver(mark).observe(document.body,{childList:true,subtree:true})});
})();
