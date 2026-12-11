'use strict';
/* Monta o site a partir de src/:
   - src/app/*.js (em ordem pelo número) viram public/app.js (sistema geral / Departamento Pessoal)
   - src/cuidados/*.js (em ordem pelo número) viram public/cuidados.js (Central de Cuidados)
   - src/index.html vira public/index.html e public/cuidados.html (esta carrega app.js e depois cuidados.js),
     com a versão dos arquivos no endereço (o navegador guarda os arquivos e só baixa de novo quando o conteúdo muda)
   Uso: node tools/montar.js           (monta)
        node tools/montar.js --checar  (só confere se public/ está igual ao src/; usado no npm test) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const raiz = path.join(__dirname, '..');
const ver = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10);
const juntar = pasta => { const d = path.join(raiz, 'src', pasta), p = fs.readdirSync(d).filter(f => /^\d{3}-.+\.js$/.test(f)).sort(); return [p, p.map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('')]; };

const [partes, js] = juntar('app');
const [partesC, jsC] = juntar('cuidados');
const css = fs.readFileSync(path.join(raiz, 'public', 'app.css'));
const html = fs.readFileSync(path.join(raiz, 'src', 'index.html'), 'utf8')
  .replace('__JS__', ver(js)).replace('__CSS__', ver(css))
  .replace('__HOST__', ver(fs.readFileSync(path.join(raiz, 'public', 'host.js'))));
const tagApp = '<script src="/app.js?v=' + ver(js) + '"></script>';
if (!html.includes(tagApp)) { console.error('src/index.html: não achei o <script> do app.js.'); process.exit(1); }
const htmlC = html.replace('<title>Sistema Casa Hiro</title>', '<title>Central de Cuidados — Casa Hiro</title>')
  .replace(tagApp, tagApp + '\n<script src="/cuidados.js?v=' + ver(jsC) + '"></script>');

const saidas = [['public/app.js', js], ['public/index.html', html], ['public/cuidados.js', jsC], ['public/cuidados.html', htmlC]];
if (process.argv.includes('--checar')) {
  const dif = saidas.filter(([f, c]) => { try { return fs.readFileSync(path.join(raiz, f), 'utf8') !== c; } catch (e) { return true; } }).map(s => s[0]);
  if (dif.length) { console.error('Desatualizado: rode "npm run montar". Arquivos:', dif.join(', ')); process.exit(1); }
  console.log('public/ está em dia com src/ (' + partes.length + ' partes no geral, ' + partesC.length + ' na Central de Cuidados).');
} else {
  for (const [f, c] of saidas) fs.writeFileSync(path.join(raiz, f), c);
  console.log('Montado: ' + partes.length + ' partes, app.js ' + Math.round(js.length / 1024) + ' KB; ' + partesC.length + ' partes, cuidados.js ' + Math.round(jsC.length / 1024) + ' KB.');
}
