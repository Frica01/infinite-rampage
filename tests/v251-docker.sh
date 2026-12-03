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
