#!/usr/bin/env python3
"""👑 투자 고수 레이더: 유명 투자자마다 온라인 공개 자료(기사·SEC 공시)를 매시간 모아
econ/news/whale-intel.json 에 저장. 무료 공개 주소만 사용(구글 뉴스 RSS, SEC EDGAR).
각 자료는 '샀다 / 팔았다 / 소식' 으로 나누고, 영어 제목은 한국어로 옮긴다. 실패한 투자자는 지난 값을 그대로 둔다."""
import json, os, re, sys, time, html, datetime as dt, urllib.request, urllib.parse
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
FUND = __import__('whale_funds').FUND
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'news', 'whale-intel.json')
UA = "economy-dashboard-refresh admin@economy-dashboard.invalid"
KST = dt.timezone(dt.timedelta(hours=9))

# 투자자별 검색어: (영어 검색어, 한국어 검색어). 사람 이름이 유명하면 사람 이름으로.
Q = {
 'sbg': ('"Masayoshi Son" OR "SoftBank Group" OR "Vision Fund"', '손정의 OR 소프트뱅크그룹 OR 비전펀드'),
 'brk': ('"Warren Buffett" OR "Berkshire Hathaway"', '버핏 OR 버크셔'),
 'nps': ('"National Pension Service" Korea stake', '국민연금 지분 OR 국민연금 매수 OR 국민연금 매도'),
 'blk': ('BlackRock stake OR "Larry Fink"', '블랙록 지분'),
 'vgd': ('Vanguard stake', '뱅가드 지분'),
 'bwa': ('Bridgewater "Ray Dalio" OR "Bridgewater Associates"', '레이 달리오 OR 브리지워터'),
 'psq': ('"Bill Ackman" OR "Pershing Square"', '빌 애크먼'),
 'scion': ('"Michael Burry"', '마이클 버리'),
 'app': ('"David Tepper" OR Appaloosa', '데이비드 테퍼'),
 'duq': ('"Stanley Druckenmiller"', '드러켄밀러'),
 'ark': ('"Cathie Wood" OR "ARK Invest"', '캐시 우드 OR 아크인베스트'),
 'rentec': ('"Renaissance Technologies"', '르네상스 테크놀로지'),
 'soros': ('"Soros Fund"', '소로스 펀드'),
 'bx': ('Blackstone acquire OR stake', '블랙스톤 인수'),
 'hml': ('"Li Lu" Himalaya', '리루 히말라야'),
 'bau': ('"Seth Klarman" OR Baupost', '세스 클라만'),
 'tci': ('"Chris Hohn" OR "TCI Fund"', '크리스 혼 TCI'),
 'cit': ('"Ken Griffin" Citadel stake', '켄 그리핀'),
 'gs': ('"Goldman Sachs" stake 13F', '골드만삭스 지분'),
 'pabrai': ('"Mohnish Pabrai"', '모니시 파브라이'),
 'tiger': ('"Tiger Global"', '타이거 글로벌'),
 'coatue': ('Coatue "Philippe Laffont" OR "Coatue Management"', '코투 매니지먼트'),
 'loeb': ('"Dan Loeb" OR "Third Point"', '댄 로브 서드포인트'),
 'icahn': ('"Carl Icahn"', '칼 아이칸'),
 'fundsmith': ('"Terry Smith" Fundsmith', '테리 스미스 펀드스미스'),
 'lonepine': ('"Lone Pine Capital"', '론파인 캐피털'),
 'viking': ('"Viking Global"', '바이킹 글로벌'),
 'akre': ('"Akre Capital"', '에이커 캐피털'),
 'gates': ('"Gates Foundation" stake OR shares', '게이츠 재단 지분'),
 'markel': ('Markel "Tom Gayner"', '마켈 게이너'),
 'oaktree': ('"Howard Marks" OR Oaktree', '하워드 막스 OR 오크트리'),
 'elliott': ('"Elliott Management" OR "Paul Singer"', '엘리엇 매니지먼트'),
 'baillie': ('"Baillie Gifford"', '베일리 기퍼드'),
}
BUY = re.compile(r"\b(buy|buys|bought|buying|acquir\w*|adds?|added|stake in|invests?|invested|investment in|boost\w*|raises? stake|new position|backs?|funding|leads? round)\b|매수|사들|인수|투자[하한해]|지분 (확대|늘|취득)|신규 편입|담았|베팅", re.I)
SELL = re.compile(r"\b(sell|sells|sold|selling|dump\w*|exit\w*|trim\w*|cuts?|cutting|unload\w*|offload\w*|divest\w*|slash\w*|reduc\w*|pares?)\b|매도|매각|처분|팔았|팔아|정리|축소|줄였|청산|털었", re.I)
JUNK = re.compile(r"stock price|quote|seasonal|\bETFs?\b|unsponsored ADR|주가, 뉴스|price target|\(NASDAQ:|\(NYSE:|stock forecast|horoscope|obituary", re.I)
FORMS = {'13F-HR': '13F 보유 종목 공시(석 달마다)', 'SC 13D': '13D 5% 넘게 산 대량 보유 공시(경영 관여)', 'SC 13D/A': '13D 대량 보유 변경 공시',
         'SC 13G': '13G 5% 넘게 산 대량 보유 공시(단순 투자)', 'SC 13G/A': '13G 대량 보유 변경 공시', 'SCHEDULE 13D': '13D 5% 넘게 산 대량 보유 공시(경영 관여)',
         'SCHEDULE 13D/A': '13D 대량 보유 변경 공시', 'SCHEDULE 13G': '13G 5% 넘게 산 대량 보유 공시', 'SCHEDULE 13G/A': '13G 대량 보유 변경 공시',
         '4': 'Form 4 임원·대주주 주식 거래 신고', '3': 'Form 3 대주주 첫 신고', '144': 'Form 144 주식 팔 예정 신고', '8-K': '8-K 중요한 일 공시', '6-K': '6-K 외국 회사 수시 공시'}


