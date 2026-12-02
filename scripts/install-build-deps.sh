#!/bin/sh
set -eu
# npm can silently skip platform-specific optional native modules.
# Keep package-lock.json and the locked versions intact.
check() { node --input-type=module -e "await import('rolldown'); await import('vite')"; }
if npm ci --include=optional && check; then
  exit 0
fi
echo 'Native build dependency check failed; retrying clean locked installation once.' >&2
npm ci --include=optional --prefer-online --fetch-retries=4
check
