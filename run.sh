#!/usr/bin/env bash
# Start the Rust edge server on :5000 and the Python/yfinance data service on
# :5001. The browser only ever talks to the Rust process.
set -euo pipefail
cd "$(dirname "$0")"

PUBLIC_PORT="${PORT:-5000}"
DATA_PORT="${PYVIEW_DATA_PORT:-5001}"
PYTHON="${PYTHON:-.venv/bin/python}"
DATA_PID=""

cleanup() {
  if [[ -n "$DATA_PID" ]] && kill -0 "$DATA_PID" 2>/dev/null; then
    kill "$DATA_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

if [[ ! -x "$PYTHON" ]]; then
  PYTHON="python3"
fi

if command -v npm >/dev/null 2>&1 && [[ -d node_modules ]]; then
  npm run build --silent >/dev/null
fi

if ! curl -fsS "http://127.0.0.1:${DATA_PORT}/api/meta" >/dev/null 2>&1; then
  echo "starting Python data service on :${DATA_PORT}"
  PYVIEW_DATA_PORT="$DATA_PORT" "$PYTHON" app.py >/tmp/pyview-data.log 2>&1 &
  DATA_PID=$!
  for _ in $(seq 1 80); do
    if curl -fsS "http://127.0.0.1:${DATA_PORT}/api/meta" >/dev/null 2>&1; then
      break
    fi
    sleep 0.25
  done
fi

if [[ ! -x server/target/release/pyview-server ]]; then
  echo "building Rust edge server"
  cargo build --release --manifest-path server/Cargo.toml
fi

echo "PyView: http://localhost:${PUBLIC_PORT}  (data service :${DATA_PORT})"
PORT="$PUBLIC_PORT" PYVIEW_DATA_URL="http://127.0.0.1:${DATA_PORT}" \
  ./server/target/release/pyview-server
