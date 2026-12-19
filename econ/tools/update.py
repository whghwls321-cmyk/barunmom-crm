#!/usr/bin/env python3
"""바른몸 경제 보기 자료 자동 갱신 (GitHub Actions에서 매일 실행).
공식 기관에서 새 숫자를 받아 econ/data.js를 다시 만든다. 한 곳이라도 실패하면 그 부분은 기존 값을 그대로 둔다."""
import json, re, os, sys, time, collections, urllib.request, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data.js')
UA = {'User-Agent': 'Mozilla/5.0 (economy dashboard data refresh)'}

def get(url, tries=2):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            print('retry', url, e, file=sys.stderr); time.sleep(5 * (a + 1))
    return None

old = {}
YHF = os.path.join(ROOT, 'yh.js')
oldyh = {}
if os.path.exists(YHF):
    t = open(YHF).read(); oldyh = json.loads(t[t.index('=') + 1:].rstrip().rstrip(';'))
if os.path.exists(OUT):
    s = open(OUT).read(); old = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
out = {'at': dict(old.get('at', {})), 'imf': old.get('imf', {}), 'wb': old.get('wb', {}), 'fm': old.get('fm', {}),
       'fa': old.get('fa', {}), 'wbc': old.get('wbc', {}), 'bok': old.get('bok', []), 'names': old.get('names', {})}
today = datetime.date.today().isoformat()

# --- IMF WEO (DataMapper) ---
IMF = ['NGDP_RPCH', 'PCPIPCH', 'LUR', 'BCA_NGDPD', 'GGXWDG_NGDP', 'NGDPDPC', 'NGDPD', 'GGXCNL_NGDP', 'PPPPC', 'LP', 'PPPSH']
ALL = {'NGDPDPC', 'NGDPD'}
KEEP = set('KOR USA JPN CHN DEU GBR FRA ITA CAN AUS IND TWN SGP VNM ADVEC WEOWORLD OEMDC'.split())
try:
    meta = json.loads(get('https://www.imf.org/external/datamapper/api/v1/indicators'))['indicators']
    names = {c: v['label'] for c, v in json.loads(get('https://www.imf.org/external/datamapper/api/v1/countries'))['countries'].items() if v.get('label')}
    try:
        names.update({c: v['label'] for c, v in json.loads(get('https://www.imf.org/external/datamapper/api/v1/groups'))['groups'].items() if v.get('label')})
    except Exception: pass
    new = {}
    for i in IMF:
        v = json.loads(get('https://www.imf.org/external/datamapper/api/v1/' + i))['values'][i]
        d = {}
        for c, ys in v.items():
            if (i in ALL and c in names) or c in KEEP:
                d[c] = {y: float('%.5g' % float(x)) for y, x in ys.items() if int(y) >= 1980 and x is not None}
        m = meta.get(i, {})
        new[i] = {'l': m.get('label'), 'u': m.get('unit'), 's': (m.get('source') or '').strip(), 'd': d}
        time.sleep(1)
    if len(new) == len(IMF):
        out['imf'] = new; out['names'] = names; out['at']['imf'] = today
except Exception as e:
    print('IMF fail', e, file=sys.stderr)

# --- World Bank WDI (한국) ---
WB = ['NY.GDP.MKTP.KD.ZG', 'FP.CPI.TOTL.ZG', 'FR.INR.LEND', 'FR.INR.DPST', 'PA.NUS.FCRF', 'SL.UEM.TOTL.ZS', 'NY.GDP.PCAP.CD', 'BN.CAB.XOKA.GD.ZS',
      'NE.EXP.GNFS.ZS', 'NE.IMP.GNFS.ZS', 'NE.EXP.GNFS.CD', 'NE.IMP.GNFS.CD', 'GC.DOD.TOTL.GD.ZS', 'SP.POP.TOTL', 'FI.RES.TOTL.CD', 'CM.MKT.LCAP.GD.ZS',
      'SP.DYN.TFRT.IN', 'SP.POP.65UP.TO.ZS', 'NY.GDP.MKTP.CD', 'FR.INR.RINR', 'NY.GNS.ICTR.ZS', 'NE.CON.PRVT.ZS', 'NE.GDI.TOTL.ZS', 'NV.IND.MANF.ZS',
      'NV.SRV.TOTL.ZS', 'NV.AGR.TOTL.ZS', 'SL.TLF.CACT.ZS', 'SP.DYN.LE00.IN', 'SI.POV.GINI', 'GB.XPD.RSDV.GD.ZS', 'SH.XPD.CHEX.GD.ZS', 'NY.GDP.DEFL.KD.ZG',
      'FS.AST.PRVT.GD.ZS', 'SP.URB.TOTL.IN.ZS']
