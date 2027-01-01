(() => {
  const $ = s => document.querySelector(s);
  const store = {
    get: () => { try { return localStorage.getItem('cv-phone') || ''; } catch { return ''; } },
    set: v => { try { localStorage.setItem('cv-phone', v); } catch {} }
  };
  const show = v => { $('#tel').textContent = v; $('#tel').hidden = !v; };
  const owner = () => {
    const me = location.hash === '#me';
    $('#owner').hidden = !me;
    if (me) $('#phone').value = store.get();
    show(me ? store.get() : '');
  };
  addEventListener('hashchange', owner);
  owner();
  $('#phone').addEventListener('input', e => { const v = e.target.value.trim(); store.set(v); show(v); });
  $('#owner').addEventListener('submit', e => { e.preventDefault(); print(); });

  /* The browser names the PDF after the page title */
  const title = document.title;
  addEventListener('beforeprint', () => { document.title = 'Edi-Santoso-CV'; });
  addEventListener('afterprint', () => { document.title = title; });
  $('#save').addEventListener('click', () => print());
})();
