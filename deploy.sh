#!/bin/sh
# 最简单部署：固定容器 infinite-rampage、固定镜像 infinite-rampage:local、固定端口 8088。
# 每次先删除旧容器和旧镜像，再重新构建并启动；不会复用旧层缓存以外的任何旧产物。
set -eu
cd "$(dirname "$0")"

if docker ps -a --format '{{.Names}}' | grep -qx 'infinite-rampage'; then
  echo "[deploy] remove old container infinite-rampage"
  docker rm -f infinite-rampage
fi

if docker image inspect infinite-rampage:local >/dev/null 2>&1; then
  echo "[deploy] remove old image infinite-rampage:local"
  docker rmi -f infinite-rampage:local
fi

echo "[deploy] build infinite-rampage:local"
docker build -t infinite-rampage:local .

echo "[deploy] run infinite-rampage on port 8088"
docker run -d --name infinite-rampage -p 8088:80 --restart unless-stopped infinite-rampage:local

echo "[deploy] done: http://localhost:8088"
