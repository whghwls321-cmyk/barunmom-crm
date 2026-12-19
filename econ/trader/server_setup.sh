#!/bin/bash
# 경제 프로그램 주문 프로그램을 24시간 서버(오라클 무료 서버, Ubuntu)에 설치
# 사용: sudo bash server_setup.sh <커밋해시>
# - 키움 열쇠(config.json)는 이 스크립트가 만들지 않아요: 맥북의 ~/.barunmom-trader/config.json 을 서버 /home/bm/.barunmom-trader/ 로 복사
# - 연습 모드 그대로. 실전 전환은 화면 버튼으로 대표만.
set -e
REV="${1:-main}"
id bm >/dev/null 2>&1 || useradd -m -s /bin/bash bm
apt-get update -y >/dev/null && apt-get install -y python3 curl >/dev/null
mkdir -p /opt/barunmom /home/bm/.barunmom-trader && chown -R bm:bm /home/bm/.barunmom-trader && chmod 700 /home/bm/.barunmom-trader
curl -fsSL "https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/$REV/econ/trader/barunmom_trader.py" -o /opt/barunmom/barunmom_trader.py
python3 -m py_compile /opt/barunmom/barunmom_trader.py
# 접속 열쇠(브라우저 ↔ 서버). 처음 한 번만 만들고 그대로 씀
[ -f /etc/barunmom.env ] || { echo "BARUNMOM_TOKEN=$(head -c 24 /dev/urandom | base64 | tr -d '/+=')" > /etc/barunmom.env; chmod 600 /etc/barunmom.env; }
cat > /etc/systemd/system/barunmom.service <<UNIT
[Unit]
Description=economy trader
After=network-online.target
[Service]
User=bm
Environment=TZ=Asia/Seoul
Environment=BARUNMOM_LIVE=YES
EnvironmentFile=/etc/barunmom.env
WorkingDirectory=/opt/barunmom
ExecStart=/usr/bin/python3 /opt/barunmom/barunmom_trader.py serve
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
UNIT
# HTTPS (github.io 화면이 부르려면 https 필요): Caddy + sslip.io 주소로 무료 인증서 자동
IP=$(curl -fsS https://api.ipify.org || curl -fsS https://ifconfig.me)
HOST="$(echo "$IP" | tr . -).sslip.io"
if ! command -v caddy >/dev/null; then
  ARCH=$(dpkg --print-architecture)
  curl -fsSL "https://caddyserver.com/api/download?os=linux&arch=$ARCH" -o /usr/local/bin/caddy && chmod +x /usr/local/bin/caddy
fi
mkdir -p /etc/caddy
cat > /etc/caddy/Caddyfile <<CF
$HOST {
  reverse_proxy 127.0.0.1:8787
}
CF
cat > /etc/systemd/system/caddy.service <<UNIT
[Unit]
Description=caddy
After=network-online.target
[Service]
ExecStart=/usr/local/bin/caddy run --config /etc/caddy/Caddyfile
Restart=always
Environment=HOME=/root
[Install]
WantedBy=multi-user.target
UNIT
# 오라클 Ubuntu 기본 방화벽: 80·443 열기
iptables -C INPUT -p tcp --dport 80 -j ACCEPT 2>/dev/null || iptables -I INPUT 6 -p tcp --dport 80 -j ACCEPT
iptables -C INPUT -p tcp --dport 443 -j ACCEPT 2>/dev/null || iptables -I INPUT 6 -p tcp --dport 443 -j ACCEPT
command -v netfilter-persistent >/dev/null && netfilter-persistent save >/dev/null 2>&1 || true
systemctl daemon-reload
systemctl enable --now barunmom caddy
systemctl restart barunmom caddy
echo "SERVER_IP=$IP"
echo "SERVER_URL=https://$HOST"
echo "토큰은 /etc/barunmom.env 에 있어요 (화면에 한 번 넣으면 됨)"
