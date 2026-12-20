"""SOD(에스오디) 새 영상 자동 반영: 유튜브 RSS(최근 15개) → 제목·설명에서 회사 이름 찾기 → econ/news/sod.json 갱신.
- recent: 최신 영상 목록(새 것 위), 각 영상에 나온 회사
- 새로 올라온 영상(scan_at 이후)만 회사별 영상 수(nv)·최근(last)·근거 영상(vids)에 더함
자막 정밀 분석(왜 언급했나 문장 고치기)은 Claude가 따로 함."""
import json, re, sys, urllib.request, xml.etree.ElementTree as ET, datetime
P = 'econ/news/sod.json'; DP = 'econ/news/sod-dict.json'
CID = 'UCSPMRoAphbObUYeDaX367Fg'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
D = json.load(open(P)); DICT = json.load(open(DP))
RX = [(n, tk, re.compile('|'.join(('(?<![a-z0-9])' + a) if re.match('[a-z0-9]', a) else a for a in al))) for n, tk, al in DICT]
def norm(t):
    t = re.sub(r'https?://\S+|www\.\S+', ' ', t)
    out = []
    for i, c in enumerate(t):
        if c.isspace():
            if out and re.match('[A-Za-z0-9]', out[-1]) and re.match('[A-Za-z0-9]', t[i+1:i+2] or ' '): out.append(' ')
            continue
        out.append(c.lower())
    return ''.join(out)
import time
ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015', 'm': 'http://search.yahoo.com/mrss/'}
def entries():
    # 1) 유튜브 RSS (가끔 503 → 몇 번 다시)  2) 안 되면 '내 구독 전체'(subs.json)에 모인 SOD 영상으로
    for a in range(5):
        try:
            x = urllib.request.urlopen(urllib.request.Request('https://www.youtube.com/feeds/videos.xml?channel_id=' + CID, headers={'User-Agent': UA}), timeout=20).read()
            out = []
            for e in ET.fromstring(x).findall('a:entry', ns):
                g = e.find('m:group', ns); dd = g.find('m:description', ns) if g is not None else None
                out.append(dict(v=e.find('yt:videoId', ns).text, t=e.find('a:title', ns).text or '', p=e.find('a:published', ns).text,
                                ds=(dd.text if dd is not None else '') or '', sh='/shorts/' in (e.find('a:link', ns).get('href') or '')))
            return out
        except Exception as ex:
            print('rss retry', a, ex, file=sys.stderr); time.sleep(6 * (a + 1))
    try:
        S = json.load(open('econ/news/subs.json')); out = []
        for v in S.get('vids', []):
            if v.get('c') == CID or v.get('cid') == CID or v.get('ch') == CID:
                p = datetime.datetime.strptime(v['d'], '%Y-%m-%d %H:%M').replace(tzinfo=datetime.timezone(datetime.timedelta(hours=9))).astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S+00:00')
                out.append(dict(v=v['v'], t=v.get('t', ''), p=p, ds=v.get('ds', ''), sh=bool(v.get('sh'))))
        print('fallback subs.json', len(out)); return out
    except Exception as ex:
        print('fallback fail', ex, file=sys.stderr); return []
EN = entries()
if not EN: print('sod: no feed, skip'); sys.exit(0)
scan_at = D.get('scan_at', '2026-12-20T05:00:00+00:00')
seen = set(D.get('seen', []))
recent = {r['v']: r for r in D.get('recent', [])}
byname = {c['n']: c for c in D['co']}; minor = {m['n']: m for m in D.get('minor', [])}
added = 0
for e in EN:
    vid = e['v']; title = e['t']; pub = e['p']; desc = e['ds']
    day = (datetime.datetime.fromisoformat(pub).astimezone(datetime.timezone(datetime.timedelta(hours=9)))).strftime('%Y-%m-%d')
    T = norm(title + ' ' + desc[:1500]); tt = norm(title)
    hits = [n for n, tk, r in RX if r.search(T)]
    hits.sort(key=lambda n: (0 if [r for nn, tk, r in RX if nn == n][0].search(tt) else 1))
    recent[vid] = dict(v=vid, d=day, p=pub, t=title, cos=hits, sh=e['sh'])
    if vid in seen or pub <= scan_at: continue
    seen.add(vid); added += 1
    for n in hits:
        tk = [t for nn, t, r in RX if nn == n][0]
        if n in byname:
            c = byname[n]; c['nv'] += 1; c['last'] = max(c.get('last', ''), day)
            if not any(v['v'] == vid for v in c['vids']): c['vids'].insert(0, dict(v=vid, d=day, t=title, new=1))
        elif n in minor:
            minor[n]['nv'] += 1; minor[n]['last'] = max(minor[n].get('last', ''), day); minor[n].setdefault('first', day)
        else:
            minor[n] = dict(n=n, tk=tk, nv=1, first=day, last=day); D.setdefault('minor', []).append(minor[n])
    D['scan']['v' if not recent[vid]['sh'] else 's'] += 1
D['recent'] = sorted(recent.values(), key=lambda r: r.get('p') or r['d'], reverse=True)[:30]
D['seen'] = sorted(seen)[-500:]
D['upd'] = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M')
json.dump(D, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print('sod: new', added, 'recent', len(D['recent']))
