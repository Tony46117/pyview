#!/usr/bin/env bash
# Start the Python data service, wait until it answers, then run the Rust edge
# server in the foreground so container signals reach it.
set -euo pipefail

DATA_PORT="${PYVIEW_DATA_PORT:-5001}"
export PYVIEW_ROOT="${PYVIEW_ROOT:-/app}"

PYVIEW_DATA_PORT="$DATA_PORT" python "$PYVIEW_ROOT/app.py" >/tmp/pyview-data.log 2>&1 &
DATA_PID=$!

ready() {
  python - "$DATA_PORT" <<'PY' >/dev/null 2>&1
import sys, urllib.request
urllib.request.urlopen(f"http://127.0.0.1:{sys.argv[1]}/api/meta", timeout=2)
PY
}

for _ in $(seq 1 120); do
  ready && break
  if ! kill -0 "$DATA_PID" 2>/dev/null; then
    echo "PyView data service exited; last log lines:" >&2
    tail -n 40 /tmp/pyview-data.log >&2 || true
    exit 1
  fi
  sleep 0.5
done

pyview-server &
SERVER_PID=$!

stop() {
  kill "$SERVER_PID" "$DATA_PID" 2>/dev/null || true
  wait "$SERVER_PID" "$DATA_PID" 2>/dev/null || true
}
trap stop INT TERM

# Exit with whichever process dies first so Docker can restart the container.
wait -n "$SERVER_PID" "$DATA_PID"
stop
