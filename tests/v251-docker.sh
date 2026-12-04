#!/bin/sh
set -eu
name=rampage-ci-release
docker build -t infinite-rampage:ci .
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" -p 127.0.0.1:18088:80 infinite-rampage:ci
i=0
until [ "$(docker inspect -f '{{.State.Health.Status}}' "$name")" = healthy ]; do
  i=$((i+1)); [ "$i" -lt 30 ] || { docker logs "$name"; exit 1; }; sleep 1
done
base=http://127.0.0.1:18088
curl --fail --silent "$base/healthz" | grep -qx ok
version=$(node -p "require('./package.json').version")
html=$(curl --fail --silent "$base/")
printf '%s\n' "$html" | grep -Fq "INFINITE RAMPAGE · V$version</div>" || { echo "Expected release V$version in served HTML" >&2; exit 1; }
for query in '?lanes=3' '?lanes=4' '?lanes=4&qa=1'; do
  legacy=$(curl -fsS "$base/$query")
  printf '%s\n' "$legacy" | grep -Fq "INFINITE RAMPAGE · V$version</div>"
  test "$legacy" = "$html" || { echo "Legacy URL does not serve the same four-lane HTML: $query" >&2; exit 1; }
done
if printf '%s\n' "$html" | grep -Fq 'id="laneSwitch"'; then
  echo 'Removed lane switch unexpectedly present' >&2; exit 1
fi
curl -fsSI "$base/" | tr -d '\r' | grep -qi '^cache-control: no-cache'
asset=$(curl -fsS "$base/" | grep -oE '(\./|/)?assets/[^"]+\.js' | head -1 | sed 's#^\./##;s#^/##')
test -n "$asset"
curl -fsSI "$base/$asset" | tr -d '\r' | grep -qi '^cache-control: public, max-age=31536000, immutable'
test "$(curl -s -o /dev/null -w '%{http_code}' "$base/assets/not-real.glb")" = 404
echo 'PASS: Docker image, Nginx health, release HTML, immutable hashed assets and missing asset 404'

# Test the real simple deploy.sh with an isolated copy of the Compose project.
# Only the fixture uses a small derivative image and a persistent test volume.
dir=$(mktemp -d)
instance=rampage-simple-ci-$$
image=$instance:local
volume=${instance}_keep
port=18089
if docker container inspect "$instance" >/dev/null 2>&1 ||
   docker image inspect "$image" >/dev/null 2>&1 ||
   docker volume inspect "$volume" >/dev/null 2>&1 ||
   docker network inspect "${instance}_default" >/dev/null 2>&1; then
  echo 'Unexpected isolated fixture name collision' >&2; exit 1
fi
cleanup_simple() {
  docker compose -p "$instance" -f "$dir/compose.yaml" down --rmi all >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
  rm -rf "$dir"
  docker rm -f "$name" >/dev/null 2>&1 || true
}
trap cleanup_simple EXIT
cp deploy.sh "$dir/deploy.sh"
# Keep the actual compose structure; replace project names/port only for isolation.
sed "s/infinite-rampage/$instance/g;s/8088:80/127.0.0.1:$port:80/" compose.yaml > "$dir/compose.yaml"
cat >> "$dir/compose.yaml" <<'YAML'
    volumes:
      - keep:/fixture
volumes:
  keep:
YAML
sh -n deploy.sh
unset COMPOSE_PROJECT_NAME
foreign_image=$(docker image inspect -f '{{.Id}}' infinite-rampage:ci)
fixture() {
  printf 'FROM infinite-rampage:ci\nLABEL org.frica.simple-fixture="%s"\n' "$1" > "$dir/Dockerfile"
}
healthy() {
  i=0
  until [ "$(docker inspect -f '{{.State.Health.Status}}' "$instance")" = healthy ] &&
    [ "$(curl -fsS --max-time 3 "http://127.0.0.1:$port/healthz")" = ok ]; do
    i=$((i+1)); [ "$i" -lt 30 ] || { docker logs "$instance"; exit 1; }; sleep 1
  done
  curl -fsS "http://127.0.0.1:$port/" | grep -Fq "INFINITE RAMPAGE · V$version</div>"
  test "$(docker inspect -f '{{.Image}}' "$instance")" = "$(docker image inspect -f '{{.Id}}' "$image")"
}
fixture first
sh "$dir/deploy.sh"
healthy
first=$(docker image inspect -f '{{.Id}}' "$image")
docker exec "$instance" sh -c 'printf preserved > /fixture/sentinel'
fixture second
sh "$dir/deploy.sh"
healthy
second=$(docker image inspect -f '{{.Id}}' "$image")
test "$first" != "$second"
if docker image inspect "$first" >/dev/null 2>&1; then
  echo "Previous dedicated Compose image remains: $first" >&2; exit 1
fi
test "$(docker exec "$instance" cat /fixture/sentinel)" = preserved
test "$(docker image inspect -f '{{.Id}}' infinite-rampage:ci)" = "$foreign_image"
test "$(docker inspect -f '{{.State.Running}}' "$name")" = true
test "$(curl -fsS "$base/healthz")" = ok
echo 'PASS: simple Compose first deploy/redeploy, old dedicated image removed, fixed tag, volume contents and unrelated service preserved'

# The accepted simple flow intentionally stops before building and does not roll back.
fixture bad-build
printf 'RUN exit 17\n' >> "$dir/Dockerfile"
if sh "$dir/deploy.sh"; then echo 'Expected build failure' >&2; exit 1; fi
if docker container inspect "$instance" >/dev/null 2>&1; then
  echo 'Unexpected service after failed build' >&2; exit 1
fi
docker volume inspect "$volume" >/dev/null
fixture recovered
sh "$dir/deploy.sh"
healthy
test "$(docker exec "$instance" cat /fixture/sentinel)" = preserved
test "$(curl -fsS "$base/healthz")" = ok
echo 'PASS: failed build exits nonzero without start/rollback; corrected rerun restores service and retained volume'
