#!/usr/bin/env python3
"""온비드(한국자산관리공사) 공매 부동산 물건을 공공데이터포털 공식 Open API로 모아 econ/re/auction.json 에 넣는다.
- 열쇠: 환경변수 ONBID_KEY (공공데이터포털 data.go.kr 일반 인증키, GitHub 저장소 Secrets 에 ONBID_KEY 로 넣기). 없으면 아무것도 안 함.
- 새 서비스(B010003 OnbidRlstListSrvc2) 먼저, 안 되면 옛 서비스(KamcoPblsalThingInquireSvc) 사용.
- 응답 칸 이름이 바뀌어도 되도록 후보 이름으로 찾아 넣음. 위치는 Nominatim 으로 찾아 econ/re/geo-cache.json 에 저장(1초 간격, 한 번에 최대 600곳).
- 화면(econ/auction.js)이 읽는 형식: {at,src,cnt,items:[{id,mode,cs,kind,addr,addr2,sd,bld,land,appr,min,fail,date,end,st,dpsl,asset,org,exec,bidm,flags,lat,lng,u,first,views}]}
"""
import json, os, sys, time, re, datetime as dt, urllib.request, urllib.parse, xml.etree.ElementTree as ET
KEY = urllib.parse.unquote(os.environ.get("ONBID_KEY", "").strip())  # 인코딩 키·디코딩 키 둘 다 받기
OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/re/auction.json"
GEO = "econ/re/geo-cache.json"
UA = "econ-program-onbid/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
KST = dt.timezone(dt.timedelta(hours=9))
NOW = dt.datetime.now(KST)
LOG = []

def fetch(url, tries=3):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40).read()
        except Exception as e:
            LOG.append(f"fetch fail {i+1}: {str(e)[:120]}")
            time.sleep(2 + i * 3)
    return None

T0 = time.time()

def parse(raw):
    """JSON 이든 XML 이든 item 목록과 totalCount 를 돌려줌"""
    if not raw:
        return [], 0, "빈 응답"
    t = raw.decode("utf-8", "replace").strip()
    if t.startswith("{"):
        try:
            j = json.loads(t)
        except Exception:
            return [], 0, t[:200]
        body = (j.get("response") or j).get("body") or j.get("body") or {}
        head = (j.get("response") or j).get("header") or {}
        items = body.get("items") or []
        if isinstance(items, dict):
            items = items.get("item") or []
        if isinstance(items, dict):
            items = [items]
        return items, int(body.get("totalCount") or 0), str(head.get("resultMsg") or "")
    try:
        root = ET.fromstring(t)
    except Exception:
        return [], 0, t[:200]
    msg = (root.findtext(".//resultMsg") or root.findtext(".//returnAuthMsg") or "")
    items = [{c.tag: (c.text or "").strip() for c in it} for it in root.iter("item")]
    return items, int(root.findtext(".//totalCount") or 0), msg

def pick(d, *names):
    low = {k.lower(): v for k, v in d.items()}
    for n in names:
        v = low.get(n.lower())
        if v not in (None, "", "-"):
            return v
    return None

def num(v):
    if v in (None, ""):
        return None
    try:
        return float(re.sub(r"[^\d.\-]", "", str(v)) or "x")
    except Exception:
        return None

def dtm(v):
    """20261221090000 / 2026-12-21 09:00 → 2026-12-21T09:00"""
    if not v:
        return None
    s = re.sub(r"\D", "", str(v))
    if len(s) >= 12:
        return f"{s[:4]}-{s[4:6]}-{s[6:8]}T{s[8:10]}:{s[10:12]}"
    if len(s) >= 8:
        return f"{s[:4]}-{s[4:6]}-{s[6:8]}"
    return None

KINDS = ["아파트", "다세대", "빌라", "오피스텔", "근린주택", "다가구", "주택", "근린상가", "근린시설", "근린생활", "상가", "사무실", "업무시설", "아파트형공장", "공장", "창고", "숙박", "판매", "의료", "종교", "교육", "노유자", "주유소", "자동차",
         "대지", "임야", "잡종지", "과수원", "공장용지", "창고용지", "목장용지", "주차장", "도로", "학교용지", "하천", "제방", "유지", "묘지", "염전", "공원", "체육용지", "종교용지", "양어장", "주유소용지", "전", "답"]
