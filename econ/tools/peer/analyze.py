# 채널 영상 제목에서 회사 찾기 + 날짜 추정 + 말투(제목 단어) → peer-raw.json
import json,re,sys,datetime
TODAY=datetime.date(2026,12,20)
D=json.load(open('dict-ext.json'))
PAT=[]
for n,tk,al in D:
    ps=[]
    for a in al:
        ps.append(('(?<![a-z])' if re.match(r'[a-z0-9]',a) else '(?<![가-힣])' if len(re.match(r'[가-힣]*',a).group(0))<=3 else '')+a)
    if ps: PAT.append((n,tk,re.compile('|'.join(ps))))
AFF=r'증권|리서치|센터장|대표|교수|연구원|연구위원|이사|팀장|기자|위원|애널리스트|회계사|박사|부장|본부장|매니저|큐레이터|작가|변호사'
def clean(t):
    p=t.split('|')
    if len(p)>1 and re.search(AFF,p[-1]): t='|'.join(p[:-1])
    t=re.sub(r'\(([^()]*)\)\s*$',lambda m:'' if re.search(AFF,m.group(1)) else m.group(0),t)
    t=re.sub(r'ㅣ[^ㅣ]*$',lambda m:'' if re.search(AFF,m.group(0)) else m.group(0),t)
    return t
def norm(t):
    t=clean(t).lower()
    return t
U={'초':0,'분':0,'시간':0,'일':1,'주':7,'개월':30.44,'년':365.25}
def rel(s):
    m=re.search(r'(\d+)\s*(초|분|시간|일|주|개월|년)',s)
    if not m: return None
    n,u=int(m.group(1)),m.group(2)
    lo=n*U[u]; hi=(n+1)*U[u] if u in('주','개월','년') else lo
    if u=='일': hi=lo
    return (lo,hi,m.group(0))
def dates(rows):
    # rows newest→oldest. 같은 표시끼리 순서대로 범위 안에 고르게 배치
    out=[None]*len(rows);i=0
    while i<len(rows):
        r=rel(rows[i][2]);j=i
        while j+1<len(rows) and rows[j+1][2]==rows[i][2]: j+=1
        if r:
            lo,hi,_=r;k=j-i+1
            for x in range(i,j+1):
                age=lo+(hi-lo)*((x-i+0.5)/k) if hi>lo else lo
                out[x]=(TODAY-datetime.timedelta(days=round(age))).isoformat()
        i=j+1
    # 순서 보정(최신이 위)
    last='9999'
    for x in range(len(out)):
        if out[x] and out[x]>last: out[x]=last
        if out[x]: last=out[x]
    return out
POS=r'급등|폭등|기회|수혜|매수|사야|담아|저평가|대박|신고가|부활|역전|승자|1위|독주|압도|최강|혁신|돌파|날개|성장|주목|top pick|buy(?![a-z])|undervalued|winner|bullish|soar|skyrocket|dominat|breakthrough|growth'
NEG=r'위기|폭락|급락|몰락|추락|끝났|망|버블|거품|위험|경고|적자|쇼크|최악|하락|굴욕|충격|실패|팔아|매도|고점|sell(?![a-z])|bubble|crash|collapse|fail|bearish|overvalued|dying|decline|problem|trouble|disaster|downfall|death'
def tone(t):
    t=t.lower();p=len(re.findall(POS,t));n=len(re.findall(NEG,t))
    return 'rec' if p>n else 'bad' if n>p else 'neu'
BADT={'OPEN','NOW','SHOP','COST','SNOW','HOOD','LITE','TEM','ARM','DELL','META','COIN','JOBY','NIO','PDD','AMD','IBM','GFS','STM','ADI'}
TKP=[(n,re.compile(r'(?<![A-Za-z$])\$?'+tk+r'(?![A-Za-z])')) for n,tk,al in D if re.fullmatch(r'[A-Z]{3,5}',tk or '') and tk not in BADT]
def run(k):
    rows=[l.rstrip('\n').split('\t') for l in open(f'lists/{k}.tsv') if l.strip()]
    rows=[r+['']*(4-len(r)) for r in rows]
    ds=dates(rows);hits=[]
    for r,d in zip(rows,ds):
        t=norm(r[1]);cs=[n for n,tk,p in PAT if p.search(t)]
        raw=clean(r[1]);cs+=[n for n,p in TKP if n not in cs and p.search(raw)]
        if cs: hits.append(dict(v=r[0],t=r[1],d=d,rel=r[2],views=r[3],co=cs,tone=tone(r[1])))
    return dict(n=len(rows),oldest=ds[-1] if ds else None,hits=hits)
if __name__=='__main__':
    res={}
    for k in sys.argv[1:]:
        res[k]=run(k);print(k,res[k]['n'],len(res[k]['hits']),res[k]['oldest'])
    json.dump(res,open('peer-raw.json','w'),ensure_ascii=False)
