#!/usr/bin/env python3
"""📰 뉴스 탭 자료: 팔로우 유튜버 새 영상 + 전 세계 AI 소식 + 경제 소식을 매시간 모아 econ/news/feed.json에 저장.
무료 공개 RSS만 사용(유튜브 채널 RSS, 구글 뉴스 RSS, 공식 블로그 RSS, Hacker News RSS). 영어 제목은 한국어로 옮겨 둠."""
import json, re, os, sys, time, html, datetime as dt, urllib.request, urllib.parse
import xml.etree.ElementTree as ET

OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/news/feed.json"
CHF = os.path.join(os.path.dirname(OUT), "yt-ch.json")
UA = "econ-program-news/1.0 (+https://whghwls321-cmyk.github.io/barunmom-crm/economy.html)"
KST = dt.timezone(dt.timedelta(hours=9))
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}

# 유튜버(처음엔 Claude가 고름, 대표가 빼거나 더함): (핸들, 이름, 분야)
YT = [
 ("@syukaworld", "슈카월드", "경제"), ("@3protv", "삼프로TV", "경제"), ("@hkwowtv", "한국경제TV", "경제"),
 ("@understanding.", "언더스탠딩", "경제"), ("@sosumonkey", "소수몽키", "주식"), ("@ndaqtrader", "김직선", "주식"),
 ("@weolbu_official", "월급쟁이부자들TV", "부동산"), ("@buiknam", "부동산 읽어주는 남자", "부동산"),
 ("@BloombergTelevision", "Bloomberg TV", "경제"), ("@CNBC", "CNBC", "경제"), ("@YahooFinance", "Yahoo Finance", "경제"),
 ("@jocoding", "조코딩", "AI"), ("@unrealtech", "안될공학", "AI"), ("@teddynote", "테디노트", "AI"),
 ("@aiexplained-official", "AI Explained", "AI"), ("@TwoMinutePapers", "Two Minute Papers", "AI"), ("@mreflow", "Matt Wolfe", "AI"),
 ("@AndrejKarpathy", "Andrej Karpathy", "AI"), ("@lexfridman", "Lex Fridman", "AI"),
 ("@OpenAI", "OpenAI", "AI"), ("@anthropic-ai", "Anthropic", "AI"), ("@googledeepmind", "Google DeepMind", "AI"), ("@NVIDIA", "NVIDIA", "AI"),
]
# AI 소식: (이름, 주소, 공식 여부)
AI = [
 ("OpenAI 공식", "https://openai.com/news/rss.xml", 1),
 ("Google AI 블로그", "https://blog.google/technology/ai/rss/", 1),
 ("Google DeepMind", "https://deepmind.google/blog/rss.xml", 1),
 ("Hugging Face 블로그", "https://huggingface.co/blog/feed.xml", 1),
 ("NVIDIA 블로그", "https://blogs.nvidia.com/feed/", 1),
 ("Microsoft AI 블로그", "https://blogs.microsoft.com/ai/feed/", 1),
 ("Hacker News (AI 100점+)", "https://hnrss.org/newest?q=AI+OR+LLM+OR+GPT+OR+Claude+OR+Gemini&points=100", 0),
]
GN_AI = ["OpenAI", "Anthropic Claude", "Google Gemini", "Nvidia AI chips", "AI regulation", "AI agents", "Meta AI Llama", "xAI Grok", "DeepSeek", "AI data center",
         "인공지능", "AI 반도체", "생성형 AI", "AI 기본법"]
# 전 세계 기술 소식
TECH = [
 ("MIT Technology Review", "https://www.technologyreview.com/feed/", 1), ("IEEE Spectrum", "https://spectrum.ieee.org/feeds/feed.rss", 1),
 ("Ars Technica", "https://feeds.arstechnica.com/arstechnica/technology-lab", 0), ("The Verge", "https://www.theverge.com/rss/index.xml", 0),
 ("TechCrunch", "https://techcrunch.com/feed/", 0), ("Hacker News (300점+)", "https://hnrss.org/frontpage?points=300", 0),
]
GN_TECH = ["semiconductor breakthrough", "quantum computing", "humanoid robot", "battery technology breakthrough", "nuclear fusion", "SMR small modular reactor",
           "self-driving robotaxi", "6G", "space launch SpaceX", "biotech gene editing", "반도체 기술", "양자컴퓨터", "로봇 기술", "배터리 기술", "핵융합", "우주 발사"]
