(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- navigation: tmux windows ---------- */
  const links = $$('.status a'), wins = $$('[data-window]');
  const mark = () => {
    const mid = innerHeight * .4;
    let cur = wins[0];
    for (const w of wins) if (w.getBoundingClientRect().top <= mid) cur = w;
    for (const a of links) a.dataset.win === cur.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  };
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();

  /* ---------- posts: grep ---------- */
  const q = $('#q'), rows = $$('#tree li'), years = $$('.year'), chips = $$('.chips button');
  for (const r of rows) {
    r.link = $('a', r); r.title0 = r.link.textContent;
    r.hay = (r.title0 + ' ' + r.dataset.tags + ' ' + $('time', r).dateTime).toLowerCase();
  }
  const grep = () => {
    const v = q.value.trim().toLowerCase();
    let n = 0;
    for (const r of rows) {
      const hit = r.hay.includes(v);
      r.hidden = !hit; n += hit;
      const at = v ? r.title0.toLowerCase().indexOf(v) : -1;
      r.link.textContent = r.title0;
      if (at >= 0) {
        const m = document.createElement('mark');
        m.textContent = r.title0.slice(at, at + v.length);
        r.link.replaceChildren(r.title0.slice(0, at), m, r.title0.slice(at + v.length));
      }
    }
    for (const y of years) y.hidden = !$('li:not([hidden])', y);
    for (const c of chips) c.setAttribute('aria-pressed', c.dataset.tag === v);
    $('#none').hidden = n > 0;
    $('#count').textContent = v ? `${n} of ${rows.length} posts` : `${rows.length} posts`;
  };
  q.addEventListener('input', grep);
  for (const c of chips) c.addEventListener('click', () => { q.value = q.value === c.dataset.tag ? '' : c.dataset.tag; grep(); });
  grep();

  addEventListener('keydown', e => {
    if (e.key === 'Escape' && q.value) { q.value = ''; grep(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea')) return;
    if (e.key === '/') { e.preventDefault(); $('#posts').scrollIntoView({ behavior: 'instant' }); q.focus({ preventScroll: true }); }
  });

  /* ---------- tea: a gelas belimbing drawn in characters, steaming source code ---------- */
  const cv = $('#tea'), hero = $('.hero'), sip = $('.sip'), out = $('#left'), ctx = cv.getContext('2d');
  const SRC = ("from odoo import api, fields, models  class TeaGlass(models.Model): _name = 'tea.glass' " +
    "_order = 'brewed_at desc'  level = fields.Integer(default=5)  sugar = fields.Boolean(default=True) " +
    "@api.depends('level') def _compute_is_empty(self): for glass in self: glass.is_empty = not glass.level " +
    "def action_sip(self): self.ensure_one() self.level -= 1 if self.is_empty: self.action_pour() return True ").replace(/ +/g, ' ');
  const INK = SRC.replace(/ /g, '');
  const MAX = 5, CW = 8, CH = 13;
  let W, H, cols, rowsN, g, level = MAX, shown = still.matches ? MAX : 0, wind = 0, aim = 0, visible = true, last = 0, raf = 0;

  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const AMBER = [255, 184, 88], EMBER = [196, 66, 26], PINK = [255, 92, 147], SKY = [143, 216, 238], DEEP = [58, 142, 166];
  const css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(2)})`;

  function size() {
    const r = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    cols = Math.ceil(W / CW); rowsN = Math.ceil(H / CH);
    const small = W <= 720;
    const h = small ? 15 : Math.max(17, Math.min(25, Math.round(H * .34 / CH)));
    const cx = Math.round((small ? .5 : .76) * W / CW), base = Math.round((H - (small ? 112 : Math.max(112, H * .15))) / CH);
    g = { small, h, cx, base, top: base - h, rt: Math.round(h * .74), rb: Math.round(h * .55),
      clear: small ? Math.ceil(($('.manifest').getBoundingClientRect().bottom - r.top) / CH) + 2 : 0 };
    const s = hero.style;
    s.setProperty('--gx', cx * CW + 'px'); s.setProperty('--gy', (g.top + h / 2) * CH + 'px');
    s.setProperty('--sx', cx * CW + 'px'); s.setProperty('--sy', (base + 2) * CH + 4 + 'px');
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.font = `500 11px "Martian Mono","Mono Fallback",monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const put = (ch, c, r, col, a) => { ctx.fillStyle = css(col, a); ctx.fillText(ch, c * CW + CW / 2, r * CH + CH / 2); };
    const { h, cx, base, top, rt, rb, small } = g;
    const rise = Math.floor(t * 2.2);
    const surf = top + 2 + (h - 4) * (1 - shown / MAX);

    /* steam */
    const warm = Math.min(1, shown / 1.5);
    for (let r = 0; r < surf; r++) {
      const up = surf - r, f = up / surf, lean = wind * f * f * 26 - (small ? 0 : f * f * 9);
      const sway = Math.sin(up * .11 - t * .9) * (1 + up * .1) + Math.sin(up * .05 + t * .4) * up * .12;
      const w = rt * .62 + up * .42;
      const a0 = Math.max(0, Math.floor(cx - w * 2.2 + sway + lean)), a1 = Math.min(cols, Math.ceil(cx + w * 2.2 + sway + lean));
      if (r >= top && up > 0 && r > surf) continue;
      for (let c = a0; c < a1; c++) {
        if (r >= top && Math.abs(c - cx) > rt - 2) continue;
        const dx = (c - cx - sway - lean) / w;
        const n = noise(c * .1 + 40, r * .085 + t * .85) * .65 + noise(c * .24, r * .2 + t * 1.5 + 9) * .35;
        let d = Math.exp(-dx * dx * 1.5) * (n - .34) * 4.6 * (1 - f * .6) * warm;
        if (r < g.clear) d *= Math.max(0, 1 - (g.clear - r) / 5);
        if (!small) d *= Math.min(1, Math.max(.0, (c * CW / W - .34) / .2));
        if (d < .09) continue;
        const ch = SRC[((r + rise) * 53 + c) % SRC.length];
        if (ch === ' ') continue;
        const col = f < .18 ? mix(AMBER, PINK, f / .18) : f < .5 ? mix(PINK, SKY, (f - .18) / .32) : mix(SKY, DEEP, (f - .5) / .5);
        put(ch, c, r, col, Math.min(.92, d));
      }
    }

    /* glass */
    for (let r = top; r <= base; r++) {
      const k = (r - top) / h, half = rt + (rb - rt) * k, ribbed = k > .2 && k < .93;
      for (let c = Math.ceil(cx - half); c <= cx + half; c++) {
        const u = (c - cx) / half, edge = Math.abs(c - cx) > half - 1;
        const facet = Math.cos(Math.asin(Math.max(-1, Math.min(1, u))) * 9);
        const ink = INK[(r * 31 + c) % INK.length];
        if (r === top) put('=', c, r, SKY, .75);
        else if (r === base) put('#', c, r, SKY, .7);
        else if (edge) put(u < 0 ? '\\' : '/', c, r, SKY, .8);
        else if (r >= surf) {
          const lit = (1 - Math.abs(u) * .75) * (ribbed ? .62 + .38 * facet : .8);
          if (r - surf < 1 && shown > .05) put('~', c, r, [255, 222, 160], 1);
          else if (shown > .05) put(ink, c, r, mix(EMBER, AMBER, Math.max(0, Math.min(1, lit * 1.15))), .7 + lit * .3);
        } else if (ribbed && facet > .86) put('|', c, r, SKY, .22);
      }
    }
    /* saucer */
    for (let c = cx - rt - 4; c <= cx + rt + 4; c++) put(Math.abs(c - cx) === rt + 4 ? (c < cx ? '(' : ')') : '_', c, base + 1, SKY, .5);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 45) return;
    last = now;
    shown += (level - shown) * .07;
    wind += (aim - wind) * .05;
    draw(now / 1000);
  }
  const play = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (still.matches) { shown = level; draw(12); }
    else if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  size(); play();
  new ResizeObserver(() => { size(); if (!raf) draw(12); }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }).observe(hero);
  document.addEventListener('visibilitychange', play);
  still.addEventListener('change', play);
  document.fonts?.ready.then(() => { if (!raf) draw(12); });
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim = Math.max(-1, Math.min(1, (e.clientX - g.cx * CW) / W * 2)); });
  hero.addEventListener('pointerleave', () => { aim = 0; });

  $('#sip').addEventListener('click', () => {
    level = level > 0 ? level - 1 : MAX;
    out.textContent = level === 0 ? '# empty, tap to pour another' : level === MAX ? '# fresh glass' : `# ${level} sip${level > 1 ? 's' : ''} left`;
    $('#sip').textContent = level === 0 ? 'glass.action_pour()' : 'glass.action_sip()';
    $('#sip').setAttribute('aria-label', level === 0 ? 'Pour another glass' : 'Sip the tea');
    if (still.matches) play();
  });
})();
