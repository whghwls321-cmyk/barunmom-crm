#!/usr/bin/env python3
"""부동산 지도 💰 집값 수준 · 🔨 경매 층 (키 없이): 구글 뉴스 공개 RSS 제목에서
 - "단지 84㎡ 12억" 같은 실제 거래가(신고가·실거래) → 평당가로 바꿔 지도 핀
 - "감정가 ○억 · 낙찰가 ○억 · 낙찰가율 ○%" 같은 경매·공매 결과 → 지도 핀
 위치는 오픈스트리트맵 Nominatim(하루 몇십 건, 1초 간격, 결과 저장)으로 찾음. 공공데이터포털 키가 생기면 국토부 실거래가·온비드로 바꿈."""
import json, re, os, sys, time, html, datetime as dt, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/re/pxnews.json"
GEO = os.path.join(os.path.dirname(OUT), "geo-cache.json")
UA = "econ-program-px/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
KST = dt.timezone(dt.timedelta(hours=9))
QP = ["아파트 신고가 84㎡ 억", "아파트 실거래 84㎡ 억 거래", "아파트 신고가 59㎡ 억", "아파트 전용 억 거래 하락", "광주 아파트 신고가", "광주 아파트 실거래 억", "부산 아파트 신고가 억",
      "대구 아파트 실거래 억", "대전 아파트 신고가 억", "경기 아파트 신고가 84㎡", "인천 아파트 실거래 억", "세종 아파트 실거래 억", "분당 아파트 신고가", "일산 아파트 신고가", "강남 아파트 신고가 억"]
QA = ["아파트 경매 감정가 낙찰", "경매 낙찰가율 아파트 감정가", "아파트 경매 응찰 감정가", "광주 아파트 경매 낙찰", "온비드 공매 아파트 감정가", "경매 최고 낙찰가율 아파트"]
QK = ["아파트 추천 경매", "추천 경매 땅집고", "경매 물건 최저가 감정가 유찰", "광주 아파트 경매 최저가", "전남 경매 물건 최저가", "빌라 추천 경매", "경매 신건 감정가 최저가 입찰"]
SIDO = ["일산", "분당", "판교", "송도", "동탄", "위례", "광교", "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"]


def fetch(u, t=25):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Language": "ko"}), timeout=t).read()


def rss(q):
    root = ET.fromstring(fetch("https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:30d") + "&hl=ko&gl=KR&ceid=KR:ko"))
    for it in root.iter("item"):
        yield html.unescape(it.findtext("title") or ""), it.findtext("link") or "", it.findtext("pubDate") or "", (it.findtext("source") or "")


def iso(s):
    try:
        from email.utils import parsedate_to_datetime
        return parsedate_to_datetime(s).astimezone(KST).strftime("%Y-%m-%d")
    except Exception:
        return ""


def won(s):  # "12억5000만" / "12.5억" → 억 단위 실수
    m = re.match(r"(\d{1,3}(?:\.\d+)?)억(?:\s*(\d{1,4})(?:,?\d{3})?만)?", s.replace(",", ""))
    if not m: return None
    v = float(m.group(1))
    if m.group(2): v += int(m.group(2)) / 10000
    return v


AP = re.compile(r"[‘'\"“]?([가-힣A-Za-z0-9][가-힣A-Za-z0-9·\s]{1,22}?)[’'\"”]?\s*(?:전용\s*(?:면적\s*)?)?(\d{2,3})(?:\.\d+)?\s*(?:㎡|m2|제곱미터)[^억]{0,24}?(\d{1,3}(?:\.\d+)?억(?:\s*\d{1,4},?\d{0,3}만)?)")
AU = re.compile(r"감정가\s*(?:는\s*)?(\d{1,3}(?:\.\d+)?억(?:\s*\d{1,4},?\d{0,3}만)?)")
NB = re.compile(r"낙찰(?:가)?\s*(?:는\s*)?(\d{1,3}(?:\.\d+)?억(?:\s*\d{1,4},?\d{0,3}만)?)")
NR = re.compile(r"낙찰가율\s*(\d{2,3}(?:\.\d+)?)\s*%")
BAD = re.compile(r"^(아파트|전용|서울|경기|지난|올해|최근|이번|평균|직전|국민평형|국평|소형|대형|중형|신축|구축|매매|전세|단지)$")


