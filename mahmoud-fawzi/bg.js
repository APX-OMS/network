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
          if (dd < 10) { ctx.globalAlpha = (1 - dd / 10) * .7; ctx.fillStyle = '#F3E9D0'; ctx.beginPath(); ctx.arc(sx, L.y, 5, 0, 6.3); ctx.fill(); }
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
    ctx.strokeStyle = 'rgba(120,170,230,.75)'; ctx.lineWidth = 2.5; ctx.shadowColor = '#C8A55A'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
    var hx = pts[last][0], hy = pts[last][1], pr = 5 + Math.sin(t * 5) * 2;
    ctx.fillStyle = '#F3E9D0'; ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(207,224,245,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx, hy, pr + 6, 0, 6.3); ctx.stroke();
    ctx.restore();
  }


  /* ---------- INDUSTRIAL ENGINEERING: efficiency bars climbing to target, a stopwatch sweep ---------- */
  var ieb = [];
  function setupIE() {
    var r = rnd(13), n = Math.round(W / 46); ieb = [];
    for (var i = 0; i < n; i++) ieb.push({ a: .25 + r() * .2, b: .62 + r() * .2, ph: r() * 6.28 });
  }
  function drawIE(t) {
    ctx.clearRect(0, 0, W, H);
    var tgt = H * .3, bw = W / ieb.length, cyc = (t % 10) / 10, p = cyc < .6 ? cyc / .6 : 1, fade = cyc > .9 ? 1 - (cyc - .9) * 10 : 1;
    p = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(242,162,115,.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, tgt); ctx.lineTo(W, tgt); ctx.stroke(); ctx.setLineDash([]);
    ieb.forEach(function (b, i) {
      var v = b.a + (b.b - b.a) * p + Math.sin(t * .8 + b.ph) * .012, h = (H - tgt) * v / .82;
      var g = ctx.createLinearGradient(0, H - h, 0, H); g.addColorStop(0, 'rgba(242,162,115,' + (.22 * fade + .05) + ')'); g.addColorStop(1, 'rgba(242,162,115,.02)');
      ctx.fillStyle = g; ctx.fillRect(i * bw + 6, H - h, bw - 12, h);
    });
    var cx = W * .82, cy = H * .3, R = Math.min(W, H) * .22, a = t * .9;
    ctx.strokeStyle = 'rgba(220,222,226,.07)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
    for (var k = 0; k < 60; k++) { var aa = k / 60 * 6.283, l = k % 5 ? 6 : 14; ctx.beginPath(); ctx.moveTo(cx + Math.cos(aa) * (R - l), cy + Math.sin(aa) * (R - l)); ctx.lineTo(cx + Math.cos(aa) * R, cy + Math.sin(aa) * R); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(242,162,115,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, -1.571, -1.571 + (a % 6.283)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a - 1.571) * (R - 18), cy + Math.sin(a - 1.571) * (R - 18)); ctx.stroke();
  }

  /* ---------- MARKETING & COMMERCIAL: brands orbiting and joining a central hub ---------- */
  var orb = [];
  function setupOrbit() {
    var r = rnd(23); orb = [];
    for (var i = 0; i < 26; i++) orb.push({ ring: 1 + (i % 4), a: r() * 6.283, sp: (.08 + r() * .12) * (i % 2 ? 1 : -1), sz: 2 + r() * 3, ph: r() });
  }
  function drawOrbit(t) {
    ctx.clearRect(0, 0, W, H);
    var cx = W * .74, cy = H * .52, R0 = Math.min(W, H) * .13;
    for (var k = 1; k <= 4; k++) { ctx.strokeStyle = 'rgba(226,203,146,' + (.10 - k * .015) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R0 * k * 1.15, 0, 6.283); ctx.stroke(); }
    ctx.fillStyle = 'rgba(226,203,146,.12)'; ctx.beginPath(); ctx.arc(cx, cy, R0 * .55, 0, 6.283); ctx.fill();
    orb.forEach(function (o, i) {
      var a = o.a + t * o.sp, rr = R0 * o.ring * 1.15, cyc = ((t * .05 + o.ph) % 1);
      if (i % 5 === 0 && cyc > .7) rr = rr * (1 - (cyc - .7) / .3 * .85);   // some brands get onboarded into the hub
      var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      ctx.fillStyle = 'rgba(226,203,146,' + (.25 + o.sz * .06) + ')'; ctx.beginPath(); ctx.arc(x, y, o.sz, 0, 6.283); ctx.fill();
      if (i % 5 === 0) { ctx.strokeStyle = 'rgba(226,203,146,.10)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); }
    });
  }

  /* ---------- PLANNING (yarn & knitting): threads weaving across a loading plan ---------- */
  var warp = [], weft = [];
  function setupWeave() {
    var r = rnd(17); warp = []; weft = [];
    for (var x = 30; x < W; x += 34) warp.push(x);
    for (var y = 40; y < H; y += 38) weft.push({ y: y, sp: .5 + r() * .5, off: r() });
  }
  function drawWeave(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(212,240,236,.06)'; ctx.lineWidth = 2;
    warp.forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); });
    weft.forEach(function (w, i) {
      var p = ((t * .07 * w.sp + w.off) % 1.25), end = Math.min(1, p) * W;
      ctx.lineWidth = 3;
      for (var k = 0; k < warp.length - 1; k++) {
        var x0 = warp[k], x1 = warp[k + 1]; if (x0 > end) break;
        var over = (k + i) % 2 === 0;
        ctx.strokeStyle = over ? 'rgba(143,211,204,.32)' : 'rgba(143,211,204,.10)';
        ctx.beginPath(); ctx.moveTo(x0, w.y); ctx.lineTo(Math.min(x1, end), w.y); ctx.stroke();
      }
      if (p < 1) { ctx.fillStyle = 'rgba(212,240,236,.7)'; ctx.beginPath(); ctx.ellipse(end, w.y, 9, 3.5, 0, 0, 6.283); ctx.fill(); }
    });
  }

  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function setup() { kind === 'orbit' ? setupOrbit() : kind === 'ie' ? setupIE() : kind === 'weave' ? setupWeave() : kind === 'growth' ? setupGrowth() : setupPlanning(); }
  function draw(t) { lastT = t; if (!W) return; kind === 'orbit' ? drawOrbit(t) : kind === 'ie' ? drawIE(t) : kind === 'weave' ? drawWeave(t) : kind === 'growth' ? drawGrowth(t) : drawPlanning(t); }

  size(); addEventListener('resize', size);
  if (fixedT !== undefined) { draw(fixedT); return; }
  if (reduce) { draw(4); return; }
  var t0 = performance.now();
  (function loop(now) { draw((now - t0) / 1000); requestAnimationFrame(loop); })(t0);
})();
