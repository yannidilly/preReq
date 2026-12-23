/* Página inicial: 1) escolher instituição e curso (primeiro acesso); 2) escolher árvore ou grade. */
(function () {
  const P = window.PreReq;
  const { esc, $ } = P;
  const Ctx = P.Ctx;

  function setup() {
    const insts = Ctx.instituicoes();
    $('#app').innerHTML = `
      <section class="boas-vindas panel">
        <h2>Bem-vindo ao preReq</h2>
        <p class="muted">Primeiro, escolha sua instituição e seu curso. Depois você pode trocar a qualquer momento pelo menu no topo da página.</p>
        ${insts.length ? `
        <div class="form-linha">
          <label class="campo"><span>Instituição</span><span class="select-wrap"><select class="select" id="setInst"><option value="" disabled selected>Selecione</option>${
            insts.map(i => `<option value="${esc(i.chave)}">${esc(i.nome)}</option>`).join('')}</select></span></label>
          <label class="campo"><span>Curso</span><span class="select-wrap"><select class="select" id="setCurso" disabled><option value="">—</option></select></span></label>
          <button class="btn primary" id="setOk" disabled>Continuar</button>
        </div>` : `<p>Ainda não há arquivos disponíveis.</p>`}
        <p class="faint" style="margin:14px 0 0">Não encontrou o seu curso? <a href="guia.html">Importe seus próprios arquivos</a> com a ajuda de uma IA.</p>
      </section>`;
    if (!insts.length) return;
    const sI = $('#setInst'), sC = $('#setCurso'), ok = $('#setOk');
    sI.addEventListener('change', () => {
      const cursos = Ctx.cursos(sI.value);
      sC.innerHTML = '<option value="" disabled selected>Selecione</option>' + cursos.map(c => `<option value="${esc(c.chave)}">${esc(c.nome)}</option>`).join('');
      sC.disabled = false; ok.disabled = true;
      if (cursos.length === 1) { sC.value = cursos[0].chave; ok.disabled = false; }
    });
    sC.addEventListener('change', () => { ok.disabled = !sC.value; });
    ok.addEventListener('click', () => Ctx.definir(sI.value, sC.value));
  }

  function opcoes() {
    const { inst, curso } = Ctx.atual();
    const n = t => {
      const l = Ctx.doContexto(t);
      return `${l.length} arquivo${l.length === 1 ? '' : 's'} disponíve${l.length === 1 ? 'l' : 'is'}`;
    };
    $('#app').innerHTML = `
      <p class="contexto-atual">${P.icon('building')} <strong>${esc(inst.nome)}</strong> <span class="faint">›</span> <strong>${esc(curso.nome)}</strong></p>
      <p class="intro">O que você quer fazer?</p>
      <div class="opcoes">
        <a class="opcao panel" href="selecao.html?tipo=arvore">
          ${P.icon('tree', 'icon-lg')}
          <h2>Árvore de disciplinas</h2>
          <p class="muted">A matriz curricular como um grafo de dependências: o que está bloqueado, o que já pode ser cursado e o que cada disciplina destrava.</p>
          <span class="badge">${n('arvore')}</span>
        </a>
        <a class="opcao panel" href="selecao.html?tipo=grade">
          ${P.icon('calendar', 'icon-lg')}
          <h2>Grade horária</h2>
          <p class="muted">Escolha turmas de um período, veja conflitos de horário e vagas, e adicione disciplinas que não estejam na lista.</p>
          <span class="badge">${n('grade')}</span>
        </a>
        <a class="opcao panel" href="planejamento.html">
          ${P.icon('book', 'icon-lg')}
          <h2>Planejamento do curso</h2>
          <p class="muted">Distribua as disciplinas que faltam pelos próximos semestres, liberando pré-requisitos e vendo choques de horário do histórico.</p>
          <span class="badge">${n('arvore')}</span>
        </a>
      </div>`;
  }

  function render() {
    const { inst, curso } = Ctx.atual();
    if (inst && curso) opcoes(); else setup();
  }

  async function iniciar() {
    P.cabecalho($('#topo'), { titulo: 'Planejamento de disciplinas', pagina: 'inicio' });
    await Ctx.carregar();
    render();
    document.addEventListener('preReq:contexto', render);
  }
  document.addEventListener('DOMContentLoaded', iniciar);
})();
