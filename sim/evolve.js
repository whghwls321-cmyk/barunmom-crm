/* 바른몸 CRM 시뮬레이션 서버 루프 (GitHub Actions에서 쉬지 않고 돎)
   사용: node sim/evolve.js <초> <기록 폴더>
   - sim/calib.json(실제 기록의 묶음 통계, 개인정보 없음)으로 가상 회원을 만들고
   - 계산 방식(파라미터)을 조금씩 바꿔 보며 예측 점수(0~100)가 오르면 채택. 기록은 <기록 폴더>/state.json 에 남김.
   회원 실제 기록은 여기 오지 않음. 사이트(대표 화면)가 실제 기록으로 다시 채점함. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const SIM=require('./model.js');
const SECS=+(process.argv[2]||600),DIR=process.argv[3]||'sim-data',SYNC=process.env.SIM_SYNC||'';
const FILE=path.join(DIR,'state.json');
const calibPath=path.join(__dirname,'calib.json');
const now=()=>new Date().toISOString();
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return h}
function loadCalib(){try{return JSON.parse(fs.readFileSync(calibPath,'utf8'))}catch(e){return{}}}
let st;try{st=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){st=null}
if(!st)st={ver:1,started:now(),gen:0,evals:0,runs:0,season:0,best:null,top:[],hist:[],note:'예측 점수 = 100 − 평균 구간 점수(80% 범위). 가상 회원으로 계산 방식을 바꿔 보며 오르면 채택.'};
st.runs++;st.runAt=now();
let calib=loadCalib(),ch=hash(JSON.stringify(calib));
const VN=+(process.env.SIM_VN||300);
let val=SIM.synth(calib.stat,VN,ch);
function setSeason(why){st.season++;st.calibHash=ch;st.calibAt=calib.at||null;st.calibN=calib.stat&&calib.stat.n||0;
  const bs=SIM.score(val,SIM.BASE);st.base={...bs,at:now()};
  const cands=[st.best&&st.best.P,...st.top.map(t=>t.P)].filter(Boolean);st.top=[];let best=null;
  cands.forEach(P=>{const s=SIM.score(val,P);pushTop(P,s);if(!best||s.score>best.s.score)best={P,s}});
  if(!best||best.s.score<bs.score)best={P:{...SIM.BASE},s:bs};
  st.best={P:best.P,s:best.s,gen:st.gen,at:now()};st.hist.push({t:now(),gen:st.gen,score:best.s.score,base:bs.score,ev:why});}
function pushTop(P,s){st.top.push({P,score:s.score,hit:s.hit,width:s.width,gen:st.gen});st.top.sort((a,b)=>b.score-a.score);
  const seen=new Set();st.top=st.top.filter(t=>{const k=JSON.stringify(t.P);if(seen.has(k))return false;seen.add(k);return true}).slice(0,12)}
if(st.calibHash!==ch||!st.best)setSeason(st.best?'실제 기록 통계가 새로 들어와 다시 채점':'시작');
const r=SIM.rng((Date.now()^st.gen)>>>0);
const T0=Date.now();let lastSave=Date.now(),lastHist=Date.now(),lastFresh=Date.now();
function save(push){st.savedAt=now();st.hist=st.hist.slice(-3000);fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(FILE,JSON.stringify(st));
  if(push&&SYNC){try{cp.execFileSync('bash',[SYNC],{stdio:'inherit'})}catch(e){console.log('sync 실패',e.message)}}}
while((Date.now()-T0)/1000<SECS){
  for(let i=0;i<20;i++){st.gen++;st.evals++;
    const base=r()<.7||!st.top.length?st.best.P:st.top[Math.floor(r()*st.top.length)].P;
    const c=SIM.mutate(base,r,r()<.08),s=SIM.score(val,c);
    if(s.score>st.best.s.score){const up=Math.round((s.score-st.best.s.score)*10)/10;st.best={P:c,s,gen:st.gen,at:now()};pushTop(c,s);
      st.hist.push({t:now(),gen:st.gen,score:s.score,base:st.base.score,ev:`+${up}점`});console.log(now(),'gen',st.gen,'score',s.score,'hit',s.hit,'width',s.width)}
    else if(s.score>=(st.top[st.top.length-1]||{score:-1}).score)pushTop(c,s)}
  /* 30분마다: 처음 보는 가상 회원으로 "외워서 맞힌 건지" 확인 + 기록 한 줄 */
  if(Date.now()-lastFresh>30*60e3){lastFresh=Date.now();const fresh=SIM.synth(calib.stat,VN,(st.gen*7919)>>>0);st.fresh={best:SIM.score(fresh,st.best.P).score,base:SIM.score(fresh,SIM.BASE).score,gen:st.gen,at:now()}}
  if(Date.now()-lastHist>60*60e3){lastHist=Date.now();st.hist.push({t:now(),gen:st.gen,score:st.best.s.score,base:st.base.score,ev:'1시간 기록'})}
  if(Date.now()-lastSave>5*60e3){lastSave=Date.now();
    const c2=loadCalib(),h2=hash(JSON.stringify(c2));if(h2!==ch){calib=c2;ch=h2;val=SIM.synth(calib.stat,VN,ch);setSeason('실제 기록 통계가 새로 들어와 다시 채점')}
    save(true)}
}
save(true);console.log('끝',st.gen,st.best.s);
