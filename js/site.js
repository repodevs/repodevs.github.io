/* Keys 0 to 3 switch pages, like tmux windows */
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea')) return;
  if (/^[0-3]$/.test(e.key)) document.querySelectorAll('.status nav a')[+e.key].click();
});
