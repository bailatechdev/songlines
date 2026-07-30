import './style.css';
import { ARTISTS } from './data';
import type { Artist, Song } from './types';

/* ================================================================= APP ================================================================= */
const svg = document.getElementById('cosmos') as unknown as SVGSVGElement;
const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900, CX = 800, CY = 450;

function el<K extends keyof SVGElementTagNameMap>(
  n: K,
  at: Record<string, string | number>,
  parent?: Element,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, n);
  for (const k in at) e.setAttribute(k, String(at[k]));
  if (parent) parent.appendChild(e);
  return e;
}

/* static starfield */
const gStars = el('g', {}, svg);
for (let i = 0; i < 170; i++) {
  const s = el('circle', {
    cx: Math.random() * W,
    cy: Math.random() * H,
    r: (Math.random() * 1.1 + 0.3).toFixed(2),
    fill: '#cdd3ea',
  }, gStars);
  s.classList.add('twinkle');
  s.style.animationDelay = (Math.random() * 4).toFixed(2) + 's';
  s.style.animationDuration = (2.5 + Math.random() * 3).toFixed(2) + 's';
}
/* shooting stars — self-contained, own layer, nothing below depends on it */
const gShoot = el('g', {}, svg);
const shootDefs = el('defs', {}, gShoot);
const shootGrad = el('linearGradient', {
  id: 'shootTrail', gradientUnits: 'userSpaceOnUse', x1: -120, y1: 0, x2: 0, y2: 0,
}, shootDefs);
el('stop', { offset: '0%', 'stop-color': '#fff', 'stop-opacity': 0 }, shootGrad);
el('stop', { offset: '100%', 'stop-color': '#dfe6ff', 'stop-opacity': 0.95 }, shootGrad);

