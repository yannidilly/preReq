/* Expressões de pré-requisito.
 *
 * Sintaxe:  DCC199 | DCC199 e MAT154 | (A1 ou B2) e C3 | BIO111* | DCC203 e 1560h
 *   e / ou   operadores (o "e" tem precedência sobre o "ou")
 *   ( )      agrupamento
 *   COD*     correquisito: pode ser cursada junto, nunca bloqueia
 *   1560h    horas totais cursadas
 *
 * Árvore resultante: {t:'COD',codigo,coreq} | {t:'HORAS',valor} | {t:'E'|'OU',itens:[...]}
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.PreReq = root.PreReq || {}).Expr = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  function tokenizar(texto) {
    const erros = [];
    const palavras = String(texto).replace(/\(/g, ' ( ').replace(/\)/g, ' ) ').trim().split(/\s+/).filter(Boolean);
    const tokens = [];
    for (const p of palavras) {
      if (p === '(') tokens.push({ t: 'AP' });
      else if (p === ')') tokens.push({ t: 'FP' });
      else if (/^e$/i.test(p)) tokens.push({ t: 'E' });
      else if (/^ou$/i.test(p)) tokens.push({ t: 'OU' });
      else if (/^\d+h$/i.test(p)) tokens.push({ t: 'HORAS', valor: parseInt(p, 10) });
      else if (/^[A-Za-z0-9._-]*\d[A-Za-z0-9._-]*\*?$/.test(p)) {
        const coreq = p.endsWith('*');
        tokens.push({ t: 'COD', codigo: coreq ? p.slice(0, -1) : p, coreq });
      } else erros.push(`token inválido "${p}"`);
    }
    return { tokens, erros };
  }

  /** @returns {{arvore:object|null, erros:string[], avisos:string[]}} */
  function analisar(texto) {
    const out = { arvore: null, erros: [], avisos: [] };
    if (texto == null || !String(texto).trim()) return out;
    const { tokens, erros } = tokenizar(texto);
    out.erros.push(...erros);
    if (erros.length) return out;

    let pos = 0;
    const peek = () => tokens[pos];
    const juntar = (tipo, a, b) => ({ t: tipo, itens: a.t === tipo ? a.itens.concat([b]) : [a, b] });
    let misturaSemParenteses = false;

    function expr() {
      let n = termo();
      while (peek() && peek().t === 'OU') { pos++; n = juntar('OU', n, termo()); }
      return n;
    }
    function termo() {
      let n = fator();
      while (peek() && peek().t === 'E') {
        pos++;
        const rhs = fator();
        n = juntar('E', n, rhs);
        if (peek() && peek().t === 'OU') misturaSemParenteses = true;
      }
      return n;
    }
    function fator() {
      const tk = peek();
      if (!tk) { out.erros.push('expressão termina de forma inesperada'); return { t: 'E', itens: [] }; }
      if (tk.t === 'AP') {
        pos++;
        const n = expr();
        if (peek() && peek().t === 'FP') pos++; else out.erros.push('parêntese "(" sem fechamento');
        return n;
      }
      if (tk.t === 'COD') { pos++; return { t: 'COD', codigo: tk.codigo, coreq: tk.coreq }; }
      if (tk.t === 'HORAS') { pos++; return { t: 'HORAS', valor: tk.valor }; }
      pos++;
      out.erros.push(`símbolo inesperado "${tk.t === 'FP' ? ')' : tk.t.toLowerCase()}"`);
      return { t: 'E', itens: [] };
    }

    const arvore = expr();
    if (pos < tokens.length) out.erros.push('sobrou texto após o fim da expressão (falta "e"/"ou" ou há parêntese extra)');
    if (misturaSemParenteses) out.avisos.push('mistura "e" com "ou" sem parênteses; foi lido com "e" antes de "ou"');
    if (!out.erros.length) out.arvore = arvore;
    return out;
  }

  /** Códigos citados na expressão. Com `semCoreq`, ignora os correquisitos. */
  function codigos(no, semCoreq, saida) {
    saida = saida || [];
    if (!no) return saida;
    if (no.t === 'COD') { if (!(semCoreq && no.coreq) && !saida.includes(no.codigo)) saida.push(no.codigo); }
    else if (no.itens) no.itens.forEach(n => codigos(n, semCoreq, saida));
    return saida;
  }

  /** Avalia a árvore. `conhecido(cod)` diz se o código existe no catálogo. */
  function avaliar(no, concluidas, horas, conhecido) {
    if (!no) return true;
    switch (no.t) {
      case 'COD':
        if (no.coreq) return true;
        if (conhecido && !conhecido(no.codigo)) return false;
        return concluidas.has(no.codigo);
      case 'HORAS': return horas >= no.valor;
      case 'E': return no.itens.every(n => avaliar(n, concluidas, horas, conhecido));
      case 'OU': return no.itens.length === 0 || no.itens.some(n => avaliar(n, concluidas, horas, conhecido));
    }
    return true;
  }

  return { analisar, codigos, avaliar };
});
