#!/usr/bin/env node
/* Gera data/catalog.json a partir dos arquivos em data/arvores e data/grades.
 *   node tools/gerar-catalogo.js          escreve o catálogo
 *   node tools/gerar-catalogo.js --check  só confere se está atualizado (sai com 1 se não estiver)
 * O catálogo é um índice: o site lê só ele para montar os seletores de instituição e curso.
 */
const fs = require('fs');
const path = require('path');
const V = require('../assets/js/validate.js');

const raiz = path.join(__dirname, '..');
const DIRS = { arvore: 'data/arvores', grade: 'data/grades' };

function gerar() {
  const itens = [];
  for (const [tipo, dir] of Object.entries(DIRS)) {
    const p = path.join(raiz, dir);
    if (!fs.existsSync(p)) continue;
    for (const f of fs.readdirSync(p).filter(x => x.endsWith('.json')).sort()) {
      const json = JSON.parse(fs.readFileSync(path.join(p, f), 'utf8'));
      const r = V.validar(json);
      if (r.tipo !== tipo || r.erros.length) throw new Error(`${dir}/${f} é inválido (rode tools/validar.js)`);
      itens.push(V.indexar(tipo, json));
    }
  }
  const ord = (a, b) => (V.chaveTexto(a.instituicao) + V.chaveTexto(a.curso) + a.tipo + a.titulo).localeCompare(V.chaveTexto(b.instituicao) + V.chaveTexto(b.curso) + b.tipo + b.titulo);
  itens.sort(ord);
  return { schema: 'preReq/catalogo@2', itens };
}

module.exports = { gerar };

if (require.main === module) {
  const arq = path.join(raiz, 'data/catalog.json');
  const novo = JSON.stringify(gerar(), null, 2) + '\n';
  if (process.argv.includes('--check')) {
    const atual = fs.existsSync(arq) ? fs.readFileSync(arq, 'utf8') : '';
    if (atual !== novo) { console.log('data/catalog.json está desatualizado. Rode: node tools/gerar-catalogo.js'); process.exit(1); }
    console.log('data/catalog.json atualizado.');
  } else {
    fs.writeFileSync(arq, novo);
    console.log(`data/catalog.json gerado (${JSON.parse(novo).itens.length} arquivos).`);
  }
}
