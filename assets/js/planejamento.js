/* Planejamento do curso: distribui as disciplinas que faltam pelos próximos semestres.
 * As concluídas vêm do progresso da árvore; os avisos de conflito, do histórico de grades. */
(function () {
  const P = window.PreReq;
  const { esc, $ } = P;
  const Expr = P.Expr, H = P.Historico;

  const q = P.params();
  let FONTE, ID, D, CURSOS = [], porCodigo = {}, areas = {}, historico = [];
  let feitas = new Set();
  let estado;              // {atual:"2027/1", colunas:n, plano:{codigo:"2027/3"}}
  let escolhida = null;    // código selecionado por clique (alternativa ao arrastar)
  let arrastando = null;

  /* ---------- carga ---------- */
  async function iniciar() {
    P.cabecalho($('#topo'), { titulo: 'Planejamento do curso', pagina: 'plano' });
    const app = $('#app');
    let arvores;
    try {
      await P.Ctx.carregar();
      const { inst, curso } = P.Ctx.atual();
      if (!inst || !curso) { location.replace('index.html'); return; }
      arvores = P.Ctx.doContexto('arvore');
      const pedida = arvores.find(a => a.id === q.get('id') && a.fonte === (q.get('fonte') || 'repo'));
      const arv = pedida || arvores[0];
      if (!arv) throw new Error('Este curso ainda não tem uma árvore de disciplinas. Importe uma para planejar.');
      ({ fonte: FONTE, id: ID } = arv);
      D = await P.carregar('arvore', FONTE, ID);
    } catch (e) { return P.mostrarErro(app, 'Não foi possível abrir o planejamento', e.message); }

    const grades = await Promise.all(P.Ctx.doContexto('grade').map(g => P.carregar('grade', g.fonte, g.id).catch(() => null)));
    historico = H.indexar(grades.filter(Boolean));

    montarDados();
    carregarEstado();
    montarPagina(arvores);
    renderizar();
  }

  function montarDados() {
    D.areas.forEach(a => areas[a.id] = a);
    CURSOS = D.disciplinas.map(d => ({
      codigo: d.codigo, nome: d.nome, horas: d.horas, eletiva: d.tipo === 'eletiva',
      periodo: d.periodo || null, area: d.area,
      expr: !d.prerequisitoVariavel && d.prerequisitos ? Expr.analisar(d.prerequisitos).arvore : null,
    }));
    CURSOS.forEach(c => porCodigo[c.codigo] = c);
    const prog = P.Store.obterProgresso('arvore', FONTE, ID);
    feitas = new Set(((prog && prog.concluidas) || []).filter(c => porCodigo[c]));
  }

  function semestrePadrao() {
    const ultimo = historico[historico.length - 1];
    if (ultimo) return H.rotulo(ultimo);
    const hoje = new Date();
    return `${hoje.getFullYear()}/${hoje.getMonth() < 7 ? 1 : 3}`;
  }

  function carregarEstado() {
    const s = P.Store.obterProgresso('plano', FONTE, ID) || {};
    estado = {
      atual: H.semestre(s.atual) ? s.atual : semestrePadrao(),
      colunas: Number.isInteger(s.colunas) && s.colunas > 0 ? s.colunas : 1,
      plano: s.plano && typeof s.plano === 'object' ? s.plano : {},
    };
  }
  function salvar() {
    const r = P.Store.salvarProgresso('plano', FONTE, ID, estado);
    if (!r.ok) P.toast(r.erro, true);
  }

  /* ---------- regras ---------- */
  function colunas() {
    const out = [H.semestre(estado.atual)];
    while (out.length < estado.colunas) out.push(H.proximo(out[out.length - 1]));
    return out;
  }
  /** Coluna em que a disciplina está, ou -1. Concluídas e semestres fora da tela não contam. */
  function colunaDe(cod, cols) {
    if (feitas.has(cod) || !estado.plano[cod]) return -1;
    return cols.findIndex(s => H.rotulo(s) === estado.plano[cod]);
  }
  /** O que já estará cumprido ao chegar na coluna n. */
  function antesDe(n, cols) {
    const set = new Set(feitas);
    CURSOS.forEach(c => { const i = colunaDe(c.codigo, cols); if (i >= 0 && i < n) set.add(c.codigo); });
    let horas = 0;
    set.forEach(c => horas += porCodigo[c].horas);
    return { set, horas };
  }
  const liberada = (c, ctx) => Expr.avaliar(c.expr, ctx.set, ctx.horas, x => !!porCodigo[x]);

  function faltando(c, ctx) {
    const out = [];
    (function ver(no) {
      if (!no || Expr.avaliar(no, ctx.set, ctx.horas, x => !!porCodigo[x])) return;
      if (no.t === 'COD') out.push(no.codigo);
      else if (no.t === 'HORAS') out.push(`${no.valor}h cursadas`);
      else no.itens.forEach(ver);
    })(c.expr);
    return [...new Set(out)].join(', ');
  }

  /* ---------- ações ---------- */
  function mover(cod, destino) {   // destino: índice da coluna, ou null para voltar à lista
    const c = porCodigo[cod], cols = colunas();
    if (destino == null) delete estado.plano[cod];
    else {
      const ctx = antesDe(destino, cols);
      ctx.set.delete(cod);
      if (!liberada(c, ctx)) { P.toast(`${cod} precisa antes de: ${faltando(c, ctx)}`, true); return; }
      estado.plano[cod] = H.rotulo(cols[destino]);
    }
    escolhida = null;
    salvar(); renderizar();
  }

  /* ---------- página ---------- */
  function opcoesSemestre() {
    const atual = H.semestre(estado.atual);
    const base = H.semestre(semestrePadrao()).ano;
    const ini = Math.min(atual.ano, base - 4), fim = Math.max(atual.ano, base + 4);
    let html = '';
    for (let ano = ini; ano <= fim; ano++) for (const sem of [1, 3])
      html += `<option${`${ano}/${sem}` === estado.atual ? ' selected' : ''}>${ano}/${sem}</option>`;
    return html;
  }

  function montarPagina(arvores) {
    document.title = `Planejamento — ${D.meta.titulo}`;
    const app = $('#app');
    app.innerHTML = `
      <aside id="lateral">
        <div class="aside-topo">
          ${arvores.length > 1 ? `<label class="campo"><span>Matriz</span><span class="select-wrap"><select class="select" id="selArvore">${
            arvores.map(a => `<option value="${esc(a.fonte)}|${esc(a.id)}"${a.id === ID && a.fonte === FONTE ? ' selected' : ''}>${esc(a.titulo)}</option>`).join('')}</select></span></label>` : ''}
          <label class="campo"><span>Período atual</span><span class="select-wrap"><select class="select" id="selAtual">${opcoesSemestre()}</select></span></label>
          <p>Arraste uma disciplina para um período (ou clique nela e depois no período). Arraste de volta para cá para tirar.</p>
          <input id="busca" class="input" type="search" placeholder="Buscar disciplina ou código" aria-label="Buscar">
        </div>
        <div id="lista"></div>
      </aside>
      <section class="area-plano">
        <div class="resumo" id="resumo"></div>
        <div id="colunas"></div>
        <p class="nota">Choques comparam só semestres de mesmo código (/1 com /1, /3 com /3) e só contam quando nenhuma combinação de turmas cabe. As concluídas vêm da <a href="${P.link('arvore', FONTE, ID)}">árvore de disciplinas</a>.</p>
      </section>`;

    $('#selAtual').addEventListener('change', e => { estado.atual = e.target.value; salvar(); renderizar(); });
    if ($('#selArvore')) $('#selArvore').addEventListener('change', e => {
      const [fonte, id] = e.target.value.split('|');
      location.href = `planejamento.html?fonte=${fonte}&id=${encodeURIComponent(id)}`;
    });
    $('#busca').addEventListener('input', desenharLista);

    app.addEventListener('click', e => {
      if (e.target.closest('#addCol')) {
        estado.colunas++; salvar(); renderizar();
        $('#colunas').scrollLeft = $('#colunas').scrollWidth;   // mantém o botão de adicionar à vista
        return;
      }
      if (e.target.closest('#remCol')) {
        const ultima = H.rotulo(colunas()[estado.colunas - 1]);
        Object.keys(estado.plano).forEach(k => { if (estado.plano[k] === ultima) delete estado.plano[k]; });
        estado.colunas--; salvar(); renderizar(); return;
      }
      if (e.target.closest('#limpar')) {
        if (!confirm('Tirar todas as disciplinas do planejamento?')) return;
        estado.plano = {}; estado.colunas = 1; salvar(); renderizar(); return;
      }
      const x = e.target.closest('[data-tirar]');
      if (x) { mover(x.dataset.tirar, null); return; }
      const card = e.target.closest('.card[draggable="true"]');
      if (card) { escolhida = escolhida === card.dataset.codigo ? null : card.dataset.codigo; renderizar(); return; }
      if (!escolhida) return;
      const col = e.target.closest('.coluna');
      if (col) mover(escolhida, +col.dataset.i);
      else if (e.target.closest('#lista')) mover(escolhida, null);
    });

    const alvo = e => e.target.closest('.coluna, #lateral');
    app.addEventListener('dragstart', e => {
      const card = e.target.closest && e.target.closest('.card');
      if (!card) return;
      arrastando = card.dataset.codigo;
      e.dataTransfer.setData('text/plain', arrastando);
      e.dataTransfer.effectAllowed = 'move';
      marcarDestinos(arrastando);
    });
    app.addEventListener('dragend', () => { arrastando = null; marcarDestinos(escolhida); });
    app.addEventListener('dragover', e => {
      if (!arrastando || !alvo(e)) return;
      e.preventDefault();
      limparSobre(); alvo(e).classList.add('sobre');
    });
    app.addEventListener('drop', e => {
      const a = alvo(e);
      if (!arrastando || !a) return;
      e.preventDefault();
      const cod = arrastando;
      arrastando = null;
      limparSobre();
      mover(cod, a.id === 'lateral' ? null : +a.dataset.i);
      marcarDestinos(escolhida);
    });
  }

  const limparSobre = () => document.querySelectorAll('.sobre').forEach(n => n.classList.remove('sobre'));

  /** Realça as colunas que aceitam (ou não) a disciplina em movimento. */
  function marcarDestinos(cod) {
    limparSobre();
    const cols = colunas();
    document.querySelectorAll('.coluna').forEach(el => {
      el.classList.remove('pode', 'nao-pode');
      if (!cod) return;
      const ctx = antesDe(+el.dataset.i, cols);
      ctx.set.delete(cod);
      el.classList.add(liberada(porCodigo[cod], ctx) ? 'pode' : 'nao-pode');
    });
  }

  /* ---------- desenho ---------- */
  function card(c, { movel = true, extra = '', tirar = false, classe = '' } = {}) {
    return `<div class="card ${classe}${escolhida === c.codigo ? ' escolhida' : ''}" data-codigo="${esc(c.codigo)}" draggable="${movel}"${movel ? ' tabindex="0" role="button"' : ''}>
      <span class="faixa" style="background:${areas[c.area].cor}"></span>
      <div class="linha"><span class="codigo">${esc(c.codigo)}</span><span class="horas">${c.horas}h</span>
        ${tirar ? `<button type="button" class="tirar" data-tirar="${esc(c.codigo)}" aria-label="Tirar ${esc(c.nome)}" title="Tirar do período">×</button>` : ''}</div>
      <div class="nome">${esc(c.nome)}</div>${extra}</div>`;
  }

  function desenharLista() {
    const cols = colunas(), t = $('#busca').value.trim().toLowerCase();
    const tudo = antesDe(cols.length, cols);
    const soltas = CURSOS.filter(c => !feitas.has(c.codigo) && colunaDe(c.codigo, cols) < 0 &&
      (!t || `${c.codigo} ${c.nome}`.toLowerCase().includes(t)))
      .sort((a, b) => (a.periodo || 99) - (b.periodo || 99));
    const livres = soltas.filter(c => liberada(c, tudo));
    const presas = soltas.filter(c => !liberada(c, tudo));

    const livre = c => {
      const primeira = cols.findIndex((_, i) => liberada(c, antesDe(i, cols)));
      const quando = primeira === 0 ? '' : primeira > 0 ? `a partir de ${H.rotulo(cols[primeira])}` : `só depois de ${H.rotulo(cols[cols.length - 1])}`;
      return card(c, { extra: quando ? `<div class="obs">${quando}</div>` : '' });
    };
    const presa = c => card(c, { movel: false, classe: 'presa', extra: `<div class="obs">falta ${esc(faltando(c, tudo))}</div>` });
    const grupo = (titulo, itens, aberto) => itens.length
      ? `<details data-grupo="${titulo}"${aberto ? ' open' : ''}><summary>${titulo} <span class="faint">(${itens.length})</span></summary>${itens.join('')}</details>` : '';

    const abertos = {};
    document.querySelectorAll('#lista details').forEach(d => abertos[d.dataset.grupo] = d.open);
    const esta = (nome, padrao) => !!t || (nome in abertos ? abertos[nome] : padrao);
    const eletivas = (D.config && D.config.rotuloEletivas) || 'Eletivas';

    $('#lista').innerHTML =
      grupo('Liberadas', livres.filter(c => !c.eletiva).map(livre), esta('Liberadas', true)) +
      grupo(eletivas, livres.filter(c => c.eletiva).map(livre), esta(eletivas, false)) +
      grupo('Bloqueadas', presas.map(presa), esta('Bloqueadas', false)) ||
      '<div class="vazio">Nenhuma disciplina para mostrar.</div>';
  }

  function desenharColunas() {
    const cols = colunas();
    const html = cols.map((s, i) => {
      const ctx = antesDe(i, cols);
      const itens = CURSOS.filter(c => colunaDe(c.codigo, cols) === i);
      const choques = [], emChoque = new Set();
      itens.forEach((a, x) => itens.slice(x + 1).forEach(b => {
        const r = H.comparar(historico, s.sem, a.codigo, b.codigo);
        if (!r.conflitos.length) return;
        emChoque.add(a.codigo).add(b.codigo);
        choques.push({ a, b, ...r });
      }));
      const cards = itens.map(c => {
        let extra = '', classe = emChoque.has(c.codigo) ? 'choque' : '';
        if (!liberada(c, ctx)) { classe = 'invalida'; extra = `<div class="obs">falta ${esc(faltando(c, ctx))}</div>`; }
        else if (!H.ofertada(historico, s.sem, c.codigo)) extra = `<div class="obs">sem histórico em /${s.sem}</div>`;
        return card(c, { classe, extra, tirar: true });
      }).join('');
      const avisos = choques.map(k => `<div class="choque-aviso${k.conflitos.length === k.total ? ' sempre' : ''}">
        ${P.icon('warn')}<div><b>${esc(k.a.codigo)} × ${esc(k.b.codigo)}</b>: horários bateram em <b>${k.conflitos.length} de ${k.total}</b> ${k.total > 1 ? 'ofertas' : 'oferta'} /${s.sem}
        <span class="faint">(${k.conflitos.join(', ')})</span></div></div>`).join('');
      return `<div class="coluna" data-i="${i}">
        <div class="col-head"><div class="periodo">${H.rotulo(s)}${i === 0 ? ' <span class="badge">atual</span>' : ''}</div>
          <div class="total">${itens.length} disciplina${itens.length === 1 ? '' : 's'} · ${itens.reduce((n, c) => n + c.horas, 0)}h</div></div>
        ${avisos}${cards || '<div class="solte">Solte disciplinas aqui</div>'}</div>`;
    }).join('');

    $('#colunas').innerHTML = html + `<div class="acoes-col">
      <button type="button" class="btn primary" id="addCol">${P.icon('plus')} ${H.rotulo(H.proximo(cols[cols.length - 1]))}</button>
      ${cols.length > 1 ? `<button type="button" class="btn sm danger" id="remCol">${P.icon('trash')} Remover ${H.rotulo(cols[cols.length - 1])}</button>` : ''}</div>`;
  }

  function desenharResumo() {
    const cols = colunas();
    const obrig = CURSOS.filter(c => !c.eletiva);
    const concl = obrig.filter(c => feitas.has(c.codigo)).length;
    const plan = obrig.filter(c => colunaDe(c.codigo, cols) >= 0).length;
    const fora = Object.keys(estado.plano).filter(c => porCodigo[c] && !feitas.has(c) && colunaDe(c, cols) < 0).length;
    $('#resumo').innerHTML = `<span>Obrigatórias concluídas: <b>${concl}</b></span><span>Planejadas: <b>${plan}</b></span>
      <span>Faltam: <b>${obrig.length - concl - plan}</b></span>
      ${fora ? `<span class="badge warn">${fora} em período anterior ao atual: marque na árvore se já cursou</span>` : ''}
      <button type="button" class="btn sm danger" id="limpar">${P.icon('reset')} Limpar plano</button>`;
  }

  function renderizar() {
    const x = $('#colunas').scrollLeft;
    desenharLista(); desenharColunas(); desenharResumo();
    $('#colunas').scrollLeft = x;
    marcarDestinos(escolhida);
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && escolhida) { escolhida = null; renderizar(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('DOMContentLoaded', iniciar);
})();
