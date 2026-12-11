#!/bin/sh
#
# zerotier-ui 构建脚本（对齐 ztncui 的 build/build.sh 结构）。
#
# 产物：Release/zerotier-ui-<version>.tar.gz
#   解压到 / 后即为与 ztncui 相同的目录布局：
#     /opt/key-networks/ztncui/   程序 + etc/passwd + etc/tls
#     /lib/systemd/system/ztncui.service
#
# 与 ztncui 的差异：
#   - 不需要 pkg 单文件与 argon2 原生编译（argon2 用 hash-wasm 纯 WASM 验证）
#   - 前端预构建为静态文件，运行时用 Node 直接启动 server/production.mjs
#   - 依赖更少、跨平台构建更简单
#
set -e

THISDIR=`pwd`
if [ `basename "$THISDIR"` != 'build' ]; then
  echo "Execute `basename $0` from the build directory"
  exit 1
fi

BASE_DIR=`dirname "$THISDIR"`
SRC_DIR=$BASE_DIR
BUILD_DIR=$BASE_DIR/build
PKG_DIR=$BASE_DIR/Release
STAGING_DIR=$BASE_DIR/Staging

NAME='zerotier-ui'
VERSION=`grep '"version"' "$SRC_DIR/package.json" | head -1 | cut -f4 -d'"'`

NODE_BIN=${NODE_BIN:-node}
NPM_BIN=${NPM_BIN:-npm}

echo "Building $NAME v$VERSION"
echo "  SRC_DIR:     $SRC_DIR"
echo "  STAGING_DIR: $STAGING_DIR"
echo "  PKG_DIR:     $PKG_DIR"

# ---- 清理并重建 staging ----
rm -fr "$STAGING_DIR" && mkdir -p "$STAGING_DIR"
rm -fr "$PKG_DIR" && mkdir -p "$PKG_DIR"

APP_DIR="$STAGING_DIR/opt/key-networks/ztncui"
SYSTEMD_DIR="$STAGING_DIR/lib/systemd/system"
mkdir -p "$APP_DIR/etc/tls" "$APP_DIR/server" "$APP_DIR/dist" "$SYSTEMD_DIR"

# ---- 安装根依赖并构建前端 ----
cd "$SRC_DIR"
echo "==> installing dependencies"
$NPM_BIN install --omit=dev --no-audit --no-fund
$NPM_BIN install --no-audit --no-fund >/dev/null 2>&1 || true
echo "==> building frontend"
$NPM_BIN run build

# ---- 拷贝前端产物 ----
cp -r "$SRC_DIR/dist/." "$APP_DIR/dist/"

# ---- 拷贝生产服务器及最小依赖 ----
cp "$SRC_DIR/server/production.mjs" "$APP_DIR/server/"
cp "$SRC_DIR/server/lib.mjs" "$APP_DIR/server/"
cp "$SRC_DIR/server/dotenv.mjs" "$APP_DIR/server/"
cp "$SRC_DIR/server/package.json" "$APP_DIR/server/"
echo "==> installing server runtime dependencies (hash-wasm)"
cd "$APP_DIR/server"
$NPM_BIN install --omit=dev --no-audit --no-fund

# ---- 拷贝 etc 配置与默认账号 ----
cp "$SRC_DIR/etc/default.passwd" "$APP_DIR/etc/default.passwd"
chmod 600 "$APP_DIR/etc/default.passwd"

# ---- systemd 服务（名称与 ztncui 完全一致，实现 drop-in 替换）----
cp "$BUILD_DIR/ztncui.service" "$SYSTEMD_DIR/ztncui.service"
cp "$BUILD_DIR/start.sh" "$APP_DIR/start.sh"
chmod 755 "$APP_DIR/start.sh"

# ---- 安装钩子与一键安装脚本 ----
mkdir -p "$APP_DIR/hooks"
for hook in before-install.sh after-install.sh before-upgrade.sh after-upgrade.sh before-remove.sh after-remove.sh; do
  cp "$BUILD_DIR/$hook" "$APP_DIR/hooks/$hook"
  chmod 755 "$APP_DIR/hooks/$hook"
done
cp "$BUILD_DIR/install.sh" "$APP_DIR/install.sh"
chmod 755 "$APP_DIR/install.sh"

# ---- 打包 ----
cd "$STAGING_DIR"
ARCHIVE="$PKG_DIR/$NAME-$VERSION.tar.gz"
tar czf "$ARCHIVE" .
echo ""
echo "Built: $ARCHIVE"
echo "Install on target host with:"
echo "  tar xzf $NAME-$VERSION.tar.gz -C /"
echo "  bash /opt/key-networks/ztncui/install.sh"
