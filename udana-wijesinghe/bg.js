/* Hero backgrounds that reflect each person's speciality.
   Choose with <canvas data-bg="planning"> or data-bg="growth". Respects "reduce motion". */
(function () {
  'use strict';
  var cv = document.querySelector('.head canvas');
  if (!cv) return;
  var kind = cv.dataset.bg || 'planning';
  var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fixedT = window.BG_FIXED_T;            // used only to make preview stills
  var lastT = 4;
  function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); setup(); draw(lastT); }
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* ---------- PLANNING & SUPPLY CHAIN: a live production-planning board ---------- */
  var lanes = [], stations = [];
  function setupPlanning() {
    var r = rnd(7), n = Math.max(6, Math.round(H / 70));
    lanes = []; stations = [];
    for (var i = 0; i < n; i++) {
      var y = H * (0.12 + 0.8 * i / (n - 1));
      var items = [], k = 5 + Math.floor(r() * 4);
      for (var j = 0; j < k; j++) items.push({ x: r() * W, w: 18 + r() * 34, gold: r() < 0.35 });
      lanes.push({ y: y, speed: 18 + r() * 26, items: items, bottleneck: 0.45 + r() * 0.4 });
    }
    var cols = Math.round(W / 140);
    for (var c = 1; c < cols; c++) stations.push(W * c / cols);
  }
  function drawPlanning(t) {
    ctx.clearRect(0, 0, W, H);
    // day grid
    ctx.strokeStyle = 'rgba(159,200,245,.06)'; ctx.lineWidth = 1;
    for (var x = 0; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    // stations (work centres)
    stations.forEach(function (sx) {
      ctx.setLineDash([3, 7]); ctx.strokeStyle = 'rgba(159,200,245,.16)';
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke(); ctx.setLineDash([]);
    });
    // lanes and the bundles flowing along them
    lanes.forEach(function (L, li) {
      ctx.strokeStyle = 'rgba(159,200,245,.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, L.y); ctx.lineTo(W, L.y); ctx.stroke();
      var bx = W * L.bottleneck;                                   // the slowest operation on this line
      ctx.fillStyle = 'rgba(224,87,63,.22)'; ctx.fillRect(bx - 2, L.y - 16, 4, 32);
      L.items.forEach(function (it, k) {
        // speed drops near the bottleneck, so bundles queue and then release
        var base = (it.x + t * L.speed) % (W + 120) - 60;
        var d = base - bx, slow = d > -90 && d < 0 ? (1 - (d + 90) / 90) * 26 : 0;
        var x = base - slow;
        var a = Math.min(1, Math.max(0, (x + 60) / 120)) * Math.min(1, Math.max(0, (W + 60 - x) / 120));
        ctx.globalAlpha = a * (it.gold ? .6 : .38);
        ctx.fillStyle = it.gold ? '#E2B36B' : '#7fb3e6';
        roundRect(x, L.y - 6, it.w, 12, 4); ctx.fill();
        stations.forEach(function (sx) {                            // a flash as a bundle passes a station
          var dd = Math.abs(x + it.w / 2 - sx);
          if (dd < 10) { ctx.globalAlpha = (1 - dd / 10) * .7; ctx.fillStyle = '#F3E3BE'; ctx.beginPath(); ctx.arc(sx, L.y, 5, 0, 6.3); ctx.fill(); }
        });
        ctx.globalAlpha = 1;
      });
    });
    // the "today" line sweeping across the plan
    var tx = (t * 22) % (W + 200) - 100;
    var g = ctx.createLinearGradient(tx - 60, 0, tx, 0); g.addColorStop(0, 'rgba(95,220,156,0)'); g.addColorStop(1, 'rgba(95,220,156,.10)');
    ctx.fillStyle = g; ctx.fillRect(tx - 60, 0, 60, H);
    ctx.strokeStyle = 'rgba(95,220,156,.55)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, H); ctx.stroke(); ctx.setLineDash([]);
  }

  /* ---------- GENERAL MANAGEMENT: a board-report backdrop of rising results ---------- */
  var bars = [], curve = [];
  function setupGrowth() {
    var r = rnd(11), n = Math.round(W / 38);
    bars = [];
    for (var i = 0; i < n; i++) bars.push({ h: .12 + (i / n) * .5 + r() * .15, ph: r() * 6.28 });
    curve = [];
    for (var j = 0; j <= 60; j++) { var p = j / 60; curve.push(p + Math.sin(p * 9 + 1) * .035 + Math.sin(p * 23) * .015); }
  }
  function drawGrowth(t) {
    ctx.clearRect(0, 0, W, H);
    // horizontal gridlines like a chart
    ctx.strokeStyle = 'rgba(120,170,230,.06)'; ctx.lineWidth = 1;
    for (var y = H; y > 0; y -= 54) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    // skyline of bars, breathing slowly
    var bw = W / bars.length;
    bars.forEach(function (b, i) {
      var h = H * (b.h + Math.sin(t * .6 + b.ph) * .025);
      var g = ctx.createLinearGradient(0, H - h, 0, H); g.addColorStop(0, 'rgba(120,170,230,.16)'); g.addColorStop(1, 'rgba(120,170,230,.02)');
      ctx.fillStyle = g; ctx.fillRect(i * bw + 4, H - h, bw - 8, h);
    });
    // the trend line draws itself upward, holds, then redraws
    var cyc = 9, p = Math.min(1, (t % cyc) / 6), fade = (t % cyc) > 8 ? 1 - ((t % cyc) - 8) : 1;
    var pts = curve.map(function (v, j) { return [W * (j / 60), H * (.86 - v * .66)]; });
    var last = Math.max(1, Math.floor(p * 60));
    ctx.save(); ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.moveTo(pts[0][0], H);
    for (var k = 0; k <= last; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.lineTo(pts[last][0], H); ctx.closePath();
    var ga = ctx.createLinearGradient(0, 0, 0, H); ga.addColorStop(0, 'rgba(120,170,230,.18)'); ga.addColorStop(1, 'rgba(120,170,230,0)');
    ctx.fillStyle = ga; ctx.fill();
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (k = 1; k <= last; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.strokeStyle = 'rgba(120,170,230,.75)'; ctx.lineWidth = 2.5; ctx.shadowColor = '#D9A441'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
    var hx = pts[last][0], hy = pts[last][1], pr = 5 + Math.sin(t * 5) * 2;
    ctx.fillStyle = '#F3E3BE'; ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(207,224,245,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx, hy, pr + 6, 0, 6.3); ctx.stroke();
    ctx.restore();
  }


  /* ---------- PRODUCTION & OPERATIONS: sewing lines with bundles moving between machines ---------- */
  var plines = [];
  function setupLine() {
    var r = rnd(5), n = Math.max(5, Math.round(H / 86)); plines = [];
    for (var i = 0; i < n; i++) {
      var y = H * (0.14 + 0.76 * i / (n - 1)), m = [], gap = 64 + Math.round(r() * 10);
      for (var x = 30 + r() * 40; x < W; x += gap) m.push(x);
      plines.push({ y: y, m: m, speed: 0.55 + r() * 0.5, off: r() * 10, hot: Math.floor(r() * m.length) });
    }
  }
  function drawLine(t) {
    ctx.clearRect(0, 0, W, H);
    plines.forEach(function (L, li) {
      ctx.strokeStyle = 'rgba(230,188,106,.10)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, L.y + .5); ctx.lineTo(W, L.y + .5); ctx.stroke();
      var phase = (t * 0.12 + li * 0.17) % 1;            // each line drifts from unbalanced to balanced and back
      var bal = phase < .5 ? phase * 2 : 2 - phase * 2;
      L.m.forEach(function (x, k) {
        var isHot = k === L.hot && bal < .55;
        ctx.fillStyle = isHot ? 'rgba(224,87,63,' + (0.45 * (1 - bal)) + ')' : 'rgba(230,188,106,.16)';
        roundRect(x - 9, L.y - 9, 18, 18, 4); ctx.fill();
      });
      var n = L.m.length;
      for (var b = 0; b < n - 1; b++) {                    // a bundle hopping from machine to machine
        var p = (t * L.speed + L.off + b * 0.37) % 1, k = Math.floor((t * L.speed + L.off + b * 0.37) % (n - 1));
        var a = L.m[k], z = L.m[k + 1]; if (z === undefined) continue;
        var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, x = a + (z - a) * e;
        ctx.globalAlpha = .55; ctx.fillStyle = '#E6BC6A'; roundRect(x - 6, L.y - 3.5, 12, 7, 3); ctx.fill(); ctx.globalAlpha = 1;
        if (b > 2) break;
      }
    });
  }

  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function setup() { kind === 'line' ? setupLine() : kind === 'growth' ? setupGrowth() : setupPlanning(); }
  function draw(t) { lastT = t; if (!W) return; kind === 'line' ? drawLine(t) : kind === 'growth' ? drawGrowth(t) : drawPlanning(t); }

  size(); addEventListener('resize', size);
  if (fixedT !== undefined) { draw(fixedT); return; }
  if (reduce) { draw(4); return; }
  var t0 = performance.now();
  (function loop(now) { draw((now - t0) / 1000); requestAnimationFrame(loop); })(t0);
})();
