#!/bin/bash
# 부동산 자료만 안전하게 올리기: 남이 먼저 올린 게 있어도 최신 main 위에 우리 자료 파일만 덮어써서 올림(충돌 없음)
MSG="${1:-부동산 경매 자료 자동 갱신}"
git config user.name econ-bot; git config user.email econ-bot@users.noreply.github.com
git rebase --abort >/dev/null 2>&1
T=$(mktemp -d); cp econ/re/*.json "$T"/ 2>/dev/null
for i in 1 2 3 4; do
  git fetch -q origin main && git reset -q --hard origin/main && cp "$T"/*.json econ/re/ && git add econ/re
  git diff --cached --quiet && exit 0
  git commit -qm "$MSG" && git push -q origin HEAD:main && exit 0
  sleep $((i*3))
done
