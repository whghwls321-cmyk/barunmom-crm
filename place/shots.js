/* 카드마다 네이버 거리뷰와 지도. 누르면 화면 가득, ESC·뒤로·닫기로 돌아감. 무료 한도의 80%에서 멈춤(경제 프로그램과 같은 ncp-cnt) */
const SHOTS=(()=>{
const KEY='3fqbwhochd',done=new Map();let api,full=null;
const count=()=>{let c={};try{c=JSON.parse(localStorage.getItem('ncp-cnt')||'{}')}catch(e){}
 const d=new Date(Date.now()+9*36e5).toISOString().slice(0,10),m=d.slice(0,7);if(c.m!==m){c.m=m;c.n=0}if(c.d!==d){c.d=d;c.dn=0}
 if(c.n>=16000||c.dn>=800)return false;c.n++;c.dn=(c.dn||0)+1;try{localStorage.setItem('ncp-cnt',JSON.stringify(c))}catch(e){}return true};
const load=()=>api??=new Promise((ok,no)=>{window.navermap_authFailure=()=>no(Error('auth'));const s=document.createElement('script');
 s.src=`https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${KEY}&submodules=panorama,geocoder`;s.onerror=()=>no(Error('load'));
 s.onload=()=>{const t0=Date.now(),t=setInterval(()=>{const n=window.naver?.maps;if(n?.Panorama&&n.Service?.geocode){clearInterval(t);ok(n)}else if(Date.now()-t0>1e4){clearInterval(t);no(Error('slow'))}},60)};document.head.append(s)});
const find=async(n,x)=>{if(x.lat)return[x.lat,x.lng,x.exact!==0];const k='geo:'+x.addr;try{const v=JSON.parse(localStorage.getItem(k));if(v)return v}catch(e){}
 let p=await new Promise(r=>n.Service.geocode({query:x.addr},(s,q)=>{const a=s===n.Service.Status.OK&&q.v2.addresses[0];r(a?[+a.y,+a.x]:null)}));
 if(!p){const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&q='+encodeURIComponent(x.addr)).then(r=>r.json()).catch(()=>[]);if(r[0]&&/building|house|place|office|shop|amenity/.test(r[0].class+r[0].addresstype))p=[+r[0].lat,+r[0].lon]}
 if(p)try{localStorage.setItem(k,JSON.stringify(p))}catch(e){}return p};
const box=(cls,cap)=>{const e=document.createElement('div');e.className='shot '+cls;e.innerHTML='<div class="cv"></div><p class="msg">불러오는 중</p><span class="cap"></span><button class="tap" type="button"></button><button class="x" type="button">닫기</button>';
 e.querySelector('.cap').textContent=cap;e.querySelector('.tap').setAttribute('aria-label',cap+' 크게 보기');
 e.querySelector('.tap').onclick=()=>{if(!e.fit)return;full=e;e.classList.add('full');document.body.classList.add('fs');history.pushState({shot:1},'');e.fit()};e.querySelector('.x').onclick=()=>history.back();return e};
const say=(e,t)=>{e.querySelector('.msg').textContent=t;e.querySelector('.msg').hidden=!t;e.querySelector('.msg').style.display=t?'':'none'};
const shut=()=>{if(!full)return;const e=full;full=null;e.classList.remove('full');document.body.classList.remove('fs');e.fit()};
addEventListener('popstate',shut);addEventListener('keydown',e=>{if(e.key==='Escape'&&full)history.back()});addEventListener('resize',()=>full?.fit());
const fill=async(x,ph,mp)=>{let n,p;try{n=await load();p=await find(n,x)}catch(e){say(ph,'네이버에 연결하지 못했어요.');say(mp,'네이버에 연결하지 못했어요.');return}
 if(!p){say(ph,'건물 위치를 찾지 못했어요.');say(mp,'건물 위치를 찾지 못했어요.');return}
 const ex=p[2]!==false;
 const c=new n.LatLng(p[0],p[1]),size=e=>new n.Size(e.clientWidth,e.clientHeight);
 if(count()){const m=new n.Map(mp.querySelector('.cv'),{center:c,zoom:ex?16:14,zoomControl:false,size:size(mp)});if(ex)new n.Marker({position:c,map:m});else mp.querySelector('.cap').textContent='동네 지도(대략)';say(mp,'');mp.fit=()=>{const f=mp===full;m.setOptions({zoomControl:f});m.setSize(size(mp));m.setCenter(c);m.setZoom((ex?16:14)+(f?1:0))}}else say(mp,'오늘 지도 무료 횟수를 다 썼어요.');
 if(!ex){const a=document.createElement('a');a.className='msg';a.href=x.opts[0].url;a.textContent='건물 사진 보러 가기';ph.querySelector('.msg').replaceWith(a);ph.querySelector('.tap').remove();ph.querySelector('.cap').textContent='사진';return}
 if(count()){const v=new n.Panorama(ph.querySelector('.cv'),{position:c,size:size(ph),pov:{pan:0,tilt:8,fov:100},zoomControl:false,flightSpot:false});
  let aimed=0;const aim=()=>{if(aimed)return;const l=v.getLocation?.()?.coord,q=l&&v.getProjection?.()?.fromCoordToPov(c);if(!q)return;aimed=1;v.setPov({pan:q.pan,tilt:12,fov:100})};
  n.Event.addListener(v,'init',aim);n.Event.addListener(v,'pano_changed',aim);n.Event.addListener(v,'pano_status',s=>{if(s==='ERROR')say(ph,'이 자리는 거리뷰가 없어요.');else{say(ph,'');aim()}});
  ph.fit=()=>v.setSize(size(ph))}else say(ph,'오늘 거리뷰 무료 횟수를 다 썼어요.')};
const see=new IntersectionObserver(L=>{for(const i of L)if(i.isIntersecting){see.unobserve(i.target);i.target.go()}},{rootMargin:'300px'});
return{get(x){let e=done.get(x.id);if(!e){e=document.createElement('div');e.className='md';const ph=box('pic',x.floor?'건물 거리뷰':'거리뷰'),mp=box('map','위치');e.append(ph,mp);e.go=()=>fill(x,ph,mp);done.set(x.id,e);see.observe(e)}return e}}})();