TW = {"breakthrough": 6, "first": 4, "record": 4, "launch": 5, "quantum": 5, "robot": 4, "fusion": 5, "battery": 4, "chip": 4, "semiconductor": 4, "SpaceX": 4, "Starship": 4,
      "gene": 4, "CRISPR": 5, "6G": 4, "reactor": 4, "세계 최초": 6, "최초": 4, "개발": 3, "양자": 5, "로봇": 4, "핵융합": 5, "배터리": 4, "반도체": 4, "우주": 4}
TKIND = [("반도체", "semiconductor|chip|TSMC|반도체|파운드리"), ("양자", "quantum|양자"), ("로봇", "robot|humanoid|로봇"), ("에너지", "battery|fusion|reactor|SMR|solar|배터리|핵융합|원전|전력"),
         ("우주", "space|SpaceX|Starship|NASA|rocket|satellite|우주|위성|발사"), ("바이오", "gene|CRISPR|biotech|drug|바이오|유전자|신약"), ("자동차", "self-driving|robotaxi|EV|Waymo|자율주행|전기차"),
         ("통신", "6G|5G|satellite internet|통신"), ("AI", "AI|LLM|GPT|인공지능")]
AIW = {"launch": 6, "release": 6, "announce": 5, "GPT": 6, "Claude": 6, "Gemini": 6, "Llama": 4, "Grok": 3, "DeepSeek": 5, "open-source": 4, "open source": 4,
       "regulation": 5, "law": 3, "ban": 4, "chip": 4, "Nvidia": 5, "data center": 4, "funding": 4, "billion": 4, "acquire": 5, "AGI": 5, "agent": 4,
       "출시": 6, "공개": 5, "규제": 5, "법": 3, "반도체": 4, "투자": 3, "인수": 5, "데이터센터": 4, "엔비디아": 5, "삼성": 3, "하이닉스": 4}


def fetch(u, t=25):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Language": "ko,en;q=0.8"}), timeout=t).read()


