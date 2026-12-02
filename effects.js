/* Harvest OMS – cursor glow, entrance animation, count-up, tap ripple. Mode: 'on' | 'reduced' | 'off'. */
(function () {
  const FX = window.HarvestFX = { mode: 'on' };
  let light, raf = 0, last = null;
  const sel = '.card, .stat-card, .quick-tile, .target-card, .weather-widget, .hero, .nav-item';
  function apply(mode) {
    FX.mode = mode;
    document.body.classList.toggle('fx-on', mode !== 'off');
    document.body.classList.toggle('fx-reduced', mode === 'reduced');
  }
  function frame() {
    raf = 0; if (!last) return;
    const { x, y } = last;
    light.style.setProperty('--px', x + 'px'); light.style.setProperty('--py', y + 'px');
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (x < r.left - 300 || x > r.right + 300 || y < r.top - 300 || y > r.bottom + 300) return;   // only cards near the cursor
      el.style.setProperty('--mx', (x - r.left) + 'px'); el.style.setProperty('--my', (y - r.top) + 'px');
    });
  }
  FX.point = (x, y) => { last = { x, y }; document.body.classList.add('fx-in'); if (!raf) raf = requestAnimationFrame(frame); };
  FX.enter = (root) => {   // stagger the cards of a freshly rendered page
    if (FX.mode === 'off') return;
    (root || document).querySelectorAll('.card, .stat-card, .hero, .quick-tile').forEach((el, i) => { el.classList.remove('fx-enter'); void el.offsetWidth; el.style.setProperty('--i', Math.min(i, 12)); el.classList.add('fx-enter'); });
    if (FX.mode === 'on') (root || document).querySelectorAll('.stat-value, .kpi-val').forEach(countUp);
  };
  function countUp(el) {
    const txt = el.textContent, m = txt.match(/-?[\d,]+(\.\d+)?/); if (!m) return;
    const target = parseFloat(m[0].replace(/,/g, '')), dec = (m[1] || '').length - (m[1] ? 1 : 0); if (!isFinite(target) || target === 0) return;
    const t0 = performance.now(), dur = 900;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = txt.replace(m[0], (target * e).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }));
      if (k < 1) requestAnimationFrame(step); else el.textContent = txt; };
    requestAnimationFrame(step);
  }
  FX.init = (mode) => {
    light = document.getElementById('fx-light') || Object.assign(document.createElement('div'), { id: 'fx-light' });
    if (!light.parentNode) document.body.prepend(light);
    apply(mode || 'on');
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && FX.mode !== 'off') FX.point(e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('mouseleave', () => document.body.classList.remove('fx-in'));
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || FX.mode === 'off') return;
      const d = document.createElement('div'); d.className = 'fx-ripple'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 650);
    }, { passive: true });
  };
  FX.setMode = apply;
})();

/* ---------- Theme & effect preferences (saved on this device) ---------- */
(function () {
  const FX = window.HarvestFX;
  const THEMES = { forest: '#1B4332', husk: '#4A3424', field: '#0B5D3B', night: '#0B140F' };
  const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const isNight = () => { const h = new Date().getHours(); return h >= 18 || h < 6; };
  FX.prefs = () => ({ theme: read('harvest.theme', 'forest'), fx: read('harvest.fx', 'on') });
  FX.applyTheme = () => {
    const pick = FX.prefs().theme, t = pick === 'auto' ? (isNight() ? 'night' : 'forest') : (THEMES[pick] ? pick : 'forest');
    if (t === 'forest') delete document.body.dataset.theme; else document.body.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', THEMES[t]);
    return t;
  };
  FX.setTheme = (t) => { write('harvest.theme', t); FX.applyTheme(); };
  FX.setEffects = (m) => { write('harvest.fx', m); FX.setMode(m); };
  // ---- background photos ----
  const BGS = { sunrise: './backgrounds/bg-sunrise.jpg', grove: './backgrounds/bg-grove.jpg', 'golden-rows': './backgrounds/bg-golden-rows.jpg', twilight: './backgrounds/bg-twilight.jpg',
    valley: './backgrounds/bg-valley.jpg', rain: './backgrounds/bg-rain.jpg', lush: './backgrounds/bg-lush.jpg', aerial: './backgrounds/bg-aerial.jpg', sunset: './backgrounds/bg-sunset.jpg', fronds: './backgrounds/bg-fronds.jpg' };
  FX.BACKGROUNDS = [['none', 'None'], ['sunrise', 'Golden Sunrise'], ['grove', 'Sunrise Grove'], ['golden-rows', 'Golden Rows'], ['twilight', 'Twilight Plantation'], ['valley', 'River Valley'],
    ['rain', 'Rainy Morning'], ['lush', 'Lush Green Farm'], ['aerial', 'Aerial Plantation'], ['sunset', 'Sunset Palms'], ['fronds', 'Fresh Fronds']];
  // tall photos: which part to keep on wide screens (sky + sun for the sunsets)
  const POS = { twilight: 'center 22%', 'golden-rows': 'center 24%', grove: 'center 35%', valley: 'center 30%', rain: 'center 45%' };
  FX.bgUrl = (k) => BGS[k] || '';
  FX.bgPrefs = () => ({ bg: read('harvest.bg', 'sunrise'), strength: read('harvest.bgStrength', 'medium'), custom: read('harvest.bgCustom', '') });
  FX.applyBg = () => {
    const p = FX.bgPrefs(), b = document.body;
    const url = p.bg === 'custom' ? p.custom : BGS[p.bg];
    if (!url) { b.classList.remove('has-bg'); return; }
    ['bg-layer', 'bg-veil'].forEach((id) => { if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; b.prepend(d); } });
    b.style.setProperty('--bg-img', 'url("' + url + '")');
    b.style.setProperty('--bg-pos', POS[p.bg] || 'center');
    b.classList.add('has-bg');
    b.classList.toggle('bg-subtle', p.strength === 'subtle'); b.classList.toggle('bg-vivid', p.strength === 'vivid');
  };
  FX.setBg = (k) => { write('harvest.bg', k); FX.applyBg(); };
  FX.setBgStrength = (s) => { write('harvest.bgStrength', s); FX.applyBg(); };
  /** Your own photo: resized to max 1600 px and saved on this device only. */
  FX.setCustomBg = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('Could not read the photo'));
    r.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error('That file is not a photo this browser can open'));
      im.onload = () => {
        const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        let url = c.toDataURL('image/jpeg', 0.82);
        if (url.length > 1800000) url = c.toDataURL('image/jpeg', 0.6);
        try { localStorage.setItem('harvest.bgCustom', url); localStorage.setItem('harvest.bg', 'custom'); }
        catch (e) { return reject(new Error('Not enough space on this device for that photo – try a smaller one')); }
        FX.applyBg(); resolve(url);
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
  FX.applyTheme();
  FX.applyBg();
  FX.init(FX.prefs().fx);
  setInterval(() => { if (FX.prefs().theme === 'auto') FX.applyTheme(); }, 5 * 60000);   // Automatic: switch at 6 pm / 6 am
})();
