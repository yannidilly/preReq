/* Validação dos arquivos JSON importáveis.
 * Funciona no navegador (PreReq.Validate) e no Node (tools/validar.js).
 * Retorna sempre {erros:[], avisos:[]}: com erros o arquivo não é aceito.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./prereq.js'));
  else (root.PreReq = root.PreReq || {}).Validate = factory(root.PreReq.Expr);
})(typeof self !== 'undefined' ? self : this, function (Expr) {

  const SCHEMA_ARVORE = 'preReq/arvore@1';
  const SCHEMA_GRADE = 'preReq/grade@1';
  const SCHEMA_TURMAS = 'preReq/turmas@1';
  const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

  const ehTexto = v => typeof v === 'string' && v.trim() !== '';
  const ehNum = v => typeof v === 'number' && isFinite(v);
  const ehObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const SLUG = /^[a-z0-9][a-z0-9-]*$/;
  const COR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

  function minutos(h) { const [a, b] = h.split(':').map(Number); return a * 60 + b; }

  function checarMeta(meta, obrigatorios, r) {
    if (!ehObj(meta)) { r.erros.push('"meta" ausente ou inválido'); return; }
    obrigatorios.forEach(k => { if (!ehTexto(meta[k])) r.erros.push(`meta.${k} é obrigatório (texto)`); });
    if (ehTexto(meta.id) && !SLUG.test(meta.id)) r.erros.push('meta.id deve usar só letras minúsculas, números e hífen (ex.: "cc-ufjf-2023")');
  }

  function validarArvore(o) {
    const r = { erros: [], avisos: [] };
    if (!ehObj(o)) { r.erros.push('o arquivo não é um objeto JSON'); return r; }
    if (o.schema !== SCHEMA_ARVORE) r.erros.push(`"schema" deve ser "${SCHEMA_ARVORE}"`);
    checarMeta(o.meta, ['id', 'titulo', 'curso', 'instituicao'], r);

    const cfg = o.config === undefined ? {} : o.config;
    if (!ehObj(cfg)) r.erros.push('"config" deve ser um objeto');
    else {
      if (cfg.rotuloEletivas !== undefined && !ehTexto(cfg.rotuloEletivas)) r.erros.push('config.rotuloEletivas deve ser texto');
      ['horasEletivasMeta', 'horasObrigatoriasMeta'].forEach(k => {
        if (cfg[k] !== undefined && !(ehNum(cfg[k]) && cfg[k] >= 0)) r.erros.push(`config.${k} deve ser um número >= 0`);
      });
    }

    const areas = new Set();
    if (!Array.isArray(o.areas) || !o.areas.length) r.erros.push('"areas" deve ser uma lista com pelo menos 1 área');
    else o.areas.forEach((a, i) => {
      const w = `areas[${i}]`;
      if (!ehObj(a)) return r.erros.push(`${w} inválida`);
      if (!ehTexto(a.id)) r.erros.push(`${w}.id é obrigatório`);
      else if (areas.has(a.id)) r.erros.push(`${w}.id "${a.id}" duplicado`); else areas.add(a.id);
      if (!ehTexto(a.nome)) r.erros.push(`${w}.nome é obrigatório`);
      if (!ehTexto(a.cor) || !COR.test(a.cor)) r.erros.push(`${w}.cor deve ser hexadecimal (ex.: "#2fb8c6")`);
    });

    if (o.periodos !== undefined) {
      if (!Array.isArray(o.periodos)) r.erros.push('"periodos" deve ser uma lista');
      else o.periodos.forEach((p, i) => {
        if (!ehObj(p) || !Number.isInteger(p.numero) || p.numero < 1) r.erros.push(`periodos[${i}].numero deve ser inteiro >= 1`);
        else if (p.horasRecomendadas !== undefined && !(ehNum(p.horasRecomendadas) && p.horasRecomendadas >= 0)) r.erros.push(`periodos[${i}].horasRecomendadas inválido`);
      });
    }

    if (!Array.isArray(o.disciplinas) || !o.disciplinas.length) { r.erros.push('"disciplinas" deve ser uma lista não vazia'); return r; }

    const porCodigo = new Map();
    o.disciplinas.forEach((d, i) => {
      const w = `disciplinas[${i}]${ehObj(d) && d.codigo ? ' (' + d.codigo + ')' : ''}`;
      if (!ehObj(d)) return r.erros.push(`${w} inválida`);
      if (!ehTexto(d.codigo) || /\s/.test(d.codigo)) r.erros.push(`${w}.codigo é obrigatório e não pode ter espaços`);
      else if (porCodigo.has(d.codigo)) r.erros.push(`${w}: código duplicado`); else porCodigo.set(d.codigo, d);
      if (!ehTexto(d.nome)) r.erros.push(`${w}.nome é obrigatório`);
      if (!(ehNum(d.horas) && d.horas >= 0)) r.erros.push(`${w}.horas deve ser um número >= 0`);
      if (d.tipo !== 'obrigatoria' && d.tipo !== 'eletiva') r.erros.push(`${w}.tipo deve ser "obrigatoria" ou "eletiva"`);
      if (d.tipo === 'obrigatoria' && !(Number.isInteger(d.periodo) && d.periodo >= 1)) r.erros.push(`${w}.periodo é obrigatório (inteiro >= 1) para disciplinas obrigatórias`);
      if (d.tipo === 'eletiva' && d.periodo != null) r.erros.push(`${w}.periodo deve ser omitido nas eletivas`);
      if (!areas.has(d.area)) r.erros.push(`${w}.area "${d.area}" não existe em "areas"`);
      if (d.prerequisitos !== undefined && typeof d.prerequisitos !== 'string') r.erros.push(`${w}.prerequisitos deve ser texto`);
      if (d.prerequisitoVariavel !== undefined && typeof d.prerequisitoVariavel !== 'boolean') r.erros.push(`${w}.prerequisitoVariavel deve ser true/false`);
      if (d.observacao !== undefined && typeof d.observacao !== 'string') r.erros.push(`${w}.observacao deve ser texto`);
      if (d.prerequisitoVariavel && ehTexto(d.prerequisitos)) r.avisos.push(`${w}: tem "prerequisitoVariavel" e também "prerequisitos"; os pré-requisitos serão ignorados`);
    });

    // expressões, referências e ciclos
    const arestas = new Map();
    const foraDoCatalogo = [];
    porCodigo.forEach((d, cod) => {
      if (!ehTexto(d.prerequisitos) || d.prerequisitoVariavel) return;
      const a = Expr.analisar(d.prerequisitos);
      const w = `${cod}.prerequisitos "${d.prerequisitos}"`;
      a.erros.forEach(e => r.erros.push(`${w}: ${e}`));
      a.avisos.forEach(e => r.avisos.push(`${w}: ${e}`));
      if (!a.arvore) return;
      const cods = Expr.codigos(a.arvore, true);   // sem correquisitos
      if (cods.includes(cod)) r.erros.push(`${w}: disciplina exige a si mesma`);
      const fora = cods.filter(c => !porCodigo.has(c));
      if (fora.length) foraDoCatalogo.push(`${cod} (${fora.join(', ')})`);
      arestas.set(cod, cods.filter(c => porCodigo.has(c) && c !== cod));
      cods.forEach(c => {
        const p = porCodigo.get(c);
        if (p && d.tipo === 'obrigatoria' && p.tipo === 'obrigatoria' && p.periodo >= d.periodo)
          r.avisos.push(`${cod} (${d.periodo}º período) exige ${c} do ${p.periodo}º período`);
      });
    });
    if (foraDoCatalogo.length)
      r.avisos.push(`${foraDoCatalogo.length} disciplina(s) citam códigos que não existem neste arquivo; esses códigos contam como não cumpridos. Se forem equivalências antigas, tire-os da expressão e cite em "observacao". Casos: ` +
        foraDoCatalogo.slice(0, 6).join('; ') + (foraDoCatalogo.length > 6 ? `; e mais ${foraDoCatalogo.length - 6}` : ''));
    const estado = new Map();
    const ciclo = [];
    (function visitar() {
      const pilha = [];
      function dfs(c) {
        estado.set(c, 1); pilha.push(c);
        for (const n of arestas.get(c) || []) {
          if (estado.get(n) === 1) { ciclo.push(pilha.slice(pilha.indexOf(n)).concat(n).join(' → ')); }
          else if (!estado.get(n)) dfs(n);
        }
        pilha.pop(); estado.set(c, 2);
      }
      arestas.forEach((_, c) => { if (!estado.get(c)) dfs(c); });
    })();
    ciclo.forEach(c => r.erros.push(`ciclo de pré-requisitos: ${c}`));

    const usadas = new Set(o.disciplinas.map(d => ehObj(d) && d.area));
    areas.forEach(a => { if (!usadas.has(a)) r.avisos.push(`área "${a}" não é usada por nenhuma disciplina`); });
    const temEletivas = o.disciplinas.some(d => ehObj(d) && d.tipo === 'eletiva');
    if (!temEletivas && ehObj(cfg) && cfg.horasEletivasMeta > 0) r.avisos.push('config.horasEletivasMeta definido, mas não há disciplinas eletivas');
    if (temEletivas && ehObj(cfg) && cfg.horasEletivasMeta === undefined) r.avisos.push('há eletivas, mas falta config.horasEletivasMeta (a barra de eletivas não será exibida)');
    return r;
  }

  /** Valida uma turma isolada. `w` é o prefixo das mensagens. */
  function validarTurma(t, w, r) {
    r = r || { erros: [], avisos: [] };
    w = w || 'turma';
    if (!ehObj(t)) { r.erros.push(`${w} inválida`); return r; }
    if (!ehTexto(t.disciplina)) r.erros.push(`${w}.disciplina é obrigatório`);
    if (t.codigo != null && typeof t.codigo !== 'string') r.erros.push(`${w}.codigo deve ser texto`);
    else if (!t.codigo) r.avisos.push(`${w}: sem "codigo"; a disciplina será identificada pelo nome`);
    else if (/\s/.test(t.codigo)) r.erros.push(`${w}.codigo não pode ter espaços`);
    if (!ehTexto(t.turma)) r.erros.push(`${w}.turma é obrigatório (texto, ex.: "A")`);
    if (t.docente != null && typeof t.docente !== 'string') r.erros.push(`${w}.docente deve ser texto`);
    if (t.vagas != null && !(Number.isInteger(t.vagas) && t.vagas >= 0)) r.erros.push(`${w}.vagas deve ser inteiro >= 0 ou null`);
    if (!Array.isArray(t.horarios) || !t.horarios.length) { r.erros.push(`${w}.horarios deve ter pelo menos 1 horário`); return r; }
    const ok = [];
    t.horarios.forEach((h, j) => {
      const x = `${w}.horarios[${j}]`;
      if (!ehObj(h)) return r.erros.push(`${x} inválido`);
      if (!DIAS.includes(h.dia)) r.erros.push(`${x}.dia deve ser um de: ${DIAS.join(', ')}`);
      if (!HORA.test(h.inicio || '')) r.erros.push(`${x}.inicio deve ser "HH:MM"`);
      if (!HORA.test(h.fim || '')) r.erros.push(`${x}.fim deve ser "HH:MM"`);
      if (HORA.test(h.inicio || '') && HORA.test(h.fim || '')) {
        if (minutos(h.fim) <= minutos(h.inicio)) r.erros.push(`${x}: "fim" deve ser depois de "inicio"`);
        else ok.push(h);
      }
      if (h.local != null && typeof h.local !== 'string') r.erros.push(`${x}.local deve ser texto`);
    });
    for (let a = 0; a < ok.length; a++) for (let b = a + 1; b < ok.length; b++)
      if (ok[a].dia === ok[b].dia && minutos(ok[a].inicio) < minutos(ok[b].fim) && minutos(ok[b].inicio) < minutos(ok[a].fim))
        r.avisos.push(`${w}: horários sobrepostos dentro da própria turma`);
    return r;
  }

  /** Valida uma lista de turmas (inclui duplicidade de codigo+turma). */
  function validarTurmas(turmas, r) {
    const vistos = new Set();
    turmas.forEach((t, i) => {
      const w = `turmas[${i}]${ehObj(t) && t.disciplina ? ' (' + (t.codigo || t.disciplina) + ' ' + t.turma + ')' : ''}`;
      validarTurma(t, w, r);
      if (ehObj(t)) {
        const chave = `${t.codigo || t.disciplina}|${t.turma}`;
        if (vistos.has(chave)) r.erros.push(`${w}: turma duplicada (mesmo código e turma)`); else vistos.add(chave);
      }
    });
    return r;
  }

  /** Arquivo de complemento: só turmas, para somar a uma grade existente. */
  function validarTurmasArquivo(o) {
    const r = { erros: [], avisos: [] };
    if (!ehObj(o)) { r.erros.push('o arquivo não é um objeto JSON'); return r; }
    if (o.schema !== SCHEMA_TURMAS) r.erros.push(`"schema" deve ser "${SCHEMA_TURMAS}"`);
    if (!Array.isArray(o.turmas) || !o.turmas.length) { r.erros.push('"turmas" deve ser uma lista não vazia'); return r; }
    return validarTurmas(o.turmas, r);
  }

  function validarGrade(o) {
    const r = { erros: [], avisos: [] };
    if (!ehObj(o)) { r.erros.push('o arquivo não é um objeto JSON'); return r; }
    if (o.schema !== SCHEMA_GRADE) r.erros.push(`"schema" deve ser "${SCHEMA_GRADE}"`);
    checarMeta(o.meta, ['id', 'titulo', 'curso', 'instituicao', 'periodoLetivo'], r);
    if (!Array.isArray(o.turmas) || !o.turmas.length) { r.erros.push('"turmas" deve ser uma lista não vazia'); return r; }

    validarTurmas(o.turmas, r);
    return r;
  }


  /** Normaliza texto para comparar instituição/curso (sem acento, caixa ou pontuação). */
  function chaveTexto(t) {
    return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  /** Resumo de um arquivo válido, usado no catálogo e nos cartões. */
  function indexar(tipo, o) {
    const m = o.meta;
    const base = { tipo, id: m.id, titulo: m.titulo, instituicao: m.instituicao, curso: m.curso };
    if (tipo === 'arvore') {
      const ob = o.disciplinas.filter(d => d.tipo === 'obrigatoria').length;
      return { ...base, subtitulo: m.versao || '', resumo: { obrigatorias: ob, eletivas: o.disciplinas.length - ob, rotuloEletivas: (o.config && o.config.rotuloEletivas) || 'Eletivas' } };
    }
    return { ...base, subtitulo: m.periodoLetivo || '', resumo: { disciplinas: new Set(o.turmas.map(t => t.codigo || t.disciplina)).size, turmas: o.turmas.length } };
  }

  function validar(o) {
    if (ehObj(o) && o.schema === SCHEMA_ARVORE) return { tipo: 'arvore', ...validarArvore(o) };
    if (ehObj(o) && o.schema === SCHEMA_GRADE) return { tipo: 'grade', ...validarGrade(o) };
    if (ehObj(o) && o.schema === SCHEMA_TURMAS) return { tipo: 'turmas', ...validarTurmasArquivo(o) };
    return { tipo: null, avisos: [], erros: [`"schema" ausente ou desconhecido. Use "${SCHEMA_ARVORE}" (árvore de disciplinas), "${SCHEMA_GRADE}" (grade horária) ou "${SCHEMA_TURMAS}" (turmas avulsas)`] };
  }

  return { SCHEMA_ARVORE, SCHEMA_GRADE, SCHEMA_TURMAS, DIAS, validar, validarArvore, validarGrade, validarTurma, validarTurmas, validarTurmasArquivo, chaveTexto, indexar };
});
