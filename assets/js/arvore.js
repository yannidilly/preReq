/* Árvore de disciplinas: visualizador genérico de arquivos preReq/arvore@1. */
(function () {
  const P = window.PreReq;
  const { esc, $ } = P;
  const Expr = P.Expr;

  const q = P.params();
  const FONTE = q.get('fonte') === 'user' ? 'user' : 'repo';
  const ID = q.get('id') || '';

  const el = {};
  let D, CURSOS = [], porCodigo = {}, areas = {}, concluidas = new Set();
  let reais = null;        // durante a simulação, guarda as concluídas de verdade (null = fora dela)
  let cfg, metaHoras = {};
  let eletivasVisiveis = false, hover = null;
  const nos = {};          // código -> elemento
  let arestas = [];        // {de, para, el}

  /* ---------- carga ---------- */
  async function iniciar() {
    el.topo = $('#topo'); el.app = $('#app');
    P.cabecalho(el.topo, { titulo: 'Árvore de disciplinas', pagina: 'arvore' });
    try {
      if (!ID) throw new Error('Nenhum arquivo selecionado. Volte ao início e escolha uma árvore.');
      D = await P.carregar('arvore', FONTE, ID);
    } catch (e) { return P.mostrarErro(el.app, 'Não foi possível abrir a árvore', e.message); }
    montarDados();
    montarPagina();
    renderizar();
  }

  function montarDados() {
    cfg = D.config || {};
    D.areas.forEach(a => areas[a.id] = a);
    CURSOS = D.disciplinas.map(d => {
      const c = {
        codigo: d.codigo, nome: d.nome, horas: d.horas, eletiva: d.tipo === 'eletiva',
        periodo: d.periodo || null, area: d.area, observacao: d.observacao || '',
        variavel: !!d.prerequisitoVariavel, expr: null, deps: [], libera: [],
      };
      if (!c.variavel && d.prerequisitos) c.expr = Expr.analisar(d.prerequisitos).arvore;
      return c;
    });
    CURSOS.forEach(c => porCodigo[c.codigo] = c);
    CURSOS.forEach(c => { c.deps = Expr.codigos(c.expr).filter(x => x !== c.codigo); });
    CURSOS.forEach(c => c.deps.forEach(d => { if (porCodigo[d]) porCodigo[d].libera.push(c.codigo); }));

    const soma = CURSOS.filter(c => !c.eletiva).reduce((s, c) => s + c.horas, 0);
    metaHoras = {
      obrigatorias: cfg.horasObrigatoriasMeta != null ? cfg.horasObrigatoriasMeta : soma,
      eletivas: cfg.horasEletivasMeta != null ? cfg.horasEletivasMeta : 0,
    };
    const prog = P.Store.obterProgresso('arvore', FONTE, ID);
    concluidas = new Set(((prog && prog.concluidas) || []).filter(c => porCodigo[c]));
  }

  const rotuloEl = () => cfg.rotuloEletivas || 'Eletivas';
  const rotuloEl1 = () => rotuloEl().replace(/as$/i, 'a');
  const temEletivas = () => CURSOS.some(c => c.eletiva);

  /* ---------- estado ---------- */
  const horasTotais = () => [...concluidas].reduce((s, c) => s + porCodigo[c].horas, 0);
  const horasDe = eletiva => [...concluidas].reduce((s, c) => s + (porCodigo[c].eletiva === eletiva ? porCodigo[c].horas : 0), 0);
  const conhecido = c => !!porCodigo[c];

  function status(c) {
    if (concluidas.has(c.codigo)) return 'done';
    if (c.variavel) return 'available';
    return Expr.avaliar(c.expr, concluidas, horasTotais(), conhecido) ? 'available' : 'locked';
  }
  const ICONE = { done: 'check', available: 'star', locked: 'lock' };
  const ROTULO = { done: 'Concluída', available: 'Disponível', locked: 'Bloqueada' };

  function salvar() {
    if (reais) return;     // simulação nunca vai para o localStorage
    const r = P.Store.salvarProgresso('arvore', FONTE, ID, { concluidas: [...concluidas] });
    if (!r.ok) P.toast(r.erro, true);
  }

  /* ---------- página ---------- */
  function montarPagina() {
    const m = D.meta;
    document.title = `Árvore de disciplinas — ${m.titulo}`;

    const eletivas = temEletivas();
    el.app.innerHTML = `
      <div class="toolbar">
        <div class="stats">
          <div class="stat"><div class="stat-label">Obrigatórias concluídas</div><div class="stat-value" id="stCursos"></div></div>
          <div class="stat"><div class="stat-label">Carga horária obrigatória</div><div class="stat-value" id="stHoras"></div><div class="bar"><i id="barHoras"></i></div></div>
          ${eletivas && metaHoras.eletivas > 0 ? `<div class="stat"><div class="stat-label">Horas ${esc(rotuloEl().toLowerCase())}</div><div class="stat-value" id="stEl"></div><div class="bar alt"><i id="barEl"></i></div></div>` : ''}
        </div>
        <div class="controls">
          <input id="busca" class="input" type="search" placeholder="Buscar disciplina ou código" style="width:240px" aria-label="Buscar">
          ${eletivas ? `<button class="btn" id="btnEl"></button>` : ''}
          <button class="btn" id="btnSim" aria-pressed="false">${P.icon('eye')} Simular</button>
          <button class="btn danger" id="btnReset">${P.icon('reset')} Resetar progresso</button>
        </div>
      </div>
      <div class="aviso-sim" id="avisoSim" role="status" hidden>${P.icon('eye')}<span><strong>Modo simulação:</strong> marque o que quiser para ver o que seria liberado. Nada é salvo; ao sair ou recarregar, volta o seu progresso real.</span></div>
      <div class="legend" id="legenda"></div>
      <div id="pageWrap">
        <svg id="edges"></svg>
        <div id="board"><div id="columns"></div></div>
        ${eletivas ? `<div id="secEl" hidden>
          <div class="divisor"><i></i><span>${esc(rotuloEl())}</span><i></i></div>
          <p class="intro-eletivas" id="introEl"></p>
          <div id="clusters"></div>
        </div>` : ''}
      </div>`;
    P.hidratarIcones(el.app);

    $('#rodape').textContent = `${D.meta.fonte ? 'Fonte: ' + D.meta.fonte + ' · ' : ''}Progresso salvo apenas no seu navegador (localStorage). Ferramenta de apoio: confirme sempre com a coordenação do curso.`;

    montarLegenda();
    montarColunas();
    if (eletivas) montarClusters();
    if (eletivas) {
      $('#btnEl').addEventListener('click', alternarEletivas);
      atualizarBotaoEl();
      $('#introEl').innerHTML = (metaHoras.eletivas > 0
        ? `O currículo exige <strong>${metaHoras.eletivas} horas</strong> em disciplinas ${esc(rotuloEl().toLowerCase())}, escolhidas entre as opções abaixo (agrupadas por área). `
        : `Disciplinas ${esc(rotuloEl().toLowerCase())}, agrupadas por área. `) +
        'Disciplinas com pré-requisito <strong>variável</strong> (definido a cada oferta) ficam sempre disponíveis e não têm setas.';
    }
    $('#busca').addEventListener('input', buscar);
    $('#btnSim').addEventListener('click', alternarSimulacao);
    $('#btnReset').addEventListener('click', () => {
      if (!confirm(reais ? 'Desmarcar tudo na simulação? Seu progresso salvo não muda.' : 'Apagar todo o progresso marcado nesta árvore?')) return;
      concluidas.clear(); salvar(); renderizar();
    });
    window.addEventListener('resize', () => requestAnimationFrame(desenharArestas));
    $('#board').addEventListener('scroll', () => requestAnimationFrame(desenharArestas));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenharArestas);
  }

  function montarLegenda() {
    const dasObrig = new Set(CURSOS.filter(c => !c.eletiva).map(c => c.area));
    const soEletivas = new Set(CURSOS.filter(c => c.eletiva && !dasObrig.has(c.area)).map(c => c.area));
    const grupo = (titulo, ids) => ids.length ? `<div class="legend-group"><span class="legend-title">${titulo}</span>${
      ids.map(id => `<span class="legend-item"><span class="dot" style="background:${areas[id].cor}"></span>${esc(areas[id].nome)}</span>`).join('')}</div>` : '';
    const ordem = D.areas.map(a => a.id);
    $('#legenda').innerHTML = `
      <div class="legend-group"><span class="legend-title">Estado</span>
        <span class="legend-item">${P.icon('check')} Concluída</span>
        <span class="legend-item">${P.icon('star')} Disponível</span>
        <span class="legend-item">${P.icon('lock')} Bloqueada</span></div>
      ${grupo(dasObrig.size > 12 ? 'Cor = área' : 'Área', ordem.filter(i => dasObrig.has(i)))}
      ${grupo(`Áreas (${esc(rotuloEl().toLowerCase())})`, ordem.filter(i => soEletivas.has(i)))}
      <div class="legend-group faint">Clique numa disciplina disponível para concluí-la · passe o mouse para ver pré-requisitos</div>`;
  }

  function alternarSimulacao() {
    if (reais) { concluidas = reais; reais = null; }
    else { reais = concluidas; concluidas = new Set(reais); }
    const sim = !!reais, b = $('#btnSim');
    b.innerHTML = sim ? `${P.icon('x')} Sair da simulação` : `${P.icon('eye')} Simular`;
    b.classList.toggle('active', sim);
    b.setAttribute('aria-pressed', sim);
    $('#btnReset').innerHTML = `${P.icon('reset')} ${sim ? 'Zerar simulação' : 'Resetar progresso'}`;
    $('#avisoSim').hidden = !sim;
    renderizar();
  }

  function criarNo(c) {
    const a = areas[c.area];
    const n = document.createElement('div');
    n.className = 'node';
    n.dataset.codigo = c.codigo;
    n.innerHTML = `<span class="faixa" style="background:${a.cor}"></span>
      <div class="linha"><span class="codigo">${esc(c.codigo)}</span><span class="estado"></span></div>
      <div class="nome">${esc(c.nome)}</div>
      <div class="rodape-no"><span>${c.horas}h</span><span class="area-tag" style="border-color:${a.cor};background:color-mix(in srgb,${a.cor} 18%,transparent)">${esc(a.id.length <= 4 ? a.id : a.nome.slice(0, 4))}</span></div>
      ${c.variavel ? '<span class="variavel">Pré-req. variável</span>' : ''}`;
    n.addEventListener('click', () => clicar(c));
    n.addEventListener('mouseenter', () => entrar(c));
    n.addEventListener('mouseleave', sair);
    n.addEventListener('mousemove', posicionarDica);
    nos[c.codigo] = n;
    return n;
  }

  function montarColunas() {
    const cols = $('#columns');
    const max = Math.max(...CURSOS.filter(c => !c.eletiva).map(c => c.periodo), 0);
    const horasPer = {};
    (D.periodos || []).forEach(p => horasPer[p.numero] = p.horasRecomendadas);
    for (let p = 1; p <= max; p++) {
      const col = document.createElement('div');
      col.className = 'column';
      col.innerHTML = `<div class="col-head"><div class="periodo">${p}º período</div>${horasPer[p] != null ? `<div class="horas">${horasPer[p]}h recomendadas</div>` : ''}</div>`;
      CURSOS.filter(c => !c.eletiva && c.periodo === p).forEach(c => col.appendChild(criarNo(c)));
      cols.appendChild(col);
    }
  }

  function montarClusters() {
    const alvo = $('#clusters');
    D.areas.forEach(a => {
      const lista = CURSOS.filter(c => c.eletiva && c.area === a.id);
      if (!lista.length) return;
      const box = document.createElement('div');
      box.className = 'cluster';
      box.innerHTML = `<div class="cluster-topo"><span class="chip" style="border-color:${a.cor};background:color-mix(in srgb,${a.cor} 18%,transparent)">${esc(a.nome)}</span><span class="qtd">${lista.length} disciplina${lista.length > 1 ? 's' : ''}</span></div>`;
      const w = document.createElement('div');
      w.className = 'cluster-nos';
      lista.forEach(c => w.appendChild(criarNo(c)));
      box.appendChild(w);
      alvo.appendChild(box);
    });
  }

  /* ---------- renderização ---------- */
  function renderizar() {
    CURSOS.forEach(c => {
      const s = status(c);
      const n = nos[c.codigo];
      n.classList.remove('done', 'available', 'locked');
      n.classList.add(s);
      n.classList.toggle('simulada', !!reais && s === 'done' && !reais.has(c.codigo));
      n.querySelector('.estado').innerHTML = P.icon(ICONE[s]);
      n.dataset.estado = s;
    });
    const obrig = CURSOS.filter(c => !c.eletiva);
    $('#stCursos').textContent = `${obrig.filter(c => concluidas.has(c.codigo)).length} / ${obrig.length}`;
    const ho = horasDe(false);
    $('#stHoras').textContent = `${ho}h / ${metaHoras.obrigatorias}h`;
    $('#barHoras').style.width = Math.min(100, metaHoras.obrigatorias ? ho / metaHoras.obrigatorias * 100 : 0) + '%';
    if ($('#stEl')) {
      const he = horasDe(true);
      $('#stEl').textContent = `${he}h / ${metaHoras.eletivas}h`;
      $('#barEl').style.width = Math.min(100, he / metaHoras.eletivas * 100) + '%';
    }
    requestAnimationFrame(desenharArestas);
  }

  function visivel(n) { return !!n && n.offsetParent !== null; }

  function estiloAresta(de, para) {
    const d = concluidas.has(de), p = concluidas.has(para);
    if (d && p) return { cor: 'var(--green)', w: 2.4, tr: '', op: .9, m: 'verde' };
    if (d) return { cor: 'var(--gold-line)', w: 2.2, tr: '', op: .85, m: 'dourado' };
    return { cor: 'var(--edge-gray)', w: 1.5, tr: '4,4', op: .7, m: 'cinza' };
  }

  function desenharArestas() {
    const wrap = $('#pageWrap'); if (!wrap) return;
    const base = wrap.getBoundingClientRect();
    const svg = $('#edges');
    svg.setAttribute('width', wrap.scrollWidth);
    svg.setAttribute('height', wrap.scrollHeight);
    const cores = { verde: 'var(--green)', dourado: 'var(--gold-line)', cinza: 'var(--edge-gray)' };
    let html = '<defs>' + Object.entries(cores).map(([k, c]) =>
      `<marker id="seta-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" style="fill:${c}"/></marker>`).join('') + '</defs>';
    arestas = [];
    CURSOS.forEach(c => {
      if (c.variavel || !visivel(nos[c.codigo])) return;
      const b = nos[c.codigo].getBoundingClientRect();
      c.deps.forEach(d => {
        if (!porCodigo[d] || !visivel(nos[d])) return;
        const a = nos[d].getBoundingClientRect();
        const x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top;
        const x2 = b.left - base.left, y2 = b.top + b.height / 2 - base.top;
        const dx = Math.max(40, (x2 - x1) * .5);
        const e = estiloAresta(d, c.codigo);
        html += `<path data-de="${esc(d)}" data-para="${esc(c.codigo)}" d="M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}" fill="none" style="stroke:${e.cor}" stroke-width="${e.w}" stroke-dasharray="${e.tr}" data-op="${e.op}" data-w="${e.w}" opacity="${e.op}" marker-end="url(#seta-${e.m})"/>`;
      });
    });
    svg.innerHTML = html;
    aplicarDestaqueArestas();
  }

  function aplicarDestaqueArestas() {
    document.querySelectorAll('#edges path').forEach(p => {
      if (!hover) { p.setAttribute('opacity', p.dataset.op); p.setAttribute('stroke-width', p.dataset.w); return; }
      const ativa = p.dataset.de === hover || p.dataset.para === hover;
      p.setAttribute('opacity', ativa ? 1 : .1);
      p.setAttribute('stroke-width', ativa ? +p.dataset.w + 1.2 : p.dataset.w);
    });
  }

  /* ---------- interação ---------- */
  function clicar(c) {
    const s = status(c);
    const n = nos[c.codigo];
    if (s === 'locked') { n.classList.remove('tremer'); void n.offsetWidth; n.classList.add('tremer'); return; }
    if (s === 'done') concluidas.delete(c.codigo); else concluidas.add(c.codigo);
    salvar(); renderizar();
    if (hover === c.codigo) mostrarDica(c);
  }

  function entrar(c) {
    hover = c.codigo;
    nos[c.codigo].classList.add('hl-origem');
    c.deps.forEach(d => nos[d] && nos[d].classList.add('hl-pre'));
    c.libera.forEach(d => nos[d] && nos[d].classList.add('hl-lib'));
    aplicarDestaqueArestas();
    mostrarDica(c);
  }
  function sair() {
    hover = null;
    document.querySelectorAll('.hl-origem,.hl-pre,.hl-lib').forEach(n => n.classList.remove('hl-origem', 'hl-pre', 'hl-lib'));
    aplicarDestaqueArestas();
    $('#tooltip').classList.remove('show');
  }

  function itemPre(no, depth) {
    if (no.t === 'COD') {
      const c = porCodigo[no.codigo];
      if (no.coreq) {
        const ok = c && concluidas.has(no.codigo);
        return `<div class="item ${ok ? 'ok' : 'neutro'}">${P.icon(ok ? 'check' : 'star')}<span>${esc(c ? c.nome : no.codigo)} <span class="faint">(correquisito: pode cursar junto)</span></span></div>`;
      }
      if (!c) return `<div class="item neutro">${P.icon('warn')}<span>${esc(no.codigo)} <span class="faint">(fora deste catálogo; não conta como cumprido)</span></span></div>`;
      const ok = concluidas.has(no.codigo);
      return `<div class="item ${ok ? 'ok' : 'falta'}">${P.icon(ok ? 'check' : 'x')}<span>${esc(c.nome)}</span></div>`;
    }
    if (no.t === 'HORAS') {
      const h = horasTotais(), ok = h >= no.valor;
      return `<div class="item ${ok ? 'ok' : 'falta'}">${P.icon(ok ? 'check' : 'x')}<span>${no.valor}h cursadas no total <span class="faint">(você tem ${h}h)</span></span></div>`;
    }
    const partes = no.itens.map(n => itemPre(n, depth + 1));
    if (partes.length <= 1) return partes.join('');
    const cola = no.t === 'E' ? 'e' : 'ou';
    const corpo = partes.join(`<div class="conector">${cola}</div>`);
    return depth ? `<div class="grupo">${corpo}</div>` : corpo;
  }

  function mostrarDica(c) {
    const s = status(c), a = areas[c.area];
    let pre;
    if (c.variavel) pre = '<div class="item neutro">Variável: definido a cada oferta; sempre disponível, sem dependências.</div>';
    else if (c.expr) pre = itemPre(c.expr, 0);
    else pre = '<div class="item ok">Nenhum</div>';
    const lib = c.libera.length ? c.libera.map(u => `<div class="item neutro">→ <span>${esc(porCodigo[u].nome)}</span></div>`).join('') : '<div class="item neutro">Nenhuma</div>';
    const tipo = c.eletiva ? rotuloEl1() : `${c.periodo}º período`;
    $('#tooltip').innerHTML = `
      <h4>${esc(c.nome)}</h4>
      <div class="meta">${esc(c.codigo)} · ${c.horas}h · <span class="dot" style="background:${a.cor}"></span>${esc(a.nome)} · ${esc(tipo)} · <strong>${ROTULO[s]}${reais && s === 'done' && !reais.has(c.codigo) ? ' (simulação)' : ''}</strong></div>
      <div class="sec"><div class="rot">Pré-requisitos</div>${pre}</div>
      <div class="sec"><div class="rot">Desbloqueia</div>${lib}</div>
      ${c.observacao ? `<div class="sec"><div class="rot">Observação</div><div class="item neutro">${esc(c.observacao)}</div></div>` : ''}`;
    $('#tooltip').classList.add('show');
  }

  function posicionarDica(e) {
    const t = $('#tooltip'), pad = 16;
    const w = t.offsetWidth || 310, h = t.offsetHeight || 220;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > innerWidth - 8) x = e.clientX - w - pad;
    if (y + h > innerHeight - 8) y = Math.max(8, e.clientY - h - pad);
    t.style.left = x + 'px'; t.style.top = y + 'px';
  }

  function atualizarBotaoEl() {
    const b = $('#btnEl'); if (!b) return;
    const n = CURSOS.filter(c => c.eletiva).length;
    b.textContent = eletivasVisiveis ? `Ocultar ${rotuloEl().toLowerCase()}` : `Mostrar ${rotuloEl().toLowerCase()} (${n})`;
    b.classList.toggle('active', eletivasVisiveis);
  }
  function alternarEletivas() {
    eletivasVisiveis = !eletivasVisiveis;
    $('#secEl').hidden = !eletivasVisiveis;
    atualizarBotaoEl();
    requestAnimationFrame(desenharArestas);
  }

  function buscar(e) {
    const t = e.target.value.trim().toLowerCase();
    let abrir = false;
    CURSOS.forEach(c => {
      const n = nos[c.codigo];
      if (!t) { n.classList.remove('dim', 'achado'); return; }
      const ok = c.codigo.toLowerCase().includes(t) || c.nome.toLowerCase().includes(t);
      n.classList.toggle('achado', ok);
      n.classList.toggle('dim', !ok);
      if (ok && c.eletiva) abrir = true;
    });
    if (abrir && !eletivasVisiveis) alternarEletivas();
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