def ko(texts):
    """영어 제목 → 한국어(구글 번역 공개 주소). 실패하면 원문"""
    out = list(texts)
    idx = [i for i, t in enumerate(texts) if t and not re.search("[가-힣]", t)]
    for k in range(0, len(idx), 25):
        part = idx[k:k + 25]
        try:
            q = "\n".join(texts[i].replace("\n", " ") for i in part)
            j = json.loads(fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q=" + urllib.parse.quote(q)))
            tr = "".join(seg[0] for seg in j[0] if seg and seg[0]).split("\n")
            if len(tr) == len(part):
                for i, t in zip(part, tr):
                    out[i] = t.strip()
        except Exception as e:
            print("번역 실패", e)
        time.sleep(0.5)
    return out


def iso(s):
    try:
        if re.match(r"\d{4}-\d\d-\d\dT", s):
            return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(KST).strftime("%Y-%m-%d %H:%M")
        from email.utils import parsedate_to_datetime
        return parsedate_to_datetime(s).astimezone(KST).strftime("%Y-%m-%d %H:%M")
    except Exception:
        return ""


def rss(raw):
    root = ET.fromstring(raw)
    for it in root.iter("item"):
        g = lambda t: (it.findtext(t) or "").strip()
        yield g("title"), g("link"), iso(g("pubDate")), re.sub("<[^>]+>", " ", html.unescape(g("description")))[:400], (it.findtext("source") or "").strip()
    for it in root.iter("{http://www.w3.org/2005/Atom}entry"):
        ln = it.find("a:link", NS)
        yield (it.findtext("a:title", "", NS) or "").strip(), ln.get("href") if ln is not None else "", iso(it.findtext("a:published", "", NS) or it.findtext("a:updated", "", NS) or ""), \
            re.sub("<[^>]+>", " ", html.unescape(it.findtext("a:summary", "", NS) or it.findtext("a:content", "", NS) or ""))[:400], ""


def main():
    now = dt.datetime.now(KST)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    try:
        old = json.load(open(OUT))
    except Exception:
        old = {}
    try:
        CH = json.load(open(CHF))
    except Exception:
        CH = {}
    seen_first = {x["u"]: x.get("first") for x in old.get("yt", []) + old.get("ai", [])}
    stamp = now.strftime("%Y-%m-%d %H:%M")

    # 1) 유튜브: 핸들 → 채널 ID(한 번 찾으면 저장) → 채널 RSS(최근 15개)
    yt, chs = [], []
    for h, nm, kd in YT:
        cid = CH.get(h)
        if not cid:
            try:
                page = fetch("https://www.youtube.com/" + h, 20).decode("utf-8", "ignore")
                m = re.search(r'"(?:channelId|externalId)":"(UC[\w-]{22})"', page) or re.search(r'channel/(UC[\w-]{22})', page)
                if m:
                    cid = CH[h] = m.group(1)
            except Exception as e:
                print("채널 찾기 실패", h, e)
            time.sleep(0.6)
        st = {"h": h, "n": nm, "k": kd, "id": cid or "", "ok": False}
        if cid:
            try:
                root = ET.fromstring(fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + cid))
                for e in root.findall("a:entry", NS)[:15]:
                    vid = e.findtext("yt:videoId", "", NS)
                    mg = e.find("m:group", NS)
                    desc = (mg.findtext("m:description", "", NS) if mg is not None else "") or ""
                    stt = mg.find("m:community/m:statistics", NS) if mg is not None else None
                    views = int(stt.get("views", "0")) if stt is not None else 0
                    u = "https://www.youtube.com/watch?v=" + vid
                    yt.append({"u": u, "v": vid, "t": e.findtext("a:title", "", NS), "d": iso(e.findtext("a:published", "", NS)), "ch": nm, "k": kd,
                               "views": views, "desc": desc[:600], "first": seen_first.get(u) or stamp})
                st["ok"] = True
            except Exception as ex:
                print("RSS 실패", h, ex)
            time.sleep(0.4)
        chs.append(st)
    json.dump(CH, open(CHF, "w"), ensure_ascii=False, indent=0)

    # 2) AI 소식
    ai = {}
    def add(t, u, d, ds, src, off):
        if not t or not u: return
        key = re.sub(r"\W", "", t.lower())[:40]
        if key in ai: ai[key]["n"] += 1; return
        w = sum(v for k, v in AIW.items() if k.lower() in (t + " " + ds).lower())
        ai[key] = {"t": t, "u": u, "d": d, "src": src, "p": off, "w": min(30, w) + (12 if off else 0), "n": 1, "first": seen_first.get(u) or stamp}
    for nm, u, off in AI:
        try:
            for t, l, d, ds, s in list(rss(fetch(u)))[:25]:
                add(t, l, d, ds, nm, off)
        except Exception as e:
            print("AI RSS 실패", nm, e)
        time.sleep(0.4)
    for q in GN_AI:
        lang = "hl=ko&gl=KR&ceid=KR:ko" if re.search("[가-힣]", q) else "hl=en-US&gl=US&ceid=US:en"
        try:
            for t, l, d, ds, s in list(rss(fetch("https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:3d") + "&" + lang)))[:15]:
                src = s or (t.rsplit(" - ", 1)[1] if " - " in t else "구글 뉴스")
                add(re.sub(r"\s+-\s+[^-]{1,40}$", "", t), l, d, ds, src, 0)
        except Exception as e:
            print("구글 뉴스 실패", q, e)
        time.sleep(0.5)
    # 3) 기술 소식
    tech = {}
    def tadd(t, u, d, ds, src, off):
        if not t or not u: return
        key = re.sub(r"\W", "", t.lower())[:40]
        if key in tech: tech[key]["n"] += 1; return
        txt = t + " " + ds
        w = sum(v for k, v in TW.items() if k.lower() in txt.lower())
        kd = next((k for k, rx in TKIND if re.search(rx, txt, re.I)), "기타")
        tech[key] = {"t": t, "u": u, "d": d, "src": src, "p": off, "w": min(30, w) + (8 if off else 0), "n": 1, "kd": kd, "first": seen_first.get(u) or stamp}
    for nm, u, off in TECH:
        try:
            for t, l, d, ds, s_ in list(rss(fetch(u)))[:25]:
                tadd(t, l, d, ds, nm, off)
        except Exception as e:
            print("기술 RSS 실패", nm, e)
        time.sleep(0.4)
    for q in GN_TECH:
        lang = "hl=ko&gl=KR&ceid=KR:ko" if re.search("[가-힣]", q) else "hl=en-US&gl=US&ceid=US:en"
        try:
            for t, l, d, ds, s_ in list(rss(fetch("https://news.google.com/rss/search?q=" + urllib.parse.quote(q + " when:3d") + "&" + lang)))[:12]:
                src = s_ or (t.rsplit(" - ", 1)[1] if " - " in t else "구글 뉴스")
                tadd(re.sub(r"\s+-\s+[^-]{1,40}$", "", t), l, d, ds, src, 0)
        except Exception as e:
            print("구글 뉴스 실패", q, e)
        time.sleep(0.5)
    cut = (now - dt.timedelta(days=10)).strftime("%Y-%m-%d")
    for x in old.get("tech", []):
        k = re.sub(r"\W", "", x["t"].lower())[:40]
        if k not in tech and x.get("d", "") >= cut:
            tech[k] = x
    TL = sorted(tech.values(), key=lambda x: x.get("d", ""), reverse=True)[:400]
    need = [x for x in TL if not x.get("tk")]
    for x, t in zip(need, ko([x["t"] for x in need])):
        x["tk"] = t

    # 4) AI 기업 시가총액(companiesmarketcap 공개 CSV, 하루 한 번)
    mcap = old.get("mcap") or {}
    if (old.get("mcap_at") or "")[:10] != stamp[:10] or not mcap:
        try:
            import csv, io
            txt = fetch("https://companiesmarketcap.com/?download=csv", 40).decode("utf-8", "ignore")
            m2 = {}
            for r in csv.DictReader(io.StringIO(txt)):
                sym = (r.get("Symbol") or "").strip()
                try:
                    m2[sym] = [float(r.get("marketcap") or 0), float(r.get("price (USD)") or 0), int(r.get("Rank") or 0), r.get("Name"), r.get("country")]
                except Exception:
                    pass
            if len(m2) > 1000:
                mcap = m2; old["mcap_at"] = stamp
        except Exception as e:
            print("시가총액 실패", e)
    want = set()
    try:
        js = open(os.path.join(os.path.dirname(os.path.dirname(OUT)), "aico-data.js")).read()
        want = set(re.findall(r",\d+,'([^']+)'", js))
    except Exception:
        pass
    mc_small = {k: v for k, v in mcap.items() if k in want} if want else {}

    cut = (now - dt.timedelta(days=10)).strftime("%Y-%m-%d")
    for x in old.get("ai", []):  # 열흘 동안 유지
        k = re.sub(r"\W", "", x["t"].lower())[:40]
        if k not in ai and x.get("d", "") >= cut:
            ai[k] = x
    AL = sorted(ai.values(), key=lambda x: x.get("d", ""), reverse=True)[:400]
    # 한국어 제목
    need = [x for x in AL if not x.get("tk")]
    for x, t in zip(need, ko([x["t"] for x in need])):
        x["tk"] = t
    yneed = [x for x in yt if not x.get("tk")]
    oldtk = {x["u"]: x.get("tk") for x in old.get("yt", [])}
    for x in yneed:
        if oldtk.get(x["u"]): x["tk"] = oldtk[x["u"]]
    yneed = [x for x in yt if not x.get("tk")]
    for x, t in zip(yneed, ko([x["t"] for x in yneed])):
        x["tk"] = t
    yt.sort(key=lambda x: x.get("d", ""), reverse=True)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"at": stamp, "ch": chs, "yt": yt, "ai": AL, "tech": TL, "mcap": mc_small, "mcap_at": old.get("mcap_at")}, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("saved yt", len(yt), "ai", len(AL), "tech", len(TL), "mcap", len(mc_small), "channels ok", sum(1 for c in chs if c["ok"]), "/", len(chs))


if __name__ == "__main__":
    main()