def geocode(cache, q):
    if q in cache: return cache[q]
    try:
        j = json.loads(fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=kr&q=" + urllib.parse.quote(q)))
        cache[q] = [float(j[0]["lat"]), float(j[0]["lon"])] if j else None
    except Exception as e:
        print("위치 실패", q, e); cache[q] = None
    time.sleep(1.1)
    return cache[q]


def region(t):
    m = None
    for mm in re.finditer(r"((?:서울|부산|대구|인천|광주|대전|울산|세종)?\s?[가-힣]{1,4}(?:구|시|군|동))(?![가-힣])", t):
        if mm.group(1).strip()[-2:] not in ("다시", "역시", "동시", "당시", "잠시", "혹시", "이동", "변동", "활동", "공동", "행동", "연동", "가동", "출시", "제시", "표시", "지시", "개시", "감시", "무시", "중시"):
            m = mm; break
    s = next((x for x in SIDO if x in t), "")
    return (m.group(1).strip() if m else ""), s


def main():
    now = dt.datetime.now(KST)
    try: cache = json.load(open(GEO))
    except Exception: cache = {}
    try: old = json.load(open(OUT))
    except Exception: old = {}
    P, A = {x["u"]: x for x in old.get("px", [])}, {x["u"]: x for x in old.get("auc", [])}
    nq = 0
    for q in QP:
        try:
            for t, u, d, src in rss(q):
                tt = re.sub(r"\s+-\s+[^-]{1,30}$", "", t)
                m = AP.search(tt)
                if not m or u in P: continue
                nm, area, pr = m.group(1).strip(), int(m.group(2)), won(m.group(3))
                nm = re.sub(r"^.*?(?:에서|의|,|…)\s*", "", nm).strip()
                if not pr or pr > 300 or area < 20 or area > 300 or len(nm) < 2 or BAD.match(nm): continue
                rg, sd = region(tt)
                pt = geocode(cache, (nm + " " + (rg or sd)).strip()) if nq < 60 else cache.get((nm + " " + (rg or sd)).strip())
                nq += 1
                if not pt and rg: pt = geocode(cache, rg)
                if not pt: continue
                py = area / 3.3058 * 1.3  # 전용 → 공급 평(약 1.3배)
                P[u] = {"t": tt, "u": u, "d": iso(d), "src": src, "nm": nm, "a": area, "p": round(pr, 2), "pp": round(pr * 1e4 / py), "rg": rg or sd, "lat": pt[0], "lng": pt[1], "hi": bool(re.search("신고가|최고가", tt)), "dn": bool(re.search("하락|떨어|급락|낮춰", tt))}
        except Exception as e:
            print("실거래 RSS 실패", q, e)
        time.sleep(0.5)
    for q in QA:
        try:
            for t, u, d, src in rss(q):
                tt = re.sub(r"\s+-\s+[^-]{1,30}$", "", t)
                ga, nb, nr = AU.search(tt), NB.search(tt), NR.search(tt)
                if not (ga or nr) or u in A: continue
                rg, sd = region(tt)
                m = AP.search(tt)
                nm = m.group(1).strip() if m else ""
                key = ((nm + " ") if nm and not BAD.match(nm) else "") + (rg or sd)
                if not key.strip(): continue
                pt = geocode(cache, key.strip()) if nq < 80 else cache.get(key.strip())
                nq += 1
                if not pt and rg: pt = geocode(cache, rg)
                if not pt: continue
                A[u] = {"t": tt, "u": u, "d": iso(d), "src": src, "rg": rg or sd, "ga": won(ga.group(1)) if ga else None, "nb": won(nb.group(1)) if nb else None, "nr": float(nr.group(1)) if nr else None,
                        "kind": "공매" if "공매" in tt or "온비드" in tt else "경매", "lat": pt[0], "lng": pt[1]}
        except Exception as e:
            print("경매 RSS 실패", q, e)
        time.sleep(0.5)
    K = {x["u"]: x for x in old.get("pick", [])}
    seenT = {x["t"] for x in K.values()}
    for q in QK:  # 신문이 고른 '이번 주 법원 경매 물건' 기사(제목·링크만)
        try:
            for t, u, d, src in rss(q):
                tt = re.sub(r"\s+-\s+[^-]{1,30}$", "", t)
                if u in K or tt in seenT or "경매" not in tt or not re.search(r"\d+(?:\.\d+)?억|\d{1,3}(?:,\d{3})*만", tt):
                    continue
                if re.search(r"낙찰가율|경매건수|경매 건수|진행건수|통계|응찰자 수|지수|평균", tt):
                    continue
                rg, sd = region(tt)
                K[u] = {"t": tt, "u": u, "d": iso(d), "src": src, "rg": rg or sd}
                seenT.add(tt)
        except Exception as e:
            print("추천 경매 RSS 실패", q, e)
        time.sleep(0.5)
    cut = (now - dt.timedelta(days=60)).strftime("%Y-%m-%d")
    px = sorted([x for x in P.values() if x.get("d", "") >= cut], key=lambda x: x["d"], reverse=True)[:400]
    pick = sorted([x for x in K.values() if x.get("d", "") >= (now - dt.timedelta(days=21)).strftime("%Y-%m-%d")], key=lambda x: x["d"], reverse=True)[:60]
    auc = sorted([x for x in A.values() if x.get("d", "") >= cut], key=lambda x: x["d"], reverse=True)[:200]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"at": now.strftime("%Y-%m-%d %H:%M"), "src": "구글 뉴스 공개 RSS 제목에서 뽑은 실제 거래가·경매 결과, 위치는 오픈스트리트맵", "px": px, "auc": auc, "pick": pick}, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(cache, open(GEO, "w"), ensure_ascii=False, separators=(",", ":"))
    print("거래가", len(px), "경매", len(auc))


if __name__ == "__main__":
    main()