KMAP = {"다세대": "다세대/빌라", "빌라": "다세대/빌라", "근린생활": "근린시설", "상가": "근린상가", "숙박": "숙박시설", "판매": "판매시설", "의료": "의료시설", "종교": "종교시설", "교육": "교육시설", "노유자": "노유자시설", "자동차": "자동차시설", "양어장": "양어장용지"}

def kind_of(cat, name):
    s = f"{cat or ''} {name or ''}"
    last = (cat or "").split(">")[-1].split("/")[-1].strip()
    for k in KINDS:
        if last == k or (len(k) > 1 and k in last):
            return KMAP.get(k, k)
    for k in KINDS:
        if len(k) > 1 and k in s:
            return KMAP.get(k, k)
    return last or None

SD = {"서울": "서울", "부산": "부산", "대구": "대구", "인천": "인천", "광주": "광주", "대전": "대전", "울산": "울산", "세종": "세종", "경기": "경기", "강원": "강원", "충청북": "충북", "충북": "충북", "충청남": "충남", "충남": "충남",
      "전라북": "전북", "전북": "전북", "전라남": "전남", "전남": "전남", "경상북": "경북", "경북": "경북", "경상남": "경남", "경남": "경남", "제주": "제주"}

def sd_of(addr):
    a = (addr or "").strip()
    if a.startswith("전남광주"):
        return "광주" if "광산구" in a or "북구" in a or "서구" in a or "남구" in a or "동구" in a else "전남"
    for k, v in SD.items():
        if a.startswith(k):
            return v
    return ""

def area(s, word):
    m = re.search(word + r"[^\d]{0,6}([\d,]+\.?\d*)\s*(㎡|m2|제곱)", s or "")
    return num(m.group(1)) if m else None

def norm(d):
    cs = pick(d, "cltrMngNo", "CLTR_MNMT_NO", "cltrMnmtNo")
    if not cs:
        return None
    name = pick(d, "onbidCltrNm", "cltrNm", "CLTR_NM") or ""
    sd, sgg, emd = pick(d, "lctnSdnm") or "", pick(d, "lctnSggnm") or "", pick(d, "lctnEmdNm") or ""
    area_txt = " ".join(x for x in [sd, sgg, emd] if x)
    addr = name if re.match(r"^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|전남광주|경상|경북|경남|제주)", name) else (area_txt + (" " + name if name else "")).strip()
    cat = ">".join(x for x in [pick(d, "cltrUsgLclsCtgrNm"), pick(d, "cltrUsgMclsCtgrNm"), pick(d, "cltrUsgSclsCtgrNm")] if x)
    img = pick(d, "thnlImgUrlAdr")
    spec = []
    if (pick(d, "alcYn") or "").upper() == "Y":
        spec.append("지분매각")
    evc = pick(d, "evcRsbyTrgtCont")
    x = {
        "id": "p" + re.sub(r"\W", "", str(cs)) + "_" + str(pick(d, "pbctCdtnNo") or ""),
        "mode": "공매", "cs": str(cs), "kind": kind_of(cat, name), "cat": cat, "addr": addr, "area": area_txt, "sd": sd_of(area_txt if str(sd or "").startswith("전남광주") else (sd or addr)),
        "bld": num(pick(d, "bldSqms")), "land": num(pick(d, "landSqms")),
        "appr": num(pick(d, "apslEvlAmt")), "min": num(pick(d, "lowstBidPrcIndctCont", "lowstBidPrc")),
        "rate": num(pick(d, "apslPrcCtrsLowstBidRto")), "fail": int(num(pick(d, "usbdNft")) or 0), "round": pick(d, "pbctNsq"),
        "date": dtm(pick(d, "cltrBidBgngDt")), "end": dtm(pick(d, "cltrBidEndDt")),
        "st": pick(d, "pbctStatNm") or "", "dpsl": pick(d, "dspsMthodNm"), "asset": pick(d, "prptDivNm"),
        "org": pick(d, "orgNm"), "exec": pick(d, "rqstOrgNm"), "bidm": " · ".join(x for x in [pick(d, "cptnMthodNm"), pick(d, "bidMthodNm"), pick(d, "totalamtUnpcDivNm")] if x),
        "bidDiv": pick(d, "bidDivNm"), "dtbt": pick(d, "dtbtRqrEdtmCont"), "rent": " ".join(x for x in [pick(d, "rentMthodNm"), pick(d, "rentPerdCont")] if x),
        "flags": [n for k, n in [("eltrGrprUseYn", "전자보증서가능"), ("collbBidPsblYn", "공동입찰가능"), ("twtmGthrBidPsblYn", "2회 이상 입찰가능"), ("subtBidPsblYn", "대리입찰가능"), ("batcBidYn", "일괄입찰")] if (pick(d, k) or "").upper() == "Y"],
        "spec": spec, "evict": evc, "pnu": pick(d, "ltnoPnu"), "onbidNo": pick(d, "onbidCltrno"),
        "imgs": [img] if img and str(img).startswith("http") else None,
        "u": "https://www.onbid.co.kr/",
    }
    if x["min"] and x["appr"] and not x.get("rate"):
        x["rate"] = round(x["min"] / x["appr"] * 100, 1)
    return {k: v for k, v in x.items() if v not in (None, "", [])}

