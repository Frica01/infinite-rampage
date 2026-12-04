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

# Exercise deploy.sh itself against the actual built image in an isolated namespace.
# Refuse collisions; never call the production-name deploy script from CI.
dir=$(mktemp -d)
instance=rampage-deploy-ci-$$
port=18089
image=$instance:local
shared=$instance-shared:keep
foreign=$instance-foreign:keep
holder=$instance-holder
pin=$instance:rollback
volume=$instance-volume
# Existing service on 18089 will fail the new container start; it is never removed.
cleanup_deploy_test() {
  docker rm -f "$instance" "$instance-rollback" "$holder" >/dev/null 2>&1 || true
  docker image rm "$image" "$shared" "$foreign" "$pin" "$instance-holder:keep" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
  rm -rf "$dir"
  docker rm -f "$name" >/dev/null 2>&1 || true
}
for target in "$instance" "$instance-rollback" "$holder"; do
  if docker container inspect "$target" >/dev/null 2>&1; then echo "Test collision: $target" >&2; exit 1; fi
done
for target in "$image" "$shared" "$foreign" "$pin" "$instance-holder:keep"; do
  if docker image inspect "$target" >/dev/null 2>&1; then echo "Test image collision: $target" >&2; exit 1; fi
done
if docker volume inspect "$volume" >/dev/null 2>&1; then echo "Test volume collision: $volume" >&2; exit 1; fi
trap cleanup_deploy_test EXIT
# Only test the standard binding; public exposure is confined to the ephemeral runner.
sed "s/^name=infinite-rampage$/name=$instance/;s/^port=8088$/port=$port/" deploy.sh > "$dir/deploy.sh"
sh -n deploy.sh
sh -n "$dir/deploy.sh"
fixture() {
  printf 'FROM infinite-rampage:ci\nLABEL org.frica.deploy-fixture="%s"\n' "$1" > "$dir/Dockerfile"
}
# BuildKit provenance can change the OCI index ID even for cached identical content.
# Deterministic local fixture only; preserve the production build defaults.
export BUILDX_NO_DEFAULT_ATTESTATIONS=1
deploy_fixture() { DEPLOY_CHECK_HTTPS=0 sh "$dir/deploy.sh"; }
id() { docker image inspect -f '{{.Id}}' "$image"; }
assert_active() {
  test "$(docker container inspect -f '{{.Image}}' "$instance")" = "$1"
  test "$(id)" = "$1"
  test "$(docker container inspect -f '{{.State.Running}}' "$instance")" = true
  attempt=0
  until response=$(curl -fsS --max-time 3 "http://127.0.0.1:$port/healthz") && [ "$response" = ok ]; do
    attempt=$((attempt+1)); [ "$attempt" -lt 20 ] || exit 1; sleep 1
  done
  if docker container inspect "$instance-rollback" >/dev/null 2>&1; then echo 'Unexpected rollback container' >&2; exit 1; fi
}
fixture a
deploy_fixture
first=$(id)
assert_active "$first"
deploy_fixture
test "$(id)" = "$first" || { echo "Identical fixture produced different image IDs: $first / $(id)" >&2; exit 1; }
assert_active "$first"
fixture b
deploy_fixture
second=$(id)
test "$first" != "$second"
if docker image inspect "$first" >/dev/null 2>&1; then echo 'Previous untagged image leaked' >&2; docker image inspect -f '{{.Id}} {{json .RepoTags}} {{json .RepoDigests}}' "$first"; exit 1; fi
assert_active "$second"
if docker image inspect "$pin" >/dev/null 2>&1; then echo 'Unexpected temporary tag after ordinary deploy' >&2; exit 1; fi
echo 'PASS: first deploy, same-image redeploy, exact previous image removed after health'

# Other tags and a stopped container reference must prevent removal.
docker tag "$second" "$shared"
docker tag infinite-rampage:ci "$foreign"
docker volume create "$volume" >/dev/null
fixture c
deploy_fixture
third=$(id)
test "$(docker image inspect -f '{{.Id}}' "$shared")" = "$second"
docker create --name "$holder" -v "$volume:/fixture" "$third" >/dev/null
fixture d
deploy_fixture
fourth=$(id)
test "$(docker image inspect -f '{{.Id}}' "$pin")" = "$third"
test "$(docker container inspect -f '{{.Image}}' "$holder")" = "$third"
docker start "$holder" >/dev/null
n=0
until docker exec "$holder" wget -q -O /dev/null http://127.0.0.1/; do
  n=$((n+1)); [ "$n" -lt 15 ] || exit 1; sleep 1
