# 해외 주식 유튜버(12/21 대표 요청)를 이미 있는 econ/news/peer.json에 더함 — 같은 회사 찾기·말투 기준(analyze.py)
# 쓰는 법: python3 chlist.py <채널ID> 600 lists/<키>.tsv 로 목록을 모은 뒤 python3 add_global.py
import json,re,collections,datetime,os
import analyze as A
A.TODAY=datetime.date.today()
P='/home/user/barunmom-crm/econ/news/peer.json'
G=[  # 키, 채널ID, 보이는 이름, 나라, 분야, 왜 골랐나
 ('g_meetkevin','UCUvvj5lwue7PspotMDjk5UA','Meet Kevin','미국(영어)','미국 주식·시장','매일 시장 라이브와 테슬라·빅테크 종목 의견. 구독자 많은 미국 대표 주식 유튜버'),
 ('g_jcarlson','UCbta0n8i6Rljh0obO7HzG9A','Joseph Carlson','미국(영어)','배당·성장주','자기 포트폴리오를 공개하며 사고판 종목과 이유를 설명'),
 ('g_fined','UCnMn36GT_H0X-w5_ckLtlgQ','Financial Education','미국(영어)','성장주','성장주 위주로 "지금 살 주식"을 자주 꼽는 채널'),
 ('g_evmoney','UChBVf9YnourrEDTsbbwJPRA','Everything Money','미국(영어)','가치투자','회사 재무제표로 적정 주가를 계산해 싸다·비싸다를 말함'),
 ('g_tomnash','UCJwKCyEIFHwUOPQQ-4kC1Zw','Tom Nash','호주(영어)','기술주','기술주 실적과 전망을 짧고 빠르게 정리'),
 ('g_stockmoe','UCoMzWLaPjDJBbipihD694pQ','Stock Moe','미국(영어)','미국 주식·시장','엔비디아·테슬라 등 인기 종목과 시장 흐름을 매일 다룸'),
 ('g_chipstock','UC3aD-gfmHV_MhMmcwyIu1wA','Chip Stock Investor','미국(영어)','반도체 주식','반도체 회사만 골라 사업·숫자로 분석 — SOD와 가장 비슷한 해외 주식 채널'),
 ('g_ales','UCXhrqxFZbG-k8l7v-XhX3ZQ','Ale\'s World of Stocks','미국(영어)','성장주','"지금 살 주식 3개"처럼 종목을 콕 집어 말함'),
 ('g_divology','UCgCh-2AfEBtWrNBC2OoNQYg','Dividendology','미국(영어)','배당주','배당주를 숫자로 비교해 좋은 곳·나쁜 곳을 고름'),
 ('g_graham','UCV6KDgJskWaEckne5aPA0aQ','Graham Stephan','미국(영어)','경제·재테크','미국 경제·부동산·주식 시장 전체 흐름을 쉽게 설명'),
 ('g_jikh','UCGy7SkBjcIAgTiwkXEtPnYg','Andrei Jikh','미국(영어)','경제·투자','시장 흐름과 큰 종목·코인을 그림으로 쉽게 설명'),
]
D=json.load(open(P));TK={n:tk for n,tk,_ in A.D}
subs={l.split('\t')[0] for l in open('/home/user/barunmom-crm/econ/news/subs.tsv') if l.startswith('UC')}
have={c['k'] for c in D['chs']};nv=0;added=[]
for k,id_,name,cty,kind,why in G:
    if not os.path.exists(f'lists/{k}.tsv'):continue
    mt=json.load(open(f'lists/{k}.tsv.meta')) if os.path.exists(f'lists/{k}.tsv.meta') else {}
    r=A.run(k);nv+=r['n']
    for c in D['co'].values():c['ch'].pop(k,None)  # 다시 돌릴 때 겹치지 않게
    for h in r['hits']:
        est=1 if re.search(r'개월|년',h['rel']) else 0
        for n in h['co']:
            c=D['co'].setdefault(n,dict(tk=TK.get(n,''),cat='',ch={}))
            c['ch'].setdefault(k,[]).append([h['v'],h['d'],A.clean(h['t'])[:90].strip(),h['tone'],est])
    top3=[n for n,_ in collections.Counter(x for h in r['hits'] for x in h['co']).most_common(3)]
    m=dict(k=k,name=name,short=name[:14],id=id_,subs=round(mt['subs'],2) if mt.get('subs') is not None else None,cty=cty,kind=kind,why=why+(' · 자주 다룬 회사: '+', '.join(top3) if top3 else ''),sub=id_ in subs,kr=False,g='rec',n=r['n'],nh=len(r['hits']),oldest=r['oldest'],glob=1)
    D['chs']=[c for c in D['chs'] if c['k']!=k]+[m];added.append((k,r['n'],len(r['hits'])))
for c in D['co'].values():
    for k in c['ch']:c['ch'][k].sort(key=lambda v:v[1],reverse=True)
top=sorted(D['co'],key=lambda n:-len(D['co'][n]['ch'].get('sod',[])))[:30]
for m in D['chs']:
    if m.get('glob'):m['ov']=round(sum(1 for n in top if m['k'] in D['co'][n]['ch'])/len(top)*100)
D['nv']=D.get('nv',0)+nv
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)));D['at']=now.strftime('%Y-%m-%d %H:%M');D['upd']=now.isoformat()
json.dump(D,open(P,'w'),ensure_ascii=False,separators=(',',':'))
for a in added:print(*a)