function spawnShootingStar() {
  const fromLeft = Math.random() < 0.7;
  const x0 = fromLeft ? -80 + Math.random() * W * 0.4 : W * 0.6 + Math.random() * W * 0.45;
  const y0 = -60 + Math.random() * H * 0.5;
  const deg = fromLeft ? 20 + Math.random() * 26 : 134 + Math.random() * 26;
  const dist = 520 + Math.random() * 640;
  const dur = 600 + Math.random() * 300;

  const g = el('g', { transform: `translate(${x0.toFixed(1)},${y0.toFixed(1)}) rotate(${deg.toFixed(1)})` }, gShoot);
  const mv = el('g', {}, g);
  mv.classList.add('shoot');
  mv.style.setProperty('--shoot-dist', dist.toFixed(0) + 'px');
  mv.style.animationDuration = dur.toFixed(0) + 'ms';
  el('line', { x1: -120, y1: 0, x2: 0, y2: 0, stroke: 'url(#shootTrail)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, mv);
  el('circle', { cx: 0, cy: 0, r: 1.9, fill: '#fff' }, mv);

  const done = () => g.remove();
  mv.addEventListener('animationend', done);
  window.setTimeout(done, dur + 500); // safety net: never leak a node
}

(function loopShootingStars() {
  window.setTimeout(() => {
    if (!document.hidden) spawnShootingStar();
    loopShootingStars();
  }, 3000 + Math.random() * 5000);
})();

const gGhost = el('g', {}, svg), gLinks = el('g', {}, svg), gNodes = el('g', {}, svg);

/* physics point */
interface Point { x: number; y: number; vx: number; vy: number; ph: number; }
interface Cluster { x: number; y: number; }

interface CurState {
  A: Artist;
  byId: Record<string, Song>;
  deg: Record<string, number>;
  nb: Record<string, Set<string>>;
}

/* state */
let CUR: CurState | null = null;
let CL: Record<string, Cluster> = {};
let P: Record<string, Point> = {};
let lineEls: { l: Artist['links'][number]; p: SVGLineElement }[] = [];
let nodeEls: { s: Song; g: SVGGElement }[] = [];
let selectedId: string | null = null;
let activeThread: string | null = null;
let dragId: string | null = null;
let dragMoved = false;
let dragStart: { x: number; y: number } | null = null;

/* tooltip */
const tip = document.getElementById('tip') as HTMLDivElement;
function showTip(s: Song, x: number, y: number) {
  const A = CUR!.A;
  tip.innerHTML = `<div class="t">${s.t}</div><div class="m">${s.y} · ${s.a}</div><div class="d">${s.d}</div>` +
    s.th.map((k) => `<span class="c" style="--c:${A.threads[k].c}">${A.threads[k].n}</span>`).join('');
  tip.classList.add('show');
  const r = tip.getBoundingClientRect();
  let px = x + 18, py = y + 16;
  if (px + r.width > innerWidth - 12) px = x - r.width - 18;
  if (py + r.height > innerHeight - 12) py = y - r.height - 16;
  tip.style.left = px + 'px';
  tip.style.top = py + 'px';
}
function hideTip() { tip.classList.remove('show'); }

/* highlight / filter */
function applyState(hoverId: string | null) {
  const focusId = hoverId || selectedId;
  document.querySelectorAll<SVGGElement>('.node').forEach((g) => {
    const id = g.dataset.id!, s = CUR!.byId[id];
    let dim = false;
    if (focusId) dim = !CUR!.nb[focusId].has(id);
    else if (activeThread) dim = !s.th.includes(activeThread);
    g.classList.toggle('dim', dim);
    g.classList.toggle('sel', id === selectedId);
  });
  document.querySelectorAll<SVGLineElement>('.link').forEach((p) => {
    const s = p.dataset.s, t = p.dataset.t, th = p.dataset.th;
    let dim = false, lit = false;
    if (focusId) { dim = !(s === focusId || t === focusId); lit = !dim; }
    else if (activeThread) dim = th !== activeThread;
    p.classList.toggle('dim', dim);
    p.classList.toggle('lit', lit);
  });
}

function bindNode(g: SVGGElement, s: Song) {
  g.classList.add('node');
  g.dataset.id = s.id;
  g.addEventListener('mouseenter', (e) => { applyState(s.id); showTip(s, e.clientX, e.clientY); });
  g.addEventListener('mousemove', (e) => showTip(s, e.clientX, e.clientY));
  g.addEventListener('mouseleave', () => { applyState(null); hideTip(); });
  g.addEventListener('pointerdown', (e) => {
    dragId = s.id; dragMoved = false; dragStart = { x: e.clientX, y: e.clientY };
    e.stopPropagation(); g.setPointerCapture(e.pointerId);
  });
}

/* panel */
const panel = document.getElementById('panel') as HTMLElement;
const pbody = document.getElementById('panel-body') as HTMLElement;
function openPanel(s: Song) {
  const A = CUR!.A;
  const conns = A.links.filter((l) => l.s === s.id || l.t === s.id).map((l) => {
    const other = l.s === s.id ? CUR!.byId[l.t] : CUR!.byId[l.s];
    const dir = l.s === s.id ? '→' : '←';
    return `<div class="conn" style="--c:${A.threads[l.th].c}" data-go="${other.id}">
      <div class="ct"><em>${dir}</em> ${other.t} <span style="color:var(--mut);font-weight:400">· ${other.y}</span></div>
      <div class="cn">${l.note}</div></div>`;
  }).join('');
  pbody.innerHTML = `<h2>${s.t}</h2><div class="meta">${s.y} · ${s.a}</div>
    <div class="chips">${s.th.map((k) => `<span class="c" style="--c:${A.threads[k].c}">${A.threads[k].n}</span>`).join('')}</div>
    <div class="blurb">${s.d}</div><h3>Connected songs</h3>${conns || "<div class='cn'>No connections mapped.</div>"}`;
  pbody.querySelectorAll<HTMLElement>('.conn').forEach((c) => c.addEventListener('click', () => {
    const s2 = CUR!.byId[c.dataset.go!]; selectedId = s2.id; applyState(null); openPanel(s2);
  }));
  panel.classList.add('open');
}
function closePanel() { panel.classList.remove('open'); selectedId = null; applyState(null); }

/* zoom & pan */
let vb = { x: 0, y: 0, w: W, h: H };
function setVB() { svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); }
function svgPt(e: { clientX: number; clientY: number }) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM()!.inverse());
}
function zoomAt(f: number, px?: number, py?: number) {
  const nw = Math.min(5200, Math.max(280, vb.w * f));
  const k = nw / vb.w;
  if (px === undefined) { px = vb.x + vb.w / 2; py = vb.y + vb.h / 2; }
  vb.x = px - (px - vb.x) * k; vb.y = py! - (py! - vb.y) * k; vb.w = nw; vb.h *= k; setVB();
}
function resetView() { vb = { x: 0, y: 0, w: W, h: H }; setVB(); }
svg.addEventListener('wheel', (e) => {
  e.preventDefault();
  const q = svgPt(e);
  zoomAt(e.deltaY > 0 ? 1.13 : 0.885, q.x, q.y);
}, { passive: false });
document.getElementById('zin')!.addEventListener('click', () => zoomAt(0.78));
document.getElementById('zout')!.addEventListener('click', () => zoomAt(1.28));
document.getElementById('zreset')!.addEventListener('click', resetView);

