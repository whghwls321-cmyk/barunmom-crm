"""유튜버 추천 화면의 '종목 누르면 차트'용 주가 파일: econ/news/chart/<티커>.json
- 대상: SOD 언급 종목(sod.json) + 다른 유튜브 채널 언급 종목(peer.json) + 비교 지수
- 내용: 최근 300거래일 일봉 종가 + 그 전(2016~)은 5거래일마다 하나. Yahoo Finance(지연 시세).
- 한 종목은 20시간에 한 번만 받음(_idx.json에 받은 시각). 한국 종목도 그려지게(TradingView 공개 위젯은 한국거래소 종목을 못 보여 줌)."""
import json, os, sys, time, datetime, urllib.request, urllib.parse
DIR = 'econ/news/chart'; os.makedirs(DIR, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (economy dashboard data refresh)'}
now = datetime.datetime.now(datetime.timezone.utc)
IDX = os.path.join(DIR, '_idx.json')
try: idx = json.load(open(IDX))
except Exception: idx = {}
tks = set(['^GSPC', '^KS11', '^KQ11', '^HSI', '000001.SS'])
try:
    D = json.load(open('econ/news/sod.json'))
    for c in D['co'] + D.get('minor', []): tks.add(c.get('tk') or '')
except Exception as e: print('sod.json', e)
try:
    P = json.load(open('econ/news/peer.json'))
    for c in P.get('co', {}).values(): tks.add(c.get('tk') or '')
except Exception as e: print('peer.json', e)
tks = sorted(t for t in tks if t and t != '비상장' and '/' not in t)
def safe(t): return t.replace('^', '_').replace('=', '_')
def get(url):
    for a in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r: return r.read().decode()
        except Exception as e:
            print('retry', url, e, file=sys.stderr); time.sleep(3 * (a + 1))
n = 0; t0 = time.time()
for tk in tks:
    last = idx.get(tk)
    if last and (now - datetime.datetime.fromisoformat(last)).total_seconds() < 20 * 3600 and os.path.exists(os.path.join(DIR, safe(tk) + '.json')): continue
    if time.time() - t0 > 330: print('time up'); break
    t = get(f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(tk)}?range=10y&interval=1d'); time.sleep(0.3)
    try:
        r = json.loads(t)['chart']['result'][0]; m = r['meta']; c = r['indicators']['quote'][0]['close']; off = m.get('gmtoffset', 0); pts = []
        for i, ts in enumerate(r.get('timestamp') or []):
            if c[i] is not None: pts.append([datetime.datetime.fromtimestamp(ts + off, datetime.timezone.utc).strftime('%Y-%m-%d'), float('%.6g' % c[i])])
    except Exception as e:
        print('fail', tk, e, file=sys.stderr); continue
    if not pts: continue
    old, new = pts[:-300], pts[-300:]
    json.dump(dict(tk=tk, n=m.get('longName') or m.get('shortName'), cur=m.get('currency'), w=old[::5], d=new), open(os.path.join(DIR, safe(tk) + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    idx[tk] = now.isoformat(); n += 1
json.dump(idx, open(IDX, 'w'), separators=(',', ':'), sort_keys=True)
print('chart_px: wrote', n, 'of', len(tks))
