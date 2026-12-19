#!/usr/bin/env python3
"""부동산 지도 🎉 축제·공연 층: 키 없이 공개 뉴스 RSS(구글 뉴스)에서 축제·콘서트·뮤지컬·전시 소식을 모아
장소·지역 이름으로 지도 좌표를 붙여 econ/re/fest.json에 저장. (공공데이터포털 키가 생기면 KOPIS·관광공사 자료로 바꿈)"""
import json, re, os, sys, time, html, datetime as dt, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/re/fest.json"
UA = "econ-program-fest/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
KST = dt.timezone(dt.timedelta(hours=9))
Q = [("축제", "축제 개막"), ("축제", "축제 개최 일정"), ("축제", "겨울 축제"), ("축제", "빛축제"), ("축제", "광주 축제"), ("축제", "불꽃축제"),
     ("콘서트", "콘서트 개최 공연장"), ("콘서트", "단독 콘서트 개최"), ("콘서트", "내한 공연"), ("콘서트", "광주 콘서트"),
     ("뮤지컬", "뮤지컬 개막"), ("뮤지컬", "뮤지컬 공연 일정"), ("공연", "연극 개막"), ("공연", "오케스트라 공연"), ("전시", "전시 개막 미술관"), ("전시", "광주 전시")]
# 공연장·명소 → 좌표 (긴 이름 먼저 찾음)
V = [("KSPO DOME", 37.5196, 127.1273), ("KSPO돔", 37.5196, 127.1273), ("체조경기장", 37.5196, 127.1273), ("고척스카이돔", 37.4982, 126.8671), ("고척돔", 37.4982, 126.8671),
 ("잠실주경기장", 37.5159, 127.0728), ("잠실실내체육관", 37.5155, 127.0749), ("인스파이어 아레나", 37.4637, 126.3930), ("인스파이어", 37.4637, 126.3930), ("킨텍스", 37.6688, 126.7454),
 ("코엑스", 37.5116, 127.0595), ("예술의전당", 37.4786, 127.0115), ("세종문화회관", 37.5725, 126.9757), ("블루스퀘어", 37.5409, 127.0028), ("샤롯데씨어터", 37.5113, 127.0991),
 ("충무아트센터", 37.5658, 127.0154), ("디큐브", 37.5089, 126.8889), ("LG아트센터", 37.5660, 126.8264), ("롯데콘서트홀", 37.5130, 127.1029), ("국립극장", 37.5524, 127.0011),
 ("올림픽홀", 37.5204, 127.1214), ("핸드볼경기장", 37.5196, 127.1180), ("장충체육관", 37.5582, 127.0067), ("광화문", 37.5759, 126.9769), ("청계천", 37.5694, 126.9787), ("여의도", 37.5257, 126.9250),
 ("벡스코", 35.1690, 129.1361), ("부산 사직", 35.1940, 129.0615), ("해운대", 35.1587, 129.1604), ("광안리", 35.1532, 129.1187), ("대구 엑스코", 35.9068, 128.6133), ("엑스코", 35.9068, 128.6133),
 ("김대중컨벤션센터", 35.1468, 126.8406), ("광주예술의전당", 35.1730, 126.8913), ("국립아시아문화전당", 35.1468, 126.9200), ("아시아문화전당", 35.1468, 126.9200), ("광주 충장로", 35.1490, 126.9160),
 ("대전 엑스포", 36.3762, 127.3868), ("송도컨벤시아", 37.3889, 126.6431), ("경주", 35.8562, 129.2247), ("전주", 35.8242, 127.1480), ("여수", 34.7604, 127.6622), ("순천", 34.9506, 127.4872),
 ("강릉", 37.7519, 128.8760), ("춘천", 37.8813, 127.7298), ("평창", 37.3705, 128.3900), ("화천", 38.1063, 127.7082), ("제주", 33.4996, 126.5312), ("서귀포", 33.2541, 126.5600),
 ("수원", 37.2636, 127.0286), ("고양", 37.6584, 126.8320), ("인천", 37.4563, 126.7052), ("부산", 35.1796, 129.0756), ("대구", 35.8714, 128.6014), ("광주", 35.1595, 126.8526),
 ("대전", 36.3504, 127.3845), ("울산", 35.5384, 129.3114), ("세종", 36.4800, 127.2890), ("포항", 36.0190, 129.3435), ("창원", 35.2280, 128.6811), ("청주", 36.6424, 127.4890), ("천안", 36.8151, 127.1139),
 ("목포", 34.8118, 126.3922), ("나주", 35.0160, 126.7108), ("담양", 35.3211, 126.9882), ("보성", 34.7714, 127.0800), ("안동", 36.5684, 128.7294), ("서울", 37.5665, 126.9780)]


def fetch(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=25).read()


def main():
    now = dt.datetime.now(KST)
    try:
        old = {x["u"]: x for x in json.load(open(OUT)).get("items", [])}
    except Exception:
        old = {}
    out, seen = {}, set()
    for kd, q in Q:
        try:
            root = ET.fromstring(fetch("https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:14d") + "&hl=ko&gl=KR&ceid=KR:ko"))
            for it in list(root.iter("item"))[:25]:
                t = html.unescape(it.findtext("title") or "")
                src = (it.findtext("source") or "").strip()
                t = re.sub(r"\s+-\s+[^-]{1,40}$", "", t).strip()
                key = re.sub(r"\W", "", t)[:28]
                if key in seen:
                    continue
                seen.add(key)
                place = next((v for v in V if v[0] in t), None)
                if not place:
                    continue
                k2 = "뮤지컬" if "뮤지컬" in t else "콘서트" if re.search("콘서트|내한|공연장|투어", t) else "전시" if re.search("전시|미술관|비엔날레", t) else "축제" if re.search("축제|페스티벌|빛|불꽃", t) else kd
                when = ""
                m = re.search(r"(\d{1,2})월\s*(\d{1,2})일", t) or re.search(r"(\d{1,2})\.(\d{1,2})", t)
                if m:
                    when = f"{int(m.group(1))}월 {int(m.group(2))}일"
                try:
                    from email.utils import parsedate_to_datetime
                    d = parsedate_to_datetime(it.findtext("pubDate") or "").astimezone(KST).strftime("%Y-%m-%d %H:%M")
                except Exception:
                    d = ""
                u = it.findtext("link") or ""
                out[u] = {"t": t, "u": u, "d": d, "src": src, "k": k2, "pl": place[0], "lat": place[1], "lng": place[2], "when": when,
                          "first": old.get(u, {}).get("first") or now.strftime("%Y-%m-%d %H:%M")}
        except Exception as e:
            print("실패", q, e)
        time.sleep(0.5)
    cut = (now - dt.timedelta(days=21)).strftime("%Y-%m-%d")
    for u, x in old.items():
        if u not in out and x.get("d", "") >= cut:
            out[u] = x
    L = sorted(out.values(), key=lambda x: x.get("d", ""), reverse=True)[:300]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"at": now.strftime("%Y-%m-%d %H:%M"), "src": "구글 뉴스 공개 RSS(축제·콘서트·뮤지컬·전시 기사) · 장소 이름으로 위치를 붙임", "items": L},
              open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("fest", len(L))


if __name__ == "__main__":
    main()
