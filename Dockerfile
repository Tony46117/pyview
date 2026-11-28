# PyView in one image: the Rust edge server on :5000 proxies /api to the
# Python/yfinance data service on :5001, exactly like ./run.sh does locally.

# ---- stage 1: build the Rust edge server -------------------------------
FROM rust:1-slim-bookworm AS server

WORKDIR /src
COPY server/Cargo.toml server/Cargo.lock ./server/
# Cache the dependency build so source-only changes rebuild in seconds.
RUN mkdir -p server/src && echo 'fn main() {}' > server/src/main.rs \
 && cargo build --release --manifest-path server/Cargo.toml
COPY server/src ./server/src
RUN touch server/src/main.rs \
 && cargo build --release --manifest-path server/Cargo.toml

# ---- stage 2: runtime ---------------------------------------------------
FROM python:3.12-slim-bookworm

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PYVIEW_ROOT=/app \
    PORT=5000 \
    PYVIEW_DATA_PORT=5001 \
    PYVIEW_DATA_URL=http://127.0.0.1:5001

WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py deriv_feed.py run.sh README.md workspace.json ./
COPY static ./static
COPY --from=server /src/server/target/release/pyview-server /usr/local/bin/pyview-server
COPY docker/entrypoint.sh /usr/local/bin/pyview-entrypoint
RUN chmod +x /usr/local/bin/pyview-entrypoint && mkdir -p /app/data

EXPOSE 5000
VOLUME ["/app/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/health', timeout=4)"

ENTRYPOINT ["pyview-entrypoint"]
