// Pontuação das escalas clínicas (IVCF-20 e MNA) — dados inventados.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '052-bloco-b-prontuario-e-saude.js'), 'utf8');
const ini = src.indexOf('const XP_MNA_TRI=');
const fim = src.indexOf('\n};', src.indexOf('const XP_ESC={'));
const ctx = {};
vm.runInNewContext(src.slice(ini, fim + 3).replace('const XP_ESC=', 'this.XP_ESC=') + ';this.xpEscPontos=' + src.match(/function xpEscPontos[\s\S]*?\n}/)[0], ctx);
const { XP_ESC, xpEscPontos } = ctx;

// escolhe, em cada item, a opção com o texto pedido (ou a primeira com aqueles pontos)
const resp = (E, pts) => E.itens.map((it, i) => it[1].findIndex(o => o[0] === pts[i]));

test('IVCF-20: 20 perguntas, máximo 40 pontos', () => {
  const E = XP_ESC.ivcf;
  assert.strictEqual(E.itens.length, 20);
  const max = E.itens.map(it => Math.max(...it[1].map(o => o[0])));
  assert.strictEqual(xpEscPontos(E, resp(E, max)), 40);
  assert.strictEqual(xpEscPontos(E, resp(E, max.map(() => 0))), 0);
});

test('IVCF-20: compras, dinheiro e tarefas de casa somam no máximo 4', () => {
  const E = XP_ESC.ivcf;
  const p = E.itens.map(() => 0); p[2] = 4; p[3] = 4; p[4] = 4;
  assert.strictEqual(xpEscPontos(E, resp(E, p)), 4);
});

test('IVCF-20: faixas 0-6 robusto, 7-14 risco de fragilização, 15+ frágil', () => {
  const E = XP_ESC.ivcf;
  assert.strictEqual(E.cl(6)[1], 0);
  assert.strictEqual(E.cl(7)[1], 2);
  assert.strictEqual(E.cl(14)[1], 2);
  assert.strictEqual(E.cl(15)[1], 3);
});

test('IVCF-20: idade vem marcada pela data de nascimento', () => {
  const E = XP_ESC.ivcf, auto = E.itens[0][2];
  assert.strictEqual(E.itens[0][1][auto({ idade: 70 })][0], 0);
  assert.strictEqual(E.itens[0][1][auto({ idade: 80 })][0], 1);
  assert.strictEqual(E.itens[0][1][auto({ idade: 90 })][0], 3);
});

test('MNA completa: 18 itens, máximo 30, aceita meio ponto', () => {
  const E = XP_ESC.mna;
  assert.strictEqual(E.itens.length, 18);
  const max = E.itens.map(it => Math.max(...it[1].map(o => o[0])));
  assert.strictEqual(xpEscPontos(E, resp(E, max)), 30);
  assert.ok(E.itens.some(it => it[1].some(o => o[0] === 0.5)));
});

test('MNA completa: 24+ normal, 17 a 23,5 risco, menos de 17 desnutrição', () => {
  const E = XP_ESC.mna;
  assert.strictEqual(E.cl(24)[1], 0);
  assert.strictEqual(E.cl(23.5)[1], 2);
  assert.strictEqual(E.cl(17)[1], 2);
  assert.strictEqual(E.cl(16.5)[1], 3);
});

test('MNA triagem: 6 itens, máximo 14; 12+ normal, 8-11 risco, 0-7 desnutrição', () => {
  const E = XP_ESC.mnasf;
  assert.strictEqual(E.itens.length, 6);
  const max = E.itens.map(it => Math.max(...it[1].map(o => o[0])));
  assert.strictEqual(xpEscPontos(E, resp(E, max)), 14);
  assert.strictEqual(E.cl(12)[1], 0);
  assert.strictEqual(E.cl(11)[1], 2);
  assert.strictEqual(E.cl(8)[1], 2);
  assert.strictEqual(E.cl(7)[1], 3);
});

test('escalas antigas continuam somando igual', () => {
  const E = XP_ESC.katz;
  assert.strictEqual(xpEscPontos(E, [0, 0, 0, 0, 0, 0]), 6);
  assert.strictEqual(xpEscPontos(E, [1, 1, 0, 0, 0, 0]), 4);
});
