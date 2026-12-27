{
  const $ = (id) => document.getElementById(id);

  /* ---- Prices come from pricing.js. ---- */
  const { min: MIN, max: MAX, seat: SEAT, annualDiscount: OFF, bands: BANDS, addons: ADDONS } = PRICING,
    usage = usageCost;
  const SPAN = Math.log(MAX / MIN),
    TOP = BANDS[0].rate,
    LAST = BANDS.at(-1);
  const posOf = (v) => Math.log(v / MIN) / SPAN;
  const volOf = (p) => MIN * Math.exp(SPAN * p);
  // Round to what is shown, so the bill always matches the number on screen.
  const snap = (v) => {
    const s = v < 250e3 ? 5e3 : v < 1e6 ? 1e4 : v < 1e7 ? 1e5 : 5e5;
    return Math.min(MAX, Math.max(MIN, Math.round(v / s) * s));
  };
  const short = (v) => (v >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e3) + 'K');
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const cents = (n) => '$' + n.toFixed(2);
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---- State ---- */
  let s = {
    vol: PRICING.start.calls,
    seats: PRICING.start.seats,
    annual: PRICING.start.annual,
    on: Object.fromEntries(ADDONS.map((a) => [a.id, a.on])),
  };
  let aim = 0,
    at = 0,
    then = 0,
    dragging = false,
    raf = 0,
    shown = {},
    still = matchMedia('(prefers-reduced-motion:reduce)');

  /* ---- Static pieces ---- */
  const TICKS = [[MIN, cents(TOP)], ...BANDS.slice(1).map((b) => [b.from, cents(b.rate)]), [MAX, 'and up']];
  $('ticks').innerHTML = TICKS.map(
    ([v, r]) => `<li style="left:${posOf(v) * 100}%"><b>${short(v)}</b>${r}</li>`,
  ).join('');
  $('addons').innerHTML = ADDONS.map(
    (
      a,
    ) => `<button type="button" class="row" role="switch" id="add-${a.id}" data-id="${a.id}" aria-label="${a.name}, ${a.fee} dollars">
  <span class="tile" style="background:${a.bg}"><svg viewBox="0 0 30 30"><path d="${a.icon}"/></svg></span>
  <span class="txt"><b>${a.name}</b><span>${a.note}</span></span><span class="fee">$${a.fee}</span><span class="sw"></span></button>`,
  ).join('');
  $('off').textContent = `${Math.round(OFF * 100)}% off`;
  $('offRow').textContent = `${Math.round(OFF * 100)}%`;
  $('seatFee').textContent = `$${SEAT} per seat`;
  $('knob').setAttribute('aria-valuemin', MIN);
  $('knob').setAttribute('aria-valuemax', MAX);
  const FACES = [
    // backdrop, skin, hair, top
    [
      '#8fb0bd',
      '#e2b592',
      '#241a18',
      '#2d3a44',
      'M9.5 12.500c-.6-6 2.5-7.5 5.5-7.500s6.2 1.5 5.5 7.500c-1-3-2.5-4-5.5-4s-4.5 1-5.5 4z',
    ],
    [
      '#3b2a26',
      '#a8714b',
      '#17100e',
      '#d9c6b4',
      'M9.6 11.500c-.4-5 2.6-6.3 5.4-6.300s5.8 1.3 5.4 6.300c-1.5-2.6-9.3-2.6-10.8 0z',
    ],
    [
      '#b9c9cf',
      '#efc9ae',
      '#5c3b28',
      '#20262b',
      'M9.3 14c-1-7 2-9 5.7-9s6.7 2 5.7 9c-.5-2.5-1.2-4-2.2-5-2.5 1.5-6 1.3-7.2.4-.9 1.2-1.5 2.6-2 4.600z',
    ],
    [
      '#dcdcda',
      '#dba683',
      '#3a2720',
      '#7b2f38',
      'M9.6 12c-.8-5.5 2.2-7.2 5.4-7.2 3.4 0 6 1.9 5.4 7.2-.8-2-1.7-3-2.7-3.5-2 .8-4.8.8-6 .2-.8.7-1.6 1.8-2.1 3.300z',
    ],
  ];
  $('faces').innerHTML = FACES.map(
    ([bg, skin, hair, top, d]) =>
      `<svg viewBox="0 0 30 30"><rect width="30" height="30" fill="${bg}"/><path d="M4 31c0-7 5-9.5 11-9.500S26 24 26 31z" fill="${top}"/><path d="M12.3 17h5.400v5.500q-2.7 2-5.4 0z" fill="${skin}"/><ellipse cx="15" cy="13.5" rx="5.2" ry="6.3" fill="${skin}"/><path d="${d}" fill="${hair}"/></svg>`,
  ).join('');

  /* ---- Chart ---- */
  const cv = $('cells'),
    cx = cv.getContext('2d'),
    ROWS = 11,
    PAD = 40;
  let W = 0,
    zoom = 1;
  const mix = (stops, t) => {
    let i = 1;
    while (i < stops.length - 1 && t > stops[i][0]) i++;
    const [a, c] = stops[i - 1],
      [b, d] = stops[i],
      k = clamp((t - a) / (b - a), 0, 1);
    return c.map((n, j) => n + (d[j] - n) * k);
  };
  const rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
  const BODY = [
    [0, [126, 36, 47]],
    [0.24, [128, 38, 48]],
    [0.42, [172, 60, 71]],
    [0.7, [232, 95, 103]],
    [0.85, [252, 146, 146]],
    [0.93, [255, 182, 176]],
    [1, [255, 200, 191]],
  ];
  const CAP = [
    [0, [208, 164, 166]],
    [0.4, [222, 168, 173]],
    [0.7, [252, 180, 187]],
    [0.85, [255, 206, 206]],
    [1, [255, 226, 223]],
  ];

  function draw() {
    const N = W < 480 ? 34 : 56,
      pitch = W / (N - 0.28),
      cw = pitch * 0.72,
      rh = 9.78,
      ch = 7,
      hx = at * W;
    cx.clearRect(-PAD, -PAD, W + PAD * 2, 107 + PAD * 2);
    // light spilling from the handle
    const g = cx.createLinearGradient(hx - 110, 0, hx + 130, 0);
    g.addColorStop(0, 'rgba(255,70,80,0)');
    g.addColorStop(0.42, 'rgba(255,84,90,.2)');
    g.addColorStop(0.47, 'rgba(255,110,110,.3)');
    g.addColorStop(0.6, 'rgba(255,84,90,.2)');
    g.addColorStop(0.78, 'rgba(255,84,90,.08)');
    g.addColorStop(1, 'rgba(255,70,80,0)');
    cx.save();
    cx.globalAlpha = 1;
    const x0 = Math.max(-20, hx - 110),
      x1 = Math.min(W + 20, hx + 130);
    const strips = 24,
      top = -14,
      tall = 107 + 34;
    for (let i = 0; i < strips; i++) {
      // fade the spill at top and bottom
      const k = (i + 0.5) / strips;
      cx.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.8 || 0;
      cx.fillStyle = g;
      cx.fillRect(x0, top + (tall * i) / strips, x1 - x0, tall / strips + 0.02);
    }
    cx.restore();
    for (let c = 0; c < N; c++) {
      const x = c * pitch,
        mid = (c + 0.5) / N,
        v = volOf(mid);
      const h = Math.round((usage(v) / (v / 1000) / TOP) * ROWS);
      const lit = clamp((hx - x) / cw, 0, 1),
        t = clamp(mid / Math.max(at, 0.001), 0, 1),
        d = Math.abs(x + cw / 2 - hx);
      const near = Math.exp(-d / 46);
      for (let r = 0; r < ROWS; r++) {
        const y = r * rh,
          inBar = ROWS - r <= h,
          cap = ROWS - r === h;
        cx.beginPath();
        cx.roundRect(x, y, cw, ch, Math.min(1.8, cw / 4));
        cx.fillStyle = inBar
          ? `rgba(255,${190 - 20 * near},${190 - 20 * near},${0.155 + 0.24 * near})`
          : `rgba(255,190,190,${0.065 + 0.07 * near})`;
        cx.fill();
        if (!inBar || lit <= 0) continue;
        cx.save();
        cx.globalAlpha = lit * (lit < 1 ? 0.85 : 1);
        if (cap)
          for (const [o, a] of [
            [4, 0.07],
            [2.6, 0.11],
            [1.3, 0.17],
          ]) {
            // soft halo, cheaper than shadowBlur on phones
            cx.fillStyle = `rgba(255,110,128,${a})`;
            cx.beginPath();
            cx.roundRect(x - o, y - o, cw + o * 2, ch + o * 2, 2 + o);
            cx.fill();
          }
        else if (t > 0.55) {
          cx.fillStyle = `rgba(255,80,92,${(t - 0.55) * 0.5})`;
          cx.fillRect(x - 1.6, y - 1.4, cw + 3.2, ch + 2.8);
        }
        cx.beginPath();
        cx.roundRect(x, y, cw, ch, Math.min(1.8, cw / 4));
        cx.fillStyle = rgb(mix(cap ? CAP : BODY, t));
        cx.fill();
        cx.restore();
      }
    }
  }
  let scale = 1;
  function size() {
    const wide = innerWidth > 860;
    zoom = wide ? clamp(Math.min(innerWidth / 1080, innerHeight / 797), 1, 1.6) : 1;
    $('card').style.zoom = zoom;
    W = $('plot').clientWidth;
    scale = (devicePixelRatio || 1) * zoom;
    cv.width = (W + PAD * 2) * scale;
    cv.height = (107 + PAD * 2) * scale;
    cv.style.cssText = `left:${-PAD}px;top:${39 - PAD}px;width:${W + PAD * 2}px;height:${107 + PAD * 2}px`;
    cx.setTransform(scale, 0, 0, scale, PAD * scale, PAD * scale);
    pill();
    place();
  }
  function place() {
    const x = at * W,
      half = $('tip').offsetWidth / 2;
    $('grip').style.transform = `translateX(${x}px)`;
    $('tip').style.setProperty('--nudge', clamp(x, half - 4, W - half + 4) - x + 'px');
    $('fill').style.width = x + 'px';
    draw();
  }
  function pill() {
    const b = $(s.annual ? 'annual' : 'monthly'),
      p = document.querySelector('.pill');
    p.style.width = b.offsetWidth + 'px';
    p.style.transform = `translateX(${b.offsetLeft}px)`;
  }

  /* ---- Render ---- */
  function bill() {
    const use = usage(s.vol),
      seat = s.seats * SEAT,
      on = ADDONS.filter((a) => s.on[a.id]),
      add = on.reduce((n, a) => n + a.fee, 0);
    const sub = use + seat + add,
      disc = s.annual ? sub * OFF : 0;
    return { use, seat, add, disc, total: sub - disc, count: on.length };
  }
  function render() {
    const b = bill(),
      avg = cents(b.use / (s.vol / 1000)),
      nx = BANDS.find((x) => x.from > s.vol),
      v = short(s.vol);
    $('calls').textContent = v;
    $('avg').textContent = `at ${avg} per 1,000`;
    $('tip').firstElementChild.textContent = avg;
    $('nextLabel').textContent = nx ? 'Next price break' : 'Lowest rate reached';
    $('next').innerHTML = nx
      ? `<b>${short(nx.from)} calls</b> drops to ${cents(nx.rate)}`
      : `<b>${cents(LAST.rate)}</b> past ${short(LAST.from)} calls`;
    $('knob').setAttribute('aria-valuenow', s.vol);
    $('knob').setAttribute('aria-valuetext', `${v} calls at ${avg} per 1,000`);
    $('seatText').textContent = s.seats + (s.seats === 1 ? ' seat' : ' seats');
    $('seats').textContent = s.seats;
    $('less').disabled = s.seats <= 1;
    $('more').disabled = s.seats >= 500;
    [...$('faces').children].forEach((f, i) => {
      f.style.display = i < s.seats ? '' : 'none';
    });
    ADDONS.forEach((a) => $('add-' + a.id).setAttribute('aria-checked', !!s.on[a.id]));
    $('annual').setAttribute('aria-pressed', s.annual);
    $('monthly').setAttribute('aria-pressed', !s.annual);
    $('sUse').textContent = v + ' calls';
    $('sSeat').textContent = `${s.seats} × $${SEAT}`;
    $('sAdd').textContent = b.count + ' on';
    $('discRow').classList.toggle('off', !s.annual);
    pill();
    go();
    clearTimeout(render.say);
    render.say = setTimeout(() => {
      $('live').textContent = `Total ${usd(b.total)} per month`;
    }, 600);
  }
  function money() {
    const put = (id, k, sign = '') => {
      $(id).textContent = (sign && Math.round(shown[k]) ? sign : '') + usd(shown[k]);
    };
    put('mUse', 'use');
    put('mSeat', 'seat');
    put('mAdd', 'add');
    put('mDisc', 'disc', '–');
    put('mTotal', 'total');
  }
  function go() {
    if (!raf) {
      then = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    raf = 0;
    let busy = false;
    const b = bill(),
      k = still.matches ? 1 : 1 - Math.exp(-clamp(now - then, 8, 200) / 55);
    const step = (now, to, eps) => {
      if (Math.abs(to - now) <= eps) return to;
      busy = true;
      return now + (to - now) * k;
    };
    at = step(at, aim, 0.0004);
    for (const n of ['use', 'seat', 'add', 'disc', 'total']) shown[n] = step(shown[n] ?? b[n], b[n], 0.5);
    money();
    place();
    if (busy) go();
  }

  /* ---- Input ---- */
  const setVol = (v) => {
    s.vol = snap(v);
    aim = posOf(s.vol);
    render();
  };
  const nudge = (dir) => {
    // one arrow press: about 1% of the track, and always a visible change
    let v = snap(volOf(clamp(posOf(s.vol) + dir * 0.01, 0, 1)));
    if (v === s.vol) v = snap(s.vol + dir * (s.vol < 1e6 ? 1e4 : s.vol < 1e7 ? 1e5 : 5e5));
    setVol(v);
  };
  const plot = $('plot');
  const drag = (e) => {
    const r = plot.getBoundingClientRect();
    aim = clamp((e.clientX - r.left) / r.width, 0, 1);
    s.vol = snap(volOf(aim));
    render();
  };
  plot.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragging = true;
    plot.classList.add('drag');
    plot.setPointerCapture(e.pointerId);
    drag(e);
    $('knob').focus({ preventScroll: true, focusVisible: false });
    e.preventDefault();
  });
  plot.addEventListener('pointermove', (e) => dragging && drag(e));
  for (const t of ['pointerup', 'pointercancel'])
    plot.addEventListener(t, () => {
      if (!dragging) return;
      dragging = false;
      plot.classList.remove('drag');
      setVol(s.vol);
    });
  $('less').onclick = () => {
    s.seats = Math.max(1, s.seats - 1);
    render();
  };
  $('more').onclick = () => {
    s.seats = Math.min(500, s.seats + 1);
    render();
  };
  $('monthly').onclick = () => {
    s.annual = false;
    render();
  };
  $('annual').onclick = () => {
    s.annual = true;
    render();
  };
  $('addons').onclick = (e) => {
    const id = e.target.closest('.row')?.dataset.id;
    if (id) {
      s.on[id] = !s.on[id];
      render();
    }
  };
  $('cta').onclick = () => {
    const b = $('cta');
    b.textContent = 'Demo, no sign-up yet';
    clearTimeout(b.t);
    b.t = setTimeout(() => {
      b.textContent = 'Start 14-day trial';
    }, 2200);
  };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const slider = e.target === $('knob');
    if (e.key === 'ArrowLeft' || (slider && e.key === 'ArrowDown')) nudge(e.shiftKey ? -5 : -1);
    else if (e.key === 'ArrowRight' || (slider && e.key === 'ArrowUp')) nudge(e.shiftKey ? 5 : 1);
    else if (slider && e.key === 'Home') setVol(MIN);
    else if (slider && e.key === 'End') setVol(MAX);
    else if (e.key.toLowerCase() === 'a' && !e.repeat) {
      s.annual = !s.annual;
      render();
    } else return;
    e.preventDefault();
  });

  /* ---- Start ---- */
  {
    // fine film grain, drawn once and tiled
    const c = document.createElement('canvas'),
      n = (c.width = c.height = 128),
      g = c.getContext('2d'),
      d = g.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data.set([v, v * 0.85, v * 0.85, 255 * Math.random()], i);
    }
    g.putImageData(d, 0, 0);
    document.documentElement.style.setProperty('--noise', `url(${c.toDataURL()})`);
  }
  const start = () => {
    aim = at = posOf(s.vol);
    size();
    render();
    const sizer = new ResizeObserver(size);
    sizer.observe(document.documentElement);
    document.fonts?.ready.then(size);
  };
  start();
}
