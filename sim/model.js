/* 바른몸 CRM 시뮬레이션 엔진 (서버·사이트 공용, 회원 개인정보 없음)
   - 회복 지수(0~100) 줄을 받아, "그때 알 수 있던 기록만으로" 2주 뒤 범위를 예측하고 실제와 맞춰 봄(시간 순서 그대로 되돌려 보기).
   - 예측 점수(0~100) = 100 − 평균 구간 점수(Interval Score, Gneiting & Raftery 2007, JASA 102:359).
     구간 점수 = 예측 폭 + 빗나간 거리 × (2/α), α=0.2 (80% 범위 기준). 좁게 맞히면 높고, 넓게 찍거나 빗나가면 낮음.
   - 서버(GitHub Actions)는 가상 회원 수천 명으로 계산 방식(파라미터)을 끝없이 바꿔 보며 더 높은 점수를 찾고,
     사이트는 실제 회원 기록으로 같은 점수를 다시 매겨 진짜로 나아졌는지 확인함. */
(function(G){
const DAY=864e5,dd=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DAY),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),c100=v=>cl(v,0,100);
const ALPHA=0.2;
/* 지금 사이트 회복 지수(IX 규칙 v1)와 같은 값 = 비교 기준 */
const BASE={win:8,cap:1.5,damp:1,base:28,shrink:.6,resC:1.3,covC:.12,minHalf:4,kUp:1.08,kDn:.93,lo:.7,hi:.85,mr:0,rec:0};
const RANGE={win:[2,20,1],cap:[0,3,.05],damp:[0,1.5,.05],base:[2,60,.5],shrink:[0,3,.05],resC:[0,3,.05],covC:[0,.4,.01],minHalf:[1,15,.5],kUp:[1,1.3,.01],kDn:[.7,1,.01],lo:[.4,.8,.01],hi:[.7,.98,.01],mr:[0,1,.02],rec:[0,1,.02]};
/* 한 회원의 줄 → 예측·검증 목록 */
function walk(S,P,H){H=H||14;const preds=[];let k=1,hits=0,tot=0;const hist=[];
  S.forEach((p,i)=>{hist.push(p);
    preds.forEach(x=>{if(x.st!=='wait'||Math.abs(dd(x.for,p.d))>7||dd(x.at,p.d)<7)return;x.act=p.v;x.st=(p.v>=x.lo&&p.v<=x.hi)?'hit':'miss';tot++;if(x.st==='hit')hits++;
      if(tot>=3){const r=hits/tot;if(r<P.lo)k=Math.min(2,k*P.kUp);else if(r>P.hi)k=Math.max(.45,k*P.kDn)}});
    const W=hist.slice(-Math.max(1,Math.round(P.win))),n=W.length;let a=W[n-1].v,b=0,res=0;
    if(n>=3){const t0=W[0].d,X=W.map(s=>dd(t0,s.d)),Y=W.map(s=>s.v),mx=X.reduce((q,w)=>q+w,0)/n,my=Y.reduce((q,w)=>q+w,0)/n;let sxx=0,sxy=0;X.forEach((x,j)=>{sxx+=(x-mx)**2;sxy+=(x-mx)*(Y[j]-my)});b=sxx?sxy/sxx:0;b=cl(b,-P.cap,P.cap)*P.damp;
      const aFit=my+b*(X[n-1]-mx);a=aFit*(1-P.rec)+W[n-1].v*P.rec;res=Math.sqrt(X.reduce((q,x,j)=>q+(Y[j]-(my+b*(x-mx)))**2,0)/Math.max(1,n-2))}
    const mean=hist.reduce((q,s)=>q+s.v,0)/hist.length;let m0=c100(a+b*H);m0=m0*(1-P.mr)+mean*P.mr;
    const half=Math.max(P.minHalf,k*(P.base/Math.sqrt(1+hist.length*P.shrink)+P.resC*res+(100-(p.cov==null?100:p.cov))*P.covC));
    preds.push({at:p.d,for:addD(p.d,H),mid:Math.round(m0),lo:Math.round(c100(m0-half)),hi:Math.round(c100(m0+half)),st:'wait'})});
  return preds}
