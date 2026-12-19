#!/usr/bin/env python3
"""부동산 선행 신호: 정부·지자체 1차 자료(보도자료·고시·입법예고)를 매시간 모아 econ/re/signals.js로 저장.
뉴스 기사보다 먼저 나오는 원문을 잡는 게 목적. 무료 RSS만 사용."""
import json, re, time, html, datetime as dt, urllib.request, urllib.parse, os, sys
import xml.etree.ElementTree as ET
UA = "econ-program-signals/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/re/signals.js"
# (이름, 주소, 1차 자료 여부)
FEEDS = [
 ("국토교통부 보도자료", "https://www.korea.kr/rss/dept_molit.xml", 1),
 ("기획재정부 보도자료", "https://www.korea.kr/rss/dept_moef.xml", 1),
 ("행정안전부 보도자료", "https://www.korea.kr/rss/dept_mois.xml", 1),
 ("정책브리핑 전체", "https://www.korea.kr/rss/policy.xml", 1),
 ("국토교통부 누리집", "https://www.molit.go.kr/USR/BORD0201/m_69/RSS.jsp", 1),
]
GQ = [  # 구글 뉴스는 정부 누리집 원문도 빨리 잡음 → 공식 사이트 위주로 검색
 "site:molit.go.kr", "site:korea.kr 국토교통부", "site:lh.or.kr 공고", "site:gwangju.go.kr 고시",
 "토지거래허가구역 지정", "도시계획위원회 가결", "신규 택지 후보지", "공공주택지구 지정", "정비구역 지정 고시",
 "철도 기본계획 고시", "국가산단 지정", "부동산 입법예고", "주택공급 대책 발표", "광주 재개발 고시",
 "예비타당성조사 대상 선정", "예타 통과", "예타 면제", "예비타당성조사 신청", "타당성 재조사", "site:kdi.re.kr 예비타당성",
 "국가철도망 구축계획 초안", "도로건설계획 초안", "타당성 조사 용역 발주", "기본계획 수립 용역", "사전타당성 조사 착수", "광주 예비타당성",
]
KEY = {  # 단어 → (종류, 무게)
 "토지거래허가": ("규제", 9), "허가구역": ("규제", 8), "조정대상": ("규제", 8), "투기과열": ("규제", 8), "대출 규제": ("규제", 7), "LTV": ("규제", 6), "DSR": ("규제", 6),
 "신도시": ("공급", 9), "택지": ("공급", 9), "공공주택지구": ("공급", 9), "주택공급": ("공급", 8), "공급 대책": ("공급", 8), "분양": ("공급", 5), "청약": ("공급", 5),
 "재건축": ("정비", 7), "재개발": ("정비", 7), "정비구역": ("정비", 8), "정비계획": ("정비", 7), "도시계획위원회": ("정비", 8), "용적률": ("정비", 6),
 "철도": ("교통", 7), "GTX": ("교통", 9), "도시철도": ("교통", 7), "광역교통": ("교통", 7), "고속도로": ("교통", 5), "역세권": ("교통", 6),
 "산업단지": ("산업", 7), "국가산단": ("산업", 9), "클러스터": ("산업", 6), "공항": ("교통", 6),
 "예비타당성": ("예타", 10), "예타": ("예타", 10), "타당성 조사": ("예타", 8), "사전타당성": ("예타", 8), "용역 발주": ("검토", 7), "용역 착수": ("검토", 7), "구축계획": ("계획", 9), "초안": ("계획", 6), "건의": ("검토", 4), "추진 검토": ("검토", 6),
 "고시": ("고시", 4), "입법예고": ("법", 6), "시행령": ("법", 5), "세법": ("세금", 6), "취득세": ("세금", 6), "양도세": ("세금", 6), "보유세": ("세금", 6), "공시가격": ("세금", 7), "공시지가": ("세금", 7),
 "전세": ("임대", 5), "임대차": ("임대", 5), "부동산": ("기타", 2), "주택": ("기타", 2), "아파트": ("기타", 2), "광주": ("지역", 3),
}
def fetch(u):
    r = urllib.request.Request(u, headers={"User-Agent": UA})
    return urllib.request.urlopen(r, timeout=25).read()
def items(raw):
    root = ET.fromstring(raw)
    for it in root.iter("item"):
        g = lambda t: (it.findtext(t) or "").strip()
        yield g("title"), g("link"), g("pubDate"), re.sub("<[^>]+>", " ", html.unescape(g("description")))[:300]
