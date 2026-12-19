#!/usr/bin/env python3
"""법원경매정보(courtauction.go.kr) 매각 물건 검색 결과를 하루 1번 모아 econ/re/auction_raw.json에 저장.
대표 승인(12/19 카드 "매일 자동 수집 켜기"). 하루 1회, 페이지 사이 1.5초 쉬기."""
import json, sys, time, datetime as dt, urllib.request, urllib.error, http.cookiejar, os
B = "https://www.courtauction.go.kr"
cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
UA = "econ-program-daily/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
REF = "/pgj/index.on?w2xPath=/pgj/ui/pgj100/PGJ151F00.xml&pgjId=151F00"
def get(path):
    return op.open(urllib.request.Request(B + path, headers={"User-Agent": UA}), timeout=30).read()
def post(path, body):
    r = urllib.request.Request(B + path, data=json.dumps(body).encode(), method="POST", headers={
        "User-Agent": UA, "Content-Type": "application/json;charset=UTF-8", "Accept": "application/json", "Referer": B + REF})
    return json.loads(op.open(r, timeout=40).read())
EMPTY = ("rletDspslSpcCondCd rprsAdongSdCd rprsAdongSggCd rprsAdongEmdCd rdnmSdCd rdnmSggCd rdnmNo mvprpDspslPlcAdongSdCd "
 "mvprpDspslPlcAdongSggCd mvprpDspslPlcAdongEmdCd rdDspslPlcAdongSdCd rdDspslPlcAdongSggCd rdDspslPlcAdongEmdCd cortOfcCd jdbnCd "
 "execrOfcDvsCd lclDspslGdsLstUsgCd mclDspslGdsLstUsgCd sclDspslGdsLstUsgCd cortAuctnMbrsId aeeEvlAmtMin aeeEvlAmtMax "
 "lwsDspslPrcRateMin lwsDspslPrcRateMax flbdNcntMin flbdNcntMax objctArDtsMin objctArDtsMax mvprpArtclKndCd mvprpArtclNm "
 "mvprpAtchmPlcTypCd lafjOrderBy csNo dspslDxdyYmd fstDspslHm scndDspslHm thrdDspslHm fothDspslHm dspslPlcNm lwsDspslPrcMin "
 "lwsDspslPrcMax grbxTypCd gdsVendNm fuelKndCd carMdyrMax carMdyrMin carMdlNm sideDvsCd").split()
def body(page, size, d0, d1):
    s = {k: "" for k in EMPTY}
    s.update(bidDvsCd="000331", mvprpRletDvsCd="00031R", cortAuctnSrchCondCd="0004601", notifyLoc="off",
             pgmId="PGJ151F01", cortStDvs="1", statNum=1, bidBgngYmd=d0, bidEndYmd=d1)
    return {"dma_pageInfo": {"pageNo": page, "pageSize": size, "bfPageNo": "", "startRowNo": "", "totalCnt": "",
            "totalYn": "Y", "groupTotalCount": ""}, "dma_srchGdsDtlSrchInfo": s}
def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "econ/re/auction_raw.json"
    days = int(os.environ.get("RE_DAYS", "14")); maxp = int(os.environ.get("RE_MAXPAGE", "80"))
    for pth in ("/", "/pgj/index.on", REF):
        try:
            get(pth); print("entry ok", pth); break
        except Exception as e:
            print("entry fail", pth, e)
    t = dt.datetime.utcnow() + dt.timedelta(hours=9)
    d0 = t.strftime("%Y%m%d"); d1 = (t + dt.timedelta(days=days)).strftime("%Y%m%d")
    items, info = [], {}
    for p in range(1, maxp + 1):
        try:
            j = post("/pgj/pgjsearch/searchControllerMain.on", body(p, 100, d0, d1))
        except urllib.error.HTTPError as e:
            print("post fail", e.code, e.read()[:500]); break
        if p == 1: print("TOP", json.dumps(j, ensure_ascii=False)[:1200])
        d = j.get("data") if isinstance(j.get("data"), dict) else j
        if d.get("ipcheck") is False: print("blocked"); break
        info = {k: v for k, v in d.items() if not isinstance(v, list)}
        lst = next((v for v in d.values() if isinstance(v, list) and v and isinstance(v[0], dict)), [])
        items += lst
        print("page", p, len(lst))
        if len(lst) < 100: break
        time.sleep(1.5)
    if not items and os.path.exists(out): print("no items; keep old"); return
    json.dump({"at": t.isoformat(timespec="minutes"), "from": d0, "to": d1, "info": info, "items": items},
              open(out, "w"), ensure_ascii=False)
    print("saved", len(items))
    if items: print("SAMPLE", json.dumps(items[0], ensure_ascii=False)[:3000])
main()