function addD(d,n){return new Date(Date.parse(d)+n*DAY).toISOString().slice(0,10)}
/* 여러 회원 → 점수 */
function score(list,P){let n=0,h=0,is=0,w=0,ae=0;list.forEach(S=>{if(!S||S.length<2)return;walk(S,P).forEach(x=>{if(x.st==='wait')return;n++;const wid=x.hi-x.lo;w+=wid;ae+=Math.abs(x.act-x.mid);
    const miss=x.act<x.lo?x.lo-x.act:x.act>x.hi?x.act-x.hi:0;if(!miss)h++;is+=wid+(2/ALPHA)*miss})});
  if(!n)return{n:0,score:null};return{n,hit:Math.round(h/n*1000)/10,width:Math.round(w/n*10)/10,mae:Math.round(ae/n*10)/10,is:Math.round(is/n*10)/10,score:Math.round(Math.max(0,100-is/n)*10)/10}}
/* 다음 2주 예측(마지막 기록 기준) */
function next(S,P){const p=walk(S,P);return p[p.length-1]||null}
/* 가상 회원 만들기: calib = 실제 기록의 묶음 통계(개인 없음) */
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function synth(calib,n,seed){const r=rng(seed),C=calib||{},out=[];const pick=a=>a[Math.floor(r()*a.length)];
  const gaps=C.gaps&&C.gaps.length?C.gaps:[3,4,7,7,7,10,14],lens=C.lens&&C.lens.length?C.lens:[3,5,8,12,20,30];
  for(let i=0;i<n;i++){const L=pick(lens),v0=c100((C.v0m??60)+gauss(r)*(C.v0s??15)),sl=(C.slm??.1)+gauss(r)*(C.sls??.25),noise=Math.abs((C.nzm??6)+gauss(r)*(C.nzs??3)),plateau=r()<(C.plat??.3),shockP=C.shock??.03;
    let d=Date.parse('2026-01-01')+Math.floor(r()*200)*DAY,base=v0;const S=[];
    for(let j=0;j<L;j++){if(j){const g=pick(gaps);d+=g*DAY;const eff=plateau&&j>L/2?sl*.2:sl;base=c100(base+eff*g)}let v=base+gauss(r)*noise;if(r()<shockP){v-=10+r()*20}
      S.push({d:new Date(d).toISOString().slice(0,10),v:Math.round(c100(v)),cov:Math.round(cl((C.covm??60)+gauss(r)*15,15,100))})}out.push(S)}return out}
/* 실제 줄 → 묶음 통계(서버 가상 회원용). 이름·날짜·개인 값 없이 분포만 */
function calibrate(list){const L=list.filter(s=>s.length>=2);if(!L.length)return null;const v0=[],sl=[],nz=[],gaps=[],lens=[],cov=[];let shocks=0,steps=0;
  L.forEach(S=>{v0.push(S[0].v);lens.push(S.length);S.forEach(p=>cov.push(p.cov==null?100:p.cov));
    for(let j=1;j<S.length;j++){const g=dd(S[j-1].d,S[j].d);if(g>0&&g<=60)gaps.push(g);const dv=S[j].v-S[j-1].v;steps++;if(dv<=-15)shocks++}
    const sp=dd(S[0].d,S[S.length-1].d);if(sp>=7)sl.push((S[S.length-1].v-S[0].v)/sp);
    if(S.length>=3){const m=S.reduce((q,p)=>q+p.v,0)/S.length;nz.push(Math.sqrt(S.reduce((q,p)=>q+(p.v-m)**2,0)/S.length))}});
  const mean=a=>a.length?a.reduce((q,x)=>q+x,0)/a.length:null,sd=a=>{const m=mean(a);return a.length>1?Math.sqrt(a.reduce((q,x)=>q+(x-m)**2,0)/(a.length-1)):null},r2=x=>x==null?null:Math.round(x*100)/100;
  return{n:L.length,v0m:r2(mean(v0)),v0s:r2(sd(v0)),slm:r2(mean(sl)),sls:r2(sd(sl)),nzm:r2(mean(nz)),nzs:r2(sd(nz)),covm:r2(mean(cov)),shock:r2(steps?shocks/steps:.03),plat:.3,
    gaps:gaps.slice().sort((a,b)=>a-b),lens:lens.slice().sort((a,b)=>a-b)}}
