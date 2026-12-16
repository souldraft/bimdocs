/* bimdocs board: semantic-zoom canvas, adapted from the knowledge-board prototype */
(function start(tries) {
const st0 = document.getElementById('stage');
if ((!innerWidth || !innerHeight || !st0 || st0.clientWidth < 2 || st0.clientHeight < 2) && tries < 200) { setTimeout(() => start(tries + 1), 50); return; }
const $ = s => document.querySelector(s);
const BD = window.BD, DATA = BD.phases, FULL = BD.cards, SER = BD.series, ROOTP = document.documentElement.dataset.root || '', BK = 'bd-' + BD.key + '-';
const VQ = (() => { try { return new URL(document.querySelector('script[src*="assets/js/board.js"]').src).search; } catch (e) { return ''; } })();  // ?v= of this build, for every file the board fetches
const stage = $('#stage'), world = $('#world'), labelsEl = $('#labels'), notesEl = $('#notes');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const MOT = (() => { try { return localStorage.getItem('bd-motion') || ''; } catch (e) { return ''; } })();
const reduce = MOT === 'off' || (MOT !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- layout (world units: one card = 360 × 720) ---------- */
const WIDE = innerWidth / Math.max(1, innerHeight) >= 1.15;  // wide screens get landscape cards, phones get tall ones
document.documentElement.classList.toggle('wide', WIDE);
const CW = WIDE ? 720 : 360, CH = WIDE ? 470 : 860, CG = 28, TP = 40, TH = 130, COLS = WIDE ? 3 : 4, SCOLS = WIDE ? 3 : 2;
const TW = 2 * TP + COLS * CW + (COLS - 1) * CG;
const SP = 100, SH = 760, SG = 100, PP = 200, PG = 2000, SEG = 200;
const SW = 2 * SP + SCOLS * TW + (SCOLS - 1) * SG, PW = 2 * SW + SEG + 2 * PP;
const PCOLS = 3;
const SPAN = PCOLS * (PW + PG);                       // whole width of the course, in world units
const PH = clamp(Math.round(96 * SPAN / Math.max(320, innerWidth)), 2400, 16000); // room for a phase's title at overview
const TOPM = Math.round((WIDE ? 30 : 118) * SPAN / Math.max(320, innerWidth));                   // room above the phases for the course title
const nodes = {};
const disc = { id: 'arch', kind: 'disc', title: BD.title, kids: [] };
nodes.arch = disc;
let seriesCount = 0, cardCount = 0;
const shift = (n, dx, dy) => { n.x += dx; n.y += dy; (n.kids || []).forEach(k => shift(k, dx, dy)); };
DATA.forEach(([pname, psub, sess], pi) => {
  const ph = { id: 'p' + (pi + 1), kind: 'phase', n: pi + 1, title: pname, sub: psub, kids: [], parent: disc, x: 0, y: 0 };
  nodes[ph.id] = ph; disc.kids.push(ph);
  let rowTop = PH, rowH = 0;
  sess.forEach(([sname, series], si) => {
    const col = si % 2;
    if (si && !col) { rowTop += rowH + SEG; rowH = 0; }
    const se = { id: 's' + (pi + 1) + '.' + (si + 1), kind: 'session', n: (pi + 1) + '.' + (si + 1), title: sname, kids: [], parent: ph };
    nodes[se.id] = se; ph.kids.push(se);
    const sx = PP + col * (SW + SEG);
    let ry = rowTop + SH;
    for (let r = 0; r < series.length; r += SCOLS) {
      let h = 0;
      series.slice(r, r + SCOLS).forEach(([bn, bt, cards], k) => {
        const rows = Math.ceil(cards.length / COLS) || 1, th = TP + TH + rows * CH + (rows - 1) * CG + TP;
        const sr = { id: 'b' + bn, kind: 'series', n: bn, title: bt, parent: se, kids: [], lab: SER[bn].lab, short: SER[bn].short, soon: !!SER[bn].soon, x: sx + SP + k * (TW + SG), y: ry, w: TW, h: th };
        cards.forEach(([cn, ct], ci) => {
          const c = { id: 'c' + cn, kind: 'card', n: cn, title: ct, parent: sr, full: FULL[cn],
            x: sr.x + TP + (ci % COLS) * (CW + CG), y: sr.y + TP + TH + Math.floor(ci / COLS) * (CH + CG), w: CW, h: CH };
          nodes[c.id] = c; sr.kids.push(c); cardCount++;
        });
        nodes[sr.id] = sr; se.kids.push(sr); seriesCount++;
        h = Math.max(h, th);
      });
      ry += h + SG;
    }
    Object.assign(se, { x: sx, y: rowTop, w: SW, h: ry - SG + SP - rowTop });
    rowH = Math.max(rowH, se.h);
  });
  Object.assign(ph, { w: PW, h: rowTop + rowH + PP });
});
const WB = { w: SPAN - PG, h: 0 };
for (let r = 0; r * PCOLS < disc.kids.length; r++) {
  const row = disc.kids.slice(r * PCOLS, r * PCOLS + PCOLS), rh = Math.max(...row.map(p => p.h));
  row.forEach((p, i) => shift(p, i * (PW + PG), WB.h));
  WB.h += rh + PG;
}
WB.h -= PG;
Object.assign(disc, { x: -PG / 2, y: -TOPM, w: WB.w + PG, h: WB.h + TOPM + PG * 0.4 });

/* ---------- your own arrangement: series and cards you dragged (kept in this browser) ---------- */
const POSK = BK + 'pos' + (WIDE ? 'w' : 'n');
const POS = {}; try { localStorage.removeItem(POSK); localStorage.removeItem(BK + 'posw'); localStorage.removeItem(BK + 'posn'); } catch (e) {}  // the layout is fixed: only the camera moves
Object.keys(POS).forEach(id => { const n = nodes[id], p = POS[id]; if (!n || !Array.isArray(p)) return;
  if (n.kind === 'series') shift(n, p[0] - n.x, p[1] - n.y); });
Object.keys(POS).forEach(id => { const n = nodes[id], p = POS[id]; if (!n || n.kind !== 'card' || !Array.isArray(p)) return;
  n.x = n.parent.x + p[0]; n.y = n.parent.y + p[1]; });

/* ---------- build the world ---------- */
const TABS = [['s', 'Simple'], ['t', 'Technical'], ['f', 'Formula'], ['r', 'Example']];
const cite = s => esc(s).replace(/\[(\d+)\]/g, '<sup>[$1]</sup>');
const chip = id => { const n = nodes['c' + id]; return n ? `<button type="button" class="chip" data-go="${n.id}">${esc(n.n)} ${esc(n.title)}</button>` : ''; };
const H = [];
disc.kids.forEach(ph => {
  H.push(`<div class="ph" data-id="${ph.id}" style="left:${ph.x}px;top:${ph.y}px;width:${ph.w}px;height:${ph.h}px"></div>`);
  ph.kids.forEach(se => {
    H.push(`<div class="se" data-id="${se.id}" style="left:${se.x}px;top:${se.y}px;width:${se.w}px;height:${se.h}px"></div>`);
    se.kids.forEach(sr => {
      const cards = sr.kids.map(c => {
        const st = `left:${c.x - sr.x}px;top:${c.y - sr.y}px;width:${CW}px;height:${CH}px`;
        const f = c.full;
        const head = `<div class="no">${esc(f ? f.l : 'Coming soon')}</div><div class="nm">${esc(c.title)}</div>`;
        if (!f) return `<div class="cd${POS[c.id] ? ' moved' : ''}" data-id="${c.id}" style="${st}">${head}<div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="soon">Coming soon</div></div>`;
        const fx = f.e.length ? `<div class="fx">${f.e.map(e => `<div class="eq">${esc(e)}</div>`).join('')}${f.y.length ? `<dl>${f.y.map(([a, m, u]) => `<dt>${esc(a)}</dt><dd>${esc(m)}${u ? ` <em>(${esc(u)})</em>` : ''}</dd>`).join('')}</dl>` : ''}</div>` : '<p class="none">This card has no formula. Its numbers and steps are in the full page.</p>';
        const ex = f.x.length ? `<ol class="ex">${f.x.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '<p class="none">No worked example on this card. Read in full for the details.</p>';
        return `<article class="cd full${POS[c.id] ? ' moved' : ''}" data-id="${c.id}" data-card="${esc(f.i)}" style="${st}"><div class="sk">${head}<p class="sp">${esc(f.p)}</p></div><div class="bd">
<h4><span>${esc(f.l)}<i class="ok">✓ Learned</i></span>${esc(c.title)}</h4>
<div class="tabs" role="tablist" aria-label="How deep">${TABS.map(([k, t]) => `<button type="button" role="tab" class="tab" data-t="${k}">${t}</button>`).join('')}</div>
<div class="pn pn-s"><p class="pl">${esc(f.p)}</p><div class="dg"></div></div>
<div class="pn pn-t"><p class="pl">${f.t ? esc(f.t) : '<span class="none">The technical layer is in the full page.</span>'}</p></div>
<div class="pn pn-f">${fx}</div>
<div class="pn pn-r">${ex}</div>
<div class="ft"><span class="lab">${esc(c.parent.lab)}</span><button type="button" class="rd">Read in full</button></div>
</div></article>`;
      }).join('');
      H.push(`<section class="sr${sr.soon ? ' soonser' : ''}${POS[sr.id] ? ' moved' : ''}" data-id="${sr.id}" style="left:${sr.x}px;top:${sr.y}px;width:${sr.w}px;height:${sr.h}px"><h3><span>${esc(sr.short)}</span>${esc(sr.title)}</h3><div class="cds">${cards}</div></section>`);
    });
  });
});
world.innerHTML = H.join('');
const els = {};
world.querySelectorAll('[data-id]').forEach(e => { els[e.dataset.id] = e; });
const seriesList = Object.values(nodes).filter(n => n.kind === 'series');
const cardList = Object.values(nodes).filter(n => n.kind === 'card' && n.full);
cardList.forEach(c => { c.sk = els[c.id].querySelector(':scope > .sk'); c.bd = els[c.id].querySelector(':scope > .bd'); });
seriesList.forEach(s => { s.h3 = els[s.id].querySelector('h3'); s.cds = els[s.id].querySelector('.cds'); });

/* ---------- screen-space labels (semantic zoom) ---------- */
const L = [];
const addLabel = (node, cls, html, base) => {
  const e = document.createElement('div'); e.className = 'lb ' + cls; e.innerHTML = html; e.dataset.id = node.id; if (cls === 'lr') e.lang = 'en';
  e.style.fontSize = base + 'px'; labelsEl.append(e); L.push({ node, e, cls }); return e;
};
addLabel(disc, 'ld ldc', `${esc(BD.title)}<small>${DATA.length} phases · ${Object.values(nodes).filter(n => n.kind === 'session').length} sessions · ${seriesCount} series · ${cardList.length} cards${cardCount > cardList.length ? ` · ${cardCount - cardList.length} coming soon` : ''}</small><em class="hw">${esc(BD.hand || '')}</em>`, 34);
disc.kids.forEach(ph => {
  const n = ph.kids.reduce((a, s) => a + s.kids.length, 0);
  ph.lbl = addLabel(ph, 'lp', `<span class="n">${ph.n}</span><span class="t">${esc(ph.title)}</span><span class="s">${esc(ph.sub)}</span><span class="c">${ph.kids.length} sessions · ${n} series<span class="pg"></span></span>`, 130);
  ph.kids.forEach(se => {
    addLabel(se, 'ls', `<i>${esc(se.n)}</i>${esc(se.title)}`, 40);
    se.kids.forEach(sr => { sr.lbl = addLabel(sr, 'lr', `<b>${esc(sr.lab)}</b><i class="nn">${esc(sr.short)}</i><span class="tt">${esc(sr.title)}</span><small>${sr.soon ? 'Coming soon' : sr.kids.length + ' cards'}</small><ol>${sr.kids.map(c => `<li><span>${c.full ? esc(c.full.l.replace(/^Card /, '')) : '·'}</span>${esc(c.title)}</li>`).join('')}</ol>`, 16); });
  });
});

/* ---------- handwritten research notes ---------- */
const ARW = {
  l: '<svg viewBox="0 0 54 40"><path d="M50 30 C36 34 20 26 8 10"/><path d="M8 10 l2 11 M8 10 l10 4"/></svg>',
  d: '<svg viewBox="0 0 54 40"><path d="M10 4 C20 10 26 22 26 36"/><path d="M26 36 l-7 -7 M26 36 l5 -8"/></svg>',
  u: '<svg viewBox="0 0 54 40"><path d="M40 36 C30 30 22 18 20 4"/><path d="M20 4 l-5 9 M20 4 l8 7"/></svg>'
};
const R = id => nodes[id];
const NOTES = (BD.notes || []).filter(n => nodes[n.on]).map(n => n.on === 'arch'
  ? { on: 'arch', side: WIDE, at: () => WIDE ? [WB.w + PG * 0.12, WB.h * 0.1] : [WB.w * 0.3, WB.h + PG * 0.1], t: n.t, a: WIDE ? 'l' : 'u', min: WIDE ? 0 : 1e9, max: 1.35 }
  : { on: n.on, side: !!n.side, at: () => { const r = R(n.on); return [r.x + r.w * n.fx, r.y + (r.kind === 'phase' ? PH : r.kind === 'session' ? SH : r.h) * n.fy]; }, t: n.t, a: n.a || '', min: n.min, max: n.max });
NOTES.forEach(n => {
  n.node = nodes[n.on]; n.e = document.createElement('div'); n.e.className = 'nt' + (n.side ? ' nside' : '') + (n.on[0] === 'c' && !n.side ? ' in' : '');
  n.e.innerHTML = (n.a === 'u' ? ARW.u : '') + esc(n.t) + (n.a !== 'u' ? ARW[n.a] : '');
  if (n.a === 'l') n.e.innerHTML = ARW.l + esc(n.t);
  if (!n.a) n.e.textContent = n.t;
  notesEl.append(n.e);
});

/* ---------- camera ---------- */
let z = 0.02, tx = 0, ty = 0, raf = 0, flight = null;
const vw = () => stage.clientWidth, vh = () => stage.clientHeight;
const toS = (wx, wy) => [wx * z + tx, wy * z + ty];
let zMin = 0.005, zFit = 0.01;
const ZMAX = 3;
function fitRect(r, pad = 0.08) {
  const W = vw(), Hh = vh() - 134;
  if (r.kind === 'card' && !WIDE) { const zz = clamp(Math.min(W / (r.w * 1.06), Math.max(Hh / (r.h * 1.06), 0.95)), zMin, ZMAX); return [r.x + r.w / 2, r.y + (CY() - 56) / zz, W / zz]; } // phones: fit the width, read down
  const zz = clamp(Math.min(W / (r.w * (1 + pad * 2)), Hh / (r.h * (1 + pad * 2))), zMin, ZMAX);
  return [r.x + r.w / 2, r.y + r.h / 2, W / zz];
}
const CY = () => (vh() - 80) / 2 + 24;  // middle of the free band between the crumb and the path bar
function setView(cx, cy, ww) {
  if (!(isFinite(cx) && isFinite(cy) && isFinite(ww) && ww > 0 && vw() > 1)) return;  // never let a bad number blank the board
  z = clamp(vw() / ww, zMin, ZMAX); tx = vw() / 2 - cx * z; ty = CY() - cy * z;
}
function viewNow() { return [(vw() / 2 - tx) / z, (CY() - ty) / z, vw() / z]; }
function zoomPath(a, b) { // smooth zoom-and-pan path (van Wijk and Nuij), as in d3.interpolateZoom
  const rho = Math.SQRT2, ux0 = a[0], uy0 = a[1], w0 = a[2], ux1 = b[0], uy1 = b[1], w1 = b[2];
  const dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy;
  let f, S;
  if (d2 < 1e-12) { S = Math.log(w1 / w0) / rho; f = t => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)]; }
  else {
    const d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (2 * w0 * 2 * d1), b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (2 * w1 * 2 * d1);
    const r0 = -Math.asinh(b0), r1 = -Math.asinh(b1);  // the stable form of log(sqrt(b*b+1)-b): no NaN on long, shallow moves
    S = (r1 - r0) / rho;
    f = t => { const s = t * S, c0 = Math.cosh(r0), u = w0 / (2 * d1) * (c0 * Math.tanh(rho * s + r0) - Math.sinh(r0)); return [ux0 + u * dx, uy0 + u * dy, w0 * c0 / Math.cosh(rho * s + r0)]; };
  }
  f.ms = clamp(Math.abs(S) * 1000 * 0.8, 450, 1700);
  return f;
}
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
function flyTo(target, pad) {
  const r = typeof target === 'string' ? nodes[target] : target;
  const b = fitRect(r, pad ?? (r.kind === 'card' ? 0.04 : 0.06));
  flyView(b);
  record(r.id || '', b);
}
function flyView(b) {
  if (!b || !b.every(isFinite) || b[2] <= 0) b = fitRect(disc, 0.02);
  if (reduce) { flight = null; setView(...b); paint(); return; }
  const f = zoomPath(viewNow(), b), t0 = performance.now();
  flight = { f, t0 };
  const step = now => {
    if (!flight || flight.f !== f) return;
    const t = Math.min(1, (now - t0) / f.ms);
    setView(...f(ease(t))); draw();
    if (t < 1) requestAnimationFrame(step); else flight = null;
  };
  requestAnimationFrame(step);
}
/* ---------- history: the browser's Back steps out the way you came in ---------- */
// every jump to a phase, session, series or card, and every page you open, is one step in the browser's history,
// with the place in the address (#bu13, #cu13.1) and the exact view in the history entry and this tab's storage
const VK = 'bd-view:' + location.pathname;
let restoring = false, saveT = 0;
const HS = () => (history.state && history.state.bd ? history.state : null);
const keyOf = (id, pg) => (pg || '') + '|' + (id === 'arch' ? '' : id || '');
function record(id, v, swap) {
  if (restoring) return;
  const cur = HS(), pg = pageCard ? pageCard.id : '';
  if (!id && cur) id = cur.id;   // a plain zoom or the +/- buttons: same place, new view
  const st = { bd: 1, id: id || '', page: pg, v, d: cur ? cur.d : 0 };
  const url = location.pathname + location.search + ((pg || id) && (pg || id) !== 'arch' ? '#' + (pg || id) : '');
  try {
    // paging inside the open reader (Prev, Next, a Read next link) swaps the entry, so one press of x or Back leaves the reader
    if (cur && (swap || keyOf(cur.id, cur.page) === keyOf(st.id, st.page))) { st.d = cur.d; history.replaceState(st, '', url); }
    else { st.d = (cur ? cur.d : 0) + 1; history.pushState(st, '', url); }
  } catch (e) {}
  keep(v);
}
function keep(v) { try { sessionStorage.setItem(VK, JSON.stringify({ v, page: pageCard ? pageCard.id : '', t: Date.now() })); } catch (e) {} }
function saveSoon() {  // after a pan or a wheel zoom, the entry you are on remembers the new view
  clearTimeout(saveT);
  saveT = setTimeout(() => { const cur = HS(); if (!cur || flight || restoring) return; const v = viewNow(); try { history.replaceState({ ...cur, v, page: pageCard ? pageCard.id : '' }, ''); } catch (e) {} keep(v); }, 350);
}
function stepBack() { const cur = HS(); if (cur && cur.d > 0) history.back(); else zoomOut(); }
addEventListener('popstate', e => {
  const st = e.state && e.state.bd ? e.state : null;
  restoring = true;
  try {
    const pc = st && st.page && nodes[st.page];
    if (pc) { if (pageCard !== pc) openPage(pc, false); }
    else if (pageCard) closePage(true);
    if (st && st.v) flyView(st.v);
    else if (st && st.id && nodes[st.id]) flyView(fitRect(nodes[st.id], nodes[st.id].kind === 'card' ? 0.04 : 0.06));
    else flyView(fitRect(disc, 0.02));
  } finally { restoring = false; }
});
function zoomAt(sx, sy, k) {
  const nz = clamp(z * k, zMin, ZMAX), wx = (sx - tx) / z, wy = (sy - ty) / z;
  z = nz; tx = sx - wx * z; ty = sy - wy * z; paint();
}
function paint() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!html.classList.contains('blpage')) draw(); }); }

/* ---------- level of detail, every frame ---------- */
const seen = new Set();
try { JSON.parse(localStorage.getItem(BK + 'seen') || '[]').forEach(x => seen.add(x)); } catch (e) {}
let lastSave = '', focusCard = null;
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const learnedCount = () => { const L = load('bd-learned', {}); return cardList.filter(c => L[c.full.i]).length; };
const readCount = () => { const R = load('bd-read', {}), L = load('bd-learned', {}); return cardList.filter(c => R[c.full.i] || L[c.full.i]).length; };
let readKey = '';
function paintRead() {  // a tick on every card you have opened, here or on its own page
  const R = load('bd-read', {}), L = load('bd-learned', {});
  const k = Object.keys(R).length + '/' + Object.keys(L).length; if (k === readKey) return; readKey = k;
  cardList.forEach(c => { const e = els[c.id]; if (e) e.classList.toggle('rd', !!(R[c.full.i] || L[c.full.i])); });
}
let lastCard = load(BK + 'last', ''); if (!nodes[lastCard]) lastCard = '';
const html = document.documentElement;
html.dataset.tab = ['s', 't', 'f', 'r'].includes(load(BK + 'tab', 's')) ? load(BK + 'tab', 's') : 's';
const links = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
links.id = 'links'; links.setAttribute('width', 1); links.setAttribute('height', 1); world.append(links);
let linksFor = null;
function drawLinks(c, o) {
  if (c !== linksFor) {
    linksFor = c;
    const edge = (r, dx, dy) => { const k = Math.min(r.w / 2 / Math.abs(dx || 1e-9), r.h / 2 / Math.abs(dy || 1e-9)); return [r.x + r.w / 2 + dx * k, r.y + r.h / 2 + dy * k]; };
    links.innerHTML = !c ? '' : (c.full.first || []).map(id => nodes['c' + id]).filter(Boolean).map(p => {
      const dx = c.x + c.w / 2 - (p.x + p.w / 2), dy = c.y + c.h / 2 - (p.y + p.h / 2), L = Math.hypot(dx, dy) || 1;
      const [x1, y1] = edge(p, dx, dy), [x2, y2] = edge(c, -dx, -dy);
      const mx = (x1 + x2) / 2 - dy / L * 60, my = (y1 + y2) / 2 + dx / L * 60;   // a gentle bend
      const ax = x2 - mx, ay = y2 - my, al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al, s = 26;
      return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="10"/><path class="hd" d="M${x2 - ux * s - uy * s * 0.6} ${y2 - uy * s + ux * s * 0.6} L${x2} ${y2} L${x2 - ux * s + uy * s * 0.6} ${y2 - uy * s - ux * s * 0.6}"/>`;
    }).join('');
  }
  links.style.opacity = o; links.style.visibility = o > 0.01 ? 'visible' : 'hidden';
}
function draw() {
  const W = vw(), Hh = vh();
  if (!(isFinite(z) && z > 0 && isFinite(tx) && isFinite(ty))) { flight = null; z = zFit > 0 && isFinite(zFit) ? zFit : 0.02; tx = 0; ty = 0; setView(...fitRect(disc, 0.02)); }
  world.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
  world.style.setProperty('--kz', (1 / z).toFixed(4));
  // series tiles: title, then cards, fade in as the tile grows on screen
  const cs = CW * z, co = ramp(cs, 150, 190), lo = 1 - ramp(cs, 140, 168), bo = ramp(z, 0.5, 0.66);
  document.documentElement.classList.toggle('near', cs > 150);
  for (const s of seriesList) {
    const sw = s.w * z, [sx, sy] = toS(s.x, s.y);
    const vis = sx < W && sy < Hh && sx + sw > 0 && sy + s.h * z > 0, o = vis ? co : 0;
    const ho = o * (1 - ramp(z, 0.55, 0.75));
    if (ho !== s._ho) { s._ho = ho; s.h3.style.opacity = ho; s.h3.style.visibility = ho ? 'visible' : 'hidden'; }
    if (o !== s._o) { s._o = o; s.cds.style.opacity = o; s.cds.style.visibility = o ? 'visible' : 'hidden'; }
    if (o > 0.01 && !s.svgReq && SER[s.n].sv) loadSvg(s);
    if (sw > W * 0.55 && sx < W / 2 && sx + sw > W / 2 && sy < Hh / 2 && sy + s.h * z > Hh / 2 && !seen.has(s.id)) { seen.add(s.id); els[s.id].classList.add('seen'); s.lbl.classList.add('seen'); }
  }
  if (bo !== draw.bo) draw.bo = bo; else draw.same = true;
  if (!draw.same) for (const c of cardList) { c.bd.style.opacity = bo; c.sk.style.opacity = 1 - bo; c.bd.style.visibility = bo ? 'visible' : 'hidden'; c.sk.style.visibility = bo < 1 ? 'visible' : 'hidden'; }
  draw.same = false;
  // screen labels
  const [vcx0, vcy0] = viewNow();
  for (const l of L) {
    const n = l.node, sw = n.w * z;
    let [sx, sy] = toS(n.x, n.y), o, k;
    if (n.kind === 'disc') { o = 1 - ramp(z / zFit, 1.12, 1.45); k = 1; sx = 18; sy = 14; }
    else if (n.kind === 'phase') { o = ramp(sw, 50, 80) * (1 - ramp(sw, W * 1.1, W * 1.7)); k = clamp(sw / 1400, 0.26, 0.42); sx += Math.max(8, sw * 0.03); sy += Math.max(6, PH * z * 0.1); l.e.style.width = Math.min(sw * (k < 0.33 ? 0.94 : 0.6), 900 * k) / k + 'px'; l.e.classList.toggle('tiny', k < 0.33); }
    else if (n.kind === 'series') {
      // every series tile keeps its name at its top left at every zoom: number only when the tile is tiny,
      // number and name in small type when it is small, the full label with card titles when there is room
      const tiny = sw < (WIDE ? 115 : 85);
      o = ramp(sw, 18, 24) * lo; k = 1;
      if (o < 0.01 || sx > W || sy > Hh || sx + sw < 0 || sy + n.h * z < 0) { l.e.style.visibility = 'hidden'; continue; }
      const pad = tiny ? clamp(sw * 0.08, 2, 7) : Math.max(8, sw * 0.05), fs = tiny ? clamp(sw * 0.16, 9, 12) : clamp(sw * 0.1, 12, 22);
      l.e.classList.toggle('tiny', tiny); l.e.classList.toggle('min', sw < 36);
      if (tiny) l.e.style.setProperty('--ln', Math.max(1, Math.floor((n.h * z - 2 * pad - fs * 1.4) / (fs * 1.18))));
      sx += pad; sy += pad;
      l.e.style.fontSize = fs + 'px'; l.e.style.width = (sw - 2 * pad) + 'px'; l.e.style.maxHeight = l.e.style.height = (n.h * z - 2 * pad) + 'px';
      l.e.classList.toggle('more', sw > 240);
    }
    else { const pw = n.parent.w * z; k = Math.min(1, sw / 900, SH * z * 0.62 / 40); o = ramp(pw, W * 0.28, W * 0.4) * ramp(k, 0.3, 0.4) * (1 - ramp(sw, W * 1.3, W * 2)); sx += Math.max(10, sw * 0.016); sy += Math.max(6, SH * z * 0.25); }
    // sticky headings: a phase or session title stays at the top while you are inside it, then slides away with it
    if (n.kind === 'phase' || n.kind === 'session') {
      const topY = vw() <= 640 ? 84 : 100, bot = (n.y + n.h) * z + ty, room = n.kind === 'phase' ? 150 : 70, stuck = sy < topY && bot > topY + room;
      const [fx] = toS(n.x, n.y), right = Math.min(fx + sw, W) - 12;
      if (stuck) { sy = Math.min(topY, bot - room); sx = Math.max(sx, fx + 10, 14); }
      l.e.classList.toggle('stuck', stuck);
      // a heading names only the place you are in, never floats over cards you can read, and never runs into its neighbour
      const inside = vcx0 >= n.x && vcx0 <= n.x + n.w && vcy0 >= n.y && vcy0 <= n.y + n.h;
      if (sw > W * 0.6 && !inside) o = 0;
      if (stuck && co > 0.05) o = 0;
      if (n.kind === 'session') { l.e.style.maxWidth = Math.max(0, (right - sx) / k) + 'px'; if (right - sx < 60) o = 0; }
      if (o > 0.01) {   // hide the heading wherever a series tile is under it
        const lw = l.e.offsetWidth * k, lh = l.e.offsetHeight * k, tiles = n.kind === 'session' ? n.kids : n.kids.flatMap(s => s.kids);
        for (const s of tiles) { const [tx, ty2] = toS(s.x, s.y); if (tx < sx + lw && tx + s.w * z > sx && ty2 < sy + lh + 8 && ty2 + s.h * z > sy - 4) { o = 0; break; } }
      }
      if (n.kind === 'session' && stuck && o > 0.01 && n.parent.lbl) n.parent.lbl.style.visibility = 'hidden';
    }
    if (o < 0.01 || sx > W || sy > Hh || sx < -900 || sy < -400) { l.e.style.visibility = 'hidden'; continue; }
    l.e.style.visibility = 'visible'; l.e.style.opacity = o;
    l.e.style.transform = `translate(${sx}px,${sy}px) scale(${k})`;
    if (n.kind === 'phase') {
      const all = n.kids.flatMap(s => s.kids), got = all.filter(s => seen.has(s.id)).length;
      l.e.querySelector('.pg').textContent = got ? ` · ${got} opened` : '';
    }
  }
  // handwritten notes: each one only in its zoom band, and only on the part you are looking at
  const [vcx, vcy] = viewNow();
  for (const n of NOTES) {
    const r = n.node, sw = r.w * z, o = ramp(sw, n.min, n.min * 1.35 + 1) * (1 - ramp(sw, W * n.max, W * n.max * 1.25));
    const [sx, sy] = toS(...n.at());
    if (r.kind !== 'disc' && !(vcx >= r.x && vcx <= r.x + r.w && vcy >= r.y && vcy <= r.y + r.h)) { n.e.style.visibility = 'hidden'; continue; }
    if (o < 0.01 || sx > W || sy > Hh || sx < -300 || sy < -200) { n.e.style.visibility = 'hidden'; continue; }
    n.e.style.visibility = 'visible'; n.e.style.opacity = o;
    n.e.style.transform = `translate(${sx}px,${sy}px) rotate(-2deg)`;
  }
  const [fcx, fcy] = viewNow(), fd = deepestAt(fcx, fcy, 0.3);
  const fcard = fd && fd.kind === 'card' ? fd : null;
  if (fcard !== focusCard) { if (focusCard) els[focusCard.id].classList.remove('fo'); if (fcard) els[fcard.id].classList.add('fo'); focusCard = fcard; }  // the card in the middle gets a quiet outline; nothing around it fades
  if (!flight && fcard && fcard.full && fcard.id !== lastCard) { lastCard = fcard.id; store(BK + 'last', lastCard); }
  const lc = pageCard || (fcard && fcard.full ? fcard : null);
  drawLinks(lc, lc ? bo : 0);
  crumb(); mini();
  if (!flight && !restoring) saveSoon();
  $('#prog').textContent = `${readCount()} of ${cardList.length} cards read · ${learnedCount()} learned`; paintRead();
  const key = [...seen].join();
  if (key !== lastSave) { lastSave = key; try { localStorage.setItem(BK + 'seen', JSON.stringify([...seen])); } catch (e) {} }
}
function loadSvg(s) {
  s.svgReq = 1;
  fetch(ROOTP + 'assets/svg/' + SER[s.n].sv + '.json' + VQ).then(r => r.json()).then(m => {
    s.kids.forEach(c => { if (c.full && m[c.full.i]) { const d = els[c.id].querySelector('.dg'); if (d) d.innerHTML = m[c.full.i]; } });
  }).catch(() => { s.svgReq = 0; });
}
function deepestAt(wx, wy, minFrac) {
  let n = disc, best = null;
  for (;;) {
    const k = (n.kids || []).find(c => wx >= c.x && wx <= c.x + c.w && wy >= c.y && wy <= c.y + c.h);
    if (!k || Math.max(k.w * z / vw(), k.h * z / vh()) < minFrac) break;
    best = k; n = k;
  }
  return best;
}
let crumbOn = null;
function crumb() {  // one Back button, shown once you have gone into the board; it steps out one level each time
  const on = !!pageCard || z > zFit * 1.25, e = $('#crumb');
  if (on === crumbOn) return; crumbOn = on;
  if (!e.firstChild) e.innerHTML = '<button type="button" class="cbk" data-back aria-label="Back one level">← Back</button>';
  e.classList.toggle('on', on); e.style.opacity = on ? 1 : 0;
}

$('#crumb').addEventListener('click', e => { if (e.target.closest('[data-back]')) stepBack(); });
window.__bd = { nodes, view: () => ({ z, tx, ty, zFit }), clickAt: (el, dbl) => clickAt(el, !!dbl, vw() / 2, vh() / 2), stopFlight: () => { if (flight) { const f = flight.f; setView(...f(1)); flight = null; draw(); } } };

/* ---------- mini-map ---------- */
const mm = $('#mm'), mctx = mm.getContext('2d');
let mmScale = 1, mmOx = 0, mmOy = 0;
function mini() {
  const r = devicePixelRatio || 1, W = mm.clientWidth, Hm = mm.clientHeight;
  if (mm.width !== W * r) { mm.width = W * r; mm.height = Hm * r; }
  const cs = getComputedStyle(document.body), ink = cs.color, acc = cs.getPropertyValue('--acc').trim() || '#d23f28';
  const bx = 0, by = 0, bw = WB.w, bh = WB.h;
  mmScale = Math.min((W - 12) / bw, (Hm - 12) / bh); mmOx = (W - bw * mmScale) / 2 - bx * mmScale; mmOy = (Hm - bh * mmScale) / 2 - by * mmScale;
  const m = (x, y) => [x * mmScale + mmOx, y * mmScale + mmOy];
  mctx.setTransform(r, 0, 0, r, 0, 0); mctx.clearRect(0, 0, W, Hm);
  mctx.globalAlpha = 0.16; mctx.fillStyle = ink;
  for (const s of seriesList) { const [x, y] = m(s.x, s.y); mctx.fillRect(x, y, Math.max(1, s.w * mmScale), Math.max(1, s.h * mmScale)); }
  mctx.globalAlpha = 1; mctx.fillStyle = acc;
  for (const s of seriesList) if (seen.has(s.id)) { const [x, y] = m(s.x, s.y); mctx.fillRect(x, y, Math.max(1.5, s.w * mmScale), Math.max(1.5, s.h * mmScale)); }
  const [vx, vy] = m(-tx / z, -ty / z);
  mctx.strokeStyle = acc; mctx.lineWidth = 1.5;
  mctx.strokeRect(vx, vy, Math.max(3, vw() / z * mmScale), Math.max(3, vh() / z * mmScale));
}
let mmDrag = false;
const mmGo = (e, anim) => {
  const b = mm.getBoundingClientRect(), wx = (e.clientX - b.left - mmOx) / mmScale, wy = (e.clientY - b.top - mmOy) / mmScale, ww = vw() / z;
  if (anim) flyTo({ x: wx - ww / 2, y: wy - vh() / z / 2, w: ww, h: vh() / z }, 0); else { flight = null; setView(wx, wy, ww); paint(); }
};
mm.addEventListener('pointerdown', e => { mmDrag = true; mm.setPointerCapture(e.pointerId); mmGo(e, true); });
mm.addEventListener('pointermove', e => { if (mmDrag && e.buttons) mmGo(e, false); });
mm.addEventListener('pointerup', () => { mmDrag = false; });

/* ---------- guided path ---------- */
const PATH = (BD.path || []).filter(p => nodes[p[0]]);
let step = -1;
let resumed = false;
function showStep() {
  const p = $('#ptxt'), nx = $('#next'), pv = $('#prev');
  pv.disabled = step <= 0; pv.style.opacity = step <= 0 ? 0.4 : 1;
  const last = nodes[lastCard];
  if (step < 0 && last && !resumed) { p.innerHTML = `<b>Welcome back</b><i>Continue with ${esc(last.full ? last.full.l.toLowerCase() : '')}, ${esc(last.title)}</i>`; nx.textContent = 'Continue'; return; }
  if (step < 0) { p.innerHTML = `<b>New here?</b><i>${esc(BD.pathNote || 'A guided walk')}, in ${PATH.length} steps.</i>`; nx.textContent = 'Start here'; return; }
  const [, t, s] = PATH[step];
  p.innerHTML = `<b>${esc(t)}</b><i>Step ${step + 1} of ${PATH.length} · ${esc(s)}</i>`;
  nx.textContent = step === PATH.length - 1 ? 'Back to map' : 'Next';
}
function go(i) {
  if (i >= PATH.length) { step = -1; resumed = true; showStep(); flyTo('arch', 0.02); return; }
  step = clamp(i, 0, PATH.length - 1); showStep(); flyTo(PATH[step][0]);
}
function next() {
  const last = nodes[lastCard];
  if (step < 0 && last && !resumed) { resumed = true; const i = PATH.findIndex(p => p[0] === last.id); if (i >= 0) go(i); else { showStep(); flyTo(last); } return; }
  go(step + 1);
}
$('#next').onclick = () => { hideHint(); next(); };
{ const pb = $('#path'), x = document.createElement('button'), g = document.createElement('button');
  x.type = g.type = 'button'; x.id = 'pathx'; x.setAttribute('aria-label', 'Hide the guide bar'); x.innerHTML = '&times;';
  g.id = 'pathg'; g.textContent = 'Guide'; g.setAttribute('aria-label', 'Show the guide bar');
  pb.appendChild(x); document.body.appendChild(g);
  const setP = off => { document.documentElement.classList.toggle('nopath', off); try { sessionStorage.setItem('bd-nopath', off ? '1' : ''); } catch (e) {} };
  try { const v = sessionStorage.getItem('bd-nopath'); if (v || (v === null && innerWidth <= 640)) setP(true); } catch (e) {}
  x.onclick = () => setP(true); g.onclick = () => setP(false); }
$('#prev').onclick = () => go(step - 1);

/* ---------- search ---------- */
const IDX = Object.values(nodes).filter(n => n.kind !== 'disc').map(n => ({ n, s: (n.title + ' ' + (n.n || '')).toLowerCase() }));
const q = $('#q'), res = $('#res');
{ const mq = matchMedia('(max-width:640px)'), ph = () => { q.placeholder = mq.matches ? 'Search' : 'Search this board'; }; ph(); mq.addEventListener && mq.addEventListener('change', ph); }
let hits = [], hi = 0;
const where = n => n.kind === 'phase' ? 'Phase' : n.kind === 'session' ? `Session in phase ${n.parent.n}` : n.kind === 'series' ? `${n.lab} in ${n.parent.title}` : `${n.full ? n.full.l : 'Coming soon'} in ${n.parent.short} ${n.parent.title}`;
function renderRes() {
  res.innerHTML = hits.map((h, i) => `<li role="option" data-i="${i}" class="${i === hi ? 'hi' : ''}">${esc(h.n.title)}<small>${esc(where(h.n))}</small></li>`).join('');
  res.classList.toggle('on', hits.length > 0);
}
q.addEventListener('input', () => {
  const v = q.value.trim().toLowerCase(); hi = 0;
  hits = v.length < 2 ? [] : IDX.filter(x => x.s.includes(v)).sort((a, b) => (b.n.full ? 1 : 0) - (a.n.full ? 1 : 0)).slice(0, 8);
  renderRes();
});
const pick = i => { const h = hits[i]; if (!h) return; hits = []; renderRes(); q.blur(); flyTo(h.n.id); listCtl && listCtl.leave(); };
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { hi = Math.min(hits.length - 1, hi + 1); renderRes(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); renderRes(); e.preventDefault(); }
  else if (e.key === 'Enter') pick(hi);
  else if (e.key === 'Escape') { hits = []; renderRes(); q.blur(); }
});
res.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
q.addEventListener('blur', () => setTimeout(() => { hits = []; renderRes(); }, 150));

/* ---------- reading page: everything about one card, with references ---------- */
const pageEl = $('#page'), pbody = $('#pbody');
let pageCard = null;
const full = cardList;  // written cards, in course order
const ROT = (arr, n) => arr.map((_, i) => arr[(i + n) % arr.length]);
const qstate = {};
const pcache = {};
function renderPage(c) {
  const f = c.full, i = full.indexOf(c);
  $('#pnum').textContent = `${f.l} · ${i + 1} of ${full.length}`;
  $('#pprev').disabled = i <= 0; $('#pnext').disabled = i >= full.length - 1;
  const fixU = window.bdU || (u => u);
  const base = new URL(fixU(f.u), new URL(ROOTP || './', location.href));
  const put = h => { if (pageCard !== c) return; pbody.innerHTML = h; if (window.bdPaint) window.bdPaint(); if (window.bdCalc) window.bdCalc(pbody); };
  if (pcache[c.id]) { put(pcache[c.id]); return; }
  pbody.innerHTML = `<article class="pg"><div class="pk">${esc(f.l)} · ${esc(c.parent.lab)} ${esc(c.parent.title)}</div><h2>${esc(c.title)}</h2><p class="lead">${esc(f.p)}</p><p class="mute">Loading the full page…</p></article>`;
  fetch(base.href).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => {
    const doc = new DOMParser().parseFromString(t, 'text/html'), a = (base.hash && doc.getElementById(base.hash.slice(1))) || doc.querySelector('article.art');
    if (!a) throw 0;
    a.querySelectorAll('a[href]').forEach(x => { const h = x.getAttribute('href'); if (h && !/^(https?:|#|mailto:)/.test(h)) x.setAttribute('href', fixU(new URL(h, base).href)); });
    a.querySelectorAll('[data-share],.mark-btn').forEach(x => x.remove && x.dataset.share !== undefined && x.remove());
    pcache[c.id] = `<div class="art-in"><p class="pk"><a href="${esc(base.href)}">Open as its own page ↗</a></p>${a.outerHTML}</div>`;
    put(pcache[c.id]);
  }).catch(() => fetch(new URL('assets/board/p/' + BD.key + '-' + (c.parent.parent.parent.n - 1) + '.json' + VQ, new URL(ROOTP || './', location.href)).href)
    .then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {  // the same full page, from the board's own copy
      const t = d[c.n]; if (!t) throw 0;
      const a = new DOMParser().parseFromString(t, 'text/html').body.firstElementChild;
      a.querySelectorAll('a[href]').forEach(x => { const h = x.getAttribute('href'); if (h && !/^(https?:|#|mailto:)/.test(h)) x.setAttribute('href', fixU(new URL(h, base).href)); });
      a.querySelectorAll('[data-share],.mark-btn').forEach(x => x.remove());
      pcache[c.id] = `<div class="art-in">${a.outerHTML}</div>`;
      put(pcache[c.id]);
    })).catch(() => {  // neither could be read: show everything the board holds for this card, never just the short line
    const dg = els[c.id] && els[c.id].querySelector('.dg'), fig = dg && dg.innerHTML ? `<h3>Diagram</h3><div class="pfig">${dg.innerHTML}</div>` : '';
    const fx = f.e.length ? `<h3>Formula</h3>${f.e.map(e => `<div class="eq">${esc(e)}</div>`).join('')}${f.y.length ? `<dl>${f.y.map(([a, m, u]) => `<dt>${esc(a)}</dt><dd>${esc(m)}${u ? ` <em>(${esc(u)})</em>` : ''}</dd>`).join('')}</dl>` : ''}` : '';
    const ex = f.x.length ? `<h3>Worked example</h3><ol class="ex">${f.x.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
    put(`<article class="pg"><div class="pk">${esc(f.l)} · ${esc(c.parent.lab)} ${esc(c.parent.title)}</div><h2>${esc(c.title)}</h2>
<h3>In plain words</h3><p class="lead">${esc(f.p)}</p>${f.t ? `<h3>Technical</h3><p>${cite(f.t)}</p>` : ''}${fx}${ex}${fig}
<p class="mute">References, self-check and the longer notes are on the card's own page${location.protocol === 'https:' && !/claudeusercontent|claude\.ai/.test(location.host) ? `: <a href="${esc(base.href)}">open it</a>` : ', which opens on bimdocs.in'}.</p></article>`);
  });
}
const cardByU = {}; full.forEach(c => { cardByU[c.full.u.split('#')[0].replace(/index\.html$/, '')] = c; });
pbody.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || /^(mailto:|#)/.test(a.getAttribute('href'))) return;
  let u; try { u = new URL(a.href, location.href); } catch (_) { return; }
  const root = new URL(ROOTP || './', location.href);
  if (u.origin !== root.origin) { a.target = '_blank'; a.rel = 'noopener'; return; }  // outside sources open in a new tab
  const rel = u.pathname.slice(root.pathname.length).replace(/index\.html$/, '');
  const hit = cardByU[rel];
  if (hit && hit !== pageCard) { e.preventDefault(); openPage(hit); }
  else if (/claudeusercontent|claude\.ai/.test(location.host)) { e.preventDefault(); pbody.scrollTop = 0; }  // the preview holds only part of the site: never leave it
});
function openPage(c, fly = true) {
  if (!c || !c.full) return;
  const wasOpen = !!pageCard, cur0 = HS();
  pageCard = c; renderPage(c); pbody.scrollTop = 0;
  if (window.bdMarkRead && window.bdMarkRead([c.full.i])) { readKey = ''; paintRead(); }
  pageEl.hidden = false; html.classList.add('reading');
  lastCard = c.id; store(BK + 'last', lastCard);
  if (!wasOpen) $('#pclose').focus({ preventScroll: true });
  record(c.id, fly && WIDE ? fitRect(c, 0.04) : viewNow(), wasOpen && cur0 && cur0.page);
  if (fly && WIDE) requestAnimationFrame(() => { if (pageCard === c && !restoring) flyTo(c); });
  paint();
}
function closePage(fromHistory) {
  if (!pageCard) return;
  const cur = HS();
  if (!fromHistory && cur && cur.page === pageCard.id && cur.d > 0) { history.back(); return; }  // closing a page you opened is a step back
  const c = pageCard; pageCard = null;
  html.classList.remove('reading', 'focus'); pageEl.hidden = true;
  if (!fromHistory) record(c.id, WIDE ? fitRect(c, 0.04) : viewNow());
  if (WIDE && !fromHistory) requestAnimationFrame(() => { if (!pageCard) flyTo(c); }); else paint();
}
const setFocus = on => { html.classList.toggle('focus', on); $('#pfocus').textContent = on ? 'Show board' : 'Focus'; $('#pfocus').setAttribute('aria-pressed', on); };
$('#pclose').onclick = () => closePage();
$('#pfocus').onclick = () => setFocus(!html.classList.contains('focus'));
$('#pprev').onclick = () => { const i = full.indexOf(pageCard); if (i > 0) openPage(full[i - 1]); };
$('#pnext').onclick = () => { const i = full.indexOf(pageCard); if (i < full.length - 1) openPage(full[i + 1]); };
function tick(c) { const li = c.parent.lbl && c.parent.lbl.querySelectorAll('li')[c.parent.kids.indexOf(c)]; if (li) li.classList.add('ok'); }


/* ---------- pan, zoom, pinch, click ---------- */
const ptrs = new Map();
let down = null, moved = false, pinch = null;
const hideHint = () => { $('#hint').style.opacity = 0; };
/* drag and drop: hold a card or a series for a moment (or switch on Move) and drag it somewhere else on the board */
let moveMode = false, held = null, holdT = 0;
const dragTarget = t => {
  if (!t.closest || t.closest('button,.tab,.chip,a,input')) return null;
  const cd = t.closest('.cd'), sr = t.closest('.sr');
  if (cd && CW * z >= 70) return nodes[cd.dataset.id];
  if (sr && sr.offsetWidth * z >= 36) return nodes[sr.dataset.id];
  return null;
};
function pickUp(n) {
  held = { n, x0: n.x, y0: n.y, sx: down.x, sy: down.y };
  els[n.id].classList.add('lift'); html.classList.add('lifting'); stage.classList.add('drag'); hideHint();
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
}
function moveHeld(cx, cy) {
  const n = held.n, nx = held.x0 + (cx - held.sx) / z, ny = held.y0 + (cy - held.sy) / z;
  if (n.kind === 'series') { shift(n, nx - n.x, ny - n.y); els[n.id].style.left = n.x + 'px'; els[n.id].style.top = n.y + 'px'; }
  else { n.x = nx; n.y = ny; els[n.id].style.left = (n.x - n.parent.x) + 'px'; els[n.id].style.top = (n.y - n.parent.y) + 'px'; }
  paint();
}
function dropHeld() {
  const n = held.n, e = els[n.id], g = 20;
  const gx = Math.round(n.x / g) * g, gy = Math.round(n.y / g) * g;
  if (n.kind === 'series') { shift(n, gx - n.x, gy - n.y); e.style.left = n.x + 'px'; e.style.top = n.y + 'px'; }
  else { n.x = gx; n.y = gy; e.style.left = (n.x - n.parent.x) + 'px'; e.style.top = (n.y - n.parent.y) + 'px'; }
  e.classList.remove('lift'); e.classList.add('moved', 'settle'); setTimeout(() => e.classList.remove('settle'), 520);
  html.classList.remove('lifting'); stage.classList.remove('drag');
  POS[n.id] = n.kind === 'series' ? [Math.round(n.x), Math.round(n.y)] : [Math.round(n.x - n.parent.x), Math.round(n.y - n.parent.y)];
  try { localStorage.setItem(POSK, JSON.stringify(POS)); } catch (x) {}
  $('#reset').hidden = false; toast((n.kind === 'series' ? 'Series' : 'Card') + ' moved. Reset puts everything back.');
  held = null;
}
let lastXY = [0, 0];
const toast = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); lastXY = [e.clientX, e.clientY];
  if (ptrs.size === 1) {
    down = { x: e.clientX, y: e.clientY, tx, ty, target: e.target, mid: e.button === 1, zoomDrag: e.button === 1 && (e.ctrlKey || e.metaKey), z0: z }; moved = false;
    if (down.mid) { e.preventDefault(); clearTimeout(holdT); }
  }
  if (ptrs.size === 2) { clearTimeout(holdT); flight = null; const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z, tx, ty, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; moved = true; }
});
stage.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  const top = stage.getBoundingClientRect().top;
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const nz = clamp(pinch.z * d / pinch.d, zMin, ZMAX), wx = (pinch.mx - pinch.tx) / pinch.z, wy = (pinch.my - top - pinch.ty) / pinch.z;
    z = nz; tx = mx - wx * z; ty = my - top - wy * z; paint(); hideHint(); return;
  }
  if (!down) return;
  lastXY = [e.clientX, e.clientY];
  if (held) { moveHeld(e.clientX, e.clientY); return; }
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (down.zoomDrag) {  // Ctrl + middle drag: zoom around where the drag started
    moved = true; flight = null; hideHint();
    const ax = down.x, ay = down.y - top, wx = (ax - down.tx) / down.z, wy = (ay - down.ty) / down.z;
    z = clamp(down.z * Math.exp(-dy * 0.008), zMin, ZMAX); tx = ax - wx * z; ty = ay - wy * z; paint(); return;
  }
  if (!moved && Math.hypot(dx, dy) > 5) {
    clearTimeout(holdT); moved = true; flight = null;
    if (moveMode && down.item) { pickUp(down.item); moveHeld(e.clientX, e.clientY); return; }
    down.tx = tx - dx; down.ty = ty - dy; stage.classList.add('drag'); hideHint();
  }
  if (moved) { tx = down.tx + dx; ty = down.ty + dy; paint(); }
});
const up = e => {
  clearTimeout(holdT);
  if (held) { ptrs.delete(e.pointerId); dropHeld(); if (!ptrs.size) down = null; return; }
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size) { const [p] = [...ptrs.values()]; down = { x: p[0], y: p[1], tx, ty }; return; }
  stage.classList.remove('drag');
  if (down && !moved && !down.mid) tap(down.target, e.clientX, e.clientY);
  down = null;
};
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', e => { clearTimeout(holdT); if (held) dropHeld(); ptrs.delete(e.pointerId); pinch = null; down = null; stage.classList.remove('drag'); });
stage.addEventListener('contextmenu', e => { if (e.target.closest('.cd,.sr')) e.preventDefault(); });
let lastTap = { t: 0, x: 0, y: 0, act: '', card: null };
const cardOf = t => { const el = t.closest && t.closest('.cd'); return el ? nodes[el.dataset.id] : null; };
function tap(t, x, y) {  // one click goes straight to what you aimed at; a double-click on any card opens it, at any zoom
  const now = performance.now(), dbl = now - lastTap.t < 350 && Math.hypot(x - lastTap.x, y - lastTap.y) < 30;
  if (dbl) {
    const c = lastTap.card || cardOf(t), act = lastTap.act; lastTap = { t: 0 };
    if (c && !(t.closest && t.closest('.tab,.rd,.chip,a,button,input'))) {
      if (c.full) { if (flight) { flight = null; } if (pageCard !== c) openPage(c); } else toast('This card is coming soon.');
      return;
    }
    if (act) return;  // the first click already moved: let it finish
    clickAt(t, true, x, y); return;
  }
  const card = cardOf(t), act = clickAt(t, false, x, y);
  lastTap = { t: now, x, y, act, card };
}
function clickAt(t, dbl, x, y) {
  if (t.closest && t.closest('.tab,.rd,.chip,a,button,input')) return 'ui';
  const el = t.closest && t.closest('[data-id]'), n = el && nodes[el.dataset.id];
  if (!n || n.kind === 'disc') { if (dbl) zoomOut(); return ''; }
  const chain = []; for (let k = n; k && k.kind !== 'disc'; k = k.parent) chain.unshift(k);
  const card = chain.find(k => k.kind === 'card'), ser = chain.find(k => k.kind === 'series');
  const onScreen = k => k.w * z;
  if (dbl && card) { if (card.full) openPage(card); else toast('This card is coming soon.'); return 'open'; }
  // a card you can read: open its full page beside the board (a card already filling the screen is read in place)
  if (card && card.full && onScreen(card) >= 56 && onScreen(card) < vw() * 0.7) { openPage(card); return 'open'; }
  // any series, however small on screen: straight to its cards in one click
  if (ser && onScreen(ser) < vw() * 0.5) { flyTo(ser); return 'in'; }
  // otherwise the phase or session that is not yet filling the screen
  const next = chain.find(k => k.kind !== 'card' && vw() / fitRect(k, 0.06)[2] > z * 1.25);
  if (next) { flyTo(next); return 'in'; }
  if (dbl) { zoomAround(x, y - stage.getBoundingClientRect().top, 2.5); return 'in'; }
  return '';
}
function zoomAround(sx, sy, k) {  // a smooth zoom into the point you double-clicked
  const wx = (sx - tx) / z, wy = (sy - ty) / z, nz = clamp(z * k, zMin, ZMAX), ww = vw() / nz, hh = (vh() - 134) / nz;
  flyTo({ x: wx - ww / 2, y: wy - hh / 2, w: ww, h: hh }, 0);
}
function zoomOut() {
  const [cx, cy] = viewNow(), d = deepestAt(cx, cy, 0.5);
  if (!d) { flyTo('arch', 0.02); return; }
  const p = d.parent || disc;
  flyTo(p, p === disc ? 0.02 : undefined);
}
stage.addEventListener('click', e => {
  const tb = e.target.closest('.tab');
  if (tb) { html.dataset.tab = tb.dataset.t; store(BK + 'tab', tb.dataset.t); return; }
  const rd = e.target.closest('.rd');
  if (rd) { openPage(nodes[rd.closest('[data-id]').dataset.id]); return; }
  const ch = e.target.closest('.chip');
  if (ch) { const n = nodes[ch.dataset.go]; if (n) { flyTo(n); if (pageCard && n.full) openPage(n, false); } }
});
/* wheel and trackpad, as in Figma and Miro: Ctrl (or ⌘) + wheel and a trackpad pinch zoom around the pointer,
   a plain wheel or two-finger scroll moves the board, Shift + wheel moves it sideways */
let zTarget = 0, zAnchor = null, zRaf = 0;
function zoomSmooth(sx, sy, k) {  // eases toward the new zoom, so notches of a wheel feel continuous
  flight = null;
  if (reduce) { zoomAt(sx, sy, k); return; }
  zTarget = clamp((zRaf ? zTarget : z) * k, zMin, ZMAX);
  zAnchor = [sx, sy];
  if (zRaf) return;
  const tick = () => {
    const [ax, ay] = zAnchor, nz = Math.abs(zTarget / z - 1) < 0.002 ? zTarget : z * Math.pow(zTarget / z, 0.28);
    const wx = (ax - tx) / z, wy = (ay - ty) / z; z = nz; tx = ax - wx * z; ty = ay - wy * z; draw();
    zRaf = z === zTarget ? 0 : requestAnimationFrame(tick);
  };
  zRaf = requestAnimationFrame(tick);
}
stage.addEventListener('wheel', e => {
  if (e.target.closest && e.target.closest('#page')) return;
  e.preventDefault(); flight = null; hideHint();   // the board zooms, never the whole browser page
  const top = stage.getBoundingClientRect().top;
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * unit, dy = e.deltaY * unit;
  if (e.ctrlKey || e.metaKey) {
    // a wheel notch sends about 100; a trackpad pinch sends many small steps
    const rate = Math.abs(dy) >= 40 ? 0.0024 : 0.011;
    zoomSmooth(e.clientX, e.clientY - top, Math.exp(-clamp(dy, -300, 300) * rate));
  } else if (e.shiftKey && !dx) { if (zRaf) { cancelAnimationFrame(zRaf); zRaf = 0; } tx -= dy; paint(); }
  else { if (zRaf) { cancelAnimationFrame(zRaf); zRaf = 0; } tx -= dx; ty -= dy; paint(); }
}, { passive: false });
// middle mouse: drag moves the board; Ctrl + middle drag zooms smoothly (drag up to zoom in)
stage.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // no autoscroll arrows
stage.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
$('#zin').onclick = () => { const v = viewNow(), k = 3; flyTo({ x: v[0] - v[2] / k / 2, y: v[1] - vh() / z / k / 2, w: v[2] / k, h: vh() / z / k }, 0); };
$('#zout').onclick = () => { const v = viewNow(), k = 3; flyTo({ x: v[0] - v[2] * k / 2, y: v[1] - vh() / z * k / 2, w: v[2] * k, h: vh() / z * k }, 0); };
$('#fit').onclick = () => flyTo('arch', 0.02);
/* list view: the same board as a plain outline, with a filter box.
   On a phone it is the main view: phases, sessions and series as readable rows, with the map one tap away.
   On a wider screen it is a panel beside the map, and a row flies to that series on the map. */
let listCtl = null;
(() => {
  const zc = $('#zc'); if (!zc) return;
  const PHONE = matchMedia('(max-width:640px)');
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'listb'; btn.textContent = 'List'; btn.setAttribute('aria-label', 'Show the board as a list'); btn.setAttribute('aria-expanded', 'false');
  zc.appendChild(btn);
  const box = document.createElement('div'); box.id = 'blist'; box.hidden = true; box.setAttribute('aria-label', 'Board as a list');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const pinIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>';
  const sessions = Object.values(nodes).filter(n => n.kind === 'session').length;
  const first = (() => { const p = PATH[0] && nodes[PATH[0][0]]; let n = p; while (n && n.kind !== 'series') n = n.parent; return n; })();
  const surl = s => SER[s.n] && SER[s.n].u ? ROOTP + SER[s.n].u : '';
  let h = `<div class="bl-top"><div class="bl-t"><h2>${esc(BD.title)}</h2><p>${DATA.length} phases · ${seriesCount} series · ${cardList.length} cards</p></div>
<div class="bl-seg" role="group" aria-label="How to show the board"><button type="button" data-v="list" aria-pressed="true">List</button><button type="button" data-v="map" aria-pressed="false">Map</button></div></div>`;
  if (first && surl(first)) h += `<p class="bl-new" hidden><a href="${esc(surl(first))}"><b>New here?</b> Start with ${esc(first.lab)}, ${esc(first.title)}</a><button type="button" class="bl-nx" aria-label="Hide this tip">&times;</button></p>`;
  h += '<div class="bl-h"><input type="search" id="blq" placeholder="Filter series and cards" aria-label="Filter series and cards" autocomplete="off"><button type="button" id="blx" aria-label="Close the list">&times;</button></div><div class="bl-b">';
  disc.kids.forEach(p => {
    h += `<section data-k="${p.id}"><h3><button type="button" data-go="${p.id}"><span class="bn">${p.n}</span><span class="bt">${esc(p.title)}</span>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}</button></h3>`;
    p.kids.forEach(s => {
      h += `<h4>${esc(s.title)}</h4><ul>`;
      s.kids.forEach(b => {
        const words = (b.title + ' ' + b.lab + ' ' + b.kids.map(c => c.title).join(' ')).toLowerCase(), u = surl(b);
        const meta = b.soon ? 'Coming soon' : `${b.kids.length} cards<span class="bl-rd" data-s="${b.id}"></span>`;
        h += `<li data-w="${esc(words)}"><${u ? `a href="${esc(u)}"` : 'span'} class="bl-s" data-go="${b.id}"><span class="bl-n">${esc(b.lab || b.n)}</span><span class="bl-tt">${esc(b.title)}</span><span class="bl-c">${meta}</span></${u ? 'a' : 'span'}>`
          + `<button type="button" class="bl-m" data-go="${b.id}" aria-label="Show ${esc(b.lab)} on the map" title="Show on the map">${pinIco}</button></li>`;
      });
      h += '</ul>';
    });
    h += '</section>';
  });
  box.innerHTML = h + '<p class="bl-none" hidden>No series or card has that in its name.</p></div>'; document.body.appendChild(box);
  const q = box.querySelector('#blq'), seg = box.querySelectorAll('.bl-seg button'), tip = box.querySelector('.bl-new');
  const pref = v => { try { if (v) localStorage.setItem('bd-bview', v); return localStorage.getItem('bd-bview') || ''; } catch (e) { return ''; } };
  const progress = () => {   // how many cards of each series you have read, from this device only
    const Rd = load('bd-read', {}), Ln = load('bd-learned', {});
    box.querySelectorAll('.bl-rd').forEach(e => { const s = nodes[e.dataset.s], n = s ? s.kids.filter(c => c.full && (Rd[c.full.i] || Ln[c.full.i])).length : 0; e.textContent = n ? ` · ${n} read` : ''; });
  };
  let asPage = false;
  // page: the list fills the screen under the header (phones). Panel: it opens beside the map (wider screens)
  const open = (v, page) => {
    asPage = !!(v && page); box.hidden = !v; html.classList.toggle('blpage', asPage); box.classList.toggle('page', asPage);
    btn.setAttribute('aria-expanded', v ? 'true' : 'false'); btn.classList.toggle('on', v && !asPage);
    seg.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (asPage ? 'list' : 'map') ? 'true' : 'false'));
    if (asPage) box.setAttribute('role', 'region'); else box.setAttribute('role', 'dialog');
    if (v) { progress(); if (tip) { let x = ''; try { x = localStorage.getItem('bd-tipx') || ''; } catch (e) {} tip.hidden = !!x || !!lastCard; } }
    if (v && !asPage) setTimeout(() => q.focus(), 30);
    if (!asPage) paint();
  };
  const toMap = () => { if (asPage) pref('map'); open(false); };
  btn.onclick = () => { if (PHONE.matches) { pref('list'); open(true, true); } else open(box.hidden); };
  box.querySelector('#blx').onclick = () => open(false);
  seg.forEach(b => b.onclick = () => { if (b.dataset.v === 'map') { toMap(); flyTo('arch', 0.02); } else { pref('list'); open(true, true); } });
  tip && tip.querySelector('.bl-nx').addEventListener('click', () => { tip.hidden = true; try { localStorage.setItem('bd-tipx', '1'); } catch (e) {} });
  box.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (!g) return;
    if (asPage && g.tagName === 'A') return;          // on a phone, a series row opens that series as a readable page
    e.preventDefault(); open(false); flyTo(g.dataset.go, 0.04);
  });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && !asPage) { e.stopPropagation(); open(false); btn.focus(); } });
  q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    box.querySelectorAll('li').forEach(li => { li.hidden = v.length && !v.every(w => li.dataset.w.indexOf(w) >= 0); });
    box.querySelectorAll('ul').forEach(ul => { const any = [...ul.children].some(li => !li.hidden); ul.hidden = !any; ul.previousElementSibling.hidden = !any; });
    let anyS = false; box.querySelectorAll('section').forEach(sec => { sec.hidden = ![...sec.querySelectorAll('li')].some(li => !li.hidden); anyS = anyS || !sec.hidden; });
    box.querySelector('.bl-none').hidden = anyS;
  });
  // leave the list when something else moves the map: a search pick, the guide, the Map button
  const leave = () => { if (asPage) open(false); };
  ['#fit', '#next', '#prev', '#bname', '#pathg'].forEach(s => { const e = $(s); e && e.addEventListener('click', leave); });
  listCtl = {
    leave,
    first: () => PHONE.matches && pref('') !== 'map',
    boot(restored) { if (PHONE.matches && !restored && pref('') !== 'map') open(true, true); },
    change() { if (asPage && !PHONE.matches) open(false); }
  };
  PHONE.addEventListener && PHONE.addEventListener('change', () => listCtl.change());
  addEventListener('pageshow', e => { if (e.persisted && !box.hidden) progress(); });
})();

