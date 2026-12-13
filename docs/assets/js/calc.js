/* bimdocs live calculators: type the inputs, the answer updates as you type.
   Each formula card in the calculations course gets one. Inputs carry their unit; every symbol is named. */
(function () {
  var S3 = Math.sqrt(3), PI = Math.PI;
  // key: card id. i: inputs [symbol, meaning, unit, default]. o: outputs [label, unit, function(v)]
  var R = {
    'calculations:2.5': { f: 'W = m × g', i: [['m', 'mass', 'kg', 1000]], o: [['W, weight', 'N', function (v) { return v.m * 9.81; }], ['W, weight', 'kN', function (v) { return v.m * 9.81 / 1000; }]] },
    'calculations:2.6': { f: 'p = F ÷ A', i: [['F', 'force', 'kN', 100], ['A', 'area it acts on', 'm²', 2]], o: [['p, pressure', 'kPa', function (v) { return v.F / v.A; }]] },
    'calculations:2.10': { f: 'c = √(a² + b²)', i: [['a', 'side opposite the angle', 'm', 3], ['b', 'side next to the angle', 'm', 4]], o: [['c, the long side', 'm', function (v) { return Math.hypot(v.a, v.b); }], ['θ, the angle', '°', function (v) { return Math.atan2(v.a, v.b) * 180 / PI; }]] },
    'calculations:2.11': { f: '% = rise ÷ run × 100', i: [['rise', 'rise', 'm', 1], ['run', 'run (horizontal)', 'm', 12]], o: [['slope', '%', function (v) { return v.rise / v.run * 100; }], ['1 in n, n =', '', function (v) { return v.run / v.rise; }], ['angle', '°', function (v) { return Math.atan(v.rise / v.run) * 180 / PI; }]] },
    'calculations:3.3': { f: 'A = πD² ÷ 4', i: [['D', 'diameter', 'm', 1.2]], o: [['A, area', 'm²', function (v) { return PI * v.D * v.D / 4; }], ['circumference', 'm', function (v) { return PI * v.D; }]] },
    'calculations:3.7': { f: 'V = πr²h', i: [['D', 'diameter (D = 2r)', 'm', 2], ['h', 'height', 'm', 1.5]], o: [['V, volume', 'm³', function (v) { return PI * v.D * v.D / 4 * v.h; }], ['V, volume', 'litres', function (v) { return PI * v.D * v.D / 4 * v.h * 1000; }]] },
    'calculations:4.6': { f: 'n = wall volume × 500', i: [['L', 'wall length', 'm', 4], ['H', 'wall height', 'm', 3], ['t', 'wall thickness', 'm', 0.23]], o: [['wall volume', 'm³', function (v) { return v.L * v.H * v.t; }], ['bricks, before openings and wastage', '', function (v) { return v.L * v.H * v.t * 500; }]] },
    'calculations:4.10': { f: 'kg = D² ÷ 162 × L', i: [['D', 'bar diameter', 'mm', 12], ['L', 'total length', 'm', 12]], o: [['weight per metre', 'kg/m', function (v) { return v.D * v.D / 162; }], ['weight', 'kg', function (v) { return v.D * v.D / 162 * v.L; }]] },
    'calculations:6.2': { f: 'DL = γ × t', i: [['γ', 'unit weight (RCC 25)', 'kN/m³', 25], ['t', 'thickness', 'mm', 150]], o: [['DL, dead load', 'kN/m²', function (v) { return v['γ'] * v.t / 1000; }]] },
    'calculations:6.4': { f: 'wu = 1.5 (DL + IL)', i: [['DL', 'dead load', 'kN/m²', 5], ['IL', 'imposed load', 'kN/m²', 3]], o: [['wu, factored load (IS 456)', 'kN/m²', function (v) { return 1.5 * (v.DL + v.IL); }]] },
    'calculations:6.7': { f: 'Ec = 5,000 √fck', i: [['fck', 'concrete grade strength', 'N/mm²', 25]], o: [['Ec, short-term modulus', 'N/mm²', function (v) { return 5000 * Math.sqrt(v.fck); }]] },
    'calculations:7.1': { f: 'M = wL² ÷ 8 · R = wL ÷ 2', i: [['w', 'load along the beam', 'kN/m', 20], ['L', 'span', 'm', 6]], o: [['R, each support', 'kN', function (v) { return v.w * v.L / 2; }], ['M max, at midspan', 'kN·m', function (v) { return v.w * v.L * v.L / 8; }]] },
    'calculations:7.2': { f: 'M = PL ÷ 4 · R = P ÷ 2', i: [['P', 'point load at the centre', 'kN', 50], ['L', 'span', 'm', 5]], o: [['R, each support', 'kN', function (v) { return v.P / 2; }], ['M max, under the load', 'kN·m', function (v) { return v.P * v.L / 4; }]] },
    'calculations:7.3': { f: 'M = wL² ÷ 2 · V = wL', i: [['w', 'load along the cantilever', 'kN/m', 10], ['L', 'length', 'm', 1.5]], o: [['V, at the fixed end', 'kN', function (v) { return v.w * v.L; }], ['M, at the fixed end', 'kN·m', function (v) { return v.w * v.L * v.L / 2; }]] },
    'calculations:7.4': { f: 'δ = 5wL⁴ ÷ 384EI', i: [['w', 'load along the beam', 'kN/m', 20], ['L', 'span', 'm', 6], ['E', 'elastic modulus', 'N/mm²', 25000], ['I', 'second moment of area', '×10⁶ mm⁴', 5400]],
      o: [['δ, midspan sag', 'mm', function (v) { return 5 * v.w * Math.pow(v.L * 1000, 4) / (384 * v.E * v.I * 1e6); }], ['limit, span ÷ 250', 'mm', function (v) { return v.L * 1000 / 250; }], ['sag as share of the limit', '%', function (v) { return 5 * v.w * Math.pow(v.L * 1000, 4) / (384 * v.E * v.I * 1e6) / (v.L * 4) * 100; }]],
      note: 'Short-term elastic sag of an uncracked section. Cracking and creep make the long-term sag larger.' },
    'calculations:7.5': { f: 'I = bd³ ÷ 12 · Z = bd² ÷ 6', i: [['b', 'width', 'mm', 300], ['d', 'depth', 'mm', 600]], o: [['I, second moment of area', '×10⁶ mm⁴', function (v) { return v.b * Math.pow(v.d, 3) / 12 / 1e6; }], ['Z, section modulus', '×10⁶ mm³', function (v) { return v.b * v.d * v.d / 6 / 1e6; }]] },
    'calculations:7.6': { f: 'σ = M ÷ Z', i: [['M', 'bending moment', 'kN·m', 90], ['b', 'width', 'mm', 300], ['d', 'depth', 'mm', 600]], o: [['σ, stress at top and bottom', 'N/mm²', function (v) { return v.M * 1e6 / (v.b * v.d * v.d / 6); }]] },
    'calculations:7.7': { f: 'd ≥ span ÷ basic ratio', i: [['span', 'span', 'm', 6], ['ratio', 'basic ratio (SS 20, continuous 26, cantilever 7)', '', 20]], o: [['d, minimum effective depth', 'mm', function (v) { return v.span * 1000 / v.ratio; }]], note: 'IS 456 basic ratios, before the corrections for steel, compression steel and flanges.' },
    'calculations:7.10': { f: 'Pu = 0.4 fck·Ac + 0.67 fy·Asc', i: [['fck', 'concrete strength', 'N/mm²', 25], ['fy', 'steel yield strength', 'N/mm²', 500], ['Ag', 'gross area', 'mm²', 160000], ['Asc', 'steel area', 'mm²', 2412]], o: [['Pu, axial capacity', 'kN', function (v) { return (0.4 * v.fck * (v.Ag - v.Asc) + 0.67 * v.fy * v.Asc) / 1000; }]] },
    'calculations:7.11': { f: 'A = (P + 10%) ÷ SBC', i: [['P', 'column load (service)', 'kN', 1200], ['SBC', 'safe bearing capacity', 'kN/m²', 200]], o: [['A, footing area', 'm²', function (v) { return v.P * 1.1 / v.SBC; }], ['side of a square footing', 'm', function (v) { return Math.sqrt(v.P * 1.1 / v.SBC); }]] },
    'calculations:7.12': { f: 'Ld = φ·0.87fy ÷ (4τbd)', i: [['φ', 'bar diameter', 'mm', 16], ['fy', 'steel yield strength', 'N/mm²', 500], ['τbd', 'design bond stress (M20 deformed bar 1.92)', 'N/mm²', 1.92]], o: [['Ld, development length', 'mm', function (v) { return v['φ'] * 0.87 * v.fy / (4 * v['τbd']); }], ['as a multiple of φ', '× φ', function (v) { return 0.87 * v.fy / (4 * v['τbd']); }]] },
    'calculations:8.1': { f: 'Q = U × A × ΔT', i: [['U', 'U-value', 'W/m²·K', 1.8], ['A', 'area', 'm²', 20], ['ΔT', 'inside to outside difference', 'K', 12]], o: [['Q, heat flow', 'W', function (v) { return v.U * v.A * v['ΔT']; }]] },
    'calculations:8.3': { f: '1 TR = 3.517 kW', i: [['kW', 'cooling', 'kW', 35]], o: [['tons of refrigeration', 'TR', function (v) { return v.kW / 3.517; }], ['BTU per hour', 'BTU/h', function (v) { return v.kW * 3412; }]] },
    'calculations:8.4': { f: 'Qs = 1.2 × V × ΔT', i: [['V', 'airflow', 'm³/s', 1], ['ΔT', 'room minus supply temperature', 'K', 10]], o: [['Qs, sensible cooling', 'kW', function (v) { return 1.2 * v.V * v['ΔT']; }]] },
    'calculations:8.7': { f: 'Q = ACH × volume', i: [['ACH', 'air changes per hour', '/h', 6], ['L', 'room length', 'm', 6], ['B', 'room width', 'm', 5], ['H', 'room height', 'm', 3]], o: [['Q, airflow', 'm³/h', function (v) { return v.ACH * v.L * v.B * v.H; }], ['Q, airflow', 'L/s', function (v) { return v.ACH * v.L * v.B * v.H / 3.6; }]] },
    'calculations:8.9': { f: 'A = Q ÷ v', i: [['Q', 'airflow', 'm³/s', 1.5], ['v', 'velocity', 'm/s', 5], ['a', 'chosen duct width', 'mm', 600]], o: [['A, duct area', 'm²', function (v) { return v.Q / v.v; }], ['b, duct height for that width', 'mm', function (v) { return v.Q / v.v * 1e6 / v.a; }]] },
    'calculations:8.10': { f: 'De = 1.30 (ab)^0.625 ÷ (a + b)^0.25', i: [['a', 'duct width', 'mm', 600], ['b', 'duct height', 'mm', 300]], o: [['De, equivalent round', 'mm', function (v) { return 1.30 * Math.pow(v.a * v.b, 0.625) / Math.pow(v.a + v.b, 0.25); }]] },
    'calculations:8.11': { f: 'flow = kW ÷ (4.19 × ΔT)', i: [['kW', 'cooling load', 'kW', 352], ['ΔT', 'return minus supply', 'K', 5.5]], o: [['chilled water flow', 'L/s', function (v) { return v.kW / (4.19 * v['ΔT']); }]] },
    'calculations:9.1': { f: 'V = I × R', i: [['I', 'current', 'A', 2], ['R', 'resistance', 'Ω', 115]], o: [['V, voltage', 'V', function (v) { return v.I * v.R; }]] },
    'calculations:9.3': { f: 'kVA = kW ÷ pf', i: [['kW', 'real power', 'kW', 80], ['pf', 'power factor', '', 0.85]], o: [['apparent power', 'kVA', function (v) { return v.kW / v.pf; }], ['reactive power', 'kVAr', function (v) { var s = v.kW / v.pf; return Math.sqrt(s * s - v.kW * v.kW); }]] },
    'calculations:9.4': { f: 'IL = P ÷ (√3 × VL × pf)', i: [['P', 'load', 'kW', 30], ['VL', 'line voltage', 'V', 415], ['pf', 'power factor', '', 0.85]], o: [['IL, line current', 'A', function (v) { return v.P * 1000 / (S3 * v.VL * v.pf); }]] },
    'calculations:9.9': { f: 'Vd = mV/A/m × I × L ÷ 1,000', i: [['mV', 'cable volt drop', 'mV/A/m', 1.5], ['I', 'current', 'A', 60], ['L', 'length', 'm', 80], ['V', 'supply voltage', 'V', 415]], o: [['Vd, voltage drop', 'V', function (v) { return v.mV * v.I * v.L / 1000; }], ['drop as share of supply', '%', function (v) { return v.mV * v.I * v.L / 1000 / v.V * 100; }]] },
    'calculations:9.10': { f: 'Isc ≈ I_FL × 100 ÷ Z%', i: [['kVA', 'transformer rating', 'kVA', 1000], ['V', 'secondary voltage', 'V', 415], ['Z', 'impedance', '%', 5]], o: [['I_FL, full-load current', 'A', function (v) { return v.kVA * 1000 / (S3 * v.V); }], ['Isc, fault current', 'kA', function (v) { return v.kVA * 1000 / (S3 * v.V) * 100 / v.Z / 1000; }]] },
    'calculations:9.11': { f: 'N = (E × A) ÷ (Φ × UF × MF)', i: [['E', 'target light level', 'lux', 300], ['A', 'floor area', 'm²', 60], ['Φ', 'lumens per fitting', 'lm', 3600], ['UF', 'utilisation factor', '', 0.6], ['MF', 'maintenance factor', '', 0.8]], o: [['N, fittings (round up)', '', function (v) { return v.E * v.A / (v['Φ'] * v.UF * v.MF); }]] },
    'calculations:10.2': { f: 'demand = population × lpcd', i: [['pop', 'people', '', 400], ['lpcd', 'litres per person per day', 'L', 135]], o: [['daily demand', 'L/day', function (v) { return v.pop * v.lpcd; }], ['daily demand', 'm³/day', function (v) { return v.pop * v.lpcd / 1000; }]] },
    'calculations:10.4': { f: 'p = ρ × g × h', i: [['h', 'height of water', 'm', 30]], o: [['p, pressure', 'kPa', function (v) { return 1000 * 9.81 * v.h / 1000; }], ['p, pressure', 'bar', function (v) { return 1000 * 9.81 * v.h / 1e5; }]] },
    'calculations:10.5': { f: 'd = √(4Q ÷ (π × v))', i: [['Q', 'flow', 'L/s', 5], ['v', 'velocity', 'm/s', 1.5]], o: [['d, inside diameter', 'mm', function (v) { return Math.sqrt(4 * v.Q / 1000 / (PI * v.v)) * 1000; }]] },
    'calculations:10.7': { f: 'P = ρ × g × Q × H ÷ η', i: [['Q', 'flow', 'L/s', 5], ['H', 'total head', 'm', 40], ['η', 'pump efficiency', '', 0.65]], o: [['P, power at the shaft', 'kW', function (v) { return 1000 * 9.81 * v.Q / 1000 * v.H / v['η'] / 1000; }]] },
    'calculations:10.9': { f: 'Q = C × I × A ÷ 360', i: [['C', 'run-off coefficient', '', 0.9], ['I', 'rain intensity', 'mm/h', 75], ['A', 'catchment', 'ha', 0.5]], o: [['Q, peak run-off', 'm³/s', function (v) { return v.C * v.I * v.A / 360; }], ['Q, peak run-off', 'L/s', function (v) { return v.C * v.I * v.A / 360 * 1000; }]] },
    'calculations:10.10': { f: 'Q = m × 4.19 × ΔT', i: [['m', 'water', 'litres', 25], ['ΔT', 'temperature rise', 'K', 35], ['kW', 'heater rating', 'kW', 2]], o: [['energy', 'kWh', function (v) { return v.m * 4.19 * v['ΔT'] / 3600; }], ['time to heat', 'min', function (v) { return v.m * 4.19 * v['ΔT'] / 3600 / v.kW * 60; }]] },
    'calculations:10.11': { f: 'Q = K × √P', i: [['K', 'K-factor', 'L/min/bar½', 80], ['P', 'pressure at the head', 'bar', 0.5]], o: [['Q, discharge', 'L/min', function (v) { return v.K * Math.sqrt(v.P); }]] },
    'calculations:11.3': { f: 'clear = floor-to-floor − slab − services − ceiling − finish', i: [['F', 'floor-to-floor', 'mm', 3600], ['s', 'slab or beam', 'mm', 600], ['z', 'services zone', 'mm', 450], ['c', 'ceiling', 'mm', 50], ['f', 'floor finish', 'mm', 75]], o: [['clear height', 'mm', function (v) { return v.F - v.s - v.z - v.c - v.f; }]] },
    'calculations:11.4': { f: 'drop = run × gradient', i: [['run', 'pipe run', 'm', 18], ['n', 'gradient, 1 in n', '', 100]], o: [['drop', 'mm', function (v) { return v.run * 1000 / v.n; }]] },
    'calculations:11.11': { f: 'd = √(ΔE² + ΔN²)', i: [['dE', 'ΔE, difference in eastings', 'm', 12.5], ['dN', 'ΔN, difference in northings', 'm', 30]], o: [['d, distance', 'm', function (v) { return Math.hypot(v.dE, v.dN); }], ['bearing from north', '°', function (v) { var b = Math.atan2(v.dE, v.dN) * 180 / PI; return b < 0 ? b + 360 : b; }]] }
  };
  window.BD_CALC = R;

  function fmt(x) {
    if (!isFinite(x)) return '–';
    var a = Math.abs(x), d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : 3;
    return x.toLocaleString('en-IN', { maximumFractionDigits: d });
  }
  function build(host, id) {
    var C = R[id]; if (!C || host.dataset.built) return; host.dataset.built = '1';
    var h = '<div class="calc-h"><b>Try it</b><span class="calc-f">' + C.f + '</span></div><div class="calc-in">';
    C.i.forEach(function (x, k) {
      h += '<label><span class="sym">' + x[0] + '</span><span class="mean">' + x[1] + '</span><span class="fld"><input type="number" inputmode="decimal" step="any" data-k="' + x[0] + '" value="' + x[3] + '" aria-label="' + x[0] + ', ' + x[1] + (x[2] ? ' in ' + x[2] : '') + '"><i>' + x[2] + '</i></span></label>';
    });
    h += '</div><div class="calc-out" aria-live="polite">';
    C.o.forEach(function (o, k) { h += '<div><span>' + o[0] + '</span><b data-o="' + k + '">–</b><i>' + o[1] + '</i></div>'; });
    h += '</div>' + (C.note ? '<p class="calc-n">' + C.note + '</p>' : '') + '<button type="button" class="calc-r">Reset values</button>';
    host.innerHTML = h;
    function run() {
      var v = {}; host.querySelectorAll('input').forEach(function (i) { v[i.dataset.k] = parseFloat(i.value); });
      C.o.forEach(function (o, k) { var r; try { r = o[2](v); } catch (e) { r = NaN; } host.querySelector('[data-o="' + k + '"]').textContent = fmt(r); });
    }
    host.addEventListener('input', run);
    host.querySelector('.calc-r').addEventListener('click', function () { host.querySelectorAll('input').forEach(function (i, k) { i.value = C.i[k][3]; }); run(); });
    run();
  }
  function scan(root) {
    (root || document).querySelectorAll('[data-calc]').forEach(function (h) { build(h, h.dataset.calc); });
  }
  window.bdCalc = scan;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(); }); else scan();
})();
