/* bimdocs home: the office building beside the headline.
   Hover (or Enter) takes it apart into Structure, MEP, Architecture and BIM, drag (or the arrow keys) turns it,
   and a click lights one layer in the site orange; its name opens that board.
   Only on screens 1100px and wider with WebGL. three.js r128 (MIT) loads from this site, and only then.
   Anywhere else nothing loads and the headline stays centred. */
(function () {
'use strict';
var d = document, H = d.documentElement, hx = d.getElementById('hx'), el = d.getElementById('hxb');
if (!hx || !el) return;
var WIDE = matchMedia('(min-width:1100px)'), RM = matchMedia('(prefers-reduced-motion: reduce)'), started = false;
function still() { return RM.matches || H.classList.contains('mo-off'); }
function hasGL() { try { var c = d.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (x) { return false; } }
function fail() { hx.classList.remove('has-b'); el.hidden = true; }
function go() {
  if (started || !WIDE.matches) return;
  if (!hasGL()) { fail(); return; }
  started = true; hx.classList.add('has-b'); el.hidden = false;
  if (window.THREE) { run(); return; }
  var s = d.createElement('script'); s.src = el.dataset.three; s.async = true;
  s.onload = run; s.onerror = fail; d.head.appendChild(s);
}
function run() { try { init(); } catch (x) { fail(); } }
WIDE.addEventListener('change', go); go();

/* the block: 21.6 x 14.4 m on a 7.2 m grid, four storeys of 3.6 m; boxes and lines per discipline */
function makeBuilding() {
  var BX = 7.2, NX = 3, NZ = 2, FH = 3.6, NF = 4, W = BX * NX, D = BX * NZ, Hh = FH * NF, i, j, f, k, x, z, q;
  var L = { str: [], mep: [], arch: [], bim: [] }, LN = { str: [], mep: [], arch: [], bim: [] }, ox = -W / 2, oz = -D / 2;
  function b(k, x0, y0, z0, x1, y1, z1) { L[k].push([ox + Math.min(x0, x1), Math.min(y0, y1), oz + Math.min(z0, z1), ox + Math.max(x0, x1), Math.max(y0, y1), oz + Math.max(z0, z1)]); }
  function ln(k, x0, y0, z0, x1, y1, z1) { LN[k].push([ox + x0, y0, oz + z0, ox + x1, y1, oz + z1]); }
  var c = .5;
  for (i = 0; i <= NX; i++) for (j = 0; j <= NZ; j++) { x = i * BX; z = j * BX; b('str', x - 1, -1.4, z - 1, x + 1, -.8, z + 1); b('str', x - c / 2, -.8, z - c / 2, x + c / 2, Hh, z + c / 2); }
  for (f = 0; f <= NF; f++) { var y = f * FH; b('str', -.15, y - .22, -.15, W + .15, y, D + .15);
    if (f > 0) { for (j = 0; j <= NZ; j++) b('str', 0, y - .7, j * BX - .17, W, y - .22, j * BX + .17); for (i = 0; i <= NX; i++) b('str', i * BX - .17, y - .7, 0, i * BX + .17, y - .22, D); } }
  var cx0 = BX + .9, cx1 = BX + 4.6, cz0 = D - 4.2, cz1 = D - .45, t = .25;
  b('str', cx0, 0, cz0, cx1, Hh + 1.2, cz0 + t); b('str', cx0, 0, cz1 - t, cx1, Hh + 1.2, cz1); b('str', cx0, 0, cz0, cx0 + t, Hh + 1.2, cz1); b('str', cx1 - t, 0, cz0, cx1, Hh + 1.2, cz1);
  var rx = BX * 2 + 1.2, rz = D - 3.4;
  for (f = 1; f <= NF; f++) { var yy = f * FH - 1.25, mz = D / 2 - 1.2; b('mep', 1.2, yy, mz - .5, W - 1.2, yy + .5, mz + .5);
    for (k = 0; k < 5; k++) { x = 2.6 + k * 4; b('mep', x - .22, yy + .08, mz - 4.6, x + .22, yy + .38, mz - .5); b('mep', x - .22, yy + .08, mz + .5, x + .22, yy + .38, mz + 4.2); b('mep', x - .5, yy - .05, mz - 5.1, x + .5, yy + .08, mz - 4.1); b('mep', x - .5, yy - .05, mz + 3.9, x + .5, yy + .08, mz + 4.9); }
    b('mep', 1.2, yy + .15, mz + 1.2, W - 1.2, yy + .35, mz + 1.4); b('mep', 1.2, yy + .15, mz + 1.7, W - 1.2, yy + .35, mz + 1.9); b('mep', 1.2, yy + .55, mz - 1.6, W - 1.2, yy + .65, mz - .9); b('mep', rx, yy, mz + .5, rx + .6, yy + .5, rz); }
  b('mep', rx, 0, rz, rx + 1.4, Hh + .6, rz + .9); b('mep', rx + 1.7, 0, rz + .1, rx + 1.95, Hh + .6, rz + .35); b('mep', rx + 2.2, 0, rz + .1, rx + 2.45, Hh + .6, rz + .35);
  b('mep', 2, Hh, 2, 8.2, Hh + 2.3, 4.6); b('mep', 2.6, Hh + 2.3, 2.4, 4.2, Hh + 2.7, 4.2); b('mep', W - 6.4, Hh, 2, W - 2.2, Hh + 2, 5.2);
  for (k = 0; k < 2; k++) b('mep', W - 5.9 + k * 2, Hh + 2, 2.6, W - 4.5 + k * 2, Hh + 2.4, 4.6);
  b('mep', 8.2, Hh + 1.4, 3, rx + .7, Hh + 1.9, 3.6); b('mep', rx + .2, Hh + .6, 3, rx + .7, Hh + 1.9, rz);
  var e = .12, M = 1.8;
  for (f = 0; f < NF; f++) { var y0 = f * FH, y1 = y0 + FH;
    b('arch', -e - .15, y0, -e - .15, W + e + .15, y1, -.15); b('arch', -e - .15, y0, D + .15, W + e + .15, y1, D + e + .15); b('arch', -e - .15, y0, -.15, -.15, y1, D + .15); b('arch', W + .15, y0, -.15, W + e + .15, y1, D + .15);
    [y0 + .9, y1 - .25].forEach(function (v) { ln('arch', -.3, v, -.3, W + .3, v, -.3); ln('arch', -.3, v, D + .3, W + .3, v, D + .3); ln('arch', -.3, v, -.3, -.3, v, D + .3); ln('arch', W + .3, v, -.3, W + .3, v, D + .3); });
    for (x = M; x < W - .01; x += M) { ln('arch', x, y0, -.3, x, y1, -.3); ln('arch', x, y0, D + .3, x, y1, D + .3); }
    for (z = M; z < D - .01; z += M) { ln('arch', -.3, y0, z, -.3, y1, z); ln('arch', W + .3, y0, z, W + .3, y1, z); } }
  var p = 1.1;
  b('arch', -.3, Hh, -.3, W + .3, Hh + p, -.05); b('arch', -.3, Hh, D + .05, W + .3, Hh + p, D + .3); b('arch', -.3, Hh, -.05, -.05, Hh + p, D + .05); b('arch', W + .05, Hh, -.05, W + .3, Hh + p, D + .05);
  b('arch', W / 2 - 3.6, FH - .1, -3.2, W / 2 + 3.6, FH + .25, -.3); b('arch', W / 2 - 3.3, -.2, -3, W / 2 - 3.05, FH - .1, -2.75); b('arch', W / 2 + 3.05, -.2, -3, W / 2 + 3.3, FH - .1, -2.75);
  for (f = 0; f < NF; f++) { var r0 = f * FH + .3, r1 = (f + 1) * FH - .9;
    [[.4, .4, BX * 1.5 - .2, D - .4], [BX * 1.5 + .2, .4, W - .4, D / 2 - .2], [BX * 1.5 + .2, D / 2 + .2, W - .4, D - .4]].forEach(function (r) {
      var s = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
      for (q = 0; q < 4; q++) { var a = s[q], n = s[(q + 1) % 4]; ln('bim', a[0], r0, a[1], n[0], r0, n[1]); ln('bim', a[0], r1, a[1], n[0], r1, n[1]); ln('bim', a[0], r0, a[1], a[0], r1, a[1]); } }); }
  var S = [[-.4, -.4], [W + .4, -.4], [W + .4, D + .4], [-.4, D + .4]], Y0 = -.2, Y1 = Hh + p;
  for (q = 0; q < 4; q++) { var A = S[q], N = S[(q + 1) % 4]; ln('bim', A[0], Y0, A[1], N[0], Y0, N[1]); ln('bim', A[0], Y1, A[1], N[0], Y1, N[1]); ln('bim', A[0], Y0, A[1], A[0], Y1, A[1]); }
  for (f = 1; f < NF; f++) for (q = 0; q < 4; q++) { var A2 = S[q], N2 = S[(q + 1) % 4]; ln('bim', A2[0], f * FH, A2[1], N2[0], f * FH, N2[1]); }
  return { boxes: L, lines: LN, W: W, D: D };
}

function sm(a, b, v) { var t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }

function init() {
  var T = window.THREE, B = makeBuilding(), GAP = 19, D2R = Math.PI / 180;
  var LY = JSON.parse(el.dataset.layers), labs = d.createElement('div'), cv = d.createElement('canvas'), hint = d.createElement('div');
  labs.className = 'hxb-labs'; hint.className = 'hxb-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.textContent = (RM.matches ? 'Hover' : 'Scroll or hover') + ' to take it apart · drag to turn';
  cv.setAttribute('aria-hidden', 'true');
  var R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  el.appendChild(cv); el.appendChild(labs); el.appendChild(hint);
  var sel = null;
  LY.forEach(function (l, i) {
    l.i = i;
    var a = d.createElement('a'); a.className = 'hxb-lab'; a.href = l.u; a.tabIndex = -1;
    a.setAttribute('aria-label', 'Open the ' + l.n + ' board, ' + l.c);
    a.innerHTML = '<i>0' + (i + 1) + '</i><b></b><em></em>';
    a.querySelector('b').textContent = l.n; a.querySelector('em').textContent = '· ' + l.c + ' →';
    labs.appendChild(a); l.lab = a;
  });
  /* label sizes are read once (and again on resize, font load and a pick), never in the frame loop */
  var LW = 140;
  function measure() { LW = 0; LY.forEach(function (l) { l.w = l.lab.offsetWidth || 140; l.h = l.lab.offsetHeight || 28; LW = Math.max(LW, l.w); }); need = true; }
  function pick(k) { sel = (k && k === sel) ? null : k; LY.forEach(function (l) { l.lab.classList.toggle('sel', l.k === sel); }); measure(); recolor(); }

  var scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1000), meshes = [], L = {};
  var FACES = [[[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0], 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], .2],
    [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1], .07], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], .07],
    [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], .14], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0], .14]];
  var EDG = [[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]];
  LY.forEach(function (l) {
    var g = new T.Group(); scene.add(g); var o = { g: g, bb: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }; L[l.k] = o;
    function grow(x, y, z) { var b = o.bb; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z; }
    var bx = B.boxes[l.k], ln = B.lines[l.k], seg = [];
    if (bx.length) {
      var n = bx.length * 36, pos = new Float32Array(n * 3), sh = new Float32Array(n), p = 0, q = 0;
      bx.forEach(function (b) {
        var X = [b[0], b[3]], Y = [b[1], b[4]], Z = [b[2], b[5]]; grow(b[0], b[1], b[2]); grow(b[3], b[4], b[5]);
        FACES.forEach(function (f) { [0, 1, 2, 0, 2, 3].forEach(function (ix) { var c = f[ix]; pos[p++] = X[c[0]]; pos[p++] = Y[c[1]]; pos[p++] = Z[c[2]]; sh[q++] = f[4]; }); });
        EDG.forEach(function (e) { seg.push(X[e[0]], Y[e[1]], Z[e[2]], X[e[3]], Y[e[4]], Z[e[5]]); });
      });
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
      o.sh = sh; o.fill = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      o.fill.userData.k = l.k; g.add(o.fill); meshes.push(o.fill);
    }
    ln.forEach(function (s) { seg.push(s[0], s[1], s[2], s[3], s[4], s[5]); grow(s[0], s[1], s[2]); grow(s[3], s[4], s[5]); });
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(seg, 3));
    var dash = l.k === 'bim';
    o.mat = dash ? new T.LineDashedMaterial({ dashSize: .45, gapSize: .3, transparent: true }) : new T.LineBasicMaterial({ transparent: true });
    o.lines = new T.LineSegments(lg, o.mat); if (dash) o.lines.computeLineDistances(); g.add(o.lines);
    if (!bx.length) {
      var b = o.bb, pg = new T.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]); pg.translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
      o.fill = new T.Mesh(pg, new T.MeshBasicMaterial({ visible: false })); o.fill.userData.k = l.k; g.add(o.fill); meshes.push(o.fill);
    }
  });

  /* colours come from the page: --bg, --fg and --glow; the picked layer turns orange, the rest step back */
  var bgC, inkC, accC, need = true;
  function css(v, f) { var s = getComputedStyle(H).getPropertyValue(v).trim(); try { return new T.Color(s || f); } catch (x) { return new T.Color(f); } }
  function recolor() {
    bgC = css('--bg', '#ffffff'); inkC = css('--fg', '#111111');
    var g = getComputedStyle(H).getPropertyValue('--glow').trim().split(/[\s,]+/).map(Number);
    accC = g.length === 3 && g.every(isFinite) ? new T.Color(g[0] / 255, g[1] / 255, g[2] / 255) : new T.Color('#ff7028');
    var dk = H.dataset.theme === 'dark', kk = dk ? .36 : .5;
    LY.forEach(function (l) {
      var o = L[l.k], me = sel === l.k, dim = sel && !me;
      o.mat.color.copy(me ? accC : dim ? bgC.clone().lerp(inkC, dk ? .32 : .28) : (l.k === 'bim' ? bgC.clone().lerp(inkC, .6) : inkC));
      if (o.sh) { var base = me ? bgC.clone().lerp(accC, .12) : bgC, c = o.fill.geometry.attributes.color, a = c.array, t = new T.Color();
        for (var i = 0; i < o.sh.length; i++) { t.copy(base).lerp(inkC, o.sh[i] * kk * (dim ? .4 : 1)); a[i * 3] = t.r; a[i * 3 + 1] = t.g; a[i * 3 + 2] = t.b; } c.needsUpdate = true; }
    });
    need = true;
  }
  new MutationObserver(recolor).observe(H, { attributes: true, attributeFilter: ['data-theme'] });

  /* view state: open = taken apart. A mouse opens it by hovering, a pen or touch by tapping */
  var yaw = 38 * D2R, yawT = yaw, EL = 30 * D2R, e = 0, open = false, hover = false, touched = false, W = 1, Hh = 1, t0 = performance.now();
  var rad = Math.hypot(B.W + 1.2, B.D + 1.2) / 2, dir = new T.Vector3(), tgt = new T.Vector3(), v = new T.Vector3();
  function size() { var r = el.getBoundingClientRect(); W = Math.max(1, r.width); Hh = Math.max(1, r.height); R.setSize(W, Hh, false); measure(); }
  if (window.ResizeObserver) new ResizeObserver(size).observe(el); else addEventListener('resize', size);
  size();
  /* scrolling the page takes it apart: fully apart within the first eighth of a screen of scrolling, so it is apart while still in view */
  function scr() { if (still()) return 0; return sm(0, .11, (window.scrollY || H.scrollTop) / Math.max(1, innerHeight)); }
  function want() { return (open || hover || sel) ? 1 : 0; }
  function target() { return Math.max(want(), scr()); }
  function place() {
    var yMin = -1.4, yMax = -1e9;
    LY.forEach(function (l) { var o = L[l.k], y = l.i * GAP * e; o.g.position.y = y; if (l.k !== 'bim' || e > .02) yMax = Math.max(yMax, o.bb[4] + y); });
    var labPx = e * Math.min(LW + 24, W * .5), botPx = 40; /* room on the right for the widest label, so no label sits over the building */
    var vh = (yMax - yMin) * Math.cos(EL) + 2 * rad * Math.sin(EL), vw = 2 * rad;
    var hh = Math.max(vh * 1.06 * Hh / (2 * Math.max(80, Hh - botPx)), 1.06 * vw * Hh / (2 * Math.max(80, W - labPx)));
    var wpp = 2 * hh / Hh, asp = W / Hh, sx = labPx / 2 * wpp, sy = botPx / 2 * wpp;
    cam.left = -hh * asp + sx; cam.right = hh * asp + sx; cam.top = hh - sy; cam.bottom = -hh - sy;
    tgt.set(0, (yMin + yMax) / 2, 0);
    dir.set(Math.cos(EL) * Math.sin(yaw), Math.sin(EL), Math.cos(EL) * Math.cos(yaw));
    cam.position.copy(tgt).addScaledVector(dir, 300); cam.lookAt(tgt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    var bo = sm(.25, .7, e); L.bim.mat.opacity = bo; L.bim.g.visible = bo > .01;
  }
  function toScreen(x, y, z) { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; }
  function labels() {
    LY.forEach(function (l) {
      var b = L[l.k].bb, y = l.i * GAP * e, mx = -1e9, mn = 1e9, sy = 0;
      for (var i = 0; i < 8; i++) { var s = toScreen(i & 1 ? b[3] : b[0], (i & 2 ? b[4] : b[1]) + y, i & 4 ? b[5] : b[2]); if (s[0] > mx) mx = s[0]; if (s[0] < mn) mn = s[0]; sy += s[1] / 8; }
      var lb = l.lab, on = e > .55 && !(l.k === 'bim' && e < .7); lb.classList.toggle('on', on); lb.tabIndex = on ? 0 : -1;
      var w = l.w, x = Math.min(mx + 4, W - 2 - w);
      lb.style.transform = 'translate(' + Math.round(Math.max(0, x)) + 'px,' + Math.round(sy - l.h / 2) + 'px)';
    });
  }

  /* hover or tap to take apart, drag to turn, click a layer to light it up */
  var ray = new T.Raycaster(), nd = new T.Vector2(), down = null;
  function hitAt(cx, cy) {
    var r = cv.getBoundingClientRect(); nd.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    scene.updateMatrixWorld(); ray.setFromCamera(nd, cam);
    var h = ray.intersectObjects(meshes.filter(function (m) { return m.userData.k !== 'bim' || e > .5; }), false)[0];
    if (h) return h.object.userData.k;
    /* a click in the gap between taken-apart layers picks the nearest layer on screen */
    if (e < .5) return null;
    var px = cx - r.left, py = cy - r.top, best = null, bd = 1e9;
    LY.forEach(function (l) {
      var b = L[l.k].bb, y = l.i * GAP * e, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var i = 0; i < 8; i++) { var s = toScreen(i & 1 ? b[3] : b[0], (i & 2 ? b[4] : b[1]) + y, i & 4 ? b[5] : b[2]); x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
      if (px < x0 - 10 || px > x1 + 10) return;
      var dd = py < y0 ? y0 - py : py > y1 ? py - y1 : 0;
      if (dd < bd) { bd = dd; best = l.k; }
    });
    return bd < 40 ? best : null;
  }
  function past() { return hx.classList.contains('past'); }
  el.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse' && !past()) { hover = true; need = true; } });
  el.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !down) { hover = false; need = true; } });
  el.addEventListener('pointerdown', function (ev) { if (ev.button) return; if (ev.target.closest && ev.target.closest('.hxb-lab')) return; down = { x: ev.clientX, y: ev.clientY, yaw: yawT, id: ev.pointerId, moved: false, type: ev.pointerType }; });
  el.addEventListener('pointermove', function (ev) {
    if (!down || ev.pointerId !== down.id) return; var dx = ev.clientX - down.x, dy = ev.clientY - down.y;
    if (!down.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { down.moved = true; touched = true; el.classList.add('drag'); try { el.setPointerCapture(ev.pointerId); } catch (x) {} }
    if (down.moved) { yawT = down.yaw + dx * .009; need = true; }
  });
  function up(ev) {
    if (!down || ev.pointerId !== down.id) return; var dn = down; down = null; el.classList.remove('drag');
    if (ev.type !== 'pointerup' || dn.moved || Math.abs(ev.clientY - dn.y) >= 8) return;
    touched = true;
    if (e < .5) { open = true; need = true; return; }
    var k = hitAt(ev.clientX, ev.clientY);
    if (k) pick(k); else { if (sel) pick(null); if (dn.type !== 'mouse') open = false; }
    need = true;
  }
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); touched = true; yawT += (ev.key === 'ArrowLeft' ? -1 : 1) * 15 * D2R; need = true; }
    else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === el) { ev.preventDefault(); touched = true; open = !open; if (!open && sel) pick(null); need = true; }
    else if (ev.key === 'Escape') { open = false; hover = false; if (sel) pick(null); need = true; }
  });
  d.addEventListener('pointerdown', function (ev) { if (!el.contains(ev.target) && (open || sel)) { open = false; if (sel) pick(null); need = true; } });

  /* draw only while the building is on screen and the headline has not scrolled away */
  var vis = true, raf = 0, lastE = -1, hintOff = false;
  function wake() { if (!raf && vis) raf = requestAnimationFrame(tick); }
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; wake(); }).observe(el);
  addEventListener('scroll', wake, { passive: true });
  cv.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); cancelAnimationFrame(raf); raf = 0; vis = false; fail(); });
  function tick(now) {
    raf = 0; if (!vis || el.hidden) return;
    if (past() && (open || hover || sel)) { open = false; hover = false; if (sel) pick(null); }
    var st = still(), eT = target();
    e = st ? eT : e + (eT - e) * .12; if (Math.abs(eT - e) < .0005) e = eT;
    if (!touched && !st && !past()) yawT = (38 + 7 * Math.sin((now - t0) / 1000 * .32)) * D2R;
    yaw = st ? yawT : yaw + (yawT - yaw) * .18;
    var moving = Math.abs(e - lastE) > 1e-4 || Math.abs(yawT - yaw) > 1e-4;
    if (moving || need || (!touched && !st && !past())) { place(); R.render(scene, cam); labels(); lastE = e; need = false; }
    if (!hintOff && (touched || e > .9)) { hintOff = true; hint.style.opacity = '0'; }
    if (moving || !past()) raf = requestAnimationFrame(tick);
  }
  recolor(); measure(); if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  el.classList.add('ready'); wake();
}
})();
