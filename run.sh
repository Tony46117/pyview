#!/usr/bin/env bash
# Start the Rust edge server on :5000, the Python/yfinance data service on
# :5001, and an ngrok tunnel to the public link in instaructions.txt.
set -euo pipefail
cd "$(dirname "$0")"

PUBLIC_PORT="${PORT:-5000}"
DATA_PORT="${PYVIEW_DATA_PORT:-5001}"
PYTHON="${PYTHON:-.venv/bin/python}"
DATA_PID=""
SERVER_PID=""
NGROK_PID=""
NGROK_URL=""
NGROK_LOG="${TMPDIR:-/tmp}/pyview-ngrok.log"
NGROK_CACHE=".ngrok-domain"
NGROK_DOMAIN="${NGROK_DOMAIN:-}"

if [[ ! -x "$PYTHON" ]]; then
  PYTHON="python3"
fi

if curl -fsS "http://127.0.0.1:${PUBLIC_PORT}/health" >/dev/null 2>&1; then
  echo "error: :${PUBLIC_PORT} is already serving PyView; stop it before running ./run.sh" >&2
  exit 1
fi

stop_ngrok() {
  if [[ -n "$NGROK_PID" ]]; then
    pkill -TERM -P "$NGROK_PID" 2>/dev/null || true
    kill "$NGROK_PID" 2>/dev/null || true
    wait "$NGROK_PID" 2>/dev/null || true
    NGROK_PID=""
  fi
}

