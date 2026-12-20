#!/usr/bin/env python3
"""큰손 종목(CUSIP) → 미국 티커 표 만들기 (차트 버튼용). SEC 공개 회사 목록(company_tickers.json)의 회사 이름과
13F 공시의 회사 이름을 맞춰 본다. 결과 econ/whales-tk.js (window.WHTK = {cusip: 티커}). 못 맞춘 것은 비워 둔다."""
import json, os, re, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
UA = {'User-Agent': 'economy-dashboard-refresh admin@economy-dashboard.invalid', 'Accept-Encoding': 'identity'}
STOP = {'INC', 'CORP', 'CORPORATION', 'CO', 'COMPANY', 'LTD', 'LIMITED', 'PLC', 'THE', 'HOLDINGS', 'HLDGS', 'HOLDING', 'GROUP', 'GRP', 'NEW', 'DEL', 'SA', 'NV', 'AG', 'SE', 'LP', 'LLC',
        'ADR', 'ADS', 'SPONSORED', 'SPON', 'CL', 'CLASS', 'A', 'B', 'C', 'COM', 'SHS', 'ORD', 'N', 'V', 'TR', 'TRUST', 'INTL', 'INTERNATIONAL', 'THE', 'CAP', 'STK'}
FIX = {'02079K305': 'GOOGL', '02079K107': 'GOOG', '084670702': 'BRK.B', '874039100': 'TSM', '30303M102': 'META', '037833100': 'AAPL', '594918104': 'MSFT', '67066G104': 'NVDA',
       '023135106': 'AMZN', '88160R101': 'TSLA', 'H1467J104': 'CB', '191216100': 'KO', '025816109': 'AXP', '060505104': 'BAC', '166764100': 'CVX', '674599105': 'OXY', '615369105': 'MCO',
       '500754106': 'KHC', '247361702': 'DAL', '23918K108': 'DVA', '458140100': 'INTC', '872590104': 'TMUS'}


def norm(s):
    s = re.sub(r'[^A-Z0-9 ]', ' ', s.upper().replace('&', ' AND '))
    w = [x for x in s.split() if x not in STOP]
    return ' '.join(w)


def main():
    s = open(os.path.join(ROOT, 'whales-data.js')).read(); d = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
    names = {}
    for f in d['f'].values():
        for h in f['h']: names[h[2]] = h[1]
        for h in f.get('s', []): names[h[2]] = h[1]
    for x in ('buy', 'sell'):
        for c in d['cons'][x]: names[c[2]] = c[1]
    out = os.path.join(ROOT, 'whales-tk.js'); tk = {}
    try:
        o = open(out).read(); tk = json.loads(o[o.index('=') + 1:].rstrip().rstrip(';'))
    except Exception: pass
    tk.update(FIX)
    try:
        sec = json.loads(urllib.request.urlopen(urllib.request.Request('https://www.sec.gov/files/company_tickers.json', headers=UA), timeout=60).read())
    except Exception as e:
        print('SEC 목록 실패', e, file=sys.stderr); sec = {}
    by = {}
    for v in sec.values():  # 시가총액 큰 순서로 들어 있음 → 같은 이름이면 앞의 것
        n = norm(v['title'])
        if n and n not in by: by[n] = v['ticker']
    hit = 0
    for cu, nm in names.items():
        if cu in tk: continue
        n = norm(nm)
        t = by.get(n)
        if not t and n:  # 앞 두 단어로 한 번 더
            n2 = ' '.join(n.split()[:2]); c = [v for k, v in by.items() if k == n2 or k.startswith(n + ' ')]
            t = c[0] if len(c) == 1 else None
        if t: tk[cu] = t.replace('-', '.'); hit += 1
    open(out, 'w').write('/* 큰손 종목 CUSIP → 티커 (tools/whale_tickers.py, 차트 버튼용) */\nwindow.WHTK=' + json.dumps(tk, separators=(',', ':')) + ';\n')
    print('tickers', len(tk), 'new', hit, 'of', len(names), file=sys.stderr)


if __name__ == '__main__':
    main()
