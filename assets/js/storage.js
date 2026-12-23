/* Camada única de localStorage.
 *
 * Chaves (todas com prefixo "preReq:"):
 *   preReq:user:<tipo>:<id>              arquivo JSON importado pela pessoa
 *   preReq:progress:<tipo>:<fonte>:<id>  progresso (marcações) sobre um arquivo
 *   preReq:extras:grade:<fonte>:<id>     turmas adicionadas pela pessoa a uma grade
 *   preReq:prefs                         instituição, curso e tema escolhidos
 *
 *   tipo  = "arvore" | "grade"
 *   fonte = "repo" (arquivos do repositório) | "user" (importados)
 *
 * O progresso fica separado dos dados: trocar o arquivo não apaga as marcações.
 */
(function () {
  const PFX = 'preReq:';
  const TIPOS = ['arvore', 'grade'];
  // chaves de versões antigas que ainda podem não ter sido migradas
  const LEGADO = ['grade65AC-v1', 'ufjf-cc-grade-arvore-v1', 'ufv-lcb-grade-arvore-v1'];
  // o localStorage é dividido com outros sites do mesmo domínio: só mexe no que é do preReq
  const doSite = k => k.startsWith(PFX) || LEGADO.includes(k);
  const chavesDoSite = () => Object.keys(localStorage).filter(doSite);

  function ler(chave) {
    try { const v = localStorage.getItem(chave); return v == null ? null : JSON.parse(v); }
    catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return { ok: true }; }
    catch (e) { return { ok: false, erro: 'Não foi possível salvar no navegador (armazenamento cheio ou bloqueado).' }; }
  }

  const kUser = (tipo, id) => `${PFX}user:${tipo}:${id}`;
  const kProg = (tipo, fonte, id) => `${PFX}progress:${tipo}:${fonte}:${id}`;

  const Store = {
    TIPOS,

    listarUsuario(tipo) {
      const pre = `${PFX}user:${tipo}:`;
      const out = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(pre)) {
          const dados = ler(k);
          if (dados && dados.meta) out.push({ fonte: 'user', id: k.slice(pre.length), dados });
        }
      }
      return out.sort((a, b) => a.dados.meta.titulo.localeCompare(b.dados.meta.titulo, 'pt-BR'));
    },
    obterUsuario(tipo, id) { return ler(kUser(tipo, id)); },
    existeUsuario(tipo, id) { return localStorage.getItem(kUser(tipo, id)) != null; },
    salvarUsuario(tipo, dados) { return gravar(kUser(tipo, dados.meta.id), dados); },
    removerUsuario(tipo, id) {
      localStorage.removeItem(kUser(tipo, id));
      localStorage.removeItem(kProg(tipo, 'user', id));
      if (tipo === 'arvore') localStorage.removeItem(kProg('plano', 'user', id));
      if (tipo === 'grade') localStorage.removeItem(`${PFX}extras:grade:user:${id}`);
    },

    /** Preferências: {instituicao, curso, tema}. */
    prefs() { return ler(PFX + 'prefs') || {}; },
    salvarPrefs(parcial) { return gravar(PFX + 'prefs', Object.assign(this.prefs(), parcial)); },

    /** Disciplinas/turmas adicionadas pela pessoa a uma grade: {turmas:[...]}. */
    obterExtras(fonte, id) { const e = ler(`${PFX}extras:grade:${fonte}:${id}`); return e && Array.isArray(e.turmas) ? e.turmas : []; },
    salvarExtras(fonte, id, turmas) {
      if (!turmas.length) { localStorage.removeItem(`${PFX}extras:grade:${fonte}:${id}`); return { ok: true }; }
      return gravar(`${PFX}extras:grade:${fonte}:${id}`, { turmas });
    },

    obterProgresso(tipo, fonte, id) { return ler(kProg(tipo, fonte, id)); },
    salvarProgresso(tipo, fonte, id, valor) { return gravar(kProg(tipo, fonte, id), valor); },
    limparProgresso(tipo, fonte, id) { localStorage.removeItem(kProg(tipo, fonte, id)); },

    /** Tudo o que o site guardou: {chave: texto}. */
    exportarTudo() {
      const out = {};
      chavesDoSite().sort().forEach(k => out[k] = localStorage.getItem(k));
      return out;
    },
    /** Mensagem de erro, ou '' se o conteúdo de um backup pode ser restaurado. */
    validarBackup(dados) {
      if (!dados || typeof dados !== 'object' || Array.isArray(dados) || !Object.keys(dados).length) return 'O backup está vazio';
      for (const [k, v] of Object.entries(dados)) {
        if (!doSite(k)) return `O backup tem um item que não é do preReq: ${k}`;
        try { if (typeof v !== 'string') throw new Error(); JSON.parse(v); }
        catch (e) { return `O backup tem um item corrompido: ${k}`; }
      }
      return '';
    },
    /** Substitui os dados do site pelos do backup. Se não couber, mantém os anteriores. */
    importarTudo(dados) {
      const erro = this.validarBackup(dados);
      if (erro) return { ok: false, erro };
      const antes = this.exportarTudo();
      const trocar = novo => {
        chavesDoSite().forEach(k => localStorage.removeItem(k));
        Object.entries(novo).forEach(([k, v]) => localStorage.setItem(k, v));
      };
      try { trocar(dados); return { ok: true }; }
      catch (e) {
        try { trocar(antes); } catch (e2) { /* sem espaço nem para voltar */ }
        return { ok: false, erro: 'Não foi possível salvar no navegador (armazenamento cheio ou bloqueado).' };
      }
    },

    /** Traz o progresso salvo pelas versões antigas dos sites (uma vez só). */
    migrarLegado() {
      const mapa = [
        ['ufjf-cc-grade-arvore-v1', 'cc-ufjf-2023'],
        ['ufv-lcb-grade-arvore-v1', 'cb-ufv'],
      ];
      mapa.forEach(([antiga, id]) => {
        if (this.obterProgresso('arvore', 'repo', id)) return;
        const lista = ler(antiga);
        if (Array.isArray(lista)) this.salvarProgresso('arvore', 'repo', id, { concluidas: lista });
      });

      // grade renomeada: ufjf-2027-1 -> cc-ufjf-2027-1
      ['progress:grade:repo:', 'extras:grade:repo:'].forEach(p => {
        const antiga = `${PFX}${p}ufjf-2027-1`, nova = `${PFX}${p}cc-ufjf-2027-1`;
        const valor = ler(antiga);
        if (valor != null && ler(nova) == null && gravar(nova, valor).ok) localStorage.removeItem(antiga);
      });
    },
  };

  (window.PreReq = window.PreReq || {}).Store = Store;
  try { Store.migrarLegado(); } catch (e) { /* sem acesso ao storage */ }
})();
