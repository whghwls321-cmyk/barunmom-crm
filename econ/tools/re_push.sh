#!/bin/bash
# 부동산 자료만 안전하게 올리기: 이 실행에서 바뀐 자료 파일만 최신 main 위에 덮어씀(남이 올린 다른 파일은 그대로).
# geo-cache.json(위치 사전)은 덮어쓰지 않고 합침(양쪽 것 다 남김).
MSG="${1:-부동산 경매 자료 자동 갱신}"
git config user.name econ-bot; git config user.email econ-bot@users.noreply.github.com
git rebase --abort >/dev/null 2>&1
T=$(mktemp -d)
CH=$(git status --porcelain -- econ/re | awk '{print $NF}' | grep '\.json$')
[ -z "$CH" ] && exit 0
for f in $CH; do cp "$f" "$T/$(basename "$f")"; done
for i in 1 2 3 4; do
  git fetch -q origin main && git reset -q --hard origin/main
  for f in $CH; do
    b=$(basename "$f")
    if [ "$b" = "geo-cache.json" ] && [ -f "$f" ]; then
      python3 - "$f" "$T/$b" <<'PY'
import json, sys
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
for k, v in b.items():
    if v or k not in a: a[k] = v
json.dump(a, open(sys.argv[1], "w"), ensure_ascii=False, separators=(",", ":"))
PY
    else
      cp "$T/$b" "$f"
    fi
  done
  git add econ/re
  git diff --cached --quiet && exit 0
  git commit -qm "$MSG" && git push -q origin HEAD:main && exit 0
  sleep $((i*3))
done
