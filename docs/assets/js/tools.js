/* bimdocs calculators. Results update as you type. Every result shows its working, a BIM note and a check mode. */
(function () {
  var S3 = Math.sqrt(3), PI = Math.PI;
  function f(x, dp) {
    if (x === null || x === undefined || !isFinite(x)) return '–';
    var a = Math.abs(x), d = dp !== undefined ? dp : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3;
    return x.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 });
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
  Object.assign(T, {
    stair: {
      i: [['use', 'Building', '', 'res', null, [['res', 'Residential'], ['oth', 'Other']]],
          ['lay', 'Layout', '', 'dog', null, [['dog', 'Dog-leg'], ['str', 'Straight']]],
          ['H', 'Floor to floor, H', 'mm', 3000], ['Rt', 'Target riser, Rt', 'mm', 160], ['Tr', 'Tread, T', 'mm', 300],
          ['W', 'Flight width', 'mm', 1000], ['Ld', 'Landing depth', 'mm', 1200], ['nmax', 'Max risers per flight', '', 15]],
      run: function (v) {
        var Rmax = v.use === 'res' ? 190 : 150, Tmin = v.use === 'res' ? 250 : 300;
        var N = Math.ceil(v.H / v.Rt - 1e-9), R = v.H / N, B = 2 * R + v.Tr;
        var n1 = v.lay === 'dog' ? Math.ceil(N / 2) : N, n2 = N - n1;
        var going = (n1 - 1) * v.Tr, hallL = going + 2 * v.Ld, hallW = v.lay === 'dog' ? 2 * v.W + 100 : v.W;
        var cR = R <= Rmax + 1e-9, cT = v.Tr >= Tmin, cB = B >= 600 && B <= 640, cN = n1 <= v.nmax;
        var fails = [];
        if (!cR) fails.push('riser too high'); if (!cT) fails.push('tread too short'); if (!cN) fails.push('too many risers in one flight');
        return {
          main: ['Risers', N, 'of ' + f(R, 1) + ' mm'],
          stats: [['Riser R', R, 'mm', 1], ['2R + T', B, 'mm', 0], ['Risers per flight', v.lay === 'dog' ? n1 + ' + ' + n2 : N, ''], ['Stair hall', f(hallL, 0) + ' × ' + f(hallW, 0), 'mm']],
          status: [fails.length === 0, fails.length ? 'Check: ' + fails.join(', ') + '.' : (cB ? 'Works, and the step is comfortable.' : 'Works, but 2R + T is outside 600 to 640 mm, so the step may feel awkward.')],
          steps: [
            'Number of risers: N = H ÷ Rt = ' + f(v.H) + ' ÷ ' + f(v.Rt) + ' = ' + f(v.H / v.Rt, 2) + ', rounded up to ' + u(N) + '.',
            'Actual riser: R = H ÷ N = ' + f(v.H) + ' ÷ ' + N + ' = ' + u(R, 'mm', 1) + '. Limit for this use: ' + Rmax + ' mm ' + ok(cR),
            'Tread T = ' + f(v.Tr) + ' mm. Minimum for this use: ' + Tmin + ' mm ' + ok(cT),
            'Comfort (Blondel): 2R + T = 2 × ' + f(R, 1) + ' + ' + f(v.Tr) + ' = ' + u(B, 'mm', 0) + '. Aim for 600 to 640 mm ' + (cB ? '<span class="tk ok">OK</span>' : '<span class="tk wn">Outside</span>'),
            (v.lay === 'dog' ? 'Two flights: ' + n1 + ' and ' + n2 + ' risers.' : 'One flight of ' + N + ' risers.') + ' Limit per flight: ' + f(v.nmax) + ' ' + ok(cN),
            'Going of the longer flight = (n − 1) × T = (' + n1 + ' − 1) × ' + f(v.Tr) + ' = ' + u(going, 'mm', 0) + '. The top step is the landing.',
            'Stair hall length = going + 2 × landing = ' + f(going) + ' + 2 × ' + f(v.Ld) + ' = ' + u(hallL, 'mm', 0) + '; width = ' + (v.lay === 'dog' ? '2 × ' + f(v.W) + ' + 100 mm gap = ' : '') + u(hallW, 'mm', 0) + '.'
          ],
          bim: ['Stair type: <code>Maximum Riser Height</code> = ' + Rmax + ' mm, <code>Minimum Tread Depth</code> = ' + Tmin + ' mm, <code>Minimum Run Width</code> = ' + f(v.W) + ' mm.',
                'Stair instance: <code>Desired Number of Risers</code> = ' + N + ', <code>Actual Tread Depth</code> = ' + f(v.Tr) + ' mm. Revit then reports <code>Actual Riser Height</code> = ' + f(R, 1) + ' mm.',
                'Clearance zone: model a headroom void above the pitch line for clash checks, so beams and ducts cannot sit in it.'],
          vals: { N: N, R: R, B: B, hallL: hallL }
        };
      },
      chk: [['N', 'Number of risers', ''], ['R', 'Riser height', 'mm'], ['hallL', 'Stair hall length', 'mm']]
    },
    ramp: {
      i: [['H', 'Level difference to climb', 'mm', 600], ['Ld', 'Your landing length', 'mm', 1500], ['avail', 'Length available on site', 'm', 12]],
      run: function (v) {
        var band = v.H <= 300 ? [12, 1200, 0, '150 to 300 mm'] : v.H <= 750 ? [12, 1500, 5, '300 to 750 mm'] : v.H <= 3000 ? [15, 1800, 9, '750 to 3,000 mm'] : [20, 1800, 9, '3,000 mm or more'];
        var n = band[0], L = v.H / 1000 * n, nl = band[2] ? Math.max(0, Math.ceil(L / band[2] - 1e-9) - 1) : 0;
        var tot = L + nl * v.Ld / 1000, fits = tot <= v.avail + 1e-9;
        return {
          main: ['Ramp length', L, 'm of slope', 2],
          stats: [['Gradient', '1 : ' + n, ''], ['Slope', 100 / n, '%', 1], ['Clear width', band[1], 'mm', 0], ['Intermediate landings', nl, ''], ['Length with landings', tot, 'm', 2]],
          status: [fits && v.H >= 150, v.H < 150 ? 'Under 150 mm the table does not apply; a gentle kerb ramp or a level route is usual. Check the guideline.' : fits ? 'Fits in the length you have, plus a landing at the top and the bottom.' : 'Does not fit in ' + f(v.avail) + ' m. Turn the ramp with a landing (a dog-leg), or find a lift.'],
          steps: [
            'Rise ' + f(v.H) + ' mm falls in the band ' + band[3] + ', so the gentlest required gradient is <b>1 : ' + n + '</b> and the clear width is ' + band[1] + ' mm.',
            'Slope length = rise × ' + n + ' = ' + f(v.H / 1000, 3) + ' m × ' + n + ' = ' + u(L, 'm', 2) + '.',
            band[2] ? 'A landing is needed every ' + band[2] + ' m of slope: ' + f(L, 2) + ' ÷ ' + band[2] + ' → ' + u(nl) + ' landing' + (nl === 1 ? '' : 's') + ' between the top and the bottom.' : 'The table gives no landing spacing for this band, so one straight run is fine.',
            'Length with landings = ' + f(L, 2) + ' + ' + nl + ' × ' + f(v.Ld / 1000, 2) + ' = ' + u(tot, 'm', 2) + ' against ' + f(v.avail) + ' m available ' + ok(fits),
            'Add a level landing at the top and the bottom, and handrails on both sides at 760 to 900 mm, extending 300 mm past each end.'
          ],
          bim: ['Ramp type: <code>Ramp Max Slope (1/x)</code> = ' + n + ', <code>Maximum Incline Length</code> = ' + f(band[2] ? band[2] * 1000 : L * 1000, 0) + ' mm, so Revit will not let a run go steeper or longer.',
                'Ramp instance: <code>Width</code> = ' + band[1] + ' mm. Add the railing type with its top rail at 760 to 900 mm.'],
          vals: { L: L, nl: nl, tot: tot }
        };
      },
      chk: [['L', 'Ramp length', 'm'], ['nl', 'Intermediate landings', ''], ['tot', 'Length with landings', 'm']]
    },
    fsi: {
      i: [['A', 'Plot area', 'm²', 1000], ['fsi', 'Permitted FSI (FAR)', '', 2.0], ['gc', 'Permitted ground coverage', '%', 50], ['fh', 'Floor to floor height', 'm', 3.0]],
      run: function (v) {
        var B = v.A * v.fsi, F = v.A * v.gc / 100, n = Math.ceil(B / F - 1e-9), h = n * v.fh;
        return {
          main: ['Maximum built-up area', B, 'm²', 0],
          stats: [['Same in sq ft', B * 10.7639, 'sq ft', 0], ['Largest footprint', F, 'm²', 0], ['Floors at full footprint', n, ''], ['Height at that', h, 'm', 1]],
          status: [true, 'With the full footprint you need ' + n + ' floors to use the FSI. A smaller footprint means more floors and a taller building.'],
          steps: [
            'Built-up area allowed = plot × FSI = ' + f(v.A) + ' × ' + f(v.fsi) + ' = ' + u(B, 'm²', 0) + '.',
            'Footprint allowed = plot × ground coverage = ' + f(v.A) + ' × ' + f(v.gc) + '% = ' + u(F, 'm²', 0) + '.',
            'Floors needed = built-up ÷ footprint = ' + f(B, 0) + ' ÷ ' + f(F, 0) + ' = ' + f(B / F, 2) + ', rounded up to ' + u(n) + '.',
            'Height ≈ floors × floor height = ' + n + ' × ' + f(v.fh) + ' = ' + u(h, 'm', 1) + '. Height limits, setbacks and fire rules can cap this first.'
          ],
          bim: ['Make a <code>Gross Building</code> area plan per level and a schedule with a calculated value <code>FSI = Area ÷ ' + f(v.A) + ' m²</code>, so the model checks itself as you design.',
                'Keep the plot boundary as a property line, so <code>Area</code> of the site is read from the model, not typed.'],
          vals: { B: B, F: F, n: n }
        };
      },
      chk: [['B', 'Maximum built-up area', 'm²'], ['F', 'Footprint', 'm²'], ['n', 'Floors', '']]
    },
    carpet: {
      i: [['C', 'RERA carpet area', 'sq ft', 1000], ['W', 'External walls and shafts', 'sq ft', 90], ['Bal', 'Balcony and terrace', 'sq ft', 60],
          ['ld', 'Loading for common areas', '%', 30], ['P', 'Price per sq ft (super built-up)', '₹', 6000]],
      run: function (v) {
        var BU = v.C + v.W + v.Bal, SB = BU * (1 + v.ld / 100), cost = SB * v.P, pc = cost / v.C;
        return {
          main: ['Super built-up area', SB, 'sq ft', 0],
          stats: [['Built-up area', BU, 'sq ft', 0], ['Carpet share', v.C / SB * 100, '%', 1], ['Total price', '₹ ' + f(cost, 0), ''], ['Real price per carpet sq ft', '₹ ' + f(pc, 0), '']],
          status: [true, 'You pay for ' + f(SB, 0) + ' sq ft but use ' + f(v.C, 0) + ' sq ft inside the walls. Compare flats by price per carpet sq ft.'],
          steps: [
            'Carpet area (RERA): the floor inside the flat, including internal walls, but not external walls, shafts, balcony or terrace: ' + u(v.C, 'sq ft', 0) + ' = ' + f(v.C / 10.7639, 1) + ' m².',
            'Built-up = carpet + external walls and shafts + balcony and terrace = ' + f(v.C) + ' + ' + f(v.W) + ' + ' + f(v.Bal) + ' = ' + u(BU, 'sq ft', 0) + '.',
            'Super built-up = built-up × (1 + loading) = ' + f(BU) + ' × ' + f(1 + v.ld / 100, 2) + ' = ' + u(SB, 'sq ft', 0) + '.',
            'Total price = ' + f(SB, 0) + ' × ₹' + f(v.P) + ' = <b>₹ ' + f(cost, 0) + '</b>; per carpet sq ft = ' + f(cost, 0) + ' ÷ ' + f(v.C) + ' = <b>₹ ' + f(pc, 0) + '</b>.'
          ],
          bim: ['Area plan for carpet: place <code>Area Boundary</code> lines on the inside face of the external walls and leave out shafts and balconies, so <code>Area</code> matches the RERA definition.',
                'Keep a second area scheme for built-up and super built-up, so one model gives all three figures.'],
          vals: { BU: BU, SB: SB, pc: pc }
        };
      },
      chk: [['BU', 'Built-up area', 'sq ft'], ['SB', 'Super built-up area', 'sq ft'], ['pc', 'Price per carpet sq ft', '₹']]
    },
    daylight: {
      i: [['cl', 'Climate', '', 'dry', null, [['dry', 'Dry hot'], ['wet', 'Warm humid']]],
          ['L', 'Room length (along the window wall)', 'm', 4.0], ['W', 'Room depth from the window', 'm', 3.6], ['Aw', 'Window area, frames included', 'm²', 1.8]],
      run: function (v) {
        var A = v.L * v.W, fr = v.cl === 'dry' ? 10 : 6, req = A / fr, cA = v.Aw >= req - 1e-9, cD = v.W <= 7.5;
        return {
          main: ['Window area needed', req, 'm²', 2],
          stats: [['Floor area', A, 'm²', 2], ['Yours', v.Aw, 'm²', 2], ['Window ÷ floor', v.Aw / A * 100, '%', 1], ['Depth limit', '7.5', 'm']],
          status: [cA && cD, cA && cD ? 'Enough window, and the whole room is within 7.5 m of it.' : (!cA ? 'Window too small: add ' + f(req - v.Aw, 2) + ' m². ' : '') + (!cD ? 'Room is deeper than 7.5 m, so the back is not counted as daylit.' : '')],
          steps: [
            'Floor area = ' + f(v.L) + ' × ' + f(v.W) + ' = ' + u(A, 'm²', 2) + '.',
            'Openings needed = 1/' + fr + ' of the floor area for this climate = ' + f(A, 2) + ' ÷ ' + fr + ' = ' + u(req, 'm²', 2) + ' (doors do not count) ' + ok(cA),
            'Depth: no part of the room counts as lit if it is more than 7.5 m from the window. ' + f(v.W) + ' m ' + ok(cD)
          ],
          bim: ['Room schedule: add a calculated value <code>Window ratio = window area ÷ Area</code> and filter rooms under 1/' + fr + ', so failing rooms show up as you design.',
                'Window family: report <code>Rough Width</code> × <code>Rough Height</code> as a shared area parameter, so the schedule can total it per room.'],
          vals: { req: req, A: A }
        };
      },
      chk: [['A', 'Floor area', 'm²'], ['req', 'Window area needed', 'm²']]
    },
    brick: {
      i: [['t', 'Wall', '', 'one', null, [['half', 'Half brick (90 mm)'], ['one', 'One brick (190 mm)']]],
          ['mix', 'Mortar', '', '6', null, [['4', '1 : 4'], ['6', '1 : 6']]],
          ['L', 'Wall length', 'm', 5], ['H', 'Wall height', 'm', 3], ['op', 'Doors and windows', 'm²', 2], ['ws', 'Wastage', '%', 5]],
      run: function (v) {
        var tk = v.t === 'one' ? 0.19 : 0.09, per = v.t === 'one' ? 100 : 50, bv = 0.19 * 0.09 * 0.09;
        var A = v.L * v.H - v.op, nb = A * per, nbw = Math.ceil(nb * (1 + v.ws / 100)), V = A * tk;
        var wet = V - nb * bv, dry = wet * 1.33, m = +v.mix, cem = dry / (1 + m), bags = cem * 1440 / 50, sand = dry * m / (1 + m);
        return {
          main: ['Bricks', nbw, 'with wastage', 0],
          stats: [['Net wall area', A, 'm²', 2], ['Wet mortar', wet, 'm³', 3], ['Cement', bags, 'bags of 50 kg', 1], ['Sand', sand, 'm³', 3]],
          status: [A > 0, A > 0 ? 'Order ' + f(nbw, 0) + ' bricks, ' + Math.ceil(bags) + ' bags of cement and ' + f(sand, 2) + ' m³ of sand.' : 'Openings are larger than the wall.'],
          steps: [
            'Modular brick 190 × 90 × 90 mm with 10 mm joints works to 200 × 100 × 100 mm, so a ' + (v.t === 'one' ? 'one-brick wall takes 100' : 'half-brick wall takes 50') + ' bricks per m² of face.',
            'Net area = ' + f(v.L) + ' × ' + f(v.H) + ' − ' + f(v.op) + ' = ' + u(A, 'm²', 2) + '; bricks = ' + f(A, 2) + ' × ' + per + ' = ' + f(nb, 0) + ', + ' + f(v.ws) + '% = ' + u(nbw) + '.',
            'Wall volume = ' + f(A, 2) + ' × ' + tk + ' = ' + f(V, 3) + ' m³; bricks alone = ' + f(nb, 0) + ' × 0.001539 = ' + f(nb * bv, 3) + ' m³; wet mortar = ' + u(wet, 'm³', 3) + '.',
            'Dry mortar = wet × 1.33 (for voids and bulking) = ' + u(dry, 'm³', 3) + '.',
            'Cement = dry ÷ (1 + ' + m + ') = ' + f(cem, 3) + ' m³ × 1,440 kg/m³ ÷ 50 = ' + u(bags, 'bags', 1) + '. Sand = dry × ' + m + ' ÷ ' + (1 + m) + ' = ' + u(sand, 'm³', 3) + '.'
          ],
          bim: ['Wall type: core layer <code>Thickness</code> ' + (tk * 1000) + ' mm with a brick material, so a material takeoff gives <code>Area</code> and <code>Volume</code> net of openings.',
                'Add a calculated value <code>Bricks = Area × ' + per + '</code> in the takeoff for a live count.'],
          vals: { nbw: nbw, wet: wet, bags: bags }
        };
      },
      chk: [['nbw', 'Number of bricks', ''], ['wet', 'Wet mortar', 'm³'], ['bags', 'Cement', 'bags']]
    }
  });
  /* str calculators */
  Object.assign(T, {
    slab: {
      i: [['fck', 'Concrete', '', '25', null, [['20', 'M20'], ['25', 'M25'], ['30', 'M30']]],
          ['fy', 'Steel', '', '500', null, [['415', 'Fe415'], ['500', 'Fe500']]],
          ['phi', 'Main bar', '', '10', null, [['8', '8 mm'], ['10', '10 mm'], ['12', '12 mm']]],
          ['L', 'Effective span, L', 'm', 3.0], ['D', 'Slab depth, D', 'mm', 125], ['c', 'Clear cover', 'mm', 20],
          ['FF', 'Floor finish', 'kN/m²', 1.0], ['LL', 'Live load', 'kN/m²', 2.0]],
      run: function (v) {
        var fck = +v.fck, fy = +v.fy, phi = +v.phi, b = 1000;
        var d = v.D - v.c - phi / 2, DL = 25 * v.D / 1000, w = DL + v.FF + v.LL, wu = 1.5 * w;
        var Mu = wu * v.L * v.L / 8, k = fy === 415 ? 0.138 : 0.133, Mlim = k * fck * b * d * d / 1e6;
        var q = 1 - 4.6 * Mu * 1e6 / (fck * b * d * d);
        var Ast = q >= 0 ? (0.5 * fck / fy) * (1 - Math.sqrt(q)) * b * d : NaN;
        var Amin = 0.0012 * b * v.D, Areq = Math.max(Ast, Amin), ab = PI * phi * phi / 4;
        var smax = Math.min(3 * d, 300), s = Math.min(Math.floor(1000 * ab / Areq / 10) * 10, smax);
        var sd = Math.min(Math.floor(1000 * (PI * 16) / Amin / 10) * 10, Math.min(5 * d, 450));
        var Ld = v.L * 1000 / d, cM = Mu <= Mlim;
        return {
          main: ['Main steel', phi + ' mm @ ' + f(s, 0), 'mm c/c'],
          stats: [['Mu', Mu, 'kNm per m', 2], ['Ast needed', Areq, 'mm² per m', 0], ['Effective depth d', d, 'mm', 1], ['Span ÷ d', Ld, '', 1]],
          status: [cM && isFinite(Ast), !isFinite(Ast) || !cM ? 'Too thin: Mu is above the limit, so increase D.' : (Ld <= 20 ? 'Works for bending, and span ÷ d is within the basic value of 20.' : 'Works for bending. Span ÷ d is above the basic 20, so check deflection with the modification factor.')],
          steps: [
            'Effective depth: d = D − cover − φ ÷ 2 = ' + f(v.D) + ' − ' + f(v.c) + ' − ' + phi / 2 + ' = ' + u(d, 'mm', 1) + '.',
            'Loads per m²: self-weight = 25 × ' + f(v.D / 1000, 3) + ' = ' + f(DL, 3) + ', + finish ' + f(v.FF) + ' + live ' + f(v.LL) + ' = ' + u(w, 'kN/m²', 3) + '.',
            'Factored load: wu = 1.5 × ' + f(w, 3) + ' = ' + u(wu, 'kN/m²', 3) + '.',
            'Moment on a 1 m strip, simply supported: Mu = wu L² ÷ 8 = ' + f(wu, 3) + ' × ' + f(v.L) + '² ÷ 8 = ' + u(Mu, 'kNm', 2) + '.',
            'Limit: Mu,lim = ' + k + ' × fck × b × d² = ' + k + ' × ' + fck + ' × 1,000 × ' + f(d, 1) + '² = ' + u(Mlim, 'kNm', 2) + ' ' + ok(cM),
            'Steel: Ast = (0.5 fck ÷ fy) [1 − √(1 − 4.6 Mu ÷ (fck b d²))] b d = ' + u(Ast, 'mm²', 0) + '.',
            'Minimum steel (HYSD bars): 0.12% × b × D = 0.0012 × 1,000 × ' + f(v.D) + ' = ' + u(Amin, 'mm²', 0) + '. Use ' + u(Areq, 'mm²', 0) + '.',
            'Spacing = 1,000 × (π φ² ÷ 4) ÷ Ast = 1,000 × ' + f(ab, 1) + ' ÷ ' + f(Areq, 0) + ', limited to the smaller of 3d and 300 mm (' + f(smax, 0) + ') → ' + u(s, 'mm', 0) + '.',
            'Distribution steel at the minimum 0.12%: 8 mm bars @ ' + u(sd, 'mm', 0) + ' (spacing limited to the smaller of 5d and 450 mm).',
            'Deflection, first check: L ÷ d = ' + f(v.L * 1000) + ' ÷ ' + f(d, 1) + ' = ' + u(Ld, '', 1) + ' against a basic 20 for a simply supported slab.'
          ],
          bim: ['Floor type: structural layer = ' + f(v.D) + ' mm. Rebar cover setting = ' + f(v.c) + ' mm.',
                'Area reinforcement: <code>Bottom Major Bar Type</code> = ' + phi + ' mm, <code>Bottom Major Spacing</code> = ' + f(s, 0) + ' mm; <code>Bottom Minor Bar Type</code> = 8 mm, <code>Bottom Minor Spacing</code> = ' + f(sd, 0) + ' mm.',
                'Give MEP the soffit level: the slab depth sets the top of the services zone below.'],
          vals: { d: d, Mu: Mu, Ast: Areq, s: s }
        };
      },
      chk: [['Mu', 'Design moment Mu', 'kNm per m'], ['Ast', 'Steel area needed', 'mm² per m'], ['s', 'Main bar spacing', 'mm']]
    },
    beam: {
      i: [['sup', 'Support', '', 'ss', null, [['ss', 'Simply supported'], ['ca', 'Cantilever']]],
          ['fck', 'Concrete', '', '25', null, [['20', 'M20'], ['25', 'M25'], ['30', 'M30']]],
          ['fy', 'Steel', '', '500', null, [['415', 'Fe415'], ['500', 'Fe500']]],
          ['phi', 'Bottom bar', '', '16', null, [['12', '12 mm'], ['16', '16 mm'], ['20', '20 mm']]],
          ['L', 'Effective span, L', 'm', 5.0], ['b', 'Width, b', 'mm', 230], ['D', 'Overall depth, D', 'mm', 450],
          ['dc', 'Cover to bar centre', 'mm', 40], ['w', 'Load without self-weight', 'kN/m', 20]],
      run: function (v) {
        var fck = +v.fck, fy = +v.fy, phi = +v.phi, ss = v.sup === 'ss';
        var d = v.D - v.dc, sw = 25 * v.b * v.D / 1e6, wt = v.w + sw, wu = 1.5 * wt, Mu = ss ? wu * v.L * v.L / 8 : wu * v.L * v.L / 2;
        var k = fy === 415 ? 0.138 : 0.133, Mlim = k * fck * v.b * d * d / 1e6, q = 1 - 4.6 * Mu * 1e6 / (fck * v.b * d * d);
        var Ast = q >= 0 ? 0.5 * fck / fy * (1 - Math.sqrt(q)) * v.b * d : NaN, Amin = 0.85 * v.b * d / fy, Amax = 0.04 * v.b * v.D;
        var Areq = Math.max(Ast, Amin), ab = PI * phi * phi / 4, n = Math.max(2, Math.ceil(Areq / ab - 1e-9)), Ld = v.L * 1000 / d, bl = ss ? 20 : 7;
        var cM = Mu <= Mlim && isFinite(Ast), cX = n * ab <= Amax, cD = Ld <= bl;
        return {
          main: [ss ? 'Bottom steel' : 'Top steel', cM ? n + ' bars of ' + phi : 'Section too small', cM ? 'mm' : ''],
          stats: [['Mu', Mu, 'kNm', 1], ['Mu,lim', Mlim, 'kNm', 1], ['Ast needed', Areq, 'mm²', 0], ['Span ÷ d', Ld, 'basic ' + bl, 1]],
          status: [cM && cX, !cM ? 'Too shallow: Mu is above the limit. Increase D (or b).' : !cX ? 'Too much steel: above 4% of bD. Increase the section.' : cD ? 'Works for bending, and span ÷ d is within the basic value.' : 'Works for bending. Span ÷ d is above the basic ' + bl + ', so check deflection with the modification factor.'],
          steps: [
            'Effective depth d = D − cover to bar centre = ' + f(v.D) + ' − ' + f(v.dc) + ' = ' + u(d, 'mm', 0) + '.',
            'Self-weight = 25 × ' + f(v.b / 1000, 3) + ' × ' + f(v.D / 1000, 3) + ' = ' + f(sw, 2) + ' kN/m; total = ' + f(v.w) + ' + ' + f(sw, 2) + ' = ' + u(wt, 'kN/m', 2) + '; factored wu = 1.5 × ' + f(wt, 2) + ' = ' + u(wu, 'kN/m', 2) + '.',
            'Moment: Mu = wu L² ÷ ' + (ss ? '8' : '2') + ' = ' + f(wu, 2) + ' × ' + f(v.L) + '² ÷ ' + (ss ? 8 : 2) + ' = ' + u(Mu, 'kNm', 1) + '.',
            'Limit: Mu,lim = ' + k + ' × ' + fck + ' × ' + f(v.b) + ' × ' + f(d) + '² = ' + u(Mlim, 'kNm', 1) + ' ' + ok(cM),
            cM ? 'Steel: Ast = (0.5 fck ÷ fy) [1 − √(1 − 4.6 Mu ÷ (fck b d²))] b d = ' + u(Ast, 'mm²', 0) + '. Minimum 0.85 b d ÷ fy = ' + f(Amin, 0) + ' mm². Use ' + u(Areq, 'mm²', 0) + '.' : 'Steel and bars: not worked out, because Mu is above Mu,lim. Make the section deeper or wider first.',
            cM ? 'Bars: one ' + phi + ' mm bar = ' + f(ab, 1) + ' mm², so ' + f(Areq, 0) + ' ÷ ' + f(ab, 1) + ' → ' + u(n) + ' bars (' + f(n * ab, 0) + ' mm²). Maximum 4% of bD = ' + f(Amax, 0) + ' mm² ' + ok(cX) : '',
            'Deflection: span ÷ d = ' + f(v.L * 1000) + ' ÷ ' + f(d) + ' = ' + u(Ld, '', 1) + ' against the basic ' + bl + (cD ? ' <span class="tk ok">OK</span>' : ' <span class="tk wn">Check</span>') + '. Shear is not covered here.'
          ],
          bim: ['Beam type: <code>b</code> = ' + f(v.b) + ' mm, <code>h</code> = ' + f(v.D) + ' mm. Concrete material with <code>Concrete Compression</code> ' + fck + ' MPa.',
                'Rebar: ' + n + ' × ' + phi + ' mm, <code>Rebar Cover Settings</code> to suit the exposure; tag <code>Bar Diameter</code> and <code>Quantity</code>.'],
          vals: { Mu: Mu, Ast: Areq, n: n }
        };
      },
      chk: [['Mu', 'Design moment Mu', 'kNm'], ['Ast', 'Steel area needed', 'mm²'], ['n', 'Number of bars', '']]
    },
    column: {
      i: [['fck', 'Concrete', '', '25', null, [['20', 'M20'], ['25', 'M25'], ['30', 'M30']]],
          ['fy', 'Steel', '', '500', null, [['415', 'Fe415'], ['500', 'Fe500']]],
          ['phi', 'Main bar', '', '16', null, [['12', '12 mm'], ['16', '16 mm'], ['20', '20 mm'], ['25', '25 mm']]],
          ['Pu', 'Factored axial load, Pu', 'kN', 2500], ['p', 'Steel you plan', '% of area', 1.5], ['le', 'Effective length, le', 'm', 3.0]],
      run: function (v) {
        var fck = +v.fck, fy = +v.fy, phi = +v.phi, P = v.p / 100;
        var den = 0.4 * fck * (1 - P) + 0.67 * fy * P, Ag = v.Pu * 1000 / den, a = Math.max(230, Math.ceil(Math.sqrt(Ag) / 25 - 1e-9) * 25);
        var ab = PI * phi * phi / 4, n = Math.max(4, Math.ceil(P * a * a / ab / 2 - 1e-9) * 2), As = n * ab, pp = As / (a * a) * 100;
        var cap = (0.4 * fck * (a * a - As) + 0.67 * fy * As) / 1000, sl = v.le * 1000 / a, em = Math.max(v.le * 1000 / 500 + a / 30, 20);
        var cP = pp >= 0.8 && pp <= 4, cS = sl <= 12, cE = em <= 0.05 * a, cC = cap >= v.Pu;
        return {
          main: ['Square column', a + ' × ' + a, 'mm with ' + n + ' bars of ' + phi + ' mm'],
          stats: [['Area needed', Ag, 'mm²', 0], ['Steel provided', pp, '%', 2], ['Capacity', cap, 'kN', 0], ['le ÷ D', sl, '', 1]],
          status: [cP && cS && cE && cC, !cS ? 'Slender column (le ÷ D above 12): the axial formula does not apply. Design it for moments.' : !cE ? 'Minimum eccentricity is above 0.05 D (with the 20 mm floor this happens below 400 mm), so design for axial load with moment, not by this formula.' : !cP ? 'Steel is outside 0.8 to 4%. Change the bar size or the section.' : cC ? 'Short, axially loaded column: works.' : 'Capacity is below Pu. Increase the section.'],
          steps: [
            'Pu = 0.4 fck Ac + 0.67 fy Asc, with Ac = Ag − Asc and Asc = p Ag. So Ag = Pu ÷ [0.4 fck (1 − p) + 0.67 fy p].',
            'Ag = ' + f(v.Pu * 1000) + ' N ÷ [0.4 × ' + fck + ' × ' + f(1 - P, 3) + ' + 0.67 × ' + fy + ' × ' + f(P, 3) + '] = ' + f(v.Pu * 1000, 0) + ' ÷ ' + f(den, 2) + ' = ' + u(Ag, 'mm²', 0) + '.',
            'Side = √' + f(Ag, 0) + ' = ' + f(Math.sqrt(Ag), 0) + ' mm, rounded up to ' + u(a, 'mm', 0) + ' (not under 230 mm here).',
            'Steel: ' + f(v.p) + '% × ' + a + '² = ' + f(P * a * a, 0) + ' mm² → ' + u(n) + ' bars of ' + phi + ' mm (an even number, 4 at least) = ' + f(As, 0) + ' mm² = ' + f(pp, 2) + '%. Allowed 0.8 to 4% ' + ok(cP),
            'Capacity = 0.4 × ' + fck + ' × (' + f(a * a) + ' − ' + f(As, 0) + ') + 0.67 × ' + fy + ' × ' + f(As, 0) + ' = ' + u(cap, 'kN', 0) + ' ' + ok(cC),
            'Short column: le ÷ D = ' + f(v.le * 1000) + ' ÷ ' + a + ' = ' + f(sl, 1) + ', limit 12 ' + ok(cS),
            'Minimum eccentricity = le/500 + D/30 = ' + f(v.le * 1000 / 500, 1) + ' + ' + f(a / 30, 1) + ' = ' + f(em, 1) + ' mm (20 mm at least); must be ≤ 0.05 D = ' + f(0.05 * a, 1) + ' mm ' + ok(cE)
          ],
          bim: ['Structural column type: <code>b</code> = <code>h</code> = ' + a + ' mm.',
                'Rebar: ' + n + ' × ' + phi + ' mm vertical bars with ties; use <code>Rebar Cover Settings</code> 40 mm for columns and tag <code>Quantity</code> and <code>Bar Diameter</code>.'],
          vals: { Ag: Ag, a: a, cap: cap }
        };
      },
      chk: [['Ag', 'Gross area needed', 'mm²'], ['a', 'Column side', 'mm'], ['cap', 'Axial capacity', 'kN']]
    },
    footing: {
      i: [['P', 'Column load (unfactored)', 'kN', 1000], ['sw', 'Allowance for footing and soil weight', '%', 10], ['q', 'Safe bearing capacity', 'kN/m²', 200], ['c', 'Column size', 'mm', 400]],
      run: function (v) {
        var Pt = v.P * (1 + v.sw / 100), A = Pt / v.q, B = Math.ceil(Math.sqrt(A) / 0.05 - 1e-9) * 0.05, p = Pt / (B * B), pr = (B * 1000 - v.c) / 2;
        return {
          main: ['Square footing', f(B, 2) + ' × ' + f(B, 2), 'm'],
          stats: [['Area needed', A, 'm²', 2], ['Area provided', B * B, 'm²', 2], ['Soil pressure', p, 'kN/m²', 0], ['Projection from column', pr, 'mm', 0]],
          status: [p <= v.q + 1e-9, 'Plan size works: soil pressure ' + f(p, 0) + ' ≤ ' + f(v.q) + ' kN/m². Depth, bending and shear still need design.'],
          steps: [
            'Total load = column load × (1 + allowance) = ' + f(v.P) + ' × ' + f(1 + v.sw / 100, 2) + ' = ' + u(Pt, 'kN', 0) + '.',
            'Area = load ÷ safe bearing capacity = ' + f(Pt, 0) + ' ÷ ' + f(v.q) + ' = ' + u(A, 'm²', 2) + '.',
            'Side = √' + f(A, 2) + ' = ' + f(Math.sqrt(A), 3) + ' m, rounded up to 50 mm → ' + u(B, 'm', 2) + '.',
            'Check: pressure = ' + f(Pt, 0) + ' ÷ ' + f(B * B, 2) + ' = ' + u(p, 'kN/m²', 0) + ' ' + ok(p <= v.q + 1e-9),
            'Projection each side = (' + f(B * 1000, 0) + ' − ' + f(v.c) + ') ÷ 2 = ' + u(pr, 'mm', 0) + '. It sets the bending and shear in the next step of design.'
          ],
          bim: ['Isolated foundation type: <code>Width</code> = <code>Length</code> = ' + f(B * 1000, 0) + ' mm; set <code>Foundation Thickness</code> from the structural design.',
                'Place it on the column grid with the column, so a schedule lists every footing size against its gridline.'],
          vals: { A: A, B: B, p: p }
        };
      },
      chk: [['A', 'Area needed', 'm²'], ['B', 'Footing side', 'm'], ['p', 'Soil pressure', 'kN/m²']]
    },
    devlen: {
      i: [['fck', 'Concrete', '', '25', null, [['20', 'M20'], ['25', 'M25'], ['30', 'M30'], ['35', 'M35'], ['40', 'M40+']]],
          ['fy', 'Steel', '', '500', null, [['415', 'Fe415'], ['500', 'Fe500']]],
          ['phi', 'Bar', '', '16', null, [['8', '8'], ['10', '10'], ['12', '12'], ['16', '16'], ['20', '20'], ['25', '25'], ['32', '32 mm']]],
          ['st', 'Bar in', '', 'ten', null, [['ten', 'Tension'], ['com', 'Compression']]]],
      run: function (v) {
        var fck = +v.fck, fy = +v.fy, phi = +v.phi, t0 = { 20: 1.2, 25: 1.4, 30: 1.5, 35: 1.7, 40: 1.9 }[fck];
        var tb = t0 * 1.6 * (v.st === 'com' ? 1.25 : 1), ss = 0.87 * fy, Ld = phi * ss / (4 * tb);
        var lap = v.st === 'com' ? Math.max(Ld, 24 * phi) : Math.max(Ld, 30 * phi), r5 = function (x) { return Math.ceil(x / 5 - 1e-9) * 5; };
        return {
          main: ['Development length Ld', r5(Ld), 'mm (' + f(Ld / phi, 1) + ' φ)'],
          stats: [['Bond stress τbd', tb, 'N/mm²', 2], ['Bar stress 0.87 fy', ss, 'N/mm²', 1], ['Lap length', r5(lap), 'mm'], ['Lap in bar sizes', lap / phi, 'φ', 1]],
          status: [true, 'Anchor the bar at least ' + r5(Ld) + ' mm past where it is needed, and lap it by ' + r5(lap) + ' mm.'],
          steps: [
            'Design bond stress for plain bars in tension, ' + (fck >= 40 ? 'M40 and above' : 'M' + fck) + ': ' + t0 + ' N/mm².',
            'Deformed bars: × 1.6' + (v.st === 'com' ? '; in compression: × 1.25' : '') + ' → τbd = ' + t0 + ' × 1.6' + (v.st === 'com' ? ' × 1.25' : '') + ' = ' + u(tb, 'N/mm²', 2) + '.',
            'Bar stress σs = 0.87 × ' + fy + ' = ' + u(ss, 'N/mm²', 1) + '.',
            'Ld = φ σs ÷ (4 τbd) = ' + phi + ' × ' + f(ss, 1) + ' ÷ (4 × ' + f(tb, 2) + ') = ' + u(Ld, 'mm', 0) + ', say ' + r5(Ld) + ' mm.',
            v.st === 'com' ? 'Lap in compression = Ld in compression, and not less than 24 φ = ' + 24 * phi + ' mm → ' + u(r5(lap), 'mm') + '.' : 'Lap for bars in flexural tension = Ld or 30 φ (' + 30 * phi + ' mm), whichever is greater → ' + u(r5(lap), 'mm') + '. Direct tension needs 2 Ld or 30 φ.'
          ],
          bim: ['Model each lap by running the bars past each other by ' + r5(lap) + ' mm, and add a shared parameter <code>Lap length</code> so the bar schedule shows it.',
                'Keep <code>Bar Diameter</code> and the lap rule in a type catalogue, so every ' + phi + ' mm bar takes the same value.'],
          vals: { Ld: Ld, lap: lap }
        };
      },
      chk: [['Ld', 'Development length', 'mm'], ['lap', 'Lap length', 'mm']]
    },
    barwt: {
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
      chk: [['wm', 'Weight per metre', 'kg/m'], ['W', 'Total weight', 'kg']]
    },
    concrete: {
      i: [['mix', 'Mix (by volume)', '', '20', null, [['15', 'M15 · 1:2:4'], ['20', 'M20 · 1:1.5:3'], ['25', 'M25 · 1:1:2']]],
          ['V', 'Wet concrete volume', 'm³', 1], ['k', 'Dry volume factor', '', 1.54], ['wc', 'Water to cement ratio', '', 0.5]],
      run: function (v) {
        var r = { 15: [1, 2, 4], 20: [1, 1.5, 3], 25: [1, 1, 2] }[v.mix], s = r[0] + r[1] + r[2], dry = v.V * v.k;
        var cm = dry / s, kg = cm * 1440, bags = kg / 50, sand = dry * r[1] / s, agg = dry * r[2] / s, w = kg * v.wc;
        return {
          main: ['Cement', bags, 'bags of 50 kg', 2],
          stats: [['Sand', sand, 'm³', 3], ['Coarse aggregate', agg, 'm³', 3], ['Water', w, 'litres', 0], ['Dry volume', dry, 'm³', 3]],
          status: [true, 'For ' + f(v.V) + ' m³: ' + f(bags, 1) + ' bags of cement, ' + f(sand, 2) + ' m³ sand, ' + f(agg, 2) + ' m³ aggregate.'],
          steps: [
            'Dry volume = wet volume × ' + f(v.k) + ' (voids fill and some is lost) = ' + u(dry, 'm³', 3) + '.',
            'Parts in the mix = ' + r.join(' + ') + ' = ' + s + '.',
            'Cement = ' + f(dry, 3) + ' ÷ ' + s + ' = ' + f(cm, 4) + ' m³ × 1,440 kg/m³ = ' + f(kg, 1) + ' kg ÷ 50 = ' + u(bags, 'bags', 2) + '.',
            'Sand = ' + f(dry, 3) + ' × ' + r[1] + ' ÷ ' + s + ' = ' + u(sand, 'm³', 3) + '. Aggregate = ' + f(dry, 3) + ' × ' + r[2] + ' ÷ ' + s + ' = ' + u(agg, 'm³', 3) + '.',
            'Water = ' + f(kg, 1) + ' kg × ' + f(v.wc) + ' = ' + u(w, 'litres', 0) + '.'
          ],
          bim: ['Material takeoff: schedule <code>Volume</code> by structural material, then multiply by the bags per m³ from here for the order.',
                'Name materials by grade (Concrete M20, Concrete M25), so the takeoff splits by mix.'],
          vals: { bags: bags, sand: sand, agg: agg }
        };
      },
      chk: [['bags', 'Cement', 'bags'], ['sand', 'Sand', 'm³'], ['agg', 'Coarse aggregate', 'm³']]
    }
  });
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
    chw: {
      i: [['Q', 'Cooling load', 'kW', 350], ['dT', 'Water temperature difference, ΔT', 'K', 5.5], ['vm', 'Highest velocity you allow', 'm/s', 2.0]],
      run: function (v) {
        var Ls = v.Q / (4.186 * v.dT), m3s = Ls / 1000, dreq = Math.sqrt(4 * m3s / (PI * v.vm)) * 1000;
        var P = [[25, 26.6], [32, 35.1], [40, 40.9], [50, 52.5], [65, 62.7], [80, 77.9], [100, 102.3], [125, 128.2], [150, 154.1], [200, 202.7], [250, 254.5], [300, 303.2], [350, 333.4], [400, 381]];
        var pick = null; for (var i = 0; i < P.length; i++) if (P[i][1] >= dreq) { pick = P[i]; break; }
        var va = pick ? m3s / (PI * Math.pow(pick[1] / 1000, 2) / 4) : NaN;
        return {
          main: ['Pipe size', pick ? 'DN ' + pick[0] : 'Above DN 400', ''],
          stats: [['Flow', Ls, 'L/s', 2], ['Flow', Ls * 3.6, 'm³/h', 1], ['Tons of refrigeration', v.Q / 3.517, 'TR', 1], ['Actual velocity', va, 'm/s', 2]],
          status: [!!pick, pick ? 'DN ' + pick[0] + ' carries ' + f(Ls, 2) + ' L/s at ' + f(va, 2) + ' m/s, under your ' + f(v.vm) + ' m/s.' : 'Bigger than this table. Split the flow or use a larger main.'],
          steps: [
            'Heat carried by water: Q = ṁ cp ΔT, with cp = 4.186 kJ/kg·K and 1 L of water ≈ 1 kg.',
            'Flow = Q ÷ (4.186 × ΔT) = ' + f(v.Q) + ' ÷ (4.186 × ' + f(v.dT) + ') = ' + u(Ls, 'L/s', 2) + ' = ' + f(Ls * 3.6, 1) + ' m³/h.',
            'Inside diameter for ' + f(v.vm) + ' m/s: d = √(4 Q ÷ π v) = √(4 × ' + f(m3s, 4) + ' ÷ (π × ' + f(v.vm) + ')) = ' + u(dreq, 'mm', 1) + '.',
            pick ? 'Smallest steel pipe (schedule 40) with a bigger bore: DN ' + pick[0] + ', inside ' + pick[1] + ' mm. Velocity = Q ÷ area = ' + u(va, 'm/s', 2) + '.' : 'No pipe in the table is large enough.',
            'Load in tons: ' + f(v.Q) + ' ÷ 3.517 = ' + u(v.Q / 3.517, 'TR', 1) + ' (1 TR = 3.517 kW).'
          ],
          bim: ['Pipe: set <code>Flow</code> on the connector or system to ' + f(Ls, 2) + ' L/s and use <code>Pipe Sizing</code> with a velocity limit of ' + f(v.vm) + ' m/s; Revit reports <code>Velocity</code> per segment.',
                'Pipe type routing preferences: use a segment list with these schedule 40 sizes, so sizing picks real bores.'],
          vals: { Ls: Ls, d: dreq, va: va }
        };
      },
      chk: [['Ls', 'Water flow', 'L/s'], ['d', 'Inside diameter needed', 'mm'], ['va', 'Velocity', 'm/s']]
    },
    vent: {
      i: [['use', 'Space', '', 'off', null, [['off', 'Office'], ['conf', 'Meeting room'], ['cls', 'Classroom (age 9+)']]],
          ['Az', 'Floor area, Az', 'm²', 100], ['Pz', 'People, Pz', '', 10], ['Ez', 'Air distribution effectiveness, Ez', '', 1.0], ['H', 'Ceiling height', 'm', 3.0]],
      run: function (v) {
        var r = { off: [2.5, 0.3], conf: [2.5, 0.3], cls: [5, 0.6] }[v.use], Vbz = r[0] * v.Pz + r[1] * v.Az, Voz = Vbz / v.Ez, ach = Voz * 3.6 / (v.Az * v.H);
        return {
          main: ['Fresh air', Voz, 'L/s', 1],
          stats: [['Fresh air', Voz * 3.6, 'm³/h', 0], ['Per person', Voz / v.Pz, 'L/s', 1], ['Air changes', ach, 'per hour', 2], ['People part', r[0] * v.Pz, 'L/s', 1]],
          status: [true, 'Supply ' + f(Voz, 1) + ' L/s of outdoor air to this zone. This is fresh air only, not the cooling air flow.'],
          steps: [
            'Rates for this space: Rp = ' + r[0] + ' L/s per person and Ra = ' + r[1] + ' L/s per m².',
            'Breathing zone air: Vbz = Rp × Pz + Ra × Az = ' + r[0] + ' × ' + f(v.Pz) + ' + ' + r[1] + ' × ' + f(v.Az) + ' = ' + u(Vbz, 'L/s', 1) + '.',
            'Zone air: Voz = Vbz ÷ Ez = ' + f(Vbz, 1) + ' ÷ ' + f(v.Ez) + ' = ' + u(Voz, 'L/s', 1) + '. Ez = 1.0 for ceiling supply of cool air.',
            'Air changes = ' + f(Voz, 1) + ' L/s × 3.6 ÷ (' + f(v.Az) + ' × ' + f(v.H) + ' m³) = ' + u(ach, 'per hour', 2) + '.'
          ],
          bim: ['Space: <code>Outdoor Air per Person</code> = ' + r[0] + ' L/s, <code>Outdoor Air per Area</code> = ' + r[1] + ' L/s·m², <code>Occupancy</code> = ' + f(v.Pz) + ', so the space reports the same outdoor air.',
                'Fresh air duct: size it for ' + f(Voz, 1) + ' L/s and tag it to the space it serves.'],
          vals: { Vbz: Vbz, Voz: Voz }
        };
      },
      chk: [['Vbz', 'Breathing zone air Vbz', 'L/s'], ['Voz', 'Zone outdoor air Voz', 'L/s']]
    },
    cable: {
      i: [['ph', 'Supply', '', '3', null, [['1', '1 phase 230 V'], ['3', '3 phase 415 V']]],
          ['use', 'Circuit', '', 'oth', null, [['lt', 'Lighting'], ['oth', 'Power']]],
          ['src', 'Fed from', '', 'pub', null, [['pub', 'Public LV'], ['prv', 'Own substation']]],
          ['P', 'Load, P', 'kW', 15], ['pf', 'Power factor, pf', '', 0.9], ['L', 'Cable length, L', 'm', 50],
          ['It', 'Cable rating, It (maker\'s table)', 'A', 32], ['mv', 'Cable mV/A/m (maker\'s table)', 'mV/A/m', 9.5],
          ['Cg', 'Grouping factor, Cg', '', 1.0], ['Ca', 'Ambient factor, Ca', '', 1.0]],
      run: function (v) {
        var V = v.ph === '3' ? 415 : 230, Ib = v.ph === '3' ? v.P * 1000 / (S3 * V * v.pf) : v.P * 1000 / (V * v.pf);
        var In = nextUp(Ib, BREAKERS), Iz = v.It * v.Cg * v.Ca, cI = Ib <= In && In <= Iz;
        var lim = v.src === 'pub' ? (v.use === 'lt' ? 3 : 5) : (v.use === 'lt' ? 6 : 8);
        var Vd = v.mv * Ib * v.L / 1000, Vp = Vd / V * 100, cV = Vp <= lim;
        var mvmax = lim / 100 * V * 1000 / (Ib * v.L), Itmin = In / (v.Cg * v.Ca);
        var msg = cI && cV ? 'Works: the breaker protects the cable, and the drop is within ' + lim + '%.' :
          (!cI ? 'Cable too small for the breaker: choose one rated at least ' + f(Itmin, 1) + ' A in the table. ' : '') +
          (!cV ? 'Voltage drop too high: choose a cable with mV/A/m of ' + f(mvmax, 2) + ' or less.' : '');
        return {
          main: ['Voltage drop', Vp, '% (limit ' + lim + '%)', 2],
          stats: [['Design current Ib', Ib, 'A', 1], ['Breaker In', In, 'A'], ['Cable after derating Iz', Iz, 'A', 1], ['Drop in volts', Vd, 'V', 2]],
          status: [cI && cV, msg],
          steps: [
            'Design current: Ib = ' + (v.ph === '3' ? 'P ÷ (√3 × V × pf) = ' + f(v.P * 1000) + ' ÷ (1.732 × 415 × ' + f(v.pf) + ')' : 'P ÷ (V × pf) = ' + f(v.P * 1000) + ' ÷ (230 × ' + f(v.pf) + ')') + ' = ' + u(Ib, 'A', 1) + '.',
            'Breaker: the next standard size at or above Ib → In = ' + u(In, 'A') + '.',
            'Cable capacity after derating: Iz = It × Cg × Ca = ' + f(v.It) + ' × ' + f(v.Cg) + ' × ' + f(v.Ca) + ' = ' + u(Iz, 'A', 1) + '.',
            'Rule Ib ≤ In ≤ Iz: ' + f(Ib, 1) + ' ≤ ' + In + ' ≤ ' + f(Iz, 1) + ' ' + ok(cI),
            'Voltage drop: Vd = mV/A/m × Ib × L ÷ 1,000 = ' + f(v.mv) + ' × ' + f(Ib, 1) + ' × ' + f(v.L) + ' ÷ 1,000 = ' + u(Vd, 'V', 2) + '.',
            'As a percentage: ' + f(Vd, 2) + ' ÷ ' + V + ' × 100 = ' + u(Vp, '%', 2) + '. Limit for ' + (v.use === 'lt' ? 'lighting' : 'power') + (v.src === 'pub' ? ' fed from a public LV supply: ' : ' fed from your own substation: ') + lim + '% ' + ok(cV),
            'To meet ' + lim + '% at this length, the cable needs mV/A/m ≤ ' + u(mvmax, '', 2) + ' and a table rating It ≥ ' + u(Itmin, 'A', 1) + '.'
          ],
          bim: ['Electrical circuit: <code>Rating</code> = ' + In + ' A, <code>Length</code> = ' + f(v.L) + ' m, <code>Power Factor</code> = ' + f(v.pf) + '. Compare the <code>Voltage Drop</code> Revit reports with ' + f(Vd, 2) + ' V; set the wire type first so it uses the right conductor.',
                'Containment: add the cable to the tray schedule and check fill, so the route has room (see the containment card).'],
          vals: { Ib: Ib, In: In, Vd: Vd, Vp: Vp }
        };
      },
      chk: [['Ib', 'Design current', 'A'], ['Vd', 'Voltage drop', 'V'], ['Vp', 'Voltage drop', '%']]
    },
    light: {
      i: [['L', 'Room length', 'm', 10], ['W', 'Room width', 'm', 8], ['Hm', 'Luminaire to work plane, Hm', 'm', 2.2], ['E', 'Target illuminance', 'lux', 500],
          ['F', 'Lumens per luminaire', 'lm', 4000], ['P', 'Watts per luminaire', 'W', 36], ['UF', 'Utilisation factor, UF', '', 0.6], ['MF', 'Maintenance factor, MF', '', 0.8]],
      run: function (v) {
        var A = v.L * v.W, K = A / (v.Hm * (v.L + v.W)), Nx = v.E * A / (v.F * v.UF * v.MF), N = Math.ceil(Nx - 1e-9);
        var best = null; for (var cc = 1; cc <= N; cc++) { var r2 = Math.ceil(N / cc), sc = cc * r2 / N + 0.5 * Math.abs(Math.log((v.L / cc) / (v.W / r2))); if (!best || sc < best[0] - 1e-9) best = [sc, cc, r2]; }
        var c = best[1], rr = best[2], Na = c * rr, Ea = Na * v.F * v.UF * v.MF / A, lpd = Na * v.P / A;
        return {
          main: ['Luminaires', Na, 'in a ' + c + ' × ' + rr + ' grid'],
          stats: [['Room index K', K, '', 2], ['Average lux', Ea, 'lux', 0], ['Power density', lpd, 'W/m²', 1], ['Spacing', f(v.L / c, 2) + ' × ' + f(v.W / rr, 2), 'm']],
          status: [Ea >= v.E, 'Gives about ' + f(Ea, 0) + ' lux average at ' + f(lpd, 1) + ' W/m².' + (v.L / c > 1.5 * v.Hm || v.W / rr > 1.5 * v.Hm ? ' Spacing is wide for the mounting height: check the maker\'s spacing to height ratio.' : '')],
          steps: [
            'Area = ' + f(v.L) + ' × ' + f(v.W) + ' = ' + u(A, 'm²', 1) + '. Room index K = L W ÷ [Hm (L + W)] = ' + f(A) + ' ÷ [' + f(v.Hm) + ' × ' + f(v.L + v.W) + '] = ' + u(K, '', 2) + '. Read UF for this K from the maker\'s table.',
            'Lumen method: N = E × A ÷ (Φ × UF × MF) = ' + f(v.E) + ' × ' + f(A) + ' ÷ (' + f(v.F) + ' × ' + f(v.UF) + ' × ' + f(v.MF) + ') = ' + f(Nx, 2) + ' → ' + u(N) + '.',
            'Grid: ' + c + ' across the length and ' + rr + ' rows, picked to keep the spacing close to square with few spare fittings → ' + u(Na) + ' luminaires.',
            'Average = N Φ UF MF ÷ A = ' + Na + ' × ' + f(v.F) + ' × ' + f(v.UF) + ' × ' + f(v.MF) + ' ÷ ' + f(A) + ' = ' + u(Ea, 'lux', 0) + '.',
            'Power density = ' + Na + ' × ' + f(v.P) + ' W ÷ ' + f(A) + ' = ' + u(lpd, 'W/m²', 1) + '.'
          ],
          bim: ['Luminaire family: <code>Luminous Flux</code> = ' + f(v.F) + ' lm and <code>Apparent Load</code> ≈ ' + f(v.P) + ' W; space <code>Average Estimated Illumination</code> then reports the lux.',
                'Space: <code>Calculation Workplane</code> at desk height so Hm matches this sheet.'],
          vals: { K: K, N: N, Ea: Ea }
        };
      },
      chk: [['K', 'Room index', ''], ['N', 'Luminaires needed', ''], ['Ea', 'Average illuminance', 'lux']]
    },
    water: {
      i: [['n', 'Flats', '', 100], ['p', 'People per flat', '', 5], ['q', 'Water per person, lpcd', 'L/day', 135],
          ['days', 'Storage, days of demand', '', 1], ['sh', 'Share on the terrace tank', '%', 33], ['fire', 'Fire reserve (if separate rules apply)', 'L', 0],
          ['dep', 'Terrace tank water depth', 'm', 2.0], ['H', 'Pump lift + losses, H', 'm', 45], ['hrs', 'Pumping hours per day', 'h', 6], ['eta', 'Pump efficiency, η', '', 0.6]],
      run: function (v) {
        var Dd = v.n * v.p * v.q, store = Dd * v.days, oht = store * v.sh / 100, sump = store - oht + v.fire;
        var area = oht / 1000 / v.dep, side = Math.sqrt(area), Q = Dd / (v.hrs * 3600), Pw = 1000 * 9.81 * (Q / 1000) * v.H / v.eta;
        var wt = oht * 9.81 / 1000;
        return {
          main: ['Daily demand', Dd / 1000, 'kL per day (KLD)', 1],
          stats: [['Sump', sump / 1000, 'kL', 1], ['Terrace tank', oht / 1000, 'kL', 1], ['Pump flow', Q, 'L/s', 2], ['Pump power', Pw / 1000, 'kW', 2]],
          status: [true, 'Terrace tank about ' + f(side, 1) + ' × ' + f(side, 1) + ' m in plan at ' + f(v.dep) + ' m water depth, plus freeboard.'],
          steps: [
            'Daily demand = flats × people × lpcd = ' + f(v.n) + ' × ' + f(v.p) + ' × ' + f(v.q) + ' = ' + u(Dd, 'L', 0) + ' = ' + u(Dd / 1000, 'kL', 1) + '. lpcd = litres per person per day.',
            'Total storage = demand × days = ' + f(Dd, 0) + ' × ' + f(v.days) + ' = ' + u(store, 'L', 0) + '.',
            'Terrace tank = ' + f(v.sh) + '% of storage = ' + u(oht, 'L', 0) + '. Sump = the rest' + (v.fire ? ' + fire reserve ' + f(v.fire, 0) + ' L' : '') + ' = ' + u(sump, 'L', 0) + '.',
            'Tank plan area = volume ÷ depth = ' + f(oht / 1000, 2) + ' m³ ÷ ' + f(v.dep) + ' m = ' + u(area, 'm²', 2) + ', about ' + f(side, 2) + ' m square.',
            'Pump flow to refill in ' + f(v.hrs) + ' h: Q = ' + f(Dd, 0) + ' ÷ (' + f(v.hrs) + ' × 3,600) = ' + u(Q, 'L/s', 2) + '.',
            'Pump power: P = ρ g Q H ÷ η = 1,000 × 9.81 × ' + f(Q / 1000, 5) + ' × ' + f(v.H) + ' ÷ ' + f(v.eta) + ' = ' + u(Pw / 1000, 'kW', 2) + ' at the shaft. ρ = 1,000 kg/m³, g = 9.81 m/s².'
          ],
          bim: ['Tanks as equipment families with a <code>Capacity</code> parameter: sump ' + f(sump / 1000, 1) + ' kL, terrace tank ' + f(oht / 1000, 1) + ' kL. Pump: flow ' + f(Q, 2) + ' L/s at ' + f(v.H) + ' m head.',
                'Tell the structure team: a full terrace tank weighs about ' + f(wt, 0) + ' kN (' + f(oht / 1000, 1) + ' t of water), before the tank itself.'],
          vals: { Dd: Dd / 1000, oht: oht / 1000, Q: Q, Pw: Pw / 1000 }
        };
      },
      chk: [['Dd', 'Daily demand', 'kL'], ['oht', 'Terrace tank', 'kL'], ['Pw', 'Pump power', 'kW']]
    },
    pue: {
      i: [['it', 'IT load', 'kW', 500], ['cool', 'Cooling (chillers, CRAH, pumps)', 'kW', 250], ['loss', 'UPS and distribution losses', '% of IT', 8],
          ['oth', 'Lighting and other', 'kW', 20], ['area', 'White space area', 'm²', 400]],
      run: function (v) {
        var L = v.it * v.loss / 100, tot = v.it + v.cool + L + v.oth, P = tot / v.it, dens = v.it * 1000 / v.area;
        return {
          main: ['PUE', P, '', 2],
          stats: [['Total facility', tot, 'kW', 0], ['DCiE', 100 / P, '%', 1], ['Overhead', tot - v.it, 'kW', 0], ['IT density', dens, 'W/m²', 0]],
          status: [true, 'For every 1 kW the servers use, the building draws ' + f(P, 2) + ' kW. Lower is better; 1.0 would mean no overhead at all.'],
          steps: [
            'UPS and distribution losses = ' + f(v.loss) + '% × ' + f(v.it) + ' = ' + u(L, 'kW', 1) + '.',
            'Total facility = IT + cooling + losses + other = ' + f(v.it) + ' + ' + f(v.cool) + ' + ' + f(L, 1) + ' + ' + f(v.oth) + ' = ' + u(tot, 'kW', 1) + '.',
            'PUE = total facility ÷ IT = ' + f(tot, 1) + ' ÷ ' + f(v.it) + ' = ' + u(P, '', 2) + '.',
            'DCiE = 1 ÷ PUE × 100 = ' + u(100 / P, '%', 1) + ', the share of power that reaches the IT equipment.',
            'IT density = ' + f(v.it * 1000) + ' W ÷ ' + f(v.area) + ' m² = ' + u(dens, 'W/m²', 0) + '. It sets the cooling per square metre.',
            'This uses power at one moment. The standard PUE is measured with energy (kWh) over a full year, so seasons count.'
          ],
          bim: ['Space: <code>Specified Power Load per area</code> = ' + f(dens, 0) + ' W/m² for the white space, so the cooling load in the model matches the IT load.',
                'Tag CRAH units, UPS and PDUs with their rated kW, so the model can total the overhead behind the PUE.'],
          vals: { tot: tot, P: P }
        };
      },
      chk: [['tot', 'Total facility power', 'kW'], ['P', 'PUE', '']]
    }
  });
  /* bim calculators */
  Object.assign(T, {
    clash: {
      i: [['ins', 'Insulation drawn in the model?', '', 'no', null, [['yes', 'Yes'], ['no', 'No']]],
          ['g', 'Gap measured in the model', 'mm', 120], ['t', 'Insulation thickness', 'mm', 50],
          ['acc', 'Access space needed', 'mm', 100], ['tol', 'Installation tolerance', 'mm', 25]],
      run: function (v) {
        var eff = v.ins === 'yes' ? v.g : v.g - v.t, req = v.acc + v.tol, short = req - eff;
        var kind = eff < 0 ? 'hard' : short > 0 ? 'clear' : 'none';
        var navReq = v.ins === 'yes' ? req : req + v.t;
        return {
          main: [kind === 'hard' ? 'Hard clash' : kind === 'clear' ? 'Clearance clash' : 'Clear', kind === 'none' ? -short : Math.abs(kind === 'hard' ? eff : short), kind === 'hard' ? 'mm overlap' : kind === 'clear' ? 'mm short' : 'mm to spare', 0],
          stats: [['Real gap', eff, 'mm', 0], ['Gap needed', req, 'mm', 0], ['Test tolerance to set', navReq, 'mm', 0]],
          status: [kind === 'none', kind === 'hard' ? 'The insulated pipe overlaps the other element. Reroute one of them.' : kind === 'clear' ? 'It fits, but not with room to install and maintain it.' : 'Enough room to install and maintain it.'],
          steps: [
            v.ins === 'yes' ? 'Insulation is drawn, so the measured gap is already the real gap: ' + u(eff, 'mm', 0) + '.' : 'Insulation is not drawn, so take it off the measured gap: ' + f(v.g) + ' − ' + f(v.t) + ' = ' + u(eff, 'mm', 0) + '.',
            'Gap needed = access + tolerance = ' + f(v.acc) + ' + ' + f(v.tol) + ' = ' + u(req, 'mm', 0) + '.',
            eff < 0 ? 'The real gap is negative, so the solids overlap: a <b>hard clash</b>.' : 'Compare: ' + f(eff, 0) + (short > 0 ? ' < ' : ' ≥ ') + f(req, 0) + ' mm → ' + (short > 0 ? 'a <b>clearance clash</b>, ' + f(short, 0) + ' mm short.' : 'clear, with ' + f(-short, 0) + ' mm to spare.'),
            'In a clearance test, the tolerance you set is measured from the modelled surfaces, so it must include anything not drawn: ' + (v.ins === 'yes' ? f(req, 0) : f(req, 0) + ' + ' + f(v.t) + ' insulation = ' + f(navReq, 0)) + ' mm.'
          ],
          bim: ['Navisworks Clash Detective: test type <code>Clearance</code>, <code>Tolerance</code> = ' + f(navReq, 0) + ' mm for this pair of systems. Keep a separate <code>Hard</code> test for overlaps.',
                'Better still, turn insulation on in the exported model so every test sees the real outside size.'],
          vals: { eff: eff, req: req, nav: navReq }
        };
      },
      chk: [['eff', 'Real gap', 'mm'], ['req', 'Gap needed', 'mm'], ['nav', 'Clearance test tolerance', 'mm']]
    },
    coord: {
      i: [['E0', 'Project zero: Easting', 'm', 1000], ['N0', 'Project zero: Northing', 'm', 2000], ['Z0', 'Project zero: elevation', 'm', 545],
          ['th', 'Project north from true north (clockwise)', '°', 30], ['x', 'Point in the model: x', 'm', 25], ['y', 'Point in the model: y', 'm', 10], ['z', 'Point in the model: z', 'm', 3.6]],
      run: function (v) {
        var t = v.th * PI / 180, c = Math.cos(t), s = Math.sin(t), E = v.E0 + v.x * c + v.y * s, N = v.N0 - v.x * s + v.y * c, Z = v.Z0 + v.z;
        return {
          main: ['Site coordinates', f(E, 3) + ' E, ' + f(N, 3) + ' N', ''],
          stats: [['Easting', E, 'm', 3], ['Northing', N, 'm', 3], ['Elevation', Z, 'm', 3], ['Plan distance from zero', Math.hypot(v.x, v.y), 'm', 3]],
          status: [true, 'Check this against one surveyed control point before you trust it: a wrong sign on the angle mirrors the turn.'],
          steps: [
            'Angle θ = ' + f(v.th) + '°: cos θ = ' + f(c, 4) + ', sin θ = ' + f(s, 4) + '.',
            'Turn the model axes to true north: E = E0 + x cos θ + y sin θ = ' + f(v.E0) + ' + ' + f(v.x) + ' × ' + f(c, 4) + ' + ' + f(v.y) + ' × ' + f(s, 4) + ' = ' + u(E, 'm', 3) + '.',
            'N = N0 − x sin θ + y cos θ = ' + f(v.N0) + ' − ' + f(v.x) + ' × ' + f(s, 4) + ' + ' + f(v.y) + ' × ' + f(c, 4) + ' = ' + u(N, 'm', 3) + '.',
            'Elevation = Z0 + z = ' + f(v.Z0) + ' + ' + f(v.z) + ' = ' + u(Z, 'm', 3) + '.',
            'The distance from zero stays the same after the turn: √(x² + y²) = ' + f(Math.hypot(v.x, v.y), 3) + ' m. Use it as a quick check.'
          ],
          bim: ['Revit: set the <code>Survey Point</code> <code>N/S</code>, <code>E/W</code> and <code>Elev</code>, and <code>Angle to True North</code> = ' + f(v.th) + '°, then share coordinates to every linked model.',
                'Check with a <code>Spot Coordinate</code> set to report from the survey point at a known control point. Export IFC with shared coordinates.'],
          vals: { E: E, N: N, Z: Z }
        };
      },
      chk: [['E', 'Easting', 'm'], ['N', 'Northing', 'm'], ['Z', 'Elevation', 'm']]
    },
    levels: {
      i: [['Z0', 'Project zero above datum', 'm', 545.0], ['FFL', 'Floor level above project zero', 'mm', 3600], ['fin', 'Floor finish thickness', 'mm', 50], ['G', 'Ground level above project zero', 'mm', -450]],
      run: function (v) {
        var SSL = v.FFL - v.fin, Fa = v.Z0 + v.FFL / 1000, Sa = v.Z0 + SSL / 1000, hg = v.FFL - v.G;
        return {
          main: ['Finished floor level', Fa, 'm above datum', 3],
          stats: [['FFL, project', '+' + f(v.FFL / 1000, 3), 'm'], ['SSL, project', (SSL >= 0 ? '+' : '') + f(SSL / 1000, 3), 'm'], ['SSL above datum', Sa, 'm', 3], ['Above ground', hg, 'mm', 0]],
          status: [true, 'Architects mark FFL ' + f(Fa, 3) + ' m; the structure is cast to SSL ' + f(Sa, 3) + ' m.'],
          steps: [
            'Structural slab level SSL = FFL − finish = ' + f(v.FFL) + ' − ' + f(v.fin) + ' = ' + u(SSL, 'mm', 0) + ' above project zero.',
            'FFL above datum = ' + f(v.Z0, 3) + ' + ' + f(v.FFL / 1000, 3) + ' = ' + u(Fa, 'm', 3) + '.',
            'SSL above datum = ' + f(v.Z0, 3) + ' + ' + f(SSL / 1000, 3) + ' = ' + u(Sa, 'm', 3) + '.',
            'Height above ground = ' + f(v.FFL) + ' − (' + f(v.G) + ') = ' + u(hg, 'mm', 0) + '.'
          ],
          bim: ['Architectural level <code>Elevation</code> = ' + f(v.FFL) + ' mm; a separate structural level at ' + f(SSL) + ' mm, so both models share one datum.',
                'Level type <code>Elevation Base</code> = Survey Point shows ' + f(Fa, 3) + ' m on sections; Project Base Point shows +' + f(v.FFL / 1000, 3) + '.'],
          vals: { SSL: SSL, Fa: Fa, Sa: Sa }
        };
      },
      chk: [['SSL', 'SSL above project zero', 'mm'], ['Fa', 'FFL above datum', 'm'], ['Sa', 'SSL above datum', 'm']]
    },
    scale: {
      i: [['sh', 'Sheet', '', 'A1', null, [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4']]],
          ['X', 'Drawing width on site', 'm', 60], ['Y', 'Drawing depth on site', 'm', 35], ['tb', 'Title block strip', 'mm', 180], ['mg', 'Margin each side', 'mm', 10]],
      run: function (v) {
        var S = { A0: [1189, 841], A1: [841, 594], A2: [594, 420], A3: [420, 297], A4: [297, 210] }[v.sh];
        var uw = S[0] - 2 * v.mg - v.tb, uh = S[1] - 2 * v.mg, need = Math.max(v.X * 1000 / uw, v.Y * 1000 / uh);
        var std = [1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 1250, 2000, 2500, 5000, 10000], n = nextUp(need, std);
        var pw = v.X * 1000 / n, ph = v.Y * 1000 / n;
        return {
          main: ['Scale', '1 : ' + f(n, 0), ''],
          stats: [['Drawing space', f(uw, 0) + ' × ' + f(uh, 0), 'mm'], ['Smallest scale that fits', '1 : ' + f(need, 0), ''], ['Drawn size', f(pw, 0) + ' × ' + f(ph, 0), 'mm'], ['Space used', pw * ph / (uw * uh) * 100, '%', 0]],
          status: [uw > 0 && uh > 0, uw > 0 && uh > 0 ? 'Use 1:' + f(n, 0) + ' on ' + v.sh + '. A tighter fit needs a bigger sheet or a matchline.' : 'Title block and margins are larger than the sheet.'],
          steps: [
            v.sh + ' sheet is ' + S[0] + ' × ' + S[1] + ' mm (landscape). Drawing space = (' + S[0] + ' − 2 × ' + f(v.mg) + ' − ' + f(v.tb) + ') × (' + S[1] + ' − 2 × ' + f(v.mg) + ') = ' + f(uw, 0) + ' × ' + f(uh, 0) + ' mm.',
            'Scale needed across = ' + f(v.X * 1000) + ' ÷ ' + f(uw, 0) + ' = ' + f(v.X * 1000 / uw, 1) + '; down = ' + f(v.Y * 1000) + ' ÷ ' + f(uh, 0) + ' = ' + f(v.Y * 1000 / uh, 1) + '. Take the larger: 1:' + f(need, 1) + '.',
            'Next standard scale up: <b>1:' + f(n, 0) + '</b>. Drawn size = ' + f(pw, 0) + ' × ' + f(ph, 0) + ' mm.'
          ],
          bim: ['View: <code>View Scale</code> = 1 : ' + f(n, 0) + ' and set the <code>Crop Region</code> to the area you need; Revit sizes text and tags to the scale for you.',
                'Make a view template for this scale, so line weights and detail level stay the same on every sheet.'],
          vals: { need: need, n: n }
        };
      },
      chk: [['n', 'Scale (1 : n)', '']]
    },
    units: {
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
                     : ['Inches = ' + f(v.mm) + ' ÷ 25.4 = ' + u(totIn, 'in', 4) + '.', 'Feet = whole part of ' + f(totIn, 3) + ' ÷ 12 = ' + F + '; left over ' + f(totIn - F * 12, 4) + ' in.', 'Round the inches to the nearest 1/' + den + ': ' + txt + '.'],
          bim: ['Revit <code>Project Units</code> → Length: millimetres, or feet and fractional inches with rounding 1/' + den + '″. Revit stores lengths in feet inside, so typed values convert exactly.',
                'Linking an imperial model? Check a known dimension after linking, and set IFC export units to match the receiving team.'],
          vals: { mm: mm, inch: totIn }
        };
      },
      chk: [['mm', 'Length', 'mm'], ['inch', 'Total inches', 'in']]
    },
    scan: {
      i: [['s10', 'Point spacing at 10 m (scanner setting)', 'mm', 6.3], ['D', 'Distance to the surface', 'm', 15], ['a', 'Angle off square to the surface', '°', 30], ['feat', 'Smallest feature to model', 'mm', 25]],
      run: function (v) {
        var s = v.s10 * v.D / 10, ca = Math.cos(v.a * PI / 180), ss = s / ca, den = 1e6 / (s * ss), need = v.feat / 2, Dmax = 10 * need * ca / v.s10;
        return {
          main: ['Spacing on the surface', ss, 'mm', 1],
          stats: [['Spacing square on', s, 'mm', 1], ['Points per m²', den, '', 0], ['Spacing you want', need, 'mm', 1], ['Farthest scan position', Dmax, 'm', 1]],
          status: [ss <= need + 1e-9, ss <= need + 1e-9 ? 'Dense enough to pick out a ' + f(v.feat) + ' mm feature from here.' : 'Too sparse here. Move within ' + f(Dmax, 1) + ' m, face the surface more squarely, or use a finer setting.'],
          steps: [
            'Spacing grows with distance: s = s10 × D ÷ 10 = ' + f(v.s10) + ' × ' + f(v.D) + ' ÷ 10 = ' + u(s, 'mm', 1) + '.',
            'At an angle the points stretch along the surface: s ÷ cos α = ' + f(s, 1) + ' ÷ ' + f(ca, 3) + ' = ' + u(ss, 'mm', 1) + '.',
            'Density ≈ 1,000,000 ÷ (' + f(s, 1) + ' × ' + f(ss, 1) + ') = ' + u(den, 'points per m²', 0) + '.',
            'Rule of thumb: at least two points across the smallest feature, so spacing ≤ ' + f(v.feat) + ' ÷ 2 = ' + u(need, 'mm', 1) + ' ' + ok(ss <= need + 1e-9),
            'Farthest position for that: D = 10 × ' + f(need, 1) + ' × ' + f(ca, 3) + ' ÷ ' + f(v.s10) + ' = ' + u(Dmax, 'm', 1) + '.'
          ],
          bim: ['Link the registered scan to Revit as a <code>Point Cloud</code> (RCP) by shared coordinates, so model and scan line up.',
                'Record the accuracy you modelled to in the model as a parameter on each element, so users know how far to trust it.'],
          vals: { s: s, ss: ss, Dmax: Dmax }
        };
      },
      chk: [['ss', 'Spacing on the surface', 'mm'], ['Dmax', 'Farthest scan position', 'm']]
    }
  });
  /* fm calculators */
  Object.assign(T, {
    mtbf: {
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
          status: [cA, cA ? 'Meets the ' + f(v.tgt) + '% target.' : 'Below the ' + f(v.tgt) + '% target. Cut repair time (spares, skills, access) or failures (root cause analysis, PPM).'],
          steps: [
            'MTBF = operating hours ÷ failures = ' + f(v.run) + ' ÷ ' + f(v.nf) + ' = ' + u(M, 'h', 0) + '. Count only the hours the asset was meant to run.',
            'MTTR = repair hours ÷ repairs = ' + f(v.rep) + ' ÷ ' + f(v.nf) + ' = ' + u(R, 'h', 1) + '. Each failure is taken as one repair.',
            'Availability A = MTBF ÷ (MTBF + MTTR) = ' + f(M, 0) + ' ÷ (' + f(M, 0) + ' + ' + f(R, 1) + ') = ' + u(A, '%', 2) + '. Target ' + f(v.tgt) + '% ' + ok(cA),
            'To meet the target at this MTTR: MTBF ≥ MTTR × target ÷ (100 − target) = ' + f(R, 1) + ' × ' + f(v.tgt) + ' ÷ ' + f(100 - v.tgt, 2) + ' = ' + u(need, 'h', 0) + '.',
            'Over a full year of 8,760 h this availability leaves (1 − A) × 8,760 = ' + u(down, 'h', 0) + ' of downtime.',
            'This is inherent availability: it counts repair time only. Waiting for parts, permits or a vendor adds downtime, so the availability users see is lower.'
          ],
          bim: ['Link each CMMS asset to its model element through the COBie <code>Component</code> name or tag, so failures and repairs build up against the right pump or AHU.',
                'Log every breakdown as a work order with start and finish times. MTBF and MTTR then come from the CMMS history, not from memory.'],
          vals: { M: M, R: R, A: A }
        };
      },
      chk: [['M', 'MTBF', 'h'], ['R', 'MTTR', 'h'], ['A', 'Availability', '%']]
    },
    ppm: {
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
        var spare = nt * v.prod - tot;
        return {
          main: ['Technicians for PPM', nt, nt === 1 ? 'technician' : 'technicians', 0],
          stats: [['Total PPM', tot, 'h/yr', 0], ['Listed assets', listed, 'h/yr', 0], ['Before rounding', ex, 'technicians', 2], ['Spare capacity', spare, 'h/yr', 0]],
          status: [true, f(nt, 0) + ' technician' + (nt === 1 ? '' : 's') + ' for planned work alone, with ' + f(spare, 0) + ' h a year left for breakdowns. Statutory tests by vendors, shift cover and reactive work are extra.'],
          steps: rows.map(function (r, k) {
            return r[0] + ': ' + f(r[1]) + ' × ' + f(r[2]) + ' min × ' + f(r[3]) + ' visits = ' + f(r[1] * r[2] * r[3], 0) + ' min = ' + u(hrs[k], 'h/yr', 1) + '.';
          }).concat([
            'Total PPM = Σ (task time × assets × visits) = ' + hrs.map(function (h) { return f(h, 1); }).join(' + ') + ' + ' + f(v.oth) + ' other = ' + u(tot, 'h/yr', 0) + '.',
            'Technicians = total PPM ÷ productive hours = ' + f(tot, 0) + ' ÷ ' + f(v.prod) + ' = ' + f(ex, 2) + ', rounded up to ' + u(nt, '', 0) + ' (people come whole).',
            'Productive hours are what is left of the paid year after leave, holidays, training and travel. The card example is 2,400 h gross × 0.75 = 1,800 h; use your own figure.'
          ]),
          bim: ['Count assets from a Revit schedule of <code>Mechanical Equipment</code> grouped by type, and check the count against the asset register before you size the team.',
                'COBie <code>Job</code> rows hold each task with its frequency and duration per asset type; the CMMS turns them into recurring work orders for every component.'],
          vals: { tot: tot, ex: ex, nt: nt }
        };
      },
      chk: [['tot', 'Total PPM hours', 'h/yr'], ['ex', 'Technicians before rounding', '']]
    },
    lcc: {
      i: [['cap', 'Capital cost', '₹ lakh', 100], ['run', 'Running cost per year', '₹ lakh/yr', 10],
          ['n', 'Study period, n', 'years', 20], ['r', 'Real discount rate, r', '%', 6]],
      run: function (v) {
        if (v.n <= 0 || v.r <= -100) return null;
        function af(rp) { var r = rp / 100; return Math.abs(r) < 1e-12 ? v.n : (1 - Math.pow(1 + r, -v.n)) / r; }
        var AF = af(v.r), PV = v.run * AF, L = v.cap + PV, raw = v.run * v.n;
        var lo = v.cap + v.run * af(v.r - 2), hi = v.cap + v.run * af(v.r + 2), sh = 100 * PV / L;
        return {
          main: ['Life-cycle cost', L, '₹ lakh, present value', 1],
          stats: [['Annuity factor', AF, '', 2], ['PV of running cost', PV, '₹ lakh', 1], ['Running share', sh, '% of LCC', 0], ['Undiscounted total', v.cap + raw, '₹ lakh', 1]],
          status: [true, 'Compare options on the same study period and rate: the lowest life-cycle cost wins. Running cost is ' + f(sh, 0) + '% of this one.'],
          steps: [
            'Rate as a decimal: r = ' + f(v.r) + ' ÷ 100 = ' + f(v.r / 100, 4) + '.',
            Math.abs(v.r) < 1e-12 ? 'At r = 0 nothing is discounted, so AF = n = ' + u(AF, '', 2) + '.' :
              'Annuity factor: AF = (1 − (1 + r)<sup>−n</sup>) ÷ r = (1 − ' + f(1 + v.r / 100, 4) + '<sup>−' + f(v.n) + '</sup>) ÷ ' + f(v.r / 100, 4) + ' = (1 − ' + f(Math.pow(1 + v.r / 100, -v.n), 4) + ') ÷ ' + f(v.r / 100, 4) + ' = ' + u(AF, '', 2) + '.',
            'Present value of running cost = annual cost × AF = ' + f(v.run) + ' × ' + f(AF, 2) + ' = ' + u(PV, '₹ lakh', 1) + '.',
            'Life-cycle cost = capital + PV of running cost = ' + f(v.cap) + ' + ' + f(PV, 1) + ' = ' + u(L, '₹ lakh', 1) + '.',
            'Without discounting the running cost would be ' + f(v.run) + ' × ' + f(v.n) + ' = ' + f(raw, 1) + ' lakh. Discounting brings it to ' + f(PV, 1) + ' lakh, because money spent later is worth less today.',
            'Sensitivity: at r = ' + f(v.r - 2) + '% the LCC is ' + u(lo, '₹ lakh', 1) + '; at r = ' + f(v.r + 2) + '% it is ' + u(hi, '₹ lakh', 1) + '. If two options swap places across this range, the choice depends on the rate.'
          ],
          bim: ['COBie <code>Type</code> rows carry <code>ReplacementCost</code> and <code>ExpectedLife</code>, so the life-cycle model can read cost and life for each asset type from the handover data.',
                'Keep each option as a separate design option or type, with its capital and running cost as type parameters, so the comparison is traceable to the model.'],
          vals: { AF: AF, PV: PV, L: L }
        };
      },
      chk: [['AF', 'Annuity factor', ''], ['PV', 'PV of running cost', '₹ lakh'], ['L', 'Life-cycle cost', '₹ lakh']]
    },
    eui: {
      i: [['kwh', 'Annual energy (all meters)', 'kWh/yr', 1980000], ['A', 'Floor area (state gross or carpet)', 'm²', 12000],
          ['ef', 'Grid emission factor (Check CEA)', 'kgCO₂/kWh', 0.716], ['bm', 'Benchmark EUI from the BEE table (0 = none)', 'kWh/m²/yr', 0]],
      run: function (v) {
        if (v.A <= 0 || v.kwh < 0 || v.ef < 0 || v.bm < 0) return null;
        var E = v.kwh / v.A, kg = v.kwh * v.ef, t = kg / 1000, ci = kg / v.A, has = v.bm > 0, d = has ? 100 * (E - v.bm) / v.bm : 0;
        return {
          main: ['EUI', E, 'kWh/m²/yr', 0],
          stats: [['Operational carbon', t, 'tCO₂/yr', 0], ['Carbon intensity', ci, 'kgCO₂/m²/yr', 1], ['Energy per day', v.kwh / 365, 'kWh', 0], ['Against benchmark', has ? (d > 0 ? '+' : '') + f(d, 1) + '%' : 'not set', '']],
          status: [!has || E <= v.bm, has ? (E <= v.bm ? 'At or below the benchmark you entered, by ' + f(-d, 1) + '%. Indicative only: compare the same area basis, building type and climate.' : 'Above the benchmark you entered, by ' + f(d, 1) + '%. Indicative only: look at the biggest sub-meters first.') :
            'Enter the BEE star rating band for your building type and climate to place this EUI. Bands are not given here: Check the current BEE table.'],
          steps: [
            'EUI = annual energy ÷ floor area = ' + f(v.kwh) + ' ÷ ' + f(v.A) + ' = ' + u(E, 'kWh/m²/yr', 1) + '. State the area basis with the result.',
            'Carbon = energy × emission factor = ' + f(v.kwh) + ' × ' + f(v.ef, 3) + ' = ' + u(kg, 'kgCO₂', 0) + ' = ' + u(t, 'tCO₂/yr', 0) + '.',
            'Carbon intensity = ' + f(kg, 0) + ' ÷ ' + f(v.A) + ' = ' + u(ci, 'kgCO₂/m²/yr', 1) + '.',
            has ? 'Against your benchmark: (' + f(E, 1) + ' − ' + f(v.bm) + ') ÷ ' + f(v.bm) + ' × 100 = ' + u(d, '%', 1) + '.' : '',
            'The grid factor comes from the CEA CO₂ Baseline Database and covers CO₂ only. 0.716 kgCO₂/kWh is a starting value; Check the latest edition. Diesel from DG sets needs its own factor, added as a separate line.'
          ],
          bim: ['Floor area: use one Revit <code>Area Scheme</code> (for example Gross Building) every year, so the EUI is not changed by a new way of measuring.',
                'Model each energy meter and sub-meter as an asset with the systems it serves, so the CMMS or BMS can split energy by system and spot the biggest user.'],
          vals: { E: E, t: t }
        };
      },
      chk: [['E', 'EUI', 'kWh/m²/yr'], ['t', 'Operational carbon', 'tCO₂/yr']]
    }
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
