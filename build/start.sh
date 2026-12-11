#!/bin/sh
#
# ztncui.service 的 ExecStart 入口。
# 读取与 ztncui 完全一致的 .env 变量（HTTP_PORT / HTTPS_PORT / ZT_ADDR / ZT_TOKEN ...），
# 然后启动 zerotier-ui 生产服务器。
#
set -e

APP_DIR=/opt/key-networks/ztncui
ENV_FILE="$APP_DIR/.env"

# 与 ztncui 一致：从工作目录的 .env 读取环境变量
if [ -f "$ENV_FILE" ]; then
  set -a
  . "$ENV_FILE"
  set +a
fi

# 数据目录对齐 ztncui 的 etc/
export ZTUI_DATA_DIR="${ZTUI_DATA_DIR:-$APP_DIR/etc}"
export ZTUI_STATIC_DIR="${ZTUI_STATIC_DIR:-$APP_DIR/dist}"

cd "$APP_DIR"
exec "${NODE_BIN:-node}" "$APP_DIR/server/production.mjs"
