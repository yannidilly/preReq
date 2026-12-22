/* Contexto do usuário: instituição e curso escolhidos.
 * Une os arquivos do repositório (data/catalog.json) com os importados (localStorage).
 */
(function () {
  const P = window.PreReq;
  const chave = P.Validate.chaveTexto;
  let itens = [];
  let carregado = null;

  function doUsuario() {
    const out = [];
    P.Store.TIPOS.forEach(tipo => P.Store.listarUsuario(tipo).forEach(({ id, dados }) => {
      const r = P.Validate.validar(dados);
      if (r.tipo === tipo && !r.erros.length) out.push({ ...P.Validate.indexar(tipo, dados), fonte: 'user' });
    }));
    return out;
  }

  const Ctx = {
    chave,

    /** Lê o catálogo do repositório e os arquivos importados. `forcar` recarrega só os importados. */
    async carregar(forcar) {
      if (!carregado) {
        carregado = P.fetchJSON('data/catalog.json').then(c => (c.itens || []).map(i => ({ ...i, fonte: 'repo' }))).catch(() => []);
      }
      const repo = await carregado;
      itens = repo.concat(doUsuario()).map(i => ({ ...i, chaveInst: chave(i.instituicao), chaveCurso: chave(i.curso) }));
      return itens;
    },

    itens: () => itens,

    instituicoes() {
      const m = new Map();
      itens.forEach(i => { if (!m.has(i.chaveInst)) m.set(i.chaveInst, i.instituicao); });
      return [...m].map(([k, nome]) => ({ chave: k, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    },
    cursos(chaveInst) {
      const m = new Map();
      itens.filter(i => i.chaveInst === chaveInst).forEach(i => { if (!m.has(i.chaveCurso)) m.set(i.chaveCurso, i.curso); });
      return [...m].map(([k, nome]) => ({ chave: k, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    },

    /** Seleção atual, só se ainda existir nos dados. */
    atual() {
      const p = P.Store.prefs();
      const inst = this.instituicoes().find(i => i.chave === p.instituicao) || null;
      const curso = inst ? this.cursos(inst.chave).find(c => c.chave === p.curso) || null : null;
      return { inst, curso };
    },
    definir(chaveInst, chaveCurso) {
      P.Store.salvarPrefs({ instituicao: chaveInst, curso: chaveCurso });
      document.dispatchEvent(new CustomEvent('preReq:contexto'));
    },
    /** Arquivos do tipo pedido para a instituição e o curso atuais. */
    doContexto(tipo) {
      const { inst, curso } = this.atual();
      if (!inst || !curso) return [];
      return itens.filter(i => i.tipo === tipo && i.chaveInst === inst.chave && i.chaveCurso === curso.chave);
    },
  };

  P.Ctx = Ctx;
})();
