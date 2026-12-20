/* 매일 1번(예약 작업, 비밀 키 있는 곳에서만): 실제 회원 기록으로
   ① 묶음 통계 sim/calib.json 갱신(개인 값 없음 → 공개 저장소에 올려도 됨)
   ② 서버가 찾은 계산 방식 후보들을 실제 기록으로 채점 → 결과는 Supabase botlog/sim_real(비공개)에만 저장
   사용: node sim/real.js <dump 폴더(members.json surveys.json lrec.json botlog.json settings.json)> <state.json 또는 빈칸>
   출력: sim/calib.json 쓰기, 표준출력에 sim_real JSON */
const fs=require('fs'),path=require('path');
const {make,seriesAll}=require('./ixcore.js');const SIM=require('./model.js');
const D=process.argv[2],stPath=process.argv[3];
const rd=f=>{try{return JSON.parse(fs.readFileSync(path.join(D,f),'utf8'))}catch(e){return[]}};const toMap=a=>Object.fromEntries((a||[]).map(r=>[r.id,r.data]));
const S={members:toMap(rd('members.json')),surveys:toMap(rd('surveys.json')),lrec:toMap(rd('lrec.json')),settings:toMap(rd('settings.json'))};
const BL=rd('botlog.json');const NJ={};BL.filter(r=>r.id.startsWith('nj_')&&r.id!=='nj_index').forEach(r=>NJ[r.id.slice(3)]=r.data);
const core=make(path.join(__dirname,'..','index.html'),{S,NJ});
const mids=[...new Set([...Object.keys(NJ),...Object.values(S.lrec).map(r=>r.mid),...Object.keys(S.members)])];
const A=seriesAll(core,mids),L=Object.values(A);
const today=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const stat=SIM.calibrate(L);
fs.writeFileSync(path.join(__dirname,'calib.json'),JSON.stringify({at:today,stat},null,0)+'\n');
let st=null;try{st=stPath?JSON.parse(fs.readFileSync(stPath,'utf8')):null}catch(e){}
const cands=[['지금 사이트 계산(규칙 v1)',SIM.BASE]];if(st&&st.best)cands.push(['서버 1등(세대 '+st.best.gen+')',st.best.P]);(st&&st.top||[]).forEach((t,i)=>cands.push(['서버 후보 '+(i+1),t.P]));
const res=cands.map(([nm,P])=>({nm,P,s:SIM.score(L,P)}));const best=res.slice().sort((a,b)=>(b.s.score??-1)-(a.s.score??-1))[0];
const live=L.filter(s=>s.length>=2);const imp=live.map(s=>s[s.length-1].v-s[0].v);
const prev=(BL.find(r=>r.id==='sim_real')||{}).data||{};
const day={d:today,base:res[0].s.score,best:best.s.score,bestNm:best.nm,n:best.s.n,hit:best.s.hit,width:best.s.width,members:live.length,
  body:live.length?Math.round(live.reduce((q,s)=>q+s[s.length-1].v,0)/live.length*10)/10:null,better:imp.filter(x=>x>=5).length,worse:imp.filter(x=>x<=-5).length,gen:st?st.gen:null};
const hist=(prev.hist||[]).filter(h=>h.d!==today).concat([day]).slice(-400);
process.stdout.write(JSON.stringify({at:new Date().toISOString(),pick:{nm:best.nm,P:best.P,s:best.s},cands:res.map(x=>({nm:x.nm,s:x.s})),hist}));
