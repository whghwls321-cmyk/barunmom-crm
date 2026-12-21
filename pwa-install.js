/* 홈 화면에 추가(앱 설치) 공통 — 12/21
   안드로이드: 크롬이 설치 창을 주면 바로 띄움 → 아직이면 최대 2.5초 기다림 → 그래도 없으면(카톡·네이버·삼성 인터넷·Claude 앱 안 화면 등)
   크롬으로 바로 다시 열고(?bmi=1) 크롬에서 큰 "설치" 버튼 한 번으로 끝. 아이폰 안내는 진짜 아이폰·아이패드에서만.
   쓰는 법: <script src="(경로)/pwa-install.js"></script> 후 버튼에서 BMInstall.go() 호출, BMInstall.onChange(fn)으로 버튼 보이기 갱신. */
(function(){
if(window.BMInstall)return;
var UA=navigator.userAgent||'',uad=navigator.userAgentData;
var standalone=function(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true};
/* 아이폰: UA에 iPhone/iPad, 또는 아이패드(맥처럼 보이지만 터치+사파리 전용 navigator.standalone 있음). 안드로이드 "데스크톱 사이트" 모드는 여기 안 걸림 */
var IOS=/iPhone|iPad|iPod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1&&('standalone' in navigator)&&!('BeforeInstallPromptEvent' in window));
var AND=!IOS&&(/Android/i.test(UA)||!!(uad&&/Android/i.test(uad.platform||''))||(/Linux arm|Linux aarch/i.test(navigator.platform||'')&&navigator.maxTouchPoints>0));
var INAPP=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|BAND\/|; wv\)|\bwv\b|SamsungBrowser|Whale|EdgA|OPR\/|YaBrowser|Firefox/i.test(UA);
var CAME=/[?&]bmi=1/.test(location.search);/* 크롬으로 옮겨 온 경우 */
var dp=null,subs=[],waiters=[];
function fire(){subs.forEach(function(f){try{f()}catch(e){}})}
addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;fire();waiters.splice(0).forEach(function(f){f(e)});if(CAME)bigBtn()});
addEventListener('appinstalled',function(){dp=null;fire();hide();toast('홈 화면에 추가됐어요 ✅')});
function waitDp(ms){return dp?Promise.resolve(dp):new Promise(function(r){var t=setTimeout(function(){r(null)},ms);waiters.push(function(e){clearTimeout(t);r(e)})})}

/* ---- 화면(창·안내) ---- */
var css='#bmi-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center;padding:16px 16px calc(24px + env(safe-area-inset-bottom));font:16px/1.55 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}'+
'#bmi-ov .bx{background:#fff;color:#111;border-radius:18px;padding:20px;max-width:420px;width:100%;font-size:17px;word-break:keep-all}'+
'#bmi-ov ol{margin:6px 0 12px;padding-left:22px}#bmi-ov .t{font-size:20px;font-weight:700;display:block;margin-bottom:4px}'+
'#bmi-ov button{font:inherit;width:100%;min-height:52px;border:0;border-radius:12px;font-weight:700;cursor:pointer;margin-top:8px}'+
'#bmi-ov .go{background:#ffe600;color:#111;font-size:19px;min-height:60px}#bmi-ov .x{background:#111;color:#fff}#bmi-ov .lt{background:#f1f1f1;color:#333}'+
'#bmi-ov .ar{font-size:40px;text-align:center;line-height:1}#bmi-ov.top{align-items:flex-start;padding-top:calc(16px + env(safe-area-inset-top))}'+
'#bmi-ts{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;background:#111;color:#fff;border-radius:12px;padding:12px 16px;font:15px/1.4 system-ui,sans-serif;max-width:90vw;text-align:center}';
function ensureCss(){if(document.getElementById('bmi-css'))return;var s=document.createElement('style');s.id='bmi-css';s.textContent=css;document.head.appendChild(s)}
function hide(){var o=document.getElementById('bmi-ov');if(o)o.remove()}
function sheet(html,top){ensureCss();hide();var o=document.createElement('div');o.id='bmi-ov';if(top)o.className='top';o.innerHTML='<div class="bx">'+html+'</div>';
  o.addEventListener('click',function(e){if(e.target===o||e.target.closest('[data-bmi-x]'))hide()});document.body.appendChild(o);return o}