$('#bname').onclick = () => flyTo('arch', 0.02);
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  if (e.key === 'Escape') { if (html.classList.contains('focus')) setFocus(false); else if (pageCard) closePage(); else zoomOut(); return; }
  if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey) { if (pageCard) setFocus(!html.classList.contains('focus')); else $('#fit').click(); return; }
  if (pageCard && e.target.closest && e.target.closest('#page') && e.key.startsWith('Arrow')) return;
  if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft') go(step - 1);
  else if (e.key === '+' || e.key === '=') $('#zin').click();
  else if (e.key === '-') $('#zout').click();
  else if (e.key === '0') $('#fit').click();
  else if (e.key === '/') { e.preventDefault(); q.focus(); }
});
setTimeout(() => hideHint(), 9000);
function boot() {
  const small = innerWidth <= 640, mxW = small ? 104 : 184, mxH = small ? 76 : 116, asp = WB.w / WB.h, mw = Math.min(mxW, mxH * asp);
  mm.style.width = Math.round(mw) + 'px'; mm.style.height = Math.round(mw / asp) + 'px'; document.documentElement.style.setProperty('--mmh', Math.round(mw / asp) + 'px');
  const v = fitRect(disc, 0.02); zFit = vw() / v[2]; zMin = zFit * 0.6;
  seen.forEach(id => els[id] && els[id].classList.add('seen'));
  const h0 = decodeURIComponent(location.hash.slice(1)), st = HS();
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem(VK) || 'null'); } catch (e) {}
  if (saved && (Date.now() - saved.t > 30 * 60 * 1000 || h0)) saved = null;
  const back = st && st.v ? st : saved;   // Back from a full card page, a reload, or returning to the board in this tab
  // a saved place only counts if it still lands on this board as it is now (an older layout, or a much wider screen, could leave an empty view)
  const okV = x => x && Array.isArray(x) && x.length === 3 && x.every(isFinite) && x[2] > 0 && x[2] <= v[2] * 2.5 && x[2] >= WB.w / 400
    && x[0] >= -WB.w * 0.1 && x[0] <= WB.w * 1.1 && x[1] >= -WB.h * 0.1 && x[1] <= WB.h * 1.1;
  if (back && back.v && !okV(back.v)) { back.v = null; if (back.page && nodes[back.page]) back.v = fitRect(nodes[back.page], 0.04); }
  let restored = false;
  if (back && back.v && back.v.every(isFinite)) {
    restored = true; setView(...back.v);
    if (back.page && nodes[back.page]) { restoring = true; openPage(nodes[back.page], false); restoring = false; }
    if (!st) { try { history.replaceState({ bd: 1, id: '', page: back.page || '', v: back.v, d: 0 }, ''); } catch (e) {} }
  } else if (nodes[h0]) {  // a shared address opens that place
    restored = true; const n = nodes[h0]; setView(...fitRect(n, n.kind === 'card' ? 0.04 : 0.06));
    if (n.full && n.kind === 'card') { restoring = true; openPage(n, false); restoring = false; }
    try { history.replaceState({ bd: 1, id: h0, page: n.full && n.kind === 'card' ? h0 : '', v: viewNow(), d: 0 }, ''); } catch (e) {}
  } else if (!reduce && !(listCtl && listCtl.first())) {
    try { history.replaceState({ bd: 1, id: '', page: '', v: v, d: 0 }, ''); } catch (e) {}
    setView(v[0], v[1] + v[2] * 0.06, v[2] * 0.62); draw();
    html.classList.add('intro'); world.querySelectorAll('.ph,.se').forEach((e, i) => e.style.setProperty('--i', i));
    setTimeout(() => flyTo('arch', 0.02), 120); setTimeout(() => html.classList.remove('intro'), 2600);
  } else { setView(...v); try { history.replaceState({ bd: 1, id: '', page: '', v: v, d: 0 }, ''); } catch (e) {} }
  showStep(); draw();
  listCtl && listCtl.boot(restored);
}
addEventListener('resize', () => {
  if (vw() < 2 || vh() < 2) return;
  const ok = isFinite(z) && z > 0 && isFinite(tx) && isFinite(ty);
  const v = ok ? viewNow() : null, f = fitRect(disc, 0.02); zFit = vw() / f[2]; zMin = zFit * 0.6;
  if (v && isFinite(v[2]) && v[2] > 0) setView(v[0], v[1], v[2]); else setView(...f);
  paint();
});
boot();
if (document.fonts) document.fonts.ready.then(paint);
})(0);
