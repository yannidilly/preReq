/* Guia de importação: prompts prontos + exemplos para gerar JSON com IA. */
(function () {
  const P = window.PreReq;
  const { $ } = P;

  const CONF = {
    arvore: {
      prompt: 'guia/prompt-arvore.md', exemplo: 'guia/exemplo-arvore.json', nomeExemplo: 'exemplo-arvore.json',
      dica: 'Fontes típicas: matriz curricular em PDF e, se houver, a planilha de eletivas. Anexe os dois juntos.',
    },
    grade: {
      prompt: 'guia/prompt-grade.md', exemplo: 'guia/exemplo-grade.json', nomeExemplo: 'exemplo-grade.json',
      dica: 'Fontes típicas: PDF ou planilha da oferta de turmas do período. Se os horários vierem em códigos (ex.: "35T23"), anexe também a tabela de equivalência.',
    },
    turmas: {
      prompt: 'guia/prompt-turmas.md', exemplo: 'guia/exemplo-turmas.json', nomeExemplo: 'exemplo-turmas.json',
      dica: 'Use para disciplinas que não estão na grade do repositório. Importe o resultado dentro da grade, no botão "Adicionar disciplina", aba "Arquivo JSON".',
    },
  };
  let tipo = 'arvore';
  const cache = {};

  async function texto(url) {
    if (cache[url] != null) return cache[url];
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (cache[url] = await r.text());
  }

  async function selecionar(t) {
    tipo = t;
    document.querySelectorAll('.abas .btn').forEach(b => b.classList.toggle('active', b.dataset.tipo === t));
    $('#dica').textContent = CONF[t].dica;
    try { $('#prompt').textContent = await texto(CONF[t].prompt); }
    catch (e) { $('#prompt').textContent = 'Não foi possível carregar o prompt. Abra o site por um servidor (ex.: python3 -m http.server).'; }
  }

  async function copiarComExemplo() {
    const c = CONF[tipo];
    const corpo = (await texto(c.prompt)).trimEnd() +
      `\n\n## Arquivo de exemplo (${c.nomeExemplo})\n\n\`\`\`json\n${(await texto(c.exemplo)).trimEnd()}\n\`\`\`\n\n(Cole abaixo o conteúdo da minha fonte de dados, se não estiver anexada.)\n`;
    return P.copiar(corpo);
  }

  async function iniciar() {
    P.cabecalho($('#topo'), { titulo: 'Guia de importação', pagina: 'guia' });
    P.hidratarIcones(document);
    P.Importer.montar($('#importador'));

    document.querySelectorAll('.abas .btn').forEach(b => b.addEventListener('click', () => selecionar(b.dataset.tipo)));
    const aviso = ok => P.toast(ok ? 'Copiado' : 'Não foi possível copiar', !ok);
    $('#copiar').addEventListener('click', async () => aviso(await P.copiar(await texto(CONF[tipo].prompt))));
    $('#copiarExemplo').addEventListener('click', async () => aviso(await copiarComExemplo()));
    $('#baixarExemplo').addEventListener('click', async () => P.baixar(await texto(CONF[tipo].exemplo), CONF[tipo].nomeExemplo, 'application/json'));
    $('#baixarPrompt').addEventListener('click', async () => P.baixar(await texto(CONF[tipo].prompt), CONF[tipo].prompt.split('/').pop(), 'text/markdown'));

    const t0 = P.params().get('tipo');
    selecionar(CONF[t0] ? t0 : 'arvore');
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
