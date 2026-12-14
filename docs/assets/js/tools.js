/* bimdocs calculators (samples). Results update as you type. Every result shows its working, a BIM note and a check mode. */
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
  var T = {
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

    duct: {
      i: [['Qs', 'Sensible heat, Qs', 'kW', 6], ['dT', 'Room − supply, ΔT', 'K', 10], ['v', 'Target velocity', 'm/s', 5],
          ['h', 'Duct depth (fixed)', 'mm', 250], ['t', 'Insulation', 'mm', 25], ['a', 'Access space each side', 'mm', 100]],
      run: function (v) {
        var V = v.Qs / (1.2 * 1.005 * v.dT), A = V / v.v, w = Math.ceil(A * 1e6 / v.h / 50) * 50, va = V / (w * v.h / 1e6);
        var De = 1.30 * Math.pow(w * v.h, 0.625) / Math.pow(w + v.h, 0.25), ar = Math.max(w, v.h) / Math.min(w, v.h);
        var ow = w + 2 * v.t, oh = v.h + 2 * v.t;
        return {
          main: ['Duct size', f(w, 0) + ' × ' + f(v.h, 0), 'mm'],
          stats: [['Air flow', V * 1000, 'L/s', 0], ['Actual velocity', va, 'm/s', 2], ['Round equivalent De', De, 'mm', 0], ['Outside, with insulation', f(ow, 0) + ' × ' + f(oh, 0), 'mm']],
          status: [ar <= 4, ar <= 4 ? 'Works. Aspect ratio ' + f(ar, 1) + ' : 1.' : 'Aspect ratio ' + f(ar, 1) + ' : 1 is high. A deeper duct would use less sheet and lose less pressure.'],
          steps: [
            'Air flow: V = Qs ÷ (ρ × cp × ΔT) = ' + f(v.Qs) + ' ÷ (1.2 × 1.005 × ' + f(v.dT) + ') = ' + u(V, 'm³/s', 3) + ' = ' + u(V * 1000, 'L/s', 0) + ' (' + f(V * 2118.88, 0) + ' CFM). ρ = air density, 1.2 kg/m³; cp = specific heat, 1.005 kJ/kg·K.',
            'Area: A = V ÷ v = ' + f(V, 3) + ' ÷ ' + f(v.v) + ' = ' + u(A, 'm²', 4) + '.',
            'Width for a ' + f(v.h) + ' mm depth: ' + f(A * 1e6, 0) + ' ÷ ' + f(v.h) + ' = ' + f(A * 1e6 / v.h, 0) + ' mm, rounded up to 50 mm → ' + u(w, 'mm', 0) + '.',
            'Actual velocity = ' + f(V, 3) + ' ÷ (' + f(w / 1000, 3) + ' × ' + f(v.h / 1000, 3) + ') = ' + u(va, 'm/s', 2) + '.',
            'Round equivalent (Huebscher): De = 1.30 (ab)^0.625 ÷ (a + b)^0.25 = ' + u(De, 'mm', 0) + '. Use it to read friction from a round duct chart.',
            'Outside size with ' + f(v.t) + ' mm insulation = ' + f(w) + ' + 2 × ' + f(v.t) + ' by ' + f(v.h) + ' + 2 × ' + f(v.t) + ' = ' + u(ow, '', 0) + ' × ' + u(oh, 'mm', 0) + '.'
          ],
          bim: ['Duct: <code>Width</code> = ' + f(w, 0) + ' mm, <code>Height</code> = ' + f(v.h, 0) + ' mm, <code>Insulation Thickness</code> = ' + f(v.t) + ' mm. Air terminals carry <code>Flow</code> = ' + f(V * 1000, 0) + ' L/s in total.',
                'Clearance zone for clash checks: ' + f(ow + 2 * v.a, 0) + ' × ' + f(oh + v.a, 0) + ' mm (outside size plus ' + f(v.a) + ' mm each side and below for hangers and access).'],
          vals: { V: V * 1000, w: w, va: va, De: De }
        };
      },
      chk: [['V', 'Air flow', 'L/s'], ['va', 'Velocity in the duct', 'm/s'], ['De', 'Round equivalent', 'mm']]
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
  };

  function build(host) {
    var id = host.dataset.tool, C = T[id]; if (!C || host.dataset.built) return; host.dataset.built = '1';
    var h = '<div class="tl-mode" role="group" aria-label="Mode"><button type="button" class="seg on" data-mode="calc" aria-pressed="true">Calculate</button><button type="button" class="seg" data-mode="chk" aria-pressed="false">Check numbers</button><span class="sp"></span><button type="button" class="tl-reset">Reset</button></div><div class="tl-in">';
    C.i.forEach(function (x) {
      if (x[5]) {
        h += '<div class="tl-f tl-c"><span class="lb">' + x[1] + '</span><div class="segs" role="group" aria-label="' + x[1] + '">';
        x[5].forEach(function (o) { h += '<button type="button" class="seg' + (o[0] === x[3] ? ' on' : '') + '" data-k="' + x[0] + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === x[3]) + '">' + o[1] + '</button>'; });
        h += '</div></div>';
      } else {
        h += '<label class="tl-f"><span class="lb">' + x[1] + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-k="' + x[0] + '" value="' + x[3] + '"><i>' + x[2] + '</i></span></label>';
      }
    });
    h += '</div><div class="tl-chk" hidden><p class="lb">Enter the answers you were given. I compare each with the working below (within 2%).</p><div class="tl-in">';
    C.chk.forEach(function (c) { h += '<label class="tl-f"><span class="lb">Their ' + c[1].toLowerCase() + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-c="' + c[0] + '"><i>' + c[2] + '</i></span></label>'; });
    h += '</div><ul class="tl-cres" aria-live="polite"></ul></div>';
    h += '<div class="tl-out" aria-live="polite"><div class="tl-main"><span class="ml"></span><b class="mv"></b><i class="mu"></i></div><p class="tl-st"></p><div class="tl-stats"></div></div>';
    h += '<details class="tl-d" open><summary>Show the working</summary><ol class="tl-steps"></ol></details>';
    h += '<details class="tl-d"><summary>In BIM</summary><ul class="tl-bim"></ul></details>';
    host.innerHTML = h;
    var defs = {}; C.i.forEach(function (x) { defs[x[0]] = x[3]; });
    var state = {}; for (var k in defs) state[k] = defs[k];
    function q(s) { return host.querySelector(s); }
    function run() {
      var v = {};
      C.i.forEach(function (x) { v[x[0]] = x[5] ? state[x[0]] : parseFloat(host.querySelector('input[data-k="' + x[0] + '"]').value); });
      var bad = C.i.some(function (x) { return !x[5] && !isFinite(v[x[0]]); });
      var r; try { r = bad ? null : C.run(v); } catch (e) { r = null; }
      if (!r) { q('.mv').textContent = '–'; q('.tl-st').textContent = 'Fill in every field with a number.'; q('.tl-st').className = 'tl-st'; return; }
      q('.ml').textContent = r.main[0]; q('.mv').textContent = typeof r.main[1] === 'number' ? f(r.main[1], r.main[3]) : r.main[1]; q('.mu').textContent = r.main[2] || '';
      var st = q('.tl-st'); st.textContent = r.status[1]; st.className = 'tl-st ' + (r.status[0] ? 'good' : 'bad');
      q('.tl-stats').innerHTML = r.stats.map(function (s) { return '<div><span>' + s[0] + '</span><b>' + (typeof s[1] === 'number' ? f(s[1], s[3]) : s[1]) + '</b><i>' + (s[2] || '') + '</i></div>'; }).join('');
      q('.tl-steps').innerHTML = r.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('');
      q('.tl-bim').innerHTML = r.bim.map(function (s) { return '<li>' + s + '</li>'; }).join('');
      var cres = '';
      C.chk.forEach(function (c) {
        var inp = host.querySelector('input[data-c="' + c[0] + '"]'), x = parseFloat(inp.value), y = r.vals[c[0]];
        if (!isFinite(x)) return;
        var good = Math.abs(x - y) <= Math.max(Math.abs(y) * 0.02, 1e-6);
        cres += '<li class="' + (good ? 'good' : 'bad') + '"><b>' + (good ? 'Agrees' : 'Differs') + '</b> ' + c[1] + ': they have ' + f(x) + ' ' + c[2] + ', the working gives ' + f(y) + ' ' + c[2] + (good ? '.' : '. Open the working to see which step differs.') + '</li>';
      });
      q('.tl-cres').innerHTML = cres;
    }
    host.addEventListener('input', run);
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mode) {
        host.querySelectorAll('[data-mode]').forEach(function (m) { var on = m === b; m.classList.toggle('on', on); m.setAttribute('aria-pressed', on); });
        q('.tl-chk').hidden = b.dataset.mode !== 'chk'; return;
      }
      if (b.classList.contains('tl-reset')) {
        C.i.forEach(function (x) { state[x[0]] = x[3]; if (!x[5]) host.querySelector('input[data-k="' + x[0] + '"]').value = x[3]; });
        host.querySelectorAll('.segs .seg').forEach(function (s) { var on = state[s.dataset.k] === s.dataset.v; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
        host.querySelectorAll('input[data-c]').forEach(function (i) { i.value = ''; });
        run(); return;
      }
      if (b.dataset.k) {
        state[b.dataset.k] = b.dataset.v;
        b.parentNode.querySelectorAll('.seg').forEach(function (s) { var on = s === b; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
        run();
      }
    });
    run();
  }
  window.BD_TOOLS = T;
  function scan() { document.querySelectorAll('[data-tool]').forEach(build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
