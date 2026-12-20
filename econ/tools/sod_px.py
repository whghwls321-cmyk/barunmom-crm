"""SOD(에스오디) 언급 종목 따라가기: 영상이 올라온 날 샀다면 그 뒤 주가가 어떻게 됐나.
- 입력: econ/news/sod.json (회사별 말투 tone, 근거 영상 vids 날짜, 처음 언급 first)
- 가격: Yahoo Finance 일봉 종가(지연 시세). 같은 기간 시장 지수와 비교.
- 출력: econ/news/sod-px.json. 6시간 안에 만든 게 있고 새 영상이 없으면 건너뜀.
매수 시점 = 영상 날짜 '다음' 거래일 종가(한국장은 영상이 장 마감 뒤에 올라오는 경우가 많아서), 미국 등은 영상 날짜 이후 첫 종가."""
import json, sys, os, time, datetime, urllib.request, urllib.parse
P = 'econ/news/sod.json'; OUT = 'econ/news/sod-px.json'
UA = {'User-Agent': 'Mozilla/5.0 (economy dashboard data refresh)'}
D = json.load(open(P))
now = datetime.datetime.now(datetime.timezone.utc)
try:
    old = json.load(open(OUT))
    age = (now - datetime.datetime.fromisoformat(old['at_utc'])).total_seconds() / 3600
    if age < 6 and old.get('src_upd') == D.get('upd') and '--force' not in sys.argv:
        print('sod_px: fresh, skip'); sys.exit(0)
except Exception:
    old = None
def get(url):
    for a in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r: return r.read().decode()
        except Exception as e:
            print('retry', url, e, file=sys.stderr); time.sleep(3 * (a + 1))
def daily(sym):
    t = get(f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range=10y&interval=1d')
    try:
        r = json.loads(t)['chart']['result'][0]; m = r['meta']; c = r['indicators']['quote'][0]['close']; off = m.get('gmtoffset', 0); pts = []
        for i, ts in enumerate(r.get('timestamp') or []):
            if c[i] is not None: pts.append((datetime.datetime.utcfromtimestamp(ts + off).strftime('%Y-%m-%d'), float('%.6g' % c[i])))
        return m, pts
    except Exception as e:
        print('fail', sym, e, file=sys.stderr); return None, []
def mk(tk):
    return tk.rsplit('.', 1)[1] if '.' in tk else 'US'
BMN = {'^GSPC': 'S&P 500(미국 대표 500개 기업 지수)', '^KS11': '코스피(KOSPI, Korea Composite Stock Price Index · 한국 종합주가지수)', '^KQ11': '코스닥(KOSDAQ · 한국 기술주 시장 지수)', '^HSI': '항셍(Hang Seng · 홍콩 대표 지수)', '000001.SS': '상하이 종합 지수'}
def bm(tk):
    m = mk(tk); return {'KS': '^KS11', 'KQ': '^KQ11', 'HK': '^HSI', 'SZ': '000001.SS', 'SS': '000001.SS'}.get(m, '^GSPC')
def idx_after(pts, d, strict):
    for i, (dd, _) in enumerate(pts):
        if dd > d or (not strict and dd == d): return i
    return None
def pct(a, b): return round((b / a - 1) * 100, 2)
HZ = [('r1', 21), ('r3', 63), ('r6', 126), ('r12', 252)]
def window(pts, bpts, d, strict):
    i = idx_after(pts, d, strict)
    if i is None: return None
    d0, p0 = pts[i]; e = dict(d0=d0, p0=p0)
    j = idx_after(bpts, d0, False) if bpts else None
    for k, n in HZ:
        if i + n < len(pts):
            e[k] = pct(p0, pts[i + n][1])
            if j is not None and j + n < len(bpts): e['b' + k[1:]] = pct(bpts[j][1], bpts[j + n][1])
    e['rn'] = pct(p0, pts[-1][1]); e['days'] = len(pts) - 1 - i
    if j is not None: e['bn'] = pct(bpts[j][1], bpts[-1][1])
    return e
cache = {}
def series(sym):
    if sym not in cache: cache[sym] = daily(sym); time.sleep(0.4)
    return cache[sym]
co = {}; bms = set()
for c in D['co'] + [dict(m, yt={'tone': '잠깐 언급'}, vids=[], minor=1) for m in D.get('minor', [])]:
    tk = c.get('tk') or ''
    if not tk or tk == '비상장': continue
    m, pts = series(tk)
    if not pts: continue
    b = bm(tk); bms.add(b); _, bpts = series(b)
    strict = mk(tk) in ('KS', 'KQ', 'HK', 'SZ', 'SS', 'T', 'TW')
    ev = []
    for v in c.get('vids', []):
        e = window(pts, bpts, v['d'], strict)
        if e: e.update(v=v['v'], d=v['d'], t=v['t']); ev.append(e)
    ev.sort(key=lambda e: e['d'], reverse=True)
    first = window(pts, bpts, c.get('first') or pts[0][0], strict)
    if first and c.get('first', '') < pts[0][0]: first['pre'] = 1
    last = window(pts, bpts, c.get('last') or pts[-1][0], strict)
    st = max(c.get('first') or pts[0][0], pts[0][0])
    w = [p for p in pts if p[0] >= st]
    w = w[::max(1, len(w) // 150)] + ([pts[-1]] if w and w[-1] != pts[-1] else [])
    co[c['n']] = dict(tk=tk, tone=(c.get('yt') or {}).get('tone', '중립'), bm=b, cur=(m or {}).get('currency'), px=pts[-1][1], pxd=pts[-1][0],
                     first=first, last=last, ev=ev, w=[[d, p] for d, p in w])
    print('ok', c['n'], tk, len(ev))
bw = {}
for b in sorted(bms):
    _, bp = series(b)
    if bp:
        x = [p for p in bp if p[0] >= '2019-01-01']; x = x[::max(1, len(x) // 300)] + [bp[-1]]
        bw[b] = dict(n=BMN.get(b, b), w=[[d, p] for d, p in x], px=bp[-1][1], pxd=bp[-1][0])
if len(co) < 10 and old:
    print('too few prices, keep old', len(co)); sys.exit(0)
kst = now.astimezone(datetime.timezone(datetime.timedelta(hours=9)))
json.dump(dict(at=kst.strftime('%Y-%m-%d %H:%M'), at_utc=now.isoformat(), src_upd=D.get('upd'), src='Yahoo Finance 일봉 종가(지연 시세)', co=co, bm=bw),
          open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('sod_px: wrote', len(co))
