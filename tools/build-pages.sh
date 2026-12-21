#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for check in check-map check-buildings qa check-site-view check-field check-conversation-app \
  check-continuous check-playback check-feedback check-tts \
  check-en-conversation check-en-field check-en-app check-en-speech check-en-mic \
  check-vincent-words check-vincent check-en-asr; do
  echo "Running $check"
  node "tools/$check.mjs"
done
