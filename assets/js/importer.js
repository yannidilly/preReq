/* Componente de importação de JSON (arraste e solte ou escolha arquivos).
 * Valida, salva no localStorage e mostra erros prontos para colar de volta na IA.
 */
(function () {
  const P = window.PreReq;
  const { esc } = P;

  function textoErrosParaIA(nome, r) {
    return `O arquivo "${nome}" foi recusado ao importar. Corrija os problemas abaixo e devolva o JSON COMPLETO corrigido, seguindo o mesmo formato:\n\n` +
      r.erros.map(e => '- ' + e).join('\n') +
      (r.avisos.length ? '\n\nAvisos (revise se fizer sentido):\n' + r.avisos.map(e => '- ' + e).join('\n') : '');
  }

  async function processar(arquivo) {
    let texto;
    try { texto = await arquivo.text(); } catch (e) { return { nome: arquivo.name, erros: ['não foi possível ler o arquivo'], avisos: [] }; }
    let json;
    try { json = JSON.parse(texto); }
    catch (e) { return { nome: arquivo.name, erros: ['JSON inválido: ' + e.message + '. Peça à IA para devolver apenas o JSON, sem texto antes ou depois e sem comentários.'], avisos: [] }; }
    const r = P.Validate.validar(json);
    r.nome = arquivo.name;
    if (r.tipo === 'turmas') r.erros = ['Este arquivo é um complemento de turmas (preReq/turmas@1). Ele não é importado aqui: abra uma grade e use "Adicionar disciplina" > "Arquivo JSON".'];
    if (r.erros.length) return r;
    const existia = P.Store.existeUsuario(r.tipo, json.meta.id);
    const s = P.Store.salvarUsuario(r.tipo, json);
    if (!s.ok) { r.erros.push(s.erro); return r; }
    r.salvo = { tipo: r.tipo, id: json.meta.id, titulo: json.meta.titulo, substituiu: existia, instituicao: json.meta.instituicao, curso: json.meta.curso };
    return r;
  }

  function montar(alvo, opcoes) {
    opcoes = opcoes || {};
    alvo.innerHTML = `
      <label class="dropzone" id="drop" tabindex="0">
        <input type="file" id="arquivos" accept=".json,application/json" multiple hidden>
        ${P.icon('upload', 'icon-lg')}
        <strong>Arraste arquivos .json aqui ou clique para escolher</strong>
        <span class="muted">Árvore de disciplinas ou grade horária. O arquivo fica salvo só neste navegador.</span>
      </label>
      <div id="resultados"></div>`;

    const drop = alvo.querySelector('#drop');
    const input = alvo.querySelector('#arquivos');
    const res = alvo.querySelector('#resultados');

    async function tratar(lista) {
      const arqs = [...lista].filter(f => f);
      if (!arqs.length) return;
      res.innerHTML = '';
      let salvou = false;
      for (const f of arqs) {
        const r = await processar(f);
        const bloco = document.createElement('div');
        if (r.erros.length) {
          bloco.className = 'resultado erro';
          bloco.innerHTML = `<div class="res-topo">${P.icon('x')}<strong>${esc(r.nome)}</strong><span class="muted">recusado</span></div>
            <ul>${r.erros.slice(0, 40).map(e => `<li>${esc(e)}</li>`).join('')}${r.erros.length > 40 ? `<li>… e mais ${r.erros.length - 40}</li>` : ''}</ul>
            <button class="btn sm" type="button">${P.icon('copy')} Copiar erros para a IA</button>`;
          bloco.querySelector('button').addEventListener('click', async () => {
            P.toast(await P.copiar(textoErrosParaIA(r.nome, r)) ? 'Erros copiados' : 'Não foi possível copiar', false);
          });
        } else {
          salvou = true;
          await P.Ctx.carregar();
          const kI = P.Ctx.chave(r.salvo.instituicao), kC = P.Ctx.chave(r.salvo.curso);
          const { inst, curso } = P.Ctx.atual();
          const outro = inst && curso && (inst.chave !== kI || curso.chave !== kC);
          if (!inst || !curso) P.Ctx.definir(kI, kC);   // primeiro uso: já seleciona o contexto do arquivo
          bloco.className = 'resultado ok';
          bloco.innerHTML = `<div class="res-topo">${P.icon('check')}<strong>${esc(r.nome)}</strong>
            <span class="muted">${r.salvo.substituiu ? 'substituiu a versão salva' : 'importado'} · ${esc(P.NOMES[r.salvo.tipo])}: ${esc(r.salvo.titulo)}</span>
            ${outro ? '' : `<a class="btn sm primary" href="${P.link(r.salvo.tipo, 'user', r.salvo.id)}">Abrir</a>`}</div>
            ${outro ? `<p class="nota-ctx">Este arquivo é de <strong>${esc(r.salvo.instituicao)} › ${esc(r.salvo.curso)}</strong>, diferente da sua seleção atual, então só aparece quando você trocar para essa instituição e curso.</p>
              <button class="btn sm primary" type="button" data-ctx>Trocar para ${esc(r.salvo.instituicao)} › ${esc(r.salvo.curso)}</button>` : ''}
            ${r.avisos.length ? `<details><summary>${P.icon('warn')} ${r.avisos.length} aviso(s)</summary><ul>${r.avisos.map(e => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}`;
        }
        const bt = bloco.querySelector('[data-ctx]');
        if (bt) bt.addEventListener('click', () => { P.Ctx.definir(P.Ctx.chave(r.salvo.instituicao), P.Ctx.chave(r.salvo.curso)); location.href = 'selecao.html?tipo=' + r.salvo.tipo; });
        res.appendChild(bloco);
      }
      if (salvou && opcoes.aoSalvar) opcoes.aoSalvar();
      input.value = '';
    }

    input.addEventListener('change', () => tratar(input.files));
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('sobre'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('sobre'); }));
    drop.addEventListener('drop', e => tratar(e.dataTransfer.files));
  }

  P.Importer = { montar };
})();
