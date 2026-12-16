/* bimdocs home: the thread scene and the four discipline cards */
(() => {
  const $ = s => document.querySelector(s);
  const scene = $('#scene');
  if (!scene) return;
  const cv = $('#threads'), ctx = cv.getContext('2d');
  const img = $('#fig'), figWrap = $('#figwrap');
  const tagsEl = $('#tags');
  const MOT = (() => { try { return localStorage.getItem('bd-motion') || ''; } catch (e) { return ''; } })();
  const reduce = MOT === 'off' || (MOT !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const small = () => innerWidth < 700;
  let W = 0, H = 0, DPR = 1, t0 = performance.now();
  let mx = 0, my = 0, smx = 0, smy = 0, prog = 0, sprog = 0;
  const TAGS = JSON.parse($('#tagdata').textContent);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* the fists, as fractions of the figure picture */
  const FIST = { L: [.221, .33], R: [.857, .33] };
  function handPt(side) {
    const q = img.getBoundingClientRect(), r = scene.getBoundingClientRect();
    if (!q.width) return [W / 2, H / 2];
    return [q.left - r.left + q.width * FIST[side][0], q.top - r.top + q.height * FIST[side][1]];
  }

  /* threads */
  let threads = [], dust = [], pulses = [];
  const tagShift = [];
  function build() {
    const n = small() ? 46 : 96;
    threads = [];
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 'R' : 'L';
      const base = side === 'R' ? 0 : Math.PI;
      const spread = rnd(-1.25, 1.05);            // mostly sideways and up
      const ang = side === 'R' ? base + spread : base - spread;
      threads.push({ side, ang, z: rnd(.25, 1), len: rnd(.75, 1.25), ph: rnd(0, 6.28), sp: rnd(.4, 1.1), amp: rnd(18, 70), w: rnd(.5, 1.6), g: 0, tag: -1 });
    }
    // labelled threads: one per topic, ending inside the screen
    TAGS.forEach((tg, k) => {
      if (small() && tg.px == null) return;
      const fx = small() ? tg.px : tg.x, fy = small() ? tg.py : tg.y;
      threads.push({ side: tg.s, ang: Math.atan2(fy - .5, fx - .5), z: 1, len: 1, ph: rnd(0, 6.28), sp: .5, amp: 26, w: 1.5, tag: k, fixed: true, fx, fy });
    });
    threads.forEach(t => { t.g = Math.min(3, Math.floor(((Math.cos(t.ang) + 1) / 2) * 4 * 0.999)); });
    dust = Array.from({ length: small() ? 60 : 140 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(.15, 1), r: rnd(.4, 1.6), v: rnd(.002, .01) }));
    pulses = [];
    tagsEl.innerHTML = TAGS.map((tg, k) => (small() && tg.px == null) ? '' : `<a class="tg" href="${tg.u}" data-k="${k}"><span><b>${tg.n}</b>${tg.t}</span></a>`).join('');
  }
  function resize() {
    DPR = Math.min(2, devicePixelRatio || 1);
    W = scene.clientWidth; H = scene.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  const sprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,246,226,1)'); r.addColorStop(.22, 'rgba(255,204,128,.6)'); r.addColorStop(1, 'rgba(255,160,60,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
  })();
  function endPoint(t, hx, hy, time) {
    const R = Math.hypot(W, H) * 0.62 * t.len;
    let ex = W / 2 + Math.cos(t.ang) * R, ey = H * 0.52 + Math.sin(t.ang) * R * 0.9;
    if (t.fixed) { ex = t.fx * W; ey = t.fy * H; }
    ex += smx * 46 * t.z; ey += smy * 30 * t.z;
    // gather: on scroll, every thread is pulled to one of four points, the four discipline cards below
    const g = ease(clamp((sprog - .25) / .6, 0, 1));
    if (g > 0) {
      const gx = W * (0.125 + 0.25 * t.g), gy = H * 1.08;
      ex = lerp(ex, gx, g); ey = lerp(ey, gy, g);
    }
    return [ex, ey];
  }
  function bez(p0, p1, p2, p3, u) {
    const v = 1 - u;
    return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
  }
  function frame(now) {
    const time = (now - t0) / 1000;
    smx += (mx - smx) * .06; smy += (my - smy) * .06; sprog += (prog - sprog) * .12;
    // a slow braced pull; the figure sinks back a little as the threads gather
    const pull = reduce ? 0 : Math.sin(time * 0.9) * 3, gather = ease(clamp((sprog - .25) / .6, 0, 1));
    figWrap.style.transform = `translate(-50%,0) translate(${(smx * -12).toFixed(1)}px,${(smy * -6 + pull + sprog * 40).toFixed(1)}px) scale(${(1 - sprog * .12).toFixed(3)})`;
    const hands = { L: handPt('L'), R: handPt('R') };

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // dust, three depths
    ctx.globalCompositeOperation = 'source-over';
    for (const d of dust) {
      d.y -= d.v * 0.06 * d.z; if (d.y < -0.02) d.y = 1.02;
      const x = d.x * W + smx * 60 * d.z, y = d.y * H + smy * 40 * d.z;
      ctx.globalAlpha = .1 + .4 * d.z; ctx.fillStyle = d.z > .7 ? '#ffd79a' : '#c9b48f';
      ctx.beginPath(); ctx.arc(x, y, d.r * d.z + .2, 0, 6.283); ctx.fill();
    }
    // glow at the hands
    ctx.globalCompositeOperation = 'lighter';
    for (const s of ['L', 'R']) {
      const [hx, hy] = hands[s], k = 70 + Math.sin(time * 2 + (s === 'L' ? 0 : 1.5)) * 10;
      ctx.globalAlpha = .55; ctx.drawImage(sprite, hx - k, hy - k, 2 * k, 2 * k);
    }
    // threads
    const tagPos = [];
    for (const t of threads) {
      const [hx, hy] = hands[t.side];
      let [ex, ey] = endPoint(t, hx, hy, time);
      if (t.tag >= 0) { tagPos[t.tag] = [ex, ey]; const sh = tagShift[t.tag]; if (sh) { ex += sh[0]; ey += sh[1]; } }
      const dx = ex - hx, dy = ey - hy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const tense = .5 + .5 * Math.sin(time * t.sp * .7 + t.ph);           // threads go slack and taut, as if pulled
      const a1 = Math.sin(time * t.sp + t.ph) * t.amp * (1 - tense * .8) * (1 - gather * .7);
      const a2 = Math.cos(time * t.sp * .8 + t.ph) * t.amp * 1.3 * (1 - tense * .8) * (1 - gather * .7);
      const p0 = [hx, hy], p1 = [hx + dx * .3 + nx * a1, hy + dy * .3 + ny * a1], p2 = [hx + dx * .7 + nx * a2, hy + dy * .7 + ny * a2], p3 = [ex, ey];
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], ex, ey);
      ctx.strokeStyle = '#ffb347';
      ctx.globalAlpha = (t.tag >= 0 ? .14 : .07) * (0.5 + t.z); ctx.lineWidth = t.w * 6; ctx.stroke();
      ctx.strokeStyle = t.z > .6 ? '#ffe6b8' : '#f3c98a';
      ctx.globalAlpha = (t.tag >= 0 ? .85 : .22 + .5 * t.z) * (0.6 + .4 * tense); ctx.lineWidth = t.w * (t.tag >= 0 ? 1.1 : .8); ctx.stroke();
      t.p = [p0, p1, p2, p3];
      // light pulses travel from the far end to the hand: research being pulled in
      if (!reduce && Math.random() < (small() ? .008 : .014)) pulses.push({ t, u: 1, v: rnd(.25, .6) });
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.u -= p.v / 60;
      if (p.u <= 0 || !p.t.p) { pulses.splice(i, 1); continue; }
      const [x, y] = bez(...p.t.p, p.u), k = 10 + 8 * p.t.z;
      ctx.globalAlpha = .9 * Math.min(1, p.u * 4); ctx.drawImage(sprite, x - k, y - k, 2 * k, 2 * k);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // topic tags sit at the ends of the labelled threads
    const to = 1 - clamp((sprog - .2) / .3, 0, 1);
    tagsEl.style.opacity = to; tagsEl.style.visibility = to < .02 ? 'hidden' : 'visible';
    if (to > .02) placeTags(tagPos);
    // headline steps with the scroll
    document.querySelectorAll('.say').forEach(e => {
      const a = +e.dataset.a, b = +e.dataset.b, o = clamp(Math.min((sprog - a) / .08, (b - sprog) / .08), 0, 1);
      e.style.opacity = o; e.style.transform = `translateY(${(1 - o) * 16}px)`; e.style.visibility = o < .02 ? 'hidden' : 'visible';
    });
    if (!reduce) requestAnimationFrame(frame);
  }
  /* keep every topic tag clear of the headline block, the top bar, the figure and the other tags */
  const sr = () => scene.getBoundingClientRect();
  function keepOut() {
    const r = sr(), out = [], pad = 14;
    const push = (q, p = pad) => { if (q.width && q.height) out.push([q.left - r.left - p, q.top - r.top - p, q.right - r.left + p, q.bottom - r.top + p]); };
    const top = $('.scene-top'); if (top) push(top.getBoundingClientRect(), 8);
    document.querySelectorAll('.say').forEach(e => {
      if (e.style.visibility === 'hidden') return;
      for (const c of e.children) { const g = document.createRange(); g.selectNodeContents(c); push(g.getBoundingClientRect()); }
    });
    const q = img.getBoundingClientRect();
    if (q.width) push({ left: q.left + q.width * .3, right: q.right - q.width * .3, top: q.top + q.height * .08, bottom: q.bottom - q.height * .1, width: 1, height: 1 }, 0);
    return out;
  }
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  function placeTags(tagPos) {
    const out = keepOut(), placed = [];
    tagsEl.querySelectorAll('.tg').forEach((e, k) => {
      const p = tagPos[k]; if (!p) return;
      const w = e.offsetWidth, h = e.offsetHeight, hw = w / 2, hh = h / 2;
      const fit = (x, y) => [clamp(x, hw + 10, W - hw - 10), clamp(y, hh + 10, H - hh - 10)];
      const box = (x, y) => [x - hw, y - hh, x + hw, y + hh];
      const free = (x, y) => { const b = box(x, y); return !out.some(o => hit(b, o)) && !placed.some(o => hit(b, o)); };
      let [x, y] = fit(p[0], p[1]), ok = free(x, y);
      if (!ok) {
        // try the nearest clear spot: just above, below, left or right of whatever it would cover
        const cands = [];
        for (const o of [...out, ...placed]) {
          if (!hit(box(x, y), o)) continue;
          cands.push([x, o[1] - hh - 2], [x, o[3] + hh + 2], [o[0] - hw - 2, y], [o[2] + hw + 2, y]);
        }
        let best = null, bd = 1e9;
        for (const c of cands) {
          const [cx, cy] = fit(c[0], c[1]);
          if (!free(cx, cy)) continue;
          const d = Math.hypot(cx - x, cy - y);
          if (d < bd) { bd = d; best = [cx, cy]; }
        }
        if (best && bd < Math.max(W, H) * .35) { [x, y] = best; ok = true; }
      }
      if (!ok) { e.style.visibility = 'hidden'; e.tabIndex = -1; tagShift[k] = null; return; }
      e.style.visibility = ''; e.removeAttribute('tabindex');
      tagShift[k] = [x - p[0], y - p[1]];
      placed.push(box(x, y).map((v, i) => v + (i < 2 ? -8 : 8)));
      e.style.transform = `translate(${(x - hw).toFixed(1)}px,${(y - hh).toFixed(1)}px)`;
    });
  }
  function onScroll() {
    const r = scene.parentElement.getBoundingClientRect(), span = r.height - innerHeight;
    prog = clamp(-r.top / Math.max(1, span), 0, 1);
    if (reduce) requestAnimationFrame(frame);
  }
  addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = clamp(e.gamma / 30, -1, 1); my = clamp((e.beta - 40) / 30, -1, 1); }, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { resize(); onScroll(); if (reduce) requestAnimationFrame(frame); });
  resize(); build(); onScroll();
  requestAnimationFrame(frame);

  /* the four cards: tilt in 3D under the pointer */
  document.querySelectorAll('.dc').forEach(c => {
    c.addEventListener('pointermove', e => {
      if (reduce || e.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
      c.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); c.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
  });
})();
