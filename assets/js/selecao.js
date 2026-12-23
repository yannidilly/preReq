/* Seleção de arquivos: lista os do repositório e os importados para a instituição e o curso atuais. */
(function () {
  const P = window.PreReq;
  const { esc, $ } = P;
  const Ctx = P.Ctx;
  const tipo = P.params().get('tipo') === 'grade' ? 'grade' : 'arvore';
  const TXT = {
    arvore: { titulo: 'Árvores de disciplinas', icone: 'tree', unico: 'árvore', guia: 'guia.html?tipo=arvore' },
    grade: { titulo: 'Grades horárias', icone: 'calendar', unico: 'grade', guia: 'guia.html?tipo=grade' },
  }[tipo];

  function info(i) {
    const r = i.resumo || {};
    if (tipo === 'arvore') {
      const prog = P.Store.obterProgresso('arvore', i.fonte, i.id);
      const feitas = prog && prog.concluidas ? prog.concluidas.length : 0;
      return `${r.obrigatorias} obrigatórias${r.eletivas ? ` · ${r.eletivas} ${esc(String(r.rotuloEletivas).toLowerCase())}` : ''}${feitas ? ` · <strong>${feitas}</strong> concluídas` : ''}`;
    }
    const prog = P.Store.obterProgresso('grade', i.fonte, i.id);
    const sel = prog && prog.selecao ? Object.keys(prog.selecao).length : 0;
    const extras = P.Store.obterExtras(i.fonte, i.id).length;
    return `${r.disciplinas} disciplinas · ${r.turmas} turmas${extras ? ` · ${extras} adicionada${extras > 1 ? 's' : ''} por você` : ''}${sel ? ` · <strong>${sel}</strong> escolhidas` : ''}`;
  }

  function cartao(i) {
    const user = i.fonte === 'user';
    return `<div class="panel cartao">
      <h3><a class="cartao-link" href="${P.link(tipo, i.fonte, i.id)}">${esc(i.titulo)}</a></h3>
      <div class="sub">${esc(i.subtitulo || '')}</div>
      <div class="info">${info(i)}</div>
      ${user ? `<div class="acoes">
        <button class="btn sm" data-acao="baixar" data-id="${esc(i.id)}">${P.icon('download')} Baixar</button>
        <button class="btn sm danger" data-acao="remover" data-id="${esc(i.id)}">${P.icon('trash')} Remover</button></div>` : ''}
    </div>`;
  }

  function listas() {
    const todos = Ctx.doContexto(tipo);
    if (tipo === 'grade') todos.sort((a, b) => String(b.subtitulo || '').localeCompare(String(a.subtitulo || '')));   // mais recente primeiro
    const repo = todos.filter(i => i.fonte === 'repo'), meus = todos.filter(i => i.fonte === 'user');
    $('#listas').innerHTML = `
      <div class="subtitulo">Disponíveis no repositório</div>
      <div class="cartoes">${repo.length ? repo.map(cartao).join('') : `<div class="vazio-lista">Nenhuma ${TXT.unico} no repositório para este curso.</div>`}</div>
      <div class="subtitulo">Seus arquivos (salvos neste navegador)</div>
      <div class="cartoes">${meus.length ? meus.map(cartao).join('') : '<div class="vazio-lista">Nenhum arquivo importado ainda.</div>'}</div>`;
    P.hidratarIcones($('#listas'));
  }

  function render() {
    const { inst, curso } = Ctx.atual();
    if (!inst || !curso) { location.replace('index.html'); return; }
    $('#app').innerHTML = `
      <p class="contexto-atual">${P.icon('building')} <strong>${esc(inst.nome)}</strong> <span class="faint">›</span> <strong>${esc(curso.nome)}</strong></p>
      <div class="secao-topo">${P.icon(TXT.icone, 'icon-lg')}<h2>${TXT.titulo}</h2></div>
      <section class="secao" id="listas"></section>
      <section class="secao" id="importar">
        <div class="secao-topo">${P.icon('upload')}<h2>Importar ${TXT.unico === 'árvore' ? 'uma árvore' : 'uma grade'}</h2></div>
        <p class="muted">Não achou o que precisava? Gere o arquivo com uma IA seguindo o <a href="${TXT.guia}">guia de importação</a> (traz o prompt pronto e um arquivo de exemplo) e importe aqui.</p>
        <div id="importador"></div>
      </section>`;
    listas();
    P.Importer.montar($('#importador'), { aoSalvar: async () => { await Ctx.carregar(); listas(); } });
  }

  async function iniciar() {
    P.cabecalho($('#topo'), { titulo: TXT.titulo, pagina: 'inicio' });
    await Ctx.carregar();
    render();
    document.addEventListener('preReq:contexto', render);
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-acao]');
      if (!b) return;
      const { acao, id } = b.dataset;
      if (acao === 'baixar') {
        const d = P.Store.obterUsuario(tipo, id);
        if (d) P.baixarJSON(d, `${id}.json`);
      } else if (acao === 'remover') {
        if (!confirm('Remover este arquivo e o progresso associado a ele deste navegador?')) return;
        P.Store.removerUsuario(tipo, id);
        await Ctx.carregar();
        const { curso } = Ctx.atual();
        if (!curso) { Ctx.definir('', ''); location.href = 'index.html'; return; }
        listas();
        P.toast('Arquivo removido');
      }
    });
  }
  document.addEventListener('DOMContentLoaded', iniciar);
})();
