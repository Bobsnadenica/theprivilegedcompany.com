#!/bin/zsh
set -eu
cd "$(dirname "$0")"
site="http://127.0.0.1:5528/dev/judicial-radar/"
if curl --silent --fail --max-time 2 "${site}register.json" | python3 -c 'import json,sys; data=sys.stdin.read();sys.exit(0 if data and json.loads(data).get("preview") is True else 1)'; then
  open "$site"
else
  python3 -B editor.py snapshot >/dev/null
  (sleep 1; open "$site") &
  exec python3 -B editor.py preview
fi