/* 계산 방식 바꿔 보기(돌연변이) */
function mutate(P,r,big){const Q={...P};const ks=Object.keys(RANGE);const m=big?ks.length:1+Math.floor(r()*3);
  for(let i=0;i<m;i++){const k=ks[Math.floor(r()*ks.length)],[a,b,st]=RANGE[k];let v=big?a+r()*(b-a):Q[k]+gauss(r)*(b-a)*.08;v=Math.round(cl(v,a,b)/st)*st;Q[k]=+v.toFixed(3)}
  if(Q.hi<=Q.lo+.05)Q.hi=Math.min(.98,+(Q.lo+.1).toFixed(2));return Q}
/* 어떻게 하면 좋아지나: 회원별 특징 vs 4주당 점수 변화(관계일 뿐, 원인 아님) */
const FEAT=[['freq','주당 수업 횟수','회',1],['gap','수업 사이 평균 간격','일',-1],['fear','두려움·불안 언급(수업당)','번',-1],['neg','수면·피로·스트레스 언급(수업당)','번',-1],['pos','자신감·재미 언급(수업당)','번',1],['load','운동량(kg·횟수) 기록 비율','%',1]];
function feats(S){const sp=Math.max(1,dd(S[0].d,S[S.length-1].d)),n=S.length,raw=S.map(p=>p.raw||{});const sum=k=>raw.reduce((q,x)=>q+(+x[k]||0),0);
  const gs=[];for(let j=1;j<n;j++)gs.push(dd(S[j-1].d,S[j].d));
  return{freq:Math.round(n/(sp/7)*10)/10,gap:gs.length?Math.round(gs.reduce((q,x)=>q+x,0)/gs.length*10)/10:null,fear:Math.round(sum('fear')/n*100)/100,neg:Math.round(sum('neg')/n*100)/100,pos:Math.round(sum('pos')/n*100)/100,load:Math.round(raw.filter(x=>x.kg||x.reps).length/n*100)}}
function gain(S){const sp=dd(S[0].d,S[S.length-1].d);if(sp<14||S.length<3)return null;const t0=S[0].d,X=S.map(p=>dd(t0,p.d)),Y=S.map(p=>p.v),n=X.length,mx=X.reduce((q,x)=>q+x,0)/n,my=Y.reduce((q,x)=>q+x,0)/n;let a=0,b=0;X.forEach((x,i)=>{a+=(x-mx)*(Y[i]-my);b+=(x-mx)**2});return b?Math.round(a/b*28*10)/10:null}
function factors(byMid){const rows=Object.entries(byMid).map(([mid,S])=>({mid,g:gain(S),f:feats(S)})).filter(r=>r.g!=null);
  const out=FEAT.map(([k,lab,u,dir])=>{const R=rows.filter(r=>r.f[k]!=null);if(R.length<4)return{k,lab,u,dir,n:R.length};const xs=R.map(r=>r.f[k]),ys=R.map(r=>r.g),n=R.length;
    const mx=xs.reduce((q,x)=>q+x,0)/n,my=ys.reduce((q,x)=>q+x,0)/n;let sxy=0,sxx=0,syy=0;xs.forEach((x,i)=>{sxy+=(x-mx)*(ys[i]-my);sxx+=(x-mx)**2;syy+=(ys[i]-my)**2});const r=sxx&&syy?sxy/Math.sqrt(sxx*syy):0;
    const med=xs.slice().sort((a,b)=>a-b)[n>>1];const hi=R.filter(x=>x.f[k]>=med&&x.f[k]>0),lo=R.filter(x=>!(x.f[k]>=med&&x.f[k]>0));const avg=a=>a.length?Math.round(a.reduce((q,x)=>q+x.g,0)/a.length*10)/10:null;
    return{k,lab,u,dir,n,r:Math.round(r*100)/100,med,hiN:hi.length,loN:lo.length,hiG:avg(hi),loG:avg(lo)}});
  return{n:rows.length,rows,F:out}}
const SIM={BASE,RANGE,ALPHA,walk,score,next,synth,calibrate,mutate,rng,factors,feats,gain,FEAT,addD};
if(typeof module!=='undefined'&&module.exports)module.exports=SIM;else G.SIM=SIM;
})(typeof window!=='undefined'?window:this);
