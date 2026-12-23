/* Conflitos de horário no histórico de grades.
 * Só compara semestres de mesmo código: /1 com /1 e /3 com /3.
 * Duas disciplinas conflitam num semestre quando NENHUMA combinação de turmas delas é compatível.
 * Funciona no navegador (PreReq.Historico) e no Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.PreReq = root.PreReq || {}).Historico = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  /** "2027/1" -> {ano:2027, sem:1}; null se não for um semestre /1 ou /3. */
  function semestre(texto) {
    const m = /^\s*(\d{4})\s*[\/.-]\s*([13])\s*$/.exec(String(texto || ''));
    return m ? { ano: +m[1], sem: +m[2] } : null;
  }
  const rotulo = s => `${s.ano}/${s.sem}`;
  const proximo = s => (s.sem === 1 ? { ano: s.ano, sem: 3 } : { ano: s.ano + 1, sem: 1 });

  const colide = (a, b) => a.horarios.some(x => b.horarios.some(y =>
    x.dia === y.dia && x.inicio < y.fim && y.inicio < x.fim));   // "HH:MM" compara como texto

  /** Junta as grades por período letivo: [{ano, sem, turmas: Map(codigo -> turmas[])}]. */
  function indexar(grades) {
    const m = new Map();
    grades.forEach(g => {
      const s = semestre(g.meta && g.meta.periodoLetivo);
      if (!s) return;
      const k = rotulo(s);
      if (!m.has(k)) m.set(k, { ano: s.ano, sem: s.sem, turmas: new Map() });
      const turmas = m.get(k).turmas;
      g.turmas.forEach(t => {
        if (!t.codigo) return;
        if (!turmas.has(t.codigo)) turmas.set(t.codigo, []);
        turmas.get(t.codigo).push(t);
      });
    });
    return [...m.values()].sort((a, b) => a.ano - b.ano || a.sem - b.sem);
  }

  /** @returns {{total:number, conflitos:string[]}} total = semestres que ofertaram as duas. */
  function comparar(historico, sem, a, b) {
    let total = 0;
    const conflitos = [];
    historico.forEach(h => {
      if (h.sem !== sem) return;
      const ta = h.turmas.get(a), tb = h.turmas.get(b);
      if (!ta || !tb) return;
      total++;
      if (ta.every(x => tb.every(y => colide(x, y)))) conflitos.push(rotulo(h));
    });
    return { total, conflitos };
  }

  const ofertada = (historico, sem, cod) => historico.some(h => h.sem === sem && h.turmas.has(cod));

  return { semestre, rotulo, proximo, indexar, comparar, ofertada };
});
