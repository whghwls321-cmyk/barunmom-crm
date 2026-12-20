import json,re,datetime,sys
sys.path.insert(0,'.')
import analyze as A
M=json.load(open('chmeta.json'))
subs={l.split('\t')[0] for l in open('/home/user/barunmom-crm/econ/news/subs.tsv') if l.startswith('UC')}
SOD=json.load(open('/home/user/barunmom-crm/econ/news/sod.json'))
TK={n:tk for n,tk,_ in A.D}
CAT={c['n']:c.get('cat') for c in SOD['co']}
co={};chs=[];nv=0
SHORT={'unrealtech':'안될공학','understanding':'언더스탠딩','3protv':'삼프로TV','syuka':'슈카월드','myf':'미래채널','theelec':'디일렉','ttimes':'티타임즈','wtn':'월텍남','ohsun':'오선','techmong':'테크몽','asianometry':'Asianometry','ttpotato':'TechTechPotato','highyield':'High Yield','anastasi':'Anastasi','tsyou':'Ticker Symbol YOU','sod':'SOD'}
def add(n,k,row):
    c=co.setdefault(n,dict(tk=TK.get(n) or next((x.get('tk') for x in SOD['co'] if x['n']==n),''),cat=CAT.get(n) or '',ch={}))
    c['ch'].setdefault(k,[]).append(row)
for k,name,id_,sb,cty,kind,why in M['an']:
    meta=dict(k=k,name=name,short=SHORT.get(k,name),id=id_,subs=sb,cty=cty,kind=kind,why=why,sub=id_ in subs,kr=cty=='한국')
    if k=='sod':
        n=0;seen=set()
        for c in SOD['co']:
            for v in c.get('vids',[]):
                add(c['n'],'sod',[v['v'],v['d'],v['t'][:90],A.tone(v['t']),0]);seen.add(v['v'])
        meta.update(n=SOD['scan']['v'],nh=len(seen),oldest=min(c.get('first') or '9' for c in SOD['co']))
    else:
        r=A.run(k);nv+=r['n']
        for h in r['hits']:
            est=1 if re.search(r'개월|년',h['rel']) else 0
            for n in h['co']: add(n,k,[h['v'],h['d'],A.clean(h['t'])[:90].strip(),h['tone'],est])
        meta.update(n=r['n'],nh=len(r['hits']),oldest=r['oldest'])
    chs.append(meta)
for c in co.values():
    for k in c['ch']: c['ch'][k].sort(key=lambda v:v[1],reverse=True)
import os,collections
TSV={}
for l in open('/home/user/barunmom-crm/econ/news/subs.tsv'):
    p=l.rstrip('\n').split('\t')
    if len(p)>=3 and p[0].startswith('UC'): TSV[p[0]]=(p[1],p[2])
RECM={r[1]:r for r in M['rec']}
for l in open('chans2.tsv'):
    k,id_=l.split()
    if not os.path.exists(f'lists/{k}.tsv'): continue
    mt=json.load(open(f'lists/{k}.tsv.meta')) if os.path.exists(f'lists/{k}.tsv.meta') else {}
    r=A.run(k);nv+=r['n']
    for h in r['hits']:
        est=1 if re.search(r'개월|년',h['rel']) else 0
        for n in h['co']: add(n,k,[h['v'],h['d'],A.clean(h['t'])[:90].strip(),h['tone'],est])
    top3=[n for n,_ in collections.Counter(x for h in r['hits'] for x in h['co']).most_common(3)]
    if id_ in RECM:
        _,_,sb,cty,kind,why=RECM[id_];name=RECM[id_][0];g='rec'
    else:
        name=TSV.get(id_,(mt.get('name') or k,''))[0];sb=mt.get('subs');cty='한국';kind=TSV.get(id_,('','경제·투자'))[1];g='sub'
        why=('종목 추천 대신 나스닥 단타 매매 기법을 가르치는 채널(영상 82개 기법은 주식 › 자동 매매 규칙에 반영). 회사 언급이 없어 적중률 채점 대상 아님' if id_=='UCfu0gSdwD_VUO9Wwyg1eRxw' else '영상 목록이 비어 있음(쇼츠·라이브만 올리는 채널)' if r['n']==0 else '자주 다룬 회사: '+', '.join(top3)) if top3 else '회사 이름이 제목에 거의 안 나오는 채널(재테크·절약·세금 등)'
    if mt.get('subs') is not None: sb=round(mt['subs'],2)
    chs.append(dict(k=k,name=name,short=name.split(' - ')[0].split('|')[0].split(' (')[0][:14],id=id_,subs=sb,cty=cty,kind=kind,why=why,sub=id_ in subs,kr=not re.search(r'영어|중국어',cty),g=g,n=r['n'],nh=len(r['hits']),oldest=r['oldest']))
for m in chs: m.setdefault('g','core')
rec=[]
top=[c['n'] for c in sorted(SOD['co'],key=lambda c:-c.get('nv',0))[:30]]
for m in chs:
    m['ov']=round(sum(1 for n in top if n in co and m['k'] in co[n]['ch'])/len(top)*100) if m['k']!='sod' else 100

chs=[chs[0]]+sorted(chs[1:],key=lambda m:({'core':0,'rec':1,'sub':2}[m['g']],-m['ov']))
for c in co.values():
    for k in c['ch']: c['ch'][k].sort(key=lambda v:v[1],reverse=True)
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
out=dict(at=now.strftime('%Y-%m-%d %H:%M'),upd=now.isoformat(),nv=nv,nsub=len(subs),chs=chs,rec=rec,co=co)
json.dump(out,open('/home/user/barunmom-crm/econ/news/peer.json','w'),ensure_ascii=False,separators=(',',':'))
for m in chs: print(m['k'],m['n'],m['nh'],m['ov'],m['sub'],m['oldest'])
print('co',len(co),'multi',sum(1 for c in co.values() if len(c['ch'])>=2))
