/* 화면 고르기: 자동 / 모바일 / 데스크톱 (대표 상시 규칙 12/18) */
(function(){
const K='vmode',vp=document.querySelector('meta[name=viewport]');let done=false;
function cloneMobile(){if(done)return;done=true;const out=[];
  for(const ss of document.styleSheets){let rs;try{rs=ss.cssRules}catch(e){continue}
    for(const r of rs){if(r.type!==4)continue;const m=/max-width:\s*(\d+)px/.exec(r.conditionText||r.media.mediaText);if(!m||+m[1]<600)continue;
      for(const c of r.cssRules){if(!c.selectorText)continue;out.push(c.selectorText.split(',').map(s=>{s=s.trim();return /^(html|body)\b/.test(s)?s.replace(/^(html|body)/,'$1.vmob'):'body.vmob '+s}).join(',')+'{'+c.style.cssText+'}')}}}
  const st=document.createElement('style');st.id='vmobcss';st.textContent=out.join('\n')+'\nbody.vmob{max-width:440px;margin:0 auto;box-shadow:0 0 0 1px #e5e8eb,0 10px 40px rgba(0,0,0,.12);min-height:100vh}html.vmobh{background:#d9dde2}';document.head.appendChild(st)}
function apply(v){document.body.classList.toggle('vmob',v==='m');document.documentElement.classList.toggle('vmobh',v==='m');
  if(v==='m')cloneMobile();vp.setAttribute('content',v==='d'?'width=1280':'width=device-width,initial-scale=1');
  document.querySelectorAll('#vmsw button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));window.dispatchEvent(new Event('resize'))}
function init(){const h=document.querySelector('header.eh');if(!h)return;const d=document.createElement('div');d.id='vmsw';d.title='화면 모양 고르기';
  d.innerHTML='<button data-v="a">자동</button><button data-v="m">📱 모바일</button><button data-v="d">🖥 데스크톱</button>';h.appendChild(d);
  d.onclick=e=>{const b=e.target.closest('button');if(!b)return;localStorage.setItem(K,b.dataset.v);apply(b.dataset.v)};
  setTimeout(()=>apply(localStorage.getItem(K)||'a'),50)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
