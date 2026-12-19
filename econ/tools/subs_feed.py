"""대표 유튜브 구독 채널 전체(econ/news/subs.tsv)의 새 영상을 모아 econ/news/subs.json 으로.
매시간(econ-news 워크플로). 공개 RSS만 읽음 — 계정에는 아무것도 바꾸지 않음."""
import json, re, sys, time, urllib.request, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
SRC, OUT = "econ/news/subs.tsv", sys.argv[1] if len(sys.argv) > 1 else "econ/news/subs.json"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
UA = "Mozilla/5.0 (econ-feed)"
KST = timezone(timedelta(hours=9))
K = [('부동산', r'부동산|아파트|청약|경매|전세|월세|재건축|분양|집값|임장|상가'),
     ('경제·투자', r'주식|투자|경제|금리|코스피|나스닥|ETF|환율|비트코인|코인|부자|재테크|연금|배당|증시|달러|반도체주'),
     ('AI·IT', r'AI|인공지능|GPT|챗GPT|클로드|Claude|제미나이|Gemini|코딩|개발자|아이폰|갤럭시|엔비디아|테크|노션|자동화'),
     ('건강·운동', r'운동|통증|허리|무릎|어깨|목|근육|다이어트|스트레칭|자세|재활|병원|의사|건강|헬스|척추|골반'),
     ('뉴스·시사', r'속보|대통령|정부|국회|뉴스|선거|사건|정치'),
     ('장사·마케팅', r'장사|매출|마케팅|창업|사장|가게|브랜딩|광고|고객'),
     ('과학·지식', r'과학|우주|역사|수학|물리|철학|책|다큐'),
     ('음악', r'피아노|기타|노래|커버|cover|MV|M/V|playlist|플레이리스트'),
     ('집·생활', r'인테리어|요리|레시피|청소|살림|자동차|정비')]

def iso(s):
    try: return datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(KST).strftime("%Y-%m-%d %H:%M")
    except Exception: return s[:16]

def one(row):
    cid, nm, k = row
    for _ in range(2):
        try:
            x = urllib.request.urlopen(urllib.request.Request("https://www.youtube.com/feeds/videos.xml?channel_id=" + cid, headers={"User-Agent": UA}), timeout=20).read()
            root = ET.fromstring(x); V = []
            for e in root.findall("a:entry", NS)[:8]:
                mg = e.find("m:group", NS); st = mg.find("m:community/m:statistics", NS) if mg is not None else None
                ds = (mg.findtext("m:description", "", NS) if mg is not None else "") or ""
                ds = re.sub(r"https?://\S+|#\S+", "", ds); ds = re.sub(r"\s+", " ", ds).strip()
                vid = e.findtext("yt:videoId", "", NS)
                V.append({"v": vid, "t": e.findtext("a:title", "", NS), "d": iso(e.findtext("a:published", "", NS)), "views": int(st.get("views", "0")) if st is not None else 0, "ds": ds[:160], "sh": "/shorts/" in (e.find("a:link", NS).get("href", "") if e.find("a:link", NS) is not None else "")})
            return cid, nm, k, V
        except Exception:
            time.sleep(1.5)
    return cid, nm, k, None

def main():
    rows = [l.rstrip("\n").split("\t") for l in open(SRC, encoding="utf-8") if l.strip() and not l.startswith("#")]
    with ThreadPoolExecutor(8) as ex: res = list(ex.map(one, rows))
    now = datetime.now(KST); cut = (now - timedelta(days=14)).strftime("%Y-%m-%d %H:%M")
    ch, vids = [], []
    for cid, nm, k, V in res:
        if V and k == '예능·기타':
            txt = " ".join(v["t"] for v in V); sc = [(len(re.findall(p, txt, re.I)), c) for c, p in K]; sc.sort(reverse=True)
            if sc[0][0] >= 3: k = sc[0][1]
        ch.append({"id": cid, "n": nm, "k": k, "ok": V is not None, "last": (V[0]["d"] if V else ""), "n7": sum(1 for v in (V or []) if v["d"] >= (now - timedelta(days=7)).strftime("%Y-%m-%d %H:%M"))})
        for v in (V or []):
            if v["d"] >= cut: vids.append(dict(v, ch=nm, cid=cid, k=k))
    vids.sort(key=lambda v: v["d"], reverse=True)
    json.dump({"at": now.strftime("%Y-%m-%d %H:%M"), "ch": ch, "v": vids[:2500]}, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("채널", len(ch), "성공", sum(c["ok"] for c in ch), "영상", len(vids))

main()
