#!/bin/sh
set -eu
# Rebuild the exact archived III assets; never write into the frozen research directory.
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
out=${1:-"$root/public/possibility-native-assets"}
case "$out" in /*) ;; *) echo 'Output must be absolute' >&2; exit 1;; esac
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
mkdir -p "$tmp/parent" "$out"
cp -a "$root/experiments/possibility-ii/." "$tmp/parent/"
cp "$root/experiments/possibility-iii/repair.py" "$root/experiments/possibility-iii/expected-assets.sha256" "$tmp/"
cd "$tmp"
python parent/build_hero.py
python repair.py
sha256sum -c expected-assets.sha256
cp taoist-rig-high.glb taoist-rig-low.glb "$out/"
