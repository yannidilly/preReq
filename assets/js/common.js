/* Utilitários compartilhados: carregamento de dados, cabeçalho, avisos, download, cópia. */
(function () {
  const P = (window.PreReq = window.PreReq || {});

  const PASTAS = { arvore: 'data/arvores', grade: 'data/grades' };
  const PAGINAS = { arvore: 'arvore.html', grade: 'grade.html' };
  const NOMES = { arvore: 'Árvore de disciplinas', grade: 'Grade horária' };

  P.PASTAS = PASTAS; P.PAGINAS = PAGINAS; P.NOMES = NOMES;

  P.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  P.$ = (s, r) => (r || document).querySelector(s);
  P.params = () => new URLSearchParams(location.search);
  P.link = (tipo, fonte, id) => `${PAGINAS[tipo]}?fonte=${fonte}&id=${encodeURIComponent(id)}`;

  /* ---------- dados ---------- */
  P.fetchJSON = async function (url) {
    let r;
    try { r = await fetch(url, { cache: 'no-cache' }); }
    catch (e) { throw new Error('Não foi possível ler os arquivos. Abra o site por um servidor (ex.: "python3 -m http.server" nesta pasta e acesse http://localhost:8000); abrir o HTML direto do disco não funciona.'); }
    if (!r.ok) throw new Error(`Arquivo não encontrado (${url}, HTTP ${r.status}).`);
    return r.json();
  };
  P.catalogo = () => P.fetchJSON('data/catalog.json');

  /** Carrega um conjunto de dados do repositório ou do navegador. */
  P.carregar = async function (tipo, fonte, id) {
    let dados;
    if (fonte === 'user') {
      dados = P.Store.obterUsuario(tipo, id);
      if (!dados) throw new Error('Este arquivo importado não está mais salvo neste navegador.');
    } else {
      dados = await P.fetchJSON(`${PASTAS[tipo]}/${encodeURIComponent(id)}.json`);
    }
    const r = P.Validate.validar(dados);
    if (r.tipo !== tipo || r.erros.length) {
      const e = new Error('O arquivo de dados é inválido:\n• ' + (r.erros.length ? r.erros.slice(0, 8).join('\n• ') : 'tipo incorreto'));
      throw e;
    }
    return dados;
  };

  P.mostrarErro = function (alvo, titulo, mensagem) {
    alvo.innerHTML = `<div class="aviso-erro"><h2>${P.icon('warn')} ${P.esc(titulo)}</h2>
      <p style="white-space:pre-line;margin:0 0 12px">${P.esc(mensagem)}</p>
      <a class="btn" href="index.html">${P.icon('home')} Voltar ao início</a></div>`;
  };

  /* ---------- tema ---------- */
  P.temaAtual = () => document.documentElement.dataset.tema === 'light' ? 'light' : 'dark';
  P.definirTema = function (t) {
    document.documentElement.dataset.tema = t;
    P.Store.salvarPrefs({ tema: t });
  };

  /* ---------- cabeçalho comum ---------- */
  const opcoes = (lista, sel, vazio) =>
    (sel ? '' : `<option value="" selected disabled>${P.esc(vazio)}</option>`) +
    lista.map(x => `<option value="${P.esc(x.chave)}"${sel === x.chave ? ' selected' : ''}>${P.esc(x.nome)}</option>`).join('');

  function preencherSeletores(alvo, pagina) {
    const { inst, curso } = P.Ctx.atual();
    const sInst = alvo.querySelector('#selInst'), sCurso = alvo.querySelector('#selCurso');
    if (!sInst) return;
    sInst.innerHTML = opcoes(P.Ctx.instituicoes(), inst && inst.chave, 'Selecione');
    const cursos = inst ? P.Ctx.cursos(inst.chave) : [];
    sCurso.innerHTML = opcoes(cursos, curso && curso.chave, inst ? 'Selecione' : '—');
    sCurso.disabled = !inst;
    alvo.querySelector('.seletores').hidden = pagina === 'inicio' && !(inst && curso);
  }

  function aoMudar(pagina) {
    // fora da página inicial, trocar o contexto volta ao início, porque o arquivo aberto pode não pertencer ao novo contexto
    if (pagina !== 'inicio') location.href = 'index.html';
  }

  P.GITHUB = 'https://github.com/yannidilly/preReq';

  /** Cabeçalho: marca, instituição, curso, guia, GitHub e tema. `titulo` é só para leitores de tela. */
  P.cabecalho = function (alvo, { titulo, pagina }) {
    const claro = P.temaAtual() === 'light';
    const atual = id => (pagina === id ? ' aria-current="page"' : '');
    alvo.className = 'topbar';
    alvo.innerHTML = `
      <div class="topo-esq"><a class="marca" href="index.html"${atual('inicio')} title="Ir para a página inicial">${P.icon('cap')}<span>preReq</span></a></div>
      <h1 class="sr-only">${P.esc(titulo)}</h1>
      <div class="topo-dir">
        <div class="seletores" role="group" aria-label="Instituição e curso">
          <label class="campo"><span>Instituição</span><span class="select-wrap"><select class="select" id="selInst"></select></span></label>
          <label class="campo"><span>Curso</span><span class="select-wrap"><select class="select" id="selCurso"></select></span></label>
        </div>
        <nav class="nav" aria-label="Ferramentas">
          <a href="dados.html"${atual('dados')} title="Exportar e importar meus dados">${P.icon('file')} Dados</a>
          <a href="guia.html"${atual('guia')} title="Guia de importação" aria-label="Guia de importação">${P.icon('book')} Guia</a>
          <a class="so-icone" href="${P.GITHUB}" target="_blank" rel="noopener noreferrer" aria-label="Projeto no GitHub (abre em nova aba)" title="Projeto no GitHub">${P.icon('github')}</a>
          <button class="btn so-icone" id="btnTema" type="button" aria-label="Alternar entre tema claro e escuro" title="${claro ? 'Tema escuro' : 'Tema claro'}">${P.icon(claro ? 'moon' : 'sun')}</button>
        </nav>
      </div>`;

    alvo.querySelector('#btnTema').addEventListener('click', e => {
      const novo = P.temaAtual() === 'light' ? 'dark' : 'light';
      P.definirTema(novo);
      e.currentTarget.innerHTML = P.icon(novo === 'light' ? 'moon' : 'sun');
      e.currentTarget.title = novo === 'light' ? 'Tema escuro' : 'Tema claro';
      document.dispatchEvent(new CustomEvent('preReq:tema'));
    });

    P.Ctx.carregar().then(() => {
      preencherSeletores(alvo, pagina);
      alvo.querySelector('#selInst').addEventListener('change', e => {
        const cursos = P.Ctx.cursos(e.target.value);
        P.Ctx.definir(e.target.value, cursos.length === 1 ? cursos[0].chave : '');
        preencherSeletores(alvo, pagina);
        aoMudar(pagina);
      });
      alvo.querySelector('#selCurso').addEventListener('change', e => {
        P.Ctx.definir(P.Store.prefs().instituicao, e.target.value);
        aoMudar(pagina);
      });
      document.addEventListener('preReq:contexto', () => preencherSeletores(alvo, pagina));
    });
  };

  /* ---------- avisos ---------- */
  P.toast = function (msg, erro) {
    let c = document.getElementById('toasts');
    if (!c) { c = document.createElement('div'); c.id = 'toasts'; document.body.appendChild(c); }
    const t = document.createElement('div');
    t.className = 'toast' + (erro ? ' erro' : '');
    t.innerHTML = P.icon(erro ? 'x' : 'check') + '<span>' + P.esc(msg) + '</span>';
    c.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  };

  /* ---------- arquivos e área de transferência ---------- */
  P.baixar = function (conteudo, nome, mime) {
    const blob = new Blob([conteudo], { type: mime || 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  P.baixarJSON = (obj, nome) => P.baixar(JSON.stringify(obj, null, 2) + '\n', nome, 'application/json');

  P.copiar = async function (texto) {
    try { await navigator.clipboard.writeText(texto); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { /* ignora */ }
      ta.remove();
      return ok;
    }
  };

  document.addEventListener('DOMContentLoaded', () => P.hidratarIcones());
})();
