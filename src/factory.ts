// Factory panel: rotating Natural Earth dot globe + ForexFactory calendar.
// The dot cloud is generated once by the Python data service from the same
// Natural Earth cache used by Desktop/mt5/factory.py, then streamed as a small
// binary blob so the browser never parses a 1.6MB GeoJSON on every open.

type FactoryEvent = {
  dt: string;
  timestamp: number;
  currency: string;
  country: string;
  lat: number | null;
  lon: number | null;
  impact: string;
  title: string;
  forecast: string;
  previous: string;
  minutesUntil: number;
};

type Globe = {
  lat: Float32Array;
  lon: Float32Array;
  ccy: Int8Array;
  count: number;
  // Pre-projected unit-sphere vectors. Rotating a point is then just a few
  // multiplications per frame instead of three trigonometric calls per dot.
  ux: Float32Array;
  uy: Float32Array;
  uz: Float32Array;
};

const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP', 'CHF', 'JPY', 'CNY', 'AUD', 'NZD'];

const CURRENCY_COLORS: Record<string, string> = {
  USD: '#ff5c5c',
  CAD: '#ff8a65',
  EUR: '#5b8dff',
  GBP: '#ffb74d',
  CHF: '#ff6b9d',
  JPY: '#b388ff',
  CNY: '#ff5252',
  AUD: '#4dd0e1',
  NZD: '#64b5f6',
};

const RAD = Math.PI / 180;

