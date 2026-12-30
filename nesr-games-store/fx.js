/* أنيميشن النسر: الشعار بيتجمع من قطع، ونسر بيطير، وشظايا في الخلفية */
const FX = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image(); img.src = 'assets/eagle.png';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = t => 1 - Math.pow(1 - t, 4);

  /* نقسم الشعار لمثلثات ونخليها تتجمع */
  function shards(n = 9) {
    const p = [];
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) p.push([(x + (x && x < n ? rnd(-.3, .3) : 0)) / n, (y + (y && y < n ? rnd(-.3, .3) : 0)) / n]);
    const t = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * (n + 1) + x;
      for (const q of [[p[i], p[i + 1], p[i + n + 2]], [p[i], p[i + n + 2], p[i + n + 1]]]) { const an = rnd(0, 7), far = rnd(.5, 1.3);
        t.push({ q, dx: Math.cos(an) * far, dy: Math.sin(an) * far, r: rnd(-4, 4), d: rnd(0, .35) }); } }
    return t;
  }
  function eagle(canvas) {
    const c = canvas.getContext('2d'), parts = shards(); let t0 = null, seen = true;
    new IntersectionObserver(e => seen = e[0].isIntersecting).observe(canvas);
    function frame(now) {
      if (!canvas.isConnected) return;
      requestAnimationFrame(frame);
      if (!seen || !img.complete || !img.naturalWidth) return;
      t0 ??= now; const T = calm ? 9 : (now - t0) / 1000;
      const W = canvas.clientWidth, d = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(W * d)) canvas.width = canvas.height = Math.round(W * d);
      const S = canvas.width, L = S * .78, o = (S - L) / 2, iw = img.naturalWidth, bob = calm ? 0 : Math.sin(T * 1.6) * S * .012;
      c.clearRect(0, 0, S, S);
      if (T > 2.2) { c.drawImage(img, o, o + bob, L, L);
        const g = ((T - 2.2) % 3.5) / 1.1; if (g < 1 && !calm) { c.save(); c.globalCompositeOperation = 'source-atop';
          const x = -S + g * S * 2, lg = c.createLinearGradient(x, 0, x + S * .35, S * .25); lg.addColorStop(0, '#fff0'); lg.addColorStop(.5, '#cfeaffaa'); lg.addColorStop(1, '#fff0');
          c.fillStyle = lg; c.fillRect(0, 0, S, S); c.restore(); }
        return; }
      for (const s of parts) {
        const k = ease(Math.min(1, Math.max(0, (T - s.d) / 1.7))), [a, b, e] = s.q;
        const cx = (a[0] + b[0] + e[0]) / 3, cy = (a[1] + b[1] + e[1]) / 3;
        c.save(); c.globalAlpha = k; c.translate(o + cx * L + s.dx * S * (1 - k), o + bob + cy * L + s.dy * S * (1 - k)); c.rotate(s.r * (1 - k));
        c.beginPath(); for (const [i, v] of [a, b, e].entries()) { const X = (v[0] - cx) * L * 1.015, Y = (v[1] - cy) * L * 1.015; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
        c.closePath(); c.clip(); c.drawImage(img, -cx * L, -cy * L, L, L * img.naturalHeight / iw);
        if (k < .95) { c.strokeStyle = `rgba(90,190,255,${1 - k})`; c.lineWidth = 3 * d; c.stroke(); }
        c.restore();
      }
    }
    requestAnimationFrame(frame);
  }

  /* خلفية: شظايا زي ريش النسر + نسر مضلع بيعدّي */
  function sky() {
    const cv = document.getElementById('sky'), c = cv.getContext('2d');
    let W, H, mx = 0, my = 0, fly = null, next = 3;
    const bits = Array.from({ length: innerWidth < 700 ? 26 : 55 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(5, 26), r: rnd(0, 7), v: rnd(.004, .016), z: rnd(.3, 1), col: ['#1d6fa8', '#3aa0d6', '#c9d5e2', '#0f3c63'][Math.random() * 4 | 0] }));
    const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; size(); addEventListener('resize', size);
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    const tri = (col, ...p) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.fill(); };
    function bird(x, y, s, f, dir) {
      c.save(); c.translate(x, y); c.scale(dir * s, s); c.globalAlpha = .85;
      for (const [k, a, b] of [[.7, '#123f66', '#1d6fa8'], [1, '#2f8cc4', '#d5dfe9']]) { const up = f * 34 * k;
        tri(a, 8, 0, -30, -up - 8, -16, 2); tri(b, -30, -up - 8, -62, -up * 1.5 - 4, -16, 2); tri(a, -16, 2, -62, -up * 1.5 - 4, -40, -up * .5 + 8); }
      tri('#1d6fa8', -30, 4, 12, -7, 16, 8); tri('#d5dfe9', 12, -7, 30, -5, 16, 8); tri('#f4f7fa', 30, -5, 40, 0, 26, 3); tri('#0f3c63', -30, 4, -52, -3, -48, 14);
      c.restore();
    }
    let last = 0;
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; c.clearRect(0, 0, W, H);
      for (const b of bits) {
        b.y -= b.v * dt * b.z * 2; b.r += dt * .25; if (b.y < -.05) { b.y = 1.05; b.x = Math.random(); }
        const x = b.x * W - mx * 60 * b.z, y = b.y * H - my * 40 * b.z;
        c.save(); c.translate(x, y); c.rotate(b.r); c.globalAlpha = .22 * b.z; tri(b.col, 0, -b.s, b.s * .42, b.s * .6, -b.s * .42, b.s * .3); c.restore();
      }
      next -= dt; if (!fly && next < 0) { const dir = Math.random() < .5 ? 1 : -1; fly = { x: dir > 0 ? -90 : W + 90, y: rnd(90, H * .55), dir, s: innerWidth < 700 ? .6 : 1, t: 0 }; }
      if (fly) { fly.t += dt; fly.x += fly.dir * dt * Math.max(150, W * .17); bird(fly.x, fly.y + Math.sin(fly.t * 1.7) * 26, fly.s, Math.sin(fly.t * 7), fly.dir);
        if (fly.x < -120 || fly.x > W + 120) { fly = null; next = rnd(6, 12); } }
      requestAnimationFrame(frame);
    }
    if (!calm) requestAnimationFrame(frame);
  }

  /* ظهور العناصر مع النزول + ميل الكروت */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); } }), { threshold: .12 });
  const scan = () => document.querySelectorAll('.reveal:not(.show)').forEach(e => io.observe(e));
  addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return; const k = e.target.closest?.('.card');
    document.querySelectorAll('.card.tilt').forEach(o => { if (o !== k) { o.classList.remove('tilt'); o.style.transform = ''; } });
    if (!k) return; const r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    k.classList.add('tilt'); k.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
  });
  sky();
  setTimeout(() => document.getElementById('splash')?.remove(), calm ? 0 : 2300);
  return { eagle, scan };
})();
