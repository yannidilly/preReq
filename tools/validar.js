#!/usr/bin/env node
/* Valida arquivos JSON do preReq.
 *   node tools/validar.js                 -> valida tudo que está em data/ e guia/
 *   node tools/validar.js arquivo.json    -> valida arquivos específicos
 */
const fs = require('fs');
const path = require('path');
const { validar } = require('../assets/js/validate.js');

const raiz = path.join(__dirname, '..');
let arquivos = process.argv.slice(2);
let global = false;
if (!arquivos.length) {
  global = true;
  for (const dir of ['data/arvores', 'data/grades', 'guia']) {
    const p = path.join(raiz, dir);
    if (!fs.existsSync(p)) continue;
    fs.readdirSync(p).filter(f => f.endsWith('.json')).forEach(f => arquivos.push(path.join(p, f)));
  }
}

let falhas = 0;
for (const arq of arquivos) {
  const rel = path.relative(process.cwd(), arq);
  let json;
  try { json = JSON.parse(fs.readFileSync(arq, 'utf8')); }
  catch (e) { console.log(`ERRO  ${rel}\n   JSON inválido: ${e.message}`); falhas++; continue; }
  const r = validar(json);
  if (global && /data[\\/](arvores|grades)[\\/]/.test(arq) && json.meta && json.meta.id !== path.basename(arq, '.json')) {
    r.erros.push(`meta.id "${json.meta.id}" deve ser igual ao nome do arquivo "${path.basename(arq, '.json')}"`);
  }
  console.log(`${r.erros.length ? 'ERRO ' : 'OK   '} ${rel}${r.tipo ? '  [' + r.tipo + ']' : ''}`);
  r.erros.forEach(e => console.log('   erro:  ' + e));
  r.avisos.forEach(e => console.log('   aviso: ' + e));
  if (r.erros.length) falhas++;
}

if (global) {
  const { gerar } = require('./gerar-catalogo.js');
  const atual = fs.readFileSync(path.join(raiz, 'data/catalog.json'), 'utf8');
  if (atual !== JSON.stringify(gerar(), null, 2) + '\n') {
    console.log('ERRO  data/catalog.json está desatualizado. Rode: node tools/gerar-catalogo.js');
    falhas++;
  } else console.log('OK    data/catalog.json');
}
process.exit(falhas ? 1 : 0);
