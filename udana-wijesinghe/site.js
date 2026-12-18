/* Udana Wijesinghe portfolio: behaviours. No libraries, nothing sent anywhere. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;

  /* theme (remembered on this device) */
  try { var saved = localStorage.getItem('uw-theme'); if (saved) doc.dataset.theme = saved; } catch (e) {}
  var themeBtn = document.querySelector('.theme');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var dark = doc.dataset.theme !== 'dark';
    doc.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('uw-theme', doc.dataset.theme); } catch (e) {}
  });

  /* top bar + reading progress */
  var bar = document.querySelector('.topbar'), prog = document.querySelector('.progress');
  function onScroll() {
    if (bar) bar.classList.toggle('solid', scrollY > 30);
    if (prog) { var h = doc.scrollHeight - innerHeight; prog.style.setProperty('--p', (h > 0 ? scrollY / h * 100 : 0) + '%'); }
    timeline();
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* mobile menu */
  var tog = document.querySelector('.nav-toggle');
  if (tog) tog.addEventListener('click', function () {
    var open = bar.classList.toggle('open'); tog.setAttribute('aria-expanded', open);
  });

  /* page transition: a curtain wipes before moving to another page of this site */
  var curtain = document.querySelector('.curtain');
  document.querySelectorAll('a[href]').forEach(function (a) {
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(https?:|mailto:|tel:)/.test(href) || a.hasAttribute('download') || a.target) return;
    a.addEventListener('click', function (e) {
      if (reduce || e.metaKey || e.ctrlKey) return;
      e.preventDefault(); curtain.classList.add('in');
      setTimeout(function () { location.href = href; }, 420);
    });
  });
  addEventListener('pageshow', function () { if (curtain) curtain.classList.remove('in'); });

  /* reveal on scroll, counters, skill bars */
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    var to = +el.dataset.to, suf = el.dataset.suffix || '', pre = el.dataset.prefix || '', t0 = performance.now(), dur = 1600;
    if (reduce) { el.textContent = pre + to.toLocaleString() + suf; return; }
    (function step(t) {
      var p = Math.max(0, Math.min((t - t0) / dur, 1)), v = Math.max(0, Math.round(to * (1 - Math.pow(1 - p, 4))));
      el.textContent = pre + v.toLocaleString() + suf; if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      e.target.querySelectorAll('[data-to]').forEach(countUp);
      if (e.target.dataset.to) countUp(e.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.rv,.bar,.board,[data-to]').forEach(function (el) { io.observe(el); });
  /* sections animate when scrolled into view; only what is already above the screen on load is shown at once */
  document.querySelectorAll('.rv,.bar,.board').forEach(function (el) { if (el.getBoundingClientRect().bottom < 0) el.classList.add('in'); });
  /* scroll progress line */
  var prog = document.createElement('div'); prog.className = 'progress'; document.body.appendChild(prog);
  var onScroll = function () { var h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')'; };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* timeline: the gold rail fills as you scroll; steps light up as it reaches them */
  var tl = document.querySelector('.timeline');
  function timeline() {
    if (!tl) return;
    var r = tl.getBoundingClientRect(), mid = innerHeight * .6;
    var p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
    tl.style.setProperty('--prog', (p * 100) + '%');
    tl.querySelectorAll('.step').forEach(function (s) { s.classList.toggle('on', s.getBoundingClientRect().top < mid); });
  }

  /* card spotlight follows the pointer */
  document.querySelectorAll('.card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* portrait tilts with the pointer; buttons lean toward it */
  var card3d = document.querySelector('.card3d'), head = document.querySelector('.head');
  if (card3d && head && fine && !reduce) {
    head.addEventListener('pointermove', function (e) {
      var r = head.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card3d.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg'); card3d.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
    });
    head.addEventListener('pointerleave', function () { card3d.style.setProperty('--ry', '0deg'); card3d.style.setProperty('--rx', '0deg'); });
  }
  if (fine && !reduce) document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .15) + 'px,' + ((e.clientY - r.top - r.height / 2) * .25) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* hero background: a slow network of gold points (supply-chain motif) */
  var cv = document.querySelector('.head canvas:not([data-bg])');
  if (cv && !reduce) {
    var ctx = cv.getContext('2d'), pts = [], W, H, dpr = Math.min(devicePixelRatio || 1, 2), mouse = { x: -999, y: -999 };
    function size() {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(W * H / 16000); pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3 });
    }
    head.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    head.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
    (function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i]; a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1; if (a.y < 0 || a.y > H) a.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) { ctx.strokeStyle = 'rgba(230,188,106,' + (1 - d / 130) * .35 + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        var md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (md < 170) { ctx.strokeStyle = 'rgba(255,226,166,' + (1 - md / 170) * .6 + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
        ctx.fillStyle = 'rgba(230,188,106,.9)'; ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, 6.3); ctx.fill();
      }
      requestAnimationFrame(draw);
    })();
    size(); addEventListener('resize', size);
  }

  onScroll();
})();

/* testimonials rotate */
(function(){var qs=[].slice.call(document.querySelectorAll('.q')),ds=[].slice.call(document.querySelectorAll('.qdots button')),i=0,t;
function show(n){i=n%qs.length;qs.forEach(function(x,k){x.classList.toggle('on',k===i)});ds.forEach(function(d,k){d.classList.toggle('on',k===i)});}
if(qs.length){show(0);ds.forEach(function(d,k){d.onclick=function(){show(k);clearInterval(t);t=setInterval(function(){show(i+1)},7000)}});t=setInterval(function(){show(i+1)},7000);}})();

/* line balancing: before / after toggle */
(function(){var lb=document.querySelector('.lb');if(!lb)return;
var S={before:[62,48,95,55,70,41,58],after:[66,64,68,65,67,63,66]},TAKT=70,MAX=100;
var cols=lb.querySelectorAll('.lb-col i'),takt=lb.querySelector('.lb-takt'),out=lb.querySelector('[data-k=out]'),eff=lb.querySelector('[data-k=eff]');
function show(k){var v=S[k],mx=Math.max.apply(null,v),sum=v.reduce(function(a,b){return a+b},0);
cols.forEach(function(c,i){c.style.height=(v[i]/MAX*100)+'%';c.classList.toggle('hot',v[i]>TAKT)});
takt.style.bottom=(TAKT/MAX*100)+'%';
out.textContent=Math.round(3600/mx)+' pcs / hour';eff.textContent=Math.round(sum/(mx*v.length)*100)+'%';
lb.querySelectorAll('.lb-tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.k===k)});}
lb.querySelectorAll('.lb-tabs button').forEach(function(b){b.addEventListener('click',function(){show(b.dataset.k)})});
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){show('before');setTimeout(function(){show('after')},2200);io.disconnect();}})},{threshold:.3});
io.observe(lb);})();
