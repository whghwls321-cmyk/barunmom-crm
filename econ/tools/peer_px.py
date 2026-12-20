"""비슷한 채널(SOD 포함) 언급 종목 맞았나: 영상 날 샀다면 1·3·6·12개월 뒤·오늘 주가가 어땠나.
- 입력: econ/news/peer.json (채널별 언급 영상: 회사·날짜·제목 말투)
- 가격: Yahoo Finance 일봉 종가(지연 시세). 같은 기간 시장 지수(미국 S&P 500, 한국 코스피·코스닥 등)와 비교.
- 출력: econ/news/peer-px.json. 6시간 안에 만든 게 있고 자료가 그대로면 건너뜀.
sod_px.py와 같은 규칙: 한국·아시아장은 영상 다음 거래일 종가, 미국 등은 영상 날짜 이후 첫 종가에 샀다고 침."""
import json, sys, time, datetime, urllib.request, urllib.parse
P = 'econ/news/peer.json'; OUT = 'econ/news/peer-px.json'
UA = {'User-Agent': 'Mozilla/5.0 (economy dashboard data refresh)'}
D = json.load(open(P))
now = datetime.datetime.now(datetime.timezone.utc)
try:
    old = json.load(open(OUT))
    age = (now - datetime.datetime.fromisoformat(old['at_utc'])).total_seconds() / 3600
    if age < 6 and old.get('src_upd') == D.get('upd') and '--force' not in sys.argv:
        print('peer_px: fresh, skip'); sys.exit(0)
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
def mk(tk): return tk.rsplit('.', 1)[1] if '.' in tk else 'US'
BMN = {'^GSPC': 'S&P 500', '^KS11': '코스피', '^KQ11': '코스닥', '^HSI': '항셍', '000001.SS': '상하이 종합', '^N225': '닛케이 225', '^TWII': '대만 가권', '^STOXX50E': '유로 스톡스 50'}
def bm(tk):
    return {'KS': '^KS11', 'KQ': '^KQ11', 'HK': '^HSI', 'SZ': '000001.SS', 'SS': '000001.SS', 'T': '^N225', 'TW': '^TWII', 'DE': '^STOXX50E', 'PA': '^STOXX50E', 'AS': '^STOXX50E'}.get(mk(tk), '^GSPC')
def idx_after(pts, d, strict):
    for i, (dd, _) in enumerate(pts):
        if dd > d or (not strict and dd == d): return i
    return None
def pct(a, b): return round((b / a - 1) * 100, 1)
HZ = [21, 63, 126, 252]
def window(pts, bpts, d, strict):
    i = idx_after(pts, d, strict)
    if i is None: return None
    p0 = pts[i][1]; j = idx_after(bpts, pts[i][0], False) if bpts else None
    r = [pct(p0, pts[i + n][1]) if i + n < len(pts) else None for n in HZ] + [pct(p0, pts[-1][1])]
    b = [(pct(bpts[j][1], bpts[j + n][1]) if j is not None and j + n < len(bpts) else None) for n in HZ] + [pct(bpts[j][1], bpts[-1][1]) if j is not None else None]
    return r + b
cache = {}
def series(sym):
    if sym not in cache: cache[sym] = daily(sym); time.sleep(0.35)
    return cache[sym]
ev = {}; px = {}
for n, c in D['co'].items():
    tk = c.get('tk') or ''
    if not tk or tk == '비상장': continue
    m, pts = series(tk)
    if not pts: continue
    _, bpts = series(bm(tk)); strict = mk(tk) in ('KS', 'KQ', 'HK', 'SZ', 'SS', 'T', 'TW')
    px[n] = [pts[-1][1], pts[-1][0], (m or {}).get('currency')]
    e = {}
    for k, vs in c['ch'].items():
        for v in vs:
            w = window(pts, bpts, v[1], strict)
            if w: e[v[0]] = w
    ev[n] = e
    print('ok', n, tk, len(e))
if len(ev) < 20 and old:
    print('too few prices, keep old', len(ev)); sys.exit(0)
kst = now.astimezone(datetime.timezone(datetime.timedelta(hours=9)))
json.dump(dict(at=kst.strftime('%Y-%m-%d %H:%M'), at_utc=now.isoformat(), src_upd=D.get('upd'), src='Yahoo Finance 일봉 종가(지연 시세)',
               hz=['1개월', '3개월', '6개월', '1년', '오늘까지'], bmn=BMN, ev=ev, px=px), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('peer_px: wrote', len(ev))