done
docker stop "$holder" >/dev/null
docker volume inspect "$volume" >/dev/null
# A protected shared image must not silently overwrite the recovery tag on
# the next deploy. Explicitly hand off the holder image to its owner tag.
if deploy_fixture; then echo 'Expected existing recovery tag refusal' >&2; exit 1; fi
assert_active "$fourth"
docker tag "$pin" "$instance-holder:keep"
docker image rm --no-prune "$pin"
test "$(docker image inspect -f '{{.Id}}' "$instance-holder:keep")" = "$third"
test "$(docker image inspect -f '{{.Id}}' "$foreign")" = "$(docker image inspect -f '{{.Id}}' infinite-rampage:ci)"
assert_active "$fourth"
echo 'PASS: tagged image, stopped-container reference, unrelated image and volume preserved'

# Build failure must leave the exact running container and tag untouched.
running_id=$(docker container inspect -f '{{.Id}}' "$instance")
fixture bad-build
printf 'RUN exit 17\n' >> "$dir/Dockerfile"
if deploy_fixture; then echo 'Expected build failure' >&2; exit 1; fi
assert_active "$fourth"
test "$(docker container inspect -f '{{.Id}}' "$instance")" = "$running_id"
echo 'PASS: failed build does not stop or replace current service'

# A genuine unhealthy container must restore the old container and rolling tag.
fixture bad-health
printf 'HEALTHCHECK --interval=1s --timeout=1s --retries=1 CMD exit 1\n' >> "$dir/Dockerfile"
if deploy_fixture; then echo 'Expected health failure' >&2; exit 1; fi
assert_active "$fourth"
test "$(docker container inspect -f '{{.Id}}' "$instance")" = "$running_id"
docker image inspect "$fourth" >/dev/null
if docker image inspect "$pin" >/dev/null 2>&1; then echo 'Unexpected pin after successful rollback' >&2; exit 1; fi
echo 'PASS: unhealthy replacement rolls back exact container and stable tag'

# Public checks are opt-in. Stub ONLY the external URL in this isolated test:
# no request to the actual production domain. Real loopback curl still runs.
real_curl=$(command -v curl)
mkdir "$dir/bin"
cat > "$dir/bin/curl" <<'CURL'
#!/bin/sh
for arg do
  case "$arg" in
    https://rampage.frica01.cn/healthz) printf 'ok\n'; exit 0;;
    https://rampage.frica01.cn/)
      if [ "${FIXTURE_HTTPS_FAIL:-0}" = 1 ]; then printf 'wrong HTML\n'; exit 0; fi
      exec "$FIXTURE_REAL_CURL" -fsS "http://127.0.0.1:$FIXTURE_PORT/";;
  esac
done
exec "$FIXTURE_REAL_CURL" "$@"
CURL
chmod +x "$dir/bin/curl"
fixture bad-https
if PATH="$dir/bin:$PATH" FIXTURE_REAL_CURL="$real_curl" FIXTURE_PORT="$port" FIXTURE_HTTPS_FAIL=1 DEPLOY_CHECK_HTTPS=1 sh "$dir/deploy.sh"; then
  echo 'Expected public HTML mismatch' >&2; exit 1
fi
assert_active "$fourth"
test "$(docker container inspect -f '{{.Id}}' "$instance")" = "$running_id"
fixture good-https
PATH="$dir/bin:$PATH" FIXTURE_REAL_CURL="$real_curl" FIXTURE_PORT="$port" DEPLOY_CHECK_HTTPS=1 sh "$dir/deploy.sh"
fifth=$(id)
assert_active "$fifth"
test "$fifth" != "$fourth"
if docker image inspect "$fourth" >/dev/null 2>&1; then echo 'Previous image retained after verified HTTPS fixture' >&2; exit 1; fi
docker volume inspect "$volume" >/dev/null
docker container inspect "$holder" >/dev/null
if docker image inspect "$pin" >/dev/null 2>&1; then echo 'Unexpected pin after successful HTTPS fixture' >&2; exit 1; fi
echo 'PASS: HTTPS response mismatch rolls back; matching fixture allows cleanup (no live TLS test)'

# A nonstandard container must be preserved, not recreated without its volume.
docker rm -f "$instance" >/dev/null
docker run -d --name "$instance" -p "$port:80" -v "$volume:/fixture" "$fifth" >/dev/null
mounted_id=$(docker container inspect -f '{{.Id}}' "$instance")
fixture refused-custom
if deploy_fixture; then echo 'Expected custom mount refusal' >&2; exit 1; fi
test "$(docker container inspect -f '{{.Id}}' "$instance")" = "$mounted_id"
test "$(docker container inspect -f '{{.State.Running}}' "$instance")" = true
test "$(docker container inspect -f '{{len .Mounts}}' "$instance")" = 1
test "$(id)" = "$fifth"
docker volume inspect "$volume" >/dev/null
echo 'PASS: existing custom mounted service and stable tag untouched'