function impactRank(impact: string) {
  const value = String(impact || '').toLowerCase();
  if (value === 'high') return 3;
  if (value === 'medium') return 2;
  if (value === 'low') return 1;
  return 0;
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function timeLabel(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function countdownLabel(timestamp: number) {
  const minutes = Math.round((timestamp - Date.now()) / 60000);
  if (minutes <= 0) return 'released';
  if (minutes < 60) return `in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${hours}h ${pad(minutes % 60)}m`;
  return `in ${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export function initFactory() {
  const modal = document.getElementById('factory-modal') as HTMLElement | null;
  if (!modal) return;
  const openButton = document.getElementById('open-factory');
  const closeButton = document.getElementById('close-factory');
  const canvas = document.getElementById('factory-globe') as HTMLCanvasElement | null;
  const newsList = document.getElementById('factory-news');
  const countLabel = document.getElementById('factory-count');
  const sourceLabel = document.getElementById('factory-source');
  const clockLabel = document.getElementById('factory-clock');
  const ticker = document.getElementById('factory-ticker-track');
  const tip = document.getElementById('factory-globe-tip') as HTMLElement | null;
  if (!canvas || !newsList || !ticker) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let events: FactoryEvent[] = [];
  let globe: Globe | null = null;
  let open = false;
  let frame = 0;
  let loadedAt = 0;
  let globePromise: Promise<void> | null = null;
  let width = 1;
  let height = 1;
  let dpr = 1;
  let markerHits: Array<{ x: number; y: number; event: FactoryEvent }> = [];
  let lastFrame = 0;
  // Per-dot impact bucket, rebuilt only when the news feed changes.
  let dotCategory = new Int8Array(0);

  const view = {
    yaw: -0.72,
    pitch: 0.3,
    zoom: 1,
    vx: 0,
    vy: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  };

  const byCurrency = new Map<string, FactoryEvent>();
  const buckets: number[][] = [[], [], [], [], []];
  let bucketColor = ['rgba(68, 118, 172, 0.52)', '#93a2b8', '#ffb74d', '#ff5c5c', '#ff2e2e'];
  let bucketSize = [1.15, 1.3, 1.8, 2.2, 2.5];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(200, Math.floor(rect.width));
    height = Math.max(200, Math.floor(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  async function loadGlobe() {
    if (globe || globePromise) return globePromise;
    globePromise = (async () => {
      try {
        const meta = await fetch('/static/data/globe.json', { cache: 'force-cache' }).then((r) => r.json());
        const buffer = await fetch('/static/data/globe.bin', { cache: 'force-cache' }).then((r) => r.arrayBuffer());
        const count = Number(meta.count) || 0;
        const lat = new Float32Array(count);
        const lon = new Float32Array(count);
        const ccy = new Int8Array(count);
        const ux = new Float32Array(count);
        const uy = new Float32Array(count);
        const uz = new Float32Array(count);
        const viewData = new DataView(buffer);
        for (let i = 0; i < count; i++) {
          const offset = i * 9;
          const latitude = viewData.getFloat32(offset, true);
          const longitude = viewData.getFloat32(offset + 4, true);
          lat[i] = latitude;
          lon[i] = longitude;
          ccy[i] = viewData.getInt8(offset + 8);
          const la = latitude * RAD;
          const lo = longitude * RAD;
          const cosLa = Math.cos(la);
          ux[i] = cosLa * Math.sin(lo);
          uy[i] = Math.sin(la);
          uz[i] = cosLa * Math.cos(lo);
        }
        globe = { lat, lon, ccy, count, ux, uy, uz };
        // Events may have arrived before the dot cloud finished loading.
        rebuildCurrencyIndex();
      } catch {
        globe = null;
      }
    })();
    return globePromise;
  }

  function rebuildCurrencyIndex() {
    byCurrency.clear();
    for (const event of events) {
      if (event.lat == null || event.lon == null) continue;
      const current = byCurrency.get(event.currency);
      if (!current || impactRank(event.impact) > impactRank(current.impact)) {
        byCurrency.set(event.currency, event);
      }
    }
    // Classify every dot once here, so the draw loop only reads a typed array.
    const count = globe?.count || 0;
    if (dotCategory.length !== count) dotCategory = new Int8Array(count);
    else dotCategory.fill(0);
    if (!globe) return;
    const { ccy } = globe;
    for (let i = 0; i < count; i++) {
      const index = ccy[i];
      if (index < 0) continue;
      const event = byCurrency.get(CURRENCIES[index]);
      if (event) dotCategory[i] = Math.max(1, impactRank(event.impact));
    }
  }

  function impactClass(impact: string) {
    const value = String(impact || '').toLowerCase();
    return value === 'high' ? 'high' : value === 'medium' ? 'medium' : 'low';
  }

  function renderNews() {
    rebuildCurrencyIndex();
    if (countLabel) countLabel.textContent = `${events.length} events`;
    newsList.innerHTML = '';
    if (!events.length) {
      const empty = document.createElement('div');
      empty.className = 'factory-empty';
      empty.textContent = 'No upcoming events in the feed right now. The globe still shows live country data.';
      newsList.appendChild(empty);
      return;
    }
    let currentDay = '';
    for (const event of events.slice(0, 60)) {
      const date = new Date(event.timestamp);
      const day = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      if (day !== currentDay) {
        currentDay = day;
        const heading = document.createElement('div');
        heading.className = 'factory-day';
        heading.textContent = day;
        newsList.appendChild(heading);
      }
      const row = document.createElement('div');
      row.className = `factory-event ${impactClass(event.impact)}`;
      const time = document.createElement('div');
      time.className = 'factory-event-time';
      time.textContent = timeLabel(event.timestamp);
      const currency = document.createElement('div');
      currency.className = 'factory-event-ccy';
      currency.textContent = event.currency || '—';
      const body = document.createElement('div');
      body.className = 'factory-event-body';
      const title = document.createElement('div');
      title.className = 'factory-event-title';
      title.textContent = event.title;
      const meta = document.createElement('div');
      meta.className = 'factory-event-meta';
      meta.textContent = `${event.impact || 'Event'} · F ${event.forecast || '—'} · P ${event.previous || '—'}`;
      const countdown = document.createElement('div');
      countdown.className = 'factory-event-countdown';
      countdown.dataset.ts = String(event.timestamp);
      countdown.textContent = countdownLabel(event.timestamp);
      body.append(title, meta, countdown);
      row.append(time, currency, body);
      newsList.appendChild(row);
    }
  }

  function renderTicker() {
    ticker.innerHTML = '';
    const source = events.length
      ? events.slice(0, 18)
      : [
          {
            currency: 'FACTORY',
            title: 'Waiting for the ForexFactory calendar feed',
            timestamp: Date.now(),
            impact: 'Low',
            forecast: '—',
            previous: '—',
          } as FactoryEvent,
        ];
    const frag = document.createDocumentFragment();
    for (let pass = 0; pass < 2; pass++) {
      for (const event of source) {
        const item = document.createElement('span');
        item.className = 'factory-ticker-item';
        const impact = String(event.impact || '').toLowerCase();
        const impactClass = impact === 'high' ? 'hi' : impact === 'medium' ? 'md' : '';
        item.innerHTML =
          `<b>${escapeHtml(event.currency || '—')}</b>` +
          `<span>${escapeHtml(timeLabel(event.timestamp))}</span>` +
          `<span class="${impactClass}">${escapeHtml(event.impact || '')}</span>` +
          `<span>${escapeHtml(event.title)}</span>` +
          `<span>F ${escapeHtml(event.forecast || '—')} · P ${escapeHtml(event.previous || '—')}</span>`;
        frag.appendChild(item);
      }
    }
    ticker.appendChild(frag);
  }

  function updateCountdowns() {
    for (const node of newsList.querySelectorAll('[data-ts]')) {
      const stamp = Number((node as HTMLElement).dataset.ts);
      if (stamp) node.textContent = countdownLabel(stamp);
    }
  }

  async function loadNews() {
    try {
      const response = await fetch('/api/factory', { cache: 'no-store' });
      if (!response.ok) throw new Error('feed');
      const data = await response.json();
      events = (data.events || []).filter((event: FactoryEvent) => Number.isFinite(Number(event.timestamp)));
      loadedAt = Date.now();
      if (sourceLabel) {
        sourceLabel.textContent = `${data.source || 'ForexFactory'} · ${events.length}`;
      }
      renderNews();
      renderTicker();
    } catch {
      if (!events.length && sourceLabel) sourceLabel.textContent = 'Feed unavailable · retrying';
    }
  }

  function project(lat: number, lon: number, cy: number, sy: number, radius: number) {
    const la = lat * RAD;
    const lo = lon * RAD + view.yaw;
    const cosLa = Math.cos(la);
    const x = cosLa * Math.sin(lo);
    const y = Math.sin(la);
    const z = cosLa * Math.cos(lo);
    const y2 = y * cy - z * sy;
    const z2 = y * sy + z * cy;
    return {
      x: width / 2 + x * radius,
      y: height * 0.5 - y2 * radius,
      z: z2,
    };
  }

  function draw(timestamp: number) {
    frame = 0;
    if (!open) return;
    if (timestamp - lastFrame < 24) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastFrame = timestamp;

    if (!view.dragging) {
      view.yaw += 0.00115 + view.vx;
      view.pitch += view.vy;
      view.vx *= 0.94;
      view.vy *= 0.94;
      view.pitch = Math.max(-1.15, Math.min(1.15, view.pitch));
    }

    ctx.clearRect(0, 0, width, height);
    const radius = Math.min(width, height) * 0.37 * view.zoom;
    const cx = width / 2;
    const cy = height * 0.5;

    const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.35);
    glow.addColorStop(0, 'rgba(24, 58, 96, 0.42)');
    glow.addColorStop(0.65, 'rgba(15, 31, 52, 0.25)');
    glow.addColorStop(1, 'rgba(6, 10, 16, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(66, 126, 180, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    const cosPitch = Math.cos(view.pitch);
    const sinPitch = Math.sin(view.pitch);
    for (const bucket of buckets) bucket.length = 0;
    markerHits = [];
    if (globe) {
      const { ux, uy, uz, count } = globe;
      const cosYaw = Math.cos(view.yaw);
      const sinYaw = Math.sin(view.yaw);
      for (let i = 0; i < count; i++) {
        const x0 = ux[i];
        const y0 = uy[i];
        const z0 = uz[i];
        // Yaw around the poles, then pitch towards the viewer.
        const x = x0 * cosYaw + z0 * sinYaw;
        const z = z0 * cosYaw - x0 * sinYaw;
        const y2 = y0 * cosPitch - z * sinPitch;
        const z2 = y0 * sinPitch + z * cosPitch;
        if (z2 <= 0.015) continue;
        const category = dotCategory[i] || 0;
        buckets[category].push(cx + x * radius, cy - y2 * radius);
      }

      // One path (and one fill) per colour bucket instead of one fillRect per
      // dot: ~19k visible dots collapse into five batched draws.
      for (let category = 0; category < buckets.length; category++) {
        const points = buckets[category];
        if (!points.length) continue;
        ctx.fillStyle = bucketColor[category];
        const size = bucketSize[category];
        ctx.beginPath();
        for (let i = 0; i < points.length; i += 2) {
          ctx.rect(points[i], points[i + 1], size, size);
        }
        ctx.fill();
      }

      const pulse = 1 + Math.sin(timestamp / 260) * 0.7;
      for (const [currency, event] of byCurrency) {
        if (event.lat == null || event.lon == null) continue;
        const point = project(event.lat, event.lon, cosPitch, sinPitch, radius);
        if (point.z <= 0) continue;
        const colour = CURRENCY_COLORS[currency] || '#ff5c5c';
        const rank = impactRank(event.impact);
        markerHits.push({ x: point.x, y: point.y, event });
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(point.x, point.y, (rank >= 3 ? 7 : 5) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(point.x, point.y, rank >= 3 ? 2.6 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '9px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(210, 220, 238, 0.8)';
        ctx.fillText(currency, point.x + 8, point.y);
      }
    } else {
      ctx.fillStyle = 'rgba(140, 153, 176, 0.7)';
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading Natural Earth dots…', cx, cy);
    }

    frame = requestAnimationFrame(draw);
  }

  function start() {
    resize();
    if (!globe) loadGlobe();
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function showTip(event: MouseEvent) {
    if (!tip) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let nearest: { x: number; y: number; event: FactoryEvent } | null = null;
    let best = 16;
    for (const marker of markerHits) {
      const distance = Math.hypot(marker.x - x, marker.y - y);
      if (distance < best) {
        best = distance;
        nearest = marker;
      }
    }
    if (!nearest || view.dragging) {
      tip.hidden = true;
      return;
    }
    const item = nearest.event;
    tip.innerHTML = `<strong>${escapeHtml(item.currency)}</strong> · ${escapeHtml(item.impact)}<br>${escapeHtml(item.title)}<br>${escapeHtml(timeLabel(item.timestamp))} · ${escapeHtml(countdownLabel(item.timestamp))} · F ${escapeHtml(item.forecast || '—')} / P ${escapeHtml(item.previous || '—')}`;
    tip.style.left = `${Math.min(x + 16, width - 270)}px`;
    tip.style.top = `${Math.min(y + 14, height - 90)}px`;
    tip.hidden = false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    view.dragging = true;
    view.lastX = event.clientX;
    view.lastY = event.clientY;
    view.vx = 0;
    view.vy = 0;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (view.dragging) {
      const dx = event.clientX - view.lastX;
      const dy = event.clientY - view.lastY;
      view.lastX = event.clientX;
      view.lastY = event.clientY;
      view.yaw += dx * 0.005;
      view.pitch = Math.max(-1.15, Math.min(1.15, view.pitch + dy * 0.004));
      view.vx = dx * 0.00035;
      view.vy = dy * 0.00015;
      if (tip) tip.hidden = true;
    } else {
      showTip(event);
    }
  });
  const release = () => {
    view.dragging = false;
    view.vx = Math.max(-0.01, Math.min(0.01, view.vx));
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', () => {
    release();
    if (tip) tip.hidden = true;
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    view.zoom = Math.max(0.65, Math.min(2.6, view.zoom * Math.exp(-event.deltaY * 0.0012)));
  }, { passive: false });

  function openPanel() {
    open = true;
    modal.hidden = false;
    document.body.classList.add('factory-open');
    start();
    loadNews();
    loadGlobe();
    resize();
    if (clockLabel) {
      clockLabel.textContent = `${new Date().toLocaleTimeString('en-GB', { timeZone: 'UTC', hour12: false })} UTC`;
    }
  }

  function closePanel() {
    open = false;
    modal.hidden = true;
    document.body.classList.remove('factory-open');
    stop();
    if (tip) tip.hidden = true;
  }

  openButton?.addEventListener('click', openPanel);
  closeButton?.addEventListener('click', closePanel);
  modal.addEventListener('mousedown', (event) => {
    if (event.target === modal) closePanel();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) closePanel();
  });

  const observer = new ResizeObserver(() => {
    if (open) {
      resize();
      if (globe) {
        // repaint immediately after a layout change
        if (!frame) frame = requestAnimationFrame(draw);
      }
    }
  });
  observer.observe(canvas);

  setInterval(() => {
    if (!open) return;
    if (clockLabel) {
      clockLabel.textContent = `${new Date().toLocaleTimeString('en-GB', { timeZone: 'UTC', hour12: false })} UTC`;
    }
    updateCountdowns();
    if (Date.now() - loadedAt > 60000) loadNews();
  }, 1000);

  window.addEventListener('resize', () => {
    if (open) resize();
  });
}
