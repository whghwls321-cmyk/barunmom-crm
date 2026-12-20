#!/usr/bin/env python3
"""법원 경매 물건(공개 글에서): 공개 뉴스레터 '알짜경매 위클리'(maily.so/alzaapt, robots 허용 경로)의 주간 물건 정리 글을 읽어
주소·감정가·최저가·유찰·매각기일·전용면적을 뽑아 econ/re/courtnews.json 으로 저장. 상세는 원문 링크로만(우리는 사실 숫자만 씀).
법원경매정보·두인·행크 등 자동 수집을 막아 둔 사이트는 읽지 않음."""
import json, re, os, sys, time, html, hashlib, datetime as dt, urllib.request, urllib.parse
OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/re/courtnews.json"
GEO = os.path.join(os.path.dirname(OUT), "geo-cache.json")
UA = "econ-program-court/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
KST = dt.timezone(dt.timedelta(hours=9))
NOW = dt.datetime.now(KST)
FEED = "https://maily.so/alzaapt/feed"


def fetch(u, t=25):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Language": "ko"}), timeout=t).read().decode("utf-8", "replace")


def won(s):  # "6억 5,600만" / "4억" / "2,822만" → 원
    s = s.replace(",", "").replace(" ", "")
    m = re.match(r"(?:(\d+(?:\.\d+)?)억)?(?:(\d+)만)?", s)
    if not m or not (m.group(1) or m.group(2)):
        return None
    return int(round(float(m.group(1) or 0) * 1e8 + int(m.group(2) or 0) * 1e4))


SIDO_BY_COURT = [("서울", "서울특별시"), ("부천", "경기도"), ("인천", "인천광역시"), ("의정부|수원|성남|여주|평택|안산|안양|고양|남양주", "경기도"),
                 ("춘천|강릉|원주|속초|영월", "강원특별자치도"), ("청주|충주|제천|영동", "충청북도"), ("천안|홍성|서산|공주|논산", "충청남도"),
                 ("부산", "부산광역시"), ("울산", "울산광역시"), ("창원|마산|진주|통영|밀양|거창", "경상남도"), ("포항|경주|김천|안동|상주|의성|영덕", "경상북도"),
                 ("전주|군산|정읍|남원", "전북특별자치도"), ("목포|순천|해남|장흥", "전라남도"), ("제주", "제주특별자치도")]
METRO = {"대전": ("대전광역시", "충청남도"), "대구": ("대구광역시", "경상북도"), "광주": ("광주광역시", "전라남도")}
SD = {"서울특별시": "서울", "경기도": "경기", "인천광역시": "인천", "강원특별자치도": "강원", "충청북도": "충북", "충청남도": "충남", "부산광역시": "부산", "울산광역시": "울산",
      "경상남도": "경남", "경상북도": "경북", "전북특별자치도": "전북", "전라남도": "전남", "제주특별자치도": "제주", "대전광역시": "대전", "대구광역시": "대구", "광주광역시": "광주"}


def sido(court, addr):
    w = addr.split()[0] if addr.split() else ""
    gu = w.endswith("구")
    for k, (metro, prov) in METRO.items():
        if k in court and "부천" not in court:
            return metro if gu else prov
    for pat, s in SIDO_BY_COURT:
        if re.search(pat, court):
            return s
    return ""


IT = re.compile(r"·\s*(?P<addr>[^·■:]+?)\s+(?P<py>\d+)평\s*:\s*감정가\s*(?P<ga>[\d억,\s만]+?)\s*→\s*최저가\s*(?P<mn>[\d억,\s만]+?)\s*\((?P<fl>신건|\d+회\s*유찰)\s*,\s*(?P<pct>\d+)%\)\s*[—-]\s*(?P<m>\d{1,2})/(?P<d>\d{1,2})\(.\)\.?\s*(?:(?P<fl2>\d+)층\s*,?\s*)?(?:전용\s*(?P<ar>[\d.]+)\s*㎡)?")


def text_of(h):
    h = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", " ", h)
    links = re.findall(r'href="(https://alzaapt\.com/auction/[0-9a-f-]+)', h)
    h = re.sub(r"<br\s*/?>|</p>|</li>|</h\d>", "\n", h)
    t = html.unescape(re.sub(r"<[^>]+>", " ", h))
    return re.sub(r"[ \t\u00a0]+", " ", t), links


