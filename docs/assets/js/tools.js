/* bimdocs calculators. Results update as you type. Every result shows its working, a BIM note and a check mode. */
(function () {
  var S3 = Math.sqrt(3), PI = Math.PI;
  function f(x, dp) {
    if (x === null || x === undefined || !isFinite(x)) return '–';
    var a = Math.abs(x), d = dp !== undefined ? dp : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3;
    return x.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace(/^-/, '\u2212');
  }
  /* survey coordinates: no digit grouping, true minus, as a total station or Revit shows them */
  function fc(x, dp) {
    if (x === null || x === undefined || !isFinite(x)) return '–';
    return x.toFixed(dp !== undefined ? dp : 3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^-/, '\u2212');
  }
  function u(x, unit, dp) { return '<b>' + f(x, dp) + '</b>' + (unit ? ' ' + unit : ''); }
  var BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];
  function nextUp(x, list) { for (var i = 0; i < list.length; i++) if (list[i] >= x - 1e-9) return list[i]; return NaN; }
  function ok(c) { return c ? '<span class="tk ok">OK</span>' : '<span class="tk no">Fails</span>'; }

  /* i: inputs. Number: [key, label, unit, default, hint]. Choice: [key, label, '', default, null, [[value, text], ...]].
     run(v) returns { main: [label, value, unit, dp], stats: [[label, value, unit, dp]], status: [ok, text], steps: [html], bim: [html], vals: {key: number} }
     chk: values a checker can compare: [key, label, unit] */
  var T = {};
  /* arch calculators */
  function archTk(s) { return s === true ? '<span class="tk ok">OK</span>' : s ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'; }
  function archPt(x, y) { return x.toFixed(1) + ',' + y.toFixed(1); }
  function archSafe(s) { return /NaN|Infinity|undefined/.test(s) ? '' : s; }
  Object.assign(T, {
    stair: (function () {
      function lim(use) { return use === 'res' ? [190, 250] : [150, 300]; }
      function useTxt(use) { return use === 'res' ? 'residential' : 'other buildings'; }
      /* one flight to scale: bottom floor, n risers, top landing */
      function prof(n, R, T, Ld, top, foot) {
        n = Math.max(1, Math.min(Math.round(n), 60)); R = Math.max(R, 1); T = Math.max(T, 1); Ld = Math.max(Ld, 1);
        var run = 2 * Ld + (n - 1) * T, rise = n * R, s = Math.min(280 / run, 112 / rise), x0 = 160 - run * s / 2, yG = 160;
        function X(mm) { return x0 + mm * s; } function Y(mm) { return yG - mm * s; }
        var p = [archPt(X(Ld), Y(0))], x = Ld;
        for (var i = 1; i <= n; i++) { p.push(archPt(X(x), Y(i * R))); if (i < n) { p.push(archPt(X(x + T), Y(i * R))); x += T; } }
        p.push(archPt(X(x), Y(0)));
        var slab = Math.max(150 * s, 3);
        return archSafe('<svg viewBox="0 0 320 200" role="img" aria-label="Stair flight profile with ' + n + ' risers of ' + f(R, 1) + ' millimetres and ' + f(T, 0) + ' millimetre treads">' +
          '<polygon class="ar" points="' + p.join(' ') + '"/>' +
          '<rect class="sf sk" x="' + X(x).toFixed(1) + '" y="' + Y(rise).toFixed(1) + '" width="' + (Ld * s).toFixed(1) + '" height="' + slab.toFixed(1) + '"/>' +
          (n > 1 ? '<line class="dsh" x1="' + X(Ld).toFixed(1) + '" y1="' + Y(R).toFixed(1) + '" x2="' + X(x).toFixed(1) + '" y2="' + Y(rise).toFixed(1) + '"/>' : '') +
          '<line class="sk" x1="' + X(0).toFixed(1) + '" y1="' + yG + '" x2="' + X(run).toFixed(1) + '" y2="' + yG + '"/>' +
          '<text class="b" x="160" y="22" text-anchor="middle">' + top + '</text>' +
          '<text x="160" y="' + (yG + 16) + '" text-anchor="middle">' + foot + '</text>' +
          '<text class="lg" x="160" y="194" text-anchor="middle">orange flight, grey landing, dashed pitch</text></svg>');
      }
      return {
        lab: 'Plan the stair',
        pre: [['Flat, 3 m floors', { use: 'res', lay: 'dog', H: 3000, Rt: 160, Tr: 300, W: 1000, Ld: 1200, nmax: 15 }],
              ['Office, 3.6 m floors', { use: 'oth', lay: 'dog', H: 3600, Rt: 150, Tr: 300, W: 1500, Ld: 1500, nmax: 15 }],
              ['Mall, 350 mm treads', { use: 'oth', lay: 'dog', H: 4500, Rt: 150, Tr: 350, W: 2000, Ld: 2000, nmax: 15 }],
              ['Straight stair in a duplex', { use: 'res', lay: 'str', H: 3000, Rt: 175, Tr: 250, W: 900, Ld: 1000, nmax: 15 }]],
        i: [['use', 'Building', '', 'res', null, [['res', 'Residential'], ['oth', 'Other']]],
            ['lay', 'Layout', '', 'dog', null, [['dog', 'Dog-leg'], ['str', 'Straight']]],
            ['H', 'Floor to floor, H', 'mm', 3000], ['Rt', 'Target riser, Rt', 'mm', 160], ['Tr', 'Tread, T', 'mm', 300],
            ['W', 'Flight width', 'mm', 1000], ['Ld', 'Landing depth', 'mm', 1200], ['nmax', 'Max risers per flight', '', 15]],
        run: function (v) {
          var L = lim(v.use), Rmax = L[0], Tmin = L[1];
          var N = Math.ceil(v.H / v.Rt - 1e-9), R = v.H / N, B = 2 * R + v.Tr;
          var n1 = v.lay === 'dog' ? Math.ceil(N / 2) : N, n2 = N - n1;
          var going = (n1 - 1) * v.Tr, hallL = going + 2 * v.Ld, hallW = v.lay === 'dog' ? 2 * v.W + 100 : v.W;
          var th = Math.atan(R / v.Tr) * 180 / Math.PI;
          var cR = R <= Rmax + 1e-9, cT = v.Tr >= Tmin - 1e-9, cB = B >= 600 - 1e-9 && B <= 640 + 1e-9, cN = n1 <= v.nmax;
          var fails = [];
          if (!cR) fails.push('riser ' + f(R, 1) + ' mm is over ' + Rmax + ' mm');
          if (!cT) fails.push('tread ' + f(v.Tr, 0) + ' mm is under ' + Tmin + ' mm');
          if (!cN) fails.push(n1 + ' risers in one flight is over ' + f(v.nmax, 0));
          var st = fails.length ? false : cB ? true : 'warn';
          return {
            main: ['Risers', N, 'of ' + f(R, 1) + ' mm'],
            stats: [['Riser R', R, 'mm', 1], ['2R + T', B, 'mm', 0], ['Risers per flight', v.lay === 'dog' ? n1 + ' + ' + n2 : N, ''], ['Stair hall', f(hallL, 0) + ' × ' + f(hallW, 0), 'mm']],
            status: [st, fails.length ? 'Fails for ' + useTxt(v.use) + ': ' + fails.join('; ') + '.' :
                     cB ? 'Works: ' + N + ' risers of ' + f(R, 1) + ' mm with ' + f(v.Tr, 0) + ' mm treads, and 2R + T = ' + f(B, 0) + ' mm is comfortable.' :
                     'Works, but 2R + T = ' + f(B, 0) + ' mm is outside 600 to 640 mm, so the step may feel awkward.'],
            steps: [
              'Number of risers: N = H ÷ Rt = ' + f(v.H) + ' ÷ ' + f(v.Rt) + ' = ' + f(v.H / v.Rt, 2) + ', rounded up to ' + u(N) + '.',
              'Actual riser: R = H ÷ N = ' + f(v.H) + ' ÷ ' + N + ' = ' + u(R, 'mm', 1) + '. Limit for ' + useTxt(v.use) + ': ' + Rmax + ' mm ' + ok(cR),
              'Tread T = ' + f(v.Tr) + ' mm. Minimum for ' + useTxt(v.use) + ': ' + Tmin + ' mm ' + ok(cT),
              'Comfort (Blondel): 2R + T = 2 × ' + f(R, 1) + ' + ' + f(v.Tr) + ' = ' + u(B, 'mm', 0) + '. Aim for 600 to 640 mm ' + archTk(cB ? true : 'warn'),
              (v.lay === 'dog' ? 'Two flights: ' + n1 + ' and ' + n2 + ' risers.' : 'One flight of ' + N + ' risers.') + ' Limit per flight: ' + f(v.nmax) + ' ' + ok(cN),
              'Pitch = atan(R ÷ T) = atan(' + f(R, 1) + ' ÷ ' + f(v.Tr) + ') = ' + u(th, '°', 1) + '.',
              'Going of the longer flight = (n − 1) × T = (' + n1 + ' − 1) × ' + f(v.Tr) + ' = ' + u(going, 'mm', 0) + '. The top step is the landing.',
              'Stair hall length = going + 2 × landing = ' + f(going) + ' + 2 × ' + f(v.Ld) + ' = ' + u(hallL, 'mm', 0) + '; width = ' + (v.lay === 'dog' ? '2 × ' + f(v.W) + ' + 100 mm gap = ' : '') + u(hallW, 'mm', 0) + '. Check the minimum flight width for this occupancy in NBC 2016 Part 4.'
            ],
            bim: ['Stair type: <code>Maximum Riser Height</code> = ' + Rmax + ' mm, <code>Minimum Tread Depth</code> = ' + Tmin + ' mm, <code>Minimum Run Width</code> = ' + f(v.W) + ' mm.',
                  'Stair instance: <code>Desired Number of Risers</code> = ' + N + ', <code>Actual Tread Depth</code> = ' + f(v.Tr) + ' mm. Revit then reports <code>Actual Riser Height</code> = ' + f(R, 1) + ' mm.',
                  'Clearance zone: model a headroom void above the pitch line for clash checks, so beams and ducts cannot sit in it.'],
            vals: { N: N, R: R, B: B, hallL: hallL, th: th }
          };
        },
        svg: function (v, r) {
          var N = r.vals.N, n1 = v.lay === 'dog' ? Math.ceil(N / 2) : N;
          return prof(n1, r.vals.R, v.Tr, v.Ld, n1 + ' risers of ' + f(r.vals.R, 1) + ' mm, ' + f(v.Tr, 0) + ' mm treads', 'going ' + f((n1 - 1) * v.Tr, 0) + ' mm, pitch ' + f(r.vals.th, 1) + '°');
        },
        chk: [['N', 'Number of risers', ''], ['R', 'Riser height', 'mm'], ['hallL', 'Stair hall length', 'mm'], ['B', '2R + T', 'mm']],
        alt: {
          label: 'Check a given stair',
          pre: [['Flat stair, 175 × 250', { use: 'res', R: 175, T: 250, n: 9, nmax: 15 }],
                ['Office stair, 150 × 300', { use: 'oth', R: 150, T: 300, n: 12, nmax: 15 }],
                ['Office stair at 165 mm risers', { use: 'oth', R: 165, T: 300, n: 11, nmax: 15 }],
                ['Steep house stair, 200 × 230', { use: 'res', R: 200, T: 230, n: 16, nmax: 15 }]],
          i: [['use', 'Building', '', 'res', null, [['res', 'Residential'], ['oth', 'Other']]],
              ['R', 'Riser height, R', 'mm', 175], ['T', 'Tread, T', 'mm', 250], ['n', 'Risers in the longest flight', '', 9], ['nmax', 'Max risers per flight', '', 15]],
          run: function (v) {
            var L = lim(v.use), Rmax = L[0], Tmin = L[1], B = 2 * v.R + v.T, th = Math.atan(v.R / v.T) * 180 / Math.PI;
            var going = (v.n - 1) * v.T, rise = v.n * v.R;
            var cR = v.R <= Rmax + 1e-9, cT = v.T >= Tmin - 1e-9, cB = B >= 600 - 1e-9 && B <= 640 + 1e-9, cN = v.n <= v.nmax;
            var fails = [];
            if (!cR) fails.push('riser ' + f(v.R, 0) + ' mm is over ' + Rmax + ' mm');
            if (!cT) fails.push('tread ' + f(v.T, 0) + ' mm is under ' + Tmin + ' mm');
            if (!cN) fails.push(f(v.n, 0) + ' risers in one flight is over ' + f(v.nmax, 0));
            var st = fails.length ? false : cB ? true : 'warn';
            return {
              main: ['Pitch', th, '°', 1],
              stats: [['Riser R', f(v.R, 0) + ' of ' + Rmax + ' max', 'mm'], ['Tread T', f(v.T, 0) + ' of ' + Tmin + ' min', 'mm'], ['2R + T', B, 'mm', 0], ['Going of the flight', going, 'mm', 0]],
              status: [st, fails.length ? 'Fails for ' + useTxt(v.use) + ': ' + fails.join('; ') + '.' :
                       cB ? 'Works: ' + f(v.R, 0) + ' mm risers and ' + f(v.T, 0) + ' mm treads are within the limits, and 2R + T = ' + f(B, 0) + ' mm is comfortable.' :
                       'Within the limits, but 2R + T = ' + f(B, 0) + ' mm is outside 600 to 640 mm, so the step may feel awkward.'],
              steps: [
                'Riser R = ' + f(v.R) + ' mm. Limit for ' + useTxt(v.use) + ': ' + Rmax + ' mm ' + ok(cR),
                'Tread T = ' + f(v.T) + ' mm. Minimum for ' + useTxt(v.use) + ': ' + Tmin + ' mm ' + ok(cT),
                'Risers in the flight: ' + f(v.n) + '. Limit per flight: ' + f(v.nmax) + ' ' + ok(cN),
                'Comfort (Blondel): 2R + T = 2 × ' + f(v.R) + ' + ' + f(v.T) + ' = ' + u(B, 'mm', 0) + '. Aim for 600 to 640 mm ' + archTk(cB ? true : 'warn'),
                'Pitch = atan(R ÷ T) = atan(' + f(v.R) + ' ÷ ' + f(v.T) + ') = ' + u(th, '°', 1) + '.',
                'Rise of the flight = n × R = ' + f(v.n) + ' × ' + f(v.R) + ' = ' + u(rise, 'mm', 0) + '; going = (n − 1) × T = (' + f(v.n) + ' − 1) × ' + f(v.T) + ' = ' + u(going, 'mm', 0) + '.'
              ],
              bim: ['Read <code>Actual Riser Height</code>, <code>Actual Tread Depth</code> and <code>Actual Number of Risers</code> from the stair, or schedule them for every stair in the model.',
                    'Set the stair type limits <code>Maximum Riser Height</code> = ' + Rmax + ' mm and <code>Minimum Tread Depth</code> = ' + Tmin + ' mm, so Revit warns when an edited run breaks them.'],
              vals: { B: B, th: th, going: going, rise: rise }
            };
          },
          svg: function (v, r) { return prof(v.n, v.R, v.T, 1000, f(v.n, 0) + ' risers of ' + f(v.R, 0) + ' mm, ' + f(v.T, 0) + ' mm treads', 'going ' + f(r.vals.going, 0) + ' mm, pitch ' + f(r.vals.th, 1) + '°'); },
          chk: [['B', '2R + T', 'mm'], ['th', 'Pitch', '°'], ['going', 'Going of the flight', 'mm']]
        }
      };
    })(),
    ramp: (function () {
      /* Harmonised Guidelines 2016 ramp table: [gradient 1:n, clear width mm, landing spacing m (0: none given), band text] */
      function band(H) { return H <= 300 ? [12, 1200, 0, '150 to 300 mm'] : H <= 750 ? [12, 1500, 5, '300 to 750 mm'] : H <= 3000 ? [15, 1800, 9, '750 to 3,000 mm'] : [20, 1800, 9, '3,000 mm or more']; }
      /* profile to scale: bottom landing, runs with landings between, top landing (all in m) */
      function prof(H, run, nl, Ld, top, foot) {
        var h = Math.max(H / 1000, 0.01); run = Math.max(run, 0.05); nl = Math.max(0, Math.min(Math.round(nl), 40)); Ld = Math.max(Ld, 0.1);
        var k = nl + 1, seg = run / k, tot = run + nl * Ld + 2 * Ld, s = Math.min(290 / tot, 96 / h), x0 = 160 - tot * s / 2, yG = 150;
        function X(m) { return x0 + m * s; } function Y(m) { return yG - m * s; }
        var pts = [archPt(X(0), Y(0)), archPt(X(Ld), Y(0))], ar = '', x = Ld, y = 0;
        for (var j = 0; j < k; j++) {
          ar += '<polygon class="ar" points="' + [archPt(X(x), Y(0)), archPt(X(x), Y(y)), archPt(X(x + seg), Y(y + h / k)), archPt(X(x + seg), Y(0))].join(' ') + '"/>';
          x += seg; y += h / k; pts.push(archPt(X(x), Y(y)));
          if (j < k - 1) { x += Ld; pts.push(archPt(X(x), Y(y))); }
        }
        pts.push(archPt(X(tot), Y(h)), archPt(X(tot), Y(0)));
        return archSafe('<svg viewBox="0 0 320 196" role="img" aria-label="Ramp profile to scale: rise ' + f(H, 0) + ' millimetres over ' + f(run, 2) + ' metres with ' + nl + ' intermediate landing' + (nl === 1 ? '' : 's') + '">' +
          '<polygon class="sf sk" points="' + pts.join(' ') + '"/>' + ar +
          '<line class="sk" x1="' + X(0).toFixed(1) + '" y1="' + yG + '" x2="' + X(tot).toFixed(1) + '" y2="' + yG + '"/>' +
          '<text class="b" x="160" y="24" text-anchor="middle">' + top + '</text>' +
          '<text x="160" y="' + (yG + 18) + '" text-anchor="middle">' + foot + '</text>' +
          '<text class="lg" x="160" y="190" text-anchor="middle">orange slopes, grey landings, drawn to scale</text></svg>');
      }
      return {
        lab: 'Size the ramp',
        pre: [['Entrance, 450 mm plinth', { H: 450, Ld: 1500, avail: 10 }], ['Kerb, 150 mm', { H: 150, Ld: 1500, avail: 5 }],
              ['Podium, 1.2 m rise', { H: 1200, Ld: 1800, avail: 30 }], ['Too long for the site', { H: 900, Ld: 1500, avail: 12 }]],
        i: [['H', 'Level difference to climb', 'mm', 600], ['Ld', 'Your landing length', 'mm', 1500], ['avail', 'Length available on site', 'm', 12]],
        run: function (v) {
          var b = band(v.H), n = b[0], L = v.H / 1000 * n, nl = b[2] ? Math.max(0, Math.ceil(L / b[2] - 1e-9) - 1) : 0;
          var tot = L + nl * v.Ld / 1000, over = tot + 2 * v.Ld / 1000, fits = over <= v.avail + 1e-9, low = v.H < 150;
          return {
            main: ['Ramp length', L, 'm of run', 2],
            stats: [['Gradient', '1 : ' + n + ' (' + f(100 / n, 1) + '%)', ''], ['Clear width', b[1], 'mm', 0], ['Intermediate landings', nl, ''], ['Length with landings', tot, 'm', 2]],
            status: [low ? 'warn' : fits, low ? 'Under 150 mm the ramp table does not apply; a gentle kerb ramp or a level route is usual. Check the guideline.' :
                     fits ? 'Fits: ' + f(over, 2) + ' m overall, top and bottom landings included, in the ' + f(v.avail) + ' m available.' :
                     'Does not fit: ' + f(over, 2) + ' m overall against ' + f(v.avail) + ' m available. Turn the ramp at a landing (a dog-leg), or provide a lift.'],
            steps: [
              'Rise ' + f(v.H) + ' mm falls in the band ' + b[3] + ' of the 2016 Harmonised Guidelines table, so the gentlest required gradient is <b>1 : ' + n + '</b> (' + f(100 / n, 1) + '%) and the clear width is ' + b[1] + ' mm. Check the 2021 edition and the local bye-laws.',
              'Horizontal run = rise × ' + n + ' = ' + f(v.H / 1000, 3) + ' m × ' + n + ' = ' + u(L, 'm', 2) + '. The sloping surface is √(' + f(L, 2) + '² + ' + f(v.H / 1000, 3) + '²) = ' + f(Math.sqrt(L * L + v.H * v.H / 1e6), 2) + ' m.',
              b[2] ? 'A landing is needed every ' + b[2] + ' m of run: ' + f(L, 2) + ' ÷ ' + b[2] + ' = ' + f(L / b[2], 2) + ', rounded up, less 1 → ' + u(nl) + ' landing' + (nl === 1 ? '' : 's') + ' between the top and the bottom.' : 'The table gives no landing spacing for this band, so one straight run is fine.',
              'Length with landings = ' + f(L, 2) + ' + ' + nl + ' × ' + f(v.Ld / 1000, 2) + ' = ' + u(tot, 'm', 2) + '.',
              'Overall with a level landing at the top and the bottom = ' + f(tot, 2) + ' + 2 × ' + f(v.Ld / 1000, 2) + ' = ' + u(over, 'm', 2) + ' against ' + f(v.avail) + ' m available ' + ok(fits),
              'Handrails on both sides at 760 to 900 mm, extending 300 mm past each end.'
            ],
            bim: ['Ramp type: <code>Ramp Max Slope (1/x)</code> = ' + n + ', <code>Maximum Incline Length</code> = ' + f(b[2] ? b[2] * 1000 : L * 1000, 0) + ' mm, so Revit will not let a run go steeper or longer.',
                  'Ramp instance: <code>Width</code> = ' + b[1] + ' mm. Add the railing type with its top rail at 760 to 900 mm.'],
            vals: { L: L, nl: nl, tot: tot, over: over }
          };
        },
        svg: function (v, r) { return prof(v.H, r.vals.L, r.vals.nl, v.Ld / 1000, '1 : ' + band(v.H)[0] + ', run ' + f(r.vals.L, 2) + ' m, ' + r.vals.nl + ' landing' + (r.vals.nl === 1 ? '' : 's') + ' between', 'rise ' + f(v.H, 0) + ' mm, overall ' + f(r.vals.over, 2) + ' m'); },
        chk: [['L', 'Ramp run', 'm'], ['nl', 'Intermediate landings', ''], ['tot', 'Length with landings', 'm'], ['over', 'Overall length', 'm']],
        alt: {
          label: 'Check a given ramp',
          pre: [['Entrance, 450 mm over 6 m', { H: 450, Lr: 6, nlp: 1, W: 1500 }], ['Plinth, 300 mm over 3.6 m', { H: 300, Lr: 3.6, nlp: 0, W: 1200 }],
                ['Too steep: 600 mm over 5 m', { H: 600, Lr: 5, nlp: 0, W: 1500 }], ['Podium ramp, too narrow', { H: 1200, Lr: 18, nlp: 1, W: 1500 }]],
          i: [['H', 'Level difference', 'mm', 450], ['Lr', 'Horizontal run of the slopes', 'm', 6], ['nlp', 'Intermediate landings provided', '', 1], ['W', 'Clear width', 'mm', 1500]],
          run: function (v) {
            var b = band(v.H), n = b[0], x = v.Lr / (v.H / 1000), run = v.Lr / (v.nlp + 1), low = v.H < 150;
            var cG = x >= n - 1e-9, cW = v.W >= b[1] - 1e-9, cS = !b[2] || run <= b[2] + 1e-9;
            var need = b[2] ? Math.max(0, Math.ceil(v.Lr / b[2] - 1e-9) - 1) : 0, fails = [];
            if (!cG) fails.push('1 : ' + f(x, 1) + ' is steeper than 1 : ' + n);
            if (!cS) fails.push('a ' + f(run, 2) + ' m run is longer than ' + b[2] + ' m without a landing');
            if (!cW) fails.push(f(v.W, 0) + ' mm is narrower than ' + f(b[1], 0) + ' mm');
            return {
              main: ['Gradient', '1 : ' + f(x, 1), ''],
              stats: [['Slope', 100 / x, '%', 1], ['Required', '1 : ' + n + ' (' + f(100 / n, 1) + '%)', ''], ['Longest run between landings', run, 'm', 2], ['Clear width', f(v.W, 0) + ' of ' + f(b[1], 0) + ' min', 'mm']],
              status: [low ? 'warn' : fails.length ? false : true, low ? 'Under 150 mm the ramp table does not apply; a gentle kerb ramp or a level route is usual. Check the guideline.' :
                       fails.length ? 'Fails: ' + fails.join('; ') + '.' : 'Works: 1 : ' + f(x, 1) + ' is no steeper than 1 : ' + n + ', each run is within the landing spacing and ' + f(v.W, 0) + ' mm is wide enough.'],
              steps: [
                'Rise ' + f(v.H) + ' mm falls in the band ' + b[3] + ', so the ramp must be no steeper than <b>1 : ' + n + '</b>, with a clear width of ' + b[1] + ' mm. Check the 2021 Harmonised Guidelines and the local bye-laws.',
                'Gradient = run ÷ rise = ' + f(v.Lr) + ' ÷ ' + f(v.H / 1000, 3) + ' = 1 : ' + f(x, 1) + ' (' + f(100 / x, 1) + '%) ' + ok(cG),
                b[2] ? 'Longest run = ' + f(v.Lr) + ' ÷ (' + f(v.nlp) + ' + 1) = ' + u(run, 'm', 2) + ', limit ' + b[2] + ' m. This run needs at least ' + need + ' intermediate landing' + (need === 1 ? '' : 's') + ' ' + ok(cS) : 'The table gives no landing spacing for this band.',
                'Clear width ' + f(v.W) + ' mm against ' + b[1] + ' mm ' + ok(cW),
                cG ? '' : 'Run needed at 1 : ' + n + ' = ' + f(v.H / 1000, 3) + ' × ' + n + ' = ' + u(v.H / 1000 * n, 'm', 2) + ' of horizontal slope.'
              ],
              bim: ['Read the ramp\'s rise and run, or schedule <code>Ramp Max Slope (1/x)</code> from the ramp type; Revit warns when a run is steeper than that value.',
                    'Schedule <code>Width</code> for every ramp and filter those under ' + b[1] + ' mm.'],
              vals: { x: x, run: run, pc: 100 / x }
            };
          },
          svg: function (v, r) { return prof(v.H, v.Lr, v.nlp, 1.5, '1 : ' + f(r.vals.x, 1) + ' over ' + f(v.Lr, 2) + ' m, rise ' + f(v.H, 0) + ' mm', 'longest run ' + f(r.vals.run, 2) + ' m; landings drawn 1.5 m'); },
          chk: [['x', 'Gradient as 1 : x', ''], ['pc', 'Slope', '%'], ['run', 'Longest run', 'm']]
        }
      };
    })(),
    fsi: (function () {
      function hr(h) { return h >= 15 - 1e-9; }
      /* plot plan (footprint to scale against the plot) and a floor stack */
      function fig(gcP, gcU, n, nCap, top, foot) {
        var side = 116, ps = side * Math.sqrt(Math.min(Math.max(gcP, 0), 100) / 100), us = side * Math.sqrt(Math.min(Math.max(gcU, 0), 100) / 100);
        var cx = 80, cy = 32 + side / 2, nd = Math.max(1, Math.min(Math.round(n), 40)), fh = Math.min(14, 112 / Math.max(nd, Math.min(nCap || 0, 40), 1)), bw = Math.max(us, 24), yG = 148, h = '';
        for (var i = 0; i < nd; i++) h += '<rect class="ar" x="' + (240 - bw / 2).toFixed(1) + '" y="' + (yG - (i + 1) * fh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(fh - 1.5, 1).toFixed(1) + '"/>';
        var cap = nCap && nCap > 0 ? Math.min(nCap, 112 / fh) : 0;
        return archSafe('<svg viewBox="0 0 320 196" role="img" aria-label="Plot plan with the footprint, and a stack of ' + nd + ' floors">' +
          '<rect class="sk" x="' + (cx - side / 2) + '" y="32" width="' + side + '" height="' + side + '"/>' +
          (Math.abs(ps - us) > 0.5 ? '<rect class="dsh" x="' + (cx - ps / 2).toFixed(1) + '" y="' + (cy - ps / 2).toFixed(1) + '" width="' + ps.toFixed(1) + '" height="' + ps.toFixed(1) + '"/>' : '') +
          '<rect class="ar" x="' + (cx - us / 2).toFixed(1) + '" y="' + (cy - us / 2).toFixed(1) + '" width="' + Math.max(us, 1).toFixed(1) + '" height="' + Math.max(us, 1).toFixed(1) + '"/>' + h +
          (cap ? '<line class="dsh" x1="196" y1="' + (yG - cap * fh).toFixed(1) + '" x2="300" y2="' + (yG - cap * fh).toFixed(1) + '"/>' : '') +
          '<line class="sk" x1="180" y1="' + yG + '" x2="304" y2="' + yG + '"/>' +
          '<text class="b" x="160" y="20" text-anchor="middle">' + top + '</text>' +
          '<text x="160" y="170" text-anchor="middle">' + foot + '</text>' +
          '<text class="lg" x="160" y="190" text-anchor="middle">' + (cap ? 'orange proposed; dashed permitted limits' : 'orange footprint and floors in the plot') + '</text></svg>');
      }
      return {
        lab: 'What the plot allows',
        pre: [['Apartment plot, 1,000 m²', { A: 1000, fsi: 2.0, gc: 50, fh: 3.0 }], ['Small house plot', { A: 200, fsi: 1.75, gc: 60, fh: 3.0 }],
              ['Office plot, FSI 3', { A: 4000, fsi: 3.0, gc: 40, fh: 3.6 }]],
        i: [['A', 'Plot area', 'm²', 1000], ['fsi', 'Permitted FSI (FAR)', '', 2.0], ['gc', 'Permitted ground coverage', '%', 50], ['fh', 'Floor to floor height', 'm', 3.0]],
        run: function (v) {
          var B = v.A * v.fsi, F = v.A * v.gc / 100, n = Math.ceil(B / F - 1e-9), h = n * v.fh, high = hr(h);
          return {
            main: ['Maximum built-up area', B, 'm²', 0],
            stats: [['Same in sq ft', B * 10.7639, 'sq ft', 0], ['Largest footprint', F, 'm²', 0], ['Floors at full footprint', n, ''], ['Height at that', h, 'm', 1]],
            status: [high ? 'warn' : true, high ? n + ' floors at the full footprint come to about ' + f(h, 1) + ' m, at or over the 15 m that NBC 2016 Part 4 treats as high rise, so stricter fire rules apply. Check the local rules.' :
                     'With the full footprint, ' + n + ' floors use the FSI, about ' + f(h, 1) + ' m high; a smaller footprint means more floors.'],
            steps: [
              'Built-up area allowed = plot × FSI = ' + f(v.A) + ' × ' + f(v.fsi) + ' = ' + u(B, 'm²', 0) + ' (' + f(B * 10.7639, 0) + ' sq ft).',
              'Footprint allowed = plot × ground coverage = ' + f(v.A) + ' × ' + f(v.gc) + '% = ' + u(F, 'm²', 0) + '.',
              'Floors needed = built-up ÷ footprint = ' + f(B, 0) + ' ÷ ' + f(F, 0) + ' = ' + f(B / F, 2) + ', rounded up to ' + u(n) + '. The top floor is then part-built.',
              'Height ≈ floors × floor height = ' + n + ' × ' + f(v.fh) + ' = ' + u(h, 'm', 1) + '. NBC 2016 Part 4 treats 15 m and above as high rise ' + archTk(high ? 'warn' : true),
              'Height limits, setbacks, parking and fire access can cap the building before the FSI does. What counts towards FSI varies by city: check the local development rules.'
            ],
            bim: ['Make a <code>Gross Building</code> area plan per level and a schedule with a calculated value <code>FSI = Area ÷ ' + f(v.A) + ' m²</code>, so the model checks itself as you design.',
                  'Keep the plot boundary as a property line, so <code>Area</code> of the site is read from the model, not typed.'],
            vals: { B: B, F: F, n: n, h: h }
          };
        },
        svg: function (v, r) { return fig(v.gc, v.gc, r.vals.n, 0, 'Plot ' + f(v.A, 0) + ' m², footprint ' + f(r.vals.F, 0) + ' m² (' + f(v.gc) + '%)', r.vals.n + ' floors, about ' + f(r.vals.h, 1) + ' m high'); },
        chk: [['B', 'Maximum built-up area', 'm²'], ['F', 'Footprint', 'm²'], ['n', 'Floors', '']],
        alt: {
          label: 'Check a proposed building',
          pre: [['Four floors of 480 m²', { A: 1000, fsi: 2.0, gc: 50, nf: 4, Fp: 480, fh: 3.0 }], ['One floor too many', { A: 1000, fsi: 2.0, gc: 50, nf: 5, Fp: 480, fh: 3.0 }],
                ['Footprint too large', { A: 1000, fsi: 2.0, gc: 50, nf: 3, Fp: 600, fh: 3.0 }], ['Tower, 12 floors', { A: 3000, fsi: 2.5, gc: 40, nf: 12, Fp: 600, fh: 3.0 }]],
          i: [['A', 'Plot area', 'm²', 1000], ['fsi', 'Permitted FSI (FAR)', '', 2.0], ['gc', 'Permitted ground coverage', '%', 50],
              ['nf', 'Floors proposed', '', 4], ['Fp', 'Floor plate, each floor', 'm²', 480], ['fh', 'Floor to floor height', 'm', 3.0]],
          run: function (v) {
            var B = v.A * v.fsi, BU = v.nf * v.Fp, fp = BU / v.A, gcU = v.Fp / v.A * 100, h = v.nf * v.fh;
            var cF = fp <= v.fsi + 1e-9, cG = gcU <= v.gc + 1e-9, high = hr(h), nCap = B / v.Fp, fails = [];
            if (!cF) fails.push('FSI ' + f(fp, 2) + ' is over ' + f(v.fsi) + ', and at this floor plate ' + Math.floor(nCap + 1e-9) + ' floors fit');
            if (!cG) fails.push('coverage ' + f(gcU, 1) + '% is over ' + f(v.gc) + '%');
            return {
              main: ['Proposed FSI', fp, '', 2],
              stats: [['Built-up area', BU, 'm²', 0], ['Ground coverage', gcU, '%', 1], ['Built-up area left', B - BU, 'm²', 0], ['Height', h, 'm', 1]],
              status: [fails.length ? false : high ? 'warn' : true, fails.length ? 'Fails: ' + fails.join('; ') + '.' :
                       high ? 'Within the FSI and coverage, but about ' + f(h, 1) + ' m high, at or over the 15 m that NBC 2016 Part 4 treats as high rise. Check the fire rules and local limits.' :
                       'Works: FSI ' + f(fp, 2) + ' of ' + f(v.fsi) + ' and coverage ' + f(gcU, 1) + '% of ' + f(v.gc) + '%, with ' + f(B - BU, 0) + ' m² of built-up area left.'],
              steps: [
                'Built-up area proposed = floors × floor plate = ' + f(v.nf) + ' × ' + f(v.Fp) + ' = ' + u(BU, 'm²', 0) + '.',
                'Proposed FSI = built-up ÷ plot = ' + f(BU, 0) + ' ÷ ' + f(v.A) + ' = ' + u(fp, '', 2) + ' against ' + f(v.fsi) + ' permitted ' + ok(cF),
                'Ground coverage = footprint ÷ plot = ' + f(v.Fp) + ' ÷ ' + f(v.A) + ' = ' + u(gcU, '%', 1) + ' against ' + f(v.gc) + '% permitted ' + ok(cG),
                'Permitted built-up = ' + f(v.A) + ' × ' + f(v.fsi) + ' = ' + f(B, 0) + ' m², so at this floor plate the FSI allows ' + f(B, 0) + ' ÷ ' + f(v.Fp) + ' = ' + f(nCap, 2) + ' floors.',
                'Height ≈ ' + f(v.nf) + ' × ' + f(v.fh) + ' = ' + u(h, 'm', 1) + '. NBC 2016 Part 4 treats 15 m and above as high rise ' + archTk(high ? 'warn' : true),
                'This assumes every floor has the same plate as the ground floor and that all of it counts towards FSI. Exempt areas vary by city: check the local development rules.'
              ],
              bim: ['Area plan per level with a <code>Gross Building</code> scheme; schedule <code>Area</code> by <code>Level</code> and add <code>FSI = total ÷ ' + f(v.A) + ' m²</code> as a calculated value.',
                    'A second area plan at ground level gives the footprint; add <code>Coverage = Area ÷ ' + f(v.A) + ' m²</code> as a percentage.'],
              vals: { BU: BU, fp: fp, gcU: gcU, h: h }
            };
          },
          svg: function (v, r) { return fig(v.gc, r.vals.gcU, v.nf, v.A * v.fsi / v.Fp, 'FSI ' + f(r.vals.fp, 2) + ' of ' + f(v.fsi) + ', coverage ' + f(r.vals.gcU, 1) + '%', f(v.nf, 0) + ' floors of ' + f(v.Fp, 0) + ' m², about ' + f(r.vals.h, 1) + ' m'); },
          chk: [['BU', 'Built-up area', 'm²'], ['fp', 'Proposed FSI', ''], ['gcU', 'Ground coverage', '%']]
        }
      };
    })(),
    carpet: (function () {
      function lakh(x) { return '₹ ' + f(x / 1e5, 2) + ' lakh'; }
      /* nested areas, each box scaled by the square root of its area */
      function fig(C, BU, SB) {
        var big = Math.max(SB, BU, C, 1);
        function box(a, cls) { var k = Math.sqrt(Math.max(a, 0) / big), w = Math.max(190 * k, 2), h = Math.max(118 * k, 2); return '<rect class="' + cls + '" x="' + (110 - w / 2).toFixed(1) + '" y="' + (94 - h / 2).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>'; }
        function lab(y, t, a) { return '<text x="222" y="' + y + '">' + t + '</text><text class="b" x="222" y="' + (y + 14) + '">' + f(a, 0) + ' sq ft</text>'; }
        return archSafe('<svg viewBox="0 0 320 186" role="img" aria-label="Carpet ' + f(C, 0) + ', built-up ' + f(BU, 0) + ' and super built-up ' + f(SB, 0) + ' square feet, drawn to area">' +
          box(SB, 'dsh') + box(BU, 'sf sk') + box(C, 'ar') +
          lab(48, 'Super built-up', SB) + lab(90, 'Built-up', BU) + lab(132, 'Carpet', C) +
          '<text class="lg" x="160" y="180" text-anchor="middle">orange carpet, grey built-up, dashed super</text></svg>');
      }
      return {
        lab: 'From carpet area',
        pre: [['Two-bedroom flat', { C: 750, W: 70, Bal: 50, ld: 25, P: 5500 }], ['Three-bedroom flat', { C: 1200, W: 110, Bal: 90, ld: 30, P: 7500 }],
              ['Studio, high loading', { C: 420, W: 40, Bal: 0, ld: 40, P: 9000 }]],
        i: [['C', 'RERA carpet area', 'sq ft', 1000], ['W', 'External walls and shafts', 'sq ft', 90], ['Bal', 'Balcony and terrace', 'sq ft', 60],
            ['ld', 'Loading for common areas', '%', 30], ['P', 'Price per sq ft (super built-up)', '₹', 6000]],
        run: function (v) {
          var BU = v.C + v.W + v.Bal, SB = BU * (1 + v.ld / 100), cost = SB * v.P, pc = cost / v.C;
          return {
            main: ['Super built-up area', SB, 'sq ft', 0],
            stats: [['Built-up area', BU, 'sq ft', 0], ['Carpet share', v.C / SB * 100, '%', 1], ['Total price', lakh(cost), ''], ['Real price per carpet sq ft', '₹ ' + f(pc, 0), '']],
            status: [true, 'You pay for ' + f(SB, 0) + ' sq ft but use ' + f(v.C, 0) + ' sq ft inside the walls, so compare flats at ₹ ' + f(pc, 0) + ' per carpet sq ft.'],
            steps: [
              'Carpet area (RERA): the floor inside the flat, including internal walls, but not external walls, shafts, balcony or terrace: ' + u(v.C, 'sq ft', 0) + ' = ' + f(v.C / 10.7639, 1) + ' m².',
              'Built-up = carpet + external walls and shafts + balcony and terrace = ' + f(v.C) + ' + ' + f(v.W) + ' + ' + f(v.Bal) + ' = ' + u(BU, 'sq ft', 0) + '.',
              'Super built-up = built-up × (1 + loading) = ' + f(BU) + ' × ' + f(1 + v.ld / 100, 2) + ' = ' + u(SB, 'sq ft', 0) + '. The loading is set by the developer, not by the Act.',
              'Carpet share = ' + f(v.C) + ' ÷ ' + f(SB, 0) + ' = ' + u(v.C / SB * 100, '%', 1) + ' of what you pay for.',
              'Total price = ' + f(SB, 0) + ' × ₹' + f(v.P) + ' = <b>₹ ' + f(cost, 0) + '</b> (' + lakh(cost) + '); per carpet sq ft = ' + f(cost, 0) + ' ÷ ' + f(v.C) + ' = <b>₹ ' + f(pc, 0) + '</b>.'
            ],
            bim: ['Area plan for carpet: place <code>Area Boundary</code> lines on the inside face of the external walls and leave out shafts and balconies, so <code>Area</code> matches the RERA definition.',
                  'Keep a second area scheme for built-up and super built-up, so one model gives all three figures.'],
            vals: { BU: BU, SB: SB, pc: pc }
          };
        },
        svg: function (v, r) { return fig(v.C, r.vals.BU, r.vals.SB); },
        chk: [['BU', 'Built-up area', 'sq ft'], ['SB', 'Super built-up area', 'sq ft'], ['pc', 'Price per carpet sq ft', '₹']],
        alt: {
          label: 'From a super built-up quote',
          pre: [['Quoted 1,200 sq ft, 25%', { SB: 1200, ld: 25, W: 80, Bal: 50, P: 5500 }], ['Quoted 1,800 sq ft, 35%', { SB: 1800, ld: 35, W: 110, Bal: 100, P: 8000 }],
                ['Figures that do not add up', { SB: 500, ld: 40, W: 200, Bal: 200, P: 6000 }]],
          i: [['SB', 'Super built-up area quoted', 'sq ft', 1495], ['ld', 'Loading for common areas', '%', 30], ['W', 'External walls and shafts', 'sq ft', 90],
              ['Bal', 'Balcony and terrace', 'sq ft', 60], ['P', 'Price per sq ft (super built-up)', '₹', 6000]],
          run: function (v) {
            var BU = v.SB / (1 + v.ld / 100), C = BU - v.W - v.Bal, cost = v.SB * v.P, good = C > 0, pc = good ? cost / C : 0;
            return {
              main: ['Carpet area', good ? C : '–', 'sq ft', 0],
              stats: [['Built-up area', BU, 'sq ft', 0], ['Carpet share', good ? C / v.SB * 100 : '–', '%', 1], ['Total price', lakh(cost), ''], ['Real price per carpet sq ft', good ? '₹ ' + f(pc, 0) : '–', '']],
              status: [good, good ? 'About ' + f(C, 0) + ' sq ft of the ' + f(v.SB, 0) + ' sq ft quoted is carpet, so the real price is ₹ ' + f(pc, 0) + ' per carpet sq ft; ask for the RERA carpet area in writing.' :
                       'The walls and balcony you entered are larger than the built-up area of ' + f(BU, 0) + ' sq ft. Check the loading and the figures.'],
              steps: [
                'Built-up = super built-up ÷ (1 + loading) = ' + f(v.SB) + ' ÷ ' + f(1 + v.ld / 100, 2) + ' = ' + u(BU, 'sq ft', 0) + '.',
                'Carpet = built-up − external walls and shafts − balcony and terrace = ' + f(BU, 0) + ' − ' + f(v.W) + ' − ' + f(v.Bal) + ' = ' + u(C, 'sq ft', 0) + (good ? ' = ' + f(C / 10.7639, 1) + ' m².' : ' ' + ok(false)),
                'Total price = ' + f(v.SB) + ' × ₹' + f(v.P) + ' = <b>₹ ' + f(cost, 0) + '</b> (' + lakh(cost) + ')' + (good ? '; per carpet sq ft = ' + f(cost, 0) + ' ÷ ' + f(C, 0) + ' = <b>₹ ' + f(pc, 0) + '</b>.' : '.'),
                'This works backwards from the developer\'s loading, so it is an estimate. The carpet area stated under RERA is the figure to rely on.'
              ],
              bim: ['If you have the model, an area plan with <code>Area Boundary</code> lines on the inside face of the external walls gives the carpet area directly; compare it with ' + (good ? f(C, 0) + ' sq ft' : 'the RERA figure') + '.'],
              vals: { BU: BU, C: good ? C : 0, pc: pc }
            };
          },
          svg: function (v, r) { return r.vals.C > 0 ? fig(r.vals.C, r.vals.BU, v.SB) : ''; },
          chk: [['BU', 'Built-up area', 'sq ft'], ['C', 'Carpet area', 'sq ft'], ['pc', 'Price per carpet sq ft', '₹']]
        }
      };
    })(),
    daylight: (function () {
      function core(cl, L, W, Aw) {
        var A = L * W, fr = cl === 'dry' ? 10 : 6, req = A / fr, cA = Aw >= req - 1e-9, cD = W <= 7.5 + 1e-9;
        var txt = cA && cD ? 'Works: ' + f(Aw, 2) + ' m² of openings against ' + f(req, 2) + ' m² needed (1/' + fr + ' of ' + f(A, 2) + ' m²), and the room is ' + f(W) + ' m deep, within 7.5 m.' :
          'Fails: ' + (!cA ? 'openings of ' + f(Aw, 2) + ' m² are under the ' + f(req, 2) + ' m² needed, so add ' + f(req - Aw, 2) + ' m²' : '') + (!cA && !cD ? '; ' : '') +
          (!cD ? 'the room is ' + f(W) + ' m deep, so the part beyond 7.5 m is not counted as lit' : '') + '.';
        return { A: A, fr: fr, req: req, cA: cA, cD: cD, st: [cA && cD, txt] };
      }
      /* room plan to scale (window wall at the top) and a bar of openings against the need */
      function fig(L, W, Aw, req) {
        var s = Math.min(170 / Math.max(L, 0.1), 92 / Math.max(W, 0.1)), w = L * s, d = W * s, x = 160 - w / 2, y = 30, lit = Math.min(W, 7.5) * s;
        var mx = Math.max(Aw, req, 0.01), bx = 30, bw = 260, ww = Math.min(w * 0.4, 60);
        return archSafe('<svg viewBox="0 0 320 196" role="img" aria-label="Room plan ' + f(L) + ' by ' + f(W) + ' metres, and a bar of window area against the area needed">' +
          '<rect class="sf" x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + lit.toFixed(1) + '"/>' +
          (W > 7.5 ? '<rect class="dsh" x="' + x.toFixed(1) + '" y="' + (y + lit).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (d - lit).toFixed(1) + '"/>' : '') +
          '<rect class="sk" x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + d.toFixed(1) + '"/>' +
          '<rect class="ar" x="' + (160 - ww).toFixed(1) + '" y="' + (y - 3) + '" width="' + (2 * ww).toFixed(1) + '" height="6"/>' +
          '<text x="160" y="20" text-anchor="middle">window wall ' + f(L) + ' m, depth ' + f(W) + ' m</text>' +
          '<rect class="ar" x="' + bx + '" y="146" width="' + Math.max(bw * Aw / mx, 1).toFixed(1) + '" height="10"/>' +
          '<rect class="dsh" x="' + bx + '" y="143" width="' + Math.max(bw * req / mx, 1).toFixed(1) + '" height="16"/>' +
          '<text class="b" x="160" y="138" text-anchor="middle">openings ' + f(Aw, 2) + ' m², needed ' + f(req, 2) + ' m²</text>' +
          '<text class="lg" x="160" y="178" text-anchor="middle">bar: orange openings, dashed need</text>' +
          '<text class="lg" x="160" y="191" text-anchor="middle">plan: grey lit floor, dashed past 7.5 m</text></svg>');
      }
      return {
        lab: 'Window area needed',
        pre: [['Bedroom, dry hot', { cl: 'dry', L: 4.0, W: 3.6, Aw: 1.8 }], ['Living room, warm humid', { cl: 'wet', L: 5.0, W: 4.2, Aw: 3.6 }],
              ['Kitchen, small window', { cl: 'wet', L: 3.0, W: 2.4, Aw: 0.9 }], ['Deep office bay', { cl: 'dry', L: 6.0, W: 9.0, Aw: 6.0 }]],
        i: [['cl', 'Climate', '', 'dry', null, [['dry', 'Dry hot'], ['wet', 'Warm humid']]],
            ['L', 'Room length (along the window wall)', 'm', 4.0], ['W', 'Room depth from the window', 'm', 3.6], ['Aw', 'Window area, frames included', 'm²', 1.8]],
        run: function (v) {
          var c = core(v.cl, v.L, v.W, v.Aw), A = c.A, fr = c.fr, req = c.req;
          return {
            main: ['Window area needed', req, 'm²', 2],
            stats: [['Floor area', A, 'm²', 2], ['Your window', v.Aw, 'm²', 2], ['Window ÷ floor', v.Aw / A * 100, '%', 1], ['Depth from window', f(v.W) + ' of 7.5', 'm']],
            status: c.st,
            steps: [
              'Floor area = ' + f(v.L) + ' × ' + f(v.W) + ' = ' + u(A, 'm²', 2) + '.',
              'Openings needed = 1/' + fr + ' of the floor area for this climate = ' + f(A, 2) + ' ÷ ' + fr + ' = ' + u(req, 'm²', 2) + ' (doors do not count). Yours: ' + f(v.Aw, 2) + ' m² = ' + f(v.Aw / A * 100, 1) + '% of the floor ' + ok(c.cA),
              'Depth: no part of the room counts as lit if it is more than 7.5 m from the window. ' + f(v.W) + ' m ' + ok(c.cD)
            ],
            bim: ['Room schedule: add a calculated value <code>Window ratio = window area ÷ Area</code> and filter rooms under 1/' + fr + ', so failing rooms show up as you design.',
                  'Window family: report <code>Rough Width</code> × <code>Rough Height</code> as a shared area parameter, so the schedule can total it per room.'],
            vals: { req: req, A: A, pc: v.Aw / A * 100 }
          };
        },
        svg: function (v, r) { return fig(v.L, v.W, v.Aw, r.vals.req); },
        chk: [['A', 'Floor area', 'm²'], ['req', 'Window area needed', 'm²'], ['pc', 'Window ÷ floor', '%']],
        alt: {
          label: 'Check given windows',
          pre: [['Bedroom, window and ventilator', { cl: 'dry', L: 4.0, W: 3.6, ww: 1.2, wh: 1.5, nw: 1, vw: 0.6, vh: 0.45, nv: 1 }],
                ['Living room, two windows', { cl: 'wet', L: 5.0, W: 4.2, ww: 1.5, wh: 1.2, nw: 2, vw: 0, vh: 0, nv: 0 }],
                ['Kitchen, one small window', { cl: 'wet', L: 3.0, W: 2.4, ww: 0.9, wh: 1.0, nw: 1, vw: 0, vh: 0, nv: 0 }]],
          i: [['cl', 'Climate', '', 'dry', null, [['dry', 'Dry hot'], ['wet', 'Warm humid']]],
              ['L', 'Room length (along the window wall)', 'm', 4.0], ['W', 'Room depth from the window', 'm', 3.6],
              ['ww', 'Window width (frame)', 'm', 1.2], ['wh', 'Window height (frame)', 'm', 1.5], ['nw', 'Number of windows', '', 1],
              ['vw', 'Ventilator width', 'm', 0.6], ['vh', 'Ventilator height', 'm', 0.45], ['nv', 'Number of ventilators', '', 1]],
          run: function (v) {
            var Aw1 = v.ww * v.wh * v.nw, Av = v.vw * v.vh * v.nv, Aw = Aw1 + Av, c = core(v.cl, v.L, v.W, Aw);
            return {
              main: ['Openings ÷ floor', Aw / c.A * 100, '%', 1],
              stats: [['Openings provided', Aw, 'm²', 2], ['Needed', c.req, 'm²', 2], ['Floor area', c.A, 'm²', 2], ['Depth from window', f(v.W) + ' of 7.5', 'm']],
              status: c.st,
              steps: [
                'Windows = ' + f(v.ww) + ' × ' + f(v.wh) + ' × ' + f(v.nw) + ' = ' + u(Aw1, 'm²', 2) + '; ventilators = ' + f(v.vw) + ' × ' + f(v.vh) + ' × ' + f(v.nv) + ' = ' + u(Av, 'm²', 2) + '. Total openings = ' + u(Aw, 'm²', 2) + ', frames included.',
                'Floor area = ' + f(v.L) + ' × ' + f(v.W) + ' = ' + u(c.A, 'm²', 2) + '. Openings ÷ floor = ' + f(Aw, 2) + ' ÷ ' + f(c.A, 2) + ' = ' + u(Aw / c.A * 100, '%', 1) + (Aw > 0 ? ' (1/' + f(c.A / Aw, 1) + ').' : '.'),
                'Needed = 1/' + c.fr + ' of the floor = ' + f(c.A, 2) + ' ÷ ' + c.fr + ' = ' + u(c.req, 'm²', 2) + ' (' + f(100 / c.fr, 1) + '%) ' + ok(c.cA),
                'Depth: no part of the room counts as lit if it is more than 7.5 m from the window. ' + f(v.W) + ' m ' + ok(c.cD)
              ],
              bim: ['Window schedule: <code>Width</code>, <code>Height</code> and <code>Count</code> grouped by <code>To Room: Number</code>, with a calculated area, gives the openings per room.',
                    'Room schedule: a calculated value <code>Openings ÷ Area</code> filtered under 1/' + c.fr + ' lists the rooms that fail.'],
              vals: { Aw: Aw, req: c.req, pc: Aw / c.A * 100 }
            };
          },
          svg: function (v, r) { return fig(v.L, v.W, r.vals.Aw, r.vals.req); },
          chk: [['Aw', 'Openings provided', 'm²'], ['req', 'Openings needed', 'm²'], ['pc', 'Openings ÷ floor', '%']]
        }
      };
    })(),
    brick: (function () {
      var BV = 0.19 * 0.09 * 0.09;
      /* materials for a net wall face area A */
      function mat(t, mix, A, ws) {
        var tk = t === 'one' ? 0.19 : 0.09, per = t === 'one' ? 100 : 50;
        var nb = A * per, nbw = Math.ceil(nb * (1 + ws / 100) - 1e-9), V = A * tk, wet = V - nb * BV, dry = wet * 1.33, m = +mix;
        var cem = dry / (1 + m), bags = cem * 1440 / 50, sand = dry * m / (1 + m);
        return { tk: tk, per: per, nb: nb, nbw: nbw, V: V, wet: wet, dry: dry, m: m, cem: cem, bags: bags, sand: sand };
      }
      function stat(t, mix, M, good, bad) {
        if (!good) return [false, bad];
        var thin = t === 'half' && mix === '6';
        return [thin ? 'warn' : true, 'Order ' + f(M.nbw, 0) + ' bricks, ' + Math.ceil(M.bags - 1e-9) + ' bag' + (Math.ceil(M.bags - 1e-9) === 1 ? '' : 's') + ' of cement and ' + f(M.sand, 2) + ' m³ of sand' +
          (thin ? ', but half-brick walls are usually laid in 1 : 4 mortar on Indian sites, so check the specification.' : '.')];
      }
      function steps(t, M, head) {
        return head.concat([
          'Wall volume = ' + f(M.V / M.tk, 2) + ' m² × ' + M.tk + ' m = ' + f(M.V, 3) + ' m³; bricks alone = ' + f(M.nb, 0) + ' × 0.001539 m³ = ' + f(M.nb * BV, 3) + ' m³; wet mortar = ' + f(M.V, 3) + ' − ' + f(M.nb * BV, 3) + ' = ' + u(M.wet, 'm³', 3) + ' (' + f(M.wet / Math.max(M.V, 1e-9) * 100, 1) + '% of the wall).',
          'Dry mortar = wet × 1.33 (for voids and bulking) = ' + u(M.dry, 'm³', 3) + '.',
          'Cement = dry ÷ (1 + ' + M.m + ') = ' + f(M.cem, 3) + ' m³ × 1,440 kg/m³ ÷ 50 = ' + u(M.bags, 'bags', 1) + '. Sand = dry × ' + M.m + ' ÷ ' + (1 + M.m) + ' = ' + u(M.sand, 'm³', 3) + '.',
          t === 'half' ? 'Mortar for a half-brick wall: 1 : 4 is the usual mix ' + archTk(M.m === 4 ? true : 'warn') : ''
        ]);
      }
      /* wall elevation to scale with the openings as one block */
      function wall(L, H, op, top) {
        L = Math.max(L, 0.1); H = Math.max(H, 0.1);
        var s = Math.min(260 / L, 112 / H), w = L * s, h = H * s, x = 160 - w / 2, y = 36, oa = Math.min(Math.max(op, 0), 0.8 * L * H);
        var ow = Math.min(Math.sqrt(oa / 1.6), 0.8 * L), oh = ow > 0 ? Math.min(oa / ow, 0.9 * H) : 0, c = '';
        var cs = 0.1 * s, step = Math.max(1, Math.ceil(5 / cs));
        for (var k = step; k * 0.1 < H - 1e-9 && c.length < 6000; k += step) c += '<line class="dsh" x1="' + x.toFixed(1) + '" y1="' + (y + h - k * cs).toFixed(1) + '" x2="' + (x + w).toFixed(1) + '" y2="' + (y + h - k * cs).toFixed(1) + '"/>';
        return archSafe('<svg viewBox="0 0 320 196" role="img" aria-label="Wall elevation ' + f(L) + ' by ' + f(H) + ' metres with ' + f(op) + ' square metres of openings">' +
          '<rect class="ar" x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>' + c +
          (oa > 0 ? '<rect class="sf sk" x="' + (160 - ow * s / 2).toFixed(1) + '" y="' + (y + h - oh * s).toFixed(1) + '" width="' + (ow * s).toFixed(1) + '" height="' + (oh * s).toFixed(1) + '"/>' : '') +
          '<text class="b" x="160" y="22" text-anchor="middle">' + top + '</text>' +
          '<text x="160" y="' + (y + h + 16).toFixed(1) + '" text-anchor="middle">' + f(L) + ' m × ' + f(H) + ' m, less ' + f(op) + ' m² of openings</text>' +
          '<text class="lg" x="160" y="190" text-anchor="middle">orange brick, grey openings, dashed courses</text></svg>');
      }
      /* split of the wall volume: bricks and mortar, then cement and sand in the dry mortar */
      function split(M, top) {
        var V = Math.max(M.V, 1e-9), bb = Math.max(0, Math.min(1, M.nb * BV / V)), x = 30, w = 260, cw = w / (1 + M.m);
        return archSafe('<svg viewBox="0 0 320 170" role="img" aria-label="Wall volume split into bricks and mortar, and the mortar into cement and sand">' +
          '<text class="b" x="160" y="22" text-anchor="middle">' + top + '</text>' +
          '<rect class="ar" x="' + x + '" y="40" width="' + Math.max(w * bb, 1).toFixed(1) + '" height="26"/>' +
          '<rect class="sf sk" x="' + (x + w * bb).toFixed(1) + '" y="40" width="' + Math.max(w * (1 - bb), 1).toFixed(1) + '" height="26"/>' +
          '<text x="' + x + '" y="84">bricks ' + f(bb * 100, 1) + '%, mortar ' + f((1 - bb) * 100, 1) + '% of the wall</text>' +
          '<rect class="sk" x="' + x + '" y="100" width="' + cw.toFixed(1) + '" height="16"/>' +
          '<rect class="sf sk" x="' + (x + cw).toFixed(1) + '" y="100" width="' + (w - cw).toFixed(1) + '" height="16"/>' +
          '<text x="' + x + '" y="134">dry mortar ' + f(M.dry, 3) + ' m³: cement 1, sand ' + M.m + '</text>' +
          '<text class="lg" x="160" y="162" text-anchor="middle">upper bar: orange bricks, grey mortar</text></svg>');
      }
      var CH = [['t', 'Wall', '', 'one', null, [['half', 'Half brick (90 mm)'], ['one', 'One brick (190 mm)']]], ['mix', 'Mortar', '', '6', null, [['4', '1 : 4'], ['6', '1 : 6']]]];
      return {
        lab: 'From the wall size',
        pre: [['One-brick wall with a window', { t: 'one', mix: '6', L: 5, H: 3, op: 2, ws: 5 }], ['Half-brick partition, 1 : 4', { t: 'half', mix: '4', L: 4, H: 3, op: 2.1, ws: 5 }],
              ['Compound wall, 30 m', { t: 'one', mix: '6', L: 30, H: 1.8, op: 0, ws: 5 }], ['Half-brick wall in 1 : 6', { t: 'half', mix: '6', L: 3, H: 3, op: 0, ws: 5 }]],
        i: CH.concat([['L', 'Wall length', 'm', 5], ['H', 'Wall height', 'm', 3], ['op', 'Doors and windows', 'm²', 2], ['ws', 'Wastage', '%', 5]]),
        run: function (v) {
          var A = v.L * v.H - v.op, M = mat(v.t, v.mix, A, v.ws);
          return {
            main: ['Bricks', A > 0 ? M.nbw : '–', 'with wastage', 0],
            stats: [['Net wall area', A, 'm²', 2], ['Wet mortar', M.wet, 'm³', 3], ['Cement', M.bags, 'bags of 50 kg', 1], ['Sand', M.sand, 'm³', 3]],
            status: stat(v.t, v.mix, M, A > 0, 'Openings of ' + f(v.op) + ' m² are larger than the ' + f(v.L * v.H, 2) + ' m² wall.'),
            steps: steps(v.t, M, [
              'Modular brick 190 × 90 × 90 mm with 10 mm joints works to 200 × 100 × 100 mm, so a ' + (v.t === 'one' ? 'one-brick wall takes 100' : 'half-brick wall takes 50') + ' bricks per m² of face.',
              'Net area = ' + f(v.L) + ' × ' + f(v.H) + ' − ' + f(v.op) + ' = ' + u(A, 'm²', 2) + '; bricks = ' + f(A, 2) + ' × ' + M.per + ' = ' + f(M.nb, 0) + ', + ' + f(v.ws) + '% wastage = ' + u(M.nbw) + '.'
            ]),
            bim: ['Wall type: core layer <code>Thickness</code> ' + (M.tk * 1000) + ' mm with a brick material, so a material takeoff gives <code>Area</code> and <code>Volume</code> net of openings.',
                  'Add a calculated value <code>Bricks = Area × ' + M.per + '</code> in the takeoff for a live count.'],
            vals: { nbw: M.nbw, wet: M.wet, bags: M.bags, sand: M.sand }
          };
        },
        svg: function (v, r) { return v.L * v.H - v.op > 0 ? wall(v.L, v.H, v.op, f(r.vals.nbw, 0) + ' bricks, ' + (v.t === 'one' ? 'one-brick' : 'half-brick') + ' wall') : ''; },
        chk: [['nbw', 'Number of bricks', ''], ['wet', 'Wet mortar', 'm³'], ['bags', 'Cement', 'bags'], ['sand', 'Sand', 'm³']],
        alt: {
          label: 'From a BOQ volume',
          pre: [['10 m³ of one-brick walls', { t: 'one', mix: '6', V: 10, ws: 5 }], ['1 m³, no wastage', { t: 'one', mix: '6', V: 1, ws: 0 }],
                ['2 m³ of half-brick walls, 1 : 4', { t: 'half', mix: '4', V: 2, ws: 5 }]],
          i: CH.concat([['V', 'Brickwork volume', 'm³', 2.47], ['ws', 'Wastage', '%', 5]]),
          run: function (v) {
            var tk = v.t === 'one' ? 0.19 : 0.09, A = v.V / tk, M = mat(v.t, v.mix, A, v.ws);
            return {
              main: ['Bricks', M.nbw, 'with wastage', 0],
              stats: [['Bricks per m³', M.per / M.tk, '', 0], ['Wet mortar', M.wet, 'm³', 3], ['Cement', M.bags, 'bags of 50 kg', 1], ['Sand', M.sand, 'm³', 3]],
              status: stat(v.t, v.mix, M, v.V > 0, 'Enter a brickwork volume above zero.'),
              steps: steps(v.t, M, [
                'Face area = volume ÷ thickness = ' + f(v.V) + ' ÷ ' + tk + ' = ' + u(A, 'm²', 2) + '. Measure the volume on the actual ' + (tk * 1000) + ' mm thickness.',
                'Bricks = ' + f(A, 2) + ' × ' + M.per + ' per m² = ' + f(M.nb, 0) + ' (' + f(M.per / tk, 1) + ' per m³), + ' + f(v.ws) + '% wastage = ' + u(M.nbw) + '.'
              ]),
              bim: ['Material takeoff on the brick material: <code>Material: Volume</code> gives the brickwork volume net of openings; add <code>Bricks = Volume × ' + f(M.per / tk, 1) + '</code> as a calculated value.'],
              vals: { nbw: M.nbw, wet: M.wet, bags: M.bags, sand: M.sand }
            };
          },
          svg: function (v, r) { return v.V > 0 ? split(mat(v.t, v.mix, v.V / (v.t === 'one' ? 0.19 : 0.09), v.ws), f(r.vals.nbw, 0) + ' bricks in ' + f(v.V) + ' m³ of brickwork') : ''; },
          chk: [['nbw', 'Number of bricks', ''], ['wet', 'Wet mortar', 'm³'], ['bags', 'Cement', 'bags']]
        }
      };
    })()
  });
  /* str calculators */
  Object.assign(T, (function () {
    /* IS 456:2000 limit state helpers. xu,max/d from cl 38.1 note (0.48 Fe415, 0.46 Fe500); Mu,lim factors from Annex G / SP 16. */
    function XU(fy) { return fy === 415 ? 0.48 : 0.46; }
    function KL(fy) { return fy === 415 ? 0.138 : 0.133; }
    function astFor(Mu, fck, fy, b, d) { var q = 1 - 4.6 * Mu * 1e6 / (fck * b * d * d); return q >= 0 ? 0.5 * fck / fy * (1 - Math.sqrt(q)) * b * d : NaN; }
    /* Moment of resistance of a singly reinforced section, Annex G-1.1 */
    function resist(As, fck, fy, b, d) {
      var xu = 0.87 * fy * As / (0.36 * fck * b), xm = XU(fy) * d, Ml = KL(fy) * fck * b * d * d / 1e6;
      var M = 0.87 * fy * As * d * (1 - As * fy / (b * d * fck)) / 1e6;
      return { xu: xu, xm: xm, Ml: Ml, M: M, over: xu > xm, MR: xu > xm ? Ml : M };
    }
    function tk(s) { return s === true ? '<span class="tk ok">OK</span>' : s ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'; }
    function worst(a) { return a.indexOf(false) >= 0 ? false : a.indexOf('warn') >= 0 ? 'warn' : true; }
    function clearGap(b, dc, phi, n) { return n > 1 ? (b - 2 * (dc - phi / 2) - n * phi) / (n - 1) : b - 2 * (dc - phi / 2) - phi; }
    function basicLd(ss, L) { return ss ? (L > 10 ? 20 * 10 / L : 20) : 7; }
    var GRADE = [['20', 'M20'], ['25', 'M25'], ['30', 'M30']], STEEL = [['415', 'Fe415'], ['500', 'Fe500']];

    /* svg helpers: colours only through the sk, dsh, ar, sf classes */
    function cl(x, a, b) { return isFinite(x) ? Math.max(a, Math.min(b, x)) : a; }
    function n1(x) { return (isFinite(x) ? x : 0).toFixed(1); }
    function R(x, y, w, h, c) { return '<rect class="' + c + '" x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(Math.max(w, 1)) + '" height="' + n1(Math.max(h, 1)) + '"/>'; }
    function C(x, y, r, c) { return '<circle class="' + c + '" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(Math.max(r, 1)) + '"/>'; }
    function Ln(x1, y1, x2, y2, c) { return '<line class="' + (c || 'sk') + '" x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '"/>'; }
    function P(d, c) { return '<path class="' + (c || 'sk') + '" d="' + d + '"/>'; }
    function Tx(x, y, s, c, a) { return '<text' + (c ? ' class="' + c + '"' : '') + ' x="' + n1(x) + '" y="' + n1(y) + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + s + '</text>'; }
    function W(H, label, body) { return '<svg viewBox="0 0 320 ' + H + '" role="img" aria-label="' + label + '">' + body + '</svg>'; }

    /* slab: span elevation with load, and the 1 m strip in section with bars to scale */
    function slabFig(D, c, phi, s, L, wu, foot) {
      var b = '', x0 = 40, x1 = 280, yT = 46, i, x;
      for (i = 0; i < 9; i++) { x = x0 + 10 + i * (x1 - x0 - 20) / 8; b += Ln(x, 24, x, yT - 3) + P('M' + n1(x - 3) + ' ' + (yT - 8) + ' L' + n1(x) + ' ' + (yT - 3) + ' L' + n1(x + 3) + ' ' + (yT - 8)); }
      b += R(x0, yT, x1 - x0, 10, 'sf sk') + P('M' + x0 + ' ' + (yT + 10) + ' l-7 11 h14 z') + P('M' + x1 + ' ' + (yT + 10) + ' l-7 11 h14 z');
      b += Tx(160, 16, 'wu = ' + f(wu, 2) + ' kN/m²', 'b', 'middle') + Tx(160, 84, 'L = ' + f(L) + ' m, simply supported', '', 'middle');
      var sx = 30, sy = 98, w = 260, Dp = cl(D * 0.26, 18, 60), vs = Dp / Math.max(D, 1), r = cl(phi / 2 * vs, 2.2, 6);
      var yb = sy + Dp - cl(c * vs, 1, Dp / 2) - r;
      b += R(sx, sy, w, Dp, 'sf sk') + Ln(sx, yb, sx + w, yb, 'dsh');
      if (isFinite(s) && s > 0) {
        var nb = Math.min(Math.floor(1000 / s), 60), st = (1000 - (nb - 1) * s) / 2;
        b += Ln(sx + 2, yb - r - 1.5, sx + w - 2, yb - r - 1.5);
        for (i = 0; i < nb; i++) b += C(sx + (st + i * s) * 0.26, yb, r, 'ar');
      }
      b += Tx(160, sy + Dp + 18, foot, 'b', 'middle') + Tx(160, 194, 'orange main bars, dashed bar centre line', 'lg', 'middle');
      return W(200, 'One-way slab ' + f(D, 0) + ' millimetres deep over ' + f(L) + ' metres, with ' + phi + ' millimetre bars', b);
    }

    /* beam: section to scale with tension bars, hangers, stirrup and neutral axis */
    function beamFig(bw, D, dc, phi, n, ss, xu, lines, show) {
      var sc = Math.min(150 / Math.max(D, 1), 150 / Math.max(bw, 1)), w = bw * sc, h = D * sc, X = 105 - w / 2, Y = 28, b = '';
      var ins = cl((dc - phi / 2) * sc, 3, w / 3), r = cl(phi / 2 * sc, 2.5, 9), cs = Math.max(phi, 25);
      b += R(X, Y, w, h, 'sf sk') + R(X + ins, Y + ins, w - 2 * ins, h - 2 * ins, 'dsh');
      var hr = cl(5 * sc, 2, 4), hy = ss ? Y + ins + hr : Y + h - ins - hr;
      b += C(X + ins + hr, hy, hr, 'sk') + C(X + w - ins - hr, hy, hr, 'sk');
      if (show) {
        var nmax = Math.max(1, Math.floor((bw - 2 * (dc - phi / 2) + cs) / (phi + cs))), nn = Math.min(Math.max(Math.round(n), 0), 30);
        var rows = nn <= nmax ? [nn] : [Math.min(nmax, nn), nn - Math.min(nmax, nn)], i, j;
        for (j = 0; j < rows.length; j++) {
          var k = rows[j], yb = ss ? Y + h - cl(dc * sc, r + 1, h / 2) - j * (phi + 25) * sc : Y + cl(dc * sc, r + 1, h / 2) + j * (phi + 25) * sc;
          var xa = X + cl(dc * sc, r + 1, w / 2), xb = X + w - cl(dc * sc, r + 1, w / 2);
          for (i = 0; i < k; i++) b += C(k === 1 ? (xa + xb) / 2 : xa + i * (xb - xa) / (k - 1), yb, r, 'ar');
        }
        if (isFinite(xu) && xu > 0) {
          var yn = ss ? Y + cl(xu * sc, 2, h - 2) : Y + h - cl(xu * sc, 2, h - 2);
          b += Ln(X - 6, yn, X + w + 6, yn, 'dsh') + Tx(X - 9, yn + 4, 'xu', '', 'end');
        }
      }
      lines.forEach(function (t, i) { b += Tx(196, 44 + i * 20, t, i === 0 ? 'b' : '', ''); });
      b += Tx(160, 204, 'orange bars, dashed stirrup and xu', 'lg', 'middle');
      return W(210, 'Beam section ' + f(bw, 0) + ' by ' + f(D, 0) + ' millimetres with ' + f(n, 0) + ' bars of ' + phi + ' millimetres', b);
    }

    /* column: section to scale, bars round the tie, and a load ÷ capacity bar */
    function colFig(bw, D, phi, n, Pu, cap, lines) {
      var sc = 150 / Math.max(bw, D, 1), w = bw * sc, h = D * sc, X = 95 - w / 2, Y = 22 + (150 - h) / 2, b = '';
      var t = cl(40 * sc, 3, Math.min(w, h) / 4), ic = cl((48 + phi / 2) * sc, t + 2, Math.min(w, h) / 2 - 1), r = cl(phi / 2 * sc, 2.5, 8);
      b += R(X, Y, w, h, 'sf sk') + R(X + t, Y + t, w - 2 * t, h - 2 * t, 'dsh');
      var nn = Math.min(Math.max(Math.round(n), 4), 40), ex = nn - 4, sides = D > bw ? ['l', 'r', 't', 'b'] : ['t', 'b', 'l', 'r'], cnt = { t: 0, b: 0, l: 0, r: 0 }, i, j;
      for (i = 0; i < ex; i++) cnt[sides[i % 4]]++;
      var xa = X + ic, xb = X + w - ic, ya = Y + ic, yb = Y + h - ic;
      [[xa, ya], [xb, ya], [xa, yb], [xb, yb]].forEach(function (p) { b += C(p[0], p[1], r, 'ar'); });
      for (j = 1; j <= cnt.t; j++) b += C(xa + j * (xb - xa) / (cnt.t + 1), ya, r, 'ar');
      for (j = 1; j <= cnt.b; j++) b += C(xa + j * (xb - xa) / (cnt.b + 1), yb, r, 'ar');
      for (j = 1; j <= cnt.l; j++) b += C(xa, ya + j * (yb - ya) / (cnt.l + 1), r, 'ar');
      for (j = 1; j <= cnt.r; j++) b += C(xb, ya + j * (yb - ya) / (cnt.r + 1), r, 'ar');
      lines.forEach(function (s, i) { b += Tx(186, 40 + i * 20, s, i === 0 ? 'b' : '', ''); });
      var ut = Pu / cap, bw2 = 110, fx = 186 + bw2 / 1.25;
      b += R(186, 136, bw2, 10, 'sf') + R(186, 136, cl(ut / 1.25, 0, 1) * bw2, 10, 'ar') + Ln(fx, 131, fx, 151, 'dsh');
      b += Tx(186, 164, 'Pu ÷ capacity ' + f(ut, 2), '', '');
      b += Tx(160, 192, 'orange bars, dashed ties, gauge mark at 1.0', 'lg', 'middle');
      return W(200, 'Column section ' + f(bw, 0) + ' by ' + f(D, 0) + ' millimetres with ' + nn + ' bars of ' + phi + ' millimetres', b);
    }

    /* footing: plan to scale on the left, soil pressure under it on the right */
    function footFig(L, B, cmm, pmin, pmax, q, cont, foot) {
      var sc = 130 / Math.max(L, B, 0.1), w = L * sc, h = B * sc, X = 90 - w / 2, Y = 20 + (130 - h) / 2, b = '';
      b += R(X, Y, w, h, 'sf sk');
      if (cmm > 0) { var cw = cl(cmm / 1000 * sc, 3, Math.min(w, h)); b += R(90 - cw / 2, 85 - cw / 2, cw, cw, 'ar'); }
      else b += Ln(84, 85, 96, 85) + Ln(90, 79, 90, 91);
      b += Tx(90, Y + h + 14, f(L, 2) + ' × ' + f(B, 2) + ' m', 'b', 'middle');
      var x0 = 196, x1 = 306, top = 52, k = 70 / Math.max(q, pmax, 1), pa = Math.max(pmin, 0) * k, pb = cl(pmax * k, 0, 70);
      b += R(x0, top - 8, x1 - x0, 8, 'sf sk');
      var xs = cont < 1 ? x1 - cl(cont, 0, 1) * (x1 - x0) : x0;
      b += P('M' + n1(xs) + ' ' + top + ' L' + x1 + ' ' + top + ' L' + x1 + ' ' + n1(top + pb) + ' L' + n1(xs) + ' ' + n1(top + (cont < 1 ? 0 : pa)) + ' Z', 'ar');
      b += Ln(x0 - 4, top + q * k, x1 + 4, top + q * k, 'dsh') + Tx(x1, top + q * k + 13, 'SBC ' + f(q, 0), '', 'end');
      b += Tx(x0, 32, 'pressure, kN/m²', '', '') + Tx(x0, top + Math.max(pb, q * k) + 28, 'max ' + f(pmax, 0) + (pmin !== pmax ? ', min ' + f(Math.max(pmin, 0), 0) : ''), 'b', '');
      b += Tx(160, 180, foot, '', 'middle') + Tx(160, 196, 'orange column and pressure, dashed SBC', 'lg', 'middle');
      return W(200, 'Footing plan ' + f(L, 2) + ' by ' + f(B, 2) + ' metres with the soil pressure under it', b);
    }

    return {
      slab: (function () {
        function load(v) { var DL = 25 * v.D / 1000, w = DL + v.FF + v.LL; return { DL: DL, w: w, wu: 1.5 * w, Mu: 1.5 * w * v.L * v.L / 8 }; }
        function defl(Lx, bl, fs, pt) {
          var st = Lx <= bl ? true : Lx <= 2 * bl ? 'warn' : false;
          return [st, 'Deflection: span ÷ d = ' + u(Lx, '', 1) + ' against the basic ' + f(bl, 1) + ' (cl 23.2.1). ' + (st === true ? tk(true) :
            'The modification factor from IS 456 Fig 4 must be at least ' + f(Lx / bl, 2) + '. Read it at fs = 0.58 fy × Ast needed ÷ Ast provided = ' + f(fs, 0) + ' N/mm² and pt = ' + f(pt, 2) + '%. Fig 4 stops at 2.0 ' + tk(st))];
        }
        var LOADSTEP = function (v, ld) { return 'Loads per m²: self-weight = 25 × ' + f(v.D / 1000, 3) + ' = ' + f(ld.DL, 3) + ', + finish ' + f(v.FF) + ' + live ' + f(v.LL) + ' = ' + u(ld.w, 'kN/m²', 3) + '. Factored: wu = 1.5 × ' + f(ld.w, 3) + ' = ' + u(ld.wu, 'kN/m²', 3) + '.'; };
        var MSTEP = function (v, ld) { return 'Moment on a 1 m strip, simply supported: Mu = wu L² ÷ 8 = ' + f(ld.wu, 3) + ' × ' + f(v.L) + '² ÷ 8 = ' + u(ld.Mu, 'kNm', 2) + ' per m.'; };
        var SLABIN = [['fck', 'Concrete', '', '25', null, GRADE], ['fy', 'Steel', '', '500', null, STEEL],
          ['phi', 'Main bar', '', '10', null, [['8', '8 mm'], ['10', '10 mm'], ['12', '12 mm']]]];
        return {
          lab: 'Design the slab',
          pre: [['Kitchen, 2.5 m at 150 mm', { fck: '25', fy: '500', phi: '10', L: 2.5, D: 150, c: 20, FF: 1.0, LL: 2.0 }],
                ['School classroom, 4.2 m', { fck: '25', fy: '500', phi: '10', L: 4.2, D: 175, c: 20, FF: 1.5, LL: 3.0 }],
                ['Office with files, 4.5 m', { fck: '30', fy: '500', phi: '12', L: 4.5, D: 190, c: 20, FF: 1.5, LL: 4.0 }],
                ['Too thin: 5 m at 125 mm', { fck: '20', fy: '415', phi: '10', L: 5.0, D: 125, c: 20, FF: 1.0, LL: 3.0 }]],
          i: SLABIN.concat([['L', 'Effective span, L', 'm', 3.0], ['D', 'Slab depth, D', 'mm', 125], ['c', 'Clear cover', 'mm', 20],
              ['FF', 'Floor finish', 'kN/m²', 1.0], ['LL', 'Live load', 'kN/m²', 2.0]]),
          run: function (v) {
            var fck = +v.fck, fy = +v.fy, phi = +v.phi, b = 1000, k = KL(fy);
            var d = v.D - v.c - phi / 2, ld = load(v), Mu = ld.Mu, Mlim = k * fck * b * d * d / 1e6;
            var Ast = astFor(Mu, fck, fy, b, d), cM = Mu <= Mlim && isFinite(Ast);
            var Amin = 0.0012 * b * v.D, Areq = Math.max(cM ? Ast : 0, Amin), ab = PI * phi * phi / 4;
            var smax = Math.min(3 * d, 300), s = Math.min(Math.floor(1000 * ab / Areq / 10) * 10, smax);
            var sd = Math.min(Math.floor(1000 * (PI * 16) / Amin / 10) * 10, Math.min(5 * d, 450));
            var Ap = 1000 * ab / s, pt = Ap / (b * d) * 100, fs = 0.58 * fy * Areq / Ap, Lx = v.L * 1000 / d, bl = basicLd(true, v.L);
            var gap = s - phi, cG = gap >= Math.max(phi, 25) ? true : 'warn', DF = defl(Lx, bl, fs, pt);
            var st = !cM ? false : worst([DF[0], cG]);
            var txt = !cM ? 'Too thin: Mu = ' + f(Mu, 2) + ' kNm per m is above Mu,lim = ' + f(Mlim, 2) + ' kNm per m. Increase D.' :
              DF[0] === false ? 'Bending works, but span ÷ d = ' + f(Lx, 1) + ' is above ' + f(2 * bl, 0) + ', which no Fig 4 factor reaches. Increase D.' :
              cG !== true ? 'Bending works, but the clear gap between bars is ' + f(gap, 0) + ' mm, under ' + Math.max(phi, 25) + ' mm. Use a larger bar.' :
              DF[0] === 'warn' ? 'Works for bending. Span ÷ d = ' + f(Lx, 1) + ' is above the basic ' + f(bl, 0) + ', so the Fig 4 factor must reach ' + f(Lx / bl, 2) + '. Check it.' :
              'Works: Mu = ' + f(Mu, 2) + ' of ' + f(Mlim, 2) + ' kNm per m, and span ÷ d = ' + f(Lx, 1) + ' is within the basic ' + f(bl, 0) + '.';
            return {
              main: ['Main steel', cM ? phi + ' mm @ ' + f(s, 0) : 'Slab too thin', cM ? 'mm c/c' : ''],
              stats: [['Mu', Mu, 'kNm per m', 2], ['Ast needed', cM ? Areq : '–', 'mm² per m', 0], ['Effective depth d', d, 'mm', 1], ['Span ÷ d', Lx, '', 1]],
              status: [st, txt],
              steps: [
                'Effective depth: d = D − cover − φ ÷ 2 = ' + f(v.D) + ' − ' + f(v.c) + ' − ' + phi / 2 + ' = ' + u(d, 'mm', 1) + '.',
                LOADSTEP(v, ld), MSTEP(v, ld),
                'Limit: Mu,lim = ' + k + ' × fck × b × d² = ' + k + ' × ' + fck + ' × 1,000 × ' + f(d, 1) + '² = ' + u(Mlim, 'kNm', 2) + ' ' + ok(cM),
                cM ? 'Steel: Ast = (0.5 fck ÷ fy) [1 − √(1 − 4.6 Mu ÷ (fck b d²))] b d = (0.5 × ' + fck + ' ÷ ' + fy + ') × [1 − √(1 − 4.6 × ' + f(Mu * 1e6, 0) + ' ÷ (' + fck + ' × 1,000 × ' + f(d, 1) + '²))] × 1,000 × ' + f(d, 1) + ' = ' + u(Ast, 'mm²', 0) + '.' : 'Steel: not worked out, because Mu is above Mu,lim.',
                'Minimum steel (HYSD bars): 0.12% × b × D = 0.0012 × 1,000 × ' + f(v.D) + ' = ' + u(Amin, 'mm²', 0) + '.' + (cM ? ' Use ' + u(Areq, 'mm²', 0) + '.' : ''),
                cM ? 'Spacing = 1,000 × (π φ² ÷ 4) ÷ Ast = 1,000 × ' + f(ab, 1) + ' ÷ ' + f(Areq, 0) + ' = ' + f(1000 * ab / Areq, 0) + ' mm, rounded down to 10 mm and limited to the smaller of 3d and 300 mm (' + f(smax, 0) + ') → ' + u(s, 'mm', 0) + '. Provided ' + f(Ap, 0) + ' mm² per m, pt = ' + f(pt, 2) + '%.' : '',
                cM ? 'Clear gap between bars = ' + f(s) + ' − ' + phi + ' = ' + u(gap, 'mm', 0) + '; at least the bar size and 20 mm aggregate + 5 = ' + Math.max(phi, 25) + ' mm (cl 26.3.2) ' + tk(cG) : '',
                'Distribution steel at the minimum 0.12%: 8 mm bars @ ' + u(sd, 'mm', 0) + ' (spacing limited to the smaller of 5d and 450 mm).',
                cM ? DF[1] : ''
              ],
              bim: ['Floor type: structural layer = ' + f(v.D) + ' mm. Rebar cover setting = ' + f(v.c) + ' mm.',
                    cM ? 'Area reinforcement: <code>Bottom Major Bar Type</code> = ' + phi + ' mm, <code>Bottom Major Spacing</code> = ' + f(s, 0) + ' mm; <code>Bottom Minor Bar Type</code> = 8 mm, <code>Bottom Minor Spacing</code> = ' + f(sd, 0) + ' mm.' : 'Area reinforcement: set it once the floor type is thick enough; no bars are set for a slab that fails in bending.',
                    'Give MEP the soffit level: the slab depth sets the top of the services zone below.'],
              vals: { d: d, Mu: Mu, Ast: cM ? Areq : 0, s: cM ? s : 0, Mlim: Mlim, wu: ld.wu }
            };
          },
          svg: function (v, r) {
            var cM = r.main[1] !== 'Slab too thin';
            return slabFig(v.D, v.c, +v.phi, cM ? r.vals.s : NaN, v.L, r.vals.wu, cM ? v.phi + ' @ ' + f(r.vals.s, 0) + ' mm c/c · D ' + f(v.D) + ' · d ' + f(r.vals.d, 0) + ' mm' : 'D ' + f(v.D) + ' mm is too thin for this span');
          },
          chk: [['Mu', 'Design moment Mu', 'kNm per m'], ['Ast', 'Steel area needed', 'mm² per m'], ['s', 'Main bar spacing', 'mm'], ['d', 'Effective depth', 'mm']],
          alt: {
            label: 'Check a given slab',
            pre: [['Corridor, 2 m at 125 mm', { fck: '25', fy: '500', phi: '8', L: 2.0, D: 125, c: 20, s: 200, FF: 1.0, LL: 3.0 }],
                  ['Bedroom, 3.6 m at 150 mm', { fck: '25', fy: '500', phi: '10', L: 3.6, D: 150, c: 20, s: 150, FF: 1.0, LL: 2.0 }],
                  ['Bars too far apart: 10 @ 320', { fck: '25', fy: '500', phi: '10', L: 2.5, D: 125, c: 20, s: 320, FF: 1.0, LL: 2.0 }],
                  ['Too thin: 4.5 m at 125 mm', { fck: '20', fy: '415', phi: '10', L: 4.5, D: 125, c: 20, s: 150, FF: 1.0, LL: 3.0 }]],
            i: SLABIN.concat([['L', 'Effective span, L', 'm', 3.0], ['D', 'Slab depth, D', 'mm', 125], ['c', 'Clear cover', 'mm', 20],
                ['s', 'Main bar spacing', 'mm', 150], ['FF', 'Floor finish', 'kN/m²', 1.0], ['LL', 'Live load', 'kN/m²', 2.0]]),
            run: function (v) {
              var fck = +v.fck, fy = +v.fy, phi = +v.phi, b = 1000, d = v.D - v.c - phi / 2, ld = load(v), Mu = ld.Mu;
              var ab = PI * phi * phi / 4, As = 1000 * ab / v.s, Rr = resist(As, fck, fy, b, d), MR = Rr.MR;
              var Amin = 0.0012 * b * v.D, smax = Math.min(3 * d, 300), Aneed = astFor(Mu, fck, fy, b, d);
              var Lx = v.L * 1000 / d, bl = basicLd(true, v.L), pt = As / (b * d) * 100, fs = 0.58 * fy * Math.min(isFinite(Aneed) ? Math.max(Aneed, Amin) : As, As) / As;
              var cB = MR >= Mu && !Rr.over, cA = As >= Amin, cS = v.s <= smax, gap = v.s - phi, cG = gap >= Math.max(phi, 25) ? true : 'warn', DF = defl(Lx, bl, fs, pt);
              var st = worst([cB, cA, cS, DF[0], cG]);
              var txt = Rr.over ? 'Over-reinforced: xu = ' + f(Rr.xu, 0) + ' mm is above xu,max = ' + f(Rr.xm, 0) + ' mm. Annex G asks for a redesign; increase D.' :
                !cB ? 'Fails in bending: Mu = ' + f(Mu, 2) + ' kNm per m is above the capacity of ' + f(MR, 2) + ' kNm per m.' :
                !cA ? 'Steel ' + f(As, 0) + ' mm² per m is under the 0.12% minimum of ' + f(Amin, 0) + ' mm² per m. Close the spacing.' :
                !cS ? 'Spacing ' + f(v.s) + ' mm is above the limit of ' + f(smax, 0) + ' mm (3d or 300 mm, cl 26.3.3). Close the spacing.' :
                DF[0] === false ? 'Bending works, but span ÷ d = ' + f(Lx, 1) + ' is above ' + f(2 * bl, 0) + ', which no Fig 4 factor reaches. Increase D.' :
                cG !== true ? 'Works, but the clear gap of ' + f(gap, 0) + ' mm is under ' + Math.max(phi, 25) + ' mm. Concrete will not flow between the bars.' :
                DF[0] === 'warn' ? 'Bending works (' + f(Mu, 2) + ' of ' + f(MR, 2) + ' kNm per m). Span ÷ d = ' + f(Lx, 1) + ' needs a Fig 4 factor of ' + f(Lx / bl, 2) + '. Check it.' :
                'Works: Mu = ' + f(Mu, 2) + ' of ' + f(MR, 2) + ' kNm per m, and span ÷ d = ' + f(Lx, 1) + ' is within the basic ' + f(bl, 0) + '.';
              return {
                main: ['Moment capacity', MR, 'kNm per m', 2],
                stats: [['Mu demand', Mu, 'kNm per m', 2], ['Steel provided', As, 'mm² per m', 0], ['Mu ÷ capacity', Mu / MR, '', 2], ['Span ÷ d', Lx, '', 1]],
                status: [st, txt],
                steps: [
                  'Effective depth: d = D − cover − φ ÷ 2 = ' + f(v.D) + ' − ' + f(v.c) + ' − ' + phi / 2 + ' = ' + u(d, 'mm', 1) + '.',
                  LOADSTEP(v, ld), MSTEP(v, ld),
                  'Steel provided: Ast = 1,000 × (π φ² ÷ 4) ÷ s = 1,000 × ' + f(ab, 1) + ' ÷ ' + f(v.s) + ' = ' + u(As, 'mm²', 0) + ' per m, pt = ' + f(pt, 2) + '%.',
                  'Neutral axis: xu = 0.87 fy Ast ÷ (0.36 fck b) = 0.87 × ' + fy + ' × ' + f(As, 0) + ' ÷ (0.36 × ' + fck + ' × 1,000) = ' + u(Rr.xu, 'mm', 1) + '. Limit xu,max = ' + XU(fy) + ' d = ' + f(Rr.xm, 1) + ' mm ' + ok(!Rr.over),
                  Rr.over ? 'Over-reinforced, so the capacity is taken as Mu,lim = ' + KL(fy) + ' fck b d² = ' + u(Rr.Ml, 'kNm', 2) + ', and the section should be redesigned.' :
                    'Capacity: MR = 0.87 fy Ast d (1 − Ast fy ÷ (b d fck)) = 0.87 × ' + fy + ' × ' + f(As, 0) + ' × ' + f(d, 1) + ' × (1 − ' + f(As, 0) + ' × ' + fy + ' ÷ (1,000 × ' + f(d, 1) + ' × ' + fck + ')) = ' + u(MR, 'kNm', 2) + ' per m against Mu = ' + f(Mu, 2) + ' ' + ok(cB),
                  'Minimum steel 0.12% × 1,000 × ' + f(v.D) + ' = ' + f(Amin, 0) + ' mm² per m ' + ok(cA),
                  'Spacing ' + f(v.s) + ' mm; limit the smaller of 3d = ' + f(3 * d, 0) + ' and 300 mm ' + ok(cS) + '. Clear gap ' + f(gap, 0) + ' mm, at least ' + Math.max(phi, 25) + ' mm ' + tk(cG),
                  DF[1]
                ],
                bim: ['Read the floor type structural layer (' + f(v.D) + ' mm) and the area reinforcement <code>Bottom Major Spacing</code> (' + f(v.s) + ' mm) and <code>Bottom Major Bar Type</code> (' + phi + ' mm) from the model.',
                      'Add a yes/no shared parameter <code>Slab Check</code> to the floor schedule, so slabs that fail can be filtered and coloured in plan views.'],
                vals: { d: d, Mu: Mu, As: As, MR: MR, wu: ld.wu }
              };
            },
            svg: function (v, r) { return slabFig(v.D, v.c, +v.phi, v.s, v.L, r.vals.wu, v.phi + ' @ ' + f(v.s) + ' mm c/c · MR ' + f(r.vals.MR, 1) + ' kNm per m'); },
            chk: [['Mu', 'Design moment Mu', 'kNm per m'], ['As', 'Steel provided', 'mm² per m'], ['MR', 'Moment capacity', 'kNm per m']]
          }
        };
      })(),

      beam: (function () {
        function load(v) { var ss = v.sup === 'ss', sw = 25 * v.b * v.D / 1e6, wt = v.w + sw, wu = 1.5 * wt; return { ss: ss, sw: sw, wt: wt, wu: wu, Mu: ss ? wu * v.L * v.L / 8 : wu * v.L * v.L / 2 }; }
        var LSTEP = function (v, ld) { return 'Self-weight = 25 × ' + f(v.b / 1000, 3) + ' × ' + f(v.D / 1000, 3) + ' = ' + f(ld.sw, 2) + ' kN/m; total = ' + f(v.w) + ' + ' + f(ld.sw, 2) + ' = ' + u(ld.wt, 'kN/m', 2) + '; factored wu = 1.5 × ' + f(ld.wt, 2) + ' = ' + u(ld.wu, 'kN/m', 2) + '.'; };
        var MSTEP = function (v, ld) { return 'Moment: Mu = wu L² ÷ ' + (ld.ss ? '8' : '2') + ' = ' + f(ld.wu, 2) + ' × ' + f(v.L) + '² ÷ ' + (ld.ss ? 8 : 2) + ' = ' + u(ld.Mu, 'kNm', 1) + '.'; };
        var GSTEP = function (gap, need, cG) { return 'Clear gap between bars in one layer = (b − 2 × side cover to bar − n φ) ÷ (n − 1) = ' + u(gap, 'mm', 0) + ', taking the side cover to the bar centre equal to the bottom value. At least the bar size and 20 mm aggregate + 5 = ' + need + ' mm (cl 26.3.2) ' + tk(cG) + (cG === true ? '' : ' Two layers lower d, so recheck.'); };
        var DSTEP = function (Lx, bl, cD, ss, L) { return 'Deflection: span ÷ d = ' + u(Lx, '', 1) + ' against the basic ' + f(bl, 1) + (ss && L > 10 ? ' (20 × 10 ÷ span, as the span is over 10 m)' : '') + ' ' + tk(cD) + (cD === true ? '' : ' Apply the Fig 4 and Fig 5 modification factors.') + ' Shear is not covered here.'; };
        var BIN = [['sup', 'Support', '', 'ss', null, [['ss', 'Simply supported'], ['ca', 'Cantilever']]], ['fck', 'Concrete', '', '25', null, GRADE], ['fy', 'Steel', '', '500', null, STEEL],
          ['phi', 'Main bar', '', '16', null, [['12', '12 mm'], ['16', '16 mm'], ['20', '20 mm']]]];
        return {
          lab: 'Design the beam',
          pre: [['Flat, 4 m room beam', { sup: 'ss', fck: '25', fy: '500', phi: '12', L: 4.0, b: 230, D: 400, dc: 40, w: 15 }],
                ['Office, 6 m span', { sup: 'ss', fck: '25', fy: '500', phi: '20', L: 6.0, b: 300, D: 600, dc: 45, w: 35 }],
                ['Balcony cantilever, 1.5 m', { sup: 'ca', fck: '25', fy: '500', phi: '16', L: 1.5, b: 230, D: 400, dc: 40, w: 12 }],
                ['Too shallow: 7 m at 450 mm', { sup: 'ss', fck: '20', fy: '415', phi: '20', L: 7.0, b: 230, D: 450, dc: 45, w: 30 }]],
          i: BIN.concat([['L', 'Effective span, L', 'm', 5.0], ['b', 'Width, b', 'mm', 230], ['D', 'Overall depth, D', 'mm', 450],
              ['dc', 'Cover to bar centre', 'mm', 40], ['w', 'Load without self-weight', 'kN/m', 20]]),
          run: function (v) {
            var fck = +v.fck, fy = +v.fy, phi = +v.phi, ld = load(v), ss = ld.ss, Mu = ld.Mu;
            var d = v.D - v.dc, k = KL(fy), Mlim = k * fck * v.b * d * d / 1e6, Ast = astFor(Mu, fck, fy, v.b, d), Amin = 0.85 * v.b * d / fy, Amax = 0.04 * v.b * v.D;
            var cM = Mu <= Mlim && isFinite(Ast), Areq = cM ? Math.max(Ast, Amin) : 0, ab = PI * phi * phi / 4, n = cM ? Math.max(2, Math.ceil(Areq / ab - 1e-9)) : 0;
            var Lx = v.L * 1000 / d, bl = basicLd(ss, v.L), cX = n * ab <= Amax, cD = Lx <= bl ? true : 'warn';
            var gap = clearGap(v.b, v.dc, phi, n), need = Math.max(phi, 25), cG = gap >= need ? true : 'warn', xu = 0.87 * fy * n * ab / (0.36 * fck * v.b);
            var st = !cM || !cX ? false : worst([cD, cG]);
            return {
              main: [ss ? 'Bottom steel' : 'Top steel', cM ? n + ' bars of ' + phi : 'Section too small', cM ? 'mm' : ''],
              stats: [['Mu', Mu, 'kNm', 1], ['Mu,lim', Mlim, 'kNm', 1], ['Ast needed', cM ? Areq : '–', 'mm²', 0], ['Span ÷ d', Lx, 'basic ' + f(bl, 1), 1]],
              status: [st, !cM ? 'Too shallow: Mu = ' + f(Mu, 1) + ' kNm is above Mu,lim = ' + f(Mlim, 1) + ' kNm. Increase D (or b).' :
                       !cX ? 'Too much steel: ' + f(n * ab, 0) + ' mm² is above 4% of bD (' + f(Amax, 0) + ' mm²). Increase the section.' :
                       cG !== true ? 'Works for bending, but ' + n + ' bars of ' + phi + ' mm leave a ' + f(gap, 0) + ' mm gap, under ' + need + ' mm. Use two layers or larger bars, then recheck d.' :
                       cD !== true ? 'Works for bending. Span ÷ d = ' + f(Lx, 1) + ' is above the basic ' + f(bl, 1) + ', so check deflection with the modification factors.' :
                       'Works: Mu = ' + f(Mu, 1) + ' of ' + f(Mlim, 1) + ' kNm limit, and span ÷ d = ' + f(Lx, 1) + ' is within the basic ' + f(bl, 1) + '.'],
              steps: [
                'Effective depth d = D − cover to bar centre = ' + f(v.D) + ' − ' + f(v.dc) + ' = ' + u(d, 'mm', 0) + '.',
                LSTEP(v, ld), MSTEP(v, ld),
                'Limit: Mu,lim = ' + k + ' × fck × b × d² = ' + k + ' × ' + fck + ' × ' + f(v.b) + ' × ' + f(d) + '² = ' + u(Mlim, 'kNm', 1) + ' ' + ok(cM),
                cM ? 'Steel: Ast = (0.5 fck ÷ fy) [1 − √(1 − 4.6 Mu ÷ (fck b d²))] b d = ' + u(Ast, 'mm²', 0) + '. Minimum 0.85 b d ÷ fy = 0.85 × ' + f(v.b) + ' × ' + f(d) + ' ÷ ' + fy + ' = ' + f(Amin, 0) + ' mm². Use ' + u(Areq, 'mm²', 0) + '.' : 'Steel and bars: not worked out, because Mu is above Mu,lim. Make the section deeper or wider first.',
                cM ? 'Bars: one ' + phi + ' mm bar = ' + f(ab, 1) + ' mm², so ' + f(Areq, 0) + ' ÷ ' + f(ab, 1) + ' → ' + u(n) + ' bars (' + f(n * ab, 0) + ' mm²). Maximum 4% of bD = ' + f(Amax, 0) + ' mm² ' + ok(cX) : '',
                cM ? GSTEP(gap, need, cG) : '',
                DSTEP(Lx, bl, cD, ss, v.L)
              ],
              bim: ['Beam type: <code>b</code> = ' + f(v.b) + ' mm, <code>h</code> = ' + f(v.D) + ' mm. Concrete material with <code>Concrete Compression</code> ' + fck + ' MPa.',
                    cM ? 'Rebar: ' + n + ' × ' + phi + ' mm, <code>Rebar Cover Settings</code> to suit the exposure; tag <code>Bar Diameter</code> and <code>Quantity</code>.' : 'Rebar: resize the beam type first; no bars are set for a section that is too small.'],
              vals: { Mu: Mu, Ast: Areq, n: n, Mlim: Mlim, d: d, xu: xu }
            };
          },
          svg: function (v, r) {
            var cM = r.main[1] !== 'Section too small', phi = +v.phi, n = r.vals.n;
            return beamFig(v.b, v.D, v.dc, phi, n, v.sup === 'ss', r.vals.xu, cM ? [f(v.b, 0) + ' × ' + f(v.D, 0) + ' mm', 'd = ' + f(r.vals.d, 0) + ' mm', n + ' × ' + phi + ' = ' + f(n * PI * phi * phi / 4, 0) + ' mm²', 'Mu ' + f(r.vals.Mu, 1) + ' kNm', 'Mu,lim ' + f(r.vals.Mlim, 1) + ' kNm'] :
              [f(v.b, 0) + ' × ' + f(v.D, 0) + ' mm', 'Section too small', 'Mu ' + f(r.vals.Mu, 1) + ' kNm', 'Mu,lim ' + f(r.vals.Mlim, 1) + ' kNm'], cM);
          },
          chk: [['Mu', 'Design moment Mu', 'kNm'], ['Ast', 'Steel area needed', 'mm²'], ['n', 'Number of bars', ''], ['Mlim', 'Limiting moment Mu,lim', 'kNm']],
          alt: {
            label: 'Check a given section',
            pre: [['Flat beam, 230 × 400, 4 × 12', { sup: 'ss', fck: '25', fy: '500', phi: '12', n: 4, L: 4.0, b: 230, D: 400, dc: 40, w: 15 }],
                  ['Office, 300 × 600, 5 × 20', { sup: 'ss', fck: '25', fy: '500', phi: '20', n: 5, L: 6.0, b: 300, D: 600, dc: 45, w: 35 }],
                  ['Cantilever, 230 × 400, 3 × 16', { sup: 'ca', fck: '25', fy: '500', phi: '16', n: 3, L: 1.5, b: 230, D: 400, dc: 40, w: 12 }],
                  ['Under-designed: 2 × 16 for 6 m', { sup: 'ss', fck: '20', fy: '415', phi: '16', n: 2, L: 6.0, b: 230, D: 450, dc: 40, w: 25 }]],
            i: BIN.concat([['n', 'Number of bars', '', 4], ['L', 'Effective span, L', 'm', 5.0], ['b', 'Width, b', 'mm', 230], ['D', 'Overall depth, D', 'mm', 450],
                ['dc', 'Cover to bar centre', 'mm', 40], ['w', 'Load without self-weight', 'kN/m', 20]]),
            run: function (v) {
              var fck = +v.fck, fy = +v.fy, phi = +v.phi, ld = load(v), ss = ld.ss, Mu = ld.Mu, d = v.D - v.dc, ab = PI * phi * phi / 4, As = v.n * ab;
              var Rr = resist(As, fck, fy, v.b, d), MR = Rr.MR, Amin = 0.85 * v.b * d / fy, Amax = 0.04 * v.b * v.D, Lx = v.L * 1000 / d, bl = basicLd(ss, v.L);
              var cB = MR >= Mu && !Rr.over, cN = v.n >= 2, cA = As >= Amin, cX = As <= Amax, cD = Lx <= bl ? true : 'warn';
              var gap = clearGap(v.b, v.dc, phi, v.n), need = Math.max(phi, 25), cG = gap >= need ? true : 'warn';
              var st = worst([cB, cN, cA, cX, cD, cG]);
              var txt = Rr.over ? 'Over-reinforced: xu = ' + f(Rr.xu, 0) + ' mm is above xu,max = ' + f(Rr.xm, 0) + ' mm. Annex G asks for a redesign: deepen the section or add compression steel.' :
                !cB ? 'Fails in bending: Mu = ' + f(Mu, 1) + ' kNm is above the capacity of ' + f(MR, 1) + ' kNm. Add bars or deepen the beam.' :
                !cN ? 'A beam needs at least 2 main bars.' :
                !cA ? 'Steel ' + f(As, 0) + ' mm² is under the minimum 0.85 bd ÷ fy = ' + f(Amin, 0) + ' mm².' :
                !cX ? 'Steel ' + f(As, 0) + ' mm² is above 4% of bD (' + f(Amax, 0) + ' mm²).' :
                cG !== true ? 'Strong enough (' + f(Mu, 1) + ' of ' + f(MR, 1) + ' kNm), but the bar gap of ' + f(gap, 0) + ' mm is under ' + need + ' mm. Check the layering.' :
                cD !== true ? 'Strong enough (' + f(Mu, 1) + ' of ' + f(MR, 1) + ' kNm). Span ÷ d = ' + f(Lx, 1) + ' is above the basic ' + f(bl, 1) + ', so check deflection.' :
                'Works: Mu = ' + f(Mu, 1) + ' kNm against a capacity of ' + f(MR, 1) + ' kNm, under-reinforced.';
              return {
                main: ['Moment capacity', MR, 'kNm', 1],
                stats: [['Mu demand', Mu, 'kNm', 1], ['Mu,lim', Rr.Ml, 'kNm', 1], ['Mu ÷ capacity', Mu / MR, '', 2], ['xu ÷ d', Rr.xu / d, 'limit ' + XU(fy), 3]],
                status: [st, txt],
                steps: [
                  'Effective depth d = ' + f(v.D) + ' − ' + f(v.dc) + ' = ' + u(d, 'mm', 0) + '. Steel: ' + f(v.n) + ' × ' + f(ab, 1) + ' = ' + u(As, 'mm²', 0) + ' (' + f(As / (v.b * d) * 100, 2) + '% of bd).',
                  LSTEP(v, ld), MSTEP(v, ld),
                  'Neutral axis: xu = 0.87 fy Ast ÷ (0.36 fck b) = 0.87 × ' + fy + ' × ' + f(As, 0) + ' ÷ (0.36 × ' + fck + ' × ' + f(v.b) + ') = ' + u(Rr.xu, 'mm', 1) + '. Limit xu,max = ' + XU(fy) + ' × ' + f(d) + ' = ' + f(Rr.xm, 1) + ' mm ' + ok(!Rr.over),
                  'Limiting moment: Mu,lim = ' + KL(fy) + ' × ' + fck + ' × ' + f(v.b) + ' × ' + f(d) + '² = ' + u(Rr.Ml, 'kNm', 1) + '.',
                  Rr.over ? 'Over-reinforced, so the capacity is capped at Mu,lim = ' + u(MR, 'kNm', 1) + ' and the section should be redesigned ' + ok(false) :
                    'Capacity: MR = 0.87 fy Ast d (1 − Ast fy ÷ (b d fck)) = 0.87 × ' + fy + ' × ' + f(As, 0) + ' × ' + f(d) + ' × (1 − ' + f(As, 0) + ' × ' + fy + ' ÷ (' + f(v.b) + ' × ' + f(d) + ' × ' + fck + ')) = ' + u(MR, 'kNm', 1) + ' against Mu = ' + f(Mu, 1) + ' ' + ok(cB),
                  'Steel limits: minimum 0.85 bd ÷ fy = ' + f(Amin, 0) + ' mm² ' + ok(cA) + ', maximum 4% of bD = ' + f(Amax, 0) + ' mm² ' + ok(cX),
                  GSTEP(gap, need, cG),
                  DSTEP(Lx, bl, cD, ss, v.L)
                ],
                bim: ['Read <code>b</code> and <code>h</code> from the beam type and the bar count and <code>Bar Diameter</code> from the rebar set in the beam.',
                      'Add <code>Moment Capacity</code> (' + f(MR, 1) + ' kNm) and <code>Design Moment</code> (' + f(Mu, 1) + ' kNm) as shared parameters, so a beam schedule can flag any beam where demand passes capacity.'],
                vals: { Mu: Mu, MR: MR, xu: Rr.xu, d: d }
              };
            },
            svg: function (v, r) {
              var phi = +v.phi;
              return beamFig(v.b, v.D, v.dc, phi, v.n, v.sup === 'ss', r.vals.xu, [f(v.b, 0) + ' × ' + f(v.D, 0) + ' mm', f(v.n, 0) + ' × ' + phi + ' = ' + f(v.n * PI * phi * phi / 4, 0) + ' mm²', 'xu ' + f(r.vals.xu, 0) + ', d ' + f(r.vals.d, 0) + ' mm', 'MR ' + f(r.vals.MR, 1) + ' kNm', 'Mu ' + f(r.vals.Mu, 1) + ' kNm'], true);
            },
            chk: [['Mu', 'Design moment Mu', 'kNm'], ['MR', 'Moment capacity', 'kNm'], ['xu', 'Neutral axis depth xu', 'mm']]
          }
        };
      })(),

      column: (function () {
        var CIN = [['fck', 'Concrete', '', '25', null, GRADE], ['fy', 'Steel', '', '500', null, STEEL],
          ['phi', 'Main bar', '', '16', null, [['12', '12 mm'], ['16', '16 mm'], ['20', '20 mm'], ['25', '25 mm']]]];
        function steelState(pp) { return pp < 0.8 || pp > 6 ? false : pp > 4 ? 'warn' : true; }
        return {
          lab: 'Size the column',
          pre: [['Office, five storeys', { fck: '25', fy: '500', phi: '20', Pu: 3500, p: 2.0, le: 3.3 }],
                ['Mall, heavy load', { fck: '30', fy: '500', phi: '25', Pu: 6000, p: 2.5, le: 4.0 }],
                ['Apartment, ten storeys', { fck: '30', fy: '500', phi: '20', Pu: 4500, p: 1.5, le: 3.0 }],
                ['House, G+2: needs moment design', { fck: '20', fy: '500', phi: '12', Pu: 900, p: 1.0, le: 3.0 }]],
          i: CIN.concat([['Pu', 'Factored axial load, Pu', 'kN', 2500], ['p', 'Steel you plan', '% of area', 1.5], ['le', 'Effective length, le', 'm', 3.0]]),
          run: function (v) {
            var fck = +v.fck, fy = +v.fy, phi = +v.phi, P = v.p / 100;
            var den = 0.4 * fck * (1 - P) + 0.67 * fy * P, Ag = v.Pu * 1000 / den, a = Math.max(230, Math.ceil(Math.sqrt(Ag) / 25 - 1e-9) * 25);
            var ab = PI * phi * phi / 4, n = Math.max(4, Math.ceil(P * a * a / ab / 2 - 1e-9) * 2), As = n * ab, pp = As / (a * a) * 100;
            var cap = (0.4 * fck * (a * a - As) + 0.67 * fy * As) / 1000, sl = v.le * 1000 / a, em = Math.max(v.le * 1000 / 500 + a / 30, 20);
            var cP = steelState(pp), cS = sl <= 12, cE = em <= 0.05 * a, cC = cap >= v.Pu;
            var st = !cS || !cE || !cC || cP === false ? false : cP;
            return {
              main: ['Square column', a + ' × ' + a, 'mm with ' + n + ' bars of ' + phi + ' mm'],
              stats: [['Area needed', Ag, 'mm²', 0], ['Steel provided', pp, '%', 2], ['Capacity', cap, 'kN', 0], ['le ÷ D', sl, '', 1]],
              status: [st, !cS ? 'Slender column: le ÷ D = ' + f(sl, 1) + ' is above 12, so the axial formula does not apply. Design it for moments.' :
                       !cE ? 'Minimum eccentricity ' + f(em, 1) + ' mm is above 0.05 D = ' + f(0.05 * a, 1) + ' mm (with the 20 mm floor this happens below 400 mm), so design for axial load with moment.' :
                       cP === false ? 'Steel ' + f(pp, 2) + '% is outside 0.8 to 6% (cl 26.5.3.1). Change the bar size or the section.' :
                       !cC ? 'Capacity ' + f(cap, 0) + ' kN is below Pu = ' + f(v.Pu) + ' kN. Increase the section.' :
                       cP === 'warn' ? 'Works, but ' + f(pp, 2) + '% steel is above the practical 4%; laps will crowd. A bigger section is easier to build.' :
                       'Short, axially loaded column works: capacity ' + f(cap, 0) + ' kN for Pu = ' + f(v.Pu) + ' kN.'],
              steps: [
                'Pu = 0.4 fck Ac + 0.67 fy Asc, with Ac = Ag − Asc and Asc = p Ag. So Ag = Pu ÷ [0.4 fck (1 − p) + 0.67 fy p].',
                'Ag = ' + f(v.Pu * 1000) + ' N ÷ [0.4 × ' + fck + ' × ' + f(1 - P, 3) + ' + 0.67 × ' + fy + ' × ' + f(P, 3) + '] = ' + f(v.Pu * 1000, 0) + ' ÷ ' + f(den, 2) + ' = ' + u(Ag, 'mm²', 0) + '.',
                'Side = √' + f(Ag, 0) + ' = ' + f(Math.sqrt(Ag), 0) + ' mm, rounded up to 25 mm → ' + u(a, 'mm', 0) + ' (not under 230 mm here).',
                'Steel: ' + f(v.p) + '% × ' + a + '² = ' + f(P * a * a, 0) + ' mm² → ' + u(n) + ' bars of ' + phi + ' mm (an even number, 4 at least) = ' + f(As, 0) + ' mm² = ' + f(pp, 2) + '%. Code range 0.8 to 6%, 4% in practice ' + tk(cP),
                'Capacity = 0.4 × ' + fck + ' × (' + f(a * a) + ' − ' + f(As, 0) + ') + 0.67 × ' + fy + ' × ' + f(As, 0) + ' = ' + u(cap, 'kN', 0) + ' ' + ok(cC),
                'Short column: le ÷ D = ' + f(v.le * 1000) + ' ÷ ' + a + ' = ' + f(sl, 1) + ', limit 12 ' + ok(cS),
                'Minimum eccentricity = le/500 + D/30 = ' + f(v.le * 1000 / 500, 1) + ' + ' + f(a / 30, 1) + ' = ' + f(em, 1) + ' mm (20 mm at least); must be ≤ 0.05 D = ' + f(0.05 * a, 1) + ' mm ' + ok(cE)
              ],
              bim: ['Structural column type: <code>b</code> = <code>h</code> = ' + a + ' mm.',
                    'Rebar: ' + n + ' × ' + phi + ' mm vertical bars with ties; use <code>Rebar Cover Settings</code> 40 mm for columns and tag <code>Quantity</code> and <code>Bar Diameter</code>.'],
              vals: { Ag: Ag, a: a, cap: cap, n: n, pp: pp }
            };
          },
          svg: function (v, r) { var a = r.vals.a, n = r.vals.n; return colFig(a, a, +v.phi, n, v.Pu, r.vals.cap, [a + ' × ' + a + ' mm', n + ' × ' + v.phi + ' mm', 'p = ' + f(r.vals.pp, 2) + '%', 'Pu ' + f(v.Pu, 0) + ' kN', 'Cap ' + f(r.vals.cap, 0) + ' kN']); },
          chk: [['Ag', 'Gross area needed', 'mm²'], ['a', 'Column side', 'mm'], ['cap', 'Axial capacity', 'kN']],
          alt: {
            label: 'Check a given column',
            pre: [['Office, 450 × 450, 12 × 20', { fck: '30', fy: '500', phi: '20', n: 12, b: 450, D: 450, Pu: 3500, le: 3.3 }],
                  ['House, 230 × 450, 6 × 16', { fck: '20', fy: '500', phi: '16', n: 6, b: 230, D: 450, Pu: 900, le: 3.0 }],
                  ['Crowded: 400 × 400, 16 × 25', { fck: '25', fy: '500', phi: '25', n: 16, b: 400, D: 400, Pu: 3800, le: 3.0 }],
                  ['Overloaded: 300 × 300, 4 × 16', { fck: '20', fy: '415', phi: '16', n: 4, b: 300, D: 300, Pu: 1800, le: 3.0 }]],
            i: CIN.concat([['n', 'Number of bars', '', 8], ['b', 'Width, b', 'mm', 400], ['D', 'Depth, D', 'mm', 400],
                ['Pu', 'Factored axial load, Pu', 'kN', 1800], ['le', 'Effective length, le', 'm', 3.0]]),
            run: function (v) {
              var fck = +v.fck, fy = +v.fy, phi = +v.phi, ab = PI * phi * phi / 4, As = v.n * ab, Ag = v.b * v.D, pp = As / Ag * 100;
              var cap = (0.4 * fck * (Ag - As) + 0.67 * fy * As) / 1000, mn = Math.min(v.b, v.D), sl = v.le * 1000 / mn;
              var eD = Math.max(v.le * 1000 / 500 + v.D / 30, 20), eB = Math.max(v.le * 1000 / 500 + v.b / 30, 20);
              var cP = steelState(pp), cN = v.n >= 4, cC = cap >= v.Pu, cS = sl <= 12, cE = eD <= 0.05 * v.D && eB <= 0.05 * v.b;
              var st = !cC || !cN || cP === false ? false : !cS || !cE ? 'warn' : cP;
              var txt = !cC ? 'Fails: Pu = ' + f(v.Pu) + ' kN is above the axial capacity of ' + f(cap, 0) + ' kN, and any moment only lowers it.' :
                !cN ? 'A rectangular column needs at least 4 bars (cl 26.5.3.1).' :
                cP === false ? 'Steel ' + f(pp, 2) + '% is outside 0.8 to 6% (cl 26.5.3.1).' :
                !cS ? 'Capacity ' + f(cap, 0) + ' kN covers Pu, but le ÷ ' + f(mn) + ' = ' + f(sl, 1) + ' is above 12: slender. Check with the additional moments of cl 39.7.' :
                !cE ? 'Capacity ' + f(cap, 0) + ' kN covers Pu, but the minimum eccentricity is above 0.05 of the side, so cl 39.3 does not apply. Check for axial load with moment.' :
                cP === 'warn' ? 'Works (' + f(v.Pu) + ' of ' + f(cap, 0) + ' kN), but ' + f(pp, 2) + '% steel is above the practical 4%.' :
                'Works: Pu = ' + f(v.Pu) + ' kN against an axial capacity of ' + f(cap, 0) + ' kN.';
              return {
                main: ['Axial capacity', cap, 'kN', 0],
                stats: [['Pu ÷ capacity', v.Pu / cap, '', 2], ['Steel provided', pp, '%', 2], ['le ÷ least side', sl, '', 1], ['emin ÷ D', eD / v.D, 'limit 0.05', 3]],
                status: [st, txt],
                steps: [
                  'Steel: Asc = ' + f(v.n) + ' × ' + f(ab, 1) + ' = ' + u(As, 'mm²', 0) + '; Ag = ' + f(v.b) + ' × ' + f(v.D) + ' = ' + f(Ag) + ' mm²; p = ' + u(pp, '%', 2) + '. Code range 0.8 to 6%, 4% in practice ' + tk(cP) + '. At least 4 bars ' + ok(cN),
                  'Capacity (cl 39.3): Pu = 0.4 fck Ac + 0.67 fy Asc = 0.4 × ' + fck + ' × (' + f(Ag) + ' − ' + f(As, 0) + ') + 0.67 × ' + fy + ' × ' + f(As, 0) + ' = ' + u(cap, 'kN', 0) + ' against ' + f(v.Pu) + ' kN ' + ok(cC),
                  'Short column (cl 25.1.2): le ÷ least side = ' + f(v.le * 1000) + ' ÷ ' + f(mn) + ' = ' + f(sl, 1) + ', limit 12 ' + tk(cS ? true : 'warn'),
                  'Minimum eccentricity (cl 25.4): along D, ' + f(v.le * 1000 / 500, 1) + ' + ' + f(v.D / 30, 1) + ' → ' + f(eD, 1) + ' mm against 0.05 D = ' + f(0.05 * v.D, 1) + ' mm; along b, ' + f(v.le * 1000 / 500, 1) + ' + ' + f(v.b / 30, 1) + ' → ' + f(eB, 1) + ' mm against 0.05 b = ' + f(0.05 * v.b, 1) + ' mm ' + tk(cE ? true : 'warn'),
                  cS && cE ? '' : 'Where either check above shows Check, cl 39.3 is an upper bound only. Design with the moments from cl 39.5 to 39.7 (SP 16 interaction charts).'
                ],
                bim: ['Read <code>b</code> and <code>h</code> from the column type, and the bar count and <code>Bar Diameter</code> from the vertical rebar.',
                      'Store <code>Axial Capacity</code> (' + f(cap, 0) + ' kN) as a shared parameter, so a column schedule can compare it with the factored load from the analysis model.'],
                vals: { As: As, cap: cap, pp: pp }
              };
            },
            svg: function (v, r) { return colFig(v.b, v.D, +v.phi, v.n, v.Pu, r.vals.cap, [f(v.b, 0) + ' × ' + f(v.D, 0) + ' mm', f(v.n, 0) + ' × ' + v.phi + ' mm', 'p = ' + f(r.vals.pp, 2) + '%', 'Pu ' + f(v.Pu, 0) + ' kN', 'Cap ' + f(r.vals.cap, 0) + ' kN']); },
            chk: [['As', 'Steel area Asc', 'mm²'], ['cap', 'Axial capacity', 'kN'], ['pp', 'Steel percentage', '%']]
          }
        };
      })(),

      footing: {
        lab: 'Size the footing',
        pre: [['House column, firm soil', { P: 450, sw: 10, q: 150, c: 230 }], ['Office column, medium soil', { P: 1500, sw: 10, q: 200, c: 450 }],
              ['Heavy column, hard strata', { P: 3000, sw: 10, q: 400, c: 600 }], ['Soft clay', { P: 800, sw: 15, q: 75, c: 300 }]],
        i: [['P', 'Column load (unfactored)', 'kN', 1000], ['sw', 'Allowance for footing and soil weight', '%', 10], ['q', 'Safe bearing capacity', 'kN/m²', 200], ['c', 'Column size', 'mm', 400]],
        run: function (v) {
          var Pt = v.P * (1 + v.sw / 100), A = Pt / v.q, B = Math.ceil(Math.sqrt(A) / 0.05 - 1e-9) * 0.05, p = Pt / (B * B), pr = (B * 1000 - v.c) / 2;
          var cp = p <= v.q + 1e-9, cc = pr > 0;
          return {
            main: ['Square footing', f(B, 2) + ' × ' + f(B, 2), 'm'],
            stats: [['Area needed', A, 'm²', 2], ['Area provided', B * B, 'm²', 2], ['Soil pressure', p, 'kN/m²', 0], ['Projection from column', pr, 'mm', 0]],
            status: [cp && cc, !cc ? 'The column is wider than the footing. Check the inputs.' : 'Plan size works: soil pressure ' + f(p, 0) + ' ≤ ' + f(v.q) + ' kN/m². Depth, bending and shear still need design.'],
            steps: [
              'Total load = column load × (1 + allowance) = ' + f(v.P) + ' × ' + f(1 + v.sw / 100, 2) + ' = ' + u(Pt, 'kN', 0) + '.',
              'Area = load ÷ safe bearing capacity = ' + f(Pt, 0) + ' ÷ ' + f(v.q) + ' = ' + u(A, 'm²', 2) + '.',
              'Side = √' + f(A, 2) + ' = ' + f(Math.sqrt(A), 3) + ' m, rounded up to 50 mm → ' + u(B, 'm', 2) + '.',
              'Check: pressure = ' + f(Pt, 0) + ' ÷ ' + f(B * B, 2) + ' = ' + u(p, 'kN/m²', 0) + ' ' + ok(cp),
              'Projection each side = (' + f(B * 1000, 0) + ' − ' + f(v.c) + ') ÷ 2 = ' + u(pr, 'mm', 0) + '. It sets the bending and shear in the next step of design.'
            ],
            bim: ['Isolated foundation type: <code>Width</code> = <code>Length</code> = ' + f(B * 1000, 0) + ' mm; set <code>Foundation Thickness</code> from the structural design.',
                  'Place it on the column grid with the column, so a schedule lists every footing size against its gridline.'],
            vals: { A: A, B: B, p: p }
          };
        },
        svg: function (v, r) { return footFig(r.vals.B, r.vals.B, v.c, r.vals.p, r.vals.p, v.q, 1, 'column ' + f(v.c) + ' mm, projection ' + f((r.vals.B * 1000 - v.c) / 2, 0) + ' mm each side'); },
        chk: [['A', 'Area needed', 'm²'], ['B', 'Footing side', 'm'], ['p', 'Soil pressure', 'kN/m²']],
        alt: {
          label: 'Check a given footing',
          pre: [['House, 1.8 × 1.8 m under 500 kN', { P: 500, sw: 10, M: 0, L: 1.8, B: 1.8, q: 200 }],
                ['With moment: 2.6 × 2.0 m', { P: 1200, sw: 10, M: 150, L: 2.6, B: 2.0, q: 350 }],
                ['Large moment: edge lifts', { P: 400, sw: 10, M: 200, L: 2.4, B: 2.0, q: 300 }],
                ['Too small: 1.5 × 1.5 m under 450 kN', { P: 450, sw: 10, M: 0, L: 1.5, B: 1.5, q: 200 }]],
          i: [['P', 'Column load (unfactored)', 'kN', 1000], ['sw', 'Allowance for footing and soil weight', '%', 10], ['M', 'Moment at the base (unfactored)', 'kNm', 0],
              ['L', 'Length, in the direction of the moment', 'm', 2.4], ['B', 'Width', 'm', 2.4], ['q', 'Safe bearing capacity', 'kN/m²', 200]],
          run: function (v) {
            var Pt = v.P * (1 + v.sw / 100), A = v.L * v.B, pa = Pt / A, e = Pt > 0 ? Math.abs(v.M) / Pt : 0, k6 = v.L / 6, full = e <= k6 + 1e-9;
            var pmax, pmin, cont = 1, over = e >= v.L / 2;
            if (full) { pmax = pa * (1 + 6 * e / v.L); pmin = pa * (1 - 6 * e / v.L); }
            else if (!over) { cont = 3 * (v.L / 2 - e) / v.L; pmax = 2 * Pt / (3 * v.B * (v.L / 2 - e)); pmin = 0; }
            else { pmax = NaN; pmin = 0; cont = 0; }
            var cq = !over && pmax <= v.q + 1e-9, st = over || !cq ? false : full ? true : 'warn';
            return {
              main: ['Highest soil pressure', over ? 'Overturns' : pmax, over ? '' : 'kN/m²', 0],
              stats: [['Average pressure', pa, 'kN/m²', 0], ['Lowest pressure', pmin, 'kN/m²', 0], ['Eccentricity e', e * 1000, 'mm', 0], ['Pressure ÷ SBC', over ? '–' : pmax / v.q, '', 2]],
              status: [st, over ? 'Eccentricity ' + f(e * 1000, 0) + ' mm reaches half the length: the footing overturns. Enlarge it.' :
                       !cq ? 'Fails: highest pressure ' + f(pmax, 0) + ' kN/m² is above the safe bearing capacity of ' + f(v.q) + ' kN/m². Enlarge the footing.' :
                       !full ? 'Bearing works (' + f(pmax, 0) + ' of ' + f(v.q) + ' kN/m²), but e = ' + f(e * 1000, 0) + ' mm is past L/6 = ' + f(k6 * 1000, 0) + ' mm, so part of the base lifts. Check with the engineer.' :
                       'Works: highest pressure ' + f(pmax, 0) + ' ≤ ' + f(v.q) + ' kN/m², and the whole base stays in contact.'],
              steps: [
                'Total load = ' + f(v.P) + ' × ' + f(1 + v.sw / 100, 2) + ' = ' + u(Pt, 'kN', 0) + '. Area = ' + f(v.L, 2) + ' × ' + f(v.B, 2) + ' = ' + u(A, 'm²', 2) + '.',
                'Average pressure = ' + f(Pt, 0) + ' ÷ ' + f(A, 2) + ' = ' + u(pa, 'kN/m²', 0) + '.',
                'Eccentricity e = M ÷ P = ' + f(Math.abs(v.M)) + ' ÷ ' + f(Pt, 0) + ' = ' + u(e * 1000, 'mm', 0) + '; middle third limit L/6 = ' + f(k6 * 1000, 0) + ' mm ' + tk(full ? true : 'warn'),
                full ? 'Whole base in contact: p = (P ÷ A)(1 ± 6e ÷ L) = ' + f(pa, 1) + ' × (1 ± 6 × ' + f(e, 3) + ' ÷ ' + f(v.L, 2) + ') → max ' + u(pmax, 'kN/m²', 0) + ', min ' + u(pmin, 'kN/m²', 0) + '.' :
                  over ? 'e is at least L/2: no contact length is left, so the footing overturns ' + ok(false) :
                  'Part of the base lifts. Contact length = 3 (L/2 − e) = ' + f(cont * v.L, 2) + ' m; max p = 2P ÷ [3 B (L/2 − e)] = 2 × ' + f(Pt, 0) + ' ÷ [3 × ' + f(v.B, 2) + ' × ' + f(v.L / 2 - e, 3) + '] = ' + u(pmax, 'kN/m²', 0) + '.',
                over ? '' : 'Highest pressure ' + f(pmax, 0) + ' against SBC ' + f(v.q) + ' kN/m² ' + ok(cq)
              ],
              bim: ['Read <code>Width</code> and <code>Length</code> from the isolated foundation type, and the column reactions from the analysis model.',
                    'Add <code>Bearing Pressure</code> (' + (over ? 'overturns' : f(pmax, 0) + ' kN/m²') + ') and <code>Safe Bearing Capacity</code> (' + f(v.q) + ' kN/m²) as shared parameters on the foundation, so a schedule can flag overloaded footings.'],
              vals: { pa: pa, pmax: over ? 0 : pmax, e: e * 1000, pmin: pmin, cont: cont }
            };
          },
          svg: function (v, r) { var pm = r.vals.pmax; return footFig(v.L, v.B, 0, r.vals.pmin, pm > 0 ? pm : 2 * v.q, v.q, r.vals.cont, 'P ' + f(v.P) + ' kN' + (v.M ? ', M ' + f(v.M) + ' kNm, e ' + f(r.vals.e, 0) + ' mm' : ', no moment')); },
          chk: [['pa', 'Average pressure', 'kN/m²'], ['pmax', 'Highest pressure', 'kN/m²'], ['e', 'Eccentricity', 'mm']]
        }
      },

      devlen: (function () {
        var TB = { 20: 1.2, 25: 1.4, 30: 1.5, 35: 1.7, 40: 1.9 };
        var DIN = [['fck', 'Concrete', '', '25', null, [['20', 'M20'], ['25', 'M25'], ['30', 'M30'], ['35', 'M35'], ['40', 'M40+']]],
          ['fy', 'Steel', '', '500', null, STEEL],
          ['phi', 'Bar', '', '16', null, [['8', '8'], ['10', '10'], ['12', '12'], ['16', '16'], ['20', '20'], ['25', '25'], ['32', '32 mm']]],
          ['st', 'Bar in', '', 'ten', null, [['ten', 'Tension'], ['com', 'Compression']]]];
        function base(v) { var fck = +v.fck, fy = +v.fy, phi = +v.phi, t0 = TB[fck], com = v.st === 'com', tb = t0 * 1.6 * (com ? 1.25 : 1), ss = 0.87 * fy; return { fck: fck, fy: fy, phi: phi, t0: t0, com: com, tb: tb, ss: ss, Ld: phi * ss / (4 * tb) }; }
        function r5(x) { return Math.ceil(x / 5 - 1e-9) * 5; }
        function steps(b) {
          return ['Design bond stress for plain bars in tension, ' + (b.fck >= 40 ? 'M40 and above' : 'M' + b.fck) + ': ' + b.t0 + ' N/mm² (cl 26.2.1.1).',
            'Deformed bars: × 1.6' + (b.com ? '; in compression: × 1.25' : '') + ' → τbd = ' + b.t0 + ' × 1.6' + (b.com ? ' × 1.25' : '') + ' = ' + u(b.tb, 'N/mm²', 2) + '.',
            'Bar stress σs = 0.87 × ' + b.fy + ' = ' + u(b.ss, 'N/mm²', 1) + '.',
            'Ld = φ σs ÷ (4 τbd) = ' + b.phi + ' × ' + f(b.ss, 1) + ' ÷ (4 × ' + f(b.tb, 2) + ') = ' + u(b.Ld, 'mm', 0) + ', say ' + r5(b.Ld) + ' mm (' + f(b.Ld / b.phi, 1) + ' φ).'];
        }
        return {
          lab: 'Find Ld and lap',
          pre: [['Slab bar 10 mm, M25', { fck: '25', fy: '500', phi: '10', st: 'ten' }], ['Beam bar 16 mm, M20 Fe415', { fck: '20', fy: '415', phi: '16', st: 'ten' }],
                ['Column bar 20 mm, compression', { fck: '30', fy: '500', phi: '20', st: 'com' }], ['Footing bar 12 mm, M20', { fck: '20', fy: '500', phi: '12', st: 'ten' }]],
          i: DIN,
          run: function (v) {
            var b = base(v), phi = b.phi, Ld = b.Ld;
            var lap = b.com ? Math.max(Ld, 24 * phi) : Math.max(Ld, 30 * phi);
            return {
              main: ['Development length Ld', r5(Ld), 'mm (' + f(Ld / phi, 1) + ' φ)'],
              stats: [['Bond stress τbd', b.tb, 'N/mm²', 2], ['Bar stress 0.87 fy', b.ss, 'N/mm²', 1], ['Lap length', r5(lap), 'mm'], ['Lap in bar sizes', lap / phi, 'φ', 1]],
              status: [true, 'Anchor the bar at least ' + r5(Ld) + ' mm past where it is needed, and lap it by ' + r5(lap) + ' mm.'],
              steps: steps(b).concat([
                b.com ? 'Lap in compression = Ld in compression, and not less than 24 φ = ' + 24 * phi + ' mm → ' + u(r5(lap), 'mm') + '.' : 'Lap for bars in flexural tension = Ld or 30 φ (' + 30 * phi + ' mm), whichever is greater → ' + u(r5(lap), 'mm') + '. Direct tension needs 2 Ld or 30 φ.'
              ]),
              bim: ['Model each lap by running the bars past each other by ' + r5(lap) + ' mm, and add a shared parameter <code>Lap length</code> so the bar schedule shows it.',
                    'Keep <code>Bar Diameter</code> and the lap rule in a type catalogue, so every ' + phi + ' mm bar takes the same value.'],
              vals: { Ld: Ld, lap: lap }
            };
          },
          svg: function (v, r) {
            var Ld = r.vals.Ld, lap = r.vals.lap, phi = +v.phi, sc = 230 / Math.max(Ld, lap, 1), h = cl(phi / 4, 3, 8), b = '';
            b += Ln(40, 34, 40, 72) + R(40, 53 - h / 2, Ld * sc, h, 'ar') + Tx(46, 28, 'Ld = ' + f(r5(Ld), 0) + ' mm = ' + f(Ld / phi, 1) + ' φ', 'b', '') + Tx(36, 57, 'face', '', 'end');
            b += R(20, 112 - h - 1, 20 + lap * sc, h, 'sf sk') + R(40, 113, 270, h, 'sf sk') + R(38, 112 - h - 5, lap * sc + 4, 2 * h + 10, 'dsh');
            b += Tx(42, 96 - h, 'Lap = ' + f(r5(lap), 0) + ' mm = ' + f(lap / phi, 1) + ' φ', 'b', '');
            b += Tx(160, 150, phi + ' mm bar, ' + (v.st === 'com' ? 'compression' : 'tension') + ', M' + v.fck + ', Fe' + v.fy, '', 'middle') + Tx(160, 166, 'orange anchorage, dashed lap zone, to scale', 'lg', 'middle');
            return W(172, 'Development length ' + f(Ld, 0) + ' millimetres and lap ' + f(lap, 0) + ' millimetres for a ' + phi + ' millimetre bar', b);
          },
          chk: [['Ld', 'Development length', 'mm'], ['lap', 'Lap length', 'mm']],
          alt: {
            label: 'Check a given anchorage',
            pre: [['Top bar into a 450 mm end column', { fck: '25', fy: '500', phi: '16', st: 'ten', La: 410, end: 'b90' }],
                  ['Footing bar 12 mm with a 90° bend', { fck: '25', fy: '500', phi: '12', st: 'ten', La: 550, end: 'b90' }],
                  ['Column starter 20 mm, compression', { fck: '30', fy: '500', phi: '20', st: 'com', La: 750, end: 's' }],
                  ['Slab bar 10 mm, 300 mm straight', { fck: '25', fy: '500', phi: '10', st: 'ten', La: 300, end: 's' }]],
            i: DIN.concat([['La', 'Straight length available', 'mm', 700], ['end', 'Bar end', '', 'b90', null, [['s', 'Straight'], ['b90', '90° bend'], ['h180', '180° hook']]]]),
            run: function (v) {
              var b = base(v), phi = b.phi, Ld = b.Ld, bend = b.com ? 0 : v.end === 'b90' ? 8 * phi : v.end === 'h180' ? 16 * phi : 0;
              var have = v.La + bend, cA = have >= Ld - 1e-9, short = Ld - have;
              return {
                main: ['Anchorage provided', have, 'mm', 0],
                stats: [['Ld needed', Ld, 'mm', 0], ['Provided ÷ needed', have / Ld, '', 2], ['Bend value', bend, 'mm', 0], ['Bond stress τbd', b.tb, 'N/mm²', 2]],
                status: [cA, cA ? 'Works: ' + f(have, 0) + ' mm of anchorage against Ld = ' + f(Ld, 0) + ' mm.' :
                         'Fails: ' + f(have, 0) + ' mm is ' + f(short, 0) + ' mm short of Ld = ' + f(Ld, 0) + ' mm. ' + (b.com ? 'Lengthen the straight bar.' : v.end === 'h180' ? 'Lengthen the bar or use a smaller bar.' : 'Add a bend, lengthen the bar or use a smaller bar.')],
                steps: steps(b).concat([
                  b.com ? 'In compression only the straight and projected length counts; bends and hooks add nothing (cl 26.2.2.2).' :
                    'Anchorage value of a bend (cl 26.2.2.1): 4 φ for each 45°, at most 16 φ. ' + (v.end === 'b90' ? '90° bend = 8 × ' + phi + ' = ' + u(bend, 'mm', 0) + '.' : v.end === 'h180' ? '180° hook = 16 × ' + phi + ' = ' + u(bend, 'mm', 0) + '.' : 'Straight bar: no bend value.'),
                  'Provided = ' + f(v.La) + ' + ' + f(bend, 0) + ' = ' + u(have, 'mm', 0) + ' against Ld = ' + f(Ld, 0) + ' mm ' + ok(cA)
                ]),
                bim: ['Read the bar shape from <code>Shape</code> and the straight leg from the rebar segment lengths (<code>A</code>, <code>B</code>) in the bar schedule.',
                      'Pick a rebar shape with a ' + (v.end === 'b90' ? '90°' : v.end === 'h180' ? '180°' : 'straight') + ' end and set <code>Hook At End</code> to match, so the schedule and the bending schedule agree.'],
                vals: { Ld: Ld, have: have, bend: bend }
              };
            },
            svg: function (v, r) {
              var Ld = r.vals.Ld, bend = r.vals.bend, phi = +v.phi, sc = 230 / Math.max(Ld, v.La + bend, 1), h = cl(phi / 4, 3, 8), y = 92, x0 = 40, xe = x0 + cl(v.La * sc, 2, 250), b = '';
              b += R(x0 - 26, 40, 26, 92, 'sf sk') + Tx(x0 - 13, 34, 'face', '', 'middle');
              b += R(x0, y - h / 2, xe - x0, h, 'ar');
              if (v.end === 'b90' && v.st !== 'com') b += P('M' + n1(xe) + ' ' + n1(y) + ' q 10 0 10 10 v ' + n1(cl(12 * phi * sc, 6, 28)));
              if (v.end === 'h180' && v.st !== 'com') b += P('M' + n1(xe) + ' ' + n1(y) + ' a 9 9 0 0 1 0 18 h -' + n1(cl(4 * phi * sc, 4, 30)));
              b += Ln(x0, 62, x0 + Ld * sc, 62, 'dsh') + Ln(x0 + Ld * sc, 56, x0 + Ld * sc, 68, 'sk') + Tx(x0, 52, 'Ld needed ' + f(Ld, 0) + ' mm', '', '');
              b += Tx(x0, 150, 'straight ' + f(v.La) + ' + bend ' + f(bend, 0) + ' = ' + f(r.vals.have, 0) + ' mm', 'b', '');
              b += Tx(160, 168, 'orange straight bar, dashed length needed', 'lg', 'middle');
              return W(176, 'Anchorage of ' + f(r.vals.have, 0) + ' millimetres against ' + f(Ld, 0) + ' millimetres needed', b);
            },
            chk: [['Ld', 'Development length', 'mm'], ['have', 'Anchorage provided', 'mm']]
          }
        };
      })(),

      barwt: {
        lab: 'Weigh the bars',
        pre: [['Slab mesh, 10 mm', { phi: '10', len: 12, n: 120 }], ['Beam bars, 16 mm', { phi: '16', len: 6.5, n: 8 }],
              ['Column cage, 20 mm', { phi: '20', len: 3.6, n: 12 }], ['Stirrups, 8 mm', { phi: '8', len: 1.2, n: 40 }]],
        i: [['phi', 'Bar', '', '12', null, [['8', '8'], ['10', '10'], ['12', '12'], ['16', '16'], ['20', '20'], ['25', '25'], ['32', '32 mm']]],
            ['len', 'Length of one bar', 'm', 12], ['n', 'Number of bars', '', 10]],
        run: function (v) {
          var d = +v.phi, wm = d * d / 162, W = wm * v.len * v.n;
          return {
            main: ['Total weight', W, 'kg', 1],
            stats: [['Weight per m', wm, 'kg/m', 3], ['One bar', wm * v.len, 'kg', 2], ['In tonnes', W / 1000, 't', 3], ['Total length', v.len * v.n, 'm', 1]],
            status: [true, f(v.n) + ' bars of ' + d + ' mm × ' + f(v.len) + ' m weigh ' + f(W, 1) + ' kg.'],
            steps: [
              'Weight per metre = area × length × density = (π ÷ 4) d² × 1 m × 7,850 kg/m³.',
              'With d in mm: (π ÷ 4) × d² ÷ 10⁶ × 7,850 = d² × 0.006165 ≈ <b>d² ÷ 162</b>.',
              'For ' + d + ' mm: ' + d + '² ÷ 162 = ' + d * d + ' ÷ 162 = ' + u(wm, 'kg/m', 3) + '.',
              'Total = ' + f(wm, 3) + ' × ' + f(v.len) + ' m × ' + f(v.n) + ' = ' + u(W, 'kg', 1) + '.'
            ],
            bim: ['Rebar schedule: add a calculated value <code>Weight = Bar Length × Bar Diameter² ÷ 162</code> (set units to mm and m), with <code>Quantity</code>, for a live bar bending schedule.',
                  'Group by <code>Bar Diameter</code> to get the order quantity for each size.'],
            vals: { wm: wm, W: W }
          };
        },
        svg: function (v, r) {
          var d = +v.phi, rr = cl(d * 1.3, 5, 42), k = Math.max(0, Math.min(10, Math.floor(v.n))), t = cl(d / 6, 2, 5), b = '', i;
          b += C(60, 72, rr, 'ar') + Tx(60, 132, 'Ø ' + d + ' mm', 'b', 'middle') + Tx(60, 148, f(r.vals.wm, 3) + ' kg/m', '', 'middle');
          for (i = 0; i < k; i++) b += R(130, 24 + i * 9, 176, t, 'sf sk');
          b += Tx(218, 24 + Math.max(k, 1) * 9 + 18, f(v.n) + ' × ' + f(v.len) + ' m = ' + f(v.n * v.len, 1) + ' m', '', 'middle');
          b += Tx(218, 24 + Math.max(k, 1) * 9 + 36, f(r.vals.W, 1) + ' kg', 'b', 'middle');
          if (v.n > 10) b += Tx(218, 24 + 10 * 9 + 52, 'first 10 of ' + f(v.n) + ' bars drawn', 'lg', 'middle');
          return W(176, f(v.n) + ' bars of ' + d + ' millimetres, ' + f(r.vals.W, 1) + ' kilograms in total', b);
        },
        chk: [['wm', 'Weight per metre', 'kg/m'], ['W', 'Total weight', 'kg']]
      },

      concrete: (function () {
        /* IS 456 Table 5 (cl 8.2.4.1), 20 mm aggregate: [minimum cement kg/m³, maximum free w/c, minimum grade] */
        var T5 = { rcc: { mi: [300, 0.55, 20], mo: [300, 0.50, 25], se: [320, 0.45, 30], vs: [340, 0.45, 35], ex: [360, 0.40, 40] },
                   pcc: { mi: [220, 0.60, 0], mo: [240, 0.60, 15], se: [250, 0.50, 20], vs: [260, 0.45, 20], ex: [280, 0.40, 25] } };
        var EXN = { mi: 'mild', mo: 'moderate', se: 'severe', vs: 'very severe', ex: 'extreme' };
        var MIX = { 15: [1, 2, 4], 20: [1, 1.5, 3], 25: [1, 1, 2] };
        return {
          lab: 'Estimate materials',
          pre: [['House slab, 6 m³ of M20', { mix: '20', V: 6, use: 'rcc', exp: 'mi', k: 1.54, wc: 0.5 }],
                ['PCC bed under footings, M15', { mix: '15', V: 2, use: 'pcc', exp: 'mo', k: 1.54, wc: 0.55 }],
                ['Columns, M25 by volume', { mix: '25', V: 3, use: 'rcc', exp: 'mo', k: 1.54, wc: 0.45 }],
                ['M20 in rain-exposed work', { mix: '20', V: 10, use: 'rcc', exp: 'mo', k: 1.54, wc: 0.5 }]],
          i: [['mix', 'Mix (by volume)', '', '20', null, [['15', 'M15 · 1:2:4'], ['20', 'M20 · 1:1.5:3'], ['25', 'M25 · 1:1:2']]],
              ['V', 'Wet concrete volume', 'm³', 1], ['k', 'Dry volume factor', '', 1.54], ['wc', 'Water to cement ratio', '', 0.5],
              ['use', 'Concrete is', '', 'rcc', null, [['rcc', 'Reinforced'], ['pcc', 'Plain']]],
              ['exp', 'Exposure (IS 456 Table 3)', '', 'mi', null, [['mi', 'Mild'], ['mo', 'Moderate'], ['se', 'Severe'], ['vs', 'Very severe'], ['ex', 'Extreme']]]],
          run: function (v) {
            var r = MIX[v.mix], s = r[0] + r[1] + r[2], dry = v.V * v.k;
            var cm = dry / s, kg = cm * 1440, bags = kg / 50, sand = dry * r[1] / s, agg = dry * r[2] / s, w = kg * v.wc;
            var lim = T5[v.use][v.exp], cc = kg / v.V, g = +v.mix, cG = g >= lim[2], cW = v.wc <= lim[1] + 1e-9, cC = cc >= lim[0] - 1e-9, cN = g <= 20 ? true : 'warn';
            var st = !cG || !cW || !cC ? false : cN, en = EXN[v.exp], un = v.use === 'rcc' ? 'reinforced' : 'plain';
            var txt = !cG ? 'M' + g + ' is below the M' + lim[2] + ' minimum for ' + un + ' concrete in ' + en + ' exposure (IS 456 Table 5).' :
              !cW ? 'Water to cement ratio ' + f(v.wc, 2) + ' is above the ' + f(lim[1], 2) + ' maximum for ' + un + ' concrete in ' + en + ' exposure.' :
              !cC ? 'Cement ' + f(cc, 0) + ' kg/m³ is below the ' + lim[0] + ' kg/m³ minimum for ' + en + ' exposure.' :
              cN !== true ? 'For ' + f(v.V) + ' m³: ' + f(bags, 1) + ' bags. A 1:1:2 volume mix for M25 is site practice only; nominal mixes stop at M20, so use a design mix (IS 10262).' :
              'For ' + f(v.V) + ' m³: ' + f(bags, 1) + ' bags of cement, ' + f(sand, 2) + ' m³ sand, ' + f(agg, 2) + ' m³ aggregate. Meets Table 5 for ' + en + ' exposure.';
            return {
              main: ['Cement', bags, 'bags of 50 kg', 2],
              stats: [['Sand', sand, 'm³', 3], ['Coarse aggregate', agg, 'm³', 3], ['Water', w, 'litres', 0], ['Dry volume', dry, 'm³', 3]],
              status: [st, txt],
              steps: [
                'Dry volume = wet volume × ' + f(v.k) + ' (voids fill and some is lost) = ' + f(v.V) + ' × ' + f(v.k) + ' = ' + u(dry, 'm³', 3) + '.',
                'Parts in the mix = ' + r.join(' + ') + ' = ' + s + '.',
                'Cement = ' + f(dry, 3) + ' ÷ ' + s + ' = ' + f(cm, 4) + ' m³ × 1,440 kg/m³ = ' + f(kg, 1) + ' kg ÷ 50 = ' + u(bags, 'bags', 2) + '.',
                'Sand = ' + f(dry, 3) + ' × ' + r[1] + ' ÷ ' + s + ' = ' + u(sand, 'm³', 3) + '. Aggregate = ' + f(dry, 3) + ' × ' + r[2] + ' ÷ ' + s + ' = ' + u(agg, 'm³', 3) + '.',
                'Water = ' + f(kg, 1) + ' kg × ' + f(v.wc) + ' = ' + u(w, 'litres', 0) + '.',
                'Durability, IS 456 Table 5, ' + un + ' concrete, ' + en + ' exposure (20 mm aggregate): minimum grade ' + (lim[2] ? 'M' + lim[2] : 'none') + ' ' + ok(cG) + '; maximum w/c ' + f(lim[1], 2) + ' against ' + f(v.wc, 2) + ' ' + ok(cW) + '; minimum cement ' + lim[0] + ' kg/m³ against ' + f(kg, 1) + ' ÷ ' + f(v.V) + ' = ' + f(cc, 0) + ' kg/m³ ' + ok(cC),
                'Nominal volume mixes: IS 456 Table 9 covers up to M20 ' + tk(cN) + (cN === true ? '' : ' For M25 and above, use a design mix to IS 10262.')
              ],
              bim: ['Material takeoff: schedule <code>Volume</code> by structural material, then multiply by the bags per m³ from here for the order.',
                    'Name materials by grade (Concrete M20, Concrete M25), so the takeoff splits by mix.'],
              vals: { bags: bags, sand: sand, agg: agg, cc: cc, dry: dry }
            };
          },
          svg: function (v, r) {
            var m = MIX[v.mix], s = m[0] + m[1] + m[2], x = 20, Wd = 280, b = '', cls = ['ar', 'sf sk', 'sk'], nm = ['cement', 'sand', 'aggregate'];
            b += Tx(160, 26, m.join(' : ') + ' by volume, dry ' + f(r.vals.dry, 2) + ' m³', 'b', 'middle');
            m.forEach(function (p, i) { var w = Wd * p / s; b += R(x, 36, w, 26, cls[i]) + Tx(x + w / 2, 78, nm[i] + ' ' + p, '', 'middle'); x += w; });
            var lim = T5[v.use][v.exp][1], gx = function (t) { return 20 + cl(t / 0.8, 0, 1) * 280; };
            b += Tx(20, 108, 'water to cement ratio', '', '') + R(20, 116, 280, 10, 'sf') + R(20, 116, gx(v.wc) - 20, 10, 'ar') + Ln(gx(lim), 110, gx(lim), 132, 'dsh');
            b += Tx(20, 148, 'w/c ' + f(v.wc, 2) + ', Table 5 limit ' + f(lim, 2), 'b', '') + Tx(300, 148, '0.8', '', 'end');
            b += Tx(160, 166, 'orange cement and w/c, dashed limit', 'lg', 'middle');
            return W(172, 'Mix proportions ' + m.join(' to ') + ' and water to cement ratio ' + f(v.wc, 2), b);
          },
          chk: [['bags', 'Cement', 'bags'], ['sand', 'Sand', 'm³'], ['agg', 'Coarse aggregate', 'm³'], ['cc', 'Cement content', 'kg/m³']]
        };
      })()
    };
  })());
  /* mep calculators */
  Object.assign(T, {
    duct: (function () {
      function sec(w, hh, t, a, foot) {
        var ow = w + 2 * t, oh = hh + 2 * t, cw = ow + 2 * a, ch = oh + a;
        var s = Math.min(250 / cw, 104 / ch), X = 160 - cw * s / 2, Y = 30;
        function R(x, y, ww, h, c) { return '<rect class="' + c + '" x="' + (X + x * s).toFixed(1) + '" y="' + (Y + y * s).toFixed(1) + '" width="' + Math.max(ww * s, 1).toFixed(1) + '" height="' + Math.max(h * s, 1).toFixed(1) + '" rx="1"/>'; }
        return '<svg viewBox="0 0 320 196" role="img" aria-label="Duct section ' + f(w, 0) + ' by ' + f(hh, 0) + ' millimetres, with insulation and the clearance zone">' +
          R(0, 0, cw, ch, 'dsh') + R(a, 0, ow, oh, 'sf sk') + R(a + t, t, w, hh, 'ar') +
          '<text class="b" x="160" y="' + (Y - 10) + '" text-anchor="middle">' + f(w, 0) + ' × ' + f(hh, 0) + ' mm inside</text>' +
          '<text class="b" x="160" y="' + (Y + ch * s + 18).toFixed(1) + '" text-anchor="middle">' + foot + '</text>' +
          '<text class="lg" x="160" y="190" text-anchor="middle">orange air, grey insulation, dashed clearance</text></svg>';
      }
      function arv(w, hh) { var ar = Math.max(w, hh) / Math.min(w, hh); return [ar, ar <= 4 ? true : ar <= 8 ? 'warn' : false]; }
      function flow(Qs, dT) { return Qs / (1.2 * 1.005 * dT); }
      var STEP_V = function (v, V) { return 'Air flow: V = Qs ÷ (ρ × cp × ΔT) = ' + f(v.Qs) + ' ÷ (1.2 × 1.005 × ' + f(v.dT) + ') = ' + u(V, 'm³/s', 3) + ' = ' + u(V * 1000, 'L/s', 0) + ' (' + f(V * 2118.88, 0) + ' CFM). ρ = air density, 1.2 kg/m³; cp = specific heat of air, 1.005 kJ/kg·K.'; };
      var STEP_DE = function (De) { return 'Round equivalent (Huebscher): De = 1.30 (a × b)^0.625 ÷ (a + b)^0.25 = ' + u(De, 'mm', 0) + '. Use it to read friction from a round duct chart.'; };
      return {
        lab: 'Size from load',
        pre: [['Office FCU', { Qs: 6, dT: 10, v: 5, h: 250, t: 25, a: 100 }], ['Meeting room, quiet', { Qs: 3.5, dT: 9, v: 3.5, h: 200, t: 25, a: 100 }],
              ['Retail AHU branch', { Qs: 35, dT: 11, v: 6, h: 400, t: 25, a: 150 }], ['Main from an AHU', { Qs: 120, dT: 11, v: 8, h: 600, t: 40, a: 150 }]],
        i: [['Qs', 'Sensible heat, Qs', 'kW', 6], ['dT', 'Room − supply, ΔT', 'K', 10], ['v', 'Target velocity', 'm/s', 5],
            ['h', 'Duct depth (fixed)', 'mm', 250], ['t', 'Insulation', 'mm', 25], ['a', 'Access space each side', 'mm', 100]],
        run: function (v) {
          var V = flow(v.Qs, v.dT), A = V / v.v, w = Math.ceil(A * 1e6 / v.h / 50) * 50, va = V / (w * v.h / 1e6);
          var De = 1.30 * Math.pow(w * v.h, 0.625) / Math.pow(w + v.h, 0.25), R = arv(w, v.h), ar = R[0];
          var ow = w + 2 * v.t, oh = v.h + 2 * v.t, hiV = va > 10;
          var st = R[1] === false ? false : R[1] === 'warn' || hiV ? 'warn' : true;
          return {
            main: ['Duct size', f(w, 0) + ' × ' + f(v.h, 0), 'mm'],
            stats: [['Air flow', V * 1000, 'L/s', 0], ['Actual velocity', va, 'm/s', 2], ['Round equivalent De', De, 'mm', 0], ['Aspect ratio', f(ar, 1) + ' : 1', '']],
            status: [st, R[1] === false ? 'Aspect ratio ' + f(ar, 1) + ' : 1 is past 8 : 1, which most specifications avoid. Make the duct deeper.' :
                     hiV ? f(va, 2) + ' m/s is high for low-velocity ductwork in occupied buildings. Check noise and pressure loss, or lower the target.' :
                     R[1] === 'warn' ? 'Works, but ' + f(ar, 1) + ' : 1 is above 4 : 1. A deeper duct uses less sheet and loses less pressure.' :
                     'Works: ' + f(va, 2) + ' m/s at an aspect ratio of ' + f(ar, 1) + ' : 1.'],
            steps: [
              STEP_V(v, V),
              'Area: A = V ÷ v = ' + f(V, 3) + ' ÷ ' + f(v.v) + ' = ' + u(A, 'm²', 4) + '.',
              'Width for a ' + f(v.h) + ' mm depth: ' + f(A * 1e6, 0) + ' ÷ ' + f(v.h) + ' = ' + f(A * 1e6 / v.h, 0) + ' mm, rounded up to the next 50 mm → ' + u(w, 'mm', 0) + '.',
              'Actual velocity = ' + f(V, 3) + ' ÷ (' + f(w / 1000, 3) + ' × ' + f(v.h / 1000, 3) + ') = ' + u(va, 'm/s', 2) + '.',
              'Aspect ratio = ' + f(Math.max(w, v.h), 0) + ' ÷ ' + f(Math.min(w, v.h), 0) + ' = ' + u(ar, ': 1', 1) + '. Up to 4 : 1 is the usual aim ' + (R[1] === true ? '<span class="tk ok">OK</span>' : R[1] ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'),
              STEP_DE(De),
              'Outside size with ' + f(v.t) + ' mm insulation = ' + f(w) + ' + 2 × ' + f(v.t) + ' by ' + f(v.h) + ' + 2 × ' + f(v.t) + ' = ' + u(ow, '', 0) + ' × ' + u(oh, 'mm', 0) + '.'
            ],
            bim: ['Duct: <code>Width</code> = ' + f(w, 0) + ' mm, <code>Height</code> = ' + f(v.h, 0) + ' mm, <code>Insulation Thickness</code> = ' + f(v.t) + ' mm. Air terminals carry <code>Flow</code> = ' + f(V * 1000, 0) + ' L/s in total.',
                  'Clearance zone for clash checks: ' + f(ow + 2 * v.a, 0) + ' × ' + f(oh + v.a, 0) + ' mm (outside size plus ' + f(v.a) + ' mm each side and below for hangers and access).'],
            vals: { V: V * 1000, w: w, va: va, De: De }
          };
        },
        svg: function (v, r) { return sec(r.vals.w, v.h, v.t, v.a, f(r.vals.V, 0) + ' L/s at ' + f(r.vals.va, 2) + ' m/s'); },
        chk: [['V', 'Air flow', 'L/s'], ['va', 'Velocity in the duct', 'm/s'], ['De', 'Round equivalent', 'mm']],
        alt: {
          label: 'Check existing size',
          pre: [['500 × 250 for 6 kW', { Qs: 6, dT: 10, W: 500, H: 250, vmax: 6, t: 25 }], ['Too small: 300 × 200 for 8 kW', { Qs: 8, dT: 10, W: 300, H: 200, vmax: 6, t: 25 }],
                ['Flat ceiling duct 1000 × 150', { Qs: 10, dT: 10, W: 1000, H: 150, vmax: 6, t: 25 }]],
          i: [['Qs', 'Sensible heat, Qs', 'kW', 6], ['dT', 'Room − supply, ΔT', 'K', 10], ['W', 'Duct width', 'mm', 500],
              ['H', 'Duct depth', 'mm', 250], ['vmax', 'Velocity limit', 'm/s', 6], ['t', 'Insulation', 'mm', 25]],
          run: function (v) {
            var V = flow(v.Qs, v.dT), A = v.W * v.H / 1e6, va = V / A, De = 1.30 * Math.pow(v.W * v.H, 0.625) / Math.pow(v.W + v.H, 0.25);
            var R = arv(v.W, v.H), ar = R[0], sv = va <= v.vmax ? true : va <= 1.1 * v.vmax ? 'warn' : false;
            var st = sv === false || R[1] === false ? false : sv === true && R[1] === true ? true : 'warn';
            var need = Math.ceil(V / v.vmax * 1e6 / v.H / 50) * 50;
            var txtS = sv === false ? f(va, 2) + ' m/s is over the ' + f(v.vmax) + ' m/s limit. At this depth it needs ' + f(need, 0) + ' mm width.' :
                       sv === 'warn' ? f(va, 2) + ' m/s is just over the ' + f(v.vmax) + ' m/s limit, within 10%. Check noise for this space.' :
                       R[1] === false ? 'Velocity is fine, but aspect ratio ' + f(ar, 1) + ' : 1 is past 8 : 1. Make the duct deeper.' :
                       R[1] === 'warn' ? 'Velocity is fine at ' + f(va, 2) + ' m/s, but aspect ratio ' + f(ar, 1) + ' : 1 is above 4 : 1.' : 'Works: ' + f(va, 2) + ' m/s against a ' + f(v.vmax) + ' m/s limit.';
            return {
              main: ['Velocity in the duct', va, 'm/s', 2],
              stats: [['Air flow', V * 1000, 'L/s', 0], ['Free area', A, 'm²', 3], ['Round equivalent De', De, 'mm', 0], ['Aspect ratio', f(ar, 1) + ' : 1', '']],
              status: [st, txtS],
              steps: [
                STEP_V(v, V),
                'Free area: A = W × H = ' + f(v.W / 1000, 3) + ' × ' + f(v.H / 1000, 3) + ' = ' + u(A, 'm²', 4) + '.',
                'Velocity: v = V ÷ A = ' + f(V, 3) + ' ÷ ' + f(A, 4) + ' = ' + u(va, 'm/s', 2) + '. Limit ' + f(v.vmax) + ' m/s ' + (sv === true ? '<span class="tk ok">OK</span>' : sv ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'),
                sv === true ? '' : 'Width needed at ' + f(v.H) + ' mm depth: ' + f(V, 3) + ' ÷ ' + f(v.vmax) + ' ÷ ' + f(v.H / 1000, 3) + ' = ' + f(V / v.vmax / (v.H / 1000) * 1000, 0) + ' mm, rounded up to ' + u(need, 'mm', 0) + '.',
                'Aspect ratio = ' + f(Math.max(v.W, v.H), 0) + ' ÷ ' + f(Math.min(v.W, v.H), 0) + ' = ' + u(ar, ': 1', 1) + '. Up to 4 : 1 is the usual aim ' + (R[1] === true ? '<span class="tk ok">OK</span>' : R[1] ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'),
                STEP_DE(De),
                'Outside size with ' + f(v.t) + ' mm insulation: ' + u(v.W + 2 * v.t, '', 0) + ' × ' + u(v.H + 2 * v.t, 'mm', 0) + '.'
              ],
              bim: ['Read <code>Width</code>, <code>Height</code> and <code>Flow</code> from the duct, or from a schedule. Revit shows <code>Velocity</code> on the duct once the system has flow; compare it with ' + f(va, 2) + ' m/s.',
                    'Add a <code>Velocity Check</code> yes/no parameter to the duct schedule so failing runs can be filtered and coloured in views.'],
              vals: { V: V * 1000, va: va, De: De, A: A }
            };
          },
          svg: function (v, r) { return sec(v.W, v.H, v.t, 100, f(r.vals.V, 0) + ' L/s at ' + f(r.vals.va, 2) + ' m/s'); },
          chk: [['va', 'Velocity in the duct', 'm/s'], ['V', 'Air flow', 'L/s'], ['De', 'Round equivalent', 'mm']]
        }
      };
    })(),
    chw: (function () {
      /* Steel pipe, schedule 40 (ASME B36.10M): [DN, inside diameter mm] */
      var P = [[25, 26.6], [32, 35.1], [40, 40.9], [50, 52.5], [65, 62.7], [80, 77.9], [100, 102.3], [125, 128.2], [150, 154.1], [200, 202.7], [250, 254.5], [300, 303.2], [350, 333.4], [400, 381]];
      var NU = 1.31e-6, EPS = 0.046, DPMAX = 400;
      function tk(s) { return s === true ? '<span class="tk ok">OK</span>' : s ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'; }
      function flow(Q, dT) { return Q / (4.186 * dT); }
      function fit(dmm) { for (var i = 0; i < P.length; i++) if (P[i][1] >= dmm) return P[i]; return null; }
      /* Darcy-Weisbach with the Swamee-Jain friction factor; laminar below Re 2,300 */
      function fric(m3s, Dmm) {
        var D = Dmm / 1000, A = PI * D * D / 4, vel = m3s / A, Re = vel * D / NU, fr = 0;
        if (Re > 0) fr = Re < 2300 ? 64 / Re : 0.25 / Math.pow(Math.log(EPS / 1000 / (3.7 * D) + 5.74 / Math.pow(Re, 0.9)) / Math.LN10, 2);
        return { v: vel, Re: Re, f: fr, dp: fr / D * 1000 * vel * vel / 2, A: A };
      }
      function fsteps(F, Dmm, lab) {
        return ['Reynolds number: Re = v × d ÷ ν = ' + f(F.v, 2) + ' × ' + f(Dmm / 1000, 4) + ' ÷ (1.31 × 10⁻⁶) = ' + u(F.Re, '', 0) + '. ν = kinematic viscosity of water at about 10 °C, 1.31 × 10⁻⁶ m²/s. Above 4,000 the flow is turbulent.',
          (F.Re < 2300 ? 'Friction factor for laminar flow: f = 64 ÷ Re = ' + u(F.f, '', 4) + '.' : 'Friction factor (Swamee and Jain, for the Moody chart): f = 0.25 ÷ [log₁₀(ε ÷ 3.7d + 5.74 ÷ Re^0.9)]² = ' + u(F.f, '', 4) + '. ε = roughness of commercial steel, 0.046 mm.'),
          'Pressure drop (Darcy and Weisbach): Δp ÷ L = f ÷ d × ρ v² ÷ 2 = ' + f(F.f, 4) + ' ÷ ' + f(Dmm / 1000, 4) + ' × 1,000 × ' + f(F.v, 2) + '² ÷ 2 = ' + u(F.dp, 'Pa/m', 0) + ' of straight pipe. ' + lab + ' ' + tk(F.dp <= DPMAX ? true : 'warn')];
      }
      function svg(bore, dreq, va, vmax, dp, head) {
        var s = 58 / Math.max(bore, dreq, 1), rb = Math.max(bore * s, 3), rw = rb + Math.max(rb * 0.08, 2), rq = Math.max(dreq * s, 2);
        var mx = Math.max(vmax * 1.5, va * 1.1, 0.1), bw = 130, x0 = 170, vx = x0 + Math.min(va / mx, 1) * bw, lx = x0 + Math.min(vmax / mx, 1) * bw;
        return '<svg viewBox="0 0 320 196" role="img" aria-label="Pipe section: ' + head + ', velocity ' + f(va, 2) + ' metres per second against a limit of ' + f(vmax) + '">' +
          '<text class="b" x="160" y="18" text-anchor="middle">' + head + '</text>' +
          '<circle class="sf sk" cx="80" cy="96" r="' + rw.toFixed(1) + '"/><circle class="ar" cx="80" cy="96" r="' + rb.toFixed(1) + '"/>' +
          '<circle class="dsh" cx="80" cy="96" r="' + rq.toFixed(1) + '"/>' +
          '<text x="' + x0 + '" y="62">velocity ' + f(va, 2) + ' m/s</text>' +
          '<rect class="sf sk" x="' + x0 + '" y="70" width="' + bw + '" height="14" rx="1"/>' +
          '<rect class="ar" x="' + x0 + '" y="70" width="' + Math.max(vx - x0, 1).toFixed(1) + '" height="14" rx="1"/>' +
          '<line class="sk" x1="' + lx.toFixed(1) + '" y1="64" x2="' + lx.toFixed(1) + '" y2="90"/>' +
          '<text x="' + x0 + '" y="104">limit ' + f(vmax) + ' m/s at tick</text>' +
          '<text x="' + x0 + '" y="128">friction ' + f(dp, 0) + ' Pa/m</text>' +
          '<text x="' + x0 + '" y="144">aim ' + DPMAX + ' Pa/m or less</text>' +
          '<text class="lg" x="160" y="188" text-anchor="middle">orange bore, dashed bore needed, bar velocity</text></svg>';
      }
      return {
        lab: 'Size from load',
        pre: [['Office AHU, 120 kW at 1.5 m/s', { Q: 120, dT: 5.5, vm: 1.5 }], ['Small branch pushed to 2 m/s', { Q: 20, dT: 5.5, vm: 2 }],
              ['Chiller header, 500 TR', { Q: 1758.5, dT: 5.5, vm: 2.5 }], ['Plant main, 2,000 TR', { Q: 7034, dT: 5.5, vm: 2.5 }]],
        i: [['Q', 'Cooling load', 'kW', 350], ['dT', 'Water temperature difference, ΔT', 'K', 5.5], ['vm', 'Highest velocity you allow', 'm/s', 2.0]],
        run: function (v) {
          var Ls = flow(v.Q, v.dT), m3s = Ls / 1000, dreq = Math.sqrt(4 * m3s / (PI * v.vm)) * 1000;
          var pick = fit(dreq), use = pick || P[P.length - 1], F = fric(m3s, use[1]), va = F.v, hiDp = F.dp > DPMAX;
          var up = pick && hiDp ? P[Math.min(P.indexOf(pick) + 1, P.length - 1)] : null, Fu = up ? fric(m3s, up[1]) : null;
          var st = !pick ? false : hiDp ? 'warn' : true;
          return {
            main: ['Pipe size', pick ? 'DN ' + pick[0] : 'Above DN 400', ''],
            stats: [['Flow', Ls, 'L/s', 2], ['Flow', Ls * 3.6, 'm³/h', 1], ['Tons of refrigeration', v.Q / 3.517, 'TR', 1], ['Actual velocity', va, 'm/s', 2]],
            status: [st, !pick ? 'Needs a ' + f(dreq, 0) + ' mm bore, more than DN 400 (381 mm), which would run at ' + f(va, 2) + ' m/s. Split the flow or use a larger main.' :
                     hiDp ? 'DN ' + pick[0] + ' meets ' + f(v.vm) + ' m/s at ' + f(va, 2) + ' m/s, but friction is ' + f(F.dp, 0) + ' Pa/m, above about ' + DPMAX + ' Pa/m. DN ' + up[0] + ' gives ' + f(Fu.dp, 0) + ' Pa/m. Check the pump head.' :
                     'DN ' + pick[0] + ' carries ' + f(Ls, 2) + ' L/s at ' + f(va, 2) + ' m/s, under your ' + f(v.vm) + ' m/s, with friction about ' + f(F.dp, 0) + ' Pa/m.'],
            steps: [
              'Heat carried by water: Q = ṁ cp ΔT, with cp = 4.186 kJ/kg·K and 1 L of water ≈ 1 kg. ṁ = mass flow in kg/s.',
              'Flow = Q ÷ (4.186 × ΔT) = ' + f(v.Q) + ' ÷ (4.186 × ' + f(v.dT) + ') = ' + u(Ls, 'L/s', 2) + ' = ' + f(Ls * 3.6, 1) + ' m³/h.',
              'Inside diameter for ' + f(v.vm) + ' m/s: d = √(4 Q ÷ π v) = √(4 × ' + f(m3s, 4) + ' ÷ (π × ' + f(v.vm) + ')) = ' + u(dreq, 'mm', 1) + '.',
              pick ? 'Smallest steel pipe (schedule 40) with a bigger bore: DN ' + pick[0] + ', inside ' + pick[1] + ' mm. Velocity = Q ÷ area = ' + f(m3s, 4) + ' ÷ ' + f(F.A, 5) + ' = ' + u(va, 'm/s', 2) + '.' :
                     'No pipe in the table is large enough. In DN 400 (381 mm bore) the velocity would be ' + u(va, 'm/s', 2) + ' <span class="tk no">Fails</span>'
            ].concat(fsteps(F, use[1], 'A common design aim is ' + DPMAX + ' Pa/m or less; check the project specification.'), [
              up ? 'One size up, DN ' + up[0] + ' (' + up[1] + ' mm): ' + f(Fu.v, 2) + ' m/s and ' + u(Fu.dp, 'Pa/m', 0) + '.' : '',
              'Load in tons: ' + f(v.Q) + ' ÷ 3.517 = ' + u(v.Q / 3.517, 'TR', 1) + ' (1 TR = 3.517 kW).'
            ]),
            bim: ['Pipe: set <code>Flow</code> on the connector or system to ' + f(Ls, 2) + ' L/s and use <code>Pipe Sizing</code> with a velocity limit of ' + f(v.vm) + ' m/s; Revit reports <code>Velocity</code>, <code>Reynolds Number</code>, <code>Friction</code> and <code>Pressure Drop</code> per segment.',
                  'Pipe type routing preferences: use a segment list with these schedule 40 sizes and a <code>Roughness</code> of 0.046 mm, so sizing picks real bores and friction matches this sheet.'],
            vals: { Ls: Ls, d: dreq, va: va, dp: F.dp, bore: use[1] }
          };
        },
        svg: function (v, r) { return svg(r.vals.bore, r.vals.d, r.vals.va, v.vm, r.vals.dp, (r.main[1]) + ', ' + f(r.vals.Ls, 2) + ' L/s'); },
        chk: [['Ls', 'Water flow', 'L/s'], ['d', 'Inside diameter needed', 'mm'], ['va', 'Velocity', 'm/s'], ['dp', 'Pressure drop', 'Pa/m']],
        alt: {
          label: 'Check a given pipe',
          pre: [['DN 100 for 350 kW', { Q: 350, dT: 5.5, DN: 100, vmax: 2 }], ['AHU branch, DN 50 for 60 kW', { Q: 60, dT: 5.5, DN: 50, vmax: 2 }],
                ['Too small: DN 65 for 200 kW', { Q: 200, dT: 5.5, DN: 65, vmax: 2 }], ['Wide ΔT 8 K, DN 150 for 1,000 kW', { Q: 1000, dT: 8, DN: 150, vmax: 2.5 }]],
          i: [['Q', 'Cooling load', 'kW', 350], ['dT', 'Water temperature difference, ΔT', 'K', 5.5], ['DN', 'Pipe size, DN (25 to 400)', '', 100], ['vmax', 'Velocity limit', 'm/s', 2.0]],
          run: function (v) {
            var Ls = flow(v.Q, v.dT), m3s = Ls / 1000, p = P[P.length - 1], exact = false;
            for (var i = 0; i < P.length; i++) if (P[i][0] >= v.DN - 1e-9) { p = P[i]; break; }
            exact = Math.abs(p[0] - v.DN) < 1e-9;
            var F = fric(m3s, p[1]), va = F.v, sv = va <= v.vmax ? true : va <= 1.1 * v.vmax ? 'warn' : false, hiDp = F.dp > DPMAX;
            var st = sv === false ? false : sv === true && !hiDp ? true : 'warn';
            var Qmax = v.vmax * F.A * 1000 * 4.186 * v.dT, dreq = Math.sqrt(4 * m3s / (PI * v.vmax)) * 1000, need = fit(dreq);
            var txt = sv === false ? 'DN ' + p[0] + ' runs at ' + f(va, 2) + ' m/s, over the ' + f(v.vmax) + ' m/s limit. ' + (need ? 'Use DN ' + need[0] + ' or larger.' : 'Even DN 400 is too small: split the flow.') :
                      sv === 'warn' ? 'DN ' + p[0] + ' runs at ' + f(va, 2) + ' m/s, just over the ' + f(v.vmax) + ' m/s limit, within 10%. Check noise and erosion for this run.' :
                      hiDp ? 'Velocity is fine at ' + f(va, 2) + ' m/s, but friction of ' + f(F.dp, 0) + ' Pa/m is above about ' + DPMAX + ' Pa/m. Check the pump head.' :
                      'Works: DN ' + p[0] + ' at ' + f(va, 2) + ' m/s against a ' + f(v.vmax) + ' m/s limit, friction ' + f(F.dp, 0) + ' Pa/m.';
            return {
              main: ['Velocity in the pipe', va, 'm/s', 2],
              stats: [['Flow', Ls, 'L/s', 2], ['Inside diameter', p[1], 'mm', 1], ['Friction', F.dp, 'Pa/m', 0], ['Most load at the limit', Qmax, 'kW', 0]],
              status: [st, txt],
              steps: [
                'Flow = Q ÷ (4.186 × ΔT) = ' + f(v.Q) + ' ÷ (4.186 × ' + f(v.dT) + ') = ' + u(Ls, 'L/s', 2) + ' = ' + f(Ls * 3.6, 1) + ' m³/h. cp = 4.186 kJ/kg·K, 1 L of water ≈ 1 kg.',
                (exact ? 'DN ' + p[0] : v.DN > 400 ? 'The table ends at DN 400, so DN 400 is used' : 'DN ' + f(v.DN) + ' is not in the table, so the next size up is used: DN ' + p[0]) + ', steel schedule 40, inside diameter ' + p[1] + ' mm. Area = π d² ÷ 4 = ' + u(F.A, 'm²', 5) + '.',
                'Velocity: v = Q ÷ A = ' + f(m3s, 4) + ' ÷ ' + f(F.A, 5) + ' = ' + u(va, 'm/s', 2) + '. Limit ' + f(v.vmax) + ' m/s ' + tk(sv),
                sv === true ? '' : 'Bore needed for ' + f(v.vmax) + ' m/s: √(4 × ' + f(m3s, 4) + ' ÷ (π × ' + f(v.vmax) + ')) = ' + f(dreq, 1) + ' mm → ' + (need ? 'DN ' + need[0] + ' (' + need[1] + ' mm).' : 'above DN 400.')
              ].concat(fsteps(F, p[1], 'A common design aim is ' + DPMAX + ' Pa/m or less; check the project specification.'), [
                'Most load this pipe carries at ' + f(v.vmax) + ' m/s: v × A × 4.186 × ΔT = ' + f(v.vmax) + ' × ' + f(F.A, 5) + ' × 1,000 × 4.186 × ' + f(v.dT) + ' = ' + u(Qmax, 'kW', 0) + ' (' + f(Qmax / 3.517, 0) + ' TR).'
              ]),
              bim: ['Select the pipe and read <code>Diameter</code>, <code>Inside Diameter</code>, <code>Flow</code> and <code>Velocity</code>; compare with ' + f(va, 2) + ' m/s and ' + f(F.dp, 0) + ' Pa/m (<code>Friction</code>).',
                    'Add a <code>Velocity Check</code> yes/no parameter to the pipe schedule so runs over ' + f(v.vmax) + ' m/s can be filtered and coloured in views.'],
              vals: { Ls: Ls, va: va, dp: F.dp, Qmax: Qmax, bore: p[1], d: dreq, dn: p[0] }
            };
          },
          svg: function (v, r) { return svg(r.vals.bore, r.vals.d, r.vals.va, v.vmax, r.vals.dp, 'DN ' + r.vals.dn + ', ' + f(r.vals.Ls, 2) + ' L/s'); },
          chk: [['va', 'Velocity in the pipe', 'm/s'], ['Ls', 'Water flow', 'L/s'], ['dp', 'Pressure drop', 'Pa/m'], ['Qmax', 'Most load at the limit', 'kW']]
        }
      };
    })(),
    vent: (function () {
      var RATES = { off: [2.5, 0.3, 'an office', 5], conf: [2.5, 0.3, 'a meeting room', 50], cls: [5, 0.6, 'a classroom (age 9+)', 35] };
      var USE = [['off', 'Office'], ['conf', 'Meeting room'], ['cls', 'Classroom (age 9+)']];
      function need(v) { var r = RATES[v.use], Vp = r[0] * v.Pz, Va = r[1] * v.Az, Vbz = Vp + Va; return { r: r, Vp: Vp, Va: Va, Vbz: Vbz, Voz: Vbz / v.Ez }; }
      function ezOk(Ez) { return Ez >= 0.5 && Ez <= 1.2; }
      function base(v, n) {
        return ['Rates for ' + n.r[2] + ': Rp = ' + n.r[0] + ' L/s per person and Ra = ' + n.r[1] + ' L/s per m². Rp covers people, Ra covers the building and its furnishings.',
          'Density = Pz ÷ Az × 100 = ' + f(v.Pz) + ' ÷ ' + f(v.Az) + ' × 100 = ' + u(v.Pz / v.Az * 100, 'people per 100 m²', 1) + '. The ASHRAE default for ' + n.r[2] + ' is ' + n.r[3] + '; use the real design count where you know it.',
          'Breathing zone air: Vbz = Rp × Pz + Ra × Az = ' + n.r[0] + ' × ' + f(v.Pz) + ' + ' + n.r[1] + ' × ' + f(v.Az) + ' = ' + f(n.Vp, 1) + ' + ' + f(n.Va, 1) + ' = ' + u(n.Vbz, 'L/s', 1) + '.',
          'Zone air: Voz = Vbz ÷ Ez = ' + f(n.Vbz, 1) + ' ÷ ' + f(v.Ez) + ' = ' + u(n.Voz, 'L/s', 1) + '. Ez = 1.0 for ceiling supply of cool air; the ASHRAE table runs from 0.5 to 1.2 ' + (ezOk(v.Ez) ? '<span class="tk ok">OK</span>' : '<span class="tk wn">Check</span>')];
      }
      function svg(n, Vs) {
        var mx = Math.max(n.Voz, n.Vbz, Vs || 0, 1e-6) * 1.08, s = 280 / mx, x0 = 20, alt = Vs !== undefined;
        var wp = Math.max(n.Vp * s, 1), wa = Math.max(n.Va * s, 1), wz = Math.max(n.Voz * s, 2);
        var h = '<svg viewBox="0 0 320 ' + (alt ? 206 : 170) + '" role="img" aria-label="Outdoor air: people part ' + f(n.Vp, 1) + ', area part ' + f(n.Va, 1) + ', zone need ' + f(n.Voz, 1) + ' litres per second' + (alt ? ', supplied ' + f(Vs, 1) : '') + '">' +
          '<text class="b" x="' + x0 + '" y="20">Vbz = people part + area part</text>' +
          '<rect class="' + (alt ? 'sf sk' : 'ar') + '" x="' + x0 + '" y="30" width="' + wp.toFixed(1) + '" height="22" rx="1"/>' +
          '<rect class="sf sk" x="' + (x0 + wp).toFixed(1) + '" y="30" width="' + wa.toFixed(1) + '" height="22" rx="1"/>' +
          '<text x="' + x0 + '" y="70">people ' + f(n.Vp, 1) + ' L/s, area ' + f(n.Va, 1) + ' L/s</text>' +
          '<rect class="dsh" x="' + x0 + '" y="84" width="' + wz.toFixed(1) + '" height="22" rx="1"/>' +
          '<text x="' + x0 + '" y="124">Voz = Vbz ÷ Ez = ' + f(n.Voz, 1) + ' L/s</text>';
        if (alt) h += '<rect class="ar" x="' + x0 + '" y="136" width="' + Math.max(Vs * s, 1).toFixed(1) + '" height="22" rx="1"/>' +
          '<text class="b" x="' + x0 + '" y="176">supplied ' + f(Vs, 1) + ' L/s</text>' +
          '<text class="lg" x="160" y="200" text-anchor="middle">orange supply, dashed the minimum Voz</text></svg>';
        else h += '<text class="lg" x="160" y="160" text-anchor="middle">orange people part, grey area part, dashed Voz</text></svg>';
        return h;
      }
      return {
        lab: 'Fresh air needed',
        pre: [['Open office, 60 seats', { use: 'off', Az: 600, Pz: 60, Ez: 1, H: 3 }], ['Meeting room, 12 seats', { use: 'conf', Az: 30, Pz: 12, Ez: 1, H: 2.8 }],
              ['School classroom, 40 pupils', { use: 'cls', Az: 56, Pz: 40, Ez: 1, H: 3.2 }], ['Classroom, warm air from the ceiling', { use: 'cls', Az: 56, Pz: 40, Ez: 0.8, H: 3.2 }]],
        i: [['use', 'Space', '', 'off', null, USE],
            ['Az', 'Floor area, Az', 'm²', 100], ['Pz', 'People, Pz', '', 10], ['Ez', 'Air distribution effectiveness, Ez', '', 1.0], ['H', 'Ceiling height', 'm', 3.0]],
        run: function (v) {
          var n = need(v), Voz = n.Voz, ach = Voz * 3.6 / (v.Az * v.H), ez = ezOk(v.Ez);
          return {
            main: ['Fresh air', Voz, 'L/s', 1],
            stats: [['Fresh air', Voz * 3.6, 'm³/h', 0], ['Per person', Voz / v.Pz, 'L/s', 1], ['Air changes', ach, 'per hour', 2], ['People part', n.Vp, 'L/s', 1]],
            status: [ez ? true : 'warn', ez ? 'Supply ' + f(Voz, 1) + ' L/s of outdoor air to this zone. This is fresh air only, not the cooling air flow.' :
                     'Ez of ' + f(v.Ez) + ' is outside the 0.5 to 1.2 range in the ASHRAE 62.1 table. Check the air distribution before using ' + f(Voz, 1) + ' L/s.'],
            steps: base(v, n).concat([
              'Per person = ' + f(Voz, 1) + ' ÷ ' + f(v.Pz) + ' = ' + u(Voz / v.Pz, 'L/s', 1) + '. It is higher than Rp because the area part is shared out too.',
              'Air changes = ' + f(Voz, 1) + ' L/s × 3.6 ÷ (' + f(v.Az) + ' × ' + f(v.H) + ' m³) = ' + u(ach, 'per hour', 2) + '. 3.6 turns L/s into m³/h.'
            ]),
            bim: ['Space: <code>Outdoor Air per Person</code> = ' + n.r[0] + ' L/s, <code>Outdoor Air per Area</code> = ' + n.r[1] + ' L/s·m², <code>Occupancy</code> = ' + f(v.Pz) + ', so the space reports the same outdoor air.',
                  'Fresh air duct: size it for ' + f(Voz, 1) + ' L/s and tag it to the space it serves.'],
            vals: { Vbz: n.Vbz, Voz: Voz, ach: ach }
          };
        },
        svg: function (v) { return svg(need(v)); },
        chk: [['Vbz', 'Breathing zone air Vbz', 'L/s'], ['Voz', 'Zone outdoor air Voz', 'L/s'], ['ach', 'Air changes', 'per hour']],
        alt: {
          label: 'Check a given supply',
          pre: [['Office, 55 L/s for 10 people', { use: 'off', Az: 100, Pz: 10, Ez: 1, Vs: 55 }], ['Meeting room on 30 L/s', { use: 'conf', Az: 30, Pz: 12, Ez: 1, Vs: 30 }],
                ['Classroom on 250 L/s', { use: 'cls', Az: 56, Pz: 40, Ez: 1, Vs: 250 }], ['Office, AHU set high', { use: 'off', Az: 200, Pz: 15, Ez: 1, Vs: 250 }]],
          i: [['use', 'Space', '', 'off', null, USE],
              ['Az', 'Floor area, Az', 'm²', 100], ['Pz', 'People, Pz', '', 10], ['Ez', 'Air distribution effectiveness, Ez', '', 1.0], ['Vs', 'Outdoor air supplied', 'L/s', 55]],
          run: function (v) {
            var n = need(v), pct = v.Vs / n.Voz * 100, spare = v.Vs - n.Voz, cover = Math.max((v.Vs * v.Ez - n.Va) / n.r[0], 0), ez = ezOk(v.Ez);
            var low = v.Vs < n.Voz * (1 - 1e-9), high = v.Vs > 2 * n.Voz;
            var st = low ? false : high || !ez ? 'warn' : true;
            var txt = low ? 'Short by ' + f(-spare, 1) + ' L/s: ' + f(v.Vs, 1) + ' L/s is ' + f(pct, 0) + '% of the ' + f(n.Voz, 1) + ' L/s minimum. It covers about ' + f(Math.floor(cover + 1e-9), 0) + ' people, not ' + f(v.Pz) + '.' :
                      !ez ? 'Ez of ' + f(v.Ez) + ' is outside the 0.5 to 1.2 range in the ASHRAE 62.1 table. Check the air distribution.' :
                      high ? 'Meets the minimum, but ' + f(v.Vs, 1) + ' L/s is ' + f(pct, 0) + '% of the ' + f(n.Voz, 1) + ' L/s needed. Check the fresh air cooling load and the damper setting.' :
                      'Works: ' + f(v.Vs, 1) + ' L/s against a minimum of ' + f(n.Voz, 1) + ' L/s, ' + f(pct, 0) + '%.';
            return {
              main: ['Supply against the minimum', pct, '% of Voz', 0],
              stats: [['Minimum Voz', n.Voz, 'L/s', 1], ['Spare (+) or short (−)', spare, 'L/s', 1], ['Supplied per person', v.Vs / v.Pz, 'L/s', 1], ['People it covers', Math.floor(cover + 1e-9), '', 0]],
              status: [st, txt],
              steps: base(v, n).concat([
                'Supply against the minimum: ' + f(v.Vs, 1) + ' ÷ ' + f(n.Voz, 1) + ' × 100 = ' + u(pct, '%', 0) + ' ' + (low ? '<span class="tk no">Fails</span>' : high ? '<span class="tk wn">Check</span>' : '<span class="tk ok">OK</span>'),
                'People this supply covers: (Vs × Ez − Ra × Az) ÷ Rp = (' + f(v.Vs, 1) + ' × ' + f(v.Ez) + ' − ' + f(n.Va, 1) + ') ÷ ' + n.r[0] + ' = ' + u(cover, 'people', 1) + ', rounded down to ' + f(Math.floor(cover + 1e-9), 0) + '.'
              ]),
              bim: ['Space: compare <code>Outdoor Air Flow</code> (or the sum of fresh air terminal <code>Flow</code>) with ' + f(n.Voz, 1) + ' L/s from <code>Outdoor Air per Person</code> and <code>Outdoor Air per Area</code>.',
                    'Add the minimum as a space parameter and a calculated <code>Fresh Air Check</code> in the space schedule, so short spaces show up.'],
              vals: { Voz: n.Voz, pct: pct, spare: spare, cover: cover }
            };
          },
          svg: function (v) { return svg(need(v), v.Vs); },
          chk: [['Voz', 'Minimum outdoor air Voz', 'L/s'], ['pct', 'Supply against the minimum', '%']]
        }
      };
    })(),
    cable: (function () {
      /* IEC 60228 class 2 copper: [size mm², maximum resistance at 20 °C in Ω/km] */
      var R20 = [[1.5, 12.1], [2.5, 7.41], [4, 4.61], [6, 3.08], [10, 1.83], [16, 1.15], [25, 0.727], [35, 0.524], [50, 0.387], [70, 0.268], [95, 0.193], [120, 0.153], [150, 0.124], [185, 0.0991], [240, 0.0754], [300, 0.0601]];
      var SUP = [['1', '1 phase 230 V'], ['3', '3 phase 415 V']], USE = [['lt', 'Lighting'], ['oth', 'Power']], SRC = [['pub', 'Public LV'], ['prv', 'Own substation']];
      function design(v) {
        var V = v.ph === '3' ? 415 : 230, Ib = v.ph === '3' ? v.P * 1000 / (S3 * V * v.pf) : v.P * 1000 / (V * v.pf);
        var In = nextUp(Ib, BREAKERS), Iz = v.It * v.Cg * v.Ca, cI = Ib <= In && In <= Iz;
        var lim = v.src === 'pub' ? (v.use === 'lt' ? 3 : 5) : (v.use === 'lt' ? 6 : 8);
        return { V: V, Ib: Ib, In: In, Iz: Iz, cI: cI, lim: lim, Itmin: In / (v.Cg * v.Ca) };
      }
      function ibStep(v, d) { return 'Design current: Ib = ' + (v.ph === '3' ? 'P ÷ (√3 × V × pf) = ' + f(v.P * 1000) + ' ÷ (1.732 × 415 × ' + f(v.pf) + ')' : 'P ÷ (V × pf) = ' + f(v.P * 1000) + ' ÷ (230 × ' + f(v.pf) + ')') + ' = ' + u(d.Ib, 'A', 1) + '.'; }
      function izSteps(v, d) {
        return ['Breaker: the next standard size at or above Ib → In = ' + (isFinite(d.In) ? u(d.In, 'A') : 'above 1,600 A, outside the list') + '.',
          'Cable capacity after derating: Iz = It × Cg × Ca = ' + f(v.It) + ' × ' + f(v.Cg) + ' × ' + f(v.Ca) + ' = ' + u(d.Iz, 'A', 1) + '. Cg = grouping factor, Ca = ambient temperature factor.',
          'Rule Ib ≤ In ≤ Iz: ' + f(d.Ib, 1) + ' ≤ ' + f(d.In) + ' ≤ ' + f(d.Iz, 1) + ' ' + ok(d.cI)];
      }
      function limTxt(v, d) { return 'Limit for ' + (v.use === 'lt' ? 'lighting' : 'power') + (v.src === 'pub' ? ' fed from a public LV supply: ' : ' fed from your own substation: ') + d.lim + '%'; }
      function svg(v, d, Vp, Vd) {
        var mx = Math.max(d.lim, Vp, 0.1) * 1.25, x0 = 44, x1 = 292, y0 = 44, hh = 96, yv = y0 + Math.min(Vp / mx, 1) * hh, yl = y0 + d.lim / mx * hh;
        return '<svg viewBox="0 0 320 200" role="img" aria-label="Voltage along the cable: ' + f(Vp, 2) + ' percent drop over ' + f(v.L) + ' metres against a limit of ' + d.lim + ' percent">' +
          '<text class="b" x="160" y="18" text-anchor="middle">' + f(Vd, 2) + ' V drop, ' + f(Vp, 2) + '% of ' + d.V + ' V</text>' +
          '<text x="' + x0 + '" y="36">100% at the board</text>' +
          '<path class="ar" d="M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y0 + ' L' + x1 + ' ' + yv.toFixed(1) + ' Z"/>' +
          '<line class="sk" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '"/>' +
          '<line class="dsh" x1="' + x0 + '" y1="' + yl.toFixed(1) + '" x2="' + x1 + '" y2="' + yl.toFixed(1) + '"/>' +
          '<text x="' + (x0 + 4) + '" y="' + (yl + 14).toFixed(1) + '">limit ' + d.lim + '%</text>' +
          '<text class="b" x="' + x1 + '" y="' + Math.min(yv + 16, 158).toFixed(1) + '" text-anchor="end">' + f(Vp, 2) + '% at the load</text>' +
          '<rect class="sf sk" x="' + (x0 - 22) + '" y="156" width="22" height="16" rx="1"/><rect class="sf sk" x="' + x1 + '" y="156" width="22" height="16" rx="1"/>' +
          '<line class="sk" x1="' + x0 + '" y1="164" x2="' + x1 + '" y2="164"/>' +
          '<text x="160" y="186" text-anchor="middle">' + f(v.L) + ' m at ' + f(d.Ib, 1) + ' A, board to load</text>' +
          '<text class="lg" x="160" y="198" text-anchor="middle">orange voltage lost along the run, dashed limit</text></svg>';
      }
      function verdict(d, cV, Vp, fixV) {
        return (d.cI && cV ? 'Works: ' + f(d.Ib, 1) + ' ≤ ' + f(d.In) + ' ≤ ' + f(d.Iz, 1) + ' A, and the drop of ' + f(Vp, 2) + '% is within ' + d.lim + '%.' :
          (!d.cI ? 'Cable too small for the breaker: Iz is ' + f(d.Iz, 1) + ' A against In ' + f(d.In) + ' A, so choose one rated at least ' + f(d.Itmin, 1) + ' A in the table. ' : '') +
          (!cV ? 'Voltage drop ' + f(Vp, 2) + '% is over ' + d.lim + '%: ' + fixV : '')).trim();
      }
      return {
        lab: 'From the maker\'s table',
        pre: [['Flat DB, 1 phase 8 kW', { ph: '1', use: 'oth', src: 'pub', P: 8, pf: 0.95, L: 30, It: 46, mv: 7.3, Cg: 1, Ca: 1 }],
              ['Long lighting run', { ph: '1', use: 'lt', src: 'pub', P: 2, pf: 0.9, L: 60, It: 27, mv: 18, Cg: 1, Ca: 1 }],
              ['AHU motor, 37 kW', { ph: '3', use: 'oth', src: 'prv', P: 37, pf: 0.85, L: 80, It: 96, mv: 1.5, Cg: 0.8, Ca: 0.94 }],
              ['Grouped on a tray, too small', { ph: '3', use: 'oth', src: 'pub', P: 22, pf: 0.85, L: 40, It: 41, mv: 6.4, Cg: 0.7, Ca: 0.94 }]],
        i: [['ph', 'Supply', '', '3', null, SUP], ['use', 'Circuit', '', 'oth', null, USE], ['src', 'Fed from', '', 'pub', null, SRC],
            ['P', 'Load, P', 'kW', 15], ['pf', 'Power factor, pf', '', 0.9], ['L', 'Cable length, L', 'm', 50],
            ['It', 'Cable rating, It (maker\'s table)', 'A', 32], ['mv', 'Cable mV/A/m (maker\'s table)', 'mV/A/m', 9.5],
            ['Cg', 'Grouping factor, Cg', '', 1.0], ['Ca', 'Ambient factor, Ca', '', 1.0]],
        run: function (v) {
          var d = design(v), Vd = v.mv * d.Ib * v.L / 1000, Vp = Vd / d.V * 100, cV = Vp <= d.lim;
          var mvmax = d.lim / 100 * d.V * 1000 / (d.Ib * v.L);
          return {
            main: ['Voltage drop', Vp, '% (limit ' + d.lim + '%)', 2],
            stats: [['Design current Ib', d.Ib, 'A', 1], ['Breaker In', d.In, 'A'], ['Cable after derating Iz', d.Iz, 'A', 1], ['Drop in volts', Vd, 'V', 2]],
            status: [d.cI && cV, verdict(d, cV, Vp, 'choose a cable with mV/A/m of ' + f(mvmax, 2) + ' or less.')],
            steps: [ibStep(v, d)].concat(izSteps(v, d), [
              'Voltage drop: Vd = mV/A/m × Ib × L ÷ 1,000 = ' + f(v.mv) + ' × ' + f(d.Ib, 1) + ' × ' + f(v.L) + ' ÷ 1,000 = ' + u(Vd, 'V', 2) + '. Take mV/A/m from the ' + (v.ph === '3' ? 'three-phase column, which gives the line-to-line drop.' : 'single-phase column, which counts the line and the neutral.'),
              'As a percentage: ' + f(Vd, 2) + ' ÷ ' + d.V + ' × 100 = ' + u(Vp, '%', 2) + '. ' + limTxt(v, d) + ' ' + ok(cV),
              'To meet ' + d.lim + '% at this length, the cable needs mV/A/m ≤ ' + u(mvmax, '', 2) + ' and a table rating It ≥ ' + u(d.Itmin, 'A', 1) + '.'
            ]),
            bim: ['Electrical circuit: <code>Rating</code> = ' + f(d.In) + ' A, <code>Length</code> = ' + f(v.L) + ' m, <code>Power Factor</code> = ' + f(v.pf) + '. Compare the <code>Voltage Drop</code> Revit reports with ' + f(Vd, 2) + ' V; set the wire type first so it uses the right conductor.',
                  'Containment: add the cable to the tray schedule and check fill, so the route has room (see the containment card).'],
            vals: { Ib: d.Ib, In: d.In, Vd: Vd, Vp: Vp }
          };
        },
        svg: function (v, r) { return svg(v, design(v), r.vals.Vp, r.vals.Vd); },
        chk: [['Ib', 'Design current', 'A'], ['Vd', 'Voltage drop', 'V'], ['Vp', 'Voltage drop', '%']],
        alt: {
          label: 'Check a given size',
          pre: [['4 mm² for 15 kW, 50 m', { ph: '3', use: 'oth', src: 'pub', P: 15, pf: 0.9, L: 50, S: 4, T: '70', It: 32, X: 0.08, Cg: 1, Ca: 1 }],
                ['Lighting, 2.5 mm² over 60 m', { ph: '1', use: 'lt', src: 'pub', P: 2, pf: 0.9, L: 60, S: 2.5, T: '70', It: 27, X: 0.08, Cg: 1, Ca: 1 }],
                ['Pump, 16 mm² over 120 m', { ph: '3', use: 'oth', src: 'pub', P: 22, pf: 0.85, L: 120, S: 16, T: '70', It: 76, X: 0.08, Cg: 1, Ca: 1 }],
                ['Sub-main, 95 mm² XLPE', { ph: '3', use: 'oth', src: 'prv', P: 120, pf: 0.9, L: 150, S: 95, T: '90', It: 245, X: 0.08, Cg: 1, Ca: 1 }]],
          i: [['ph', 'Supply', '', '3', null, SUP], ['use', 'Circuit', '', 'oth', null, USE], ['src', 'Fed from', '', 'pub', null, SRC],
              ['P', 'Load, P', 'kW', 15], ['pf', 'Power factor, pf', '', 0.9], ['L', 'Cable length, L', 'm', 50],
              ['S', 'Copper conductor size, S', 'mm²', 4], ['T', 'Insulation', '', '70', null, [['70', 'PVC, 70 °C'], ['90', 'XLPE, 90 °C']]],
              ['It', 'Cable rating, It (maker\'s table)', 'A', 32], ['X', 'Reactance, X (maker\'s table)', 'Ω/km', 0.08],
              ['Cg', 'Grouping factor, Cg', '', 1.0], ['Ca', 'Ambient factor, Ca', '', 1.0]],
          run: function (v) {
            var d = design(v), row = R20[R20.length - 1];
            for (var i = 0; i < R20.length; i++) if (R20[i][0] >= v.S - 1e-9) { row = R20[i]; break; }
            var exact = Math.abs(row[0] - v.S) < 1e-9, Tc = +v.T, kT = 1 + 0.00393 * (Tc - 20), R = row[1] * kT;
            var cs = Math.min(Math.max(v.pf, 0), 1), sn = Math.sqrt(1 - cs * cs), k = v.ph === '3' ? S3 : 2;
            var z = k * (R * cs + v.X * sn), Vd = z * d.Ib * v.L / 1000, Vp = Vd / d.V * 100, cV = Vp <= d.lim;
            var fix = null; for (var j = 0; j < R20.length; j++) { var zj = k * (R20[j][1] * kT * cs + v.X * sn); if (zj * d.Ib * v.L / 1000 / d.V * 100 <= d.lim) { fix = R20[j][0]; break; } }
            return {
              main: ['Voltage drop', Vp, '% (limit ' + d.lim + '%)', 2],
              stats: [['Design current Ib', d.Ib, 'A', 1], ['Breaker In', d.In, 'A'], ['Cable after derating Iz', d.Iz, 'A', 1], ['Drop in volts', Vd, 'V', 2]],
              status: [d.cI && cV, verdict(d, cV, Vp, fix ? 'use ' + f(fix) + ' mm² or larger for the drop.' : 'no size up to 300 mm² meets it; shorten the run or split the load.')],
              steps: [ibStep(v, d)].concat(izSteps(v, d), [
                'Conductor: ' + (exact ? f(row[0]) + ' mm²' : v.S > 300 ? 'The table ends at 300 mm², so 300 mm² is used' : f(v.S) + ' mm² is not a standard size, so ' + f(row[0]) + ' mm² is used') + ' copper, R at 20 °C = ' + row[1] + ' Ω/km (IEC 60228). At ' + Tc + ' °C: R = ' + row[1] + ' × (1 + 0.00393 × ' + (Tc - 20) + ') = ' + u(R, 'Ω/km', 3) + '. 0.00393 per K is the temperature coefficient of copper.',
                'cos φ = ' + f(cs) + ', sin φ = √(1 − cos² φ) = ' + f(sn, 3) + '. Drop per amp per metre: ' + (v.ph === '3' ? '√3' : '2') + ' × (R cos φ + X sin φ) = ' + f(k, 3) + ' × (' + f(R, 3) + ' × ' + f(cs) + ' + ' + f(v.X) + ' × ' + f(sn, 3) + ') = ' + u(z, 'mV/A/m', 2) + '. ' + (v.ph === '3' ? '√3 gives the line-to-line drop of a balanced three-phase circuit.' : '2 counts the line and the neutral.'),
                'Voltage drop: Vd = ' + f(z, 2) + ' × ' + f(d.Ib, 1) + ' × ' + f(v.L) + ' ÷ 1,000 = ' + u(Vd, 'V', 2) + ' = ' + u(Vp, '%', 2) + ' of ' + d.V + ' V. ' + limTxt(v, d) + ' ' + ok(cV),
                cV ? '' : 'Smallest copper size that meets ' + d.lim + '% at this length: ' + (fix ? u(fix, 'mm²') + '. Check its rating It in the maker\'s table too.' : 'none up to 300 mm².')
              ]),
              bim: ['Wire type: set the conductor material and temperature rating, then <code>Wire Size</code> = ' + f(row[0]) + ' mm² on the circuit; compare the <code>Voltage Drop</code> Revit reports with ' + f(Vd, 2) + ' V.',
                    'Circuit: <code>Rating</code> = ' + f(d.In) + ' A and <code>Length</code> = ' + f(v.L) + ' m. Revit takes the length from the wiring or the home run, so check it against the real route.'],
              vals: { Ib: d.Ib, Vd: Vd, Vp: Vp, R: R, z: z }
            };
          },
          svg: function (v, r) { return svg(v, design(v), r.vals.Vp, r.vals.Vd); },
          chk: [['Ib', 'Design current', 'A'], ['R', 'Conductor resistance', 'Ω/km'], ['z', 'Drop per amp per metre', 'mV/A/m'], ['Vp', 'Voltage drop', '%']]
        }
      };
    })(),
    light: (function () {
      function grid(N, L, W) {
        var best = null; for (var cc = 1; cc <= N; cc++) { var r2 = Math.ceil(N / cc), sc = cc * r2 / N + 0.5 * Math.abs(Math.log((L / cc) / (W / r2))); if (!best || sc < best[0] - 1e-9) best = [sc, cc, r2]; }
        return best ? [best[1], best[2]] : [1, 1];
      }
      function base(v) { var A = v.L * v.W, K = A / (v.Hm * (v.L + v.W)), lm = v.F * v.UF * v.MF; return { A: A, K: K, lm: lm, Nx: v.E * A / lm }; }
      function kStep(v, b) { return 'Area = ' + f(v.L) + ' × ' + f(v.W) + ' = ' + u(b.A, 'm²', 1) + '. Room index K = L W ÷ [Hm (L + W)] = ' + f(b.A) + ' ÷ [' + f(v.Hm) + ' × ' + f(v.L + v.W) + '] = ' + u(b.K, '', 2) + '. Read UF for this K from the maker\'s table.'; }
      function wide(v, c, rr) { return v.L / c > 1.5 * v.Hm || v.W / rr > 1.5 * v.Hm; }
      function spStep(v, c, rr) { var w = wide(v, c, rr); return 'Spacing = ' + f(v.L) + ' ÷ ' + c + ' by ' + f(v.W) + ' ÷ ' + rr + ' = ' + f(v.L / c, 2) + ' × ' + f(v.W / rr, 2) + ' m. A common upper guide is 1.5 × Hm = ' + f(1.5 * v.Hm, 2) + ' m; the maker\'s spacing to height ratio rules ' + (w ? '<span class="tk wn">Check</span>' : '<span class="tk ok">OK</span>'); }
      function svg(v, c, rr, Ea) {
        var s = Math.min(280 / v.L, 112 / v.W), w = v.L * s, h = v.W * s, x0 = 160 - w / 2, y0 = 34, H = Math.max(y0 + h + 50, 150), nc = Math.min(c, 40), nr = Math.min(rr, 40);
        var lw = Math.max(Math.min(w / nc * 0.4, 16), 2.5), lh = Math.max(Math.min(h / nr * 0.18, 5), 2.5), g = '';
        for (var a = 0; a < nc; a++) for (var b = 0; b < nr; b++) g += '<rect class="ar" x="' + (x0 + (a + 0.5) * w / nc - lw / 2).toFixed(1) + '" y="' + (y0 + (b + 0.5) * h / nr - lh / 2).toFixed(1) + '" width="' + lw.toFixed(1) + '" height="' + lh.toFixed(1) + '"/>';
        return '<svg viewBox="0 0 320 ' + H.toFixed(0) + '" role="img" aria-label="Room plan ' + f(v.L) + ' by ' + f(v.W) + ' metres with ' + c + ' by ' + rr + ' luminaires">' +
          '<text class="b" x="160" y="20" text-anchor="middle">' + f(v.L) + ' × ' + f(v.W) + ' m, ' + c + ' × ' + rr + ' luminaires</text>' +
          '<rect class="sf sk" x="' + x0.toFixed(1) + '" y="' + y0 + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>' + g +
          '<text x="160" y="' + (y0 + h + 18).toFixed(1) + '" text-anchor="middle">about ' + f(Ea, 0) + ' lux, spacing ' + f(v.L / c, 2) + ' × ' + f(v.W / rr, 2) + ' m</text>' +
          '<text class="lg" x="160" y="' + (H - 8).toFixed(1) + '" text-anchor="middle">orange luminaires, plan to scale</text></svg>';
      }
      var IN = [['L', 'Room length', 'm', 10], ['W', 'Room width', 'm', 8], ['Hm', 'Luminaire to work plane, Hm', 'm', 2.2], ['E', 'Target illuminance', 'lux', 500],
                ['F', 'Lumens per luminaire', 'lm', 4000], ['P', 'Watts per luminaire', 'W', 36], ['UF', 'Utilisation factor, UF', '', 0.6], ['MF', 'Maintenance factor, MF', '', 0.8]];
      return {
        lab: 'Count the luminaires',
        pre: [['Open office, 500 lux', { L: 18, W: 12, Hm: 2.2, E: 500, F: 3600, P: 30, UF: 0.65, MF: 0.8 }], ['School classroom, 300 lux', { L: 8, W: 7, Hm: 2.4, E: 300, F: 3000, P: 25, UF: 0.6, MF: 0.8 }],
              ['Warehouse high bay, 150 lux', { L: 40, W: 25, Hm: 8, E: 150, F: 20000, P: 150, UF: 0.7, MF: 0.75 }], ['Low ceiling, few fittings', { L: 12, W: 6, Hm: 1.2, E: 150, F: 6000, P: 45, UF: 0.5, MF: 0.8 }]],
        i: IN,
        run: function (v) {
          var b = base(v), A = b.A, K = b.K, Nx = b.Nx, N = Math.ceil(Nx - 1e-9), G = grid(N, v.L, v.W), c = G[0], rr = G[1];
          var Na = c * rr, Ea = Na * b.lm / A, lpd = Na * v.P / A, wd = wide(v, c, rr);
          return {
            main: ['Luminaires', Na, 'in a ' + c + ' × ' + rr + ' grid'],
            stats: [['Room index K', K, '', 2], ['Average lux', Ea, 'lux', 0], ['Power density', lpd, 'W/m²', 1], ['Spacing', f(v.L / c, 2) + ' × ' + f(v.W / rr, 2), 'm']],
            status: [Ea >= v.E ? (wd ? 'warn' : true) : false, 'Gives about ' + f(Ea, 0) + ' lux average at ' + f(lpd, 1) + ' W/m².' + (wd ? ' Spacing is wide for the mounting height: check the maker\'s spacing to height ratio.' : '')],
            steps: [
              kStep(v, b),
              'Lumen method: N = E × A ÷ (Φ × UF × MF) = ' + f(v.E) + ' × ' + f(A) + ' ÷ (' + f(v.F) + ' × ' + f(v.UF) + ' × ' + f(v.MF) + ') = ' + f(Nx, 2) + ' → ' + u(N) + '. E = target lux, Φ = lumens per luminaire.',
              'Grid: ' + c + ' across the length and ' + rr + ' rows, picked to keep the spacing close to square with few spare fittings → ' + u(Na) + ' luminaires.',
              'Average = N Φ UF MF ÷ A = ' + Na + ' × ' + f(v.F) + ' × ' + f(v.UF) + ' × ' + f(v.MF) + ' ÷ ' + f(A) + ' = ' + u(Ea, 'lux', 0) + '.',
              spStep(v, c, rr),
              'Power density = ' + Na + ' × ' + f(v.P) + ' W ÷ ' + f(A) + ' = ' + u(lpd, 'W/m²', 1) + '. Compare it with the limit in the energy code the project follows.'
            ],
            bim: ['Luminaire family: <code>Luminous Flux</code> = ' + f(v.F) + ' lm and <code>Apparent Load</code> ≈ ' + f(v.P) + ' W; space <code>Average Estimated Illumination</code> then reports the lux.',
                  'Space: <code>Lighting Calculation Workplane</code> at desk height so Hm matches this sheet; Revit shows <code>Room Cavity Ratio</code> = 5 ÷ K = ' + f(5 / K, 2) + '.'],
            vals: { K: K, N: N, Ea: Ea, lpd: lpd, c: c, rr: rr }
          };
        },
        svg: function (v, r) { return svg(v, r.vals.c, r.vals.rr, r.vals.Ea); },
        chk: [['K', 'Room index', ''], ['N', 'Luminaires needed', ''], ['Ea', 'Average illuminance', 'lux'], ['lpd', 'Power density', 'W/m²']],
        alt: {
          label: 'Check a given layout',
          pre: [['6 × 4 in a 10 × 8 m office', { L: 10, W: 8, Hm: 2.2, E: 500, F: 4000, P: 36, UF: 0.6, MF: 0.8, nx: 6, ny: 4 }],
                ['Classroom, 2 rows of 3', { L: 8, W: 7, Hm: 2.4, E: 300, F: 3000, P: 25, UF: 0.6, MF: 0.8, nx: 3, ny: 2 }],
                ['Classroom, 3 rows of 4', { L: 8, W: 7, Hm: 2.4, E: 300, F: 3000, P: 25, UF: 0.6, MF: 0.8, nx: 4, ny: 3 }],
                ['Over-lit office, 8 × 5', { L: 10, W: 8, Hm: 2.2, E: 500, F: 4000, P: 36, UF: 0.6, MF: 0.8, nx: 8, ny: 5 }]],
          i: IN.concat([['nx', 'Luminaires along the length', '', 6], ['ny', 'Rows across the width', '', 4]]),
          run: function (v) {
            var b = base(v), c = Math.max(Math.round(v.nx), 1), rr = Math.max(Math.round(v.ny), 1), Na = c * rr, Ea = Na * b.lm / b.A, lpd = Na * v.P / b.A;
            var N = Math.ceil(b.Nx - 1e-9), wd = wide(v, c, rr), low = Ea < v.E * (1 - 1e-9), high = Ea > 1.3 * v.E;
            var st = low ? false : wd || high ? 'warn' : true;
            var txt = low ? 'Gives about ' + f(Ea, 0) + ' lux, below the ' + f(v.E) + ' lux target. It needs at least ' + N + ' luminaires, not ' + Na + '.' :
                      wd ? 'Gives about ' + f(Ea, 0) + ' lux, but spacing ' + f(v.L / c, 2) + ' × ' + f(v.W / rr, 2) + ' m is wide for Hm ' + f(v.Hm) + ' m. Check the maker\'s spacing to height ratio.' :
                      high ? 'Gives about ' + f(Ea, 0) + ' lux, ' + f(Ea / v.E * 100 - 100, 0) + '% over the ' + f(v.E) + ' lux target. Check whether ' + N + ' luminaires or dimming would do.' :
                      'Works: about ' + f(Ea, 0) + ' lux against ' + f(v.E) + ' lux, at ' + f(lpd, 1) + ' W/m².';
            return {
              main: ['Average illuminance', Ea, 'lux', 0],
              stats: [['Luminaires', Na, ''], ['Room index K', b.K, '', 2], ['Power density', lpd, 'W/m²', 1], ['Spacing', f(v.L / c, 2) + ' × ' + f(v.W / rr, 2), 'm']],
              status: [st, txt],
              steps: [
                kStep(v, b),
                'Layout: ' + c + ' along the length × ' + rr + ' rows = ' + u(Na) + ' luminaires.',
                'Average = N Φ UF MF ÷ A = ' + Na + ' × ' + f(v.F) + ' × ' + f(v.UF) + ' × ' + f(v.MF) + ' ÷ ' + f(b.A) + ' = ' + u(Ea, 'lux', 0) + '. Target ' + f(v.E) + ' lux ' + (low ? '<span class="tk no">Fails</span>' : high ? '<span class="tk wn">Check</span>' : '<span class="tk ok">OK</span>'),
                'Fewest that meet the target: N = E × A ÷ (Φ × UF × MF) = ' + f(v.E) + ' × ' + f(b.A) + ' ÷ ' + f(b.lm) + ' = ' + f(b.Nx, 2) + ' → ' + u(N) + '.',
                spStep(v, c, rr),
                'Power density = ' + Na + ' × ' + f(v.P) + ' W ÷ ' + f(b.A) + ' = ' + u(lpd, 'W/m²', 1) + '.'
              ],
              bim: ['Count the luminaires in the space with a lighting fixture schedule grouped by <code>Space: Number</code>, and compare <code>Average Estimated Illumination</code> with ' + f(Ea, 0) + ' lux.',
                    'Set <code>Required Lighting Level</code> on the space to ' + f(v.E) + ' lux so a schedule can flag spaces that fall short.'],
              vals: { Ea: Ea, K: b.K, lpd: lpd, N: N }
            };
          },
          svg: function (v, r) { return svg(v, Math.max(Math.round(v.nx), 1), Math.max(Math.round(v.ny), 1), r.vals.Ea); },
          chk: [['Ea', 'Average illuminance', 'lux'], ['K', 'Room index', ''], ['lpd', 'Power density', 'W/m²']]
        }
      };
    })(),
    water: (function () {
      function demand(v) { return v.n * v.p * v.q; }
      function dd(x) { return f(x, 2) + (Math.abs(x - 1) < 1e-9 ? ' day' : ' days'); }
      function dStep(v, Dd) { return 'Daily demand = flats × people × lpcd = ' + f(v.n) + ' × ' + f(v.p) + ' × ' + f(v.q) + ' = ' + u(Dd, 'L', 0) + ' = ' + u(Dd / 1000, 'kL', 1) + '. lpcd = litres per person per day.'; }
      function svg(oht, sump, top, mid, p1, p2, lab) {
        var mx = Math.max(oht, sump, 1e-6), th = 10 + 26 * oht / mx, hs = 10 + 26 * sump / mx;
        return '<svg viewBox="0 0 320 206" role="img" aria-label="Terrace tank ' + f(oht, 1) + ' kilolitres on the roof and sump ' + f(sump, 1) + ' kilolitres below ground">' +
          '<text class="b" x="120" y="16" text-anchor="middle">' + top + '</text>' +
          '<rect class="ar" x="85" y="' + (60 - th).toFixed(1) + '" width="70" height="' + th.toFixed(1) + '" rx="1"/>' +
          '<rect class="sk" x="60" y="60" width="120" height="88"/>' +
          '<line class="dsh" x1="60" y1="89" x2="180" y2="89"/><line class="dsh" x1="60" y1="118" x2="180" y2="118"/>' +
          '<text class="b" x="120" y="108" text-anchor="middle">' + mid + '</text>' +
          '<line class="sk" x1="10" y1="148" x2="310" y2="148"/>' +
          '<rect class="sf sk" x="215" y="148" width="80" height="' + hs.toFixed(1) + '" rx="1"/>' +
          '<path class="sk" d="M255 148 V' + (60 - th / 2).toFixed(1) + ' H155"/>' +
          '<text x="217" y="96" text-anchor="middle">' + p1 + '</text><text x="217" y="112" text-anchor="middle">' + p2 + '</text>' +
          '<text x="255" y="200" text-anchor="middle">sump ' + f(sump, 1) + ' kL</text>' +
          '<text class="lg" x="10" y="168">' + lab + '</text></svg>';
      }
      return {
        lab: 'Size the tanks',
        pre: [['Apartments, 100 flats', { n: 100, p: 5, q: 135, days: 1, sh: 33, fire: 0, dep: 2, H: 45, hrs: 6, eta: 0.6 }], ['Hostel, 300 residents', { n: 300, p: 1, q: 135, days: 1, sh: 33, fire: 0, dep: 1.5, H: 20, hrs: 6, eta: 0.6 }],
              ['Office, 1,000 staff at 45 lpcd', { n: 1, p: 1000, q: 45, days: 1, sh: 50, fire: 0, dep: 1.5, H: 35, hrs: 4, eta: 0.6 }], ['Villas, 2 days of storage', { n: 40, p: 5, q: 150, days: 2, sh: 33, fire: 0, dep: 1.5, H: 15, hrs: 6, eta: 0.55 }]],
        i: [['n', 'Flats', '', 100], ['p', 'People per flat', '', 5], ['q', 'Water per person, lpcd', 'L/day', 135],
            ['days', 'Storage, days of demand', '', 1], ['sh', 'Share on the terrace tank', '%', 33], ['fire', 'Fire reserve (if separate rules apply)', 'L', 0],
            ['dep', 'Terrace tank water depth', 'm', 2.0], ['H', 'Pump lift + losses, H', 'm', 45], ['hrs', 'Pumping hours per day', 'h', 6], ['eta', 'Pump efficiency, η', '', 0.6]],
        run: function (v) {
          var Dd = demand(v), store = Dd * v.days, oht = store * v.sh / 100, sump = store - oht + v.fire;
          var area = oht / 1000 / v.dep, side = Math.sqrt(area), Q = Dd / (v.hrs * 3600), Pw = 1000 * 9.81 * (Q / 1000) * v.H / v.eta;
          var wt = oht * 9.81 / 1000;
          return {
            main: ['Daily demand', Dd / 1000, 'kL per day (KLD)', 1],
            stats: [['Sump', sump / 1000, 'kL', 1], ['Terrace tank', oht / 1000, 'kL', 1], ['Pump flow', Q, 'L/s', 2], ['Pump power', Pw / 1000, 'kW', 2]],
            status: [true, 'Terrace tank about ' + f(side, 1) + ' × ' + f(side, 1) + ' m in plan at ' + f(v.dep) + ' m water depth, plus freeboard. Check the lpcd and the storage rule with the local water authority.'],
            steps: [
              dStep(v, Dd),
              'Total storage = demand × days = ' + f(Dd, 0) + ' × ' + f(v.days) + ' = ' + u(store, 'L', 0) + '.',
              'Terrace tank = ' + f(v.sh) + '% of storage = ' + u(oht, 'L', 0) + '. Sump = the rest' + (v.fire ? ' + fire reserve ' + f(v.fire, 0) + ' L' : '') + ' = ' + u(sump, 'L', 0) + '.',
              'Tank plan area = volume ÷ depth = ' + f(oht / 1000, 2) + ' m³ ÷ ' + f(v.dep) + ' m = ' + u(area, 'm²', 2) + ', about ' + f(side, 2) + ' m square.',
              'Pump flow to refill in ' + f(v.hrs) + ' h: Q = ' + f(Dd, 0) + ' ÷ (' + f(v.hrs) + ' × 3,600) = ' + u(Q, 'L/s', 2) + ' = ' + f(Q * 3.6, 1) + ' m³/h.',
              'Pump power: P = ρ g Q H ÷ η = 1,000 × 9.81 × ' + f(Q / 1000, 5) + ' × ' + f(v.H) + ' ÷ ' + f(v.eta) + ' = ' + u(Pw / 1000, 'kW', 2) + ' at the shaft. ρ = 1,000 kg/m³, g = 9.81 m/s², Q in m³/s, H in m.',
              'Weight of a full terrace tank = ' + f(oht, 0) + ' L × 9.81 ÷ 1,000 = ' + u(wt, 'kN', 0) + ' of water, before the tank itself.'
            ],
            bim: ['Tanks as equipment families with a <code>Capacity</code> parameter: sump ' + f(sump / 1000, 1) + ' kL, terrace tank ' + f(oht / 1000, 1) + ' kL. Pump: flow ' + f(Q, 2) + ' L/s at ' + f(v.H) + ' m head.',
                  'Tell the structure team: a full terrace tank weighs about ' + f(wt, 0) + ' kN (' + f(oht / 1000, 1) + ' t of water), before the tank itself.'],
            vals: { Dd: Dd / 1000, oht: oht / 1000, sump: sump / 1000, Q: Q, Pw: Pw / 1000 }
          };
        },
        svg: function (v, r) { return svg(r.vals.oht, r.vals.sump, 'terrace tank ' + f(r.vals.oht, 1) + ' kL', f(r.vals.Dd, 1) + ' kL/day', 'pump', f(r.vals.Q, 2) + ' L/s', 'orange terrace tank, grey sump'); },
        chk: [['Dd', 'Daily demand', 'kL'], ['oht', 'Terrace tank', 'kL'], ['sump', 'Sump', 'kL'], ['Pw', 'Pump power', 'kW']],
        alt: {
          label: 'Check given tanks',
          pre: [['Tower, 45 + 22.5 kL', { n: 100, p: 5, q: 135, days: 1, Cs: 45, Co: 22.5, fire: 0 }], ['Short: small sump', { n: 100, p: 5, q: 135, days: 1, Cs: 40, Co: 10, fire: 0 }],
                ['Fire reserve in the sump', { n: 100, p: 5, q: 135, days: 1, Cs: 100, Co: 22.5, fire: 50000 }], ['Oversized for 1 day', { n: 100, p: 5, q: 135, days: 1, Cs: 150, Co: 40, fire: 0 }]],
          i: [['n', 'Flats', '', 100], ['p', 'People per flat', '', 5], ['q', 'Water per person, lpcd', 'L/day', 135], ['days', 'Storage needed, days of demand', '', 1],
              ['Cs', 'Sump capacity', 'kL', 45], ['Co', 'Terrace tank capacity', 'kL', 22.5], ['fire', 'Fire reserve kept in the sump', 'L', 0]],
          run: function (v) {
            var Dd = demand(v) / 1000, need = Dd * v.days, dom = v.Cs - v.fire / 1000 + v.Co, held = dom / Dd, spare = dom - need, hrs = v.Co / Dd * 24;
            var noFire = v.fire / 1000 > v.Cs + 1e-9, low = held < v.days * (1 - 1e-9), high = held > 2 * v.days;
            var st = noFire || low ? false : high ? 'warn' : true;
            var txt = noFire ? 'The fire reserve of ' + f(v.fire / 1000, 1) + ' kL does not fit in a ' + f(v.Cs, 1) + ' kL sump.' :
                      low ? 'Short by ' + f(-spare, 1) + ' kL: the tanks hold ' + dd(held) + ' of domestic water against ' + dd(v.days) + ' needed.' :
                      high ? 'Holds ' + dd(held) + ' against ' + dd(v.days) + ' needed. Water stored this long goes stale: check turnover and the cleaning plan.' :
                      'Works: ' + f(dom, 1) + ' kL of domestic storage holds ' + dd(held) + ' against ' + dd(v.days) + ' needed.';
            return {
              main: ['Storage held', held, 'days of demand', 2],
              stats: [['Daily demand', Dd, 'kL', 1], ['Storage needed', need, 'kL', 1], ['Spare (+) or short (−)', spare, 'kL', 1], ['Terrace tank lasts', hrs, 'hours', 1]],
              status: [st, txt],
              steps: [
                dStep(v, Dd * 1000),
                'Storage needed = ' + f(Dd, 1) + ' × ' + f(v.days) + ' = ' + u(need, 'kL', 1) + '.',
                'Domestic storage = sump − fire reserve + terrace tank = ' + f(v.Cs, 1) + ' − ' + f(v.fire / 1000, 1) + ' + ' + f(v.Co, 1) + ' = ' + u(dom, 'kL', 1) + '. The fire reserve stays untouched for domestic use ' + (noFire ? '<span class="tk no">Fails</span>' : '<span class="tk ok">OK</span>'),
                'Held = ' + f(dom, 1) + ' ÷ ' + f(Dd, 1) + ' = ' + u(held, Math.abs(held - 1) < 1e-9 ? 'day' : 'days', 2) + ' against ' + dd(v.days) + ' needed ' + (low ? '<span class="tk no">Fails</span>' : high ? '<span class="tk wn">Check</span>' : '<span class="tk ok">OK</span>'),
                'Terrace tank alone, at the average rate: ' + f(v.Co, 1) + ' ÷ ' + f(Dd, 1) + ' × 24 = ' + u(hrs, 'hours', 1) + '. Peak hours drain it faster, so the pump must keep up.'
              ],
              bim: ['Read <code>Capacity</code> from the sump and terrace tank families (or the equipment schedule) and compare the total with ' + f(need, 1) + ' kL.',
                    'Keep the fire reserve as its own parameter on the sump so the domestic and fire volumes schedule separately.'],
              vals: { Dd: Dd, need: need, held: held, spare: spare }
            };
          },
          svg: function (v, r) { return svg(v.Co, v.Cs, 'terrace tank ' + f(v.Co, 1) + ' kL', dd(r.vals.held) + ' held', 'demand', f(r.vals.Dd) + ' kL/d', 'orange terrace tank, grey sump'); },
          chk: [['Dd', 'Daily demand', 'kL'], ['need', 'Storage needed', 'kL'], ['held', 'Storage held', 'days']]
        }
      };
    })(),
    pue: (function () {
      function svg(it, parts, tot, P, unit) {
        var s = 280 / Math.max(tot, 1e-6), x = 20, g = '<rect class="ar" x="20" y="34" width="' + Math.max(it * s, 1).toFixed(1) + '" height="24" rx="1"/>';
        x += it * s;
        parts.forEach(function (p) { if (p > 0) { g += '<rect class="sf sk" x="' + x.toFixed(1) + '" y="34" width="' + Math.max(p * s, 1).toFixed(1) + '" height="24"/>'; x += p * s; } });
        var px = 20 + (Math.min(Math.max(P, 1), 3) - 1) / 2 * 280, ticks = '';
        [1, 1.5, 2, 2.5, 3].forEach(function (t) { var tx = 20 + (t - 1) / 2 * 280; ticks += '<line class="sk" x1="' + tx + '" y1="132" x2="' + tx + '" y2="138"/><text x="' + tx + '" y="152" text-anchor="middle">' + t.toFixed(1) + '</text>'; });
        return '<svg viewBox="0 0 320 190" role="img" aria-label="PUE ' + f(P, 2) + ': IT share and overhead of the total facility power">' +
          '<text class="b" x="160" y="20" text-anchor="middle">PUE ' + f(P, 2) + ': ' + f(tot, 0) + ' ' + unit + ' for ' + f(it, 0) + ' ' + unit + ' of IT</text>' + g +
          '<text x="20" y="78">IT ' + f(it, 0) + ' ' + unit + ', ' + f(it / tot * 100, 0) + '% of the total</text>' +
          '<text x="20" y="94">overhead ' + f(tot - it, 0) + ' ' + unit + '</text>' +
          '<line class="sk" x1="20" y1="132" x2="300" y2="132"/>' + ticks +
          '<path class="ar" d="M' + px.toFixed(1) + ' 130 l-6 -12 h12 Z"/>' +
          '<text class="lg" x="160" y="182" text-anchor="middle">orange IT share and PUE marker, grey overhead</text></svg>';
      }
      function band(P) { return P < 1 - 1e-9 ? false : P > 2 ? 'warn' : true; }
      return {
        lab: 'From design loads',
        pre: [['Enterprise server room', { it: 150, cool: 105, loss: 10, oth: 10, area: 200 }], ['Colocation hall, air-cooled', { it: 2000, cool: 700, loss: 6, oth: 40, area: 1600 }],
              ['Large cloud hall, design', { it: 10000, cool: 1800, loss: 4, oth: 150, area: 6000 }], ['Old comms room, split units', { it: 50, cool: 50, loss: 12, oth: 5, area: 60 }]],
        i: [['it', 'IT load', 'kW', 500], ['cool', 'Cooling (chillers, CRAH, pumps)', 'kW', 250], ['loss', 'UPS and distribution losses', '% of IT', 8],
            ['oth', 'Lighting and other', 'kW', 20], ['area', 'White space area', 'm²', 400]],
        run: function (v) {
          var L = v.it * v.loss / 100, tot = v.it + v.cool + L + v.oth, P = tot / v.it, dens = v.it * 1000 / v.area, st = band(P);
          return {
            main: ['PUE', P, '', 2],
            stats: [['Total facility', tot, 'kW', 0], ['DCiE', 100 / P, '%', 1], ['Overhead', tot - v.it, 'kW', 0], ['IT density', dens, 'W/m²', 0]],
            status: [st, st === false ? 'PUE cannot be below 1.0: check the inputs.' :
                     st === 'warn' ? 'PUE ' + f(P, 2) + ': the overhead of ' + f(tot - v.it, 0) + ' kW is more than the ' + f(v.it) + ' kW IT load. Check cooling first, it is ' + f(v.cool / (tot - v.it) * 100, 0) + '% of the overhead.' :
                     'For every 1 kW the servers use, the building draws ' + f(P, 2) + ' kW. Lower is better; 1.0 would mean no overhead at all.'],
            steps: [
              'UPS and distribution losses = ' + f(v.loss) + '% × ' + f(v.it) + ' = ' + u(L, 'kW', 1) + '.',
              'Total facility = IT + cooling + losses + other = ' + f(v.it) + ' + ' + f(v.cool) + ' + ' + f(L, 1) + ' + ' + f(v.oth) + ' = ' + u(tot, 'kW', 1) + '.',
              'PUE = total facility ÷ IT = ' + f(tot, 1) + ' ÷ ' + f(v.it) + ' = ' + u(P, '', 2) + '. Above 2.0 the overhead is larger than the IT load ' + (st === true ? '<span class="tk ok">OK</span>' : st ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'),
              'DCiE = 1 ÷ PUE × 100 = ' + u(100 / P, '%', 1) + ', the share of power that reaches the IT equipment.',
              'IT density = ' + f(v.it * 1000) + ' W ÷ ' + f(v.area) + ' m² = ' + u(dens, 'W/m²', 0) + '. It sets the cooling per square metre.',
              'This uses power at one moment. The standard PUE is measured with energy (kWh) over a full year, so seasons count.'
            ],
            bim: ['Space: <code>Specified Power Load per area</code> = ' + f(dens, 0) + ' W/m² for the white space, so the cooling load in the model matches the IT load.',
                  'Tag CRAH units, UPS and PDUs with their rated kW, so the model can total the overhead behind the PUE.'],
            vals: { tot: tot, P: P, dens: dens }
          };
        },
        svg: function (v, r) { return svg(v.it, [v.cool, v.it * v.loss / 100, v.oth], r.vals.tot, r.vals.P, 'kW'); },
        chk: [['tot', 'Total facility power', 'kW'], ['P', 'PUE', ''], ['dens', 'IT density', 'W/m²']],
        alt: {
          label: 'Check metered energy',
          pre: [['Server room, 12 months', { Et: 2450, Ei: 1310 }], ['Colocation hall, 12 months', { Et: 25000, Ei: 17500 }],
                ['Old comms room, 12 months', { Et: 970, Ei: 440 }], ['Meter mix-up', { Et: 900, Ei: 1000 }]],
          i: [['Et', 'Total facility energy, 12 months', 'MWh', 7096], ['Ei', 'IT equipment energy, 12 months', 'MWh', 4380]],
          run: function (v) {
            var P = v.Et / v.Ei, st = band(P), ov = v.Et - v.Ei, kIt = v.Ei * 1000 / 8760, kT = v.Et * 1000 / 8760;
            return {
              main: ['Annual PUE', P, '', 2],
              stats: [['DCiE', 100 / P, '%', 1], ['Overhead energy', ov, 'MWh', 0], ['Average IT load', kIt, 'kW', 0], ['Average facility load', kT, 'kW', 0]],
              status: [st, st === false ? 'Total facility energy of ' + f(v.Et) + ' MWh is below the IT energy of ' + f(v.Ei) + ' MWh, which cannot be. Check the meters and what each one covers.' :
                       st === 'warn' ? 'Annual PUE ' + f(P, 2) + ': the overhead of ' + f(ov, 0) + ' MWh is more than the IT energy. Check cooling and UPS losses first.' :
                       'Annual PUE ' + f(P, 2) + ': ' + f(100 / P, 1) + '% of the energy reaches the IT equipment.'],
              steps: [
                'PUE = total facility energy ÷ IT equipment energy, both over the same 12 months = ' + f(v.Et) + ' ÷ ' + f(v.Ei) + ' = ' + u(P, '', 2) + ' ' + (st === true ? '<span class="tk ok">OK</span>' : st ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'),
                'DCiE = 1 ÷ PUE × 100 = ' + u(100 / P, '%', 1) + '. Overhead = ' + f(v.Et) + ' − ' + f(v.Ei) + ' = ' + u(ov, 'MWh', 0) + '.',
                'Average IT load = ' + f(v.Ei) + ' MWh × 1,000 ÷ 8,760 h = ' + u(kIt, 'kW', 0) + '; average facility load = ' + u(kT, 'kW', 0) + '. Compare them with the design loads.',
                'Read IT energy at the UPS output or closer to the IT equipment, and total energy for the whole facility, including any on-site generation. Say which meter points you used when you report the figure.'
              ],
              bim: ['Give each meter an asset tag and a <code>Comments</code> or custom parameter naming what it measures (facility, UPS output, PDU), so the PUE inputs trace back to the model.',
                    'Record the annual figure against the data hall space or project information, with the 12 months it covers.'],
              vals: { P: P, ov: ov, kIt: kIt }
            };
          },
          svg: function (v, r) { return svg(v.Ei, [Math.max(r.vals.ov, 0)], Math.max(v.Et, v.Ei), r.vals.P, 'MWh'); },
          chk: [['P', 'Annual PUE', ''], ['ov', 'Overhead energy', 'MWh'], ['kIt', 'Average IT load', 'kW']]
        }
      };
    })()
  });
  /* bim calculators */
  Object.assign(T, {
    clash: (function () {
      var YN = [['yes', 'Yes'], ['no', 'No']];
      function kindOf(gap, req) { return gap < 0 ? 'hard' : gap < req ? 'clear' : 'none'; }
      function st(kind) { return kind === 'none' ? true : kind === 'clear' ? 'warn' : false; }
      function tick(kind) { return kind === 'none' ? '<span class="tk ok">OK</span>' : kind === 'clear' ? '<span class="tk wn">Check</span>' : '<span class="tk no">Fails</span>'; }
      /* a pipe (left) and another element (right), in section, to one scale */
      function gapSvg(g, t, drawn, req, eff) {
        var tR = drawn ? 0 : t, E = Math.max(g, tR + req, tR, 1), s = Math.min(1.2, 170 / E);
        if (drawn && t > 0) s = Math.min(s, 50 / t);
        var xA = 100, xBare = drawn ? xA - t * s : xA, xIns = drawn ? xA : xA + t * s;
        var xB = Math.min(Math.max(xA + g * s, 30), 290), xN = Math.min(xIns + req * s, 312);
        function R(x1, x2, y, h, c) { var a = Math.min(x1, x2), w = Math.abs(x2 - x1); return '<rect class="' + c + '" x="' + a.toFixed(1) + '" y="' + y + '" width="' + Math.max(w, 1).toFixed(1) + '" height="' + h + '"/>'; }
        return '<svg viewBox="0 0 320 180" role="img" aria-label="A service and another element in section, real gap ' + f(eff, 0) + ' millimetres against ' + f(req, 0) + ' millimetres needed">' +
          '<text class="b" x="160" y="18" text-anchor="middle">' + (eff < 0 ? 'Overlap ' + f(-eff, 0) : 'Real gap ' + f(eff, 0)) + ' mm, needed ' + f(req, 0) + ' mm</text>' +
          '<text class="lg" x="14" y="34">service</text><text class="lg" x="306" y="34" text-anchor="end">other element</text>' +
          R(14, xBare, 40, 80, 'sf sk') + (t > 0 ? R(xBare, xIns, 40, 80, drawn ? 'sk' : 'dsh') : '') + R(xB, 306, 40, 80, 'sf sk') +
          R(xIns, xN, 52, 56, 'dsh') + R(xIns, Math.min(Math.max(xA + g * s, 14), 306), 64, 32, 'ar') +
          '<line class="sk" x1="' + xIns.toFixed(1) + '" y1="134" x2="' + xN.toFixed(1) + '" y2="134"/>' +
          '<line class="sk" x1="' + xIns.toFixed(1) + '" y1="128" x2="' + xIns.toFixed(1) + '" y2="140"/><line class="sk" x1="' + xN.toFixed(1) + '" y1="128" x2="' + xN.toFixed(1) + '" y2="140"/>' +
          '<text x="' + Math.min(Math.max((xIns + xN) / 2, 80), 240).toFixed(1) + '" y="154" text-anchor="middle">needed ' + f(req, 0) + ' mm</text>' +
          '<text class="lg" x="160" y="174" text-anchor="middle">' + (drawn ? 'orange real gap, dashed gap needed' : 'orange real gap; dashed: unmodelled, needed') + '</text></svg>';
      }
      /* two pipes side by side, to scale */
      function pairSvg(v, r) {
        var r1 = r.vals.r1, r2 = r.vals.r2, drawn = v.ins === 'yes', c = Math.max(v.c, 0), cn = r.vals.cn;
        var k = Math.min(250 / Math.max(r1 + Math.max(c, cn) + r2, 1), 60 / Math.max(r1, r2, 1));
        var x1 = 35 + r1 * k, x2 = x1 + c * k, y = 82, e1 = x1 + r1 * k, e2 = x2 - r2 * k, yd = y + Math.max(r1, r2) * k + 16;
        function C(x, rr, cl) { return '<circle class="' + cl + '" cx="' + x.toFixed(1) + '" cy="' + y + '" r="' + Math.max(rr, 1).toFixed(1) + '"/>'; }
        var gap = r.vals.gap;
        return '<svg viewBox="0 0 320 200" role="img" aria-label="Two pipes ' + f(c, 0) + ' millimetres apart at centres, gap ' + f(gap, 0) + ' millimetres">' +
          '<text class="b" x="160" y="16" text-anchor="middle">' + (gap < 0 ? 'Overlap ' + f(-gap, 0) : 'Gap ' + f(gap, 0)) + ' mm, needed ' + f(r.vals.req, 0) + ' mm</text>' +
          (v.t1 > 0 ? C(x1, r1 * k, drawn ? 'sk' : 'dsh') : '') + C(x1, v.D1 / 2 * k, 'sf sk') +
          (v.t2 > 0 ? C(x2, r2 * k, drawn ? 'sk' : 'dsh') : '') + C(x2, v.D2 / 2 * k, 'sf sk') +
          '<rect class="ar" x="' + Math.min(e1, e2).toFixed(1) + '" y="' + (y - 5) + '" width="' + Math.max(Math.abs(e2 - e1), 1).toFixed(1) + '" height="10"/>' +
          '<line class="sk" x1="' + x1.toFixed(1) + '" y1="' + yd.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + yd.toFixed(1) + '"/>' +
          '<line class="sk" x1="' + x1.toFixed(1) + '" y1="' + (yd - 6).toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + (yd + 6).toFixed(1) + '"/>' +
          '<line class="sk" x1="' + x2.toFixed(1) + '" y1="' + (yd - 6).toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + (yd + 6).toFixed(1) + '"/>' +
          '<text x="160" y="' + (yd + 18).toFixed(1) + '" text-anchor="middle">' + f(c, 0) + ' mm centres, needs ' + f(cn, 0) + ' mm</text>' +
          '<text class="lg" x="160" y="194" text-anchor="middle">' + (drawn ? 'orange gap between insulation surfaces' : 'orange gap; dashed insulation not in model') + '</text></svg>';
      }
      return {
        lab: 'Check a clash',
        pre: [['Lagged pipe, beam above', { ins: 'no', g: 180, t: 50, acc: 100, tol: 25 }], ['Cable tray under a duct', { ins: 'yes', g: 250, t: 25, acc: 150, tol: 25 }],
              ['Sprinkler pipe at a beam', { ins: 'no', g: 60, t: 0, acc: 50, tol: 25 }], ['Lagged pipe hits a duct', { ins: 'no', g: 30, t: 50, acc: 100, tol: 25 }]],
        i: [['ins', 'Insulation drawn in the model?', '', 'no', null, YN],
            ['g', 'Gap measured in the model', 'mm', 120], ['t', 'Insulation thickness', 'mm', 50],
            ['acc', 'Access space needed', 'mm', 100], ['tol', 'Installation tolerance', 'mm', 25]],
        run: function (v) {
          var eff = v.ins === 'yes' ? v.g : v.g - v.t, req = v.acc + v.tol, short = req - eff;
          var kind = kindOf(eff, req);
          var navReq = v.ins === 'yes' ? req : req + v.t;
          return {
            main: [kind === 'hard' ? 'Hard clash' : kind === 'clear' ? 'Clearance clash' : 'Clear', kind === 'none' ? -short : Math.abs(kind === 'hard' ? eff : short), kind === 'hard' ? 'mm overlap' : kind === 'clear' ? 'mm short' : 'mm to spare', 0],
            stats: [['Real gap', eff, 'mm', 0], ['Gap needed', req, 'mm', 0], ['Test tolerance to set', navReq, 'mm', 0], ['Measured in the model', v.g, 'mm', 0]],
            status: [st(kind), kind === 'hard' ? 'Hard clash: the service' + (v.t > 0 ? ' with its insulation' : '') + ' overlaps the other element by ' + f(-eff, 0) + ' mm, so one of them must be rerouted.' :
                     kind === 'clear' ? 'Clearance clash: the real gap of ' + f(eff, 0) + ' mm is ' + f(short, 0) + ' mm short of the ' + f(req, 0) + ' mm needed to install and maintain it.' :
                     'Clear: the real gap of ' + f(eff, 0) + ' mm leaves ' + f(-short, 0) + ' mm over the ' + f(req, 0) + ' mm needed.'],
            steps: [
              v.ins === 'yes' ? 'Insulation is drawn, so the measured gap is already the real gap: ' + u(eff, 'mm', 0) + '.' : 'Insulation is not drawn, so take it off the measured gap: ' + f(v.g) + ' − ' + f(v.t) + ' = ' + u(eff, 'mm', 0) + '.',
              'Gap needed = access + tolerance = ' + f(v.acc) + ' + ' + f(v.tol) + ' = ' + u(req, 'mm', 0) + '.',
              eff < 0 ? 'The real gap is negative, so the solids overlap: a <b>hard clash</b> ' + tick(kind) : 'Compare: ' + f(eff, 0) + (short > 0 ? ' < ' : ' ≥ ') + f(req, 0) + ' mm → ' + (short > 0 ? 'a <b>clearance clash</b>, ' + f(short, 0) + ' mm short ' : 'clear, with ' + f(-short, 0) + ' mm to spare ') + tick(kind),
              'In a clearance test, the tolerance you set is measured from the modelled surfaces, so it must include anything not drawn: ' + (v.ins === 'yes' ? f(req, 0) : f(req, 0) + ' + ' + f(v.t) + ' insulation = ' + f(navReq, 0)) + ' mm.'
            ],
            bim: ['Navisworks Clash Detective: test type <code>Clearance</code>, <code>Tolerance</code> = ' + f(navReq, 0) + ' mm for this pair of systems. Keep a separate <code>Hard</code> test for overlaps.',
                  'Better still, model the insulation (Revit pipe <code>Insulation Thickness</code> = ' + f(v.t) + ' mm) and export it, so every test sees the real outside size.',
                  'Record the access and tolerance values for each pair of disciplines in the BIM execution plan, so every team runs the same test.'],
            vals: { eff: eff, req: req, nav: navReq }
          };
        },
        svg: function (v, r) { return gapSvg(v.g, v.t, v.ins === 'yes', r.vals.req, r.vals.eff); },
        chk: [['eff', 'Real gap', 'mm'], ['req', 'Gap needed', 'mm'], ['nav', 'Clearance test tolerance', 'mm']],
        alt: {
          label: 'Find the gap needed',
          pre: [['CHW flow and return, DN150', { ins: 'no', D1: 168.3, t1: 50, D2: 168.3, t2: 50, acc: 100, tol: 25, c: 450 }],
                ['Sprinkler beside a 110 drain', { ins: 'yes', D1: 114.3, t1: 0, D2: 110, t2: 0, acc: 50, tol: 25, c: 200 }],
                ['Condenser pipes packed tight', { ins: 'no', D1: 219.1, t1: 0, D2: 219.1, t2: 0, acc: 100, tol: 25, c: 300 }],
                ['Lagging left out of the layout', { ins: 'no', D1: 168.3, t1: 50, D2: 114.3, t2: 40, acc: 100, tol: 25, c: 220 }]],
          i: [['ins', 'Insulation drawn in the model?', '', 'no', null, YN],
              ['D1', 'Pipe 1 outside diameter', 'mm', 168.3], ['t1', 'Pipe 1 insulation', 'mm', 50],
              ['D2', 'Pipe 2 outside diameter', 'mm', 114.3], ['t2', 'Pipe 2 insulation', 'mm', 40],
              ['acc', 'Access space needed', 'mm', 100], ['tol', 'Installation tolerance', 'mm', 25], ['c', 'Your centre-to-centre spacing', 'mm', 400]],
          run: function (v) {
            var r1 = v.D1 / 2 + v.t1, r2 = v.D2 / 2 + v.t2, req = v.acc + v.tol, cn = r1 + r2 + req, gap = v.c - r1 - r2;
            var kind = kindOf(gap, req), drawn = v.ins === 'yes', nav = drawn ? req : req + v.t1 + v.t2;
            return {
              main: ['Centre-to-centre needed', cn, 'mm', 0],
              stats: [['Surface gap needed', req, 'mm', 0], ['Gap at your spacing', gap, 'mm', 0], ['Spare at your spacing', v.c - cn, 'mm', 0], ['Test tolerance to set', nav, 'mm', 0]],
              status: [st(kind), kind === 'hard' ? 'Hard clash: at ' + f(v.c, 0) + ' mm centres the insulated pipes overlap by ' + f(-gap, 0) + ' mm; space them at least ' + f(cn, 0) + ' mm apart.' :
                       kind === 'clear' ? 'Clearance clash: ' + f(v.c, 0) + ' mm centres leave a ' + f(gap, 0) + ' mm gap, ' + f(req - gap, 0) + ' mm short of the ' + f(req, 0) + ' mm needed.' :
                       'Works: ' + f(v.c, 0) + ' mm centres leave a ' + f(gap, 0) + ' mm gap against ' + f(req, 0) + ' mm needed.'],
              steps: [
                'Outside radius with insulation: pipe 1 = ' + f(v.D1) + ' ÷ 2 + ' + f(v.t1) + ' = ' + u(r1, 'mm', 1) + '; pipe 2 = ' + f(v.D2) + ' ÷ 2 + ' + f(v.t2) + ' = ' + u(r2, 'mm', 1) + '.',
                'Surface gap needed = access + tolerance = ' + f(v.acc) + ' + ' + f(v.tol) + ' = ' + u(req, 'mm', 0) + '.',
                'Centre-to-centre needed = ' + f(r1, 1) + ' + ' + f(r2, 1) + ' + ' + f(req, 0) + ' = ' + u(cn, 'mm', 1) + '.',
                'At your ' + f(v.c) + ' mm centres: gap = ' + f(v.c) + ' − ' + f(r1, 1) + ' − ' + f(r2, 1) + ' = ' + u(gap, 'mm', 1) + ' ' + tick(kind),
                'Clearance test tolerance, measured from the modelled surfaces: ' + (drawn ? 'insulation is drawn, so ' + u(nav, 'mm', 0) + '.' : f(req, 0) + ' + ' + f(v.t1) + ' + ' + f(v.t2) + ' insulation not drawn = ' + u(nav, 'mm', 0) + '.')
              ],
              bim: ['Revit pipes: <code>Outside Diameter</code> ' + f(v.D1) + ' and ' + f(v.D2) + ' mm, <code>Insulation Thickness</code> ' + f(v.t1) + ' and ' + f(v.t2) + ' mm. Set the rack or hanger spacing to at least ' + f(cn, 0) + ' mm centres.',
                    'Navisworks Clash Detective: a <code>Clearance</code> test between these systems with <code>Tolerance</code> = ' + f(nav, 0) + ' mm finds every pair closer than this.'],
              vals: { cn: cn, gap: gap, nav: nav, req: req, r1: r1, r2: r2 }
            };
          },
          svg: pairSvg,
          chk: [['cn', 'Centre-to-centre needed', 'mm'], ['gap', 'Gap at the given spacing', 'mm'], ['nav', 'Clearance test tolerance', 'mm']]
        }
      };
    })(),
    coord: (function () {
      var FAR = 32000;
      /* plan: true north up, model axes turned by θ, the point and its E and N offsets */
      function plan(th, x, y, E, N, Z) {
        var t = th * PI / 180, c = Math.cos(t), s = Math.sin(t), d = Math.hypot(x, y), k = d > 0 ? 80 / d : 0, L = 50, NL = 50;
        var pe = [c, s], pn = [s, -c], P = [k * (x * c + y * s), k * (x * s - y * c)];
        function bb() { var q = [[0, 0], [L * pe[0], L * pe[1]], [L * pn[0], L * pn[1]], [0, -NL], P]; return [q.map(function (p) { return p[0]; }), q.map(function (p) { return p[1]; })]; }
        var b = bb(), xs = b[0], ys = b[1];
        var sc = Math.min(240 / Math.max(Math.max.apply(0, xs) - Math.min.apply(0, xs), 1), 120 / Math.max(Math.max.apply(0, ys) - Math.min.apply(0, ys), 1), 1.6);
        L *= sc; NL *= sc; P = [P[0] * sc, P[1] * sc]; b = bb(); xs = b[0]; ys = b[1];
        var ox = 160 - (Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2, oy = 88 - (Math.min.apply(0, ys) + Math.max.apply(0, ys)) / 2;
        function X(a) { return (ox + a).toFixed(1); } function Y(a) { return (oy + a).toFixed(1); }
        var arc = '';
        if (Math.abs(th) > 0.5) {
          var ta = ((Math.abs(th) % 360) > 180) ? 1 : 0, sw = th > 0 ? 1 : 0, h = t / 2;
          arc = '<path class="sk" d="M' + X(0) + ' ' + Y(-24) + ' A24 24 0 ' + ta + ' ' + sw + ' ' + X(24 * s) + ' ' + Y(-24 * c) + '" fill="none"/>' +
                '<text class="lg" x="' + X(36 * Math.sin(h)) + '" y="' + Y(-36 * Math.cos(h) + 3) + '" text-anchor="middle">θ</text>';
        }
        return '<svg viewBox="0 0 320 200" role="img" aria-label="Model axes turned ' + f(th) + ' degrees from true north, and the point on the site grid">' +
          '<line class="dsh" x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(0) + '" y2="' + Y(-NL) + '"/><text class="lg" x="' + X(0) + '" y="' + Y(-NL - 5) + '" text-anchor="middle">TN</text>' +
          '<line class="sk" x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(L * pe[0]) + '" y2="' + Y(L * pe[1]) + '"/><text class="lg" x="' + X((L + 8) * pe[0]) + '" y="' + Y((L + 8) * pe[1] + 3) + '" text-anchor="middle">x</text>' +
          '<line class="sk" x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(L * pn[0]) + '" y2="' + Y(L * pn[1]) + '"/><text class="lg" x="' + X((L + 8) * pn[0]) + '" y="' + Y((L + 8) * pn[1] + 3) + '" text-anchor="middle">y</text>' + arc +
          '<line class="dsh" x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(P[0]) + '" y2="' + Y(0) + '"/><line class="dsh" x1="' + X(P[0]) + '" y1="' + Y(0) + '" x2="' + X(P[0]) + '" y2="' + Y(P[1]) + '"/>' +
          '<circle class="sf sk" cx="' + X(0) + '" cy="' + Y(0) + '" r="3.5"/><circle class="ar" cx="' + X(P[0]) + '" cy="' + Y(P[1]) + '" r="5"/>' +
          '<text class="b" x="160" y="176" text-anchor="middle">E ' + fc(E, 3) + '  N ' + fc(N, 3) + '  Z ' + f(Z, 3) + '</text>' +
          '<text class="lg" x="160" y="194" text-anchor="middle">orange point, dashed E and N offsets, TN north</text></svg>';
      }
      function farTxt(d) { return 'The point is ' + f(d / 1000, 1) + ' km from project zero, and Revit cannot draw elements more than about 32 km (20 miles) from its internal origin, so check that survey values were not typed as model values.'; }
      return {
        lab: 'Model to site',
        pre: [['Site on a UTM grid', { E0: 233450, N0: 1922780, Z0: 542.3, th: 12.5, x: 48.6, y: 31.2, z: 0 }],
              ['Local grid, no turn', { E0: 5000, N0: 5000, Z0: 100, th: 0, x: 30, y: 20, z: 4.2 }],
              ['Building turned 45°', { E0: 1000, N0: 1000, Z0: 250, th: 45, x: 20, y: 0, z: 0 }],
              ['Turned the other way, −15°', { E0: 1000, N0: 2000, Z0: 545, th: -15, x: 25, y: 10, z: 3.6 }]],
        i: [['E0', 'Project zero: Easting', 'm', 1000], ['N0', 'Project zero: Northing', 'm', 2000], ['Z0', 'Project zero: elevation', 'm', 545],
            ['th', 'Project north from true north (clockwise)', '°', 30], ['x', 'Point in the model: x', 'm', 25], ['y', 'Point in the model: y', 'm', 10], ['z', 'Point in the model: z', 'm', 3.6]],
        run: function (v) {
          var t = v.th * PI / 180, c = Math.cos(t), s = Math.sin(t), E = v.E0 + v.x * c + v.y * s, N = v.N0 - v.x * s + v.y * c, Z = v.Z0 + v.z, d = Math.hypot(v.x, v.y);
          return {
            main: ['Site coordinates', fc(E, 3) + ' E, ' + fc(N, 3) + ' N', ''],
            stats: [['Easting', E, 'm', 3], ['Northing', N, 'm', 3], ['Elevation', Z, 'm', 3], ['Plan distance from zero', d, 'm', 3]],
            status: d > FAR ? ['warn', farTxt(d)] : [true, 'Check this against one surveyed control point before you trust it: a wrong sign on the angle mirrors the turn.'],
            steps: [
              'Angle θ = ' + f(v.th) + '°: cos θ = ' + f(c, 4) + ', sin θ = ' + f(s, 4) + '.',
              'Turn the model axes to true north: E = E0 + x cos θ + y sin θ = ' + f(v.E0) + ' + ' + f(v.x) + ' × ' + f(c, 4) + ' + ' + f(v.y) + ' × ' + f(s, 4) + ' = ' + u(E, 'm', 3) + '.',
              'N = N0 − x sin θ + y cos θ = ' + f(v.N0) + ' − ' + f(v.x) + ' × ' + f(s, 4) + ' + ' + f(v.y) + ' × ' + f(c, 4) + ' = ' + u(N, 'm', 3) + '.',
              'Elevation = Z0 + z = ' + f(v.Z0) + ' + ' + f(v.z) + ' = ' + u(Z, 'm', 3) + '.',
              'The distance from zero stays the same after the turn: √(x² + y²) = ' + f(d, 3) + ' m = √(ΔE² + ΔN²) = ' + f(Math.hypot(E - v.E0, N - v.N0), 3) + ' m. Use it as a quick check.'
            ],
            bim: ['Revit: on the <code>Project Base Point</code> set <code>E/W</code> = ' + fc(v.E0, 3) + ', <code>N/S</code> = ' + fc(v.N0, 3) + ', <code>Elev</code> = ' + f(v.Z0, 3) + ' and <code>Angle to True North</code> = ' + f(v.th) + '°, with the <code>Survey Point</code> at the grid origin; then publish shared coordinates to every linked model.',
                  'Check with a <code>Spot Coordinate</code> whose <code>Coordinate Origin</code> is the survey point, at a known control point. Export IFC with shared coordinates.'],
            vals: { E: E, N: N, Z: Z }
          };
        },
        svg: function (v, r) { return plan(v.th, v.x, v.y, r.vals.E, r.vals.N, r.vals.Z); },
        chk: [['E', 'Easting', 'm'], ['N', 'Northing', 'm'], ['Z', 'Elevation', 'm']],
        alt: {
          label: 'Site to model',
          pre: [['Survey control point', { E0: 233450, N0: 1922780, Z0: 542.3, th: 12.5, E: 233500, N: 1922810, Z: 542.8 }],
                ['Borehole on a local grid', { E0: 5000, N0: 5000, Z0: 100, th: 0, E: 5042.5, N: 4987.2, Z: 98.6 }],
                ['Manhole, building turned 45°', { E0: 1000, N0: 1000, Z0: 250, th: 45, E: 1014.142136, N: 985.857864, Z: 248.9 }],
                ['Project zero left at 0, 0', { E0: 0, N0: 0, Z0: 0, th: 12.5, E: 233500, N: 1922810, Z: 542.8 }]],
          i: [['E0', 'Project zero: Easting', 'm', 1000], ['N0', 'Project zero: Northing', 'm', 2000], ['Z0', 'Project zero: elevation', 'm', 545],
              ['th', 'Project north from true north (clockwise)', '°', 30], ['E', 'Surveyed point: Easting', 'm', 1026.651], ['N', 'Surveyed point: Northing', 'm', 1996.16], ['Z', 'Surveyed point: elevation', 'm', 548.6]],
          run: function (v) {
            var t = v.th * PI / 180, c = Math.cos(t), s = Math.sin(t), dE = v.E - v.E0, dN = v.N - v.N0;
            var x = dE * c - dN * s, y = dE * s + dN * c, z = v.Z - v.Z0;
            if (Math.abs(x) < 5e-7) x = 0; if (Math.abs(y) < 5e-7) y = 0;
            var d = Math.hypot(x, y);
            return {
              main: ['Model coordinates', 'x ' + fc(x, 3) + ', y ' + fc(y, 3), 'm'],
              stats: [['Model x', x, 'm', 3], ['Model y', y, 'm', 3], ['Model z', z, 'm', 3], ['Plan distance from zero', d, 'm', 3]],
              status: d > FAR ? ['warn', farTxt(d)] : [true, 'Place a marker at x ' + fc(x, 3) + ', y ' + fc(y, 3) + ' m and confirm it lands on the surveyed point in the linked survey model.'],
              steps: [
                'Offsets on the site grid: ΔE = ' + fc(v.E, 3) + ' − ' + fc(v.E0, 3) + ' = ' + u(dE, 'm', 3) + '; ΔN = ' + fc(v.N, 3) + ' − ' + fc(v.N0, 3) + ' = ' + u(dN, 'm', 3) + '.',
                'Angle θ = ' + f(v.th) + '°: cos θ = ' + f(c, 4) + ', sin θ = ' + f(s, 4) + '.',
                'Turn back to the model axes: x = ΔE cos θ − ΔN sin θ = ' + f(dE, 3) + ' × ' + f(c, 4) + ' − ' + f(dN, 3) + ' × ' + f(s, 4) + ' = ' + u(x, 'm', 3) + '.',
                'y = ΔE sin θ + ΔN cos θ = ' + f(dE, 3) + ' × ' + f(s, 4) + ' + ' + f(dN, 3) + ' × ' + f(c, 4) + ' = ' + u(y, 'm', 3) + '.',
                'z = Z − Z0 = ' + f(v.Z, 3) + ' − ' + f(v.Z0, 3) + ' = ' + u(z, 'm', 3) + '. Check: √(x² + y²) = ' + f(d, 3) + ' m = √(ΔE² + ΔN²) ' + (d > FAR ? '<span class="tk wn">Check</span> more than 32 km from zero' : '<span class="tk ok">OK</span>')
              ],
              bim: ['Revit: place a generic model or a <code>Spot Coordinate</code> at x ' + fc(x, 3) + ', y ' + fc(y, 3) + ' m from the <code>Project Base Point</code>; reported from the <code>Survey Point</code> it must read ' + fc(v.E, 3) + ' E, ' + fc(v.N, 3) + ' N.',
                    'Bring survey points in as a linked survey model or a CSV of points placed by shared coordinates, not by typing site values as model values.'],
              vals: { x: x, y: y, z: z }
            };
          },
          svg: function (v, r) { return plan(v.th, r.vals.x, r.vals.y, v.E, v.N, v.Z); },
          chk: [['x', 'Model x', 'm'], ['y', 'Model y', 'm'], ['z', 'Model z', 'm']]
        }
      };
    })(),
    levels: (function () {
      function lv(m) { return (m > 0 ? '+' : m < 0 ? '−' : '±') + Math.abs(m).toFixed(3); }
      function stack(v, SSL) {
        var L = [[v.G, 'GL'], [0, 'Zero'], [SSL, 'SSL'], [v.FFL, 'FFL']];
        var mn = Math.min(v.G, 0, SSL, v.FFL), mx = Math.max(v.G, 0, SSL, v.FFL), rg = mx - mn || 1;
        function py(l) { return 150 - (l - mn) / rg * 122; }
        var yF = py(v.FFL), yS = py(SSL), x1 = 40, x2 = 160, o = '';
        o += '<rect class="sf sk" x="' + x1 + '" y="' + yS.toFixed(1) + '" width="' + (x2 - x1) + '" height="8"/>';
        o += '<rect class="ar" x="' + x1 + '" y="' + Math.min(yF, yS).toFixed(1) + '" width="' + (x2 - x1) + '" height="' + Math.max(Math.abs(yS - yF), 2).toFixed(1) + '"/>';
        o += '<line class="dsh" x1="' + x1 + '" y1="' + py(0).toFixed(1) + '" x2="' + x2 + '" y2="' + py(0).toFixed(1) + '"/>';
        var yG = py(v.G);
        o += '<line class="sk" x1="8" y1="' + yG.toFixed(1) + '" x2="' + x1 + '" y2="' + yG.toFixed(1) + '"/>';
        for (var h = 12; h <= 36; h += 8) o += '<line class="sk" x1="' + h + '" y1="' + yG.toFixed(1) + '" x2="' + (h - 5) + '" y2="' + (yG + 5).toFixed(1) + '"/>';
        var lab = L.filter(function (p) { return p[1] !== 'Zero' || (Math.abs(v.FFL) > 0.5 && Math.abs(SSL) > 0.5 && Math.abs(v.G) > 0.5); }).map(function (p) { return { y: py(p[0]), t: (p[1] === 'Zero' ? '' : p[1] + ' ') + lv(p[0] / 1000) + ' · ' + (v.Z0 + p[0] / 1000).toFixed(3), b: p[1] === 'FFL' }; })
                   .sort(function (a, b) { return a.y - b.y; });
        for (var i = 1; i < lab.length; i++) if (lab[i].y < lab[i - 1].y + 12) lab[i].y = lab[i - 1].y + 12;
        var over = lab[lab.length - 1].y - 158; if (over > 0) lab.forEach(function (a) { a.y -= over; });
        lab.forEach(function (a) { o += '<text' + (a.b ? ' class="b"' : '') + ' x="166" y="' + (a.y + 4).toFixed(1) + '">' + a.t + '</text>'; });
        o += '<path class="sk" d="M40 166 l8 -5 l8 10 l8 -5 L160 166" fill="none"/>';
        o += '<line class="dsh" x1="8" y1="180" x2="' + x2 + '" y2="180"/><text x="166" y="184">Datum 0.000 (survey)</text>';
        return '<svg viewBox="0 0 320 204" role="img" aria-label="Level stack: ground, project zero, structural slab level and finished floor level above the survey datum">' + o +
          '<text class="lg" x="160" y="200" text-anchor="middle">orange floor finish, grey slab, dashed zero</text></svg>';
      }
      return {
        lab: 'Set the levels',
        pre: [['Ground floor, 450 plinth', { Z0: 545, FFL: 0, fin: 50, G: -450 }], ['Third floor of an office', { Z0: 545, FFL: 10800, fin: 75, G: -450 }],
              ['Basement car park', { Z0: 545, FFL: -4500, fin: 100, G: -450 }], ['Coastal site, low datum', { Z0: 3.2, FFL: 600, fin: 50, G: -300 }]],
        i: [['Z0', 'Project zero above datum', 'm', 545.0], ['FFL', 'Floor level above project zero', 'mm', 3600], ['fin', 'Floor finish thickness', 'mm', 50], ['G', 'Ground level above project zero', 'mm', -450]],
        run: function (v) {
          var SSL = v.FFL - v.fin, Fa = v.Z0 + v.FFL / 1000, Sa = v.Z0 + SSL / 1000, hg = v.FFL - v.G, below = hg <= 0;
          return {
            main: ['Finished floor level', Fa, 'm above datum', 3],
            stats: [['FFL, project', lv(v.FFL / 1000), 'm'], ['SSL, project', lv(SSL / 1000), 'm'], ['SSL above datum', Sa, 'm', 3], below ? ['Below ground', -hg, 'mm', 0] : ['Above ground', hg, 'mm', 0]],
            status: below ? ['warn', 'This floor is ' + f(-hg, 0) + ' mm below the ground outside at FFL ' + Fa.toFixed(3) + ' m, so check waterproofing and drainage falls.']
                          : [true, 'Architects mark FFL ' + Fa.toFixed(3) + ' m and the structure is cast to SSL ' + Sa.toFixed(3) + ' m, ' + f(hg, 0) + ' mm above the ground outside.'],
            steps: [
              'Structural slab level SSL = FFL − finish = ' + f(v.FFL) + ' − ' + f(v.fin) + ' = ' + u(SSL, 'mm', 0) + ' from project zero (' + lv(SSL / 1000) + ').',
              'FFL above datum = ' + f(v.Z0, 3) + ' + (' + f(v.FFL / 1000, 3) + ') = ' + u(Fa, 'm', 3) + '.',
              'SSL above datum = ' + f(v.Z0, 3) + ' + (' + f(SSL / 1000, 3) + ') = ' + u(Sa, 'm', 3) + '.',
              'Height above ground = ' + f(v.FFL) + ' − (' + f(v.G) + ') = ' + u(hg, 'mm', 0) + (below ? ' <span class="tk wn">Check</span> the floor is below ground' : '.')
            ],
            bim: ['Architectural level <code>Elevation</code> = ' + f(v.FFL) + ' mm; a separate structural level at ' + f(SSL) + ' mm, so both models share one datum.',
                  'Level type <code>Elevation Base</code> = Survey Point shows ' + Fa.toFixed(3) + ' m on sections; Project Base Point shows ' + lv(v.FFL / 1000) + '. Spot elevations follow their <code>Elevation Origin</code>.'],
            vals: { SSL: SSL, Fa: Fa, Sa: Sa }
          };
        },
        svg: function (v, r) { return stack(v, r.vals.SSL); },
        chk: [['SSL', 'SSL above project zero', 'mm'], ['Fa', 'FFL above datum', 'm'], ['Sa', 'SSL above datum', 'm']]
      };
    })(),
    scale: (function () {
      var SIZES = { A0: [1189, 841], A1: [841, 594], A2: [594, 420], A3: [420, 297], A4: [297, 210] };
      var SH = [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4']];
      function sheetSvg(sh, S, v, uw, uh, pw, ph, n) {
        var k = Math.min(280 / S[0], 140 / S[1]), x0 = 160 - S[0] * k / 2, y0 = 20, o = '';
        function R(x, y, w, h, c) { return '<rect class="' + c + '" x="' + (x0 + x * k).toFixed(1) + '" y="' + (y0 + y * k).toFixed(1) + '" width="' + Math.max(w * k, 1).toFixed(1) + '" height="' + Math.max(h * k, 1).toFixed(1) + '"/>'; }
        o += R(0, 0, S[0], S[1], 'sk');
        var mg = Math.min(Math.max(v.mg, 0), S[1] / 2), tb = Math.min(Math.max(v.tb, 0), S[0] - 2 * mg);
        var ok2 = uw > 0 && uh > 0 && isFinite(n);
        if (tb > 0) o += R(S[0] - mg - tb, mg, tb, S[1] - 2 * mg, 'sf sk');
        if (uw > 0 && uh > 0) o += R(mg, mg, uw, uh, 'dsh');
        if (ok2) o += R(mg, mg, Math.min(pw, uw), Math.min(ph, uh), 'ar');
        return '<svg viewBox="0 0 320 200" role="img" aria-label="' + sh + ' sheet with the drawing space, title block and drawing">' + o +
          '<text class="b" x="160" y="' + (y0 + S[1] * k + 17).toFixed(1) + '" text-anchor="middle">' + sh + (ok2 ? ' at 1:' + f(n, 0) + ', drawn ' + f(pw, 0) + ' × ' + f(ph, 0) + ' mm' : ': the drawing does not fit') + '</text>' +
          '<text class="lg" x="160" y="194" text-anchor="middle">orange drawing, grey title block</text></svg>';
      }
      return {
        lab: 'Pick a scale to fit a sheet',
        pre: [['Site plan on A1', { sh: 'A1', X: 120, Y: 80, tb: 180, mg: 10 }], ['Floor plan on A1', { sh: 'A1', X: 45, Y: 28, tb: 180, mg: 10 }],
              ['Toilet detail on A3', { sh: 'A3', X: 4.2, Y: 3, tb: 100, mg: 10 }], ['A1 title block on A4', { sh: 'A4', X: 10, Y: 8, tb: 300, mg: 10 }]],
        i: [['sh', 'Sheet', '', 'A1', null, SH],
            ['X', 'Drawing width on site', 'm', 60], ['Y', 'Drawing depth on site', 'm', 35], ['tb', 'Title block strip', 'mm', 180], ['mg', 'Margin each side', 'mm', 10]],
        run: function (v) {
          var S = SIZES[v.sh];
          var uw = S[0] - 2 * v.mg - v.tb, uh = S[1] - 2 * v.mg, fits = uw > 0 && uh > 0, need = fits ? Math.max(v.X * 1000 / uw, v.Y * 1000 / uh) : NaN;
          var std = [1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 1250, 2000, 2500, 5000, 10000], n = fits ? nextUp(need, std) : NaN;
          var inList = isFinite(n), pw = inList ? v.X * 1000 / n : NaN, ph = inList ? v.Y * 1000 / n : NaN;
          return {
            main: ['Scale', inList ? '1 : ' + f(n, 0) : 'None fits', ''],
            stats: [['Drawing space', f(uw, 0) + ' × ' + f(uh, 0), 'mm'], ['Smallest scale that fits', fits ? '1 : ' + f(need, 0) : '–', ''], ['Drawn size', inList ? f(pw, 0) + ' × ' + f(ph, 0) : '–', 'mm'], ['Space used', inList ? pw * ph / (uw * uh) * 100 : '–', '%', 0]],
            status: [inList, !fits ? 'The title block and margins (' + f(v.tb + 2 * v.mg, 0) + ' mm across) leave no drawing space on a ' + f(S[0], 0) + ' mm wide ' + v.sh + ' sheet.' :
                     !inList ? 'It needs 1:' + f(need, 0) + ', smaller than 1:10,000, so use a bigger sheet or split the drawing.' :
                     'Use 1:' + f(n, 0) + ' on ' + v.sh + ', the next standard scale past the 1:' + f(need, 1) + ' the drawing needs; a tighter fit needs a bigger sheet or a matchline.'],
            steps: [
              v.sh + ' sheet is ' + S[0] + ' × ' + S[1] + ' mm (landscape). Drawing space = (' + S[0] + ' − 2 × ' + f(v.mg) + ' − ' + f(v.tb) + ') × (' + S[1] + ' − 2 × ' + f(v.mg) + ') = ' + f(uw, 0) + ' × ' + f(uh, 0) + ' mm ' + ok(fits),
              fits ? 'Scale needed across = ' + f(v.X * 1000) + ' ÷ ' + f(uw, 0) + ' = ' + f(v.X * 1000 / uw, 1) + '; down = ' + f(v.Y * 1000) + ' ÷ ' + f(uh, 0) + ' = ' + f(v.Y * 1000 / uh, 1) + '. Take the larger: 1:' + f(need, 1) + '.' : '',
              inList ? 'Next standard scale up: <b>1:' + f(n, 0) + '</b>. Drawn size = ' + f(v.X * 1000) + ' ÷ ' + f(n, 0) + ' by ' + f(v.Y * 1000) + ' ÷ ' + f(n, 0) + ' = ' + f(pw, 0) + ' × ' + f(ph, 0) + ' mm.' : '',
              inList ? 'Space used = ' + f(pw * ph, 0) + ' ÷ ' + f(uw * uh, 0) + ' = ' + u(pw * ph / (uw * uh) * 100, '%', 0) + ' of the drawing space.' : ''
            ],
            bim: ['View: <code>View Scale</code> = 1 : ' + (inList ? f(n, 0) : '–') + ' and set the <code>Crop Region</code> to the area you need; Revit sizes text and tags to the scale for you.',
                  'Make a view template for this scale, so line weights and detail level stay the same on every sheet. Load the ' + v.sh + ' title block family on the sheet.'],
            vals: { need: need, n: n }
          };
        },
        svg: function (v, r) {
          var S = SIZES[v.sh], uw = S[0] - 2 * v.mg - v.tb, uh = S[1] - 2 * v.mg, n = r.vals.n;
          return sheetSvg(v.sh, S, v, uw, uh, v.X * 1000 / n, v.Y * 1000 / n, n);
        },
        chk: [['n', 'Scale (1 : n)', '']],
        alt: {
          label: 'Measure on a printed sheet',
          pre: [['A1 drawing printed on A3', { n: 100, shd: 'A1', shp: 'A3', L: 50 }], ['Printed at full size', { n: 50, shd: 'A1', shp: 'A1', L: 84 }],
                ['A0 site plan on A3', { n: 500, shd: 'A0', shp: 'A3', L: 120 }], ['A3 detail blown up to A1', { n: 20, shd: 'A3', shp: 'A1', L: 100 }]],
          i: [['n', 'Scale in the title block, 1 :', '', 100], ['shd', 'Drawn for sheet', '', 'A1', null, SH], ['shp', 'Printed on sheet', '', 'A3', null, SH],
              ['L', 'Length measured on the print', 'mm', 50]],
          run: function (v) {
            var Sd = SIZES[v.shd], Sp = SIZES[v.shp], fw = Sp[0] / Sd[0], fh = Sp[1] / Sd[1], fac = Math.min(fw, fh), neff = v.n / fac, real = v.L * neff, naive = v.L * v.n;
            var same = v.shd === v.shp;
            return {
              main: ['Real length', real / 1000, 'm', 3],
              stats: [['Scale on this print', '1 : ' + f(neff, 1), ''], ['Print size factor', fac * 100, '%', 1], ['Using the title block scale', naive / 1000, 'm', 3], ['Title block scale is off by', Math.abs(naive - real) / 1000, 'm', 3]],
              status: same ? [true, 'Printed on the sheet it was drawn for, so 1:' + f(v.n) + ' holds and ' + f(v.L) + ' mm measures ' + f(real / 1000, 3) + ' m.']
                           : ['warn', 'This ' + v.shp + ' print is at 1:' + f(neff, 0) + ', not the 1:' + f(v.n) + ' in the title block, so ' + f(v.L) + ' mm measures ' + f(real / 1000, 3) + ' m, not ' + f(naive / 1000, 3) + ' m.'],
              steps: [
                v.shd + ' is ' + Sd[0] + ' × ' + Sd[1] + ' mm and ' + v.shp + ' is ' + Sp[0] + ' × ' + Sp[1] + ' mm. Print factor = smaller of ' + Sp[0] + ' ÷ ' + Sd[0] + ' = ' + f(fw, 4) + ' and ' + Sp[1] + ' ÷ ' + Sd[1] + ' = ' + f(fh, 4) + ' → ' + u(fac, '', 4) + '.',
                'Scale on this print = 1 : (' + f(v.n) + ' ÷ ' + f(fac, 4) + ') = 1 : ' + u(neff, '', 1) + (same ? ' <span class="tk ok">OK</span>' : ' <span class="tk wn">Check</span> not the title block scale'),
                'Real length = ' + f(v.L) + ' mm × ' + f(neff, 2) + ' = ' + u(real, 'mm', 0) + ' = ' + u(real / 1000, 'm', 3) + '.',
                'With the title block scale you would read ' + f(v.L) + ' × ' + f(v.n) + ' = ' + f(naive / 1000, 3) + ' m.',
                'This assumes the whole sheet was scaled to the whole sheet. "Fit to page" on most printers shrinks it a little more to clear the printer margins, so measure a printed scale bar or a known dimension to check.'
              ],
              bim: ['Put a graphic scale bar on every view or in the title block, so a reader can measure any print at any size.',
                    'Revit prints at true scale with <code>Zoom</code> set to 100% in the print setup; <code>Fit to page</code> changes the scale. Add "Do not scale" to the title block for issued drawings.'],
              vals: { real: real / 1000, neff: neff }
            };
          },
          svg: function (v, r) {
            var Sd = SIZES[v.shd], Sp = SIZES[v.shp], B = [Math.max(Sd[0], Sp[0]), Math.max(Sd[1], Sp[1])], k = Math.min(280 / B[0], 135 / B[1]);
            var x0 = 160 - B[0] * k / 2, yb = 20 + B[1] * k, fac = Math.min(Sp[0] / Sd[0], Sp[1] / Sd[1]);
            var lp = Math.min(Math.max(v.L, 0) * k, Sp[0] * k - 16), ly = yb - Sp[1] * k / 2;
            return '<svg viewBox="0 0 320 200" role="img" aria-label="' + v.shd + ' drawing printed on ' + v.shp + ', measured length ' + f(v.L) + ' millimetres">' +
              '<rect class="sf sk" x="' + x0.toFixed(1) + '" y="' + (yb - Sp[1] * k).toFixed(1) + '" width="' + (Sp[0] * k).toFixed(1) + '" height="' + (Sp[1] * k).toFixed(1) + '"/>' +
              '<rect class="dsh" x="' + x0.toFixed(1) + '" y="' + (yb - Sd[1] * k).toFixed(1) + '" width="' + (Sd[0] * k).toFixed(1) + '" height="' + (Sd[1] * k).toFixed(1) + '"/>' +
              '<rect class="ar" x="' + (x0 + 8).toFixed(1) + '" y="' + (ly - 3).toFixed(1) + '" width="' + Math.max(lp, 2).toFixed(1) + '" height="6"/>' +
              '<text class="lg" x="' + (x0 + 4).toFixed(1) + '" y="' + (yb - Sp[1] * k + 12).toFixed(1) + '">' + v.shp + '</text>' +
              (v.shd === v.shp ? '' : '<text class="lg" x="' + (x0 + Sd[0] * k - 4).toFixed(1) + '" y="' + (yb - Sd[1] * k + 12).toFixed(1) + '" text-anchor="end">' + v.shd + '</text>') +
              '<text class="b" x="160" y="' + (yb + 18).toFixed(1) + '" text-anchor="middle">' + f(v.L) + ' mm on the print = ' + f(r.vals.real, 3) + ' m</text>' +
              '<text class="lg" x="160" y="194" text-anchor="middle">grey print at ' + f(fac * 100, 1) + '%, dashed sheet drawn for</text></svg>';
          },
          chk: [['real', 'Real length', 'm'], ['neff', 'Scale on this print (1 : n)', '']]
        }
      };
    })(),
    units: {
      lab: 'Convert',
      pre: [['Ceiling height 9′ 0″', { dir: 'i2m', ft: 9, inch: 0 }], ['Floor to floor 13′ 6″', { dir: 'i2m', ft: 13, inch: 6 }],
            ['Door leaf 3′ 0″', { dir: 'i2m', ft: 3, inch: 0 }], ['1,200 mm grid to ft-in', { dir: 'm2i', den: '16', mm: 1200 }]],
      i: [['dir', 'Convert', '', 'i2m', null, [['i2m', 'ft-in to mm'], ['m2i', 'mm to ft-in']]],
          ['den', 'Round to', '', '16', null, [['8', '1/8 inch'], ['16', '1/16 inch'], ['32', '1/32 inch']]],
          ['ft', 'Feet', 'ft', 10], ['inch', 'Inches', 'in', 6.5], ['mm', 'Millimetres', 'mm', 3200]],
      run: function (v) {
        var den = +v.den, toM = v.dir === 'i2m', totIn = toM ? v.ft * 12 + v.inch : v.mm / 25.4, mm = totIn * 25.4;
        var r = Math.round(totIn * den) / den, F = Math.floor(r / 12 + 1e-9), rem = r - F * 12, wi = Math.floor(rem + 1e-9), fr = Math.round((rem - wi) * den), g = function (a, b) { return b ? g(b, a % b) : a; }, k = g(fr, den);
        var txt = F + '′ ' + wi + (fr ? ' ' + fr / k + '/' + den / k : '') + '″';
        return {
          main: toM ? ['Millimetres', mm, 'mm', 1] : ['Feet and inches', txt, ''],
          stats: [['Metres', mm / 1000, 'm', 4], ['Total inches', totIn, 'in', 3], ['Rounded', txt, ''], ['Rounding error', (r - totIn) * 25.4, 'mm', 2]],
          status: [true, toM ? f(v.ft) + ' ft ' + f(v.inch) + ' in = ' + f(mm, 1) + ' mm.' : f(v.mm) + ' mm ≈ ' + txt + ', within ' + f(Math.abs((r - totIn) * 25.4), 2) + ' mm.'],
          steps: toM ? ['1 ft = 12 in, and 1 in = 25.4 mm exactly.', 'Total inches = ' + f(v.ft) + ' × 12 + ' + f(v.inch) + ' = ' + u(totIn, 'in', 3) + '.', 'mm = ' + f(totIn, 3) + ' × 25.4 = ' + u(mm, 'mm', 1) + '.']
                     : ['Inches = ' + f(v.mm) + ' ÷ 25.4 = ' + u(totIn, 'in', 4) + '.', 'Feet = whole part of ' + f(totIn, 3) + ' ÷ 12 = ' + F + '; left over ' + f(totIn - F * 12, 4) + ' in.', 'Round the inches to the nearest 1/' + den + ': ' + txt + '. Rounding error = (' + f(r, 4) + ' − ' + f(totIn, 4) + ') × 25.4 = ' + u((r - totIn) * 25.4, 'mm', 2) + '.'],
          bim: ['Revit <code>Project Units</code> → Length: millimetres, or feet and fractional inches with rounding 1/' + den + '″. Revit stores lengths in feet inside, so typed values convert exactly.',
                'Linking an imperial model? Check a known dimension after linking, and set IFC export units to match the receiving team.'],
          vals: { mm: mm, inch: totIn }
        };
      },
      svg: function (v, r) {
        var tin = Math.max(r.vals.inch, 0), mm = Math.max(r.vals.mm, 0), k = 280 / Math.max(tin, 1), x0 = 20, o = '';
        o += '<rect class="ar" x="' + x0 + '" y="52" width="' + Math.max(tin * k, 1).toFixed(1) + '" height="20"/>';
        var nf = Math.floor(tin / 12 + 1e-9), fs = Math.max(1, Math.ceil(nf / 10));
        if (12 * k >= 2) for (var i = 0; i <= nf; i++) {
          var x = x0 + 12 * i * k; o += '<line class="sk" x1="' + x.toFixed(1) + '" y1="44" x2="' + x.toFixed(1) + '" y2="72"/>';
          if (i % fs === 0 && 12 * k * fs >= 18) o += '<text class="lg" x="' + x.toFixed(1) + '" y="40" text-anchor="middle">' + i + '′</text>';
        }
        var steps = [10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000], st = steps[steps.length - 1];
        for (var j = 0; j < steps.length; j++) if (mm / steps[j] <= 10) { st = steps[j]; break; }
        var pmm = k / 25.4;
        for (var m = 0; m <= mm + 1e-6 && m / st <= 12; m += st) {
          var xm = x0 + m * pmm; o += '<line class="sk" x1="' + xm.toFixed(1) + '" y1="72" x2="' + xm.toFixed(1) + '" y2="86"/>';
          if (st * pmm >= 22) o += '<text class="lg" x="' + xm.toFixed(1) + '" y="98" text-anchor="middle">' + (st >= 1000 ? f(m / 1000) + ' m' : f(m)) + '</text>';
        }
        o += '<line class="sk" x1="' + x0 + '" y1="72" x2="' + (x0 + tin * k).toFixed(1) + '" y2="72"/>';
        return '<svg viewBox="0 0 320 150" role="img" aria-label="Length of ' + f(r.vals.mm, 1) + ' millimetres on a feet scale and a metric scale">' + o +
          '<text class="b" x="160" y="20" text-anchor="middle">' + r.stats[2][1] + ' = ' + f(r.vals.mm, 1) + ' mm</text>' +
          '<text class="lg" x="160" y="140" text-anchor="middle">feet above the bar, ' + (st >= 1000 ? 'metres' : 'millimetres') + ' below</text></svg>';
      },
      chk: [['mm', 'Length', 'mm'], ['inch', 'Total inches', 'in']]
    },
    scan: (function () {
      /* plan of the scanner and the surface, and a patch of the surface with the point grid and the feature */
      function grid(D, a, s, ss, feat) {
        var ar = a * PI / 180, o = '', sx = 22, sy = 84, hx = 112, hy = 84, wl = 44, wx = Math.sin(ar), wy = Math.cos(ar);
        o += '<rect class="sf sk" x="' + (sx - 7) + '" y="' + (sy - 7) + '" width="14" height="14" rx="3"/>';
        o += '<line class="sk" x1="' + (hx - wl * wx).toFixed(1) + '" y1="' + (hy - wl * wy).toFixed(1) + '" x2="' + (hx + wl * wx).toFixed(1) + '" y2="' + (hy + wl * wy).toFixed(1) + '"/>';
        [-1, -0.5, 0, 0.5, 1].forEach(function (q) { o += '<line class="dsh" x1="' + sx + '" y1="' + sy + '" x2="' + (hx + q * wl * wx).toFixed(1) + '" y2="' + (hy + q * wl * wy).toFixed(1) + '"/>'; });
        o += '<text class="lg" x="8" y="' + (sy + 28) + '">D ' + f(D, 1) + ' m</text>';
        o += '<text class="lg" x="' + (hx + 6) + '" y="' + (hy + 56) + '" text-anchor="middle">α ' + f(a, 0) + '°</text>';
        var X0 = 178, Y0 = 26, W = 128, H = 110, k = 70 / Math.max(feat, 2 * ss, 2 * s, 1e-6), fw = feat * k;
        o += '<rect class="sk" x="' + X0 + '" y="' + Y0 + '" width="' + W + '" height="' + H + '"/>';
        o += '<rect class="ar" x="' + (X0 + (W - fw) / 2).toFixed(1) + '" y="' + (Y0 + (H - fw) / 2).toFixed(1) + '" width="' + Math.max(fw, 1).toFixed(1) + '" height="' + Math.max(fw, 1).toFixed(1) + '"/>';
        var dx = ss * k, dy = s * k;
        if (dx >= 4 && dy >= 4) {
          for (var x = X0 + dx / 2; x < X0 + W; x += dx) for (var y = Y0 + dy / 2; y < Y0 + H; y += dy) o += '<circle class="sf sk" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.6"/>';
        } else o += '<text class="lg" x="' + (X0 + W / 2) + '" y="' + (Y0 + H + 12) + '" text-anchor="middle">points too dense to draw</text>';
        return o;
      }
      function wrap(body, label, line) {
        return '<svg viewBox="0 0 320 190" role="img" aria-label="' + label + '">' + body +
          '<text class="b" x="160" y="166" text-anchor="middle">' + line + '</text>' +
          '<text class="lg" x="160" y="184" text-anchor="middle">plan left; right, orange feature and points</text></svg>';
      }
      return {
        lab: 'Check a scan position',
        pre: [['Office floor, 6 mm at 10 m', { s10: 6, D: 10, a: 15, feat: 25 }], ['Plant room, 3 mm at 10 m', { s10: 3, D: 5, a: 30, feat: 10 }],
              ['Quick survey, 12 mm at 10 m', { s10: 12.3, D: 8, a: 10, feat: 30 }], ['Façade from across the road', { s10: 6.3, D: 30, a: 40, feat: 25 }]],
        i: [['s10', 'Point spacing at 10 m (scanner setting)', 'mm', 6.3], ['D', 'Distance to the surface', 'm', 15], ['a', 'Angle off square to the surface', '°', 30], ['feat', 'Smallest feature to model', 'mm', 25]],
        run: function (v) {
          var th = Math.atan(v.s10 / 10000), s = v.D * 1000 * Math.tan(th), ca = Math.cos(v.a * PI / 180), ss = s / ca, den = 1e6 / (s * ss), need = v.feat / 2, Dmax = 10 * need * ca / v.s10, good = ss <= need + 1e-9;
          return {
            main: ['Spacing on the surface', ss, 'mm', 1],
            stats: [['Spacing square on', s, 'mm', 1], ['Points per m²', den, '', 0], ['Spacing you want', need, 'mm', 1], ['Farthest scan position', Dmax, 'm', 1]],
            status: [good, good ? 'Dense enough: ' + f(ss, 1) + ' mm spacing on the surface is within the ' + f(need, 1) + ' mm needed for a ' + f(v.feat) + ' mm feature.' :
                     'Too sparse: ' + f(ss, 1) + ' mm on the surface is over the ' + f(need, 1) + ' mm needed, so move within ' + f(Dmax, 1) + ' m, face the surface more squarely, or use a finer setting.'],
            steps: [
              'Angular step of the setting: θ = arctan(s10 ÷ 10,000 mm) = arctan(' + f(v.s10) + ' ÷ 10,000) = ' + u(th * 180 / PI, '°', 4) + ' (' + f(th * 1000, 3) + ' mrad).',
              'Spacing grows with distance: s = D × tan θ = ' + f(v.D * 1000) + ' mm × tan ' + f(th * 180 / PI, 4) + '° = ' + u(s, 'mm', 1) + ', the same as s10 × D ÷ 10 = ' + f(v.s10 * v.D / 10, 1) + ' mm.',
              'At an angle the points stretch along the surface: s ÷ cos α = ' + f(s, 1) + ' ÷ ' + f(ca, 3) + ' = ' + u(ss, 'mm', 1) + '.',
              'Density ≈ 1,000,000 ÷ (' + f(s, 1) + ' × ' + f(ss, 1) + ') = ' + u(den, 'points per m²', 0) + '.',
              'Rule of thumb: at least two points across the smallest feature, so spacing ≤ ' + f(v.feat) + ' ÷ 2 = ' + u(need, 'mm', 1) + ' ' + ok(good),
              'Farthest position for that: D = 10 × ' + f(need, 1) + ' × ' + f(ca, 3) + ' ÷ ' + f(v.s10) + ' = ' + u(Dmax, 'm', 1) + '.'
            ],
            bim: ['Link the registered scan to Revit as a <code>Point Cloud</code> (RCP or RCS from ReCap) by shared coordinates, so model and scan line up.',
                  'Record the accuracy you modelled to on each element in a shared parameter, so users know how far to trust it.'],
            vals: { s: s, ss: ss, Dmax: Dmax }
          };
        },
        svg: function (v, r) {
          return wrap(grid(v.D, v.a, r.vals.s, r.vals.ss, v.feat), 'Scanner ' + f(v.D) + ' metres from a surface at ' + f(v.a) + ' degrees, point spacing ' + f(r.vals.ss, 1) + ' millimetres',
                      f(r.vals.ss, 1) + ' mm spacing across a ' + f(v.feat) + ' mm feature');
        },
        chk: [['ss', 'Spacing on the surface', 'mm'], ['s', 'Spacing square on', 'mm'], ['Dmax', 'Farthest scan position', 'm']],
        alt: {
          label: 'Find the setting needed',
          pre: [['Façade, 40 mm features', { feat: 40, D: 25, a: 20, fine: 3 }], ['Plant room pipework', { feat: 15, D: 6, a: 30, fine: 3 }],
                ['Ceiling void at a steep angle', { feat: 10, D: 12, a: 60, fine: 3 }]],
          i: [['feat', 'Smallest feature to model', 'mm', 25], ['D', 'Distance to the surface', 'm', 15], ['a', 'Angle off square to the surface', '°', 30],
              ['fine', 'Finest setting your scanner offers (at 10 m)', 'mm', 3]],
          run: function (v) {
            var need = v.feat / 2, ca = Math.cos(v.a * PI / 180), s = need * ca, s10 = s * 10 / v.D, th = Math.atan(s10 / 10000), pts = 2 * PI / th, good = s10 >= v.fine - 1e-9;
            var Dmax = 10 * need * ca / v.fine;
            return {
              main: ['Setting needed', s10, 'mm at 10 m', 1],
              stats: [['Angular step', th * 180 / PI, '°', 4], ['Points per 360° line', pts, '', 0], ['Spacing square on', s, 'mm', 1], ['Farthest at your finest', Dmax, 'm', 1]],
              status: [good, good ? 'Any setting of ' + f(s10, 1) + ' mm at 10 m or finer will do, and your scanner reaches ' + f(v.fine) + ' mm.' :
                       'Your finest setting, ' + f(v.fine) + ' mm at 10 m, is coarser than the ' + f(s10, 1) + ' mm needed, so scan from within ' + f(Dmax, 1) + ' m or face the surface more squarely.'],
              steps: [
                'Spacing needed on the surface: two points across the feature, ' + f(v.feat) + ' ÷ 2 = ' + u(need, 'mm', 1) + '.',
                'Square-on spacing that gives it at ' + f(v.a) + '°: s = ' + f(need, 1) + ' × cos ' + f(v.a) + '° = ' + f(need, 1) + ' × ' + f(ca, 3) + ' = ' + u(s, 'mm', 2) + '.',
                'Setting quoted at 10 m: s10 = s × 10 ÷ D = ' + f(s, 2) + ' × 10 ÷ ' + f(v.D) + ' = ' + u(s10, 'mm', 2) + '.',
                'Angular step: θ = arctan(s10 ÷ 10,000) = ' + u(th * 180 / PI, '°', 4) + '; points in one full turn = 360 ÷ ' + f(th * 180 / PI, 4) + ' = ' + u(pts, '', 0) + '.',
                'Your finest setting ' + f(v.fine) + ' mm ' + (good ? '≤ ' : '> ') + f(s10, 2) + ' mm ' + ok(good) + ' At that setting the farthest position is 10 × ' + f(need, 1) + ' × ' + f(ca, 3) + ' ÷ ' + f(v.fine) + ' = ' + u(Dmax, 'm', 1) + '.'
              ],
              bim: ['Write the setting, the distance and the target spacing into the scan plan, so the survey can be checked against what the model needs.',
                    'Model only to what the scan can show: record the accuracy reached on each element in a shared parameter.'],
              vals: { s10: s10, s: s, Dmax: Dmax }
            };
          },
          svg: function (v, r) {
            var need = v.feat / 2;
            return wrap(grid(v.D, v.a, r.vals.s, need, v.feat), 'Scanner ' + f(v.D) + ' metres from a surface at ' + f(v.a) + ' degrees, setting ' + f(r.vals.s10, 1) + ' millimetres at 10 metres',
                        f(r.vals.s10, 1) + ' mm at 10 m gives ' + f(need, 1) + ' mm on the surface');
          },
          chk: [['s10', 'Setting needed at 10 m', 'mm'], ['s', 'Spacing square on', 'mm'], ['Dmax', 'Farthest position at the finest setting', 'm']]
        }
      };
    })()
  });
  /* fm calculators */
  Object.assign(T, {
    mtbf: (function () {
      /* Three mean cycles (up time, then repair), and downtime a year against what the target allows. */
      function tl(M, R, tgt, head) {
        var cyc = M + R, dw = Math.min(Math.max(100 * R / cyc, 3), 60), h = '';
        for (var k = 0; k < 3; k++) {
          var x = 10 + 100 * k;
          h += '<rect class="sf sk" x="' + x + '" y="30" width="' + (100 - dw).toFixed(1) + '" height="24"/>' +
               '<rect class="ar" x="' + (x + 100 - dw).toFixed(1) + '" y="30" width="' + dw.toFixed(1) + '" height="24"/>';
        }
        var A = M / cyc, dn = 8760 * (1 - A), al = 8760 * (1 - tgt / 100), s = 300 / Math.max(dn, al, 1e-9);
        return '<svg viewBox="0 0 320 196" role="img" aria-label="Up and down time over three mean cycles, and downtime a year against the target">' +
          '<text class="b" x="160" y="18" text-anchor="middle">' + head + '</text>' + h +
          '<text x="10" y="70">up ' + f(M, 0) + ' h, then repair ' + f(R, 1) + ' h, repeated</text>' +
          '<text class="b" x="10" y="98">Downtime a year at this A: ' + f(dn, 0) + ' h</text>' +
          '<rect class="ar" x="10" y="104" width="' + Math.max(dn * s, 1).toFixed(1) + '" height="16"/>' +
          '<text x="10" y="142">Allowed at the ' + f(tgt) + '% target: ' + f(al, 0) + ' h</text>' +
          '<rect class="dsh" x="10" y="148" width="' + Math.max(al * s, 1).toFixed(1) + '" height="16"/>' +
          '<text class="lg" x="160" y="190" text-anchor="middle">grey up, orange repair, dashed allowed</text></svg>';
      }
      return {
        lab: 'From the failure log',
        pre: [['Chilled water pump', { run: 8400, nf: 3, rep: 18, tgt: 99 }], ['Office AHU, day use', { run: 3000, nf: 2, rep: 10, tgt: 99 }],
              ['Hospital chiller', { run: 8760, nf: 2, rep: 30, tgt: 99.5 }], ['Lift misses its target', { run: 5840, nf: 12, rep: 48, tgt: 99.5 }]],
        i: [['run', 'Operating hours in the period', 'h', 8400], ['nf', 'Failures in the period', '', 4],
            ['rep', 'Total repair time', 'h', 36], ['tgt', 'Target availability', '%', 99]],
        run: function (v) {
          if (v.run <= 0 || v.rep < 0 || v.nf < 0 || v.tgt <= 0 || v.tgt >= 100) return null;
          if (v.nf < 1) return {
            main: ['MTBF', 'No failures', ''], stats: [],
            status: [true, 'No failures in the period, so MTBF and MTTR cannot be worked out yet. Availability for the period was 100%.'],
            steps: ['MTBF = operating hours ÷ failures needs at least one failure. Keep logging: one failure in ' + f(v.run) + ' h would give MTBF = ' + u(v.run, 'h', 0) + '.'],
            bim: ['Log every breakdown as a work order with start and finish times, so MTBF and MTTR come from the CMMS history.'],
            vals: { M: NaN, R: NaN, A: 100 }
          };
          var M = v.run / v.nf, R = v.rep / v.nf, A = 100 * M / (M + R), need = R * v.tgt / (100 - v.tgt), cA = A >= v.tgt - 1e-9;
          var down = 8760 * (1 - A / 100);
          return {
            main: ['Availability', A, '%', 2],
            stats: [['MTBF', M, 'h', 0], ['MTTR', R, 'h', 1], ['MTBF needed for target', need, 'h', 0], ['Downtime a year', down, 'h at this A', 0]],
            status: [cA, cA ? 'Meets the ' + f(v.tgt) + '% target: ' + f(A, 2) + '% with MTBF ' + f(M, 0) + ' h and MTTR ' + f(R, 1) + ' h.' :
                     'Below the ' + f(v.tgt) + '% target at ' + f(A, 2) + '%. Cut repair time (spares, skills, access) or failures (root cause analysis, PPM).'],
            steps: [
              'MTBF = operating hours ÷ failures = ' + f(v.run) + ' ÷ ' + f(v.nf) + ' = ' + u(M, 'h', 0) + '. Count only the hours the asset was meant to run.',
              'MTTR = repair hours ÷ repairs = ' + f(v.rep) + ' ÷ ' + f(v.nf) + ' = ' + u(R, 'h', 1) + '. Each failure is taken as one repair.',
              'Availability A = MTBF ÷ (MTBF + MTTR) = ' + f(M, 0) + ' ÷ (' + f(M, 0) + ' + ' + f(R, 1) + ') = ' + u(A, '%', 2) + '. Target ' + f(v.tgt) + '% ' + ok(cA),
              'To meet the target at this MTTR: MTBF ≥ MTTR × target ÷ (100 − target) = ' + f(R, 1) + ' × ' + f(v.tgt) + ' ÷ ' + f(100 - v.tgt, 2) + ' = ' + u(need, 'h', 0) + '.',
              'Or, at this MTBF: MTTR ≤ MTBF × (100 − target) ÷ target = ' + f(M, 0) + ' × ' + f(100 - v.tgt, 2) + ' ÷ ' + f(v.tgt) + ' = ' + u(M * (100 - v.tgt) / v.tgt, 'h', 1) + '. The Target availability mode works this out on its own.',
              'Over a full year of 8,760 h this availability leaves (1 − A) × 8,760 = ' + u(down, 'h', 0) + ' of downtime.',
              'This is inherent availability: it counts repair time only. Waiting for parts, permits or a vendor adds downtime, so the availability users see is lower.'
            ],
            bim: ['Link each CMMS asset to its model element through the COBie <code>Component</code> name or tag, so failures and repairs build up against the right pump or AHU.',
                  'Log every breakdown as a work order with start and finish times. MTBF and MTTR then come from the CMMS history, not from memory.'],
            vals: { M: M, R: R, A: A }
          };
        },
        svg: function (v, r) {
          if (!isFinite(r.vals.M)) return '';
          return tl(r.vals.M, r.vals.R, v.tgt, 'Availability ' + f(r.vals.A, 2) + '% against ' + f(v.tgt) + '%');
        },
        chk: [['M', 'MTBF', 'h'], ['R', 'MTTR', 'h'], ['A', 'Availability', '%']],
        alt: {
          label: 'Target availability',
          pre: [['Chiller, 99%', { M: 2000, tgt: 99, R: 12 }], ['Fire pump, 99.9%', { M: 4000, tgt: 99.9, R: 3 }],
                ['UPS module, 99.99%', { M: 20000, tgt: 99.99, R: 1.5 }], ['Lift too slow to fix', { M: 700, tgt: 99.5, R: 4 }]],
          i: [['M', 'MTBF of the asset', 'h', 2100], ['tgt', 'Target availability', '%', 99.5], ['R', 'MTTR you achieve now', 'h', 9]],
          run: function (v) {
            if (v.M <= 0 || v.R < 0 || v.tgt <= 0 || v.tgt >= 100) return null;
            var a = v.tgt / 100, Rmax = v.M * (1 - a) / a, A = 100 * v.M / (v.M + v.R), c = v.R <= Rmax + 1e-9;
            var al = 8760 * (1 - a), mg = Rmax - v.R;
            return {
              main: ['Longest MTTR allowed', Rmax, 'h', 1],
              stats: [['Availability now', A, '%', 3], ['Margin on MTTR', mg, 'h', 1], ['Downtime allowed a year', al, 'h', 0], ['Failures a year, if run all year', 8760 / v.M, '', 1]],
              status: [c, c ? 'Your MTTR of ' + f(v.R, 1) + ' h is within the ' + f(Rmax, 1) + ' h allowed, so ' + f(A, 3) + '% meets the ' + f(v.tgt) + '% target.' :
                       'Your MTTR of ' + f(v.R, 1) + ' h is over the ' + f(Rmax, 1) + ' h allowed, so ' + f(A, 3) + '% misses the ' + f(v.tgt) + '% target. Stock spares and train for faster repair, or raise MTBF.'],
              steps: [
                'Target as a fraction: A = ' + f(v.tgt) + ' ÷ 100 = ' + f(a, 4) + '.',
                'From A = MTBF ÷ (MTBF + MTTR), solve for MTTR: MTTR = MTBF × (1 − A) ÷ A.',
                'MTTR allowed = ' + f(v.M) + ' × (1 − ' + f(a, 4) + ') ÷ ' + f(a, 4) + ' = ' + f(v.M) + ' × ' + f(1 - a, 4) + ' ÷ ' + f(a, 4) + ' = ' + u(Rmax, 'h', 2) + '.',
                'Availability now = ' + f(v.M) + ' ÷ (' + f(v.M) + ' + ' + f(v.R, 1) + ') = ' + u(A, '%', 3) + '. Your MTTR ' + f(v.R, 1) + ' h against ' + f(Rmax, 2) + ' h allowed ' + ok(c),
                'Downtime the target allows in a year of 8,760 h = (1 − ' + f(a, 4) + ') × 8,760 = ' + u(al, 'h', 1) + '.',
                'If the asset runs all year it fails about 8,760 ÷ ' + f(v.M) + ' = ' + u(8760 / v.M, 'times', 1) + ' a year, each needing repair within ' + f(Rmax, 1) + ' h.',
                'MTTR here is time to repair only. If spares, permits or a vendor visit add waiting time, count it too, or the availability users see will miss the target.'
              ],
              bim: ['Revit has no built-in MTTR parameter. If the asset information requirements ask for it, add a shared type parameter (for example <code>MTTR_Target</code>, in hours) and set ' + f(Rmax, 1) + ' h on this asset type.',
                    'List the critical spares that make this MTTR possible in the COBie <code>Spare</code> sheet against the asset type, so the CMMS holds them from handover.'],
              vals: { Rmax: Rmax, A: A, al: al }
            };
          },
          svg: function (v, r) { return tl(v.M, v.R, v.tgt, 'MTTR ' + f(v.R, 1) + ' h, allowed ' + f(r.vals.Rmax, 1) + ' h'); },
          chk: [['Rmax', 'Longest MTTR allowed', 'h'], ['A', 'Availability now', '%'], ['al', 'Downtime allowed a year', 'h']]
        }
      };
    })(),
    ppm: {
      lab: 'Size the PPM team',
      pre: [['Office tower', { ahu: 4, tahu: 360, vahu: 4, fcu: 120, tfcu: 20, vfcu: 12, pump: 8, tpump: 60, vpump: 4, dg: 2, tdg: 240, vdg: 12, oth: 3000, prod: 1800 }],
            ['Hospital wing', { ahu: 6, tahu: 300, vahu: 12, fcu: 60, tfcu: 20, vfcu: 12, pump: 10, tpump: 60, vpump: 12, dg: 2, tdg: 240, vdg: 12, oth: 6000, prod: 1800 }],
            ['Shopping mall', { ahu: 20, tahu: 360, vahu: 4, fcu: 30, tfcu: 20, vfcu: 12, pump: 16, tpump: 60, vpump: 4, dg: 3, tdg: 240, vdg: 12, oth: 9000, prod: 1800 }]],
      i: [['ahu', 'AHUs', '', 2], ['tahu', 'AHU service time', 'min', 360], ['vahu', 'AHU visits per year', '', 4],
          ['fcu', 'Fan coil units', '', 40], ['tfcu', 'FCU filter clean time', 'min', 20], ['vfcu', 'FCU visits per year', '', 12],
          ['pump', 'Pumps', '', 6], ['tpump', 'Pump service time', 'min', 60], ['vpump', 'Pump visits per year', '', 4],
          ['dg', 'DG sets', '', 1], ['tdg', 'DG set service time', 'min', 240], ['vdg', 'DG set visits per year', '', 12],
          ['oth', 'Other PPM from the full schedule', 'h/yr', 5120], ['prod', 'Productive hours per technician', 'h/yr', 1800]],
      run: function (v) {
        if (v.prod <= 0) return null;
        var rows = [['AHUs', v.ahu, v.tahu, v.vahu], ['Fan coil units', v.fcu, v.tfcu, v.vfcu], ['Pumps', v.pump, v.tpump, v.vpump], ['DG sets', v.dg, v.tdg, v.vdg]];
        var hrs = rows.map(function (r) { return r[1] * r[2] * r[3] / 60; });
        var listed = hrs.reduce(function (a, b) { return a + b; }, 0), tot = listed + v.oth, ex = tot / v.prod, nt = Math.ceil(ex - 1e-9);
        var spare = nt * v.prod - tot, tight = nt > 0 && spare < 1e-6;
        return {
          main: ['Technicians for PPM', nt, nt === 1 ? 'technician' : 'technicians', 0],
          stats: [['Total PPM', tot, 'h/yr', 0], ['Listed assets', listed, 'h/yr', 0], ['Before rounding', ex, 'technicians', 2], ['Spare capacity', spare, 'h/yr', 0]],
          status: tight ? ['warn', f(nt, 0) + ' technician' + (nt === 1 ? '' : 's') + ' exactly fill ' + f(tot, 0) + ' h of PPM, with no hours left for breakdowns. Check reactive work, statutory tests and shift cover before you fix the team.'] :
            [true, f(nt, 0) + ' technician' + (nt === 1 ? '' : 's') + ' for planned work alone, with ' + f(spare, 0) + ' h a year left for breakdowns. Statutory tests by vendors, shift cover and reactive work are extra.'],
          steps: rows.map(function (r, k) {
            return r[0] + ': ' + f(r[1]) + ' × ' + f(r[2]) + ' min × ' + f(r[3]) + ' visits = ' + f(r[1] * r[2] * r[3], 0) + ' min = ' + u(hrs[k], 'h/yr', 1) + '.';
          }).concat([
            'Total PPM = Σ (task time × assets × visits) = ' + hrs.map(function (h) { return f(h, 1); }).join(' + ') + ' + ' + f(v.oth) + ' other = ' + u(tot, 'h/yr', 0) + '.',
            'Technicians = total PPM ÷ productive hours = ' + f(tot, 0) + ' ÷ ' + f(v.prod) + ' = ' + f(ex, 2) + ', rounded up to ' + u(nt, '', 0) + ' (people come whole).',
            'Spare capacity = ' + f(nt, 0) + ' × ' + f(v.prod) + ' − ' + f(tot, 0) + ' = ' + u(spare, 'h/yr', 0) + '. This is all the team has left for breakdowns and small works ' + (tight ? '<span class="tk wn">Check</span>' : '<span class="tk ok">OK</span>'),
            'Productive hours are what is left of the paid year after leave, holidays, training and travel. The card example is 2,400 h gross × 0.75 = 1,800 h; use your own figure.'
          ]),
          bim: ['Count assets from a Revit schedule of <code>Mechanical Equipment</code> grouped by <code>Family and Type</code>, and check the count against the asset register before you size the team.',
                'COBie <code>Job</code> rows hold each task with its <code>Frequency</code> and <code>Duration</code> per asset type; the CMMS turns them into recurring work orders for every component.'],
          vals: { tot: tot, ex: ex, nt: nt, listed: listed, spare: spare, h0: hrs[0], h1: hrs[1], h2: hrs[2], h3: hrs[3] }
        };
      },
      svg: function (v, r) {
        var V = r.vals, rows = [['AHUs', V.h0], ['Fan coil units', V.h1], ['Pumps', V.h2], ['DG sets', V.h3], ['Other PPM', v.oth]];
        var mx = Math.max.apply(null, rows.map(function (x) { return Math.max(x[1], 0); }).concat([1e-9])), h = '';
        rows.forEach(function (x, k) {
          var y = 26 + 20 * k, w = Math.max(150 * Math.max(x[1], 0) / mx, 1);
          h += '<text x="10" y="' + (y + 11) + '">' + x[0] + '</text><rect class="sf sk" x="104" y="' + y + '" width="' + w.toFixed(1) + '" height="14"/>' +
               '<text x="' + (108 + w).toFixed(1) + '" y="' + (y + 11) + '">' + f(x[1], 0) + ' h</text>';
        });
        var cap = Math.max(V.nt * v.prod, V.tot, 1e-9), s = 300 / cap, tw = Math.max(V.tot * s, 1), team = '';
        if (V.nt >= 1 && V.nt <= 20) for (var k = 0; k < V.nt; k++) team += '<rect class="dsh" x="' + (10 + k * v.prod * s).toFixed(1) + '" y="148" width="' + Math.max(v.prod * s, 1).toFixed(1) + '" height="20"/>';
        else team = '<rect class="dsh" x="10" y="148" width="300" height="20"/>';
        return '<svg viewBox="0 0 320 200" role="img" aria-label="PPM hours by asset type and the team capacity">' +
          '<text class="b" x="10" y="16">PPM hours a year by task</text>' + h +
          '<text class="b" x="10" y="140">' + f(V.tot, 0) + ' h in ' + f(V.nt, 0) + ' × ' + f(v.prod) + ' h of team time</text>' +
          team + '<rect class="ar" x="10" y="152" width="' + tw.toFixed(1) + '" height="12"/>' +
          '<text class="lg" x="160" y="192" text-anchor="middle">orange PPM, dashed one technician-year</text></svg>';
      },
      chk: [['tot', 'Total PPM hours', 'h/yr'], ['ex', 'Technicians before rounding', ''], ['listed', 'Listed asset hours', 'h/yr']]
    },
    lcc: (function () {
      function af(rp, n) { var r = rp / 100; return Math.abs(r) < 1e-12 ? n : (1 - Math.pow(1 + r, -n)) / r; }
      function afStep(rp, n, AF) {
        return Math.abs(rp) < 1e-12 ? 'At r = 0 nothing is discounted, so AF = n = ' + u(AF, '', 2) + '.' :
          'Annuity factor: AF = (1 − (1 + r)<sup>−n</sup>) ÷ r = (1 − ' + f(1 + rp / 100, 4) + '<sup>−' + f(n) + '</sup>) ÷ ' + f(rp / 100, 4) + ' = (1 − ' + f(Math.pow(1 + rp / 100, -n), 4) + ') ÷ ' + f(rp / 100, 4) + ' = ' + u(AF, '', 4) + '.';
      }
      return {
        lab: 'Cost one option',
        pre: [['Chiller plant, 20 years', { cap: 150, run: 32, n: 20, r: 6 }], ['LED retrofit, 10 years', { cap: 12, run: 3, n: 10, r: 6 }],
              ['Passenger lift, 25 years', { cap: 45, run: 2.5, n: 25, r: 6 }]],
        i: [['cap', 'Capital cost', '₹ lakh', 100], ['run', 'Running cost per year', '₹ lakh/yr', 10],
            ['n', 'Study period, n', 'years', 20], ['r', 'Real discount rate, r', '%', 6]],
        run: function (v) {
          if (v.n <= 0 || v.r <= -100) return null;
          var AF = af(v.r, v.n), PV = v.run * AF, L = v.cap + PV, raw = v.run * v.n, rl = Math.max(v.r - 2, -99);
          var lo = v.cap + v.run * af(rl, v.n), hi = v.cap + v.run * af(v.r + 2, v.n), sh = Math.abs(L) > 1e-12 ? 100 * PV / L : 0;
          return {
            main: ['Life-cycle cost', L, '₹ lakh, present value', 1],
            stats: [['Annuity factor', AF, '', 2], ['PV of running cost', PV, '₹ lakh', 1], ['Running share', sh, '% of LCC', 0], ['Undiscounted total', v.cap + raw, '₹ lakh', 1]],
            status: [true, 'Life-cycle cost ' + f(L, 1) + ' lakh over ' + f(v.n) + ' years at ' + f(v.r) + '%, of which running cost is ' + f(sh, 0) + '%. Compare options on the same period and rate.'],
            steps: [
              'Rate as a decimal: r = ' + f(v.r) + ' ÷ 100 = ' + f(v.r / 100, 4) + '.',
              afStep(v.r, v.n, AF),
              'Present value of running cost = annual cost × AF = ' + f(v.run) + ' × ' + f(AF, 4) + ' = ' + u(PV, '₹ lakh', 1) + '.',
              'Life-cycle cost = capital + PV of running cost = ' + f(v.cap) + ' + ' + f(PV, 1) + ' = ' + u(L, '₹ lakh', 1) + '.',
              'Without discounting the running cost would be ' + f(v.run) + ' × ' + f(v.n) + ' = ' + f(raw, 1) + ' lakh. Discounting brings it to ' + f(PV, 1) + ' lakh, because money spent later is worth less today.',
              'Sensitivity: at r = ' + f(rl) + '% the LCC is ' + u(lo, '₹ lakh', 1) + '; at r = ' + f(v.r + 2) + '% it is ' + u(hi, '₹ lakh', 1) + '. If two options swap places across this range, the choice depends on the rate.'
            ],
            bim: ['COBie <code>Type</code> rows carry <code>ReplacementCost</code> and <code>ExpectedLife</code>, so the life-cycle model can read cost and life for each asset type from the handover data.',
                  'Keep each option as a separate design option or type, with capital cost in the type parameter <code>Cost</code> and running cost in a shared type parameter, so the comparison is traceable to the model.'],
            vals: { AF: AF, PV: PV, L: L, raw: raw }
          };
        },
        svg: function (v, r) {
          var V = r.vals, cap = Math.max(v.cap, 0), pv = Math.max(V.PV, 0), raw = Math.max(V.raw, 0), s = 300 / Math.max(cap + pv, cap + raw, 1e-9);
          function bar(y, b, cls) {
            return '<rect class="sf sk" x="10" y="' + y + '" width="' + Math.max(cap * s, 1).toFixed(1) + '" height="24"/>' +
                   '<rect class="' + cls + '" x="' + (10 + cap * s).toFixed(1) + '" y="' + y + '" width="' + Math.max(b * s, 1).toFixed(1) + '" height="24"/>';
          }
          return '<svg viewBox="0 0 320 180" role="img" aria-label="Life-cycle cost as capital plus running cost, at present value and undiscounted">' +
            '<text class="b" x="10" y="20">Present value: ' + f(V.L, 1) + ' lakh</text>' + bar(28, pv, 'ar') +
            '<text x="10" y="78">Undiscounted: ' + f(v.cap + V.raw, 1) + ' lakh</text>' + bar(86, raw, 'dsh') +
            '<text x="10" y="134">Capital ' + f(v.cap, 1) + ' + ' + f(v.run) + ' a year × ' + f(v.n) + ' years</text>' +
            '<text class="lg" x="160" y="172" text-anchor="middle">grey capital, orange or dashed running cost</text></svg>';
        },
        chk: [['AF', 'Annuity factor', ''], ['PV', 'PV of running cost', '₹ lakh'], ['L', 'Life-cycle cost', '₹ lakh']],
        alt: {
          label: 'Compare two options',
          pre: [['Standard or efficient chiller', { capA: 120, runA: 40, capB: 150, runB: 32, n: 20, r: 6 }], ['Old lamps or LED retrofit', { capA: 0, runA: 6, capB: 12, runB: 3, n: 10, r: 6 }],
                ['Close call, the rate decides', { capA: 50, runA: 6, capB: 59, runB: 5, n: 15, r: 6 }]],
          i: [['capA', 'Option A capital cost', '₹ lakh', 100], ['runA', 'Option A running cost', '₹ lakh/yr', 10],
              ['capB', 'Option B capital cost', '₹ lakh', 125], ['runB', 'Option B running cost', '₹ lakh/yr', 7],
              ['n', 'Study period, n', 'years', 20], ['r', 'Real discount rate, r', '%', 6]],
          run: function (v) {
            if (v.n <= 0 || v.r <= -100) return null;
            var AF = af(v.r, v.n), LA = v.capA + v.runA * AF, LB = v.capB + v.runB * AF, d = LB - LA;
            var win = Math.abs(d) < 1e-9 ? '' : d < 0 ? 'B' : 'A';
            var rl = Math.max(v.r - 2, -99), rh = v.r + 2;
            function dd(rp) { var a = af(rp, v.n); return (v.capB + v.runB * a) - (v.capA + v.runA * a); }
            var dl = dd(rl), dh = dd(rh), swap = !!win && (Math.sign(dl) !== Math.sign(d) || Math.sign(dh) !== Math.sign(d));
            /* discounted payback of the option with more capital, from its yearly running saving */
            var hiB = v.capB >= v.capA, P = hiB ? 'B' : 'A', dc = Math.abs(v.capB - v.capA), sv = hiB ? v.runA - v.runB : v.runB - v.runA, rr = v.r / 100, pb = NaN, pbt;
            if (dc < 1e-12) pbt = 'Both options cost the same to build, so the one with the lower running cost wins from the first year.';
            else if (sv <= 0) pbt = 'Option ' + P + ' costs ' + f(dc, 1) + ' lakh more to build and saves nothing a year, so it never pays back.';
            else if (Math.abs(rr) < 1e-12) { pb = dc / sv; pbt = 'Payback of option ' + P + ' at r = 0: extra capital ÷ yearly saving = ' + f(dc, 1) + ' ÷ ' + f(sv, 2) + ' = ' + u(pb, 'years', 1) + '.'; }
            else if (dc * rr / sv < 1) {
              pb = -Math.log(1 - dc * rr / sv) / Math.log(1 + rr);
              pbt = 'Discounted payback of option ' + P + ': extra capital ' + f(dc, 1) + ' lakh, saving ' + f(sv, 2) + ' lakh/yr. Solve saving × AF(k) = extra capital: k = −ln(1 − ' + f(dc, 1) + ' × ' + f(rr, 4) + ' ÷ ' + f(sv, 2) + ') ÷ ln(' + f(1 + rr, 4) + ') = ' + u(pb, 'years', 1) + (pb <= v.n ? ', inside the ' + f(v.n) + '-year study period.' : ', longer than the ' + f(v.n) + '-year study period.');
            } else pbt = 'Option ' + P + ' saves ' + f(sv, 2) + ' lakh/yr, but at ' + f(v.r) + '% the discounted savings never reach the extra ' + f(dc, 1) + ' lakh of capital.';
            return {
              main: ['Lower life-cycle cost', win ? 'Option ' + win : 'Equal', win ? 'by ₹ ' + f(Math.abs(d), 1) + ' lakh' : ''],
              stats: [['LCC option A', LA, '₹ lakh', 1], ['LCC option B', LB, '₹ lakh', 1], ['Difference, B − A', d, '₹ lakh', 1], ['Discounted payback', isFinite(pb) ? f(pb, 1) : 'none', isFinite(pb) ? 'years' : '']],
              status: [win && !swap ? true : 'warn', !win ? 'The two options have the same life-cycle cost at ' + f(v.r) + '%. Decide on other grounds.' :
                swap ? 'Option ' + win + ' is lower by ' + f(Math.abs(d), 1) + ' lakh at ' + f(v.r) + '%, but the order swaps between ' + f(rl) + '% and ' + f(rh) + '%. Check the rate with the finance team.' :
                'Option ' + win + ' is lower by ' + f(Math.abs(d), 1) + ' lakh over ' + f(v.n) + ' years, and stays lower from ' + f(rl) + '% to ' + f(rh) + '%.'],
              steps: [
                afStep(v.r, v.n, AF) + ' Both options use the same period and rate.',
                'LCC A = capital + running × AF = ' + f(v.capA) + ' + ' + f(v.runA) + ' × ' + f(AF, 4) + ' = ' + u(LA, '₹ lakh', 1) + '.',
                'LCC B = ' + f(v.capB) + ' + ' + f(v.runB) + ' × ' + f(AF, 4) + ' = ' + u(LB, '₹ lakh', 1) + '.',
                'Difference B − A = ' + f(LB, 1) + ' − ' + f(LA, 1) + ' = ' + u(d, '₹ lakh', 1) + (win ? '. Option ' + win + ' costs less over its life.' : '.'),
                pbt,
                'Sensitivity: B − A is ' + u(dl, '₹ lakh', 1) + ' at ' + f(rl) + '% and ' + u(dh, '₹ lakh', 1) + ' at ' + f(rh) + '% ' + (swap ? '<span class="tk wn">Check</span> The order changes, so the choice rests on the rate.' : win ? '<span class="tk ok">OK</span> Same order across the range.' : ''),
                'Running cost here is energy, maintenance and other yearly costs in today\'s money. A replacement inside the period, or a residual value at the end, needs its own present value.'
              ],
              bim: ['Model the two options as Revit design options, or as two types, with capital cost in the type parameter <code>Cost</code> and running cost in a shared type parameter, so each schedule row is one option.',
                    'At handover, carry the chosen type into COBie <code>Type</code> with its <code>ReplacementCost</code> and <code>ExpectedLife</code>.'],
              vals: { AF: AF, LA: LA, LB: LB, d: d }
            };
          },
          svg: function (v, r) {
            var n = v.n, N = 40, pA = [], pB = [], lo = Infinity, hi = -Infinity, k, t, a;
            for (k = 0; k <= N; k++) { t = n * k / N; a = af(v.r, t); pA.push([t, v.capA + v.runA * a]); pB.push([t, v.capB + v.runB * a]); }
            pA.concat(pB).forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
            lo = Math.min(lo, 0); if (hi - lo < 1e-9) hi = lo + 1;
            function X(t) { return 46 + 260 * t / n; } function Y(c) { return 150 - 120 * (c - lo) / (hi - lo); }
            function path(P) { return P.map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' '); }
            var cross = '';
            for (k = 1; k <= N; k++) {
              var d0 = pB[k - 1][1] - pA[k - 1][1], d1 = pB[k][1] - pA[k][1];
              if (d0 !== 0 && d1 !== 0 && (d0 < 0) !== (d1 < 0)) {
                var fr = d0 / (d0 - d1), tx = pA[k - 1][0] + fr * (pA[k][0] - pA[k - 1][0]), cy = pA[k - 1][1] + fr * (pA[k][1] - pA[k - 1][1]);
                cross = '<circle class="ar" cx="' + X(tx).toFixed(1) + '" cy="' + Y(cy).toFixed(1) + '" r="5"/><text x="' + Math.min(X(tx) + 8, 240).toFixed(1) + '" y="' + Math.min(Math.max(Y(cy) + 18, 44), 144).toFixed(1) + '">year ' + f(tx, 1) + '</text>';
                break;
              }
            }
            var eA = Y(pA[N][1]), eB = Y(pB[N][1]), up = pA[N][1] >= pB[N][1];
            return '<svg viewBox="0 0 320 196" role="img" aria-label="Cumulative present value cost of option A and option B over the study period">' +
              '<text class="b" x="10" y="16">Cumulative cost at present value, ₹ lakh</text>' +
              '<line class="sk" x1="46" y1="30" x2="46" y2="150"/><line class="sk" x1="46" y1="150" x2="306" y2="150"/>' +
              '<text x="40" y="34" text-anchor="end">' + f(hi, 0) + '</text><text x="40" y="154" text-anchor="end">' + f(lo, 0) + '</text>' +
              '<text x="46" y="166">0</text><text x="306" y="166" text-anchor="end">' + f(n) + ' years</text>' +
              '<path class="sk" fill="none" d="' + path(pA) + '"/><path class="dsh" fill="none" d="' + path(pB) + '"/>' + cross +
              '<text class="b" x="314" y="' + Math.max(eA + (up ? -4 : 12), 26).toFixed(1) + '" text-anchor="end">A</text>' +
              '<text class="b" x="300" y="' + Math.max(eB + (up ? 12 : -4), 26).toFixed(1) + '" text-anchor="end">B</text>' +
              '<text class="lg" x="160" y="190" text-anchor="middle">solid A, dashed B, orange break-even</text></svg>';
          },
          chk: [['AF', 'Annuity factor', ''], ['LA', 'LCC option A', '₹ lakh'], ['LB', 'LCC option B', '₹ lakh']]
        }
      };
    })(),
    eui: (function () {
      function bars(E, bm, head, foot) {
        var mx = Math.max(E, bm, 1e-9), s = 240 / mx, h = '<text class="b" x="10" y="18">' + head + '</text>' +
          '<text x="10" y="44">This building</text><rect class="ar" x="10" y="50" width="' + Math.max(E * s, 1).toFixed(1) + '" height="22"/>' +
          '<text class="b" x="' + (14 + Math.max(E * s, 1)).toFixed(1) + '" y="66">' + f(E, 0) + '</text>';
        if (bm > 0) {
          h += '<text x="10" y="96">Benchmark or baseline</text><rect class="dsh" x="10" y="102" width="' + Math.max(bm * s, 1).toFixed(1) + '" height="22"/>' +
               '<text x="' + (14 + Math.max(bm * s, 1)).toFixed(1) + '" y="118">' + f(bm, 0) + '</text>' +
               '<line class="sk" x1="' + (10 + bm * s).toFixed(1) + '" y1="44" x2="' + (10 + bm * s).toFixed(1) + '" y2="128"/>';
        } else h += '<text x="10" y="110">No benchmark entered</text>';
        return '<svg viewBox="0 0 320 170" role="img" aria-label="Energy use intensity against the benchmark">' + h +
          '<text x="10" y="148">' + foot + '</text>' +
          '<text class="lg" x="160" y="164" text-anchor="middle">orange this building, dashed benchmark</text></svg>';
      }
      return {
        lab: 'Work out the EUI',
        pre: [['Office, 5-day week', { kwh: 1800000, A: 10000, ef: 0.716, bm: 0 }], ['Hospital, 24 hours', { kwh: 4500000, A: 15000, ef: 0.716, bm: 0 }],
              ['Mall above last year', { kwh: 10000000, A: 40000, ef: 0.716, bm: 230 }]],
        i: [['kwh', 'Annual energy (all meters)', 'kWh/yr', 1980000], ['A', 'Floor area (state gross or carpet)', 'm²', 12000],
            ['ef', 'Grid emission factor (Check CEA)', 'kgCO₂/kWh', 0.716], ['bm', 'Benchmark EUI from the BEE table (0 = none)', 'kWh/m²/yr', 0]],
        run: function (v) {
          if (v.A <= 0 || v.kwh < 0 || v.ef < 0 || v.bm < 0) return null;
          var E = v.kwh / v.A, kg = v.kwh * v.ef, t = kg / 1000, ci = kg / v.A, has = v.bm > 0, d = has ? 100 * (E - v.bm) / v.bm : 0;
          return {
            main: ['EUI', E, 'kWh/m²/yr', 0],
            stats: [['Operational carbon', t, 'tCO₂/yr', 0], ['Carbon intensity', ci, 'kgCO₂/m²/yr', 1], ['Energy per day', v.kwh / 365, 'kWh', 0], ['Against benchmark', has ? (d > 0 ? '+' : '') + f(d, 1) + '%' : 'not set', '']],
            status: [!has || E <= v.bm ? true : 'warn', has ? (E <= v.bm ? 'At or below the benchmark you entered, by ' + f(-d, 1) + '%. Indicative only: compare the same area basis, building type and climate.' : 'Above the benchmark you entered, by ' + f(d, 1) + '%. Indicative only: look at the biggest sub-meters first.') :
              'Enter the BEE star rating band for your building type and climate to place this EUI. Bands are not given here: Check the current BEE table.'],
            steps: [
              'EUI = annual energy ÷ floor area = ' + f(v.kwh) + ' ÷ ' + f(v.A) + ' = ' + u(E, 'kWh/m²/yr', 1) + '. State the area basis with the result.',
              'Carbon = energy × emission factor = ' + f(v.kwh) + ' × ' + f(v.ef, 3) + ' = ' + u(kg, 'kgCO₂', 0) + ' = ' + u(t, 'tCO₂/yr', 0) + '.',
              'Carbon intensity = ' + f(kg, 0) + ' ÷ ' + f(v.A) + ' = ' + u(ci, 'kgCO₂/m²/yr', 1) + '.',
              has ? 'Against your benchmark: (' + f(E, 1) + ' − ' + f(v.bm) + ') ÷ ' + f(v.bm) + ' × 100 = ' + u(d, '%', 1) + '. ' + (E <= v.bm ? '<span class="tk ok">OK</span>' : '<span class="tk wn">Check</span>') : '',
              'The grid factor comes from the CEA CO₂ Baseline Database and covers CO₂ only. 0.716 kgCO₂/kWh is a starting value; Check the latest edition. Diesel from DG sets needs its own factor, added as a separate line.'
            ],
            bim: ['Floor area: use one Revit <code>Area Scheme</code> (for example Gross Building) every year, so the EUI is not changed by a new way of measuring.',
                  'Model each energy meter and sub-meter as an asset with the systems it serves, so the CMMS or BMS can split energy by system and spot the biggest user.'],
            vals: { E: E, t: t, ci: ci }
          };
        },
        svg: function (v, r) { return bars(r.vals.E, v.bm, 'EUI ' + f(r.vals.E, 0) + ' kWh/m²/yr', 'Carbon ' + f(r.vals.t, 0) + ' tCO₂/yr at ' + f(v.ef, 3) + ' kg/kWh'); },
        chk: [['E', 'EUI', 'kWh/m²/yr'], ['t', 'Operational carbon', 'tCO₂/yr'], ['ci', 'Carbon intensity', 'kgCO₂/m²/yr']],
        alt: {
          label: 'Check against a benchmark',
          pre: [['Office, better than last year', { kwh: 1650000, A: 10000, bm: 172, ef: 0.716 }], ['Office, above its target', { kwh: 1500000, A: 8000, bm: 170, ef: 0.716 }],
                ['Hospital, near last year', { kwh: 4500000, A: 15000, bm: 295, ef: 0.716 }]],
          i: [['kwh', 'Annual energy (all meters)', 'kWh/yr', 1980000], ['A', 'Floor area, same basis as the benchmark', 'm²', 12000],
              ['bm', 'Benchmark or baseline EUI (BEE table or your own past year)', 'kWh/m²/yr', 150], ['ef', 'Grid emission factor (Check CEA)', 'kgCO₂/kWh', 0.716]],
          run: function (v) {
            if (v.A <= 0 || v.kwh < 0 || v.ef < 0 || v.bm <= 0) return null;
            var E = v.kwh / v.A, gap = E - v.bm, pct = 100 * gap / v.bm, cut = Math.max(gap, 0) * v.A, cutP = v.kwh > 0 ? 100 * cut / v.kwh : 0, tc = cut * v.ef / 1000, okb = E <= v.bm + 1e-9;
            return {
              main: ['Against the benchmark', (pct > 0 ? '+' : '') + f(pct, 1) + '%', okb ? 'at or below' : 'above'],
              stats: [['EUI', E, 'kWh/m²/yr', 0], ['Energy to cut', cut, 'kWh/yr', 0], ['Cut as share of use', cutP, '%', 1], ['Carbon saved by the cut', tc, 'tCO₂/yr', 0]],
              status: [okb ? true : 'warn', okb ? 'EUI ' + f(E, 0) + ' is at or below the benchmark of ' + f(v.bm) + ' kWh/m²/yr, by ' + f(-pct, 1) + '%. Indicative only: same area basis, type and climate.' :
                       'EUI ' + f(E, 0) + ' is ' + f(pct, 1) + '% above the benchmark of ' + f(v.bm) + ' kWh/m²/yr. Cutting ' + f(cut, 0) + ' kWh a year (' + f(cutP, 1) + '%) would reach it.'],
              steps: [
                'EUI = annual energy ÷ floor area = ' + f(v.kwh) + ' ÷ ' + f(v.A) + ' = ' + u(E, 'kWh/m²/yr', 1) + '.',
                'Gap = EUI − benchmark = ' + f(E, 1) + ' − ' + f(v.bm) + ' = ' + u(gap, 'kWh/m²/yr', 1) + ', or ' + f(gap, 1) + ' ÷ ' + f(v.bm) + ' × 100 = ' + u(pct, '%', 1) + ' ' + (okb ? '<span class="tk ok">OK</span>' : '<span class="tk wn">Check</span>'),
                okb ? 'No cut is needed to reach the benchmark. Headroom = ' + f(-gap, 1) + ' × ' + f(v.A) + ' = ' + u(-gap * v.A, 'kWh/yr', 0) + '.' :
                  'Energy to cut = gap × area = ' + f(gap, 1) + ' × ' + f(v.A) + ' = ' + u(cut, 'kWh/yr', 0) + ', which is ' + f(cut, 0) + ' ÷ ' + f(v.kwh) + ' = ' + u(cutP, '%', 1) + ' of this year\'s use.',
                'Carbon saved by that cut = ' + f(cut, 0) + ' × ' + f(v.ef, 3) + ' ÷ 1,000 = ' + u(tc, 'tCO₂/yr', 0) + '.',
                'A fair comparison needs the same area basis (gross or carpet), building type, climate zone and operating hours. Your own past year is an ISO 50001 energy baseline; a BEE band comes from the current BEE table for your type and climate.'
              ],
              bim: ['Take the area from the same Revit <code>Area Scheme</code> that the benchmark used, and schedule <code>Area</code> by level so the total can be checked.',
                    'Record the benchmark and its source on the project, for example in a shared parameter on <code>Project Information</code>, so next year\'s check uses the same basis.'],
              vals: { E: E, pct: pct, cut: cut }
            };
          },
          svg: function (v, r) { return bars(r.vals.E, v.bm, 'EUI ' + f(r.vals.E, 0) + ' against ' + f(v.bm) + ' kWh/m²/yr', r.vals.cut > 0 ? 'Cut ' + f(r.vals.cut, 0) + ' kWh/yr to reach it' : 'At or below the benchmark'); },
          chk: [['E', 'EUI', 'kWh/m²/yr'], ['pct', 'Gap to the benchmark', '%'], ['cut', 'Energy to cut', 'kWh/yr']]
        }
      };
    })()
  });
  /* ---------------------------------------------------------------- the workbench
     One layout for every calculator. A calculator may add, all optional:
       lab: name of its main mode, alt: { label, i, run, chk, pre, svg } a second mode,
       pre: [[label, {key: value}]] presets, svg(v, r) a schematic.
     status[0] is true (OK), 'warn' (Check) or false (Fails). */
  var UNITS = { 'kW': ['TR', 1 / 3.51685], 'm/s': ['FPM', 196.850394], 'L/s': ['CFM', 2.11888], 'm²': ['ft²', 10.7639104] };
  var NUMQ = /^-?\d*\.?\d+(e-?\d+)?$/i;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function txt(h) { var d = document.createElement('div'); d.innerHTML = String(h); return d.textContent.replace(/\s+/g, ' ').trim(); }
  function verdict(s) { return s === true ? ['ok', 'OK'] : s === 'warn' ? ['wn', 'Check'] : ['no', 'Fails']; }
  function nice(x) { return isFinite(x) ? String(+x.toPrecision(6)) : ''; }
  function toast(m) { if (window.bdToast) window.bdToast(m); }
  function copyText(t, done) {
    function fallback() {
      var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); var okc = false; try { okc = document.execCommand('copy'); } catch (e) {} a.remove(); toast(okc ? done : 'Could not copy here. Try another browser.');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(done); }, fallback); else fallback();
  }
  function RM() { return document.documentElement.classList.contains('mo-off') || matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function build(host) {
    var id = host.dataset.tool, C0 = T[id]; if (!C0 || host.dataset.built) return; host.dataset.built = '1';
    var MODES = [C0]; if (C0.alt) MODES.push(C0.alt);
    var title = ((document.querySelector('h1') || {}).textContent || id).trim();
    var basis = host.nextElementSibling && host.nextElementSibling.classList.contains('tl-basis') ? host.nextElementSibling : null;
    var P = new URLSearchParams(location.search);
    var mi = P.get('m') === 'b' && C0.alt ? 1 : 0;
    var vals = MODES.map(function (M, j) {
      var o = {}; M.i.forEach(function (x) {
        o[x[0]] = x[3];
        if (j === mi && P.has(x[0])) { var p = P.get(x[0]); if (x[5] ? x[5].some(function (c) { return c[0] === p; }) : NUMQ.test(p)) o[x[0]] = x[5] ? p : +p; }
      }); return o;
    });
    var fams = {}; MODES.forEach(function (M) { M.i.forEach(function (x) { if (UNITS[x[2]]) fams[x[2]] = 1; }); });
    var uon = {}; Object.keys(fams).forEach(function (k) { uon[k] = P.get('u') ? P.get('u').split(',').indexOf(UNITS[k][0]) >= 0 : false; });
    function fac(unit) { return UNITS[unit] && uon[unit] ? UNITS[unit][1] : 1; }
    function ulab(unit) { return UNITS[unit] && uon[unit] ? UNITS[unit][0] : unit; }
    function mname(j) { return j ? MODES[j].label : (C0.lab || 'Calculate'); }

    var h = '<div class="wb-top">';
    if (C0.alt) h += '<div class="segs wb-modes" role="group" aria-label="Mode">' + MODES.map(function (M, j) { return '<button type="button" class="seg' + (j === mi ? ' on' : '') + '" data-mode="' + j + '" aria-pressed="' + (j === mi) + '">' + esc(mname(j)) + '</button>'; }).join('') + '</div>';
    h += '<span class="sp"></span>';
    Object.keys(fams).forEach(function (k) { h += '<div class="segs wb-u" role="group" aria-label="Units for ' + k + '"><button type="button" class="seg sm' + (uon[k] ? '' : ' on') + '" data-u="' + k + '" data-on="0" aria-pressed="' + !uon[k] + '">' + k + '</button><button type="button" class="seg sm' + (uon[k] ? ' on' : '') + '" data-u="' + k + '" data-on="1" aria-pressed="' + uon[k] + '">' + UNITS[k][0] + '</button></div>'; });
    h += '<button type="button" class="wb-lnk" data-act="share">Share link</button><button type="button" class="wb-lnk" data-act="reset">Reset</button></div>';
    h += '<div class="wb-grid"><div class="wb-l"><div class="wb-pre"></div><div class="tl-in"></div></div>';
    h += '<div class="wb-r" aria-live="polite"><div class="tl-main"><span class="ml"></span><b class="mv"></b><i class="mu"></i></div>' +
         '<p class="wb-v"><span class="vb"></span><span class="vt"></span></p><div class="tl-stats"></div><figure class="wb-fig" hidden></figure>' +
         '<button type="button" class="btn ghost sm wb-copy" data-act="copy">Copy for Revit or an RFI</button></div>';
    h += '<div class="wb-acc"><details class="tl-d" open><summary>Show the working</summary><p class="small mut wb-si" hidden>The working is in SI units.</p><ol class="tl-steps"></ol></details>' +
         '<details class="tl-d"><summary>In BIM</summary><ul class="tl-bim"></ul></details>' +
         '<details class="tl-d wb-chkd"><summary>Check someone else\'s numbers</summary><p class="small mut">Enter the answers you were given. Each is compared with the working, within 2%.</p><div class="tl-in tl-chkin"></div><ul class="tl-cres" aria-live="polite"></ul></details></div></div>';
    h += '<button type="button" class="wb-bar" aria-label="Back to the result"><span class="bl"></span><b class="bv"></b><span class="vb"></span></button>';
    host.classList.add('wb'); host.innerHTML = h;
    if (basis) { basis.classList.add('tl-d'); host.querySelector('.wb-acc').appendChild(basis); }
    function q(s) { return host.querySelector(s); }
    function qa(s) { return host.querySelectorAll(s); }

    function paintInputs() {
      var M = MODES[mi], V = vals[mi], hh = '';
      M.i.forEach(function (x) {
        if (x[5]) {
          hh += '<div class="tl-f tl-c"><span class="lb">' + x[1] + '</span><div class="segs" role="group" aria-label="' + esc(txt(x[1])) + '">';
          x[5].forEach(function (o) { var on = o[0] === V[x[0]]; hh += '<button type="button" class="seg' + (on ? ' on' : '') + '" data-k="' + x[0] + '" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>'; });
          hh += '</div></div>';
        } else {
          hh += '<label class="tl-f"><span class="lb">' + x[1] + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-k="' + x[0] + '" data-unit="' + esc(x[2]) + '" value="' + nice(V[x[0]] * fac(x[2])) + '"><i>' + esc(ulab(x[2])) + '</i></span></label>';
        }
      });
      q('.wb-l .tl-in').innerHTML = hh;
      q('.wb-pre').innerHTML = (M.pre || []).length ? '<span class="lb">Try</span>' + M.pre.map(function (p, j) { return '<button type="button" class="seg sm" data-pre="' + j + '">' + esc(p[0]) + '</button>'; }).join('') : '';
      q('.tl-chkin').innerHTML = (M.chk || []).map(function (c) { return '<label class="tl-f"><span class="lb">Their ' + c[1].toLowerCase() + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-c="' + c[0] + '"><i>' + c[2] + '</i></span></label>'; }).join('');
      q('.wb-chkd').hidden = !(M.chk || []).length;
      q('.tl-cres').innerHTML = '';
    }
    var last = null, urlT = 0, lastMain = '';
    function run() {
      var M = MODES[mi], v = {}, V = vals[mi];
      M.i.forEach(function (x) { v[x[0]] = V[x[0]]; });
      var bad = M.i.some(function (x) { return !x[5] && !isFinite(v[x[0]]); });
      var r; try { r = bad ? null : M.run(v); } catch (e) { r = null; }
      last = r ? { v: v, r: r } : null;
      if (!r) {
        q('.mv').textContent = '–'; q('.mu').textContent = ''; qa('.vb').forEach(function (b) { b.className = 'vb'; b.textContent = ''; });
        q('.vt').textContent = 'Fill in every field with a number.'; q('.bv').textContent = '–'; return;
      }
      var mv = typeof r.main[1] === 'number' ? f(r.main[1] * fac(r.main[2]), r.main[3]) : r.main[1], mu = ulab(r.main[2] || '');
      q('.ml').textContent = r.main[0]; q('.mv').textContent = mv; q('.mu').textContent = mu;
      var vd = verdict(r.status[0]);
      qa('.wb-v .vb,.wb-bar .vb').forEach(function (b) { b.className = 'vb ' + vd[0]; b.textContent = vd[1]; });
      q('.vt').textContent = txt(r.status[1]);
      q('.bl').textContent = r.main[0]; q('.bv').textContent = mv + (mu ? ' ' + mu : '');
      q('.tl-stats').innerHTML = r.stats.map(function (s) { return '<div><span>' + s[0] + '</span><b>' + (typeof s[1] === 'number' ? f(s[1] * fac(s[2]), s[3]) : s[1]) + '</b><i>' + esc(ulab(s[2] || '')) + '</i></div>'; }).join('');
      var fig = q('.wb-fig'), sv = '';
      try { sv = M.svg ? M.svg(v, r) : ''; } catch (e) { sv = ''; }
      fig.hidden = !sv; if (sv) fig.innerHTML = sv;
      if (lastMain && lastMain !== mv && !RM()) [q('.tl-main'), fig].forEach(function (el) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); });
      lastMain = mv;
      q('.tl-steps').innerHTML = r.steps.filter(Boolean).map(function (s) { return '<li>' + s + '</li>'; }).join('');
      q('.tl-bim').innerHTML = r.bim.map(function (s) { return '<li>' + s + '</li>'; }).join('');
      q('.wb-si').hidden = !Object.keys(uon).some(function (k) { return uon[k]; });
      var cres = '';
      (M.chk || []).forEach(function (c) {
        var inp = host.querySelector('input[data-c="' + c[0] + '"]'), x = parseFloat(inp && inp.value), y = r.vals[c[0]];
        if (!isFinite(x)) return;
        var good = Math.abs(x - y) <= Math.max(Math.abs(y) * 0.02, 1e-6);
        cres += '<li class="' + (good ? 'good' : 'bad') + '"><span class="vb ' + (good ? 'ok' : 'no') + '">' + (good ? 'Agrees' : 'Differs') + '</span> ' + c[1] + ': they have ' + f(x) + ' ' + c[2] + ', the working gives ' + f(y) + ' ' + c[2] + (good ? '.' : '. Open the working to see which step differs.') + '</li>';
      });
      q('.tl-cres').innerHTML = cres;
      clearTimeout(urlT); urlT = setTimeout(function () { try { history.replaceState(history.state, '', link()); } catch (e) {} }, 400);
    }
    function link() {
      var p = new URLSearchParams(), M = MODES[mi], V = vals[mi];
      if (mi) p.set('m', 'b');
      M.i.forEach(function (x) { var val = V[x[0]]; if (val !== x[3] && (x[5] || isFinite(val))) p.set(x[0], x[5] ? val : nice(val)); });
      var us = Object.keys(uon).filter(function (k) { return uon[k]; }).map(function (k) { return UNITS[k][0]; });
      if (us.length) p.set('u', us.join(','));
      var s = p.toString();
      return location.pathname + (s ? '?' + s : '');
    }
    function rfi() {
      var M = MODES[mi], r = last.r, L = [];
      L.push(title + (C0.alt ? ' · ' + mname(mi) : '') + ' (bimdocs.in)');
      L.push('Inputs: ' + M.i.map(function (x) {
        var val = last.v[x[0]];
        if (x[5]) { var o = x[5].filter(function (c) { return c[0] === val; })[0]; return txt(x[1]) + ' = ' + txt(o ? o[1] : val); }
        return txt(x[1]) + ' = ' + f(val * fac(x[2])) + (x[2] ? ' ' + ulab(x[2]) : '');
      }).join('; '));
      L.push(r.main[0] + ': ' + q('.mv').textContent + (q('.mu').textContent ? ' ' + q('.mu').textContent : ''));
      L.push(verdict(r.status[0])[1] + ': ' + txt(r.status[1]));
      r.stats.forEach(function (s) { L.push(txt(s[0]) + ': ' + (typeof s[1] === 'number' ? f(s[1] * fac(s[2]), s[3]) : txt(s[1])) + (s[2] ? ' ' + ulab(s[2]) : '')); });
      if (r.bim.length) { L.push(''); L.push('In BIM:'); r.bim.forEach(function (b) { L.push('- ' + txt(b)); }); }
      L.push(''); L.push('Working (SI units):'); r.steps.filter(Boolean).forEach(function (s, j) { L.push((j + 1) + '. ' + txt(s)); });
      L.push(''); L.push('For early sizing. Check against the current code and the project specification before use.');
      L.push(location.origin + link());
      return L.join('\n');
    }
    host.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.k) { var x = parseFloat(t.value); vals[mi][t.dataset.k] = isFinite(x) ? x / fac(t.dataset.unit) : NaN; }
      run();
    });
    host.addEventListener('focusin', function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'number') setTimeout(function () { try { t.select(); } catch (x) {} }, 0); });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      if (b.classList.contains('wb-bar')) { q('.wb-r').scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); return; }
      if (b.dataset.mode) {
        mi = +b.dataset.mode;
        qa('[data-mode]').forEach(function (m) { var on = m === b; m.classList.toggle('on', on); m.setAttribute('aria-pressed', on); });
        lastMain = ''; paintInputs(); run(); return;
      }
      if (b.dataset.u) {
        uon[b.dataset.u] = b.dataset.on === '1';
        qa('[data-u="' + b.dataset.u + '"]').forEach(function (s) { var on = s === b; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
        qa('.wb-l input[data-k]').forEach(function (i) { var val = vals[mi][i.dataset.k]; if (i.dataset.unit === b.dataset.u) { if (isFinite(val)) i.value = nice(val * fac(i.dataset.unit)); i.nextElementSibling.textContent = ulab(i.dataset.unit); } });
        lastMain = ''; run(); return;
      }
      if (b.dataset.pre) {
        var pr = MODES[mi].pre[+b.dataset.pre][1];
        for (var k in pr) vals[mi][k] = pr[k];
        paintInputs(); run(); return;
      }
      if (b.dataset.act === 'reset') { MODES[mi].i.forEach(function (x) { vals[mi][x[0]] = x[3]; }); paintInputs(); run(); return; }
      if (b.dataset.act === 'share') { copyText(location.origin + link(), 'Link copied, with your inputs.'); return; }
      if (b.dataset.act === 'copy') { if (last) copyText(rfi(), 'Copied for Revit or an RFI.'); return; }
      if (b.dataset.k) {
        vals[mi][b.dataset.k] = b.dataset.v;
        b.parentNode.querySelectorAll('.seg').forEach(function (s) { var on = s === b; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
        run();
      }
    });
    if ('IntersectionObserver' in window) {
      var seen = { hero: true, host: false };
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { seen[en.target === host ? 'host' : 'hero'] = en.isIntersecting; });
        host.classList.toggle('bar-on', seen.host && !seen.hero);
      }, { threshold: 0 });
      io.observe(q('.tl-main')); io.observe(host);
    }
    paintInputs(); run();
  }
  window.BD_TOOLS = T;
  function scan() { document.querySelectorAll('[data-tool]').forEach(build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