CK = None  # 중간 저장(받은 만큼 바로 화면에)

def collect():
    got, src = [], ""
    # 1) 새 서비스
    base = "https://apis.data.go.kr/B010003/OnbidRlstListSrvc2"
    for op in ["getRlstCltrList2"]:
        for prpt in ["0007", "0010", "0005", "0002", "0003", "0006", "0008", "0011", "0013"]:  # 압류·국유·기타일반·공유·금융권담보·유입·수탁·공공개발·파산
            q = {"serviceKey": KEY, "pageNo": 1, "numOfRows": 100, "resultType": "json", "pvctTrgtYn": "N"}
            if prpt:
                q["prptDivCd"] = prpt
            items, tot, msg = parse(fetch(f"{base}/{op}?" + urllib.parse.urlencode(q, safe="%")))
            LOG.append(f"new {op} {prpt}: {len(items)}/{tot} {msg[:80]}")
            if items:
                src = f"공공데이터포털 온비드 부동산 물건목록({op})"
                pages = min(90, (tot + 99) // 100)
                got += items
                for pg in range(2, pages + 1):
                    if time.time() - T0 > 1800:
                        LOG.append(f"time limit at {prpt} page {pg}")
                        break
                    q["pageNo"] = pg
                    it, _, _ = parse(fetch(f"{base}/{op}?" + urllib.parse.urlencode(q, safe="%")))
                    if not it:
                        break
                    got += it
                    time.sleep(.3)
                    if CK and pg % 20 == 0:
                        CK(got, src)
                if CK:
                    CK(got, src)
        if got:
            break
    if got:
        return got, src
    # 2) 옛 서비스
    base = "http://openapi.onbid.co.kr/openapi/services/KamcoPblsalThingInquireSvc/getKamcoPbctCltrList"
    for dpsl in ["0001", "0002"]:  # 매각, 임대
        q = {"serviceKey": KEY, "numOfRows": 100, "pageNo": 1, "DPSL_MTD_CD": dpsl}
        items, tot, msg = parse(fetch(base + "?" + urllib.parse.urlencode(q, safe="%")))
        LOG.append(f"old {dpsl}: {len(items)}/{tot} {msg[:80]}")
        got += items
        for pg in range(2, min(80, (tot + 99) // 100) + 1):
            q["pageNo"] = pg
            it, _, _ = parse(fetch(base + "?" + urllib.parse.urlencode(q, safe="%")))
            if not it:
                break
            got += it
            time.sleep(.3)
    return got, "공공데이터포털 캠코 공매물건 조회(옛 서비스)" if got else ""

def geocode(items, cap_s=None):
    t1 = time.time()
    try:
        cache = json.load(open(GEO))
    except Exception:
        cache = {}
    n = 0
    for x in items:
        a = x.get("area") or re.sub(r"\s*(외\s*\d+\s*필지|제?\d+층.*|\(.*\)).*$", "", x.get("addr", "")).strip()
        if a.startswith("전남광주통합특별시"):
            g = a.split()[1] if len(a.split()) > 1 else ""
            a = a.replace("전남광주통합특별시", "광주광역시" if g in ("동구", "서구", "남구", "북구", "광산구") else "전라남도", 1)
        if not a:
            continue
        if a not in cache:
            if n >= 900 or time.time() - T0 > 2700 or (cap_s and time.time() - t1 > cap_s):  # 45분 넘으면 다음 날 이어서(캐시에 남음)
                continue
            j = fetch("https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": a, "format": "json", "limit": 1, "countrycodes": "kr"}), 1)
            try:
                r = json.loads(j or b"[]")
                cache[a] = [float(r[0]["lat"]), float(r[0]["lon"])] if r else None
            except Exception:
                cache[a] = None
            n += 1
            time.sleep(1.1)
        if cache.get(a):
            h = sum(ord(c) for c in x["id"])  # 같은 동네 물건이 한 점에 겹치지 않게 살짝 흩기(동네 중심 근처 표시)
            x["lat"], x["lng"] = round(cache[a][0] + ((h % 37) - 18) * 0.00012, 6), round(cache[a][1] + ((h // 37 % 37) - 18) * 0.00015, 6)
            x["approx"] = 1
    json.dump(cache, open(GEO, "w"), ensure_ascii=False)
    LOG.append(f"geocode new {n}")

def push(msg):
    """GitHub Actions 안에서만: 받은 만큼 바로 저장소에 올림 → 사이트에 바로 보임"""
    if not os.environ.get("GITHUB_ACTIONS"):
        return
    import subprocess as sp
    sp.run(["bash", "econ/tools/re_push.sh", msg])

def build(raw, src, old):
    items = [x for x in (norm(d) for d in raw) if x]
    first = {x["id"]: x.get("first") for x in old.get("items", [])}
    pos = {x["id"]: x for x in old.get("items", []) if x.get("lat")}
    today = NOW.strftime("%Y-%m-%d")
    seen, out = set(), []
    for x in items:
        if x["id"] in seen:
            continue
        seen.add(x["id"])
        x["first"] = first.get(x["id"]) or today
        if x["id"] in pos and not x.get("lat"):
            x["lat"], x["lng"], x["approx"] = pos[x["id"]]["lat"], pos[x["id"]]["lng"], 1
        out.append(x)
    # 온비드는 같은 물건의 앞으로 회차(가격 내려간 다음 차수)까지 따로 줌 → 물건 하나로 묶고, 가장 가까운 회차만 보여 주고 나머지는 "입찰 회차" 표로
    now = NOW.strftime("%Y-%m-%dT%H:%M")
    grp = {}
    for x in out:
        grp.setdefault(x.get("cs") or x["id"], []).append(x)
    res = []
    for k, L in grp.items():
        L.sort(key=lambda y: y.get("date") or "")
        up = [y for y in L if (y.get("end") or y.get("date") or "") >= now]
        cur = dict(up[0] if up else L[-1])
        cur["hist"] = [[y.get("date"), y.get("min"), "진행" if y is (up[0] if up else None) else ("예정" if y in up else "지남"), (str(int(y["round"])) + "회차") if str(y.get("round") or "").isdigit() else ""] for y in L]
        cur["rounds"] = len(L)
        res.append(cur)
    return res

def save(out, src, keep, part=""):
    res = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "src": src + part, "cnt": {"공매": len(out), "경매": len(keep)}, "items": keep + out, "log": LOG[-20:]}
    json.dump(res, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))

def jn(x):  # 전남·광주 먼저 위치 찾기
    a = (x.get("area") or x.get("addr") or "")
    return 0 if re.match(r"(전남|전라남도|광주)", a) else 1

def main():
    if not KEY:
        print("ONBID_KEY 없음 → 건너뜀 (공공데이터포털 인증키를 저장소 Secrets 에 ONBID_KEY 로 넣으면 매일 자동)")
        return
    try:
        old = json.load(open(OUT))
    except Exception:
        old = {"items": []}
    keep = [x for x in old.get("items", []) if x.get("mode") == "경매"]
    last = [0]
    def ck(got, src):
        if len(got) - last[0] < 1500:
            return
        last[0] = len(got)
        out = build(got, src, old)
        geocode(sorted(out, key=jn), cap_s=20)  # 캐시에 있는 동네는 바로, 새 동네는 조금만
        save(out, src, keep, f" · 받는 중 {len(out):,}건")
        push(f"온비드 공매 받는 중 {len(out)}건")
        print("중간 저장", len(out), flush=True)
    global CK
    CK = ck
    raw, src = collect()
    out = build(raw, src, old)
    if not out and old.get("items"):
        print("새 자료 0건 → 옛 파일 유지\n" + "\n".join(LOG))
        return
    save(out, src, keep)
    push(f"온비드 공매 {len(out)}건(위치 찾기 전)")
    geocode(sorted(out, key=jn))
    save(out, src, keep)
    print(f"공매 {len(out)}건 저장 ({src})\n" + "\n".join(LOG[-12:]))

if __name__ == "__main__":
    main()
