#!/bin/bash
# 对齐 ztncui：升级后确保 TLS 证书存在并重启服务，保留 passwd。
ETC='/opt/key-networks/ztncui/etc'
if [ ! -f "$ETC/tls/privkey.pem" ] || [ ! -f "$ETC/tls/fullchain.pem" ]; then
  mkdir -p "$ETC/tls"
  openssl req -x509 -sha256 -nodes -days 365 -newkey rsa:2048 \
    -keyout "$ETC/tls/privkey.pem" -out "$ETC/tls/fullchain.pem" \
    -subj "/C=XX/ST=YY/L=ZZ/O=Security/OU=SelfSigned/CN=example.com"
fi
chown -R ztncui.ztncui "$ETC"
chown -R ztncui.ztncui /opt/key-networks/ztncui
systemctl daemon-reload
systemctl try-restart ztncui
