import sys,json,re,urllib.request,urllib.parse
def get(u):
    r=urllib.request.Request(u,headers={'Accept-Language':'ko-KR,ko;q=0.9','User-Agent':'Mozilla/5.0'})
    return urllib.request.urlopen(r,timeout=30).read().decode('utf8','ignore')
def init(h):
    m=re.search(r'var ytInitialData = (\{.*?\});</script>',h)
    return json.loads(m.group(1)) if m else {}
def walk(o,key,out):
    if isinstance(o,dict):
        for k,v in o.items():
            if k==key: out.append(v)
            walk(v,key,out)
    elif isinstance(o,list):
        for v in o: walk(v,key,out)
def txt(x):
    if not x: return ''
    if 'simpleText' in x: return x['simpleText']
    return ''.join(r.get('text','') for r in x.get('runs',[]))
def search(q):
    h=get('https://www.youtube.com/results?search_query='+urllib.parse.quote(q)+'&sp=EgIQAg%253D%253D')
    out=[];walk(init(h),'channelRenderer',out)
    res=[]
    for c in out:
        res.append(dict(id=c.get('channelId'),name=txt(c.get('title')),handle=txt(c.get('subscriberCountText')),subs=txt(c.get('videoCountText')),desc=txt(c.get('descriptionSnippet'))[:120]))
    return res
if __name__=='__main__':
    allr={}
    for q in sys.argv[1:]:
        for r in search(q):
            r['q']=q; allr.setdefault(r['id'],r)
    for r in allr.values(): print(json.dumps(r,ensure_ascii=False))
