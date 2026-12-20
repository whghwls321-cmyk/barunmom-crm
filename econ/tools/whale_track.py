#!/usr/bin/env python3
"""🎯 투자 고수 적중률: 각 투자자가 지난 약 2년(13F 9개 분기) 동안 '산 것'·'판 것'이 그 뒤 실제로 맞았나.
- 판정: 산 것(새로 삼·10% 넘게 늘림·상승 옵션) = 그 뒤 주가가 S&P 500보다 더 오르면 ✅
        판 것(다 팖·10% 넘게 줄임·하락 옵션) = 그 뒤 주가가 S&P 500보다 덜 오르면(더 내리면) ✅
- 시작점: 분기 마지막 날(그 사람이 들고 있던 때). 기간: 3·6·12개월(거래일 63·126·252일)과 오늘까지.
- 분기마다 산 것·판 것은 금액 큰 순 12개씩만(작은 것은 잡음).
- 지수형·퀀트(블랙록·뱅가드·골드만·시타델·르네상스)는 사고판 게 '판단'이 아니라서 뺌.
- 자료: SEC EDGAR 13F, Yahoo Finance 일봉 종가(지연). 결과 econ/news/whale-track.json. 사라는 추천 아님."""
import json, os, sys, time, io, datetime as dt, urllib.request, urllib.parse, xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
FUND = __import__('whale_funds').FUND
WT = __import__('whale_tickers')
OUT = os.path.join(ROOT, 'news', 'whale-track.json')
UA = {'User-Agent': 'economy-dashboard-refresh admin@economy-dashboard.invalid', 'Accept-Encoding': 'identity'}
YUA = {'User-Agent': 'Mozilla/5.0 (economy dashboard data refresh)'}
SKIP = {'blk': '지수 펀드(ETF)라 판단해서 사고파는 게 아님', 'vgd': '지수 펀드라 판단해서 사고파는 게 아님', 'gs': '고객 주문 거래가 섞여 있음',
        'cit': '하루에도 수없이 사고파는 거래 회사', 'rentec': '컴퓨터가 자동으로 사고파는 퀀트 펀드'}
NQ, TOP, HZ = 9, 12, [('m3', 63), ('m6', 126), ('m12', 252)]


def get(url, h=UA, tries=4, t=120):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=t) as r:
                return r.read()
        except Exception as e:
            print('retry', url[:90], e, file=sys.stderr); time.sleep(3 * (a + 1))
    return None


def filings(cik):
    j = json.loads(get('https://data.sec.gov/submissions/CIK%010d.json' % cik))
    r = j['filings']['recent']; out, seen = [], set()
    for i, f in enumerate(r['form']):
        if f == '13F-HR' and r['reportDate'][i] not in seen:
            seen.add(r['reportDate'][i]); out.append(dict(acc=r['accessionNumber'][i], fd=r['filingDate'][i], pe=r['reportDate'][i]))
    return out


def table(cik, acc):
    a = acc.replace('-', '')
    idx = json.loads(get('https://www.sec.gov/Archives/edgar/data/%d/%s/index.json' % (cik, a)))
    xs = [it for it in idx['directory']['item'] if it['name'].lower().endswith('.xml') and 'primary_doc' not in it['name'].lower()]
    if not xs: return None
    xs.sort(key=lambda it: -int(str(it.get('size') or 0).strip() or 0))
    raw = get('https://www.sec.gov/Archives/edgar/data/%d/%s/%s' % (cik, a, xs[0]['name']))
    H = {}
    for ev, el in ET.iterparse(io.BytesIO(raw)):
        if el.tag.split('}')[-1] != 'infoTable': continue
        g = lambda n: next((c.text or '' for c in el.iter() if c.tag.split('}')[-1] == n), '')
        k = (g('cusip').upper(), g('putCall').strip())
        x = H.setdefault(k, [g('nameOfIssuer').strip(), 0, 0])
        x[1] += float(g('value') or 0); x[2] += float(g('sshPrnamt') or 0)
        el.clear()
    return H


PX = {}


def daily(sym):
    if sym in PX: return PX[sym]
    raw = get('https://query1.finance.yahoo.com/v8/finance/chart/%s?range=5y&interval=1d' % urllib.parse.quote(sym), YUA, 2, 25)
    pts = []
    try:
        r = json.loads(raw)['chart']['result'][0]; c = r['indicators']['quote'][0]['close']; off = r['meta'].get('gmtoffset', 0)
        for i, ts in enumerate(r.get('timestamp') or []):
            if c[i] is not None: pts.append((dt.datetime.utcfromtimestamp(ts + off).strftime('%Y-%m-%d'), c[i]))
    except Exception:
        pass
    PX[sym] = pts; time.sleep(0.35)
    return pts


def at(pts, d):
    for i, (dd, _) in enumerate(pts):
        if dd >= d: return i
    return None


def pc(a, b): return round((b / a - 1) * 100, 1)