def posts():
    x = fetch(FEED)
    out = []
    for it in re.findall(r"<item>([\s\S]*?)</item>", x):
        link = re.search(r"<link>(.*?)</link>", it)
        pd = re.search(r"<pubDate>(.*?)</pubDate>", it)
        ti = re.search(r"<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</title>", it)
        if link:
            try:
                from email.utils import parsedate_to_datetime
                d = parsedate_to_datetime(pd.group(1)).astimezone(KST) if pd else NOW
            except Exception:
                d = NOW
            out.append((link.group(1).strip(), d, html.unescape(ti.group(1)) if ti else ""))
    return out


def parse(url, pdate, title):
    h = fetch(url)
    t, links = text_of(h)
    res = []
    for sec in t.split("■")[1:]:
        head = sec.split("—", 1)[0]
        cm = re.search(r"\(([^)]*(?:법원|지원)[^)]*)\)", head)
        court = cm.group(1).strip() if cm else head.strip()[:20]
        for m in IT.finditer(sec):
            addr = re.sub(r"\s+", " ", m.group("addr")).strip()
            mo, da = int(m.group("m")), int(m.group("d"))
            y = pdate.year + (1 if mo < pdate.month - 6 else 0)
            date = f"{y:04d}-{mo:02d}-{da:02d}"
            s = sido(court, addr)
            full = (s + " " + addr).strip() if s and not addr.startswith(s[:2]) else addr
            fl = m.group("fl")
            k = "오피스텔" if "오피스텔" in addr else "아파트"
            res.append({"id": "c" + hashlib.md5((full + date).encode()).hexdigest()[:10], "mode": "경매", "cs": "", "court": re.sub(r"지방법원", "지법", court), "kind": k, "addr": full,
                        "area": " ".join(full.split()[:3]), "sd": SD.get(s, ""), "bld": float(m.group("ar") or 0) or round(int(m.group("py")) * 3.3058 / 1.3, 2), "appr": won(m.group("ga")), "min": won(m.group("mn")),
                        "rate": int(m.group("pct")), "fail": 0 if fl == "신건" else int(re.sub(r"\D", "", fl)), "date": date + "T10:00", "st": "진행", "floor": m.group("fl2"),
                        "src": "알짜경매 위클리(공개 뉴스레터)", "post": url, "u": None, "srcT": title})
    for i, x in enumerate(res):  # '물건 상세 보기' 링크는 글 안 순서대로
        if i < len(links):
            x["u"] = links[i]
    return res


def geocode(items):
    try:
        cache = json.load(open(GEO))
    except Exception:
        cache = {}
    n = 0
    for x in items:
        q = re.sub(r"\s\d+동\s.*$|\s\d+호.*$", "", x["addr"])
        W = q.split()
        for L in range(len(W), 2, -1):
            a = " ".join(W[:L])
            if a not in cache and n < 80:
                try:
                    j = json.loads(fetch("https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": a, "format": "json", "limit": 1, "countrycodes": "kr"})))
                    cache[a] = [float(j[0]["lat"]), float(j[0]["lon"])] if j else None
                except Exception:
                    cache[a] = None
                n += 1
                time.sleep(1.1)
            if cache.get(a):
                x["lat"], x["lng"] = cache[a]
                if L < len(W):
                    x["approx"] = 1
                break
    json.dump(cache, open(GEO, "w"), ensure_ascii=False, separators=(",", ":"))


def main():
    try:
        old = json.load(open(OUT))
    except Exception:
        old = {}
    keep = {x["id"]: x for x in old.get("items", [])}
    log = []
    for url, d, title in posts()[:6]:
        if (NOW - d).days > 45:
            continue
        try:
            L = parse(url, d, title)
            log.append(f"{title[:40]} → {len(L)}건")
            for x in L:
                x["first"] = keep.get(x["id"], {}).get("first") or NOW.strftime("%Y-%m-%d")
                if keep.get(x["id"], {}).get("lat"):
                    x["lat"], x["lng"] = keep[x["id"]]["lat"], keep[x["id"]]["lng"]
                keep[x["id"]] = x
        except Exception as e:
            log.append(f"실패 {url}: {e}")
        time.sleep(1.5)
    cut = (NOW - dt.timedelta(days=21)).strftime("%Y-%m-%d")
    items = sorted([x for x in keep.values() if x["date"][:10] >= cut], key=lambda x: x["date"])
    geocode([x for x in items if not x.get("lat")])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"at": NOW.strftime("%Y-%m-%d %H:%M"), "src": "공개 뉴스레터 '알짜경매 위클리' 주간 법원 경매 물건(사실 숫자만, 상세는 원문 링크)", "items": items, "log": log},
              open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(items), log)


if __name__ == "__main__":
    main()
