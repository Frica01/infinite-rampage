#!/usr/bin/env bash
set -euo pipefail
build_deps(){ sh scripts/install-build-deps.sh; }
fonts(){ sudo apt-get update -qq; sudo apt-get install -y --no-install-recommends fonts-noto-cjk; fc-match -f '%{family}\n' 'sans-serif:lang=zh-cn' | grep -i 'Noto Sans CJK'; }
case "${1:-}" in
  logic)
    build_deps
    npm test
    ;;
  ui)
    build_deps
    node tests/v246-ui.cjs
    npm run build
    fonts
    npm run test:ui
    ;;
  audio)
    build_deps
    node tests/audio-alpha12.cjs
    node tests/v242-combat-audio.cjs
    node tests/beta3-music.cjs
    npm run build
    fonts
    node tests/scoped-feedback-browser.mjs audio
    ;;
  effects)
    build_deps
    npm run build
    fonts
    node tests/scoped-feedback-browser.mjs effects
    ;;
  render)
    build_deps
    npm run build
    fonts
    npm run test:ui
    ALLOW_SOFTWARE_WEBGL=1 npm run test:webgl
    ;;
  balance)
    build_deps
    npm run test:balance
    ;;
  docker)
    build_deps
    npm run build
    sh tests/v251-docker.sh
    ;;
  infra)
    node .github/ci/infra-test.cjs
    ;;
  *) echo 'Unknown SMART group' >&2; exit 2 ;;
esac
