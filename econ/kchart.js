/* 키움 HTS 느낌 차트 (KC) — 캔버스로 그림
   KC.mount(el,{tfs,tf,onTf,height}) → {set(rows,tf,keep), tick(px), marks(list), redraw()}
   rows: [{t:'YYYY-MM-DD' | 'YYYY-MM-DD HH:MM', o,h,l,c,v}] (오래된 것 → 최근)
   마우스: 휠 = 확대·축소, 끌기 = 옆으로 이동, 두 번 클릭 = 처음 보기 */
(function(){
const UP='#e0263a',DN='#1d5fd8',GRID='#eef0f3',AX='#6b7684',TXT='#191f28';
const MAC={5:'#e0499b',10:'#2b7de9',20:'#f59f00',60:'#2f9e44',120:'#8b5cf6'};
const SUBN={none:'없음',rsi:'RSI',macd:'MACD',stoch:'스토캐스틱'};
const LS=(k,d)=>{try{const v=localStorage.getItem('kc-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},SS=(k,v)=>{try{localStorage.setItem('kc-'+k,JSON.stringify(v))}catch(e){}};
const N=v=>v==null||isNaN(v)?'-':Math.round(v).toLocaleString('ko-KR');
const NV=v=>v>=1e8?(v/1e8).toFixed(2)+'억':v>=1e4?(v/1e4).toFixed(v>=1e6?0:1)+'만':N(v);
function sma(a,n){const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o}
function ema(a,n){const o=new Array(a.length).fill(null),k=2/(n+1);let p=null;for(let i=0;i<a.length;i++){if(a[i]==null)continue;p=p==null?a[i]:a[i]*k+p*(1-k);o[i]=p}return o}
function calc(R){const c=R.map(r=>r.c),v=R.map(r=>r.v||0),I={ma:{}};[5,10,20,60,120].forEach(n=>I.ma[n]=sma(c,n));I.vma5=sma(v,5);I.vma20=sma(v,20);
  // 볼린저 20, 2
  I.bbm=I.ma[20];I.bbu=[];I.bbl=[];for(let i=0;i<c.length;i++){if(i<19){I.bbu.push(null);I.bbl.push(null);continue}let s=0;for(let j=i-19;j<=i;j++)s+=(c[j]-I.bbm[i])**2;const sd=Math.sqrt(s/20);I.bbu.push(I.bbm[i]+2*sd);I.bbl.push(I.bbm[i]-2*sd)}
  // RSI 14 (와일더)
  I.rsi=new Array(c.length).fill(null);let ag=0,al=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],g=Math.max(d,0),l=Math.max(-d,0);if(i<=14){ag+=g/14;al+=l/14;if(i===14)I.rsi[i]=al===0?100:100-100/(1+ag/al)}else{ag=(ag*13+g)/14;al=(al*13+l)/14;I.rsi[i]=al===0?100:100-100/(1+ag/al)}}
  I.rsis=sma(I.rsi.map(x=>x==null?0:x),9).map((x,i)=>i<22?null:x);
  // MACD 12 26 9
  const e12=ema(c,12),e26=ema(c,26);I.macd=c.map((_,i)=>i<25?null:e12[i]-e26[i]);const sg=ema(I.macd,9);I.sig=I.macd.map((x,i)=>x==null||i<33?null:sg[i]);I.osc=I.macd.map((x,i)=>x==null||I.sig[i]==null?null:x-I.sig[i]);
  // 스토캐스틱 슬로우 5,3,3
  const fk=c.map((x,i)=>{if(i<4)return null;let h=-1e18,l=1e18;for(let j=i-4;j<=i;j++){h=Math.max(h,R[j].h);l=Math.min(l,R[j].l)}return h===l?50:(x-l)/(h-l)*100});
  const sk=fk.map((_,i)=>{if(i<6)return null;return(fk[i]+fk[i-1]+fk[i-2])/3});I.sk=sk;I.sd=sk.map((_,i)=>i<8?null:(sk[i]+sk[i-1]+sk[i-2])/3);
  return I}
function ticks(lo,hi,n){const r=hi-lo||1,st0=r/n,p=Math.pow(10,Math.floor(Math.log10(st0))),st=[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=st0)||10*p,o=[];for(let v=Math.ceil(lo/st)*st;v<=hi+1e-9;v+=st)o.push(v);return o}
function tparse(t){const m=String(t).match(/(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/);return m?new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)).getTime():NaN}

function mount(el,opt){opt=opt||{};
  const S={tf:opt.tf||'d',rows:[],I:null,n:LS('n',80),end:0,ma:LS('ma',[5,20,60,120]),bb:LS('bb',false),sub:LS('sub','macd'),hover:-1,mk:[],hx:null,hy:null,follow:true,dm:LS('dm','box'),yr:null};
  const TU={t:[['t1','1'],['t3','3'],['t5','5'],['t10','10'],['t30','30']],n:[['1','1'],['3','3'],['5','5'],['10','10'],['15','15'],['30','30'],['45','45'],['60','60']]};
  const grp=tf=>/^t/.test(tf)?'t':/^\d+$/.test(tf)?'n':tf;S.lastU=LS('u',{t:'t1',n:'1'});
  const tfHtml=()=>{const g=grp(S.tf);return`<div class="kcseg kctf">${[['t','틱'],['n','분'],['d','일'],['w','주'],['m','월'],['y','년']].map(([k,n])=>`<button data-tg="${k}" class="${g===k?'on':''}" ${opt.only&&!opt.only.includes(k)?'disabled title="맥북 연결 프로그램이 켜져 있어야 볼 수 있어요"':''}>${n}</button>`).join('')}</div>${TU[g]?`<div class="kcseg kcu">${TU[g].map(([k,n])=>`<button data-tf="${k}" class="${S.tf===k?'on':''}">${n}${g==='t'?'틱':'분'}</button>`).join('')}</div>`:''}`};
  el.innerHTML=`<div class="kc"><div class="kcbar"><span class="kctfw">${tfHtml()}</span>
    <div class="kcseg kcma">${[5,10,20,60,120].map(n=>`<button data-ma="${n}" class="${S.ma.includes(n)?'on':''}" style="--c:${MAC[n]}">${n}</button>`).join('')}<button data-bb class="${S.bb?'on':''}" style="--c:#7c8aa0">볼린저</button></div>
    <div class="kcseg kcsub">${Object.entries(SUBN).map(([k,n])=>`<button data-sub="${k}" class="${S.sub===k?'on':''}">${n}</button>`).join('')}</div>
    <span class="kcseg kcdm"><button data-dm="box" class="${S.dm==='box'?'on':''}" title="끌어서 네모를 그리면 그 구간만 크게">⬚ 구간 확대</button><button data-dm="pan" class="${S.dm==='pan'?'on':''}" title="끌어서 옆으로 이동">✋ 이동</button></span><button class="kcrs" data-rs title="처음 보기 (구간 확대 풀기)">↺</button><button class="kcrs kcz" data-zi title="줌인">＋ 줌인</button><button class="kcrs kcz" data-zo title="줌아웃">－ 줌아웃</button></div>
   <div class="kcwrap"><canvas class="kccv"></canvas><div class="kcbox"></div><div class="kcinfo"></div><div class="kcmsg"></div></div><div class="kcsb"><i></i></div>
   <div class="kchint"><span class="kcsrc"></span>왼쪽 버튼으로 오른쪽 방향 네모 = 그 네모만큼 확대 · 왼쪽 방향 네모 = 한 단계씩 축소 · 휠 = 확대·축소 · 아래 막대·Shift+휠 = 옆으로 이동 · 두 번 클릭 = 처음으로</div></div>`;
  const cv=el.querySelector('canvas'),wrap=el.querySelector('.kcwrap'),info=el.querySelector('.kcinfo'),msg=el.querySelector('.kcmsg');let ctx=cv.getContext('2d'),W=0,H=0,L={};
  const RW=72,BH=22,LG=18;
  function size(){const w=wrap.clientWidth||800,h=opt.height||460;const d=window.devicePixelRatio||1;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px'}ctx.setTransform(d,0,0,d,0,0);W=w;H=h;
    const sub=S.sub!=='none',pw=W-RW,ph=H-BH,mainH=Math.round(ph*(sub?0.6:0.76)),volH=Math.round(ph*(sub?0.17:0.24));L={pw,ph,m:[0,mainH],v:[mainH,mainH+volH],s:sub?[mainH+volH,ph]:null}}
  function clampView(){const len=S.rows.length;S.n=Math.max(3,Math.min(1500,Math.round(S.n)));S.nv=Math.min(S.n,Math.max(3,len));if(S.follow)S.end=len;S.end=Math.max(Math.min(len,S.nv),Math.min(len,Math.round(S.end)));}
  function vis(){const e=S.end,s=Math.max(0,e-S.n);return[s,e]}
  function lab(t,prev){const tf=S.tf;if(tf==='y')return t.slice(0,4);if(/^t/.test(tf)){return t.slice(11,19)}if(/^\d+$/.test(tf)){const d=t.slice(5,10).replace('-','/'),hm=t.slice(11,16);return!prev||prev.slice(0,10)!==t.slice(0,10)?d+' '+hm:hm}
    if(tf==='m')return t.slice(0,7).replace('-','.');if(tf==='w')return t.slice(2,10).replace(/-/g,'.');return!prev||prev.slice(0,7)!==t.slice(0,7)?t.slice(0,7).replace('-','.'):t.slice(8,10)}
  function draw(){size();clampView();ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);const R=S.rows,I=S.I;
    if(!R.length){msg.textContent=S.err||'차트 자료가 없어요';msg.style.display='flex';info.style.display='none';return}msg.style.display='none';
    const[s,e]=vis(),n=S.nv,bw=L.pw/n,X=i=>(i-s+0.5)*bw+(n-(e-s))*bw*0;
    // 가격 범위
    let hi=-1e18,lo=1e18,vh=0;for(let i=s;i<e;i++){hi=Math.max(hi,R[i].h);lo=Math.min(lo,R[i].l);vh=Math.max(vh,R[i].v||0);S.ma.forEach(k=>{const m=I.ma[k][i];if(m!=null){hi=Math.max(hi,m);lo=Math.min(lo,m)}});if(S.bb&&I.bbu[i]!=null){hi=Math.max(hi,I.bbu[i]);lo=Math.min(lo,I.bbl[i])}}
    const pad=(hi-lo)*0.08||hi*0.01||1;hi+=pad;lo-=pad;if(S.yr){lo=S.yr[0];hi=S.yr[1]}S._Y={hi,lo};const[m0,m1]=L.m,Y=p=>m0+LG+(hi-p)/(hi-lo)*(m1-m0-LG-4);
    ctx.font='11px -apple-system,Segoe UI,Malgun Gothic,sans-serif';ctx.textBaseline='middle';
    // 격자 + 가격 축
    ctx.strokeStyle=GRID;ctx.lineWidth=1;ctx.fillStyle=AX;ctx.textAlign='left';const cy0=Y(R[R.length-1].c);ticks(lo,hi,6).forEach(v=>{const y=Math.round(Y(v))+.5;if(y<m0+LG||y>m1)return;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(L.pw,y);ctx.stroke();if(Math.abs(y-cy0)>13)ctx.fillText(N(v),L.pw+6,y)});
    // 시간 축 + 세로 격자
    const step=Math.max(1,Math.ceil(80/bw));ctx.textAlign='center';let pv=null;for(let i=s;i<e;i++){if((i-s)%step===0){const x=Math.round(X(i))+.5;ctx.strokeStyle=GRID;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,L.ph);ctx.stroke();ctx.fillStyle=AX;ctx.fillText(lab(R[i].t,pv),x,L.ph+BH/2);pv=R[i].t}}
    // 영역 구분선
    ctx.strokeStyle='#c9ced6';[L.m[1],L.v[1],L.ph].forEach(y=>{ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(W,y+.5);ctx.stroke()});ctx.beginPath();ctx.moveTo(L.pw+.5,0);ctx.lineTo(L.pw+.5,L.ph);ctx.stroke();
    // 볼린저
    if(S.bb){ctx.fillStyle='rgba(124,138,160,.08)';ctx.beginPath();let st=false;for(let i=s;i<e;i++){if(I.bbu[i]==null)continue;const x=X(i);st?ctx.lineTo(x,Y(I.bbu[i])):ctx.moveTo(x,Y(I.bbu[i]));st=true}for(let i=e-1;i>=s;i--){if(I.bbl[i]==null)continue;ctx.lineTo(X(i),Y(I.bbl[i]))}ctx.fill();
      [[I.bbu,'#7c8aa0'],[I.bbl,'#7c8aa0'],[I.bbm,'#b0b8c4']].forEach(([a,c])=>line(a,s,e,X,Y,c,1,[4,3]))}
    // 캔들
    const cw=Math.max(1,Math.min(14,bw*0.7));for(let i=s;i<e;i++){const r=R[i],up=r.c>=r.o,x=X(i),col=up?UP:DN;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(Math.round(x)+.5,Y(r.h));ctx.lineTo(Math.round(x)+.5,Y(r.l));ctx.stroke();const y1=Y(Math.max(r.o,r.c)),y2=Y(Math.min(r.o,r.c)),hh=Math.max(1,y2-y1);
      ctx.fillRect(Math.round(x-cw/2),Math.round(y1),Math.max(1,Math.round(cw)),Math.max(1,Math.round(hh)))}
    // 이동평균
    S.ma.forEach(k=>line(I.ma[k],s,e,X,Y,MAC[k],1.4));
    // 최고·최저 표시
    let hiI=s,loI=s;for(let i=s;i<e;i++){if(R[i].h>R[hiI].h)hiI=i;if(R[i].l<R[loI].l)loI=i}const cur=R[R.length-1].c;
    const hl=(i,p,top)=>{const x=X(i),y=Y(p),t=`${top?'최고':'최저'} ${N(p)} (${cur?((p/cur-1)*100>=0?'+':'')+((p/cur-1)*100).toFixed(2)+'%':''})`;ctx.font='bold 11px -apple-system,Segoe UI,Malgun Gothic,sans-serif';const tw=ctx.measureText(t).width,left=x+tw+14>L.pw;ctx.fillStyle=top?UP:DN;ctx.strokeStyle=ctx.fillStyle;
      const ty=top?y-9:y+9;ctx.beginPath();ctx.moveTo(x,y+(top?-2:2));ctx.lineTo(left?x-8:x+8,ty);ctx.stroke();ctx.textAlign=left?'right':'left';ctx.fillText(t,left?x-10:x+10,ty);ctx.font='11px -apple-system,Segoe UI,Malgun Gothic,sans-serif'};
    hl(hiI,R[hiI].h,1);hl(loI,R[loI].l,0);
    // 사고판 표시
    S.mk.forEach(m=>{if(m.i<s||m.i>=e)return;const x=X(m.i),b=m.side==='buy',y=b?Y(R[m.i].l)+14:Y(R[m.i].h)-14;ctx.fillStyle=b?UP:DN;ctx.beginPath();if(b){ctx.moveTo(x,y-8);ctx.lineTo(x-6,y+2);ctx.lineTo(x+6,y+2)}else{ctx.moveTo(x,y+8);ctx.lineTo(x-6,y-2);ctx.lineTo(x+6,y-2)}ctx.fill();ctx.textAlign='center';ctx.font='bold 10px sans-serif';ctx.fillText(b?'매수':'매도',x,b?y+11:y-11);ctx.font='11px -apple-system,Segoe UI,Malgun Gothic,sans-serif'});
    // 현재가 줄
    const last=R[R.length-1],prev=R[R.length-2],cy=Y(last.c);if(cy>m0+LG&&cy<m1){const col=!prev||last.c>=prev.c?UP:DN;ctx.setLineDash([3,3]);ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(0,Math.round(cy)+.5);ctx.lineTo(L.pw,Math.round(cy)+.5);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=col;ctx.fillRect(L.pw+1,cy-9,RW-2,18);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.font='bold 11px -apple-system,Segoe UI,sans-serif';ctx.fillText(N(last.c),L.pw+6,cy);ctx.font='11px -apple-system,Segoe UI,Malgun Gothic,sans-serif'}
    // 거래량
    const[v0,v1]=L.v,VY=q=>v1-2-(q/(vh||1))*(v1-v0-16);for(let i=s;i<e;i++){const r=R[i],up=i>0?r.c>=R[i-1].c:r.c>=r.o;ctx.fillStyle=up?'rgba(224,38,58,.55)':'rgba(29,95,216,.55)';const y=VY(r.v||0);ctx.fillRect(X(i)-cw/2,y,cw,v1-2-y)}
    line(I.vma5,s,e,X,VY,MAC[5],1);line(I.vma20,s,e,X,VY,MAC[20],1);ctx.fillStyle=AX;ctx.textAlign='left';ctx.fillText(NV(vh),L.pw+6,v0+10);
    // 보조 지표
    let sy=null;if(L.s){const[s0,s1]=L.s;let a=[],lo2,hi2,lines=[];
      if(S.sub==='rsi'){lo2=0;hi2=100;lines=[[I.rsi,'#7048e8',1.4],[I.rsis,'#f59f00',1]];a=[30,50,70]}
      else if(S.sub==='stoch'){lo2=0;hi2=100;lines=[[I.sk,'#e8590c',1.4],[I.sd,'#1c7ed6',1]];a=[20,50,80]}
      else{let m=0;for(let i=s;i<e;i++)[I.macd[i],I.sig[i],I.osc[i]].forEach(x=>{if(x!=null)m=Math.max(m,Math.abs(x))});m=m||1;lo2=-m*1.1;hi2=m*1.1;lines=[[I.macd,'#e8590c',1.4],[I.sig,'#1c7ed6',1]];a=[0]}
      sy=q=>s0+14+(hi2-q)/(hi2-lo2)*(s1-s0-18);ctx.strokeStyle=GRID;a.forEach(v=>{const y=Math.round(sy(v))+.5;ctx.setLineDash(v===50||v===0?[]:[3,3]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(L.pw,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=AX;ctx.fillText(S.sub==='macd'?'0':String(v),L.pw+6,y)});
      if(S.sub==='macd')for(let i=s;i<e;i++){const o=I.osc[i];if(o==null)continue;ctx.fillStyle=o>=0?'rgba(224,38,58,.45)':'rgba(29,95,216,.45)';const y0=sy(0),y=sy(o);ctx.fillRect(X(i)-cw/2,Math.min(y,y0),cw,Math.abs(y-y0))}
      lines.forEach(([ar,c,w])=>line(ar,s,e,X,sy,c,w))}
    // 범례(마우스 있는 봉 또는 마지막 봉)
    const hi_=S.hover>=0?S.hover:R.length-1;ctx.textAlign='left';let lx=6;const lg=(t,c,y)=>{ctx.fillStyle=c;ctx.fillText(t,lx,y);lx+=ctx.measureText(t).width+12};
    S.ma.forEach(k=>lg(`${k}${/^t/.test(S.tf)?'틱':/^\d+$/.test(S.tf)?'분':S.tf==='w'?'주':S.tf==='m'?'월':S.tf==='y'?'년':'일'} ${N(I.ma[k][hi_])}`,MAC[k],m0+9));if(S.bb)lg(`볼린저 ${N(I.bbu[hi_])} / ${N(I.bbl[hi_])}`,'#7c8aa0',m0+9);
    lx=6;lg('거래량 '+NV(R[hi_].v||0),TXT,v0+9);lg('5평균 '+NV(I.vma5[hi_]||0),MAC[5],v0+9);lg('20평균 '+NV(I.vma20[hi_]||0),MAC[20],v0+9);
    if(L.s){lx=6;const f=x=>x==null?'-':x.toFixed(S.sub==='macd'?0:1);if(S.sub==='rsi'){lg('RSI(14) '+f(I.rsi[hi_]),'#7048e8',L.s[0]+9);lg('신호(9) '+f(I.rsis[hi_]),'#f59f00',L.s[0]+9)}else if(S.sub==='stoch'){lg('스토캐스틱 %K(5,3) '+f(I.sk[hi_]),'#e8590c',L.s[0]+9);lg('%D(3) '+f(I.sd[hi_]),'#1c7ed6',L.s[0]+9)}else{lg('MACD(12,26) '+f(I.macd[hi_]),'#e8590c',L.s[0]+9);lg('신호(9) '+f(I.sig[hi_]),'#1c7ed6',L.s[0]+9);lg('오실레이터 '+f(I.osc[hi_]),AX,L.s[0]+9)}}
    // 십자선
    if(S.hover>=0&&S.hy!=null){const x=Math.round(X(S.hover))+.5,y=Math.round(S.hy)+.5;ctx.strokeStyle='#5f6b7a';ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,L.ph);ctx.moveTo(0,y);ctx.lineTo(L.pw,y);ctx.stroke();ctx.setLineDash([]);
      let yl=null;if(S.hy>=m0+LG&&S.hy<=m1)yl=N(hi-(S.hy-m0-LG)/(m1-m0-LG-4)*(hi-lo));else if(S.hy>=v0&&S.hy<=v1)yl=NV((v1-2-S.hy)/(v1-v0-16)*vh);
      if(yl){ctx.fillStyle='#333d4b';ctx.fillRect(L.pw+1,y-9,RW-2,18);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(yl,L.pw+6,y)}
      const tl=R[S.hover].t,tw=ctx.measureText(tl).width+12;ctx.fillStyle='#333d4b';ctx.fillRect(Math.min(L.pw-tw,Math.max(0,x-tw/2)),L.ph+2,tw,BH-4);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(tl,Math.min(L.pw-tw/2,Math.max(tw/2,x)),L.ph+BH/2);
      const r=R[S.hover],p=R[S.hover-1],chg=p?(r.c/p.c-1)*100:0,cl=v=>p?(v>=p.c?UP:DN):TXT,pc=v=>p?` <small>${(v/p.c-1)*100>=0?'+':''}${((v/p.c-1)*100).toFixed(2)}%</small>`:'';
      info.innerHTML=`<b>${tl}</b><div><span>시가</span><em style="color:${cl(r.o)}">${N(r.o)}${pc(r.o)}</em></div><div><span>고가</span><em style="color:${cl(r.h)}">${N(r.h)}${pc(r.h)}</em></div><div><span>저가</span><em style="color:${cl(r.l)}">${N(r.l)}${pc(r.l)}</em></div><div><span>종가</span><em style="color:${cl(r.c)}">${N(r.c)}${pc(r.c)}</em></div><div><span>대비</span><em style="color:${chg>=0?UP:DN}">${p?(r.c-p.c>=0?'▲':'▼')+N(Math.abs(r.c-p.c)):'-'}</em></div><div><span>거래량</span><em>${N(r.v)}</em></div><div><span>거래대금</span><em>${NV((r.v||0)*r.c)}원</em></div>`;
      info.style.display='block';info.style.left=(S.hx>L.pw/2?8:L.pw-info.offsetWidth-8)+'px'}else info.style.display='none'}
  function line(a,s,e,X,Y,c,w,dash){ctx.strokeStyle=c;ctx.lineWidth=w||1;if(dash)ctx.setLineDash(dash);ctx.beginPath();let st=false;for(let i=s;i<e;i++){if(a[i]==null){st=false;continue}const x=X(i),y=Y(a[i]);st?ctx.lineTo(x,y):ctx.moveTo(x,y);st=true}ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1}
  let raf=0;const req=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;draw();S.sbPaint&&S.sbPaint()})};
  // 마우스
  let drag=null;const idxAt=x=>{const[s,e]=vis(),bw=L.pw/S.nv;return Math.max(s,Math.min(e-1,s+Math.floor(x/bw)))};const bx=el.querySelector('.kcbox');
  const pAt=y=>{const[m0,m1]=L.m,Y=S._Y;return Y?Y.hi-(y-m0-LG)/(m1-m0-LG-4)*(Y.hi-Y.lo):0};
  cv.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;const b=cv.getBoundingClientRect();drag={x:ev.clientX,y:ev.clientY,x0:ev.clientX-b.left,y0:ev.clientY-b.top,end:S.end,box:S.dm==='box'&&!ev.shiftKey};cv.setPointerCapture(ev.pointerId);cv.style.cursor=drag.box?'crosshair':'grabbing'});
  cv.addEventListener('pointermove',ev=>{const b=cv.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;
    if(drag&&drag.box){const x1=Math.max(0,Math.min(L.pw,x)),y1=Math.max(0,Math.min(L.m[1],y)),y0=Math.min(L.m[1],drag.y0);bx.style.cssText=`display:block;left:${Math.min(drag.x0,x1)}px;top:${Math.min(y0,y1)}px;width:${Math.abs(x1-drag.x0)}px;height:${Math.abs(y1-y0)}px`;S.hover=idxAt(x);S.hx=x;S.hy=y;req();return}
    if(drag){const bw=L.pw/S.nv,d=Math.round((ev.clientX-drag.x)/bw);S.end=drag.end-d;S.follow=S.end>=S.rows.length;S.hover=-1;req();return}
    if(x>L.pw||!S.rows.length){S.hover=-1;req();return}S.hover=idxAt(x);S.hx=x;S.hy=y;req()});
  cv.addEventListener('pointerup',ev=>{if(drag&&drag.box){bx.style.display='none';const b=cv.getBoundingClientRect(),x=Math.max(0,Math.min(L.pw,ev.clientX-b.left)),y=ev.clientY-b.top;
      if(Math.abs(x-drag.x0)>12){S.zh=S.zh||[];
        if(x>drag.x0){// 오른쪽으로 그림 = 네모만큼 정확히 확대
          S.zh.push({n:S.n,end:S.end,follow:S.follow,yr:S.yr});const i0=idxAt(drag.x0),i1=idxAt(x);S.n=Math.max(3,i1-i0+1);S.end=i1+1;S.follow=false;
          const y0=Math.min(L.m[1],drag.y0),y1=Math.min(L.m[1],Math.max(L.m[0]+LG,y));if(Math.abs(y1-y0)>6){const a=pAt(Math.min(y0,y1)),c=pAt(Math.max(y0,y1));if(a>c)S.yr=[c,a]}else S.yr=null}
        else{// 왼쪽으로 그림 = 한 단계씩 축소
          const z=S.zh.pop();if(z){S.n=z.n;S.end=z.end;S.follow=z.follow;S.yr=z.yr}else{S.yr=null;const c=S.end-S.nv/2;S.n=S.nv*2;S.end=Math.round(c+S.n/2);S.follow=S.end>=S.rows.length}}
        clampView()}}
    drag=null;cv.style.cursor='crosshair';req()});cv.addEventListener('pointerleave',()=>{if(!drag){S.hover=-1;req()}});
  // 아래 이동 막대
  const sb=el.querySelector('.kcsb'),th=sb.querySelector('i');let sd=null;const sbPaint=()=>{const len=S.rows.length||1,n=S.nv||1,[s]=vis();th.style.left=(s/len*100)+'%';th.style.width=Math.max(3,n/len*100)+'%'};
  th.addEventListener('pointerdown',ev=>{sd={x:ev.clientX,end:S.end};th.setPointerCapture(ev.pointerId);ev.stopPropagation()});
  th.addEventListener('pointermove',ev=>{if(!sd)return;const d=Math.round((ev.clientX-sd.x)/sb.clientWidth*S.rows.length);S.end=sd.end+d;S.follow=S.end>=S.rows.length;req()});th.addEventListener('pointerup',()=>{sd=null});
  sb.addEventListener('pointerdown',ev=>{if(ev.target!==sb)return;const r=sb.getBoundingClientRect(),fr=(ev.clientX-r.left)/r.width;S.end=Math.round(fr*S.rows.length+S.nv/2);S.follow=S.end>=S.rows.length;req()});
  S.sbPaint=sbPaint;
  cv.addEventListener('wheel',ev=>{ev.preventDefault();if(ev.shiftKey||Math.abs(ev.deltaX)>Math.abs(ev.deltaY)){const d=Math.round((ev.deltaX||ev.deltaY)/20);S.end+=d;S.follow=S.end>=S.rows.length;req();return}const b=cv.getBoundingClientRect(),x=ev.clientX-b.left,fr=Math.min(1,Math.max(0,x/L.pw)),old=S.nv,nn=Math.round(old*(ev.deltaY>0?1.15:1/1.15));const[s]=vis(),at=s+fr*old;S.n=nn;clampView();
    if(!S.follow||fr<0.9){S.end=Math.round(at+(1-fr)*S.nv);S.follow=S.end>=S.rows.length}SS('n',S.n);req()},{passive:false});
  cv.addEventListener('dblclick',()=>{S.yr=null;S.zh=[];S.n=80;S.follow=true;SS('n',80);req()});
  el.querySelector('.kcbar').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.tg||b.dataset.tf){let tf=b.dataset.tf;if(b.dataset.tg){const g=b.dataset.tg;tf=g==='t'||g==='n'?S.lastU[g]:g}else{S.lastU[grp(tf)]=tf;SS('u',S.lastU)}S.tf=tf;S.follow=true;el.querySelector('.kctfw').innerHTML=tfHtml();opt.onTf&&opt.onTf(S.tf);return}
    if(b.dataset.ma){const k=+b.dataset.ma;S.ma=S.ma.includes(k)?S.ma.filter(x=>x!==k):[...S.ma,k].sort((a,b)=>a-b);b.classList.toggle('on');SS('ma',S.ma)}
    else if(b.hasAttribute('data-bb')){S.bb=!S.bb;b.classList.toggle('on');SS('bb',S.bb)}
    else if(b.dataset.sub){S.sub=b.dataset.sub;el.querySelectorAll('[data-sub]').forEach(x=>x.classList.toggle('on',x===b));SS('sub',S.sub)}
    else if(b.dataset.dm){S.dm=b.dataset.dm;SS('dm',S.dm);el.querySelectorAll('[data-dm]').forEach(x=>x.classList.toggle('on',x===b))}else if(b.hasAttribute('data-rs')){S.yr=null;S.zh=[];S.n=80;S.follow=true;SS('n',80)}else if(b.hasAttribute('data-zi')){S.yr=null;S.n=S.nv/1.4;SS('n',S.n)}else if(b.hasAttribute('data-zo')){S.yr=null;S.n=S.nv*1.4;SS('n',S.n)}req()});
  cv.style.cursor='crosshair';
  if(window.ResizeObserver){new ResizeObserver(()=>req()).observe(wrap)}else window.addEventListener('resize',req);
  function setMarks(list){const R=S.rows;S.mk=[];if(!R.length)return;const ts=R.map(r=>tparse(r.t));(list||[]).forEach(m=>{const t=typeof m.t==='number'?m.t:/^\d{4}-\d\d-\d\d( \d\d:\d\d)?$/.test(m.t)?tparse(m.t):new Date(m.t).getTime();if(isNaN(t))return;let i=-1;for(let k=ts.length-1;k>=0;k--)if(ts[k]<=t){i=k;break}if(i>=0)S.mk.push({i,side:m.side})})}
  const api={set(rows,tf,keepView){S.rows=rows||[];S.err=null;if(tf&&tf!==S.tf){S.tf=tf;el.querySelector('.kctfw').innerHTML=tfHtml()}S.I=calc(S.rows);if(!keepView){S.follow=true;S.yr=null}req()},
    tick(px,v){const R=S.rows;if(!R.length||!px)return;const r=R[R.length-1];r.c=px;r.h=Math.max(r.h,px);r.l=Math.min(r.l,px);S.I=calc(R);req()},
    marks(list){S._ml=list;setMarks(list);req()},error(t){S.rows=[];S.err=t;req()},loading(t){msg.textContent=t;msg.style.display='flex'},src(t,w){const e=el.querySelector('.kcsrc');e.textContent=t?'자료: '+t+' · ':'';e.className='kcsrc'+(w?' w':'')},get tf(){return S.tf},redraw:req};
  const _set=api.set;api.set=(r,t,k)=>{_set(r,t,k);if(S._ml)setMarks(S._ml)};
  return api}
function agg(R,tf){if(!tf||tf==='d')return R;const key=t=>tf==='y'?t.slice(0,4):tf==='m'?t.slice(0,7):(()=>{const d=new Date(t.slice(0,10)+'T00:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toISOString().slice(0,10)})();const o=[];let cur=null,ck=null;
  R.forEach(r=>{const k=key(r.t);if(k!==ck){cur={t:r.t.slice(0,10),o:r.o,h:r.h,l:r.l,c:r.c,v:r.v||0};o.push(cur);ck=k}else{cur.h=Math.max(cur.h,r.h);cur.l=Math.min(cur.l,r.l);cur.c=r.c;cur.v+=r.v||0}});return o}
window.KC={mount,calc,agg};
})();