ok = 0
for i in WB:
    t = get(f'https://api.worldbank.org/v2/country/KOR/indicator/{i}?format=json&per_page=100&date=1960:2030')
    try:
        j = json.loads(t); rows = j[1] or []
        out['wb'][i] = {'n': rows[0]['indicator']['value'] if rows else i, 'lu': j[0].get('lastupdated'),
                        'd': {r['date']: float('%.6g' % r['value']) for r in rows if r['value'] is not None}}
        ok += 1
    except Exception as e:
        print('WB fail', i, e, file=sys.stderr)
    time.sleep(1.5)
if ok: out['at']['wb'] = today

# --- World Bank 나라 비교 ---
for i in ['SP.DYN.TFRT.IN', 'SP.POP.65UP.TO.ZS', 'SP.DYN.LE00.IN', 'SH.XPD.CHEX.GD.ZS', 'GB.XPD.RSDV.GD.ZS', 'NE.EXP.GNFS.ZS', 'NV.IND.MANF.ZS', 'NV.SRV.TOTL.ZS', 'FR.INR.LEND']:
    t = get(f'https://api.worldbank.org/v2/country/KOR;USA;JPN;CHN;DEU;GBR;FRA;ITA;CAN;AUS;IND;SGP;VNM;OED;WLD/indicator/{i}?format=json&per_page=2000&date=1960:2030')
    try:
        d = {}
        for r in json.loads(t)[1] or []:
            if r['value'] is not None: d.setdefault(r['countryiso3code'], {})[r['date']] = float('%.5g' % r['value'])
        if d: out['wbc'][i] = d
    except Exception as e:
        print('WBC fail', i, e, file=sys.stderr)
    time.sleep(2)

# --- FRED (OECD MEI · BIS · IMF IFS · 연준 H.10) ---
FRED = ['EXKOUS', 'SPASTT01KRM661N', 'IRLTLT01KRM156N', 'IR3TIB01KRM156N', 'CPALTT01KRM659N', 'LRHUTTTTKRM156S', 'QKRN628BIS', 'QKRR628BIS',
        'INTDSRKRM193N', 'XTEXVA01KRM667S', 'XTIMVA01KRM667S', 'KORCPIALLMINMEI',
        'QKRHAM770A', 'QKRPAM770A', 'RBKRBIS', 'LREM64TTKRM156S', 'IRSTCI01KRM156N']
