#!/bin/sh
# One rolling image tag. Keep the old container until health/HTTP succeeds.
set -eu
cd "$(dirname "$0")"
name=infinite-rampage
image=$name:local
backup=$name-rollback
port=8088
publish="$port:80"
public=https://rampage.frica01.cn
check_https=${DEPLOY_CHECK_HTTPS:-0}
case "$check_https" in 0|1) ;; *) echo 'DEPLOY_CHECK_HTTPS must be 0 or 1' >&2; exit 2;; esac
command -v docker >/dev/null
command -v curl >/dev/null
docker info >/dev/null
lock="${TMPDIR:-/tmp}/$name-deploy.lock"
if ! mkdir "$lock"; then
  echo "[deploy] lock exists: $lock; verify no deploy is active before removing it" >&2
  exit 1
fi
old_id=
old_image=
prior_tag=
new_image=
built=0
new_id=
renamed=0
running=0
committed=0
finish() {
  rc=$?
  trap - EXIT HUP INT TERM
  set +e
  if [ "$rc" -ne 0 ] && [ "$committed" -eq 0 ]; then
    failed=0
    if [ -n "$new_id" ]; then docker rm -f "$new_id" || failed=1; fi
    if [ "$renamed" -eq 1 ]; then
      docker rename "$old_id" "$name" || failed=1
      if [ "$running" -eq 1 ]; then docker start "$old_id" || failed=1; fi
    fi
    # Restore the previous stable tag even if a new image was already built.
    if [ "$built" -eq 1 ]; then
      restore=${prior_tag:-$old_image}
      if [ -n "$restore" ]; then docker tag "$restore" "$image" || failed=1; fi
    fi
    if [ "$failed" -eq 0 ]; then
      echo '[deploy] failed; previous service/tag restored where present' >&2
    else
      echo '[deploy] failed; rollback incomplete, inspect containers and image tag' >&2
    fi
  fi
  rmdir "$lock" || true
  exit "$rc"
}
trap finish EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
if docker container inspect "$backup" >/dev/null 2>&1; then
  echo "Existing rollback container: $backup. Inspect it before another deployment." >&2
  exit 1
fi
if docker container inspect "$name" >/dev/null 2>&1; then
  old_id=$(docker container inspect -f '{{.Id}}' "$name")
  old_image=$(docker container inspect -f '{{.Image}}' "$old_id")
  if [ "$(docker container inspect -f '{{.State.Running}}' "$old_id")" = true ]; then running=1; fi
  # This script recreates the standard stateless container. Never silently drop
  # custom mounts, compose networks or bind addresses.
  mounts=$(docker container inspect -f '{{len .Mounts}}' "$old_id")
  network=$(docker container inspect -f '{{.HostConfig.NetworkMode}}' "$old_id")
  ports=$(docker container inspect -f '{{json .HostConfig.PortBindings}}' "$old_id")
  if [ "$mounts" != 0 ] || { [ "$network" != default ] && [ "$network" != bridge ]; } ||
     { [ "$ports" != "{\"80/tcp\":[{\"HostIp\":\"\",\"HostPort\":\"$port\"}]}" ] &&
       [ "$ports" != "{\"80/tcp\":[{\"HostIp\":\"0.0.0.0\",\"HostPort\":\"$port\"}]}" ]; }; then
    echo '[deploy] nonstandard container (mounts/network/port); preserve it and use its original deployment method' >&2
    exit 1
  fi
fi
prior_tag=$(docker image inspect -f '{{.Id}}' "$image" 2>/dev/null || true)
# Build failure leaves the running container untouched.
docker build -t "$image" .
built=1
new_image=$(docker image inspect -f '{{.Id}}' "$image")
if [ -n "$old_id" ]; then
  docker rename "$old_id" "$backup"
  renamed=1
  if [ "$running" -eq 1 ]; then docker stop "$old_id"; fi
fi
new_id=$(docker create --name "$name" -p "$publish" --restart unless-stopped "$new_image")
docker start "$new_id"
# Compare real host HTTP with the just-started container; optional HTTPS uses
# normal certificate validation, never reaches production in default CI/local mode.
healthy() {
  [ "$(docker container inspect -f '{{.State.Health.Status}}' "$new_id")" = healthy ] || return 1
  expected=$(docker exec "$new_id" wget -q -O - http://127.0.0.1/) || return 1
  [ -n "$expected" ] || return 1
  local_html=$(curl -fsS --max-time 5 "http://127.0.0.1:$port/") || return 1
  [ "$local_html" = "$expected" ] || return 1
  local_health=$(curl -fsS --max-time 5 "http://127.0.0.1:$port/healthz") || return 1
  [ "$local_health" = ok ] || return 1
  if [ "$check_https" -eq 1 ]; then
    public_health=$(curl -fsS --max-time 5 "$public/healthz") || return 1
    [ "$public_health" = ok ] || return 1
    public_html=$(curl -fsS --max-time 5 "$public/") || return 1
    [ "$public_html" = "$expected" ] || return 1
  fi
}
i=0
until healthy; do
  i=$((i+1))
  if [ "$i" -ge 30 ]; then docker logs --tail 40 "$new_id" || true; exit 1; fi
  sleep 1
done
# The replacement is committed. Cleanup is best-effort, never a reason to
# take a verified healthy service offline. No force, no prune, no volume rm.
committed=1
if [ "$renamed" -eq 1 ]; then
  if docker rm "$old_id"; then
    if [ "$old_image" = "$new_image" ]; then
      echo '[deploy] image unchanged; keeping current image'
    elif refs=$(docker image inspect -f '{{len .RepoTags}} {{len .RepoDigests}}' "$old_image" 2>/dev/null) && [ "$refs" = '0 0' ]; then
      if docker image rm --no-prune "$old_image"; then
        echo "[deploy] removed previous untagged image: $old_image"
      else
        echo "[deploy] warning: previous image retained (in use or removal refused): $old_image" >&2
      fi
    else
      echo "[deploy] previous image has tags/digests or cannot be inspected; retained: $old_image"
    fi
  else
    echo "[deploy] warning: healthy replacement; rollback container retained: $backup" >&2
  fi
fi
echo "[deploy] healthy: http://localhost:$port"
if [ "$check_https" -eq 1 ]; then echo "[deploy] HTTPS verified: $public"; fi
