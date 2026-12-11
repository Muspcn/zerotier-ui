#!/bin/bash
# 对齐 ztncui：升级前确保用户与组权限存在。
getent passwd ztncui || useradd --system --home-dir /opt/key-networks/ztncui --shell /bin/false ztncui
if [ $(getent group zerotier-one) ]; then
  usermod -a -G zerotier-one ztncui
  chmod g+r /var/lib/zerotier-one/authtoken.secret
fi
