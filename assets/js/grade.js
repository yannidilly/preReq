/* Grade horária: montador genérico de arquivos preReq/grade@1,
 * com turmas adicionadas pela pessoa (manualmente ou por JSON), salvas no navegador. */
(function () {
  const P = window.PreReq;
  const { esc, $ } = P;
  const V = P.Validate;

  const q = P.params();
  const FONTE = q.get('fonte') === 'user' ? 'user' : 'repo';
  const ID = q.get('id') || '';

  const PALETA = ['#2563eb', '#db2777', '#16a34a', '#ea580c', '#7c3aed', '#0891b2', '#b45309', '#dc2626', '#4f46e5', '#059669', '#be185d', '#0369a1', '#4d7c0f', '#9333ea'];
  const HH = 44;   // px por hora

  let D, BASE = [], EXTRAS = [], T = [], grupos = [], cor = {}, selecao = new Map(), hover = null;
  let DIAS = [], H0 = 8, H1 = 18, temVagas = false;
  let editando = null;   // índice em EXTRAS durante a edição

  const chave = t => t.codigo || t.disciplina;
  const min = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const slots = t => t.horarios.map(h => ({ dia: h.dia, ini: min(h.inicio), fim: min(h.fim), local: h.local || '' }));
  const colide = (a, b) => a.dia === b.dia && a.ini < b.fim && b.ini < a.fim;
  const textoHorario = t => t.horarios.map(h => `${h.dia.slice(0, 3)} ${h.inicio}–${h.fim}${h.local ? ' (' + h.local + ')' : ''}`).join(' · ');
  const ehExtra = i => i >= BASE.length;

  async function iniciar() {
    P.cabecalho($('#topo'), { titulo: 'Grade horária', pagina: 'grade' });
    const app = $('#app');
    try {
      if (!ID) throw new Error('Nenhum arquivo selecionado. Volte ao início e escolha uma grade.');
      D = await P.carregar('grade', FONTE, ID);
    } catch (e) { return P.mostrarErro(app, 'Não foi possível abrir a grade', e.message); }

    BASE = D.turmas;
    EXTRAS = P.Store.obterExtras(FONTE, ID);
    const m = D.meta;
    document.title = `Grade horária — ${m.titulo}`;

    montarDados();
    carregarSelecao();

    app.innerHTML = `
      <aside>
        <div class="aside-topo">
          <button class="btn primary" id="btnAdd" type="button">${P.icon('plus')} Adicionar disciplina</button>
          <p>Clique numa turma para colocá-la na grade. Passe o mouse para ver a prévia.</p>
          <input id="busca" class="input" type="search" placeholder="Buscar disciplina, código ou docente" aria-label="Buscar">
          <label class="check"><input id="esconder" type="checkbox"> Esconder turmas que conflitam</label>
        </div>
        <div id="lista"></div>
      </aside>
      <main class="area-grade">
        <div class="resumo" id="resumo"></div>
        <div class="quadro" id="quadro"></div>
        <p class="nota">Vermelho listrado: horário sobreposto com outra disciplina escolhida. Tracejado: prévia da turma sob o mouse.${m.fonte ? ' Fonte: ' + esc(m.fonte) + '.' : ''} Ferramenta de apoio: confirme sempre no sistema acadêmico.</p>
      </main>`;
    montarDialogo();
    P.hidratarIcones(app);

    $('#lista').addEventListener('click', e => {
      const ac = e.target.closest('[data-acao]');
      if (ac) { acaoExtra(ac.dataset.acao, +ac.dataset.i); return; }
      const b = e.target.closest('.turma'); if (b) alternar(+b.dataset.i);
    });
    $('#lista').addEventListener('mouseover', e => {
      const b = e.target.closest('.turma'); const i = b ? +b.dataset.i : null;
      if (i !== hover) { hover = i; desenharQuadro(); }
    });
    $('#lista').addEventListener('mouseleave', () => { if (hover !== null) { hover = null; desenharQuadro(); } });
    $('#busca').addEventListener('input', desenharLista);
    $('#esconder').addEventListener('change', desenharLista);
    $('#btnAdd').addEventListener('click', () => abrirDialogo(null));
    $('#resumo').addEventListener('click', e => {
      if (e.target.closest('#limpar')) { selecao.clear(); salvar(); tudo(); }
    });
    tudo();
  }

  /* ---------- dados derivados (refeitos quando as turmas mudam) ---------- */
  function montarDados() {
    T = BASE.concat(EXTRAS);
    temVagas = T.some(t => t.vagas != null);
    const usados = new Set(T.flatMap(t => t.horarios.map(h => h.dia)));
    DIAS = V.DIAS.filter(d => d !== 'Domingo' || usados.has(d));
    const todos = T.flatMap(slots);
    H0 = Math.max(0, Math.min(8, Math.floor(Math.min(...todos.map(s => s.ini)) / 60)));
    H1 = Math.min(24, Math.max(18, Math.ceil(Math.max(...todos.map(s => s.fim)) / 60)));
    const mapa = new Map();
    T.forEach((t, i) => {
      const k = chave(t);
      if (!mapa.has(k)) mapa.set(k, { chave: k, nome: t.disciplina, codigo: t.codigo, itens: [] });
      mapa.get(k).itens.push(i);
    });
    grupos = [...mapa.values()];
    grupos.forEach((g, i) => { g.cor = PALETA[i % PALETA.length]; cor[g.chave] = g.cor; });
  }

  /* ---------- progresso ---------- */
  function nomesSelecao() { const o = {}; selecao.forEach((i, k) => o[k] = T[i].turma); return o; }
  function aplicarNomes(o) {
    selecao = new Map();
    Object.entries(o).forEach(([k, turma]) => {
      const i = T.findIndex(t => chave(t) === k && t.turma === turma);
      if (i >= 0) selecao.set(k, i);
    });
  }
  function carregarSelecao() {
    const p = P.Store.obterProgresso('grade', FONTE, ID);
    if (p && p.selecao) { aplicarNomes(p.selecao); return; }
    // migração da versão antiga (lista de índices em "grade65AC-v1")
    if (FONTE === 'repo' && ID === 'cc-ufjf-2027-1') {
      try {
        JSON.parse(localStorage.getItem('grade65AC-v1') || '[]').forEach(i => { if (T[i]) selecao.set(chave(T[i]), i); });
        if (selecao.size) salvar();
      } catch (e) { /* ignora */ }
    }
  }
  function salvar() {
    const r = P.Store.salvarProgresso('grade', FONTE, ID, { selecao: nomesSelecao() });
    if (!r.ok) P.toast(r.erro, true);
  }
  function salvarExtras() {
    const r = P.Store.salvarExtras(FONTE, ID, EXTRAS);
    if (!r.ok) P.toast(r.erro, true);
    return r.ok;
  }
  /** Muda EXTRAS preservando a seleção (os índices mudam). */
  function mudarExtras(fn) {
    const nomes = nomesSelecao();
    fn();
    montarDados();
    aplicarNomes(nomes);
    salvarExtras(); salvar();
    tudo();
  }

  function conflitosDe(idx) {
    const me = T[idx], k = chave(me), meus = slots(me), out = [];
    selecao.forEach((j, kk) => {
      if (kk === k) return;
      const os = slots(T[j]);
      if (meus.some(a => os.some(b => colide(a, b)))) out.push(T[j]);
    });
    return out;
  }

  function alternar(idx) {
    const k = chave(T[idx]);
    if (selecao.get(k) === idx) selecao.delete(k); else selecao.set(k, idx);
    salvar(); tudo();
  }

  /* ---------- desenho ---------- */
  function desenharLista() {
    const t = $('#busca').value.trim().toLowerCase();
    const esconder = $('#esconder').checked;
    let html = '';
    grupos.forEach(g => {
      let linhas = '';
      g.itens.forEach(i => {
        const x = T[i];
        if (t && !`${g.nome} ${g.codigo || ''} ${x.docente || ''} ${x.turma}`.toLowerCase().includes(t)) return;
        const sel = selecao.get(g.chave) === i;
        const conf = conflitosDe(i);
        if (esconder && conf.length && !sel) return;
        const v = x.vagas;
        const selos = (ehExtra(i) ? '<span class="badge warn">adicionada por você</span>' : '') +
          (temVagas && v != null ? (v > 0 ? `<span class="badge ok">${v} vaga${v > 1 ? 's' : ''}</span>` : `<span class="badge">sem vaga</span>`) : '') +
          (conf.length ? `<span class="badge bad">conflita: ${esc(conf.map(c => c.codigo || c.disciplina).join(', '))}</span>` : '<span class="badge ok">sem conflito</span>');
        const acoes = ehExtra(i) ? `<span class="acoes-turma">
            <button class="btn sm so-icone" type="button" data-acao="editar" data-i="${i}" aria-label="Editar turma ${esc(x.turma)} de ${esc(x.disciplina)}" title="Editar">${P.icon('edit')}</button>
            <button class="btn sm so-icone danger" type="button" data-acao="remover" data-i="${i}" aria-label="Remover turma ${esc(x.turma)} de ${esc(x.disciplina)}" title="Remover">${P.icon('trash')}</button></span>` : '';
        linhas += `<div class="turma-wrap${acoes ? ' tem-acoes' : ''}"><button class="turma${sel ? ' sel' : ''}${conf.length && !sel ? ' conf' : ''}" data-i="${i}">
          <div class="t1">Turma ${esc(x.turma)}${x.docente ? ' · ' + esc(x.docente) : ''}</div>
          <div class="t2">${esc(textoHorario(x))}</div><div class="selos">${selos}</div></button>${acoes}</div>`;
      });
      if (linhas) html += `<div class="disc"><h2><span class="swatch" style="background:${g.cor}"></span>${esc(g.nome)}${g.codigo ? ` <span class="cod">${esc(g.codigo)}</span>` : ''}</h2>${linhas}</div>`;
    });
    $('#lista').innerHTML = html || '<div class="vazio">Nenhuma turma encontrada.</div>';
  }

  function blocoHtml(b) {
    const t = T[b.i];
    const top = (b.ini - H0 * 60) / 60 * HH, h = (b.fim - b.ini) / 60 * HH;
    const c = cor[b.chave];
    const titulo = `${t.disciplina} - turma ${t.turma}${t.docente ? ' - ' + t.docente : ''}`;
    const nome = t.disciplina.replace(/\s*\(.*?\)\s*$/, '');
    const rotulo = `<b>${esc(nome)}</b><br>${esc(t.codigo || '')}${t.codigo ? ' · ' : ''}Turma ${esc(t.turma)}${b.local ? '<br>' + esc(b.local) : ''}`;
    if (b.previa) {
      const cc = b.conf ? '#d64545' : c;
      return `<div class="bloco previa" title="${esc(titulo)}" style="top:${top}px;height:${h}px;border-color:${cc};color:${cc}">${rotulo}</div>`;
    }
    return `<div class="bloco${b.conf ? ' conf' : ''}" title="${esc(titulo)}" style="top:${top}px;height:${h}px;background:${c}">${rotulo}</div>`;
  }

  function desenharQuadro() {
    const blocos = [];
    selecao.forEach((i, k) => slots(T[i]).forEach(s => blocos.push({ ...s, i, chave: k, previa: false, conf: false })));
    for (let a = 0; a < blocos.length; a++) for (let b = a + 1; b < blocos.length; b++)
      if (blocos[a].chave !== blocos[b].chave && colide(blocos[a], blocos[b])) blocos[a].conf = blocos[b].conf = true;
    if (hover != null && T[hover] && !selecao.has(chave(T[hover]))) {
      const k = chave(T[hover]);
      slots(T[hover]).forEach(s => {
        blocos.push({ ...s, i: hover, chave: k, previa: true, conf: blocos.some(b => !b.previa && b.chave !== k && colide(b, s)) });
      });
    }
    const alt = (H1 - H0) * HH;
    const linhas = Array.from({ length: H1 - H0 }, (_, n) => `<div class="linha-h" style="top:${n * HH}px"></div>`).join('');
    const rot = Array.from({ length: H1 - H0 + 1 }, (_, n) => `<div class="rotulo" style="top:${n * HH - 9}px">${String(H0 + n).padStart(2, '0')}:00</div>`).join('');
    const cols = DIAS.map(d => `<div class="dia" style="height:${alt}px">${linhas}${blocos.filter(b => b.dia === d).map(blocoHtml).join('')}</div>`).join('');
    const quadro = $('#quadro');
    quadro.style.setProperty('--dias', DIAS.length);
    quadro.innerHTML = `<div class="cab"></div>${DIAS.map(d => `<div class="cab">${d}</div>`).join('')}<div class="rotulos" style="height:${alt}px">${rot}</div>${cols}`;
  }

  function desenharResumo() {
    const sel = [...selecao.values()].map(i => T[i]);
    let pares = 0;
    for (let a = 0; a < sel.length; a++) for (let b = a + 1; b < sel.length; b++) {
      const A = slots(sel[a]), B = slots(sel[b]);
      if (A.some(x => B.some(y => colide(x, y)))) pares++;
    }
    const vagas = sel.reduce((s, t) => s + (t.vagas || 0), 0);
    $('#resumo').innerHTML = `<span>Disciplinas escolhidas: <b>${sel.length}</b></span>
      ${temVagas ? `<span>Vagas somadas: <b>${vagas}</b></span>` : ''}
      <span>Conflitos: <b style="color:${pares ? 'var(--red)' : 'var(--green)'}">${pares}</b></span>
      <button class="btn sm danger" id="limpar">${P.icon('reset')} Limpar grade</button>`;
  }

  function tudo() { desenharLista(); desenharQuadro(); desenharResumo(); }

  /* ---------- adicionar / editar / remover turmas ---------- */
  function acaoExtra(acao, i) {
    const ex = i - BASE.length;
    if (acao === 'editar') abrirDialogo(ex);
    else if (acao === 'remover') {
      const t = EXTRAS[ex];
      if (!confirm(`Remover a turma ${t.turma} de "${t.disciplina}" que você adicionou?`)) return;
      mudarExtras(() => EXTRAS.splice(ex, 1));
      P.toast('Turma removida');
    }
  }

  function linhaHorario(h) {
    h = h || { dia: 'Segunda', inicio: '', fim: '', local: '' };
    const div = document.createElement('div');
    div.className = 'hor-linha';
    div.innerHTML = `
      <span class="select-wrap"><select class="select h-dia" aria-label="Dia da semana">${V.DIAS.map(d => `<option${d === h.dia ? ' selected' : ''}>${d}</option>`).join('')}</select></span>
      <input class="input h-ini" type="time" value="${esc(h.inicio)}" aria-label="Início">
      <input class="input h-fim" type="time" value="${esc(h.fim)}" aria-label="Fim">
      <input class="input h-loc" type="text" value="${esc(h.local || '')}" placeholder="Local" aria-label="Local">
      <button class="btn sm so-icone danger" type="button" aria-label="Remover horário" title="Remover horário">${P.icon('trash')}</button>`;
    div.querySelector('button').addEventListener('click', () => {
      if ($('#horarios').children.length > 1) div.remove();
    });
    return div;
  }

  function montarDialogo() {
    const dlg = document.createElement('dialog');
    dlg.id = 'dlg';
    dlg.setAttribute('aria-labelledby', 'dlgTitulo');
    dlg.innerHTML = `
      <div class="dlg-topo"><h2 id="dlgTitulo">Adicionar disciplina</h2>
        <button class="btn sm so-icone" type="button" id="dlgFechar" aria-label="Fechar">${P.icon('x')}</button></div>
      <div class="abas-dlg" role="tablist">
        <button type="button" role="tab" id="tabManual" aria-selected="true">Manual</button>
        <button type="button" role="tab" id="tabJson" aria-selected="false">Arquivo JSON</button>
      </div>
      <form id="formManual" novalidate>
        <div class="dlg-corpo">
          <p class="dlg-ajuda">A turma é salva neste navegador e aparece na lista como se fizesse parte do arquivo. Use o mesmo código de uma disciplina existente para somá-la a ela.</p>
          <div class="form-grade">
            <label class="campo"><span>Código (opcional)</span><input class="input" id="fCodigo" placeholder="Ex.: DCC008" autocomplete="off"></label>
            <label class="campo"><span>Turma *</span><input class="input" id="fTurma" placeholder="Ex.: A" autocomplete="off"></label>
            <label class="campo largo"><span>Disciplina *</span><input class="input" id="fDisc" placeholder="Nome da disciplina" autocomplete="off"></label>
            <label class="campo"><span>Docente (opcional)</span><input class="input" id="fDoc" autocomplete="off"></label>
            <label class="campo"><span>Vagas (opcional)</span><input class="input" id="fVagas" type="number" min="0" step="1"></label>
            <div class="campo largo"><span>Horários *</span>
              <div class="horarios" id="horarios"></div>
              <div><button class="btn sm" type="button" id="addHorario">${P.icon('plus')} Adicionar horário</button></div>
            </div>
          </div>
          <div class="erros-dlg" id="errosManual" hidden></div>
        </div>
        <div class="dlg-rodape"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary" type="submit" id="btnSalvarManual">Salvar</button></div>
      </form>
      <div id="painelJson" hidden>
        <div class="dlg-corpo">
          <p class="dlg-ajuda">Cole ou escolha um arquivo JSON de turmas (formato <code>preReq/turmas@1</code>; um arquivo de grade <code>preReq/grade@1</code> também serve). Precisa de ajuda para gerá-lo? Veja o <a href="guia.html?tipo=turmas">guia de importação</a> ou
            <a href="guia/exemplo-turmas.json" download>baixe o exemplo</a>.</p>
          <input class="input" type="file" id="jArquivo" accept=".json,application/json" style="width:100%;margin-bottom:10px" aria-label="Arquivo JSON">
          <textarea class="input" id="jTexto" placeholder='{ "schema": "preReq/turmas@1", "turmas": [ ... ] }' aria-label="Conteúdo JSON"></textarea>
          <div class="erros-dlg" id="errosJson" hidden></div>
        </div>
        <div class="dlg-rodape"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary" type="button" id="btnImportarJson">Adicionar turmas</button></div>
      </div>`;
    document.body.appendChild(dlg);

    const aba = nome => {
      $('#tabManual').setAttribute('aria-selected', nome === 'manual');
      $('#tabJson').setAttribute('aria-selected', nome === 'json');
      $('#formManual').hidden = nome !== 'manual';
      $('#painelJson').hidden = nome !== 'json';
    };
    $('#tabManual').addEventListener('click', () => aba('manual'));
    $('#tabJson').addEventListener('click', () => aba('json'));
    dlg._aba = aba;
    dlg.querySelectorAll('[data-fechar]').forEach(b => b.addEventListener('click', () => dlg.close()));
    $('#dlgFechar').addEventListener('click', () => dlg.close());
    $('#addHorario').addEventListener('click', () => $('#horarios').appendChild(linhaHorario()));
    $('#formManual').addEventListener('submit', e => { e.preventDefault(); salvarManual(); });
    $('#jArquivo').addEventListener('change', async e => {
      const f = e.target.files[0];
      if (f) $('#jTexto').value = await f.text();
    });
    $('#btnImportarJson').addEventListener('click', importarJson);
  }

  function abrirDialogo(ex) {
    editando = ex;
    const dlg = $('#dlg');
    const t = ex == null ? null : EXTRAS[ex];
    $('#dlgTitulo').textContent = t ? 'Editar turma adicionada' : 'Adicionar disciplina';
    $('#tabJson').hidden = !!t;
    dlg._aba('manual');
    $('#fCodigo').value = t ? t.codigo || '' : '';
    $('#fTurma').value = t ? t.turma : '';
    $('#fDisc').value = t ? t.disciplina : '';
    $('#fDoc').value = t ? t.docente || '' : '';
    $('#fVagas').value = t && t.vagas != null ? t.vagas : '';
    $('#horarios').innerHTML = '';
    (t ? t.horarios : [null]).forEach(h => $('#horarios').appendChild(linhaHorario(h)));
    $('#errosManual').hidden = true; $('#errosJson').hidden = true;
    $('#jTexto').value = ''; $('#jArquivo').value = '';
    dlg.showModal();
    $('#fDisc').focus();
  }

  function mostrarErros(el, lista) {
    el.hidden = !lista.length;
    el.innerHTML = lista.length ? `<strong>Corrija antes de salvar:</strong><ul>${lista.slice(0, 12).map(e => `<li>${esc(e)}</li>`).join('')}${lista.length > 12 ? `<li>… e mais ${lista.length - 12}</li>` : ''}</ul>` : '';
  }

  function salvarManual() {
    const erros = [];
    const codigo = $('#fCodigo').value.trim(), turma = $('#fTurma').value.trim(), disc = $('#fDisc').value.trim();
    const doc = $('#fDoc').value.trim(), vagasTxt = $('#fVagas').value.trim();
    if (!disc) erros.push('Informe o nome da disciplina.');
    if (!turma) erros.push('Informe a turma (ex.: A).');
    if (/\s/.test(codigo)) erros.push('O código não pode ter espaços.');
    let vagas = null;
    if (vagasTxt !== '') { vagas = Number(vagasTxt); if (!Number.isInteger(vagas) || vagas < 0) erros.push('Vagas deve ser um número inteiro maior ou igual a 0.'); }
    const horarios = [];
    [...$('#horarios').children].forEach((l, n) => {
      const h = { dia: l.querySelector('.h-dia').value, inicio: l.querySelector('.h-ini').value, fim: l.querySelector('.h-fim').value };
      const loc = l.querySelector('.h-loc').value.trim();
      if (loc) h.local = loc;
      if (!h.inicio || !h.fim) erros.push(`Horário ${n + 1}: preencha início e fim.`);
      else if (min(h.fim) <= min(h.inicio)) erros.push(`Horário ${n + 1}: o fim deve ser depois do início.`);
      horarios.push(h);
    });
    const nova = { disciplina: disc, turma, horarios };
    if (codigo) nova.codigo = codigo;
    if (doc) nova.docente = doc;
    if (vagas != null) nova.vagas = vagas;
    if (!erros.length) {
      const dup = T.findIndex((t, i) => chave(t) === chave(nova) && t.turma === nova.turma && !(ehExtra(i) && i - BASE.length === editando));
      if (dup >= 0) erros.push(`Já existe a turma ${turma} de "${chave(nova)}". Use outra turma ou edite a existente.`);
      const nomeExistente = T.find(t => t.codigo && t.codigo === codigo && t.disciplina !== disc);
      if (codigo && nomeExistente) erros.push(`O código ${codigo} já pertence a "${nomeExistente.disciplina}". Use o mesmo nome para somar a ela.`);
    }
    if (!erros.length) { const r = V.validarTurma(nova, 'Turma'); r.erros.forEach(e => erros.push(e)); }
    mostrarErros($('#errosManual'), erros);
    if (erros.length) return;
    mudarExtras(() => { if (editando == null) EXTRAS.push(nova); else EXTRAS[editando] = nova; });
    $('#dlg').close();
    P.toast(editando == null ? 'Disciplina adicionada' : 'Turma atualizada');
  }

  function importarJson() {
    const texto = $('#jTexto').value.trim();
    const el = $('#errosJson');
    if (!texto) return mostrarErros(el, ['Cole o JSON ou escolha um arquivo.']);
    let obj;
    try { obj = JSON.parse(texto); } catch (e) { return mostrarErros(el, ['JSON inválido: ' + e.message]); }
    const r = V.validar(obj);
    if (r.tipo !== 'turmas' && r.tipo !== 'grade') return mostrarErros(el, [r.tipo ? 'Este arquivo não contém turmas (tipo ' + r.tipo + ').' : r.erros[0]]);
    if (r.erros.length) return mostrarErros(el, r.erros);
    const existe = new Set(T.map(t => `${chave(t)}|${t.turma}`));
    const novas = obj.turmas.filter(t => !existe.has(`${chave(t)}|${t.turma}`));
    const ignoradas = obj.turmas.length - novas.length;
    const conflitoNome = novas.find(t => t.codigo && T.some(x => x.codigo === t.codigo && x.disciplina !== t.disciplina));
    if (conflitoNome) return mostrarErros(el, [`O código ${conflitoNome.codigo} já pertence a "${T.find(x => x.codigo === conflitoNome.codigo).disciplina}", mas o arquivo o usa para "${conflitoNome.disciplina}". Corrija o nome ou o código.`]);
    if (!novas.length) return mostrarErros(el, ['Todas as turmas do arquivo já existem nesta grade.']);
    mudarExtras(() => novas.forEach(t => EXTRAS.push(JSON.parse(JSON.stringify(t)))));
    $('#dlg').close();
    P.toast(`${novas.length} turma${novas.length > 1 ? 's' : ''} adicionada${novas.length > 1 ? 's' : ''}${ignoradas ? ` (${ignoradas} já existia${ignoradas > 1 ? 'm' : ''})` : ''}`);
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
