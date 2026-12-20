/* 바른몸 CRM 시뮬레이션: 사이트(index.html)의 회복 지수 엔진(IX)을 그대로 꺼내 Node에서 돌림.
   사이트 계산이 바뀌면 여기도 자동으로 같은 계산을 씀(복사본 없음). */
const fs=require('fs');
function grab(h,start,endMark){const i=h.indexOf(start);if(i<0)throw new Error('못 찾음: '+start);const j=h.indexOf(endMark,i);if(j<0)throw new Error('끝 못 찾음: '+start);return h.slice(i,j+endMark.length)}
function line(h,start){const i=h.indexOf(start);if(i<0)throw new Error('못 찾음: '+start);return h.slice(i,h.indexOf('\n',i))}
function make(htmlPath,data){const h=fs.readFileSync(htmlPath,'utf8');
  const src=[line(h,'const digits=s=>'),line(h,'const mlNum='),line(h,'const mlCfg='),line(h,'function mlRpe('),line(h,'function mlLoad('),
    grab(h,'function svOf(m)','return{at:v.at,ts:L.ts,n:v.list.length,form:v.form,q:v.q,a:L.a}}'),line(h,'function lrOf('),line(h,'const aiPain='),
    grab(h,'const IX={ver:',"AX:['오래(지속)','많이(반복)','길게(가동)','정확히(조절)','세게(강도)']};")].join('\n');
  const f=new Function('S','NJ',src+'\nreturn{IX,aiPain,lrOf,svOf};');return f(data.S,data.NJ)}
/* 회원별 날짜 점수 줄(series): [{d, v(0~100 회복 지수), cov, dom:{P,M,S,L,K,W,F}}] */
function seriesAll(core,mids){const out={};mids.forEach(mid=>{try{const pts=core.IX.score(core.IX.points(mid));const s=[];pts.forEach(p=>{const t=core.IX.total(p.dom,core.IX.W0);if(t)s.push({d:p.d,v:t.v,cov:t.cov,dom:Object.fromEntries(Object.entries(p.dom).map(([k,o])=>[k,Math.round(o.v)])),src:p.src,raw:{fear:p.raw.fear,neg:p.raw.neg,pos:p.raw.pos,kg:p.raw.vol.kg,reps:p.raw.vol.reps,min:p.raw.vol.min,stg:p.raw.stg}})});if(s.length)out[mid]=s}catch(e){}});return out}
module.exports={make,seriesAll};
