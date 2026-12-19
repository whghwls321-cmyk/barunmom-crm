#!/bin/bash
# GitHub에서 연습 매매 기록을 trader-data 가지에 저장 (1분봉 bars·log는 빼고)
cd "$BARUNMOM_HOME" || exit 0
git add -A perf.json paper.json screeners.json rules.json journal.jsonl math.json state.json mkt.json mktc.json 2>/dev/null
git diff --cached --quiet && exit 0
git -c user.name="econ-bot" -c user.email="econ-bot@users.noreply.github.com" commit -q -m "연습 매매 기록 $(TZ=Asia/Seoul date '+%m/%d %H:%M')"
for i in 1 2 3; do git push -q origin HEAD:trader-data && exit 0; sleep $((i*5)); done
exit 0
