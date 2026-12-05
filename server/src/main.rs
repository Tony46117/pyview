//! PyView edge server.
//!
//! Rust owns the public HTTP surface: it serves the TypeScript bundle and
//! static assets, keeps the process fast, and reverse-proxies data calls to
//! the Python/yfinance service. Python stays responsible for market data and
//! API aggregation; the browser never talks to Yahoo directly.

use std::path::PathBuf;

use axum::{
    body::Body,
    extract::{Request, State},
    http::{header, HeaderMap, HeaderName, HeaderValue, StatusCode},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::{any, get},
    serve::ListenerExt,
    Router,
};
use tower_http::{
    compression::CompressionLayer,
    services::{ServeDir, ServeFile},
    trace::TraceLayer,
};
use tracing_subscriber::EnvFilter;

#[derive(Clone)]
struct AppState {
    data_url: String,
    client: reqwest::Client,
    stream_client: reqwest::Client,
}

fn hop_by_hop(name: &HeaderName) -> bool {
    matches!(
        name.as_str(),
        "connection"
            | "keep-alive"
            | "proxy-authenticate"
            | "proxy-authorization"
            | "te"
            | "trailer"
            | "transfer-encoding"
            | "upgrade"
            | "host"
            | "content-length"
            | "accept-encoding"
    )
}

// Anything that lets a client claim an identity or origin is dropped before
// the request reaches the data service. The browser has no business setting
// these on a same-origin API, and the Python service never needs credentials.
fn untrusted_request_header(name: &HeaderName) -> bool {
    matches!(
        name.as_str(),
        "cookie"
            | "authorization"
            | "forwarded"
            | "x-forwarded-for"
            | "x-forwarded-host"
            | "x-forwarded-proto"
            | "x-real-ip"
            | "cf-connecting-ip"
            | "cf-ray"
            | "true-client-ip"
            | "origin"
            | "referer"
    )
}

fn forwarded_headers(headers: &HeaderMap) -> HeaderMap {
    let mut out = HeaderMap::new();
    for (name, value) in headers.iter() {
        if hop_by_hop(name) || untrusted_request_header(name) {
            continue;
        }
        out.append(name.clone(), value.clone());
    }
    out
}

const CONTENT_SECURITY_POLICY: &str = "default-src 'self'; base-uri 'none'; \
object-src 'none'; frame-ancestors 'none'; form-action 'self'; \
img-src 'self' data: blob:; style-src 'self'; script-src 'self'; \
connect-src 'self'; font-src 'self'; manifest-src 'self'";

/// Every response, proxied or local, gets the same hardening headers so a
/// missing header cannot depend on which route answered the request.
async fn security_headers(request: Request, next: Next) -> Response {
    let mut response = next.run(request).await;
    let headers = response.headers_mut();
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(
        HeaderName::from_static("x-frame-options"),
        HeaderValue::from_static("DENY"),
    );
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("no-referrer"),
    );
    headers.insert(
        HeaderName::from_static("permissions-policy"),
        HeaderValue::from_static("camera=(), microphone=(), geolocation=(), payment=(), usb=()"),
    );
    headers.insert(
        HeaderName::from_static("cross-origin-opener-policy"),
        HeaderValue::from_static("same-origin"),
    );
    headers.insert(
        header::CONTENT_SECURITY_POLICY,
        HeaderValue::from_static(CONTENT_SECURITY_POLICY),
    );
    response
}

