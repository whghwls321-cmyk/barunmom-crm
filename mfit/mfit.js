/* 바른몸 공통 모바일 자동 맞춤 (mfit) — 휴대폰마다 다른 화면 폭에 알아서 맞춤.
   새 프로그램은 <link rel="stylesheet" href="…/mfit/mfit.css"><script src="…/mfit/mfit.js" defer></script> 두 줄만 넣으면 됨. */
(function(){
  if(window.__mfit)return;window.__mfit=1;
  var MIN=360; /* 이보다 좁은 폰은 360 폭으로 그린 뒤 비율대로 축소 */
  var vp=document.querySelector('meta[name=viewport]');
  function fixVp(){if(!vp)return;var c=vp.getAttribute('content')||'';var sw=Math.min(screen.width||9999,screen.height||9999);
    if(/device-width/.test(c)&&sw<MIN){vp.setAttribute('content','width='+MIN)}}
  if(vp){fixVp();new MutationObserver(fixVp).observe(vp,{attributes:true})}

  function on(){return window.innerWidth<=760||(document.body&&document.body.classList.contains('vmob'))}
  function devW(){var c=vp&&vp.getAttribute('content')||'',m=/width=(\d+)/.exec(c);if(m)return +m[1];
    var a=screen.width||innerWidth,b=screen.height||innerHeight,land=matchMedia('(orientation:landscape)').matches;var w=land?Math.max(a,b):Math.min(a,b);
    return Math.min(w,document.documentElement.clientWidth)}
  function edge(){var W=devW();var b=document.body;if(b&&b.classList.contains('vmob')){var r=b.getBoundingClientRect();return {L:r.left,R:r.right}}return {L:0,R:W}}
  function scrolls(el){for(var a=el.parentElement;a&&a!==document.body;a=a.parentElement){var o=getComputedStyle(a).overflowX;if(o==='auto'||o==='scroll'||o==='hidden')return a}return null}
  function fixed(el){for(var a=el;a&&a!==document.body;a=a.parentElement){var p=getComputedStyle(a).position;if(p==='fixed')return true}return false}
  function isLabelTable(t){var rows=t.rows;if(!rows||!rows.length||rows.length>60)return false;var ok=0;
    for(var i=0;i<rows.length;i++){var c=rows[i].cells;if(c.length>=2&&c.length<=4&&c[0].tagName==='TH'&&c[1].tagName==='TD')ok++}
    return ok>=Math.max(2,rows.length*.6)}
  var SKIP={SCRIPT:1,STYLE:1,svg:1,SVG:1,CANVAS:1,path:1,BR:1,OPTION:1};

  /* 1) 짧은 낱말(숫자+단위, 버튼 글씨)이 두 줄로 깨지면 한 줄로 두고, 안 들어가면 글씨를 조금씩 줄임 */
  function fitWords(root){
    var els=root.querySelectorAll('b,strong,span,button,a,label,h1,h2,h3,h4,th,td,div,p,em,small');
    for(var i=0;i<els.length;i++){var e=els[i];if(e.children.length>1||e.dataset.mfw)continue;
      var t=(e.textContent||'').trim();if(t.length<2||t.length>14)continue;if(e.children.length===1&&e.children[0].textContent.trim()!==t&&!/^(B|STRONG|SPAN|I|SMALL)$/.test(e.children[0].tagName))continue;
      var cs=getComputedStyle(e);if(cs.display==='none')continue;var lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3;
      var lines=cs.display==='inline'?e.getClientRects().length:Math.round(e.getBoundingClientRect().height/lh);
      if(lines<2)continue;
      var words=t.split(/\s+/).length;if(words>2)continue;     /* 문장은 그냥 둠(낱말 단위로 자연스럽게 내려감) */
      e.dataset.mfw=1;e.classList.add('mf-nw');
      var fs=parseFloat(cs.fontSize),k=1;
      if(cs.display!=='inline')while(k>0.8&&e.clientWidth&&e.scrollWidth>e.clientWidth+1){k-=0.05;e.style.fontSize=(fs*k).toFixed(1)+'px'}
    }
  }
  /* 2) 화면 밖으로 삐져나간 줄·표 찾기 → 표는 위아래로 쌓거나 그 안에서만 옆으로 밀기, 줄은 옆으로 밀기 */
  function clipOf(el){for(var a=el.parentElement;a&&a!==document.documentElement;a=a.parentElement){var o=getComputedStyle(a).overflowX;if(o!=='visible')return {a:a,o:o}}return null}
  function fitOverflow(){
    var E=edge(),all=document.body.querySelectorAll('*'),todo=[],i;
    /* 표 안에 "이름 | 값" 줄이 있는 입력표는 폭이 넘치면 위아래로 쌓기 */
    var ts=document.body.querySelectorAll('table');
    for(i=0;i<ts.length;i++){var t=ts[i];if(t.dataset.mfo)continue;var sw=t.scrollWidth,pw=Math.min(t.parentElement.clientWidth,E.R-E.L);
      if(sw>pw+4&&isLabelTable(t)){t.dataset.mfo=1;t.classList.add('mf-stack')}}
    for(i=0;i<all.length;i++){var e=all[i];if(SKIP[e.tagName]||e.closest('svg')||e.dataset.mfo)continue;var r=e.getBoundingClientRect();
      if(!r.width||r.right<=E.R+1)continue;
      var cl=clipOf(e);if(cl&&cl.a!==document.body&&cl.a!==document.documentElement){
        if(cl.o==='auto'||cl.o==='scroll')continue;              /* 이미 옆으로 밀리는 칸 */
        if(e===cl.a||getComputedStyle(cl.a).whiteSpace==='nowrap')continue;  /* 말줄임·흐르는 글씨 */
        if(r.left>=cl.a.getBoundingClientRect().right)continue}  /* 일부러 숨겨 둔 것 */
      if(fixed(e))continue;
      var c=e;while(c.parentElement&&c.parentElement!==document.body&&(!cl||c.parentElement!==cl.a)&&c.parentElement.getBoundingClientRect().right>E.R+1)c=c.parentElement;
      if(todo.indexOf(c)<0)todo.push(c)}
    var changed=0;
    todo.forEach(function(c){if(c.dataset.mfo)return;c.dataset.mfo=1;changed++;
      var cs=getComputedStyle(c);
      if(/^(INPUT|SELECT|TEXTAREA|LABEL|BUTTON|A|SPAN|B|IMG)$/.test(c.tagName)||/^inline/.test(cs.display)){var pa=c.parentElement;
        c.classList.add('mf-mw');if(pa&&pa!==document.body){pa.dataset.mfo=1;pa.classList.add('mf-ws');if(getComputedStyle(pa).display.indexOf('flex')>=0)pa.classList.add('mf-wrap')}return}
      if(c.tagName==='TABLE'){if(isLabelTable(c)){c.classList.add('mf-stack');return}
        var w=document.createElement('div');w.className='mf-xw';w.dataset.mfo=1;c.parentNode.insertBefore(w,c);w.appendChild(c);return}
      var inner=c.querySelector(':scope>table');if(inner&&c.children.length===1){if(isLabelTable(inner))inner.classList.add('mf-stack');else c.classList.add('mf-xw');return}
      if(cs.display.indexOf('grid')>=0&&c.children.length<=4&&!/repeat\(\s*(?:[5-9]|\d\d)/.test(cs.gridTemplateColumns)){c.classList.add('mf-grid1');return}
      if(cs.display.indexOf('flex')>=0&&cs.flexDirection.indexOf('row')===0&&c.children.length<=8&&!/TABS|NAV/.test(c.tagName)&&!/tab|nav|menu|bar/i.test(c.className+' '+c.id)){c.classList.add('mf-wrap');return}
      c.classList.add('mf-x');   /* 탭·메뉴 줄·넓은 달력: 그 줄 안에서만 손가락으로 옆으로 밀기 */
    });
    return changed}
  var busy=0,tm=0;
  function run(){if(busy||!document.body||!on())return;busy=1;
    try{fitWords(document.body);for(var k=0;k<3&&fitOverflow();k++);}catch(e){}
    setTimeout(function(){busy=0},50)}
  function later(){clearTimeout(tm);tm=setTimeout(run,350)}
  function start(){run();new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t&&t.nodeType===1&&t.dataset&&(t.dataset.mfo||t.dataset.mfw)&&ms[i].type==='attributes')continue;return later()}})
      .observe(document.body,{childList:true,subtree:true,characterData:true});
    var lw=innerWidth;addEventListener('resize',function(){if(Math.abs(innerWidth-lw)<2)return;lw=innerWidth;document.querySelectorAll('[data-mfo],[data-mfw]').forEach(function(e){delete e.dataset.mfo;delete e.dataset.mfw;e.classList.remove('mf-x','mf-grid1','mf-stack','mf-nw','mf-wrap','mf-ws','mf-mw');e.style.fontSize=''});later()});
    addEventListener('hashchange',later)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  window.mfit={run:run};
})();