let pan: { cx: number; cy: number; x: number; y: number; scale: number } | null = null;
let moved = false;
svg.addEventListener('pointerdown', (e) => {
  if (dragId) return;
  const ctm = svg.getScreenCTM()!;
  pan = { cx: e.clientX, cy: e.clientY, x: vb.x, y: vb.y, scale: 1 / ctm.a };
  moved = false;
  svg.classList.add('panning');
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', (e) => {
  if (dragId) {
    if (!dragMoved && Math.abs(e.clientX - dragStart!.x) + Math.abs(e.clientY - dragStart!.y) < 5) return;
    dragMoved = true;
    const q = svgPt(e);
    const p = P[dragId]; if (p) { p.x = q.x; p.y = q.y; p.vx = 0; p.vy = 0; }
    return;
  }
  if (pan) {
    const dx = (e.clientX - pan.cx) * pan.scale, dy = (e.clientY - pan.cy) * pan.scale;
    if (Math.abs(e.clientX - pan.cx) + Math.abs(e.clientY - pan.cy) > 4) moved = true;
    vb.x = pan.x - dx; vb.y = pan.y - dy; setVB();
  }
});
svg.addEventListener('pointerup', (e) => {
  if (dragId) {
    if (!dragMoved) {
      const s = CUR!.byId[dragId];
      if (s) { selectedId = s.id; applyState(null); openPanel(s); }
    }
    dragId = null;
    return;
  }
  if (pan && !moved && !(e.target as Element).closest('.node')) {
    selectedId = null; panel.classList.remove('open'); applyState(null);
  }
  pan = null; svg.classList.remove('panning');
});
svg.addEventListener('pointercancel', () => { dragId = null; pan = null; svg.classList.remove('panning'); });

/* artist switching */
const artistsBar = document.getElementById('artists') as HTMLElement;
const legend = document.getElementById('legend') as HTMLElement;
const sub = document.getElementById('sub') as HTMLElement;
Object.entries(ARTISTS).forEach(([key, a]) => {
  const b = document.createElement('button');
  b.className = 'artist'; b.textContent = a.name; b.dataset.key = key;
  b.addEventListener('click', () => buildArtist(key));
  artistsBar.appendChild(b);
});

