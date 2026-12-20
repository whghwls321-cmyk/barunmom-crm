# 채널 /videos 페이지(웹 화면과 같은 방식)로 영상 id·제목 모으기
import json,re,sys,urllib.request,time
from ytsearch import walk,txt
H={'Accept-Language':'ko-KR,ko;q=0.9','User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
def get(u,data=None):
    r=urllib.request.Request(u,data=data,headers=dict(H,**({'Content-Type':'application/json'} if data else {})))
    return urllib.request.urlopen(r,timeout=40).read().decode('utf8','ignore')
def items(o):
    out=[];walk(o,'richItemRenderer',out);res=[]
    for it in out:
        c=it.get('content',{});v=c.get('videoRenderer');l=c.get('lockupViewModel')
        if v: res.append((v['videoId'],txt(v.get('title')),txt(v.get('publishedTimeText')),txt(v.get('viewCountText'))))
        elif l:
            m=l['metadata']['lockupMetadataViewModel'];parts=[]
            for r in m.get('metadata',{}).get('contentMetadataViewModel',{}).get('metadataRows',[]):
                for p in r.get('metadataParts',[]): parts.append(p.get('text',{}).get('content',''))
            res.append((l.get('contentId'),m['title']['content'],parts[-1] if parts else '',parts[0] if parts else ''))
    return res
def cont(o):
    out=[];walk(o,'continuationItemRenderer',out)
    for c in out:
        t=c.get('continuationEndpoint',{}).get('continuationCommand',{}).get('token')
        if t: return t
    return None
def run(chid,cap):
    h=get(f'https://www.youtube.com/channel/{chid}/videos')
    key=re.search(r'"INNERTUBE_API_KEY":"([^"]+)"',h).group(1)
    ver=re.search(r'"INNERTUBE_CLIENT_VERSION":"([^"]+)"',h).group(1)
    d=json.loads(re.search(r'var ytInitialData = (\{.*?\});</script>',h).group(1))
    res=items(d);tok=cont(d)
    while tok and len(res)<cap:
        time.sleep(0.5)
        body=json.dumps({'context':{'client':{'clientName':'WEB','clientVersion':ver,'hl':'ko','gl':'KR'}},'continuation':tok}).encode()
        j=json.loads(get(f'https://www.youtube.com/youtubei/v1/browse?key={key}&prettyPrint=false',body))
        r=items(j);res+=r;tok=cont(j) if r else None
    return res
if __name__=='__main__':
    chid,cap,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]
    r=run(chid,cap)
    with open(out,'w') as f:
        for x in r: f.write('\t'.join(x)+'\n')
    print(chid,len(r))
