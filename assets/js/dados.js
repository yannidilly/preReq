/* Meus dados: exporta e restaura tudo o que o site guarda neste navegador. */
(function () {
  const P = window.PreReq;
  const { $ } = P;

  /** "3 itens: 1 árvore importada, …" */
  function descrever(dados) {
    const grupos = [
      [/^preReq:user:/, 'arquivo(s) importado(s)'],
      [/^preReq:progress:arvore:/, 'progresso(s) de árvore'],
      [/^preReq:progress:grade:/, 'seleção(ões) de grade'],
      [/^preReq:progress:plano:/, 'planejamento(s)'],
      [/^preReq:extras:/, 'lista(s) de turmas adicionadas'],
      [/^preReq:prefs$/, 'preferências'],
    ];
    const chaves = Object.keys(dados);
    const partes = grupos.map(([re, nome]) => {
      const n = chaves.filter(k => re.test(k)).length;
      return !n ? '' : nome === 'preferências' ? nome : `${n} ${nome}`;
    }).filter(Boolean);
    return partes.join(', ') || (chaves.length ? `${chaves.length} item(ns)` : 'nada salvo');
  }

  function exportar() {
    const dados = P.Store.exportarTudo();
    if (!Object.keys(dados).length) return P.toast('Ainda não há dados para exportar', true);
    const hoje = new Date();
    const dia = [hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    P.baixarJSON({ schema: 'preReq/backup@1', criadoEm: hoje.toISOString(), dados }, `preReq-backup-${dia}.json`);
  }

  async function importar(arquivo) {
    let o;
    try { o = JSON.parse(await arquivo.text()); }
    catch (e) { return P.toast('O arquivo não é um JSON válido', true); }
    if (!o || o.schema !== 'preReq/backup@1') return P.toast('O arquivo não é um backup do preReq', true);
    const erro = P.Store.validarBackup(o.dados);
    if (erro) return P.toast(erro, true);
    const atual = P.Store.exportarTudo();
    if (Object.keys(atual).length && !confirm(
      `Importar apaga o que está salvo neste navegador e coloca o conteúdo do arquivo no lugar. Não dá para desfazer.\n\nHoje: ${descrever(atual)}\nNo arquivo: ${descrever(o.dados)}\n\nContinuar?`)) return;
    const r = P.Store.importarTudo(o.dados);
    if (!r.ok) return P.toast(r.erro, true);
    location.reload();
  }

  function render() {
    $('#app').innerHTML = `
      <div class="secao-topo">${P.icon('file', 'icon-lg')}<h2>Meus dados</h2></div>
      <p class="intro">Progresso, grades, planejamentos, arquivos importados e preferências ficam só neste navegador. Exporte para guardar uma cópia ou levar para outro computador.</p>
      <p class="muted">Salvo aqui agora: <strong>${P.esc(descrever(P.Store.exportarTudo()))}</strong>.</p>
      <section class="secao">
        <div class="secao-topo">${P.icon('download')}<h2>Exportar</h2></div>
        <p class="muted">Baixa um único arquivo com tudo.</p>
        <button type="button" class="btn primary" id="btnExportar">${P.icon('download')} Exportar todos os dados</button>
      </section>
      <section class="secao">
        <div class="secao-topo">${P.icon('upload')}<h2>Importar</h2></div>
        <p class="muted">Restaura um arquivo exportado aqui. <strong>Substitui tudo</strong> o que está salvo neste navegador: se quiser guardar o que existe hoje, exporte antes.</p>
        <button type="button" class="btn" id="btnImportar">${P.icon('upload')} Escolher arquivo de backup</button>
        <input type="file" id="arquivo" accept=".json,application/json" hidden>
      </section>`;
    $('#btnExportar').addEventListener('click', exportar);
    $('#btnImportar').addEventListener('click', () => $('#arquivo').click());
    $('#arquivo').addEventListener('change', async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (f) await importar(f);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    P.cabecalho($('#topo'), { titulo: 'Meus dados', pagina: 'dados' });
    render();
  });
})();
