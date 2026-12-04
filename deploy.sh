#!/bin/sh
set -eu
cd "$(dirname "$0")"

COMPOSE_FILE="compose.yaml"

echo "正在停止并清理旧容器及镜像..."
docker compose -f "$COMPOSE_FILE" down --rmi all

echo "正在构建新镜像..."
docker compose -f "$COMPOSE_FILE" build

echo "正在启动服务..."
docker compose -f "$COMPOSE_FILE" up -d

echo "启动命令完成，请检查服务健康状态"
echo "https://rampage.frica01.cn"