def fetch(u, t=25):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Language": "ko,en;q=0.8", "Accept-Encoding": "identity"}), timeout=t).read()


def iso(s):
    try:
        from email.utils import parsedate_to_datetime
        return parsedate_to_datetime(s).astimezone(KST).strftime("%Y-%m-%d %H:%M")
    except Exception:
        return ""


def gnews(q, lang):
    hl = "hl=ko&gl=KR&ceid=KR:ko" if lang == 'ko' else "hl=en-US&gl=US&ceid=US:en"
    raw = fetch("https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:14d") + "&" + hl)
    out = []
    for it in ET.fromstring(raw).iter("item"):
        g = lambda t: (it.findtext(t) or "").strip()
        t = html.unescape(g("title")); src = (it.findtext("source") or "").strip()
        if src and t.endswith(" - " + src): t = t[: -len(src) - 3]
        if not t or JUNK.search(t): continue
        out.append(dict(t=t, o=t, u=g("link"), d=iso(g("pubDate")), src=src or '뉴스', kind='기사'))
    return out[:20]


def sec(cik):
    j = json.loads(fetch('https://data.sec.gov/submissions/CIK%010d.json' % cik))
    r = j['filings']['recent']; out = []
    lim = (dt.datetime.now(KST) - dt.timedelta(days=60)).strftime('%Y-%m-%d')
    for i, f in enumerate(r['form']):
        if r['filingDate'][i] < lim: break
        if f not in FORMS: continue
        acc = r['accessionNumber'][i]
        u = 'https://www.sec.gov/Archives/edgar/data/%d/%s/%s' % (cik, acc.replace('-', ''), r['primaryDocument'][i] or '')
        desc = (r.get('primaryDocDescription') or [''] * len(r['form']))[i] or ''
        out.append(dict(t='[SEC 공시] ' + FORMS[f] + (' · ' + desc if desc and desc.upper() not in (f, 'FORM ' + f) else ''), o=f, u=u, d=r['filingDate'][i], src='SEC EDGAR', kind='공시', form=f))
    return out[:12]


def ko(texts):
    out = list(texts)
    idx = [i for i, t in enumerate(texts) if t and not re.search("[가-힣]", t)]
    for k in range(0, len(idx), 25):
        part = idx[k:k + 25]
        try:
            q = "\n".join(texts[i].replace("\n", " ") for i in part)
            j = json.loads(fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q=" + urllib.parse.quote(q)))
            tr = "".join(seg[0] for seg in j[0] if seg and seg[0]).split("\n")
            if len(tr) == len(part):
                for i, t in zip(part, tr): out[i] = t.strip()
        except Exception as e:
            print("번역 실패", e, file=sys.stderr)
        time.sleep(0.4)
    return out


def act(x):
    if x['kind'] == '공시':
        f = x.get('form', '')
        return 'buy' if f.startswith(('SC 13D', 'SC 13G', 'SCHEDULE', '3')) else 'sell' if f == '144' else 'info'
    s = x['o'] + ' ' + x['t']
    b, s_ = bool(BUY.search(s)), bool(SELL.search(s))
    return 'buy' if b and not s_ else 'sell' if s_ and not b else 'mix' if b and s_ else 'info'


def main():
    old = {}
    try: old = json.load(open(OUT)).get('f', {})
    except Exception: pass
    F = {}
    for k, v in FUND.items():
        en, kq = Q.get(k, ('"%s"' % v[1], v[1]))
        items = []
        for fn in (lambda: gnews(kq, 'ko'), lambda: gnews(en, 'en'), lambda: sec(v[4])):
            try: items += fn()
            except Exception as e: print('fail', k, e, file=sys.stderr)
            time.sleep(1.2)
        if not items:
            if k in old: F[k] = old[k]
            continue
        seen, uniq = set(), []
        for x in sorted(items, key=lambda x: x['d'], reverse=True):
            key = re.sub(r'\W', '', x['o'].lower())[:50]
            if key in seen: continue
            seen.add(key); uniq.append(x)
        uniq = uniq[:18]
        tr = ko([x['t'] for x in uniq])
        for x, t in zip(uniq, tr):
            x['t'] = t; x['a'] = act(x); x.pop('form', None)
            if x['o'] == x['t']: x.pop('o')
        F[k] = uniq
        print('ok', k, len(uniq), file=sys.stderr)
    if not F: print('nothing', file=sys.stderr); return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({'at': dt.datetime.now(KST).strftime('%Y-%m-%d %H:%M'), 'f': F}, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))


main()