ok = 0
for k in FRED:
    t = get('https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + k)
    if not t or ',' not in t: continue
    m = []
    for line in t.strip().split('\n')[1:]:
        a = line.split(',')
        if len(a) > 1 and a[1] not in ('', '.'):
            m.append([a[0][:7], float(a[1])])
    if m:
        out['fm'][k] = m; ok += 1
        by = collections.defaultdict(list)
        for ym, v in m: by[ym[:4]].append(v)
        out['fa'][k] = {y: [round(sum(a) / len(a), 4), len(a)] for y, a in by.items()}
if ok: out['at']['fred'] = today

# --- 증권 시세 (Yahoo Finance, 원자료 한국거래소·각국 거래소) ---
YS = ['^KS11','^KQ11','^KS200','^GSPC','^IXIC','^DJI','^N225','000001.SS','^HSI','^GDAXI','^FTSE','^TWII','^VIX','KRW=X','GC=F','CL=F','^TNX',
      '005930.KS','000660.KS','373220.KS','207940.KS','005380.KS','000270.KS','068270.KS','105560.KS','055550.KS','035420.KS','005490.KS','012450.KS',
      '329180.KS','035720.KS','051910.KS','006400.KS','028260.KS','012330.KS','034020.KS','042660.KS','086790.KS','015760.KS','032830.KS','066570.KS',
      '003550.KS','247540.KQ','196170.KQ','028300.KQ','JPYKRW=X','EURKRW=X','CNYKRW=X','^SOX','323410.KS','000810.KS','096770.KS',
      '017670.KS','033780.KS','003670.KS','011200.KS','259960.KS','000100.KS','128940.KS','090430.KS','352820.KS','010130.KS','009540.KS','267260.KS','138040.KS',
      '^IRX','^FVX','^TYX','TLT','HYG','114260.KS','148070.KS','SI=F','HG=F','PL=F','NG=F','BZ=F','ZW=F','ZC=F','132030.KS','VNQ','329200.KS','DX-Y.NYB']
def ych(sym, rng, iv):
    t = get(f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range={rng}&interval={iv}')
    try:
        r = json.loads(t)['chart']['result'][0]; m = r['meta']; c = r['indicators']['quote'][0]['close']; pts = []
        for i, ts in enumerate(r.get('timestamp') or []):
            if c[i] is not None:
                pts.append([datetime.datetime.utcfromtimestamp(ts + m.get('gmtoffset', 0)).strftime('%Y-%m-%d'), float('%.7g' % c[i])])
        return {'n': m.get('longName') or m.get('shortName'), 'cur': m.get('currency'), 'p': m.get('regularMarketPrice'), 'pc': m.get('chartPreviousClose'),
                't': m.get('regularMarketTime'), 'hi': m.get('fiftyTwoWeekHigh'), 'lo': m.get('fiftyTwoWeekLow'), 'ex': m.get('fullExchangeName')}, pts
    except Exception as e:
        print('YH fail', sym, e, file=sys.stderr); return None, None
import urllib.parse
ok = 0
for sym in YS:
    m1, mo = ych(sym, 'max', '1mo'); m2, d = ych(sym, '2y', '1d')
    if mo or d:
        oldyh[sym] = {'m': m2 or m1, 'mo': mo or [], 'd': d or []}; ok += 1
    time.sleep(0.5)
if ok: out['at']['yh'] = today

# --- 주식 매매판용 1년 일봉 (시가·고가·저가·종가·거래량) → econ/yo.js ---
YOF = os.path.join(ROOT, 'yo.js'); yo = {}
for sym in YS:
    t = get(f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range=1y&interval=1d')
    try:
        r = json.loads(t)['chart']['result'][0]; q = r['indicators']['quote'][0]; off = r['meta'].get('gmtoffset', 0); rows = []
        r2 = lambda x: None if x is None else round(x, 2)
        for i, ts in enumerate(r.get('timestamp') or []):
            if q['close'][i] is None: continue
            rows.append([datetime.datetime.utcfromtimestamp(ts + off).strftime('%Y-%m-%d'), r2(q['open'][i]), r2(q['high'][i]), r2(q['low'][i]), r2(q['close'][i]), q['volume'][i] or 0])
        if rows: yo[sym] = rows
    except Exception as e:
        print('YO fail', sym, e, file=sys.stderr)
    time.sleep(0.4)
if len(yo) > 30:
    open(YOF, 'w').write('window.ED=window.ED||{};window.ED.yo=' + json.dumps(yo, separators=(',', ':')) + ';window.ED.yoAt="' + datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M') + '";\n')

# --- 한국은행 기준금리 변경 목록 ---
h = get('https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643')
if h:
    rows = re.findall(r'<tr>\s*<td[^>]*>\s*(\d{4})\s*</td>\s*<td[^>]*>\s*(\d{2})월\s*(\d{2})일\s*</td>\s*<td[^>]*>\s*([\d.]+)\s*</td>', h)
    if len(rows) > 30:
        out['bok'] = [[f'{y}-{mo}-{d}', float(v)] for y, mo, d, v in rows]; out['at']['bok'] = today

open(YHF, 'w').write('window.ED.yh=' + json.dumps(oldyh, ensure_ascii=False, separators=(',', ':')) + ';\n')
out.pop('yh', None)
js = 'window.ED=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w').write(js)
print('ok', len(js), out['at'])