def when(s):
    for f in ("%a, %d %b %Y %H:%M:%S %Z", "%a, %d %b %Y %H:%M:%S %z", "%Y-%m-%d %H:%M:%S", "%Y.%m.%d"):
        try:
            d = dt.datetime.strptime(s.replace("GMT", "+0000").strip(), f.replace("%Z", "%z") if "%Z" in f else f)
            if d.tzinfo: d = d.astimezone(dt.timezone(dt.timedelta(hours=9))).replace(tzinfo=None)
            return d.strftime("%Y-%m-%d %H:%M")
        except Exception:
            pass
    return s[:16]
def score(t):
    k, w, tags = None, 0, []
    for word, (kind, wt) in KEY.items():
        if word.lower() in t.lower():
            w += wt; tags.append(word)
            if not k or wt > KEY.get(tags[0], ("", 0))[1]: k = kind
    return k or "기타", w, tags[:5]
STAGES = [("착공", r"착공|공사 착수|첫 삽|개통"), ("확정", r"예타 통과|예비타당성조사 통과|면제 확정|기본계획 (?:고시|확정|승인)|지정 고시|확정"),
          ("예타", r"예비타당성|예타|타당성 재조사"), ("계획", r"구축계획|기본계획|초안|반영"), ("검토", r"용역|검토|구상|건의|추진|사전타당성")]
def stage(t):
    for n, rx in STAGES:
        if re.search(rx, t): return n
    return ""
def main():
    old = {}
    try:
        s = open(OUT).read(); old = {x["u"]: x for x in json.loads(s[s.index("{"):s.rindex("}") + 1]).get("items", [])}
    except Exception:
        pass
    out, ok = {}, {}
    srcs = [(n, u, p) for n, u, p in FEEDS] + [("구글 뉴스: " + q, "https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:7d") + "&hl=ko&gl=KR&ceid=KR:ko", 0) for q in GQ]
    for n, u, prim in srcs:
        try:
            raw = fetch(u); c = 0
            for t, l, d, desc in items(raw):
                txt = t + " " + desc
                k, w, tags = score(txt)
                if w < 6: continue
                src = n
                if not prim:
                    m = re.search(r" - ([^-]+)$", t); src = (m.group(1).strip() if m else n)
                    t = re.sub(r" - [^-]+$", "", t)
                    prim2 = bool(re.search(r"(go\.kr|korea\.kr|lh\.or\.kr|국토교통부|시청|도청|구청)", src + l))
                else:
                    prim2 = True
                out[l] = {"t": t, "u": l, "d": when(d), "src": src, "k": k, "w": w + (5 if prim2 else 0), "tags": tags, "p": 1 if prim2 else 0, "st": stage(txt),
                          "first": old.get(l, {}).get("first") or (dt.datetime.utcnow() + dt.timedelta(hours=9)).strftime("%Y-%m-%d %H:%M")}
                c += 1
            ok[n] = c
        except Exception as e:
            ok[n] = "실패: " + str(e)[:60]
        time.sleep(0.5)
    for u, x in old.items():  # 2주 동안은 유지
        if u not in out and x.get("first", "") >= (dt.datetime.utcnow() + dt.timedelta(hours=9) - dt.timedelta(days=14)).strftime("%Y-%m-%d"):
            out[u] = x
    seen, L = set(), []
    for x in sorted(out.values(), key=lambda x: (x["d"], x["w"]), reverse=True):
        key = re.sub(r"\W", "", x["t"])[:30]
        if key in seen: continue
        seen.add(key); L.append(x)
    now = (dt.datetime.utcnow() + dt.timedelta(hours=9)).strftime("%Y-%m-%d %H:%M")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w").write("window.ASSIG=" + json.dumps({"at": now, "src": ok, "items": L[:200]}, ensure_ascii=False) + ";\n")
    # 보관함: 지난 신호 전부(언제든 검색), 같은 제목은 하나만
    AR = os.path.join(os.path.dirname(OUT), "sig-arch.json")
    try:
        arch = json.load(open(AR))
    except Exception:
        arch = []
    have = {re.sub(r"\W", "", a.get("t", ""))[:30] for a in arch}
    for x in L:
        k2 = re.sub(r"\W", "", x["t"])[:30]
        if k2 not in have:
            have.add(k2); arch.append({k: x.get(k) for k in ("t", "u", "d", "src", "k", "w", "tags", "p", "st", "first")})
    arch.sort(key=lambda a: a.get("d", ""), reverse=True)
    json.dump(arch[:20000], open(AR, "w"), ensure_ascii=False, separators=(",", ":"))
    print("saved", len(L), "archive", len(arch), json.dumps(ok, ensure_ascii=False))
main()
