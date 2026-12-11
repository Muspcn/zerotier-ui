#!/bin/bash
#
# 目标主机上的一键安装/替换脚本。
# 用法：
#   tar xzf zerotier-ui-<version>.tar.gz -C /
#   bash /opt/key-networks/ztncui/install.sh
#
# 会依次执行 before-install / after-install 钩子（若在包内提供），
# 完成用户创建、账号迁移、TLS 证书生成与 systemd 服务启动。
set -e

APP_DIR=/opt/key-networks/ztncui

echo "==> before-install"
if [ -f "$APP_DIR/hooks/before-install.sh" ]; then
  bash "$APP_DIR/hooks/before-install.sh"
fi

echo "==> after-install"
if [ -f "$APP_DIR/hooks/after-install.sh" ]; then
  bash "$APP_DIR/hooks/after-install.sh"
fi

echo "==> done. ztncui (zerotier-ui) should be running."
echo "    systemctl status ztncui"
echo "    http://<host>:<HTTP_PORT>"
