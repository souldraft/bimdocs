/* bimdocs home: the discipline words slide and the numbers count up. The headline and the AEC map are plain sections and do not move.
   Transform and opacity only. Nothing moves with Motion off or reduced motion. */
(function () {
  var d = document, H = d.documentElement;
  if (H.classList.contains('mo-off')) return;
  var rows = [].slice.call(d.querySelectorAll('.dw-r')), tk = 0;
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function frame() {
    tk = 0;
    var vh = innerHeight;
    rows.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      var k = ((r.top + r.height / 2) / vh - .5);
      el.querySelector('.dw-w').style.setProperty('--x', (k * -18 * (+el.style.getPropertyValue('--d') || 1)).toFixed(1) + 'vw');
    });
  }
  addEventListener('scroll', function () { if (!tk) { tk = 1; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame);
  frame();
})();
