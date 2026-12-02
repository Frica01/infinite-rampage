#!/bin/sh
# Build before stopping service; preserve old container until HTTP verification.
set -eu
cd "$(dirname "$0")"
image=infinite-rampage:local
name=infinite-rampage
backup=infinite-rampage-rollback
if docker container inspect "$backup" >/dev/null 2>&1; then
  echo "Existing rollback container: $backup. Inspect it before another deployment." >&2
  exit 1
fi
docker build -t "$image" .
old=0
running=0
created=0
rollback() {
  rc=$?
  trap - EXIT
  if [ "$rc" -ne 0 ]; then
    if [ "$created" -eq 1 ]; then docker rm -f "$name" || true; fi
    if [ "$old" -eq 1 ]; then
      docker rename "$backup" "$name" || true
      if [ "$running" -eq 1 ]; then docker start "$name" || true; fi
    fi
    echo "[deploy] failed; inspect container and rollback status" >&2
  fi
  exit "$rc"
}
trap rollback EXIT
if docker container inspect "$name" >/dev/null 2>&1; then
  if [ "$(docker inspect -f '{{.State.Running}}' "$name")" = true ]; then running=1; fi
  docker rename "$name" "$backup"
  old=1
  if [ "$running" -eq 1 ]; then docker stop "$backup"; fi
fi
docker create --name "$name" -p 8088:80 --restart unless-stopped "$image"
created=1
docker start "$name"
i=0
until [ "$(docker inspect -f '{{.State.Health.Status}}' "$name")" = healthy ] && docker exec "$name" wget -q -O /dev/null http://127.0.0.1/; do
  i=$((i+1))
  if [ "$i" -ge 30 ]; then docker logs --tail 40 "$name"; exit 1; fi
  sleep 1
done
# The previous image ID may become untagged. Record it before removing the stopped backup.
if [ "$old" -eq 1 ]; then
  previous_image=$(docker inspect -f '{{.Image}}' "$backup")
  echo "[deploy] previous image ID: $previous_image (keep it for manual rollback)"
  docker rm "$backup"
fi
trap - EXIT
echo "[deploy] healthy: http://localhost:8088"
