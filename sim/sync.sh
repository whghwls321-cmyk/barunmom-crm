#!/usr/bin/env bash
# 시뮬레이션 기록(sim-data, 가지 crm-sim)을 GitHub에 저장 + 최신 실제 통계(sim/calib.json) 받아오기
cd "${GITHUB_WORKSPACE:-.}" || exit 0
git fetch -q origin main && git checkout -q origin/main -- sim/calib.json 2>/dev/null || true
cd sim-data || exit 0
git add -A && git -c user.name=crm-sim-bot -c user.email=crm-sim-bot@users.noreply.github.com commit -qm "시뮬레이션 기록 $(date +%m/%d\ %H:%M)" || exit 0
for i in 1 2 3; do git push -q origin crm-sim && exit 0; git pull -q --rebase origin crm-sim || true; sleep 5; done