def main():
    s = open(os.path.join(ROOT, 'whales-tk.js')).read(); TK = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
    by = {}
    try:
        sec = json.loads(get('https://www.sec.gov/files/company_tickers.json'))
        for v in sec.values():
            n = WT.norm(v['title'])
            if n and n not in by: by[n] = v['ticker']
    except Exception as e:
        print('SEC 목록 실패', e, file=sys.stderr)
    def tick(cu, nm):
        t = TK.get(cu) or by.get(WT.norm(nm))
        return t.replace('.', '-') if t else None
    spx = daily('^GSPC')
    if not spx: print('no S&P', file=sys.stderr); return
    old = {}
    try: old = json.load(open(OUT)).get('f', {})
    except Exception: pass
    F = {}
    for k, v in FUND.items():
        if k in SKIP: F[k] = dict(skip=SKIP[k]); continue
        try:
            fs = filings(v[4])[:NQ]; time.sleep(0.2)
            tabs = []
            for f in fs:
                tabs.append(table(v[4], f['acc']) or {}); time.sleep(0.2)
            calls = []
            for qi in range(len(fs) - 1):
                cur, prev, f = tabs[qi], tabs[qi + 1], fs[qi]
                if not cur or not prev: continue
                buys, sells = [], []
                for key, x in cur.items():
                    p = prev.get(key)
                    if key[1] == 'Put':
                        if not p or x[2] > p[2] * 1.1: sells.append((x[1], key, x, '하락 옵션'))
                    elif key[1] == 'Call':
                        if not p or x[2] > p[2] * 1.1: buys.append((x[1], key, x, '상승 옵션'))
                    elif not p: buys.append((x[1], key, x, '새로 삼'))
                    elif p[2] and x[2] > p[2] * 1.1: buys.append((x[1], key, x, '+%d%% 늘림' % round((x[2] / p[2] - 1) * 100)))
                    elif p[2] and x[2] < p[2] * 0.9: sells.append((p[1], key, x, '%d%% 줄임' % round((x[2] / p[2] - 1) * 100)))
                for key, p in prev.items():
                    if not key[1] and key not in cur: sells.append((p[1], key, p, '다 팖'))
                for side, arr in (('b', buys), ('s', sells)):
                    for val, key, x, why in sorted(arr, key=lambda t: -t[0])[:TOP]:
                        calls.append(dict(q=f['pe'], fd=f['fd'], side=side, cu=key[0], n=x[0], why=why))
            ev = []
            for c in calls:
                t = tick(c['cu'], c['n'])
                if not t: continue
                pts = daily(t)
                i, j = at(pts, c['q']), at(spx, c['q'])
                if i is None or j is None or pts[i][0] > (dt.date.fromisoformat(c['q']) + dt.timedelta(days=7)).isoformat(): continue
                e = dict(q=c['q'], fd=c['fd'], s=c['side'], n=c['n'], tk=t, w=c['why'])
                for h, n in HZ + [('now', None)]:
                    a = len(pts) - 1 if n is None else i + n; b = len(spx) - 1 if n is None else j + n
                    if a < len(pts) and b < len(spx) and (n is not None or a - i >= 15):
                        r, m = pc(pts[i][1], pts[a][1]), pc(spx[j][1], spx[b][1])
                        e[h] = [r, m, 1 if (r > m if c['side'] == 'b' else r < m) else 0]
                ev.append(e)
            sm = {}
            for h, _ in HZ + [('now', None)]:
                xs = [e[h] for e in ev if h in e]
                if xs:
                    hit = sum(x[2] for x in xs)
                    bx = [e[h] for e in ev if h in e and e['s'] == 'b']; sx = [e[h] for e in ev if h in e and e['s'] == 's']
                    sm[h] = dict(n=len(xs), hit=hit, pct=round(hit / len(xs) * 100), bn=len(bx), bh=sum(x[2] for x in bx), sn=len(sx), sh=sum(x[2] for x in sx),
                                 ex=round(sum((x[0] - x[1]) if e['s'] == 'b' else (x[1] - x[0]) for e in ev if h in e for x in [e[h]]) / len(xs), 1))
            ev.sort(key=lambda e: (e['q'], e['s']), reverse=True)
            F[k] = dict(sm=sm, ev=ev, q0=fs[-1]['pe'] if fs else '', q1=fs[0]['pe'] if fs else '', nq=len(fs) - 1)
            print('ok', k, len(calls), len(ev), {h: (x['pct'], x['n']) for h, x in sm.items()}, file=sys.stderr)
        except Exception as e:
            print('fail', k, e, file=sys.stderr)
            if k in old: F[k] = old[k]
    # 공개 발언(말) 채점: econ/news/whale-says.json
    SY = []
    try:
        for c in json.load(open(os.path.join(ROOT, 'news', 'whale-says.json')))['list']:
            pts = daily(c['tk'].replace('.', '-')); i, j = at(pts, c['d']), at(spx, c['d'])
            e = dict(c)
            if i is not None and j is not None:
                for h, n in HZ + [('now', None)]:
                    a = len(pts) - 1 if n is None else i + n; b = len(spx) - 1 if n is None else j + n
                    if a < len(pts) and b < len(spx) and a > i:
                        r = pc(pts[i][1], pts[a][1]); m = 0.0 if c.get('m') else pc(spx[j][1], spx[b][1])
                        e[h] = [r, m, 1 if (r > m if c['s'] == 'b' else r < m) else 0]
                e['days'] = len(pts) - 1 - i; e['pend'] = 1 if e['days'] < 21 else 0
            SY.append(e)
    except Exception as ex:
        print('says fail', ex, file=sys.stderr)
    if len([1 for x in F.values() if 'sm' in x]) < 5 and old: print('too few, keep old', file=sys.stderr); return
    kst = dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    json.dump(dict(at=kst.strftime('%Y-%m-%d %H:%M'), px=spx[-1][0], src='SEC EDGAR 13F · Yahoo Finance 일봉 종가(지연)', f=F, says=SY), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))


main()
