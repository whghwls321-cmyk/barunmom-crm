#!/usr/bin/env python3
"""Build econ/data.js for 바른몸 경제 보기 from downloaded official data (IMF WEO, World Bank WDI, FRED, BOK)."""
import json, sys, os, collections
D = sys.argv[1]; OUT = sys.argv[2]
def L(n):
    p = os.path.join(D, n)
    return json.load(open(p)) if os.path.exists(p) else None
imf = L('econ_imf.json'); yh = L('econ_yahoo.json'); fred2 = L('econ_fred2.json'); wbc = L('econ_wbc.json'); fred = L('econ_fred.json'); wb = L('econ_wb.json')
bok = json.load(open(os.path.join(D, 'bok_rate.json')))
out = {'at': {}, 'imf': {}, 'wb': {}, 'fm': {}, 'fa': {}, 'bok': bok, 'names': {}}
if imf:
    out['at']['imf'] = imf['at'][:10]
    v = imf['v']; out['names'] = v.pop('_names')
    for k, x in v.items():
        out['imf'][k] = {'l': x['l'], 'u': x['u'], 's': (x['s'] or '').strip(), 'd': x['d']}
if wb:
    out['at']['wb'] = wb['at'][:10]
    for k, x in wb['v'].items():
        out['wb'][k] = {'n': x['n'], 'lu': x.get('lu'), 'd': x['d']}
if fred and fred2:
    fred['v'].update(fred2['v'])
if fred:
    out['at']['fred'] = fred['at'][:10]
    for k, x in fred['v'].items():
        m = x['d']
        out['fm'][k] = m
        by = collections.defaultdict(list)
        for ym, val in m: by[ym[:4]].append(val)
        # annual average; mark partial year with count
        out['fa'][k] = {y: [round(sum(a)/len(a), 4), len(a)] for y, a in by.items()}
if wbc: out['wbc'] = wbc['v']
if yh:
    out['at']['yh'] = yh['at'][:10]
    open(os.path.join(os.path.dirname(OUT), 'yh.js'), 'w').write('window.ED.yh=' + json.dumps(yh['v'], ensure_ascii=False, separators=(',', ':')) + ';\n')
js = 'window.ED=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w').write(js)
print(len(js), {k: len(v) for k, v in out.items() if isinstance(v, (dict, list))})
