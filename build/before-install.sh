#!/bin/bash
# 对齐 ztncui：创建 ztncui 系统用户并授予读取 authtoken.secret 的权限。
getent passwd ztncui || useradd --system --home-dir /opt/key-networks/ztncui --shell /bin/false ztncui
if [ $(getent group zerotier-one) ]; then
  echo "Adding user ztncui to group zerotier-one..."
  usermod -a -G zerotier-one ztncui
  chmod g+r /var/lib/zerotier-one/authtoken.secret
else
  echo "zerotier-one group not found; ztncui can still use ZT_TOKEN from .env"
fi
