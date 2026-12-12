#!/bin/sh
# dev-only helper: serve this repo over http://127.0.0.1 (Chrome refuses file://
# module imports) and run each probe page in headless Chrome, reporting its
# PASS/FAIL console lines and any console errors.
# Usage: sh dev/run-probes.sh dev/self-check.html dev/_app-probe.html
CH=$(command -v google-chrome || command -v chromium || command -v chrome)
if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
    CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
fi
[ -n "$CH" ] || { echo "no chrome binary found"; exit 1; }

PORT=${PORT:-8765}
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null' EXIT INT TERM
sleep 1

for f in "$@"; do
    tmp=$(mktemp)
    "$CH" --headless=new --disable-gpu --no-sandbox --virtual-time-budget=20000 \
        --enable-logging=stderr --v=0 "http://127.0.0.1:$PORT/$f" >"$tmp" 2>&1
    console=$(grep -a 'CONSOLE' "$tmp")
    echo "== $f"
    echo "   PASS=$(printf '%s\n' "$console" | grep -ac 'PASS ') FAIL=$(printf '%s\n' "$console" | grep -ac 'FAIL ')"
    printf '%s\n' "$console" | grep -a 'FAIL ' | sed 's/^/   /'
    printf '%s\n' "$console" | grep -aiE 'uncaught|TypeError|SyntaxError|ReferenceError|blocked by CORS' | sed 's/^/   /'
    rm -f "$tmp"
done