function toast(t,ms){ensureCss();var d=document.getElementById('bmi-ts');if(d)d.remove();d=document.createElement('div');d.id='bmi-ts';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},ms||2600)}
function prompt(){var e=dp;if(!e)return false;hide();try{e.prompt();e.userChoice.then(function(c){dp=null;fire();if(c&&c.outcome==='accepted')toast('홈 화면에 추가됐어요 ✅')}).catch(function(){})}catch(x){return false}return true}
/* 크롬으로 옮겨 왔을 때: 크롬은 버튼을 한 번 눌러야 설치 창을 열어 줘요 → 화면 가득 큰 버튼 하나 */
function bigBtn(){if(standalone()||!dp)return;var o=sheet('<span class="t">📲 홈 화면에 추가</span><div>아래 노란 버튼을 누르면 바로 추가돼요.</div><button class="go" type="button" data-bmi-go>지금 추가하기</button><button class="lt" type="button" data-bmi-x>나중에</button>');
  o.querySelector('[data-bmi-go]').addEventListener('click',prompt)}
function iosGuide(){sheet('<span class="t">홈 화면에 추가 (아이폰)</span><ol><li>화면 아래 가운데 <b>공유 버튼 □↑</b> 누르기</li><li><b>홈 화면에 추가</b> 누르기</li><li>오른쪽 위 <b>추가</b> 누르기</li></ol><button class="x" type="button" data-bmi-x>알겠어요</button><div class="ar">⬇</div>')}
function andGuide(){sheet('<span class="t">홈 화면에 추가</span><ol><li>크롬 오른쪽 위 <b>⋮</b> 누르기</li><li><b>홈 화면에 추가</b> (또는 <b>앱 설치</b>) 누르기</li></ol><div style="font-size:14px;color:#555">"앱 열기"만 보이면 이미 휴대폰에 깔려 있는 거예요. 홈 화면 아이콘으로 열면 돼요.</div><button class="x" type="button" data-bmi-x>알겠어요</button>',true)}
function pcGuide(){sheet('<span class="t">컴퓨터에 앱으로 추가</span><ol><li>주소창 오른쪽 <b>설치 아이콘(⊕ 또는 모니터 모양)</b> 누르기</li><li><b>설치</b> 누르기</li></ol><button class="x" type="button" data-bmi-x>알겠어요</button>',true)}
function toChrome(){var u=location.href.replace(/#.*$/,'');u+=(u.indexOf('?')<0?'?':'&')+'bmi=1';
  location.href='intent://'+u.replace(/^https?:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(u)+';end'}

function go(){
  if(standalone()){toast('이미 앱으로 열려 있어요');return}
  if(prompt())return;
  if(IOS){iosGuide();return}
  if(AND){
    if(INAPP){toast('크롬으로 여는 중… 크롬에서 노란 버튼만 누르면 돼요',3500);toChrome();return}
    toast('설치 창 여는 중…',2500);
    waitDp(2500).then(function(e){
      if(e){prompt();return}
      if(!CAME){toChrome();return}/* Claude 앱 같은 앱 안 크롬 화면 → 진짜 크롬으로 */
      andGuide()});
    return}
  waitDp(1500).then(function(e){if(e)prompt();else pcGuide()});
}
/* 버튼을 보여 줄지: 앱으로 열린 게 아니면 휴대폰은 항상, 컴퓨터는 크롬이 설치 가능하다고 할 때만 */
function canShow(){return !standalone()&&(IOS||AND||!!dp)}
if('serviceWorker' in navigator){/* 설치 조건(서비스 워커)은 페이지가 직접 등록 */}
if(CAME){var t0=function(){waitDp(4000).then(function(e){if(!e&&!standalone())andGuide()})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',t0);else t0()}
window.BMInstall={go:go,canShow:canShow,onChange:function(f){subs.push(f);try{f()}catch(e){}},isIOS:IOS,isAndroid:AND,inApp:INAPP};
})();