function buildArtist(key: string) {
  const A = ARTISTS[key];
  CUR = { A, byId: {}, deg: {}, nb: {} };
  A.songs.forEach((s) => { CUR!.byId[s.id] = s; CUR!.nb[s.id] = new Set([s.id]); });
  A.links.forEach((l) => {
    CUR!.deg[l.s] = (CUR!.deg[l.s] || 0) + 1; CUR!.deg[l.t] = (CUR!.deg[l.t] || 0) + 1;
    CUR!.nb[l.s].add(l.t); CUR!.nb[l.t].add(l.s);
  });
  selectedId = null; activeThread = null; dragId = null;
  panel.classList.remove('open'); hideTip();

  document.querySelectorAll<HTMLElement>('.artist').forEach((b) => b.classList.toggle('on', b.dataset.key === key));
  const years = A.songs.map((s) => s.y);
  sub.innerHTML = `Every catalog is a map of a life · <b>${A.name.toUpperCase()}</b>: ${A.songs.length} songs · ${A.links.length} connections · ${Math.min(...years)} → ${Math.max(...years)}`;

  legend.innerHTML = '';
  Object.entries(A.threads).forEach(([k, t]) => {
    const c = document.createElement('div');
    c.className = 'chip'; c.style.setProperty('--c', t.c);
    c.innerHTML = `<i></i>${t.n}`;
    c.addEventListener('click', () => {
      activeThread = activeThread === k ? null : k;
      selectedId = null; panel.classList.remove('open');
      legend.querySelectorAll('.chip').forEach((x) => x.classList.remove('on'));
      if (activeThread) c.classList.add('on');
      applyState(null);
    });
    legend.appendChild(c);
  });

  gGhost.innerHTML = ''; gLinks.innerHTML = ''; gNodes.innerHTML = '';
  const keys = Object.keys(A.threads);
  CL = {};
  keys.forEach((k, i) => {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / keys.length);
    CL[k] = { x: CX + Math.cos(a) * 480, y: CY + Math.sin(a) * 262 };
    const t = el('text', {
      x: CL[k].x, y: CL[k].y, 'text-anchor': 'middle', 'font-size': '46', 'font-weight': '700',
      'letter-spacing': '.3em', fill: A.threads[k].c, 'fill-opacity': '.06', 'font-family': 'Space Grotesk',
    }, gGhost);
    t.textContent = A.threads[k].g;
  });
  P = {};
  A.songs.forEach((s) => {
    const c = CL[s.th[0]];
    P[s.id] = { x: c.x + (Math.random() - 0.5) * 140, y: c.y + (Math.random() - 0.5) * 140, vx: 0, vy: 0, ph: Math.random() * 6.28 };
  });
  lineEls = A.links.map((l) => {
    const p = el('line', { stroke: A.threads[l.th].c, 'stroke-width': 1.3, opacity: 0.42 }, gLinks);
    p.classList.add('link'); p.dataset.s = l.s; p.dataset.t = l.t; p.dataset.th = l.th;
    return { l, p };
  });
  nodeEls = A.songs.map((s) => {
    const c = A.threads[s.th[0]].c, r = 5 + Math.min(CUR!.deg[s.id] || 1, 6) * 1.5;
    const g = el('g', { style: `--c:${c}` }, gNodes);
    el('circle', { r: r, fill: c }, g);
    const t = el('text', { x: 0, y: r + 15, 'text-anchor': 'middle', 'font-size': '11', fill: '#c9cbd8', opacity: 0.8 }, g);
    t.textContent = s.t;
    bindNode(g, s);
    return { s, g };
  });
  resetView();
}

/* physics loop (runs forever, reads current state) */
function tick(ts: number) {
  if (CUR) {
    const songs = CUR.A.songs, links = CUR.A.links;
    for (let i = 0; i < songs.length; i++) for (let j = i + 1; j < songs.length; j++) {
      const a = P[songs[i].id], b = P[songs[j].id];
      let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 < 1) d2 = 1;
      const d = Math.sqrt(d2), f = 2400 / d2, fx = dx / d * f, fy = dy / d * f;
      a.vx -= fx; a.vy -= fy; b.vx += fx; b.vy += fy;
    }
    links.forEach((l) => {
      const a = P[l.s], b = P[l.t];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = 0.014 * (d - 105), fx = dx / d * f, fy = dy / d * f;
      a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
    });
    songs.forEach((s) => {
      const p = P[s.id], c = CL[s.th[0]];
      p.vx += (c.x - p.x) * 0.004 + (CX - p.x) * 0.0006 + Math.sin(ts * 0.0006 + p.ph) * 0.02;
      p.vy += (c.y - p.y) * 0.004 + (CY - p.y) * 0.0006 + Math.cos(ts * 0.0007 + p.ph) * 0.02;
      p.vx *= 0.86; p.vy *= 0.86;
      const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (sp > 4) { p.vx *= 4 / sp; p.vy *= 4 / sp; }
      if (s.id !== dragId) { p.x += p.vx; p.y += p.vy; }
      p.x = Math.max(40, Math.min(W - 40, p.x)); p.y = Math.max(40, Math.min(H - 45, p.y));
    });
    nodeEls.forEach(({ s, g }) => g.setAttribute('transform', `translate(${P[s.id].x.toFixed(1)},${P[s.id].y.toFixed(1)})`));
    lineEls.forEach(({ l, p }) => {
      p.setAttribute('x1', String(P[l.s].x)); p.setAttribute('y1', String(P[l.s].y));
      p.setAttribute('x2', String(P[l.t].x)); p.setAttribute('y2', String(P[l.t].y));
    });
  }
  requestAnimationFrame(tick);
}

// expose close handler for the panel's inline onclick
(window as unknown as { closePanel: () => void }).closePanel = closePanel;

requestAnimationFrame(tick);
buildArtist('eminem');
