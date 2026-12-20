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
top=[c['n'] for c in sorted(SOD['co'],key=lambda c:-c.get('nv',0))[:30]]
for m in chs:
    m['ov']=round(sum(1 for n in top if n in co and m['k'] in co[n]['ch'])/len(top)*100) if m['k']!='sod' else 100
rec=[dict(name=n,id=i,subs=s,cty=c,kind=kd,why=w,sub=i in subs,kr=c=='한국') for n,i,s,c,kd,w in M['rec']]
chs=[chs[0]]+sorted(chs[1:],key=lambda m:-m['ov'])
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
out=dict(at=now.strftime('%Y-%m-%d %H:%M'),upd=now.isoformat(),nv=nv,nsub=len(subs),chs=chs,rec=rec,co=co)
json.dump(out,open('/home/user/barunmom-crm/econ/news/peer.json','w'),ensure_ascii=False,separators=(',',':'))
for m in chs: print(m['k'],m['n'],m['nh'],m['ov'],m['sub'],m['oldest'])
print('co',len(co),'multi',sum(1 for c in co.values() if len(c['ch'])>=2))
