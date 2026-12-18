/* 도시 3D: 지구본에서 확대하면 실제 건물 높이(오픈스트리트맵)·산 지형·한국어 지명으로 기울여 보는 지도.
   MapLibre GL(BSD, 이 저장소 econ/vendor/maplibre) + OpenFreeMap(무료, 키 없음) + AWS 지형 타일(무료) + ESRI 위성(무료). */
(function(){
const $=s=>document.querySelector(s),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ML=null,map=null;const S={sat:localStorage.getItem('ct-sat')==='1',b3:true,ter:true,co:true,kr:true};
function css(){if($('#ctcss'))return;const l=document.createElement('link');l.id='ctcss';l.rel='stylesheet';l.href='econ/vendor/maplibre/maplibre-gl.css';document.head.appendChild(l)}
function last(code){const R=window.ED&&ED.yo&&ED.yo[code];if(!R)return null;const r=R.filter(x=>x[4]!=null);const a=r[r.length-1],b=r[r.length-2];return a?{c:a[4],ch:b?(a[4]/b[4]-1)*100:null,t:a[0]}:null}
function feats(){const F=[];(window.GLD&&GLD.CO||[]).forEach((c,i)=>F.push({type:'Feature',geometry:{type:'Point',coordinates:[c[5],c[4]]},properties:{k:'co',i,nm:c[0],sub:c[7],r:i+1}}));
  (window.GKR||[]).forEach((c,i)=>F.push({type:'Feature',geometry:{type:'Point',coordinates:[c[3],c[2]]},properties:{k:'kr',i,nm:c[0],sub:c[5],ty:c[4]}}));return{type:'FeatureCollection',features:F}}
function koLabels(st){st.layers.forEach(l=>{if(l.type==='symbol'&&l.layout&&l.layout['text-field']){l.layout['text-field']=['coalesce',['get','name:ko'],['get','name_ko'],['get','name:latin'],['get','name']]}});return st}
async function open(o){css();let w=$('#ct');if(!w){w=document.createElement('div');w.id='ct';w.className='ct';document.body.appendChild(w)}
  w.innerHTML=`<div class="cth"><button data-ct="x">← 지구본으로</button><b>도시 3D</b><span class="ctsub">${E(o.name||'')}</span>
   <div class="ctt"><label><input type="checkbox" data-cl="sat" ${S.sat?'checked':''}>위성 사진</label><label><input type="checkbox" data-cl="b3" checked>3D 건물</label><label><input type="checkbox" data-cl="ter" checked>산 지형</label><label><input type="checkbox" data-cl="co" checked>세계 100대 회사</label><label><input type="checkbox" data-cl="kr" checked>한국 기업·산업단지</label></div></div>
   <div id="ctm" class="ctm"><div class="ctload">지도 불러오는 중…</div></div><div id="ctp" class="ctp"></div><div class="cthint">오른쪽 버튼(맥은 Ctrl)+끌기·두 손가락으로 기울이고 돌려요 · 휠로 확대 · 건물 높이는 오픈스트리트맵 자료</div>`;
  w.classList.add('on');document.body.classList.add('ctmode');w.onclick=e=>{const t=e.target.closest('[data-ct]');if(!t)return;if(t.dataset.ct==='x')close();if(t.dataset.ct==='go'){const g=t.dataset.v;localStorage.setItem('t2-ss',JSON.stringify(g));close();location.hash='#kstock'}if(t.dataset.ct==='whs'){sessionStorage.setItem('wh-stock',t.dataset.v);close();location.hash='#whale'}};
  w.onchange=e=>{const k=e.target.dataset.cl;if(!k)return;S[k]=e.target.checked;if(k==='sat')localStorage.setItem('ct-sat',S[k]?'1':'0');apply()};
  try{if(!ML){ML=await import('./vendor/maplibre/maplibre-gl.mjs');ML=ML.default||ML}
   const st=koLabels(await fetch('https://tiles.openfreemap.org/styles/liberty').then(r=>r.json()));
   st.sources.sat={type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:19,attribution:'Esri World Imagery'};
   st.sources.dem={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,encoding:'terrarium',maxzoom:14,attribution:'Mapzen 지형(AWS)'};
   const fi=st.layers.findIndex(l=>l.type==='symbol');st.layers.splice(Math.max(1,fi),0,{id:'sat',type:'raster',source:'sat',layout:{visibility:S.sat?'visible':'none'}});
   st.layers.splice(Math.max(2,fi+1),0,{id:'hill',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.35}});
   st.layers.forEach(l=>{if(l.id==='building-3d'){l.paint=Object.assign({},l.paint,{'fill-extrusion-opacity':.93,'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],0],0,'#ece9e3',30,'#dfe3ea',80,'#c6d2e3',160,'#9fb4d2',300,'#6f8fbf']})}});
   if($('#ctm'))$('#ctm').innerHTML='';
   map=new ML.Map({container:'ctm',style:st,center:[o.lng,o.lat],zoom:o.zoom||15.5,pitch:o.pitch==null?62:o.pitch,bearing:o.bearing||-20,maxPitch:85,antialias:true,attributionControl:{compact:true}});
   map.addControl(new ML.NavigationControl({visualizePitch:true}),'bottom-right');map.addControl(new ML.ScaleControl(),'bottom-left');
   map.on('style.load',()=>{try{map.setProjection({type:'globe'})}catch(e){}try{map.setSky({'sky-color':'#7db7ff','horizon-color':'#dbe9ff','fog-color':'#ffffff','sky-horizon-blend':.5,'atmosphere-blend':['interpolate',['linear'],['zoom'],0,1,10,1,12,0]})}catch(e){}
     map.addSource('cos',{type:'geojson',data:feats()});
     map.addLayer({id:'cos-dot',type:'circle',source:'cos',paint:{'circle-radius':['interpolate',['linear'],['zoom'],3,3,14,8],'circle-color':['match',['get','k'],'kr',['match',['get','ty'],'park','#22c55e','fab','#f97316','lab','#a855f7','#ff4d6d'],'#ffd24a'],'circle-stroke-width':2,'circle-stroke-color':'#fff','circle-pitch-alignment':'viewport'}});
     map.addLayer({id:'cos-lab',type:'symbol',source:'cos',layout:{'text-field':['get','nm'],'text-size':['interpolate',['linear'],['zoom'],4,11,14,14],'text-offset':[0,1.1],'text-anchor':'top','text-font':['Noto Sans Bold'],'text-allow-overlap':false},paint:{'text-color':'#111','text-halo-color':'#fff','text-halo-width':2},minzoom:5});
     map.on('click','cos-dot',e=>info(e.features[0].properties));map.on('mouseenter','cos-dot',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','cos-dot',()=>{map.getCanvas().style.cursor='';window.FN&&FN.hide()});map.on('mousemove','cos-dot',e=>{if(!window.FN)return;const p=e.features[0].properties;const c=p.k==='co'?GLD.CO[p.i]:GKR[p.i];if(!c)return;FN.show(e.originalEvent,p.k==='co'?{name:c[0],en:c[1],rank:p.i,sub:c[8]}:{name:c[0],code:c[1],sub:c[5]})});apply()});
   if(o.info)setTimeout(()=>info(o.info),600)}
  catch(e){const m=$('#ctm');if(m)m.innerHTML='<div class="ctload">도시 3D 지도를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</div>'}}
function apply(){if(!map||!map.isStyleLoaded())return;const v=(id,on)=>{if(map.getLayer(id))map.setLayoutProperty(id,'visibility',on?'visible':'none')};v('sat',S.sat);v('building-3d',S.b3);v('hill',S.ter);
  try{map.setTerrain(S.ter?{source:'dem',exaggeration:1.4}:null)}catch(e){}
  const f=[];if(!S.co)f.push(['!=',['get','k'],'co']);if(!S.kr)f.push(['!=',['get','k'],'kr']);const flt=f.length?['all',...f]:null;['cos-dot','cos-lab'].forEach(id=>map.getLayer(id)&&map.setFilter(id,flt))}
function info(p){const b=$('#ctp');if(!b)return;if(p.k==='kr'&&!(window.ED&&ED.yo)&&window.TRX&&!info.ld){info.ld=1;TRX.loadYo().then(()=>info(p)).catch(()=>{})}let h='';
  if(p.k==='kr'){const c=GKR[p.i],l=c[1]?last(c[1]):null;h=`<b class="ctn">${E(c[0])}</b><p>${E(c[5])}</p><p style="font-size:12px;color:#8b95a1">위치는 공개 주소 기준 대략이에요.</p>${l?`<div class="ctpx">${(+l.c).toLocaleString()}원 <em class="${l.ch>0?'up':'dn'}">${l.ch>0?'+':''}${l.ch.toFixed(2)}%</em><small>${E(String(l.t).slice(0,10))} 마감</small></div>`:''}
    <div class="ctl">${c[1]?`<button data-ct="go" data-v="${c[1]}">📈 주식 화면</button>`:''}<a href="https://map.naver.com/p/search/${encodeURIComponent(c[0].replace(/\(.*\)/,''))}" target="_blank" rel="noopener">네이버 지도 ↗</a></div>`}
  else{const c=GLD.CO[p.i],bz=window.GBIZ&&GBIZ[c[0]];h=`<b class="ctn">${E(c[0])}</b><p>${E(c[7])} · 시가총액 ${p.r}위 · 약 ${Math.round(c[3]*1e12*GLD.FX/1e12).toLocaleString()}조 원</p><p>${E(c[8]||'')}</p>
    <div class="ctl">${bz&&bz.cu?`<button data-ct="whs" data-v="${bz.cu}">🐋 큰손 누가 샀나</button>`:''}<a href="https://www.google.com/maps/search/?api=1&query=${c[4]},${c[5]}" target="_blank" rel="noopener">구글 지도 ↗</a></div>`}
  b.innerHTML=`<button class="ctx" onclick="this.parentNode.classList.remove('on')">✕</button>${h}`;b.classList.add('on')}
function close(){const w=$('#ct');if(w){w.classList.remove('on');w.innerHTML=''}document.body.classList.remove('ctmode');if(map){try{map.remove()}catch(e){}map=null}}
window.CT={open,close,fly:(lat,lng,z)=>map&&map.flyTo({center:[lng,lat],zoom:z||15.5,pitch:62})};
})();
