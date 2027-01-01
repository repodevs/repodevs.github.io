/* Code blocks in posts: color shell commands, copy, and wrap long lines */
(() => {
  const NAMES = { bash: 'shell', sh: 'shell', yml: 'yaml', jsonc: 'json', plaintext: 'text' };
  const ICON = d => `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${d}</svg>`;
  const COPY = ICON('<rect x="7" y="7" width="10" height="10"/><path d="M13 7V3H3v10h4"/>');
  const DONE = ICON('<path d="m3.5 10.5 4.2 4.2 8.8-9.4"/>');
  const WRAP = ICON('<path d="M3 4.5h14M3 15.5h4M3 10h11a2.75 2.75 0 0 1 0 5.5h-3.5m2.2-2.4-2.4 2.4 2.4 2.4"/>');

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  /* ---------- clipboard ---------- */
  async function toClipboard(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* older browsers, or no permission */ }
    const box = el('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* reported below */ }
    box.remove();
    return ok;
  }

  /* ---------- shell ---------- */
  /* Matches "$ ", "[root@master ~]# " and "root@slave1:/mnt# " */
  const PROMPT = /^(\$|\[\w+@[\w.-]+ [^\]]*\][#$]|\w+@[\w.-]+:[^\s#$]*[#$])(?=\s)/;
  const RULES = [
    [/\s+/y],
    [/"(?:\\.|[^"\\])*"?|'[^']*'?/y, 's2'],
    [/\$\{[^}]*\}|\$[\w@*#?]+/y, 'nv'],
    [/&&|\|\||[|;]/y, 'o', true],
    [/\d?>>?&?\d?|</y, 'o'],
    [/[^\s"'$|;&<>]+/y, 'word'],
    [/[\s\S]/y]
  ];

  function command(line, out) {
    let at = 0, expect = true, spaced = true;
    while (at < line.length) {
      if (spaced && line[at] === '#') { out.append(el('span', 'c1', line.slice(at))); return; }
      for (const [rule, kind, next] of RULES) {
        rule.lastIndex = at;
        const hit = rule.exec(line);
        if (!hit) continue;
        const t = hit[0];
        let cls = kind;
        if (kind === 'word') {
          if (expect && !/^\w+=/.test(t)) { cls = 'cmd'; expect = /^(sudo|time|nohup|exec)$/.test(t); }
          else if (spaced && /^--?[a-z]/i.test(t)) {
            const [flag] = t.match(/^[^=]+/);
            out.append(el('span', 'nt', flag), t.slice(flag.length));
            at += t.length; spaced = false;
            break;
          }
          else cls = /^https?:/.test(t) ? 'url' : /\/|^~/.test(t) ? 'path' : /^\d+$/.test(t) ? 'mi' : '';
        } else if (next) expect = true;
        out.append(cls ? el('span', cls, t) : t);
        at += t.length;
        spaced = !kind || !!next;
        break;
      }
    }
  }

  /* Recolors a shell block and returns the commands in it, when it has prompts */
  function shell(code) {
    const lines = code.textContent.split('\n');
    const prompts = lines.some(l => PROMPT.test(l));
    const out = document.createDocumentFragment(), commands = [];
    let more = false;
    lines.forEach((line, i) => {
      if (i) out.append('\n');
      const p = line.match(PROMPT);
      if (p) {
        const text = line.slice(p[0].length);
        const b = el('button', 'prompt', p[0]);
        b.type = 'button';
        b.title = 'Copy this command';
        b.setAttribute('aria-label', 'Copy: ' + text.trim());
        out.append(b);
        command(text, out);
        commands.push({ button: b, text: text.trim() });
      } else if (!prompts || more) {
        command(line, out);
        if (more && commands.length) commands.at(-1).text += '\n' + line.trimEnd();
      } else out.append(el('span', line.trimStart().startsWith('#') ? 'c1' : 'out', line));
      more = /\\\s*$/.test(line) && (!!p || more || !prompts);
    });
    code.replaceChildren(out);
    return commands;
  }

  /* ---------- build ---------- */
  const say = (button, ok, idle) => {
    const frame = button.closest('.code'), said = frame.querySelector('.said');
    button.classList.toggle('done', ok);
    if (button.matches('.copy')) button.innerHTML = ok ? DONE : COPY;
    said.textContent = ok ? 'Copied' : 'Selected, copy it by hand';
    if (!ok) getSelection().selectAllChildren(frame.querySelector('code'));
    clearTimeout(button.timer);
    button.timer = setTimeout(() => {
      button.classList.remove('done');
      if (button.matches('.copy')) button.innerHTML = idle;
      said.textContent = '';
    }, 1800);
  };

  for (const pre of document.querySelectorAll('.post pre')) {
    const code = pre.querySelector('code') || pre;
    const block = pre.closest('div.highlighter-rouge') || pre;
    const lang = (block.className.match(/language-(\S+)/) || [])[1] || 'text';
    const name = NAMES[lang] || lang;
    const commands = name === 'shell' ? shell(code) : [];
    const all = commands.length ? commands.map(c => c.text).join('\n') : code.textContent.replace(/\s+$/, '');

    const frame = el('div', 'code');
    if (!code.textContent.trim().includes('\n')) frame.classList.add('one');
    const bar = el('div', 'code-bar');
    const said = el('span', 'said');
    said.setAttribute('role', 'status');

    const wrap = el('button', 'wrap');
    wrap.type = 'button';
    wrap.innerHTML = WRAP;
    wrap.title = 'Wrap long lines';
    wrap.setAttribute('aria-label', wrap.title);
    wrap.setAttribute('aria-pressed', 'false');
    wrap.addEventListener('click', () => wrap.setAttribute('aria-pressed', frame.classList.toggle('wrapped')));

    const copy = el('button', 'copy');
    copy.type = 'button';
    copy.innerHTML = COPY;
    copy.title = commands.length ? 'Copy commands' : 'Copy code';
    copy.setAttribute('aria-label', copy.title);
    copy.addEventListener('click', async () => say(copy, await toClipboard(all), COPY));
    for (const c of commands) c.button.addEventListener('click', async () => say(c.button, await toClipboard(c.text)));

    bar.append(el('span', 'lang', name), said, wrap, copy);
    block.before(frame);
    frame.append(bar, block);
    new ResizeObserver(() => { wrap.hidden = !frame.classList.contains('wrapped') && pre.scrollWidth <= pre.clientWidth + 1; }).observe(pre);
  }
})();