async fn proxy(State(state): State<AppState>, request: Request) -> Response {
    let (parts, body) = request.into_parts();
    let path = parts
        .uri
        .path_and_query()
        .map(|value| value.as_str())
        .unwrap_or("/");
    let url = format!("{}{}", state.data_url, path);

    let body = match axum::body::to_bytes(body, 2 * 1024 * 1024).await {
        Ok(bytes) => bytes,
        Err(error) => {
            return (
                StatusCode::BAD_REQUEST,
                format!("Could not read request body: {error}"),
            )
                .into_response()
        }
    };

    // SSE connections are intentionally long-lived; the normal API timeout
    // would otherwise tear the spot stream down every 20 seconds.
    let client = if parts.uri.path().starts_with("/api/stream") {
        &state.stream_client
    } else {
        &state.client
    };
    let mut outgoing = client.request(parts.method.clone(), &url);
    for (name, value) in forwarded_headers(&parts.headers).iter() {
        outgoing = outgoing.header(name, value);
    }

    let response = match outgoing.body(body).send().await {
        Ok(response) => response,
        Err(error) => {
            return (
                StatusCode::BAD_GATEWAY,
                axum::Json(serde_json::json!({
                    "error": format!("Python data service unavailable: {error}"),
                    "hint": "run ./run.sh so the Rust edge and the Python data service start together"
                })),
            )
                .into_response()
        }
    };

    let status = StatusCode::from_u16(response.status().as_u16()).unwrap_or(StatusCode::BAD_GATEWAY);
    let headers = response.headers().clone();
    // Stream the upstream body instead of buffering it. This keeps SSE spot
    // ticks and large history responses flowing without proxy-level latency.
    let body = Body::from_stream(response.bytes_stream());

    let mut out = Response::new(body);
    *out.status_mut() = status;
    for (name, value) in headers.iter() {
        if hop_by_hop(name) {
            continue;
        }
        out.headers_mut().append(name.clone(), value.clone());
    }
    out
}

// The browser can keep the big bundle and stylesheet for five minutes, so a
// reload over the ngrok tunnel only revalidates the small app shell. API
// responses keep the no-store header set by the Python service.
async fn response_headers(request: Request, next: Next) -> Response {
    let path = request.uri().path().to_string();
    let mut response = next.run(request).await;
    response.headers_mut().insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    if path.starts_with("/static/") {
        response.headers_mut().insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=300"),
        );
    } else if !path.starts_with("/api/") {
        response
            .headers_mut()
            .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));
    }
    response
}

async fn health(State(state): State<AppState>) -> impl IntoResponse {
    let data = state
        .client
        .get(format!("{}/api/meta", state.data_url))
        .send()
        .await
        .map(|response| response.status().is_success())
        .unwrap_or(false);
    axum::Json(serde_json::json!({
        "ok": true,
        "service": "pyview-rust-edge",
        "dataReady": data,
    }))
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let public_port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|value| value.parse().ok())
        .unwrap_or(5000);
    let data_url = std::env::var("PYVIEW_DATA_URL")
        .unwrap_or_else(|_| "http://127.0.0.1:5001".to_string());

    // The compile-time path only works when the binary runs where it was built;
    // a container mounts the project somewhere else, so PYVIEW_ROOT wins.
    let project = match std::env::var("PYVIEW_ROOT") {
        Ok(root) if !root.is_empty() => PathBuf::from(root),
        _ => PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .expect("server lives inside the project")
            .to_path_buf(),
    };
    let static_root = project.join("static");
    let index = static_root.join("index.html");
    if !index.exists() {
        panic!("missing {}", index.display());
    }

    let state = AppState {
        data_url: data_url.clone(),
        client: reqwest::Client::builder()
            .connect_timeout(std::time::Duration::from_secs(5))
            .timeout(std::time::Duration::from_secs(20))
            .build()
            .expect("HTTP client"),
        stream_client: reqwest::Client::builder()
            .connect_timeout(std::time::Duration::from_secs(5))
            .timeout(std::time::Duration::from_secs(3600))
            .build()
            .expect("stream HTTP client"),
    };

    let app = Router::new()
        .route("/health", get(health))
        .route("/api", any(proxy))
        .route("/api/{*path}", any(proxy))
        .nest_service("/static", ServeDir::new(&static_root))
        .fallback_service(ServeFile::new(index))
        .layer(CompressionLayer::new())
        .layer(middleware::from_fn(response_headers))
        .layer(TraceLayer::new_for_http())
        .layer(middleware::from_fn(security_headers))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(("0.0.0.0", public_port))
        .await
        .unwrap_or_else(|error| panic!("port {public_port}: {error}"));
    // Small JSON and SSE frames should leave immediately instead of waiting
    // for Nagle's algorithm to coalesce them.
    let listener = listener.tap_io(|stream| {
        let _ = stream.set_nodelay(true);
    });
    tracing::info!("PyView edge on http://0.0.0.0:{public_port} -> {data_url}");
    axum::serve(listener, app).await.expect("server");
}
