/* Aplica o tema salvo (ou o do sistema) antes da página pintar, evitando "flash". Carregar no <head>. */
(function () {
  var t;
  try { t = (JSON.parse(localStorage.getItem('preReq:prefs') || '{}') || {}).tema; } catch (e) { /* ignora */ }
  if (t !== 'light' && t !== 'dark') t = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.dataset.tema = t;
})();
