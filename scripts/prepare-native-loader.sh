#!/bin/sh
set -eu
# Reuse the byte-verified official Babylon 8.0.0 loader from III, not a runtime CDN.
out=${1:?absolute output directory required}
case "$out" in /*) ;; *) echo 'Output must be absolute' >&2; exit 1;; esac
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
mkdir -p "$out"
cd "$tmp"
npm pack babylonjs-loaders@8.0.0 --ignore-scripts --json > pack.json
node -e 'const p=require("./pack.json")[0];if(p.name!=="babylonjs-loaders"||p.version!=="8.0.0"||p.integrity!=="sha512-LL4vRbuvZzYuflW+Zm6WI+0bxfaGX1lwNZ8JJ2+CYWTaiWmN7LxQII+geVG8kB8jCoIX9ptVI1FJ06xSqzcPpw==")throw Error("unexpected loader identity")'
tar -xzf babylonjs-loaders-8.0.0.tgz package/babylonjs.loaders.min.js package/package.json
node -e 'const p=require("./package/package.json");if(p.name!=="babylonjs-loaders"||p.version!=="8.0.0")throw Error("wrong loader")'
echo '02a6782cf71693218165ae87b114697a74b9cb081c8123e3fcc310e159598d6c  package/babylonjs.loaders.min.js' | sha256sum -c -
cp package/babylonjs.loaders.min.js "$out/"
