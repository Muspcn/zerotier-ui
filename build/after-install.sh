#!/bin/bash
#
# 安装后配置。与 ztncui 的 after-install.sh 语义一致：
#   1. 首次安装复制 default.passwd -> passwd（已存在则保留，argon2 账号直接可用）
#   2. 从旧 ztncui 迁移 passwd（若检测到旧安装）
#   3. 生成自签 TLS 证书
#   4. 写 .env（HTTP_PORT / ZT_ADDR / ZT_TOKEN）
#   5. 启动服务
#
ETC='/opt/key-networks/ztncui/etc'

if [ -f "$ETC/passwd" ]; then
  echo "passwd already exists, keeping existing accounts"
else
  echo "Copying default password file..."
  cp -pv "$ETC/default.passwd" "$ETC/passwd"
fi

# 从旧 ztncui 迁移账号（drop-in 替换的关键：保留原有 admin 密码）
OLD_ETC='/opt/key-networks/ztncui/etc.old'
if [ -f "$OLD_ETC/passwd" ] && [ ! -f "$ETC/passwd.migrated" ]; then
  echo "Migrating accounts from previous ztncui installation..."
  cp -pv "$OLD_ETC/passwd" "$ETC/passwd"
  touch "$ETC/passwd.migrated"
fi

if [ -f "$ETC/tls/privkey.pem" ] && [ -f "$ETC/tls/fullchain.pem" ]; then
  echo "TLS key and certificate already exist"
else
  echo "Generating new TLS key and self-signed certificate..."
  openssl req -x509 -sha256 -nodes -days 365 -newkey rsa:2048 \
    -keyout "$ETC/tls/privkey.pem" -out "$ETC/tls/fullchain.pem" \
    -subj "/C=XX/ST=YY/L=ZZ/O=Security/OU=SelfSigned/CN=example.com"
fi
chown -R ztncui.ztncui "$ETC"

# 写 .env（对齐 ztncui 的环境变量）
if [ ! -f /opt/key-networks/ztncui/.env ]; then
  HTTP_PORT="${HTTP_PORT:-3443}"
  ZT_PORT="${ZT_PORT:-9993}"
  TOKEN=""
  if [ -r /var/lib/zerotier-one/authtoken.secret ]; then
    TOKEN=$(cat /var/lib/zerotier-one/authtoken.secret)
  fi
  cat > /opt/key-networks/ztncui/.env <<EOF
HTTP_PORT=$HTTP_PORT
HTTP_ALL_INTERFACES=true
NODE_ENV=production
ZT_ADDR=localhost:$ZT_PORT
ZT_TOKEN=$TOKEN
EOF
  chmod 600 /opt/key-networks/ztncui/.env
  chown ztncui.ztncui /opt/key-networks/ztncui/.env
fi

chown -R ztncui.ztncui /opt/key-networks/ztncui
echo "Enabling and starting ztncui service (zerotier-ui)..."
systemctl daemon-reload
systemctl enable ztncui
systemctl restart ztncui