cleanup() {
  stop_ngrok
  if [[ -n "$DATA_PID" ]] && kill -0 "$DATA_PID" 2>/dev/null; then
    kill "$DATA_PID" 2>/dev/null || true
  fi
  if [[ -n "$SERVER_PID" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

# Print the public URL of an ngrok tunnel forwarding to our port, if any.
tunnel_url() {
  local api_port body url
  for api_port in 4040 4041; do
    body="$(curl -fsS --max-time 1 "http://127.0.0.1:${api_port}/api/tunnels" 2>/dev/null || true)"
    [[ -z "$body" ]] && continue
    url="$(printf '%s' "$body" | "$PYTHON" -c '
import json, sys
try:
    tunnels = json.load(sys.stdin).get("tunnels", [])
except Exception:
    raise SystemExit(0)
for tunnel in tunnels:
    if str(tunnel.get("config", {}).get("addr", "")).rsplit(":", 1)[-1] == sys.argv[1]:
        print(tunnel.get("public_url", ""))
        break
' "$PUBLIC_PORT" 2>/dev/null || true)"
    if [[ -n "$url" ]]; then
      printf '%s\n' "$url"
      return 0
    fi
  done
}

# Any ngrok tunnel, even one pointing at a different port.
other_tunnel_url() {
  local api_port body url
  for api_port in 4040 4041; do
    body="$(curl -fsS --max-time 1 "http://127.0.0.1:${api_port}/api/tunnels" 2>/dev/null || true)"
    [[ -z "$body" ]] && continue
    url="$(printf '%s' "$body" | "$PYTHON" -c '
import json, sys
try:
    tunnels = json.load(sys.stdin).get("tunnels", [])
except Exception:
    raise SystemExit(0)
if tunnels:
    print(tunnels[0].get("public_url", ""))
' 2>/dev/null || true)"
    if [[ -n "$url" ]]; then
      printf '%s\n' "$url"
      return 0
    fi
  done
}

# Resolve the short link in instaructions.txt to the ngrok host and cache it,
# so a shorturl outage does not disable the tunnel on the next start.
resolve_domain() {
  [[ -n "$NGROK_DOMAIN" ]] && return

  local link link_host resolved
  link="$(grep -Eo 'https?://[^[:space:]]+' instaructions.txt 2>/dev/null | tail -n 1 | tr -d '\r' || true)"
  link_host="${link#*://}"
  link_host="${link_host%%/*}"

  if [[ -n "$link" && -f "$NGROK_CACHE" ]] && [[ "$(head -n 1 "$NGROK_CACHE")" == "$link" ]]; then
    NGROK_DOMAIN="$(sed -n '2p' "$NGROK_CACHE")"
  fi

  if [[ -z "$NGROK_DOMAIN" && -n "$link" ]]; then
    resolved="$(curl -fsSL -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' \
      --max-time 10 -o /dev/null -w '%{url_effective}' "$link" 2>/dev/null || true)"
    if [[ "$resolved" =~ ^https?://([^/]+) ]] && [[ "${BASH_REMATCH[1]}" != "$link_host" ]]; then
      NGROK_DOMAIN="${BASH_REMATCH[1]}"
      printf '%s\n%s\n' "$link" "$NGROK_DOMAIN" > "$NGROK_CACHE"
    fi
  fi

  if [[ -z "$NGROK_DOMAIN" && -f "$NGROK_CACHE" ]]; then
    NGROK_DOMAIN="$(sed -n '2p' "$NGROK_CACHE")"
  fi
}

start_ngrok() {
  [[ "${NGROK_DISABLE:-0}" == "1" ]] && return
  if ! command -v ngrok >/dev/null 2>&1 && [[ ! -x "$HOME/.config/ngrok/ngrok" ]]; then
    echo "ngrok not found; public forwarding is off"
    return
  fi

  resolve_domain
  if [[ -z "$NGROK_DOMAIN" ]]; then
    echo "could not resolve the public link in instaructions.txt; public forwarding is off"
    return
  fi

  local existing other
  existing="$(tunnel_url)"
  if [[ -n "$existing" ]]; then
    NGROK_URL="$existing"
    if [[ "$existing" != *"$NGROK_DOMAIN"* ]]; then
      echo "warning: existing ngrok tunnel is $existing, not https://$NGROK_DOMAIN"
    fi
    echo "public tunnel: $NGROK_URL (already running)"
    return
  fi

  other="$(other_tunnel_url)"
  if [[ -n "$other" ]]; then
    echo "warning: another ngrok tunnel is already running ($other); stop it to forward :$PUBLIC_PORT" >&2
    return
  fi

  local ngrok_bin
  if [[ -x "$HOME/.config/ngrok/ngrok" ]] && ! head -c 2 "$HOME/.config/ngrok/ngrok" | grep -q '^#!'; then
    ngrok_bin="$HOME/.config/ngrok/ngrok"
  else
    ngrok_bin="$(command -v ngrok)"
  fi

  echo "starting ngrok: https://$NGROK_DOMAIN -> :$PUBLIC_PORT"
  "$ngrok_bin" http "$PUBLIC_PORT" --url="https://$NGROK_DOMAIN" --inspect=false \
    --log=stdout --log-format=logfmt --log-level=info >"$NGROK_LOG" 2>&1 &
  NGROK_PID=$!

  local i
  for i in $(seq 1 60); do
    NGROK_URL="$(tunnel_url)"
    if [[ -n "$NGROK_URL" ]]; then
      echo "public tunnel: $NGROK_URL"
      return
    fi
    if ! kill -0 "$NGROK_PID" 2>/dev/null; then
      break
    fi
    sleep 0.5
  done

  echo "warning: ngrok did not start; last log lines:" >&2
  tail -n 8 "$NGROK_LOG" >&2 || true
  stop_ngrok
  NGROK_URL=""
}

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

if [[ ! -x server/target/release/pyview-server ]] \
  || [[ server/src/main.rs -nt server/target/release/pyview-server ]] \
  || [[ server/Cargo.toml -nt server/target/release/pyview-server ]]; then
  echo "building Rust edge server"
  cargo build --release --manifest-path server/Cargo.toml
fi

PORT="$PUBLIC_PORT" PYVIEW_DATA_URL="http://127.0.0.1:${DATA_PORT}" \
  ./server/target/release/pyview-server &
SERVER_PID=$!
for _ in $(seq 1 80); do
  if curl -fsS "http://127.0.0.1:${PUBLIC_PORT}/health" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "PyView edge server exited" >&2
    exit 1
  fi
  sleep 0.25
done

start_ngrok

echo "PyView: http://localhost:${PUBLIC_PORT}  (data service :${DATA_PORT})"
if [[ -n "$NGROK_URL" ]]; then
  echo "Public: $NGROK_URL"
fi

wait "$SERVER_PID" || true
