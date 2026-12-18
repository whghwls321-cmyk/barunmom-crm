#!/usr/bin/env python3
"""큰손(13F) 자료 자동 갱신: SEC EDGAR에서 각 큰손의 최근 13F 두 개(이번·지난 분기)를 받아
build_whales.py 입력 형식으로 만든 뒤 econ/whales-data.js 를 다시 만든다. 실패한 큰손은 기존 값을 그대로 둔다."""
import json, os, sys, time, datetime, urllib.request, xml.etree.ElementTree as ET, collections, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
UA = {'User-Agent': 'economy-dashboard-refresh admin@economy-dashboard.invalid', 'Accept-Encoding': 'identity'}
def get(url, tries=4):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except Exception as e:
            print('retry', url, e, file=sys.stderr); time.sleep(3 * (a + 1))
    return None
FUND = __import__('whale_funds').FUND
def filings(cik):
    j = json.loads(get('https://data.sec.gov/submissions/CIK%010d.json' % cik))
    r = j['filings']['recent']; out = []
    for i, f in enumerate(r['form']):
        if f == '13F-HR':
            out.append(dict(acc=r['accessionNumber'][i], fd=r['filingDate'][i], pe=r['reportDate'][i]))
    return j.get('name', ''), out
def table(cik, acc):
    a = acc.replace('-', '')
    idx = json.loads(get('https://www.sec.gov/Archives/edgar/data/%d/%s/index.json' % (cik, a)))
    xs = [it for it in idx['directory']['item'] if it['name'].lower().endswith('.xml') and 'primary_doc' not in it['name'].lower()]
    if not xs: return None
    xs.sort(key=lambda it: -int(str(it.get('size') or 0).strip() or 0))  # 보유 표는 가장 큰 xml
    raw = get('https://www.sec.gov/Archives/edgar/data/%d/%s/%s' % (cik, a, xs[0]['name']))
    H = {}
    for ev, el in ET.iterparse(__import__('io').BytesIO(raw)):
        if el.tag.split('}')[-1] != 'infoTable': continue
        g = lambda n: next((c.text or '' for c in el.iter() if c.tag.split('}')[-1] == n), '')
        k = (g('cusip').upper(), g('putCall').strip())
        x = H.setdefault(k, [g('nameOfIssuer').strip(), 0, 0])
        x[1] += float(g('value') or 0); x[2] += float(g('sshPrnamt') or 0)
        el.clear()
    return H
def md(d): y, m, dd = d.split('-'); return '%s-%s-%s' % (m, dd, y)
def main():
    src = os.path.join(HERE, '.13f_raw.json')
    old = {}
    try:
        s = open(os.path.join(ROOT, 'whales-data.js')).read(); old = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
    except Exception: pass
    F, FULL = {}, {}
    for k, v in FUND.items():
        cik = v[4]
        try:
            nm, fs = filings(cik); time.sleep(0.25)
            if not fs: print('no 13F', k, cik, nm, file=sys.stderr); continue
            cur = table(cik, fs[0]['acc']); time.sleep(0.25)
            prev = table(cik, fs[1]['acc']) if len(fs) > 1 else {}; time.sleep(0.25)
            if not cur: continue
            tot, ptot = sum(x[1] for x in cur.values()), sum(x[1] for x in (prev or {}).values())
            hs = []
            for key, x in cur.items():
                p = (prev or {}).get(key)
                chg = 'N' if not p else (round((x[2] / p[2] - 1) * 100, 1) if p[2] else None)
                hs.append([x[0], key[0], key[1], x[1], x[2], chg])
            hs.sort(key=lambda h: -h[3])
            sold = sorted([[x[0], key[0], key[1], x[1]] for key, x in (prev or {}).items() if key not in cur], key=lambda h: -h[3])
            F[k] = dict(h=hs[:25], s=sold[:10], fd=fs[0]['fd'], pe=md(fs[0]['pe']), pp=md(fs[1]['pe']) if len(fs) > 1 else '', cnt=len(cur), tot=tot, ptot=ptot)
            FULL[k] = (cur, prev or {})
            print('ok', k, nm, fs[0]['pe'], len(cur), file=sys.stderr)
        except Exception as e:
            print('fail', k, cik, e, file=sys.stderr)
    # 여러 큰손이 같이 늘린/줄인 종목
    up, dn, nmx = collections.defaultdict(list), collections.defaultdict(list), {}
    for k, (cur, prev) in FULL.items():
        for key, x in cur.items():
            if key[1]: continue
            nmx[key[0]] = x[0]; p = prev.get(key)
            if not p or x[2] > p[2] * 1.05: up[key[0]].append(k)
            elif x[2] < p[2] * 0.95: dn[key[0]].append(k)
        for key, p in prev.items():
            if not key[1] and key not in cur: nmx[key[0]] = p[0]; dn[key[0]].append(k)
    cons = {x: [[nmx[c], c, ks] for c, ks in sorted(d.items(), key=lambda t: -len(t[1])) if len(ks) >= 4][:20] for x, d in (('buy', up), ('sell', dn))}
    if not F: print('nothing fetched', file=sys.stderr); return
    json.dump({'at': datetime.datetime.utcnow().isoformat(), 'v': {'f': F, 'cons': cons}}, open(src, 'w'))
    subprocess.check_call([sys.executable, os.path.join(HERE, 'build_whales.py'), src, os.path.join(ROOT, 'whales-data.js')])
main()
