# 📡 SOD 닮은 채널 자료 만드는 법
1. `python3 chlist.py <채널ID> <최대개수> lists/<키>.tsv` — 채널 /videos 화면과 같은 방식으로 영상 id·제목·"N개월 전" 모으기 (chans.tsv 목록, 삼프로TV는 4000)
2. `python3 build_peer.py` — 제목에서 회사 찾기(dict-ext.json 227곳, 출연자 소속은 뺌) + 날짜 추정 + 제목 말투 → econ/news/peer.json
3. 주가 채점은 GitHub Actions econ-news(매시 :23)의 `econ/tools/peer_px.py`가 6시간마다 → econ/news/peer-px.json
- 영상 페이지·자막은 유튜브가 서버 접속을 막아(google.com/sorry) 못 읽음. 제목만 사용. SOD는 자막까지 읽은 sod.json 그대로.
- 경로: build_peer.py 안 /home/user/... 경로는 실행 위치에 맞게 바꿔 쓰기.
