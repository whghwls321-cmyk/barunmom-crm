/* 키움 HTS 느낌 차트 (KC) — 캔버스로 그림
   KC.mount(el,{tfs,tf,onTf,height}) → {set(rows,tf,keep), tick(px), marks(list), redraw()}
   rows: [{t:'YYYY-MM-DD' | 'YYYY-MM-DD HH:MM', o,h,l,c,v}] (오래된 것 → 최근)
   키움 영웅문 0600 차트 기능: 그리기 도구 12종, 차트 모양 6종, 겹쳐 보기 8종, 보조 지표 12종(최대 3칸), 단축키 */
(function(){
const UP='#e0263a',DN='#1d5fd8',GRID='#eef0f3',AX='#6b7684',TXT='#191f28';
const MAC={5:'#e0499b',10:'#2b7de9',20:'#f59f00',60:'#2f9e44',120:'#8b5cf6'};
const SUBN={none:'없음',rsi:'RSI',macd:'MACD',stoch:'스토캐스틱'};
const LS=(k,d)=>{try{const v=localStorage.getItem('kc-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},SS=(k,v)=>{try{localStorage.setItem('kc-'+k,JSON.stringify(v))}catch(e){}};
const N=v=>v==null||isNaN(v)?'-':(Math.abs(v)<1000&&Math.abs(v-Math.round(v))>1e-9?(+v).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:Math.abs(v)<1?4:2}):Math.round(v).toLocaleString('ko-KR'));
const NV=v=>v>=1e8?(v/1e8).toFixed(2)+'억':v>=1e4?(v/1e4).toFixed(v>=1e6?0:1)+'만':N(v);
function sma(a,n){const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o}
function ema(a,n){const o=new Array(a.length).fill(null),k=2/(n+1);let p=null;for(let i=0;i<a.length;i++){if(a[i]==null)continue;p=p==null?a[i]:a[i]*k+p*(1-k);o[i]=p}return o}
function calc(R){const n=R.length,c=R.map(r=>r.c),v=R.map(r=>r.v||0),I={ma:{}};[5,10,20,60,120].forEach(k=>I.ma[k]=sma(c,k));I.vma5=sma(v,5);I.vma20=sma(v,20);
  const A=()=>new Array(n).fill(null),hh=(i,k)=>{let m=-1e18;for(let j=Math.max(0,i-k+1);j<=i;j++)m=Math.max(m,R[j].h);return m},ll=(i,k)=>{let m=1e18;for(let j=Math.max(0,i-k+1);j<=i;j++)m=Math.min(m,R[j].l);return m};
  // 볼린저 20, 2
  I.bbm=I.ma[20];I.bbu=A();I.bbl=A();for(let i=19;i<n;i++){let s=0;for(let j=i-19;j<=i;j++)s+=(c[j]-I.bbm[i])**2;const sd=Math.sqrt(s/20);I.bbu[i]=I.bbm[i]+2*sd;I.bbl[i]=I.bbm[i]-2*sd}
  // 엔벨로프 20, 6%
  I.envu=I.ma[20].map(x=>x==null?null:x*1.06);I.envl=I.ma[20].map(x=>x==null?null:x*0.94);
  // 가격 채널 20
  I.dcu=A();I.dcl=A();for(let i=19;i<n;i++){I.dcu[i]=hh(i,20);I.dcl[i]=ll(i,20)}
  // 일목균형표 9·26·52 (선행 26칸 앞으로)
  I.tenkan=A();I.kijun=A();I.spa=new Array(n+26).fill(null);I.spb=new Array(n+26).fill(null);I.chikou=A();
  for(let i=0;i<n;i++){if(i>=8)I.tenkan[i]=(hh(i,9)+ll(i,9))/2;if(i>=25)I.kijun[i]=(hh(i,26)+ll(i,26))/2;if(I.tenkan[i]!=null&&I.kijun[i]!=null)I.spa[i+25]=(I.tenkan[i]+I.kijun[i])/2;if(i>=51)I.spb[i+25]=(hh(i,52)+ll(i,52))/2;if(i>=25)I.chikou[i-25]=c[i]}
  // 파라볼릭 SAR 0.02 / 0.2
  I.sar=A();I.sarUp=A();if(n>2){let up=c[1]>=c[0],af=.02,ep=up?R[0].h:R[0].l,sr=up?R[0].l:R[0].h;for(let i=1;i<n;i++){sr=sr+af*(ep-sr);if(up){sr=Math.min(sr,R[i-1].l,R[Math.max(0,i-2)].l);if(R[i].l<sr){up=false;sr=ep;ep=R[i].l;af=.02}else if(R[i].h>ep){ep=R[i].h;af=Math.min(.2,af+.02)}}else{sr=Math.max(sr,R[i-1].h,R[Math.max(0,i-2)].h);if(R[i].h>sr){up=true;sr=ep;ep=R[i].h;af=.02}else if(R[i].l<ep){ep=R[i].l;af=Math.min(.2,af+.02)}}I.sar[i]=sr;I.sarUp[i]=up}}
  // RSI 14 (와일더)
  I.rsi=A();let ag=0,al=0;for(let i=1;i<n;i++){const d=c[i]-c[i-1],g=Math.max(d,0),l=Math.max(-d,0);if(i<=14){ag+=g/14;al+=l/14;if(i===14)I.rsi[i]=al===0?100:100-100/(1+ag/al)}else{ag=(ag*13+g)/14;al=(al*13+l)/14;I.rsi[i]=al===0?100:100-100/(1+ag/al)}}
  I.rsis=sma(I.rsi.map(x=>x==null?0:x),9).map((x,i)=>i<22?null:x);
  // MACD 12 26 9
  const e12=ema(c,12),e26=ema(c,26);I.macd=c.map((_,i)=>i<25?null:e12[i]-e26[i]);const sg=ema(I.macd,9);I.sig=I.macd.map((x,i)=>x==null||i<33?null:sg[i]);I.osc=I.macd.map((x,i)=>x==null||I.sig[i]==null?null:x-I.sig[i]);
  // 스토캐스틱 슬로우 5,3,3
  const fk=c.map((x,i)=>{if(i<4)return null;const h=hh(i,5),l=ll(i,5);return h===l?50:(x-l)/(h-l)*100});
  I.sk=fk.map((_,i)=>i<6?null:(fk[i]+fk[i-1]+fk[i-2])/3);I.sd=I.sk.map((_,i)=>i<8?null:(I.sk[i]+I.sk[i-1]+I.sk[i-2])/3);
  // OBV + 신호 9
  I.obv=A();let ob=0;for(let i=0;i<n;i++){if(i>0)ob+=c[i]>c[i-1]?v[i]:c[i]<c[i-1]?-v[i]:0;I.obv[i]=ob}I.obvs=sma(I.obv,9);
  // CCI 20
  const tp=R.map(r=>(r.h+r.l+r.c)/3),tpm=sma(tp,20);I.cci=A();for(let i=19;i<n;i++){let md=0;for(let j=i-19;j<=i;j++)md+=Math.abs(tp[j]-tpm[i]);md/=20;I.cci[i]=md?(tp[i]-tpm[i])/(0.015*md):0}
  // Williams %R 14
  I.wr=A();for(let i=13;i<n;i++){const h=hh(i,14),l=ll(i,14);I.wr[i]=h===l?-50:(h-c[i])/(h-l)*-100}
  // DMI·ADX 14
  I.pdi=A();I.mdi=A();I.adx=A();{let st=0,sp=0,sm=0;const dx=A();for(let i=1;i<n;i++){const up=R[i].h-R[i-1].h,dn=R[i-1].l-R[i].l,pd=up>dn&&up>0?up:0,mdv=dn>up&&dn>0?dn:0,tr=Math.max(R[i].h-R[i].l,Math.abs(R[i].h-c[i-1]),Math.abs(R[i].l-c[i-1]));
    if(i<=14){st+=tr;sp+=pd;sm+=mdv;if(i<14)continue}else{st=st-st/14+tr;sp=sp-sp/14+pd;sm=sm-sm/14+mdv}const p=st?100*sp/st:0,m=st?100*sm/st:0;I.pdi[i]=p;I.mdi[i]=m;dx[i]=p+m?100*Math.abs(p-m)/(p+m):0}
    let ax=null;for(let i=14;i<n;i++){if(i<27)continue;if(i===27){let s=0;for(let j=14;j<=27;j++)s+=dx[j];ax=s/14}else ax=(ax*13+dx[i])/14;I.adx[i]=ax}}
  // 이격도 20·60
  I.disp20=c.map((x,i)=>I.ma[20][i]?x/I.ma[20][i]*100:null);I.disp60=c.map((x,i)=>I.ma[60][i]?x/I.ma[60][i]*100:null);
  // MFI 14
  I.mfi=A();for(let i=14;i<n;i++){let p=0,q=0;for(let j=i-13;j<=i;j++){const f=tp[j]*v[j];if(tp[j]>tp[j-1])p+=f;else if(tp[j]<tp[j-1])q+=f}I.mfi[i]=q===0?100:100-100/(1+p/q)}
  // ROC 12 + 신호 9
  I.roc=c.map((x,i)=>i>=12&&c[i-12]?(x/c[i-12]-1)*100:null);I.rocs=sma(I.roc.map(x=>x==null?0:x),9).map((x,i)=>i<20?null:x);
  // 투자심리선 10
  I.psy=A();for(let i=10;i<n;i++){let u=0;for(let j=i-9;j<=i;j++)if(c[j]>c[j-1])u++;I.psy[i]=u*10}
  // VR 20 (거래량 비율)
  I.vr=A();for(let i=20;i<n;i++){let u=0,d=0,e=0;for(let j=i-19;j<=i;j++){if(c[j]>c[j-1])u+=v[j];else if(c[j]<c[j-1])d+=v[j];else e+=v[j]}I.vr[i]=(d+e/2)?(u+e/2)/(d+e/2)*100:null}
  // 더블 볼린저 (김직선 WB): 기본 20·2(종가) + 4·4(시가)
  {const o=R.map(r=>r.o);I.wbm=sma(o,4);I.wbu=A();I.wbl=A();for(let i=3;i<n;i++){let q=0;for(let j=i-3;j<=i;j++)q+=(o[j]-I.wbm[i])**2;const sd=Math.sqrt(q/4);I.wbu[i]=I.wbm[i]+4*sd;I.wbl[i]=I.wbm[i]-4*sd}
   I.wbs=A();for(let i=21;i<n;i++){const r=R[i];if(I.bbu[i]==null||I.wbu[i]==null)continue;const up=Math.max(I.bbu[i],I.wbu[i]),dn=Math.min(I.bbl[i],I.wbl[i]),bd=Math.abs(r.c-r.o)||1e-9,ph=Math.max(...R.slice(i-20,i).map(x=>x.h)),pl=Math.min(...R.slice(i-20,i).map(x=>x.l));
     if(r.c>up){I.wbs[i]=r.c>ph&&r.c>r.o&&(r.h-r.c)<=bd*0.6?'bo+':'fk+'}else if(r.c<dn){I.wbs[i]=r.c<pl&&r.c<r.o&&(r.c-r.l)<=bd*0.6?'bo-':'fk-'}
     else if(r.h>=up&&r.c<I.bbu[i]&&r.h-Math.max(r.o,r.c)>=bd*0.5)I.wbs[i]='rv-';else if(r.l<=dn&&r.c>I.bbl[i]&&Math.min(r.o,r.c)-r.l>=bd*0.5)I.wbs[i]='rv+'}}
  I.ma22=sma(c,22);
  // ATR 14 (평균 진폭)
  I.atr=A();{let a=null;for(let i=1;i<n;i++){const t=Math.max(R[i].h-R[i].l,Math.abs(R[i].h-c[i-1]),Math.abs(R[i].l-c[i-1]));a=a==null?t:(a*13+t)/14;if(i>=14)I.atr[i]=a}}
  // 헤이킨아시
  I.ha=[];for(let i=0;i<n;i++){const r=R[i],hc=(r.o+r.h+r.l+r.c)/4,ho=i?(I.ha[i-1].o+I.ha[i-1].c)/2:(r.o+r.c)/2;I.ha.push({t:r.t,o:ho,c:hc,h:Math.max(r.h,ho,hc),l:Math.min(r.l,ho,hc),v:r.v})}
  return I}
function ticks(lo,hi,n){const r=hi-lo||1,st0=r/n,p=Math.pow(10,Math.floor(Math.log10(st0))),st=[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=st0)||10*p,o=[];for(let v=Math.ceil(lo/st)*st;v<=hi+1e-9;v+=st)o.push(v);return o}
function tparse(t){const m=String(t).match(/(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?/);return m?new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)).getTime():NaN}

const SUBD={
  macd:{n:'MACD',L:[['macd','#e8590c','MACD(12,26)'],['sig','#1c7ed6','신호(9)']],hist:'osc',ref:[0],sym:1},
  rsi:{n:'RSI',L:[['rsi','#7048e8','RSI(14)'],['rsis','#f59f00','신호(9)']],rng:[0,100],ref:[30,50,70]},
  stoch:{n:'스토캐스틱',L:[['sk','#e8590c','%K(5,3)'],['sd','#1c7ed6','%D(3)']],rng:[0,100],ref:[20,50,80]},
  dmi:{n:'DMI·ADX',L:[['pdi','#e0263a','+DI(14)'],['mdi','#1d5fd8','-DI(14)'],['adx','#2b8a3e','ADX(14)']],ref:[20,40]},
  obv:{n:'OBV',L:[['obv','#0b7285','OBV'],['obvs','#f59f00','신호(9)']],big:1},
  cci:{n:'CCI',L:[['cci','#c2255c','CCI(20)']],ref:[-100,0,100]},
  wr:{n:'Williams %R',L:[['wr','#5f3dc4','%R(14)']],rng:[-100,0],ref:[-80,-50,-20]},
  mfi:{n:'MFI',L:[['mfi','#087f5b','MFI(14)']],rng:[0,100],ref:[20,50,80]},
  disp:{n:'이격도',L:[['disp20','#e67700','이격도(20)'],['disp60','#1971c2','이격도(60)']],ref:[100]},
  roc:{n:'ROC',L:[['roc','#862e9c','ROC(12)'],['rocs','#f59f00','신호(9)']],ref:[0]},
  psy:{n:'투자심리선',L:[['psy','#d6336c','심리도(10)']],rng:[0,100],ref:[25,50,75]},
  vr:{n:'VR',L:[['vr','#495057','VR(20)']],ref:[100,150,70]}};
const OVD={wb:'더블 볼린저+신호 (김직선)',bk:'돌파·눌림·매물대 영역 점검 (김직선)',ob:'장 첫 1시간 박스·전일 고저·시가 (분·틱)',rt:'되돌림 25·50·75% (김직선)',bb:'볼린저 밴드',env:'엔벨로프(20,6%)',ich:'일목균형표',sar:'파라볼릭 SAR',dc:'가격 채널(20)',vp:'매물대',auto:'자동 추세선',pat:'캔들 패턴'};
const CTD={candle:'캔들',hollow:'빈 캔들',ha:'헤이킨아시',bar:'바(OHLC)',line:'종가 선',area:'종가 면'};
const TOOLS=[['box','⬚','구간 확대 (오른쪽으로 네모=확대, 왼쪽으로=한 단계 축소)'],['pan','✋','끌어서 옆으로 이동'],['-'],
  ['trend','╱','추세선 (끌어서 그리기)'],['ray','↗','연장 추세선 (오른쪽 끝까지)'],['hline','─','수평선 (한 번 클릭)'],['hray','⇥','우측 수평선 (클릭한 곳부터 오른쪽)'],['vline','│','수직선 (한 번 클릭)'],
  ['chan','⫽','평행 채널 (끌어서 선 → 한 번 더 클릭해 폭)'],['fib','Fi','피보나치 되돌림 (고점↔저점 끌기)'],['fibx','Fx','피보나치 확장(목표가)'],['rect','▭','사각형'],['ell','◯','타원'],['text','T','글자 넣기'],['meas','↕','가격 변화 재기 (원·%·봉 수)'],['-'],
  ['mag','🧲','자석: 시가·고가·저가·종가에 붙이기'],['col','●','선 색 바꾸기'],['undo','↶','되돌리기 (Ctrl+Z)'],['del','⌫','고른 그림 지우기 (Delete)'],['clr','🗑','이 종목 그림 모두 지우기']];
const COLS=['#e8590c','#1c7ed6','#2b8a3e','#e0263a','#7048e8','#191f28'];
function bkScan(R,I){const n=R.length,Z=[],B=[];for(let i=4;i<n;i++){const r=R[i],p=R[i-1],rg=r.h-r.l||1e-9,bd=Math.abs(r.c-r.o);
    if(p.c<R[i-4].c&&r.c>r.o&&r.c>Math.max(p.o,p.c)&&bd>=rg*0.5)Z.push({i,lo:Math.min(r.l,p.l),hi:r.h,up:1,clean:(r.h-r.c)<=rg*0.15});
    else if(p.c>R[i-4].c&&r.c<r.o&&r.c<Math.min(p.o,p.c)&&bd>=rg*0.5)Z.push({i,lo:r.l,hi:Math.max(r.h,p.h),up:0,clean:(r.c-r.l)<=rg*0.15});
    if(i>=20){let ph=-1e18;for(let j=i-20;j<i;j++)ph=Math.max(ph,R[j].h);if(r.c>ph&&p.c<=ph){const strong=(r.h-r.c)<=rg*0.12&&bd>=rg*0.6&&r.c>r.o;B.push({i,lv:ph,strong,pb:[]})}}}
  Z.forEach(z=>{for(let j=z.i+1;j<n;j++){if(z.up?R[j].c<z.lo:R[j].c>z.hi){z.br=j;break}}});
  // 돌파 뒤 눌림: 돌파 후 다음 돌파 전까지, 2봉 양쪽보다 낮은 저점
  B.forEach((b,k)=>{const end=k+1<B.length?B[k+1].i:n;let hi=R[b.i].h,arm=true,lo=null;for(let i=b.i+1;i<end;i++){const a=(I.atr&&I.atr[i])||R[i].c*0.02;if(arm){if(R[i].h>hi)hi=R[i].h;else if(hi-R[i].l>=a*1.2){b.pb.push(i);lo=i;arm=false}}else{if(R[i].l<R[lo].l){b.pb[b.pb.length-1]=i;lo=i}if(R[i].c>hi){hi=R[i].h;arm=true}}}});
  return{Z,B}}
function mount(el,opt){opt=opt||{};
  const oldSub=LS('sub',null);
  const S={tf:opt.tf||'d',rows:[],I:null,n:LS('n',80),end:0,ma:LS('ma',[5,20,60,120]),hover:-1,mk:[],hx:null,hy:null,follow:true,yr:null,zh:[],rp:0,
    tool:LS('dm','box')==='pan'?'pan':'box',subs:LS('subs',oldSub&&oldSub!=='none'?[oldSub]:oldSub==='none'?[]:['macd']),ov:LS('ov',{bb:LS('bb',false)}),ct:LS('ct','candle'),log:LS('log',false),mag:LS('mag',true),col:LS('col',0),
    key:opt.key||'',dr:[],sel:null,und:[],over:false};
  const TU={t:[['t1','1'],['t3','3'],['t5','5'],['t10','10'],['t30','30']],n:[['1','1'],['3','3'],['5','5'],['10','10'],['15','15'],['30','30'],['45','45'],['60','60']]};
  const grp=tf=>/^t/.test(tf)?'t':/^\d+$/.test(tf)?'n':tf;S.lastU=LS('u',{t:'t1',n:'1'});
  const tfHtml=()=>{const g=grp(S.tf);return`<div class="kcseg kctf">${[['t','틱'],['n','분'],['d','일'],['w','주'],['m','월'],['y','년']].map(([k,n])=>`<button data-tg="${k}" class="${g===k?'on':''}" ${opt.only&&!opt.only.includes(k)?'disabled title="맥북 연결 프로그램이 켜져 있어야 볼 수 있어요"':''}>${n}</button>`).join('')}</div>${TU[g]?`<div class="kcseg kcu">${TU[g].map(([k,n])=>`<button data-tf="${k}" class="${S.tf===k?'on':''}">${n}${g==='t'?'틱':'분'}</button>`).join('')}</div>`:''}`};
  const pnHtml=()=>`<div class="kcpg"><h5>차트 모양</h5><div class="kcpb">${Object.entries(CTD).map(([k,n])=>`<button data-ct="${k}">${n}</button>`).join('')}</div></div>
    <div class="kcpg"><h5>가격 위에 겹쳐 보기</h5><div class="kcpb">${Object.entries(OVD).map(([k,n])=>`<button data-ov="${k}">${n}</button>`).join('')}</div></div>
    <div class="kcpg"><h5>아래 보조 지표 <small>최대 3칸 · 누른 순서대로</small></h5><div class="kcpb">${Object.entries(SUBD).map(([k,d])=>`<button data-sb="${k}">${d.n}</button>`).join('')}</div></div>
    <div class="kcpg"><h5>보기</h5><div class="kcpb"><button data-log>로그 눈금</button><button data-all>전체 기간 보기 (*)</button></div></div>
    <div class="kcpg kckeys"><h5>단축키 (차트 위에 마우스가 있을 때)</h5>＋/－ 확대·축소 · ←/→ 1봉 이동 (Shift=10봉) · Home 처음 · End 최근 · * 전체 · Delete 고른 그림 지우기 · Ctrl+Z 되돌리기 · Esc 도구 끄기</div>`;
  el.innerHTML=`<div class="kc"><div class="kcbar"><span class="kctfw">${tfHtml()}</span>
    <div class="kcseg kcma">${[5,10,20,60,120].map(n=>`<button data-ma="${n}" class="${S.ma.includes(n)?'on':''}" style="--c:${MAC[n]}">${n}</button>`).join('')}</div>
    <div class="kcseg kcq"><button data-ov="wb" title="김직선 트레이더 더블 볼린저: 20·2(종가) + 4·4(시가), 변곡·돌파 신호">더블볼린저</button><button data-ov="rt" title="마지막 큰 움직임의 25·50·75% 되돌림 + 22이평 괴리">되돌림</button><button data-ov="ob" title="분·틱봉: 9~10시 박스(고가·저가·중간), 전일 고가·저가, 당일 시가">시초박스</button><button data-ov="bk" title="돌파 캔들 꼬리·몇 번째 눌림·방향 바꾼 캔들 매물대 영역 + 5가지 점검표">돌파점검</button><button data-ov="bb">볼린저</button><button data-ov="ich">일목</button><button data-ov="vp">매물대</button></div>
    <div class="kcseg kcq"><button data-sb="macd">MACD</button><button data-sb="rsi">RSI</button><button data-sb="stoch">스토캐스틱</button></div>
    <button class="kcrs kcz kcpnb" data-pn>📊 지표·모양 ▾</button><button class="kcrs" data-rs title="처음 보기 (확대 풀기)">↺</button><button class="kcrs kcz" data-zi title="줌인 (+)">＋</button><button class="kcrs kcz" data-zo title="줌아웃 (−)">－</button>
    <div class="kcpn">${pnHtml()}</div></div>
   <div class="kcmain"><div class="kctools">${TOOLS.map(t=>t[0]==='-'?'<i></i>':`<button data-tool="${t[0]}" title="${t[2]}">${t[1]}</button>`).join('')}</div>
   <div class="kcwrap" tabindex="0"><canvas class="kccv"></canvas><div class="kcbox"></div><div class="kcinfo"></div><div class="kcmsg"></div><div class="kctip"></div></div></div><div class="kcsb"><i></i></div>
   <div class="kcchk"></div><div class="kchint"><span class="kcsrc"></span><span class="kchelp">왼쪽 도구로 선 그리기 · 오른쪽 방향 네모 = 확대 · 왼쪽 방향 네모 = 축소 · 휠 = 확대·축소 · 그림 누르면 선택(끌어 옮기기, 오른쪽 클릭 = 지우기) · 그림은 종목마다 저장돼요</span></div></div>`;
  const cv=el.querySelector('canvas'),wrap=el.querySelector('.kcwrap'),info=el.querySelector('.kcinfo'),msg=el.querySelector('.kcmsg'),tip=el.querySelector('.kctip'),pn=el.querySelector('.kcpn');let ctx=cv.getContext('2d'),W=0,H=0,L={};
  const RW=72,BH=22,LG=18,F='11px -apple-system,Segoe UI,Malgun Gothic,sans-serif';
  function size(){const w=wrap.clientWidth||800,h=(opt.height||460)+Math.max(0,S.subs.length-1)*90;const d=window.devicePixelRatio||1;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px'}ctx.setTransform(d,0,0,d,0,0);W=w;H=h;
    const ns=S.subs.length,pw=W-RW,ph=H-BH,vH=Math.round(ph*(ns>=2?0.12:0.15)),sH=Math.round(ph*(ns>=3?0.15:ns===2?0.17:0.2)),mainH=ph-vH-ns*sH;
    L={pw,ph,m:[0,mainH],v:[mainH,mainH+vH],sp:S.subs.map((k,j)=>({k,y0:mainH+vH+j*sH,y1:mainH+vH+(j+1)*sH}))}}
  function clampView(){const len=S.rows.length;S.n=Math.max(3,Math.min(1500,Math.round(S.n)));S.nv=Math.min(S.n,Math.max(3,len));if(S.follow)S.end=len;S.end=Math.max(Math.min(len,S.nv),Math.min(len,Math.round(S.end)));S.rp=S.end>=len&&!S.yr?(S.ov.ich?26:Math.max(2,Math.round(S.nv*0.04))):0}
  function vis(){const e=S.end,s=Math.max(0,e-S.n);return[s,e]}
  const bwf=()=>L.pw/(S.nv+S.rp);
  function lab(t,prev){const tf=S.tf;if(tf==='y')return t.slice(0,4);if(/^t/.test(tf)){return t.slice(11,19)}if(/^\d+$/.test(tf)){const d=t.slice(5,10).replace('-','/'),hm=t.slice(11,16);return!prev||prev.slice(0,10)!==t.slice(0,10)?d+' '+hm:hm}
    if(tf==='m')return t.slice(0,7).replace('-','.');if(tf==='w')return t.slice(2,10).replace(/-/g,'.');return!prev||prev.slice(0,7)!==t.slice(0,7)?t.slice(0,7).replace('-','.'):t.slice(8,10)}
  const tr=p=>S.log?Math.log(Math.max(p,1e-6)):p,itr=v=>S.log?Math.exp(v):v;
  let G={};// 현재 그림 좌표 변환
  // ── 그림 저장 ──
  const dkey=()=>'dr-'+(S.key||'_');function loadDr(){S.dr=S.key?LS(dkey(),[]):[];S.sel=null;S.und=[]}function saveDr(){if(S.key)SS(dkey(),S.dr)}function snap(){S.und.push(JSON.stringify(S.dr));if(S.und.length>50)S.und.shift()}
  function tIdx(pt){const ts=S.ts||[],T=tparse(pt.t);let lo=0,hi=ts.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(ts[m]<=T){r=m;lo=m+1}else hi=m-1}return(r<0?0:r)+(pt.o||0)}
  function mkPt(x,y){const R=S.rows,len=R.length,fi=G.s+x/G.bw-0.5;let i=Math.round(fi);let p=G.pAt(y);
    if(S.mag&&i>=0&&i<len){const r=R[i];let best=null,bd=14;[r.o,r.h,r.l,r.c].forEach(q=>{const d=Math.abs(G.Y(q)-y);if(d<bd){bd=d;best=q}});if(best!=null)p=best}
    if(i>len-1)return{t:R[len-1].t,o:i-(len-1),p};if(i<0)return{t:R[0].t,o:i,p};return{t:R[i].t,o:0,p}}
  const PX=pt=>({x:G.X(tIdx(pt)),y:G.Y(pt.p)});
  // ── 그리기 ──
  function draw(){size();clampView();ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);const R=S.rows,I=S.I;
    if(!R.length){msg.textContent=S.err||'차트 자료가 없어요';msg.style.display='flex';info.style.display='none';return}msg.style.display='none';
    const[s,e]=vis(),bw=bwf(),X=i=>(i-s+0.5)*bw,D=S.ct==='ha'?I.ha:R,O=S.ov;
    // 가격 범위
    let hi=-1e18,lo=1e18,vh=0;const inc=x=>{if(x!=null&&isFinite(x)){hi=Math.max(hi,x);lo=Math.min(lo,x)}};
    for(let i=s;i<e;i++){inc(D[i].h);inc(D[i].l);vh=Math.max(vh,R[i].v||0);S.ma.forEach(k=>inc(I.ma[k][i]));if(O.bb){inc(I.bbu[i]);inc(I.bbl[i])}if(O.env){inc(I.envu[i]);inc(I.envl[i])}if(O.dc){inc(I.dcu[i]);inc(I.dcl[i])}if(O.ich){inc(I.tenkan[i]);inc(I.kijun[i]);inc(I.spa[i]);inc(I.spb[i])}if(O.sar)inc(I.sar[i]);if(O.wb){inc(I.bbu[i]);inc(I.bbl[i]);inc(I.wbu[i]);inc(I.wbl[i])}}
    if(O.ich)for(let i=e;i<e+S.rp;i++){inc(I.spa[i]);inc(I.spb[i])}
    if(S.log){const a=Math.log(hi/lo)*0.08;hi*=Math.exp(a);lo/=Math.exp(a)}else{const pad=(hi-lo)*0.08||hi*0.01||1;hi+=pad;lo-=pad}if(S.yr){lo=S.yr[0];hi=S.yr[1]}S._Y={hi,lo};
    const[m0,m1]=L.m,Y=p=>m0+LG+(tr(hi)-tr(p))/(tr(hi)-tr(lo))*(m1-m0-LG-4),pAt=y=>itr(tr(hi)-(y-m0-LG)/(m1-m0-LG-4)*(tr(hi)-tr(lo)));
    G={s,e,bw,X,Y,pAt};
    ctx.font=F;ctx.textBaseline='middle';
    // 격자 + 가격 축
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,L.ph);ctx.clip();
    ctx.strokeStyle=GRID;ctx.lineWidth=1;ctx.fillStyle=AX;ctx.textAlign='left';const cy0=Y(R[R.length-1].c);ticks(lo,hi,6).forEach(v=>{const y=Math.round(Y(v))+.5;if(y<m0+LG||y>m1)return;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(L.pw,y);ctx.stroke();if(Math.abs(y-cy0)>13)ctx.fillText(N(v),L.pw+6,y)});
    // 시간 축 + 세로 격자
    const step=Math.max(1,Math.ceil(80/bw));ctx.textAlign='center';let pv=null;for(let i=s;i<e;i++){if((i-s)%step===0){const x=Math.round(X(i))+.5;ctx.strokeStyle=GRID;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,L.ph);ctx.stroke();ctx.fillStyle=AX;ctx.fillText(lab(R[i].t,pv),x,L.ph+BH/2);pv=R[i].t}}
    ctx.restore();
    // 영역 구분선
    ctx.strokeStyle='#c9ced6';[L.m[1],L.v[1],...L.sp.map(p=>p.y1)].forEach(y=>{ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(W,y+.5);ctx.stroke()});ctx.beginPath();ctx.moveTo(L.pw+.5,0);ctx.lineTo(L.pw+.5,L.ph);ctx.stroke();
    ctx.save();ctx.beginPath();ctx.rect(0,m0,L.pw,m1-m0);ctx.clip();
    // 매물대 (가격대별 거래량)
    if(O.vp){const nb=24,bins=new Array(nb).fill(0),ub=new Array(nb).fill(0),cur=R[R.length-1].c;for(let i=s;i<e;i++){const r=R[i],a=Math.max(lo,r.l),b=Math.min(hi,r.h);if(b<a)continue;const ia=Math.floor((a-lo)/(hi-lo)*nb),ib=Math.min(nb-1,Math.floor((b-lo)/(hi-lo)*nb)),cnt=ib-ia+1;for(let k=Math.max(0,ia);k<=ib;k++){bins[k]+=(r.v||0)/cnt;if(r.c>=r.o)ub[k]+=(r.v||0)/cnt}}
      const mx=Math.max(...bins)||1,tot=bins.reduce((a,b)=>a+b,0)||1,mi=bins.indexOf(mx);for(let k=0;k<nb;k++){const pa=lo+(hi-lo)*k/nb,pb=lo+(hi-lo)*(k+1)/nb,y1=Y(pb),y2=Y(pa),w=bins[k]/mx*L.pw*0.28;ctx.fillStyle=k===mi?'rgba(224,38,58,.28)':(pa+pb)/2>cur?'rgba(29,95,216,.13)':'rgba(224,38,58,.12)';ctx.fillRect(0,y1+1,w,Math.max(1,y2-y1-2));
        if(w>40||k===mi){ctx.fillStyle=k===mi?UP:AX;ctx.textAlign='left';ctx.font='10px sans-serif';ctx.fillText((bins[k]/tot*100).toFixed(1)+'%',w+3,(y1+y2)/2);ctx.font=F}}}
    // 일목 구름
    if(O.ich){for(let i=s;i<e+S.rp-1;i++){const a1=I.spa[i],b1=I.spb[i],a2=I.spa[i+1],b2=I.spb[i+1];if([a1,b1,a2,b2].some(x=>x==null))continue;ctx.fillStyle=a1>=b1?'rgba(224,38,58,.10)':'rgba(29,95,216,.10)';ctx.beginPath();ctx.moveTo(X(i),Y(a1));ctx.lineTo(X(i+1),Y(a2));ctx.lineTo(X(i+1),Y(b2));ctx.lineTo(X(i),Y(b1));ctx.fill()}
      line(I.spa,s,e+S.rp,X,Y,'#e8590c',1);line(I.spb,s,e+S.rp,X,Y,'#1c7ed6',1);line(I.tenkan,s,e,X,Y,'#e0263a',1.2);line(I.kijun,s,e,X,Y,'#2b8a3e',1.2);line(I.chikou,s,e,X,Y,'#868e96',1,[2,2])}
    // 밴드들
    const band=(u,l,c,fill)=>{ctx.fillStyle=fill;ctx.beginPath();let st=false;for(let i=s;i<e;i++){if(u[i]==null)continue;const x=X(i);st?ctx.lineTo(x,Y(u[i])):ctx.moveTo(x,Y(u[i]));st=true}for(let i=e-1;i>=s;i--){if(l[i]==null)continue;ctx.lineTo(X(i),Y(l[i]))}ctx.fill();line(u,s,e,X,Y,c,1,[4,3]);line(l,s,e,X,Y,c,1,[4,3])};
    if(O.bb){band(I.bbu,I.bbl,'#7c8aa0','rgba(124,138,160,.08)');line(I.bbm,s,e,X,Y,'#b0b8c4',1,[4,3])}
    if(O.env)band(I.envu,I.envl,'#c92a2a','rgba(201,42,42,.04)');if(O.dc)band(I.dcu,I.dcl,'#0b7285','rgba(11,114,133,.05)');
    if(O.wb){line(I.bbu,s,e,X,Y,'#868e96',1.3);line(I.bbl,s,e,X,Y,'#868e96',1.3);line(I.bbm,s,e,X,Y,'#adb5bd',1,[4,3]);line(I.wbu,s,e,X,Y,'#e0263a',1.3);line(I.wbl,s,e,X,Y,'#e0263a',1.3)}
    // 봉
    const cw=Math.max(1,Math.min(14,bw*0.7));
    if(S.ct==='line'||S.ct==='area'){const c=R.map(r=>r.c);if(S.ct==='area'){ctx.fillStyle='rgba(49,130,246,.12)';ctx.beginPath();ctx.moveTo(X(s),m1);for(let i=s;i<e;i++)ctx.lineTo(X(i),Y(c[i]));ctx.lineTo(X(e-1),m1);ctx.fill()}line(c,s,e,X,Y,'#3182f6',1.8)}
    else for(let i=s;i<e;i++){const r=D[i],up=S.ct==='ha'?r.c>=r.o:r.c>=r.o,x=X(i),col=up?UP:DN,xr=Math.round(x)+.5;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=1;
      if(S.ct==='bar'){ctx.lineWidth=Math.max(1,Math.min(2,bw/6));ctx.beginPath();ctx.moveTo(xr,Y(r.h));ctx.lineTo(xr,Y(r.l));ctx.moveTo(xr-cw/2,Y(r.o));ctx.lineTo(xr,Y(r.o));ctx.moveTo(xr,Y(r.c));ctx.lineTo(xr+cw/2,Y(r.c));ctx.stroke();ctx.lineWidth=1;continue}
      const y1=Y(Math.max(r.o,r.c)),y2=Y(Math.min(r.o,r.c)),hh=Math.max(1,y2-y1);ctx.beginPath();ctx.moveTo(xr,Y(r.h));ctx.lineTo(xr,y1);ctx.moveTo(xr,y1+hh);ctx.lineTo(xr,Y(r.l));ctx.stroke();
      if(S.ct==='hollow'&&up&&cw>3){ctx.fillStyle='#fff';ctx.fillRect(Math.round(x-cw/2)+.5,Math.round(y1)+.5,Math.round(cw)-1,Math.max(1,Math.round(hh)-1));ctx.strokeRect(Math.round(x-cw/2)+.5,Math.round(y1)+.5,Math.round(cw)-1,Math.max(1,Math.round(hh)-1))}
      else ctx.fillRect(Math.round(x-cw/2),Math.round(y1),Math.max(1,Math.round(cw)),Math.max(1,Math.round(hh)))}
    // 이동평균
    S.ma.forEach(k=>line(I.ma[k],s,e,X,Y,MAC[k],1.4));
    // SAR
    if(O.sar)for(let i=s;i<e;i++){if(I.sar[i]==null)continue;ctx.fillStyle=I.sarUp[i]?UP:DN;ctx.beginPath();ctx.arc(X(i),Y(I.sar[i]),Math.max(1.5,Math.min(3,bw/4)),0,7);ctx.fill()}
    // 자동 추세선
    if(O.auto){const k=Math.max(2,Math.round(S.nv/40)),ph=[],pl=[];for(let i=s+k;i<e-k;i++){let isH=true,isL=true;for(let j=i-k;j<=i+k;j++){if(R[j].h>R[i].h)isH=false;if(R[j].l<R[i].l)isL=false}if(isH)ph.push(i);if(isL)pl.push(i)}
      const ext=(a,b,pa,pb,c)=>{if(b===a)return;const x2=e-1+S.rp,p2=pa+(pb-pa)*(x2-a)/(b-a);ctx.strokeStyle=c;ctx.lineWidth=1.6;ctx.setLineDash([6,3]);ctx.beginPath();ctx.moveTo(X(a),Y(pa));ctx.lineTo(X(x2),Y(p2));ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1;ctx.fillStyle=c;ctx.textAlign='right';ctx.font='bold 10px sans-serif';ctx.fillText((c===UP?'저항 ':'지지 ')+N(pa+(pb-pa)*(e-1-a)/(b-a)),L.pw-4,Y(p2)+(c===UP?-8:8));ctx.font=F};
      if(ph.length>=2){const a=ph[ph.length-2],b=ph[ph.length-1];ext(a,b,R[a].h,R[b].h,UP)}if(pl.length>=2){const a=pl[pl.length-2],b=pl[pl.length-1];ext(a,b,R[a].l,R[b].l,DN)}}
    // 캔들 패턴
    if(O.pat&&bw>=5){ctx.font='bold 10px sans-serif';ctx.textAlign='center';for(let i=Math.max(s,1);i<e;i++){const r=R[i],p=R[i-1],bd=Math.abs(r.c-r.o),rg=r.h-r.l||1,lw=Math.min(r.o,r.c)-r.l,uw=r.h-Math.max(r.o,r.c);let t=null,up=true;
      const q=R[Math.max(0,i-5)],dnT=p.c<q.c*0.98,upT=p.c>q.c*1.02,big=bd>=(I.atr&&I.atr[i]||rg)*0.6;
      if(dnT&&big&&p.c<p.o&&r.c>r.o&&r.c>=p.o&&r.o<=p.c&&bd>Math.abs(p.c-p.o)){t='상승장악'}else if(upT&&big&&p.c>p.o&&r.c<r.o&&r.o>=p.c&&r.c<=p.o&&bd>Math.abs(p.c-p.o)){t='하락장악';up=false}
      else if(dnT&&lw>=bd*2.2&&uw<=bd*0.5&&bd/rg>0.08){t='망치'}else if(upT&&uw>=bd*2.2&&lw<=bd*0.5&&bd/rg>0.08){t='유성';up=false}else if(bw>=9&&bd<=rg*0.06&&rg>r.c*0.01){t='도지';up=null}
      if(!t)continue;ctx.fillStyle=up==null?'#868e96':up?UP:DN;ctx.fillText(t,X(i),up===false?Y(r.h)-8:Y(r.l)+9)}ctx.font=F}
    // 더블 볼린저 신호
    if(O.wb){const WN={'rv+':['변곡 매수',UP,0],'rv-':['변곡 매도',DN,1],'bo+':['진짜 돌파↑',UP,1],'bo-':['진짜 이탈↓',DN,0],'fk+':['가짜 돌파?','#f08c00',1],'fk-':['가짜 이탈?','#f08c00',0]};ctx.font='bold 10px sans-serif';ctx.textAlign='center';
      for(let i=s;i<e;i++){const k=I.wbs[i];if(!k)continue;const[t,c,top]=WN[k],x=X(i),y=top?Y(R[i].h)-10:Y(R[i].l)+10;ctx.fillStyle=c;ctx.beginPath();if(top){ctx.moveTo(x,y+6);ctx.lineTo(x-4,y);ctx.lineTo(x+4,y)}else{ctx.moveTo(x,y-6);ctx.lineTo(x-4,y);ctx.lineTo(x+4,y)}ctx.fill();if(bw>=7||i===e-1)ctx.fillText(t,x,top?y-7:y+8)}ctx.font=F}
    // 돌파·눌림·매물대 영역 (김직선)
    if(O.bk){const K=S.bk||(S.bk=bkScan(R,I));K.Z.filter(z=>z.i<e&&(z.br==null||z.br>=s)).slice(-4).forEach(z=>{const x0=Math.max(0,X(z.i)-bw/2),x9=z.br!=null&&z.br<e?X(z.br):L.pw,y1=Y(z.hi),y2=Y(z.lo);ctx.fillStyle=z.up?'rgba(224,38,58,.08)':'rgba(29,95,216,.08)';ctx.fillRect(x0,y1,x9-x0,y2-y1);ctx.strokeStyle=z.up?'rgba(224,38,58,.35)':'rgba(29,95,216,.35)';ctx.setLineDash([3,3]);ctx.strokeRect(x0,y1,x9-x0,y2-y1);ctx.setLineDash([]);ctx.fillStyle=z.up?UP:DN;ctx.font='10px sans-serif';ctx.textAlign='left';ctx.fillText((z.up?'매물대 영역(지지)':'매물대 영역(저항)')+(z.clean?'':' · 꼬리 있음'),x0+3,y1+7);ctx.font=F});
      ctx.font='bold 10px sans-serif';ctx.textAlign='center';K.B.forEach(b=>{if(b.i<s||b.i>=e)return;const x=X(b.i),y=Y(R[b.i].h)-14;ctx.fillStyle=b.strong?UP:'#f08c00';ctx.fillText(b.strong?'돌파 강(꼬리 없음)':'꼬리 돌파 약',x,y);ctx.strokeStyle=ctx.fillStyle;ctx.setLineDash([2,2]);ctx.beginPath();ctx.moveTo(x-bw*3,Y(b.lv));ctx.lineTo(x+bw*2,Y(b.lv));ctx.stroke();ctx.setLineDash([]);
        b.pb.forEach((i,k)=>{if(i<s||i>=e)return;ctx.fillStyle=k===0?'#2b8a3e':k===1?'#e67700':'#c92a2a';ctx.fillText(`${k+1}차 눌림${k>=2?' ⚠ 패스':''}`,X(i),Y(R[i].l)+12)})});ctx.font=F}
    // 장 첫 1시간 박스 + 전일 고가·저가·당일 시가 (분·틱봉)
    if(O.ob&&/^\d+$|^t/.test(S.tf)){const D={};for(let i=Math.max(0,s-400);i<e;i++){const d=R[i].t.slice(0,10);(D[d]=D[d]||{a:i,b:i,h:-1e18,l:1e18,fh:-1e18,fl:1e18,o:R[i].o}).b=i;const g=D[d];g.h=Math.max(g.h,R[i].h);g.l=Math.min(g.l,R[i].l);const hm=R[i].t.slice(11,16);if(hm>='09:00'&&hm<'10:00'){g.fh=Math.max(g.fh,R[i].h);g.fl=Math.min(g.fl,R[i].l)}}
      const ks=Object.keys(D).sort();ks.forEach((d,j)=>{const g=D[d];if(g.b<s)return;const x0=Math.max(0,X(g.a)-bw/2),x1=Math.min(L.pw,X(g.b)+bw/2),hl=(p,c,dash,t)=>{const y=Y(p);ctx.strokeStyle=c;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();ctx.setLineDash([]);if(t){ctx.fillStyle=c;ctx.textAlign='left';ctx.font='bold 10px sans-serif';ctx.fillText(t+' '+N(p),x0+3,y-7);ctx.font=F}};
        if(g.fh>-1e17){ctx.fillStyle='rgba(121,80,242,.06)';ctx.fillRect(x0,Y(g.fh),x1-x0,Y(g.fl)-Y(g.fh));hl(g.fh,'#7950f2',[],'첫 1시간 고가');hl(g.fl,'#7950f2',[],'첫 1시간 저가');hl((g.fh+g.fl)/2,'#b197fc',[4,3],'중간')}
        hl(g.o,'#495057',[2,2],'시가');const pv=D[ks[j-1]];if(pv){hl(pv.h,'#e0263a',[6,3],'전일 고가');hl(pv.l,'#1d5fd8',[6,3],'전일 저가')}})}
    // 되돌림 25·50·75%
    if(O.rt){const a0=Math.max(s,e-Math.min(80,e-s));let hI=a0,lI=a0;for(let i=a0;i<e;i++){if(R[i].h>R[hI].h)hI=i;if(R[i].l<R[lI].l)lI=i}if(hI!==lI){const down=hI<lI,H_=R[hI].h,L_=R[lI].l,x0=X(Math.min(hI,lI));
      [[0,'0%'],[.25,'25% 되돌림 · 단타 목표 (90%)'],[.5,'50% · (60%)'],[.75,'75% · 넘으면 추세 전환 (20%)'],[1,'100%']].forEach(([f,t])=>{const p=down?L_+(H_-L_)*f:H_-(H_-L_)*f,y=Y(p);ctx.strokeStyle=f===.25?'#2b8a3e':f===.75?'#c92a2a':'#7950f2';ctx.globalAlpha=f===0||f===1?.5:.9;ctx.lineWidth=f===.25?1.6:1;ctx.setLineDash(f===0||f===1?[2,3]:[6,3]);ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(L.pw,y);ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1;ctx.fillStyle=ctx.strokeStyle;ctx.textAlign='right';ctx.font='bold 10px sans-serif';ctx.fillText(`${t} ${N(p)}`,L.pw-4,y-7);ctx.font=F;ctx.globalAlpha=1})}}
    // 최고·최저 표시
    let hiI=s,loI=s;for(let i=s;i<e;i++){if(R[i].h>R[hiI].h)hiI=i;if(R[i].l<R[loI].l)loI=i}const cur=R[R.length-1].c;
    const hl=(i,p,top)=>{const x=X(i),y=Y(p),t=`${top?'최고':'최저'} ${N(p)} (${cur?((p/cur-1)*100>=0?'+':'')+((p/cur-1)*100).toFixed(2)+'%':''})`;ctx.font='bold 11px -apple-system,Segoe UI,Malgun Gothic,sans-serif';const tw=ctx.measureText(t).width,left=x+tw+14>L.pw;ctx.fillStyle=top?UP:DN;ctx.strokeStyle=ctx.fillStyle;
      const ty=top?y-9:y+9;ctx.beginPath();ctx.moveTo(x,y+(top?-2:2));ctx.lineTo(left?x-8:x+8,ty);ctx.stroke();ctx.textAlign=left?'right':'left';ctx.fillText(t,left?x-10:x+10,ty);ctx.font=F};
    hl(hiI,R[hiI].h,1);hl(loI,R[loI].l,0);
    // 사고판 표시
    S.mk.forEach(m=>{if(m.i<s||m.i>=e)return;const x=X(m.i),b=m.side==='buy',y=b?Y(R[m.i].l)+14:Y(R[m.i].h)-14;ctx.fillStyle=b?UP:DN;ctx.beginPath();if(b){ctx.moveTo(x,y-8);ctx.lineTo(x-6,y+2);ctx.lineTo(x+6,y+2)}else{ctx.moveTo(x,y+8);ctx.lineTo(x-6,y-2);ctx.lineTo(x+6,y-2)}ctx.fill();ctx.textAlign='center';ctx.font='bold 10px sans-serif';ctx.fillText(b?'매수':'매도',x,b?y+11:y-11);ctx.font=F});
    // 사용자 그림
    S.dr.forEach(d=>shape(d,d===S.sel));if(S.cur)shape(S.cur,true);
    ctx.restore();
    // 그림 가격표 (수평선)
    S.dr.forEach(d=>{if(d.ty!=='hline'&&d.ty!=='hray')return;const y=Y(d.pts[0].p);if(y<m0+LG||y>m1)return;ctx.fillStyle=d.c;ctx.fillRect(L.pw+1,y-8,RW-2,16);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(N(d.pts[0].p),L.pw+6,y)});
    // 현재가 줄
    const last=R[R.length-1],prev=R[R.length-2],cy=Y(last.c);if(cy>m0+LG&&cy<m1){const col=!prev||last.c>=prev.c?UP:DN;ctx.setLineDash([3,3]);ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(0,Math.round(cy)+.5);ctx.lineTo(L.pw,Math.round(cy)+.5);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=col;ctx.fillRect(L.pw+1,cy-9,RW-2,18);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.font='bold 11px -apple-system,Segoe UI,sans-serif';ctx.fillText(N(last.c),L.pw+6,cy);ctx.font=F}
    // 거래량
    const[v0,v1]=L.v,VY=q=>v1-2-(q/(vh||1))*(v1-v0-16);ctx.save();ctx.beginPath();ctx.rect(0,v0,L.pw,v1-v0);ctx.clip();for(let i=s;i<e;i++){const r=R[i],up=i>0?r.c>=R[i-1].c:r.c>=r.o;ctx.fillStyle=up?'rgba(224,38,58,.55)':'rgba(29,95,216,.55)';const y=VY(r.v||0);ctx.fillRect(X(i)-cw/2,y,cw,v1-2-y)}
    line(I.vma5,s,e,X,VY,MAC[5],1);line(I.vma20,s,e,X,VY,MAC[20],1);ctx.restore();ctx.fillStyle=AX;ctx.textAlign='left';ctx.fillText(NV(vh),L.pw+6,v0+10);
    // 보조 지표 칸들
    S.pm={};L.sp.forEach(P=>{const d=SUBD[P.k];if(!d)return;let lo2,hi2;if(d.rng){[lo2,hi2]=d.rng}else{lo2=1e18;hi2=-1e18;for(let i=s;i<e;i++){d.L.forEach(([k])=>{const x=I[k][i];if(x!=null){lo2=Math.min(lo2,x);hi2=Math.max(hi2,x)}});if(d.hist&&I[d.hist][i]!=null){lo2=Math.min(lo2,I[d.hist][i]);hi2=Math.max(hi2,I[d.hist][i])}}
        if(d.sym){const m=Math.max(Math.abs(lo2),Math.abs(hi2))||1;lo2=-m;hi2=m}if(!(hi2>lo2)){hi2=(hi2>-1e17?hi2:0)+1;lo2=hi2-2}const pd=(hi2-lo2)*0.08;hi2+=pd;lo2-=pd}
      const sy=q=>P.y0+14+(hi2-q)/(hi2-lo2)*(P.y1-P.y0-18);S.pm[P.k]={y0:P.y0,y1:P.y1,lo:lo2,hi:hi2,big:d.big};
      ctx.save();ctx.beginPath();ctx.rect(0,P.y0,L.pw,P.y1-P.y0);ctx.clip();
      (d.ref||[]).forEach(v=>{if(v<lo2||v>hi2)return;const y=Math.round(sy(v))+.5;ctx.strokeStyle=GRID;ctx.setLineDash(v===50||v===0||v===100?[]:[3,3]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(L.pw,y);ctx.stroke();ctx.setLineDash([])});
      if(d.hist)for(let i=s;i<e;i++){const o=I[d.hist][i];if(o==null)continue;ctx.fillStyle=o>=0?'rgba(224,38,58,.45)':'rgba(29,95,216,.45)';const y0=sy(0),y=sy(o);ctx.fillRect(X(i)-cw/2,Math.min(y,y0),cw,Math.abs(y-y0))}
      d.L.forEach(([k,c],j)=>line(I[k],s,e,X,sy,c,j?1:1.4));ctx.restore();
      ctx.fillStyle=AX;ctx.textAlign='left';(d.ref&&d.ref.length?d.ref:[lo2+(hi2-lo2)*0.2,hi2-(hi2-lo2)*0.2]).forEach(v=>{if(v<lo2||v>hi2)return;ctx.fillText(d.big?NV(v):fmt(v),L.pw+6,sy(v))})});
    // 범례(마우스 있는 봉 또는 마지막 봉)
    const hi_=S.hover>=0?S.hover:R.length-1;ctx.textAlign='left';let lx=6;const lg=(t,c,y)=>{ctx.fillStyle=c;ctx.fillText(t,lx,y);lx+=ctx.measureText(t).width+12};
    const un=/^t/.test(S.tf)?'틱':/^\d+$/.test(S.tf)?'분':S.tf==='w'?'주':S.tf==='m'?'월':S.tf==='y'?'년':'일';
    if(S.ct!=='candle')lg(CTD[S.ct],TXT,m0+9);S.ma.forEach(k=>lg(`${k}${un} ${N(I.ma[k][hi_])}`,MAC[k],m0+9));if(O.bb)lg(`볼린저 ${N(I.bbu[hi_])} / ${N(I.bbl[hi_])}`,'#7c8aa0',m0+9);if(O.env)lg(`엔벨로프 ${N(I.envu[hi_])} / ${N(I.envl[hi_])}`,'#c92a2a',m0+9);
    if(O.ich)lg(`일목 전환 ${N(I.tenkan[hi_])} 기준 ${N(I.kijun[hi_])}`,'#2b8a3e',m0+9);if(O.sar)lg(`SAR ${N(I.sar[hi_])}`,I.sarUp[hi_]?UP:DN,m0+9);if(O.dc)lg(`채널 ${N(I.dcu[hi_])} / ${N(I.dcl[hi_])}`,'#0b7285',m0+9);if(O.wb)lg(`더블볼린저 20·2 ${N(I.bbu[hi_])}/${N(I.bbl[hi_])} · 4·4 ${N(I.wbu[hi_])}/${N(I.wbl[hi_])}`,'#e0263a',m0+9);if(O.rt&&I.ma22[hi_])lg(`22이평 괴리 ${((R[hi_].c/I.ma22[hi_]-1)*100).toFixed(2)}%`,'#7950f2',m0+9);
    lx=6;lg('거래량 '+NV(R[hi_].v||0),TXT,v0+9);lg('5평균 '+NV(I.vma5[hi_]||0),MAC[5],v0+9);lg('20평균 '+NV(I.vma20[hi_]||0),MAC[20],v0+9);
    L.sp.forEach(P=>{const d=SUBD[P.k];lx=6;d.L.forEach(([k,c,nm])=>lg(nm+' '+(d.big?NV(I[k][hi_]):fmt(I[k][hi_])),c,P.y0+9));if(d.hist)lg('오실레이터 '+fmt(I[d.hist][hi_]),AX,P.y0+9);ctx.fillStyle='#adb5bd';ctx.textAlign='right';ctx.fillText('✕',L.pw-6,P.y0+9);ctx.textAlign='left'});
    // 십자선
    if(S.hover>=0&&S.hy!=null){const x=Math.round(X(S.hover))+.5,y=Math.round(S.hy)+.5;ctx.strokeStyle='#5f6b7a';ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,L.ph);ctx.moveTo(0,y);ctx.lineTo(L.pw,y);ctx.stroke();ctx.setLineDash([]);
      let yl=null;if(S.hy>=m0+LG&&S.hy<=m1)yl=N(pAt(S.hy));else if(S.hy>=v0&&S.hy<=v1)yl=NV((v1-2-S.hy)/(v1-v0-16)*vh);else{const P=L.sp.find(P=>S.hy>=P.y0&&S.hy<=P.y1);if(P&&S.pm[P.k]){const q=S.pm[P.k],val=q.hi-(S.hy-P.y0-14)/(P.y1-P.y0-18)*(q.hi-q.lo);yl=q.big?NV(val):fmt(val)}}
      if(yl){ctx.fillStyle='#333d4b';ctx.fillRect(L.pw+1,y-9,RW-2,18);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(yl,L.pw+6,y)}
      const tl=R[S.hover].t,tw=ctx.measureText(tl).width+12;ctx.fillStyle='#333d4b';ctx.fillRect(Math.min(L.pw-tw,Math.max(0,x-tw/2)),L.ph+2,tw,BH-4);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(tl,Math.min(L.pw-tw/2,Math.max(tw/2,x)),L.ph+BH/2);
      const r=R[S.hover],p=R[S.hover-1],chg=p?(r.c/p.c-1)*100:0,cl=v=>p?(v>=p.c?UP:DN):TXT,pc=v=>p?` <small>${(v/p.c-1)*100>=0?'+':''}${((v/p.c-1)*100).toFixed(2)}%</small>`:'';
      info.innerHTML=`<b>${tl}</b><div><span>시가</span><em style="color:${cl(r.o)}">${N(r.o)}${pc(r.o)}</em></div><div><span>고가</span><em style="color:${cl(r.h)}">${N(r.h)}${pc(r.h)}</em></div><div><span>저가</span><em style="color:${cl(r.l)}">${N(r.l)}${pc(r.l)}</em></div><div><span>종가</span><em style="color:${cl(r.c)}">${N(r.c)}${pc(r.c)}</em></div><div><span>대비</span><em style="color:${chg>=0?UP:DN}">${p?(r.c-p.c>=0?'▲':'▼')+N(Math.abs(r.c-p.c))+' ('+(chg>=0?'+':'')+chg.toFixed(2)+'%)':'-'}</em></div><div><span>거래량</span><em>${N(r.v)}</em></div><div><span>거래대금</span><em>${NV((r.v||0)*r.c)}${/^[A-Z][A-Z.\-]{0,9}$/.test(S.key||'')?' 달러':'원'}</em></div>${S.subs.map(k=>{const d=SUBD[k];return`<div><span>${d.n}</span><em>${d.big?NV(I[d.L[0][0]][S.hover]):fmt(I[d.L[0][0]][S.hover])}</em></div>`}).join('')}`;
      info.style.display='block';info.style.left=(S.hx>L.pw/2?8:L.pw-info.offsetWidth-8)+'px'}else info.style.display='none'}
  function chk(){const box=el.querySelector('.kcchk');if(!S.ov.bk||!S.rows.length){if(box.innerHTML)box.innerHTML='';return}const R=S.rows,I=S.I,K=S.bk||(S.bk=bkScan(R,I)),n=R.length,c=R[n-1].c,ma=I.ma[20][n-1];
    const b=K.B.filter(x=>x.i>=n-60).pop(),z=K.Z.filter(x=>x.up&&x.br==null&&x.lo<=c).pop(),zl=K.Z[K.Z.length-1];
    let inV=0,tv=0;if(ma){const a=Math.min(ma,c),bb=Math.max(ma,c);for(let i=Math.max(0,n-60);i<n;i++){const tp=(R[i].h+R[i].l+R[i].c)/3,v=R[i].v||0;tv+=v;if(tp>=a&&tp<=bb)inV+=v}}const dens=tv?inV/tv*100:0,gap=ma?(c/ma-1)*100:0;
    const it=[[b?b.strong:null,'① 돌파 캔들이 강한가',b?(b.strong?`${R[b.i].t.slice(0,16)} 돌파 · 몸통 꽉 참, 윗꼬리 없음`:`${R[b.i].t.slice(0,16)} 돌파 · 꼬리 달린 약한 돌파 → 초보는 패스`):'최근 60봉 안에 20봉 고점 돌파 없음'],
      [ma?dens>=25:null,'② 20이평과 가격 사이 매물대',ma?`이격 ${gap>=0?'+':''}${gap.toFixed(1)}% · 그 사이 거래량 ${dens.toFixed(0)}% ${dens>=25?'(촘촘 = 철근 있음)':'(텅 빔 = 눌림 진입 위험)'}`:'자료 부족'],
      [z?true:null,'③ 선 말고 영역으로 본 매물대',z?`${N(z.lo)}~${N(z.hi)} (방향 바꾼 캔들 ${R[z.i].t.slice(0,10)})`:'아래쪽 매물대 영역 없음'],
      [b?b.pb.length<=1:null,'④ 지금 몇 번째 눌림인가',b?(b.pb.length===0?'아직 눌림 없음 (돌파 직후)':`${b.pb.length}차 눌림${b.pb.length===1?' = 승률 높은 자리':b.pb.length===2?' = 조심':' = 패스, 다음 돌파 기다리기'}`):'돌파가 없어 해당 없음'],
      [zl?zl.clean:null,'⑤ 방향 바꾼 캔들이 깔끔히 마감했나',zl?`${R[zl.i].t.slice(0,10)} ${zl.up?'올림':'내림'} 전환 · ${zl.clean?'반대 꼬리 없음 → 비중 그대로':'반대 꼬리 있음 → 비중 줄이기'}`:'없음']];
    const ok=it.filter(x=>x[0]===true).length,html=`<div class="kcck-h"><b>김직선 5가지 점검</b> <span class="${ok>=4?'g':ok>=2?'m':'b'}">${ok}/5 통과</span><small>매매 전 체크리스트 · 사라는 추천 아님</small></div><div class="kcck-l">${it.map(([v,t,d])=>`<div class="${v===true?'g':v===false?'b':'n'}"><i>${v===true?'✓':v===false?'✕':'–'}</i><b>${t}</b><span>${d}</span></div>`).join('')}</div>`;
    const k=n-1,r=R[k],bd=Math.abs(r.c-r.o),m22=sma(R.map(x=>x.c),22),m120=I.ma[120],m20=I.ma[20];let pl=[];for(let i=Math.max(2,n-62);i<n-2;i++){if(R[i].l<=R[i-1].l&&R[i].l<=R[i-2].l&&R[i].l<=R[i+1].l&&R[i].l<=R[i+2].l)pl.push(i)}
    let tl=null;if(pl.length>=2){const a=pl[pl.length-2],b2=pl[pl.length-1];if(b2!==a)tl=R[a].l+(R[b2].l-R[a].l)*(k-a)/(b2-a)}
    const touch=[k,k-1,k-2].some(i=>i>=0&&I.bbl[i]!=null&&I.wbl[i]!=null&&R[i].l<=Math.min(I.bbl[i],I.wbl[i]));
    const s7=[[r.c>=r.o,'봉 색이 양봉 (매수 쪽만)'],[m22[k]!=null&&m120[k]!=null?m22[k]>m120[k]:null,'22이평 > 120이평 (정배열)'],[m120[k]!=null?r.c>m120[k]:null,'가격이 120이평 위'],[m20[k]!=null&&m20[k-1]!=null?m20[k]>=m20[k-1]:null,'20이평이 오르는 중'],[tl!=null?r.c>tl:null,'자동 지지 추세선 위'+(tl!=null?` (${N(tl)})`:'')],[Math.min(r.o,r.c)-r.l>=Math.max(bd,1e-9)*2,'아래꼬리 ≥ 몸통 2배'],[touch,'최근 3봉 안에 두 볼린저 아래 띠 동시 터치']];
    const sc7=s7.filter(x=>x[0]===true).length,h7=`<div class="kcck-h" style="margin-top:10px"><b>진입 전 7가지 점검 (매수 쪽)</b> <span class="${sc7>=5?'g':sc7>=3?'m':'b'}">${sc7}/7 · ${Math.round(sc7/7*100)}%</span><small>5개(70%) 이상일 때만 들어가기 · 영상 "종이 1장"</small></div><div class="kcck-l">${s7.map(([v,t],j)=>`<div class="${v===true?'g':v===false?'b':'n'}"><i>${v===true?'✓':v===false?'✕':'–'}</i><b>${j+1}. ${t}</b><span></span></div>`).join('')}</div>`;
    const full=html+h7;if(box.innerHTML!==full)box.innerHTML=full}
  function fmt(x){if(x==null||!isFinite(x))return'-';const a=Math.abs(x);return a>=1000?N(x):a>=100?x.toFixed(1):x.toFixed(2)}
  function line(a,s,e,X,Y,c,w,dash){ctx.strokeStyle=c;ctx.lineWidth=w||1;if(dash)ctx.setLineDash(dash);ctx.beginPath();let st=false;for(let i=s;i<e;i++){if(a[i]==null){st=false;continue}const x=X(i),y=Y(a[i]);st?ctx.lineTo(x,y):ctx.moveTo(x,y);st=true}ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1}
  // ── 사용자 그림 모양 ──
  const FIB=[0,.236,.382,.5,.618,.786,1],FIBX=[0,.618,1,1.272,1.618,2.618];
  function chanOff(d){if(d.pts.length<3)return 0;const i0=tIdx(d.pts[0]),i1=tIdx(d.pts[1]),i2=tIdx(d.pts[2]);const base=i1===i0?d.pts[0].p:d.pts[0].p+(d.pts[1].p-d.pts[0].p)*(i2-i0)/(i1-i0);return d.pts[2].p-base}
  function geo(d){const a=PX(d.pts[0]),b=d.pts[1]?PX(d.pts[1]):a;return{a,b}}
  function shape(d,sel){const{a,b}=geo(d);ctx.strokeStyle=d.c;ctx.fillStyle=d.c;ctx.lineWidth=sel?2.2:1.5;ctx.font='bold 11px -apple-system,Segoe UI,Malgun Gothic,sans-serif';ctx.textBaseline='middle';
    const seg=(p,q)=>{ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()};
    const extTo=(p,q,xe)=>{if(q.x===p.x)return q;return{x:xe,y:p.y+(q.y-p.y)*(xe-p.x)/(q.x-p.x)}};
    switch(d.ty){
      case'trend':seg(a,b);{const ch=(d.pts[1].p/d.pts[0].p-1)*100;if(sel){ctx.textAlign='left';ctx.fillText(`${ch>=0?'+':''}${ch.toFixed(2)}%`,b.x+6,b.y)}}break;
      case'ray':seg(a,b.x>=a.x?extTo(a,b,L.pw+200):extTo(a,b,-200));break;
      case'hline':ctx.beginPath();ctx.moveTo(0,a.y);ctx.lineTo(L.pw,a.y);ctx.stroke();break;
      case'hray':ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(L.pw,a.y);ctx.stroke();ctx.textAlign='left';ctx.fillText(N(d.pts[0].p),a.x+4,a.y-8);break;
      case'vline':ctx.beginPath();ctx.moveTo(a.x,0);ctx.lineTo(a.x,H);ctx.stroke();break;
      case'chan':{seg(a,b);const off=chanOff(d);if(d.pts.length>2){const a2={x:a.x,y:G.Y(d.pts[0].p+off)},b2={x:b.x,y:G.Y(d.pts[1].p+off)};seg(a2,b2);ctx.setLineDash([4,4]);seg({x:a.x,y:(a.y+a2.y)/2},{x:b.x,y:(b.y+b2.y)/2});ctx.setLineDash([]);ctx.globalAlpha=.07;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(b2.x,b2.y);ctx.lineTo(a2.x,a2.y);ctx.fill();ctx.globalAlpha=1}}break;
      case'fib':case'fibx':{const p0=d.pts[0].p,p1=d.pts[1].p,x0=Math.min(a.x,b.x);ctx.lineWidth=sel?1.6:1;ctx.setLineDash([2,3]);seg(a,b);ctx.setLineDash([]);
        (d.ty==='fib'?FIB:FIBX).forEach(f=>{const p=d.ty==='fib'?p1+(p0-p1)*f:p1+(p1-p0)*f*(1)-(p1-p0)*0+0,pp=d.ty==='fib'?p:p0+(p1-p0)*f,y=G.Y(pp);ctx.globalAlpha=f===.5||f===.618||f===1.618?1:.75;ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(L.pw,y);ctx.stroke();ctx.textAlign='left';ctx.fillText(`${(f*100).toFixed(1)}%  ${N(pp)}`,x0+3,y-7);ctx.globalAlpha=1})}break;
      case'rect':ctx.globalAlpha=.08;ctx.fillRect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(b.x-a.x),Math.abs(b.y-a.y));ctx.globalAlpha=1;ctx.strokeRect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(b.x-a.x),Math.abs(b.y-a.y));break;
      case'ell':ctx.beginPath();ctx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2||1,Math.abs(b.y-a.y)/2||1,0,0,7);ctx.globalAlpha=.08;ctx.fill();ctx.globalAlpha=1;ctx.stroke();break;
      case'text':{ctx.font='bold 13px -apple-system,Segoe UI,Malgun Gothic,sans-serif';const w=ctx.measureText(d.txt||'').width;ctx.globalAlpha=.12;ctx.fillRect(a.x-3,a.y-10,w+6,20);ctx.globalAlpha=1;ctx.textAlign='left';ctx.fillText(d.txt||'',a.x,a.y);if(sel)ctx.strokeRect(a.x-3,a.y-10,w+6,20)}break;
      case'meas':{const p0=d.pts[0].p,p1=d.pts[1].p,ch=p1-p0,pc=p0?ch/p0*100:0,nb=tIdx(d.pts[1])-tIdx(d.pts[0]),col=ch>=0?UP:DN;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.setLineDash([5,3]);seg(a,b);ctx.setLineDash([]);
        const t=`${ch>=0?'▲ +':'▼ '}${N(ch)}원 (${pc>=0?'+':''}${pc.toFixed(2)}%) · ${Math.abs(nb)}봉`,w=ctx.measureText(t).width+12,bx=Math.min(L.pw-w-2,Math.max(2,b.x+8)),by=Math.max(12,Math.min(L.m[1]-12,b.y));ctx.fillRect(bx,by-10,w,20);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(t,bx+6,by)}break}
    if(sel){ctx.fillStyle='#fff';ctx.strokeStyle=d.c;ctx.lineWidth=1.5;const hs=[a];if(d.pts[1])hs.push(b);if(d.ty==='chan'&&d.pts[2]){hs.push(PX(d.pts[2]))}hs.forEach(h=>{ctx.fillRect(h.x-4,h.y-4,8,8);ctx.strokeRect(h.x-4,h.y-4,8,8)})}
    ctx.lineWidth=1;ctx.font=F}
  function dSeg(px,py,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((px-a.x)*dx+(py-a.y)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a.x-t*dx,py-a.y-t*dy)}
  function hit(x,y){for(let k=S.dr.length-1;k>=0;k--){const d=S.dr[k],{a,b}=geo(d);
      const hs=[a,b];if(d.ty==='chan'&&d.pts[2])hs.push(PX(d.pts[2]));for(let j=0;j<d.pts.length;j++)if(Math.hypot(hs[j].x-x,hs[j].y-y)<7)return{d,h:j};
      let dd=1e9;switch(d.ty){case'trend':case'meas':dd=dSeg(x,y,a,b);break;case'ray':dd=dSeg(x,y,a,{x:L.pw+200,y:b.x===a.x?b.y:a.y+(b.y-a.y)*(L.pw+200-a.x)/(b.x-a.x)});if(b.x<a.x)dd=dSeg(x,y,a,b);break;
        case'hline':dd=Math.abs(y-a.y);break;case'hray':dd=x>=a.x-4?Math.abs(y-a.y):1e9;break;case'vline':dd=Math.abs(x-a.x);break;
        case'chan':{dd=dSeg(x,y,a,b);const o=chanOff(d);dd=Math.min(dd,dSeg(x,y,{x:a.x,y:G.Y(d.pts[0].p+o)},{x:b.x,y:G.Y(d.pts[1].p+o)}))}break;
        case'fib':case'fibx':{const p0=d.pts[0].p,p1=d.pts[1].p;if(x>=Math.min(a.x,b.x)-4)(d.ty==='fib'?FIB:FIBX).forEach(f=>{const pp=d.ty==='fib'?p1+(p0-p1)*f:p0+(p1-p0)*f;dd=Math.min(dd,Math.abs(y-G.Y(pp)))});dd=Math.min(dd,dSeg(x,y,a,b))}break;
        case'rect':{const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);if(x>=x0-5&&x<=x1+5&&y>=y0-5&&y<=y1+5)dd=Math.min(Math.abs(x-x0),Math.abs(x-x1),Math.abs(y-y0),Math.abs(y-y1),x>x0&&x<x1&&y>y0&&y<y1?4:1e9)}break;
        case'ell':{const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,rx=Math.abs(b.x-a.x)/2||1,ry=Math.abs(b.y-a.y)/2||1,q=Math.hypot((x-cx)/rx,(y-cy)/ry);dd=q<=1.15?Math.min(Math.abs(q-1)*Math.min(rx,ry),q<1?4:9):1e9}break;
        case'text':{ctx.font='bold 13px sans-serif';const w=ctx.measureText(d.txt||'').width;if(x>=a.x-3&&x<=a.x+w+3&&Math.abs(y-a.y)<11)dd=0;ctx.font=F}break}
      if(dd<6)return{d,h:-1}}return null}
  let raf=0;const req=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;draw();S.sbPaint&&S.sbPaint();chk()})};
  // ── 도구 막대 ──
  const tools=el.querySelector('.kctools');
  function refresh(){tools.querySelectorAll('[data-tool]').forEach(b=>{const t=b.dataset.tool;b.classList.toggle('on',t===S.tool||(t==='mag'&&S.mag));if(t==='col')b.style.color=COLS[S.col]});
    el.querySelectorAll('[data-ov]').forEach(b=>b.classList.toggle('on',!!S.ov[b.dataset.ov]));el.querySelectorAll('[data-sb]').forEach(b=>{const j=S.subs.indexOf(b.dataset.sb);b.classList.toggle('on',j>=0)});
    el.querySelectorAll('[data-ct]').forEach(b=>b.classList.toggle('on',S.ct===b.dataset.ct));const lb=el.querySelector('[data-log]');lb&&lb.classList.toggle('on',S.log);
    cv.style.cursor=S.tool==='pan'?'grab':'crosshair';const nm=TOOLS.find(t=>t[0]===S.tool);tip.textContent=S.tool!=='box'&&S.tool!=='pan'&&nm?'✏️ '+nm[2]+' · Esc = 그만':'';tip.style.display=tip.textContent?'block':'none'}
  function delSel(){if(!S.sel)return;snap();S.dr=S.dr.filter(d=>d!==S.sel);S.sel=null;saveDr();req()}
  tools.addEventListener('click',ev=>{const b=ev.target.closest('[data-tool]');if(!b)return;const t=b.dataset.tool;
    if(t==='mag'){S.mag=!S.mag;SS('mag',S.mag)}else if(t==='col'){S.col=(S.col+1)%COLS.length;SS('col',S.col);if(S.sel){snap();S.sel.c=COLS[S.col];saveDr()}}
    else if(t==='undo'){const u=S.und.pop();if(u){S.dr=JSON.parse(u);S.sel=null;saveDr()}}else if(t==='del')delSel();
    else if(t==='clr'){if(S.dr.length&&confirm('이 종목에 그린 선·도형 '+S.dr.length+'개를 모두 지울까요?')){snap();S.dr=[];S.sel=null;saveDr()}}
    else{S.tool=S.tool===t&&t!=='box'?'box':t;S.pend=null;S.cur=null;if(t==='box'||t==='pan')SS('dm',t)}refresh();req()});
  // ── 마우스 ──
  let drag=null;const idxAt=x=>{const[s,e]=vis(),bw=bwf();return Math.max(s,Math.min(e-1,s+Math.floor(x/bw)))};const bx=el.querySelector('.kcbox');
  const DRAW=['trend','ray','hline','hray','vline','chan','fib','fibx','rect','ell','text','meas'];
  const finish=d=>{snap();S.dr.push(d);S.sel=d;S.cur=null;S.pend=null;saveDr();S.tool='box';refresh()};
  cv.addEventListener('contextmenu',ev=>{const b=cv.getBoundingClientRect(),h=hit(ev.clientX-b.left,ev.clientY-b.top);if(h){ev.preventDefault();S.sel=h.d;delSel()}else if(S.tool!=='box'){ev.preventDefault();S.tool='box';S.cur=null;S.pend=null;refresh();req()}});
  cv.addEventListener('pointerdown',ev=>{if(ev.button!==0||!S.rows.length)return;wrap.focus({preventScroll:true});const b=cv.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;
    // 오른쪽 지표 칸 ✕
    const P=L.sp.find(P=>y>=P.y0&&y<=P.y0+18&&x>=L.pw-18&&x<=L.pw);if(P){S.subs=S.subs.filter(k=>k!==P.k);SS('subs',S.subs);refresh();req();return}
    if(S.pend){S.pend=null;finish(S.cur);req();return}
    if(DRAW.includes(S.tool)){if(x>L.pw||y>L.m[1])return;const p=mkPt(x,y),c=COLS[S.col];
      if(S.tool==='hline'||S.tool==='vline'||S.tool==='hray'){finish({ty:S.tool,pts:[p],c});req();return}
      if(S.tool==='text'){const t=prompt('차트에 넣을 글자');if(t)finish({ty:'text',pts:[p],c,txt:t});else{S.tool='box';refresh()}req();return}
      S.cur={ty:S.tool,pts:[p,{...p}],c};drag={draw:1};cv.setPointerCapture(ev.pointerId);req();return}
    const h=x<=L.pw&&y<=L.m[1]?hit(x,y):null;if(h){S.sel=h.d;drag={mv:h,x,y,orig:JSON.parse(JSON.stringify(h.d.pts)),i0:G.s+x/G.bw-0.5,p0:G.pAt(y),snapped:false};cv.setPointerCapture(ev.pointerId);req();return}
    if(S.sel){S.sel=null;req()}
    drag={x:ev.clientX,y:ev.clientY,x0:x,y0:y,end:S.end,box:S.tool==='box'&&!ev.shiftKey};cv.setPointerCapture(ev.pointerId);cv.style.cursor=drag.box?'crosshair':'grabbing'});
  cv.addEventListener('pointermove',ev=>{const b=cv.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;
    if(S.pend&&S.cur){S.cur.pts[2]=mkPt(Math.min(x,L.pw),y);S.hover=idxAt(x);S.hx=x;S.hy=y;req();return}
    if(drag&&drag.draw){S.cur.pts[1]=mkPt(Math.min(x,L.pw),Math.max(0,Math.min(L.m[1],y)));S.hover=idxAt(x);S.hx=x;S.hy=y;req();return}
    if(drag&&drag.mv){const d=drag.mv.d;if(!drag.snapped){snap();drag.snapped=true}if(drag.mv.h>=0){d.pts[drag.mv.h]=mkPt(Math.min(x,L.pw),y)}else{const di=Math.round(G.s+x/G.bw-0.5-drag.i0),dp=S.log?G.pAt(y)/drag.p0:G.pAt(y)-drag.p0;d.pts=drag.orig.map(p=>{const i=tIdx(p)+di,len=S.rows.length;const t=i>len-1?{t:S.rows[len-1].t,o:i-len+1}:i<0?{t:S.rows[0].t,o:i}:{t:S.rows[i].t,o:0};return{...t,p:S.log?p.p*dp:p.p+dp}})}req();return}
    if(drag&&drag.box){const x1=Math.max(0,Math.min(L.pw,x)),y1=Math.max(0,Math.min(L.m[1],y)),y0=Math.min(L.m[1],drag.y0);bx.style.cssText=`display:block;left:${Math.min(drag.x0,x1)}px;top:${Math.min(y0,y1)}px;width:${Math.abs(x1-drag.x0)}px;height:${Math.abs(y1-y0)}px`;S.hover=idxAt(x);S.hx=x;S.hy=y;req();return}
    if(drag){const bw=bwf(),d=Math.round((ev.clientX-drag.x)/bw);S.end=drag.end-d;S.follow=S.end>=S.rows.length;S.hover=-1;req();return}
    if(x>L.pw||!S.rows.length){S.hover=-1;req();return}S.hover=idxAt(x);S.hx=x;S.hy=y;
    if(S.tool==='box'||S.tool==='pan'){const h=y<=L.m[1]?hit(x,y):null;cv.style.cursor=h?(h.h>=0?'move':'pointer'):S.tool==='pan'?'grab':'crosshair'}req()});
  cv.addEventListener('pointerup',ev=>{const b=cv.getBoundingClientRect();
    if(drag&&drag.draw){const d=S.cur,a=PX(d.pts[0]),q=PX(d.pts[1]);drag=null;if(Math.hypot(q.x-a.x,q.y-a.y)<4){S.cur=null;req();return}if(d.ty==='chan'){S.pend=true;d.pts[2]={...d.pts[1]};req();return}finish(d);req();return}
    if(drag&&drag.mv){if(drag.snapped)saveDr();drag=null;req();return}
    if(drag&&drag.box){bx.style.display='none';const x=Math.max(0,Math.min(L.pw,ev.clientX-b.left)),y=ev.clientY-b.top;
      if(Math.abs(x-drag.x0)>12){
        if(x>drag.x0){// 오른쪽으로 그림 = 네모만큼 정확히 확대
          S.zh.push({n:S.n,end:S.end,follow:S.follow,yr:S.yr});const i0=idxAt(drag.x0),i1=idxAt(x);S.n=Math.max(3,i1-i0+1);S.end=i1+1;S.follow=false;
          const y0=Math.min(L.m[1],drag.y0),y1=Math.min(L.m[1],Math.max(L.m[0]+LG,y));if(Math.abs(y1-y0)>6){const a=G.pAt(Math.min(y0,y1)),c=G.pAt(Math.max(y0,y1));if(a>c)S.yr=[c,a]}else S.yr=null}
        else zoomOut();
        clampView()}}
    drag=null;refresh();req()});
  cv.addEventListener('pointerleave',()=>{if(!drag){S.hover=-1;req()}});
  function zoomOut(){const z=S.zh.pop();if(z){S.n=z.n;S.end=z.end;S.follow=z.follow;S.yr=z.yr}else{S.yr=null;const c=S.end-S.nv/2;S.n=S.nv*2;S.end=Math.round(c+S.n/2);S.follow=S.end>=S.rows.length}}
  // 아래 이동 막대
  const sb=el.querySelector('.kcsb'),th=sb.querySelector('i');let sd=null;const sbPaint=()=>{const len=S.rows.length||1,n=S.nv||1,[s]=vis();th.style.left=(s/len*100)+'%';th.style.width=Math.max(3,n/len*100)+'%'};
  th.addEventListener('pointerdown',ev=>{sd={x:ev.clientX,end:S.end};th.setPointerCapture(ev.pointerId);ev.stopPropagation()});
  th.addEventListener('pointermove',ev=>{if(!sd)return;const d=Math.round((ev.clientX-sd.x)/sb.clientWidth*S.rows.length);S.end=sd.end+d;S.follow=S.end>=S.rows.length;req()});th.addEventListener('pointerup',()=>{sd=null});
  sb.addEventListener('pointerdown',ev=>{if(ev.target!==sb)return;const r=sb.getBoundingClientRect(),fr=(ev.clientX-r.left)/r.width;S.end=Math.round(fr*S.rows.length+S.nv/2);S.follow=S.end>=S.rows.length;req()});
  S.sbPaint=sbPaint;
  cv.addEventListener('wheel',ev=>{ev.preventDefault();if(ev.shiftKey||Math.abs(ev.deltaX)>Math.abs(ev.deltaY)){const d=Math.round((ev.deltaX||ev.deltaY)/20);S.end+=d;S.follow=S.end>=S.rows.length;req();return}const b=cv.getBoundingClientRect(),x=ev.clientX-b.left,fr=Math.min(1,Math.max(0,x/L.pw)),old=S.nv,nn=Math.round(old*(ev.deltaY>0?1.15:1/1.15));const[s]=vis(),at=s+fr*old;S.n=nn;S.yr=null;clampView();
    if(!S.follow||fr<0.9){S.end=Math.round(at+(1-fr)*S.nv);S.follow=S.end>=S.rows.length}SS('n',S.n);req()},{passive:false});
  cv.addEventListener('dblclick',ev=>{const b=cv.getBoundingClientRect(),h=hit(ev.clientX-b.left,ev.clientY-b.top);if(h&&h.d.ty==='text'){const t=prompt('글자 고치기',h.d.txt);if(t!=null){snap();h.d.txt=t;saveDr();req()}return}if(h)return;reset()});
  function reset(){S.yr=null;S.zh=[];S.n=80;S.follow=true;SS('n',80);req()}
  // 단축키
  el.addEventListener('pointerenter',()=>S.over=true);el.addEventListener('pointerleave',()=>S.over=false);
  const onKey=ev=>{if(!document.body.contains(el)){document.removeEventListener('keydown',onKey);return}if(!S.over&&!el.contains(document.activeElement))return;if(/INPUT|TEXTAREA|SELECT/.test((ev.target.tagName||'')))return;const k=ev.key;let ok=true;
    if(k==='+'||k==='='){S.yr=null;S.n=S.nv/1.25}else if(k==='-'||k==='_'){S.yr=null;S.n=S.nv*1.25}else if(k==='ArrowLeft'){S.end-=ev.shiftKey?10:1;S.follow=false}else if(k==='ArrowRight'){S.end+=ev.shiftKey?10:1;S.follow=S.end>=S.rows.length}
    else if(k==='Home'){S.end=S.nv;S.follow=false}else if(k==='End'){S.follow=true}else if(k==='*'){S.yr=null;S.n=S.rows.length;S.follow=true}else if(k==='Delete'||k==='Backspace'){if(S.sel)delSel();else ok=false}
    else if(k==='Escape'){S.tool='box';S.cur=null;S.pend=null;S.sel=null;pn.classList.remove('open');refresh()}else if((ev.ctrlKey||ev.metaKey)&&(k==='z'||k==='Z')){const u=S.und.pop();if(u){S.dr=JSON.parse(u);S.sel=null;saveDr()}}else ok=false;
    if(ok){ev.preventDefault();req()}};document.addEventListener('keydown',onKey);
  // 위 막대
  el.querySelector('.kcbar').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.tg||b.dataset.tf){let tf=b.dataset.tf;if(b.dataset.tg){const g=b.dataset.tg;tf=g==='t'||g==='n'?S.lastU[g]:g}else{S.lastU[grp(tf)]=tf;SS('u',S.lastU)}S.tf=tf;S.follow=true;S.zh=[];S.yr=null;el.querySelector('.kctfw').innerHTML=tfHtml();opt.onTf&&opt.onTf(S.tf);return}
    if(b.dataset.ma){const k=+b.dataset.ma;S.ma=S.ma.includes(k)?S.ma.filter(x=>x!==k):[...S.ma,k].sort((a,b)=>a-b);b.classList.toggle('on');SS('ma',S.ma)}
    else if(b.dataset.ov){const k=b.dataset.ov;S.ov[k]=!S.ov[k];SS('ov',S.ov)}
    else if(b.dataset.sb){const k=b.dataset.sb;if(S.subs.includes(k))S.subs=S.subs.filter(x=>x!==k);else{S.subs.push(k);if(S.subs.length>3)S.subs.shift()}SS('subs',S.subs)}
    else if(b.dataset.ct){S.ct=b.dataset.ct;SS('ct',S.ct)}else if(b.hasAttribute('data-log')){S.log=!S.log;S.yr=null;SS('log',S.log)}else if(b.hasAttribute('data-all')){S.yr=null;S.n=S.rows.length;S.follow=true}
    else if(b.hasAttribute('data-pn')){pn.classList.toggle('open');return}
    else if(b.hasAttribute('data-rs')){reset();return}else if(b.hasAttribute('data-zi')){S.yr=null;S.n=S.nv/1.4;SS('n',S.n)}else if(b.hasAttribute('data-zo')){S.yr=null;S.n=S.nv*1.4;SS('n',S.n)}refresh();req()});
  document.addEventListener('pointerdown',ev=>{if(pn.classList.contains('open')&&!ev.target.closest('.kcpn,[data-pn]'))pn.classList.remove('open')});
  refresh();
  if(window.ResizeObserver){new ResizeObserver(()=>req()).observe(wrap)}else window.addEventListener('resize',req);
  function setMarks(list){const R=S.rows;S.mk=[];if(!R.length)return;const ts=S.ts;(list||[]).forEach(m=>{const t=typeof m.t==='number'?m.t:/^\d{4}-\d\d-\d\d( \d\d:\d\d(:\d\d)?)?$/.test(m.t)?tparse(m.t):new Date(m.t).getTime();if(isNaN(t))return;let i=-1;for(let k=ts.length-1;k>=0;k--)if(ts[k]<=t){i=k;break}if(i>=0)S.mk.push({i,side:m.side})})}
  if(S.key)loadDr();
  const api={set(rows,tf,keepView){S.rows=rows||[];S.err=null;S.ts=S.rows.map(r=>tparse(r.t));if(tf&&tf!==S.tf){S.tf=tf;el.querySelector('.kctfw').innerHTML=tfHtml()}S.I=calc(S.rows);S.bk=null;if(!keepView){if(S.n>300)S.n=120;S.follow=true;S.yr=null;S.zh=[]}req()},
    tick(px,v){const R=S.rows;if(!R.length||!px)return;const r=R[R.length-1];r.c=px;r.h=Math.max(r.h,px);r.l=Math.min(r.l,px);S.I=calc(R);S.bk=null;req()},
    key(k){k=String(k||'');if(k!==S.key){S.key=k;loadDr();req()}},drawings(){return S.dr},
    marks(list){S._ml=list;setMarks(list);req()},error(t){S.rows=[];S.err=t;req()},loading(t){msg.textContent=t;msg.style.display='flex'},src(t,w){const e=el.querySelector('.kcsrc');e.textContent=t?'자료: '+t+' · ':'';e.className='kcsrc'+(w?' w':'')},get tf(){return S.tf},redraw:req,_S:S};
  const _set=api.set;api.set=(r,t,k)=>{_set(r,t,k);if(S._ml)setMarks(S._ml)};
  return api}

function agg(R,tf){if(!tf||tf==='d')return R;const key=t=>tf==='y'?t.slice(0,4):tf==='m'?t.slice(0,7):(()=>{const d=new Date(t.slice(0,10)+'T00:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toISOString().slice(0,10)})();const o=[];let cur=null,ck=null;
  R.forEach(r=>{const k=key(r.t);if(k!==ck){cur={t:r.t.slice(0,10),o:r.o,h:r.h,l:r.l,c:r.c,v:r.v||0};o.push(cur);ck=k}else{cur.h=Math.max(cur.h,r.h);cur.l=Math.min(cur.l,r.l);cur.c=r.c;cur.v+=r.v||0}});return o}
window.KC={mount,calc,agg};
})();
