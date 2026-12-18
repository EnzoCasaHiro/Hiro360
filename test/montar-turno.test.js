'use strict';
/* Assistente "Montar turno" (5x2, 6x1, 12x36): conta das horas por dia e por semana, limite semanal e avisos da CLT.
   Rode com: npm test — dados inventados */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../src/app', f), 'utf8').replace(/\r\n/g, '\n');
const trecho = (f, ini, fim) => { const s = ler(f), a = s.indexOf(ini), b = s.indexOf(fim, a); assert.ok(a >= 0 && b > a, 'trecho não encontrado em ' + f); return s.slice(a, b); };
function ctx() {
  const c = {};
  vm.createContext(c);
  vm.runInContext(['const escalaLimiteMin=iso=>String(iso||"")>="2026-12-16"?42*60:44*60;',
    trecho('012-z-montar-turno.js', '/* >>> conta', '/* <<< conta'), 'this.f={mtCalc};'].join('\n'), c);
  return c.f.mtCalc;
}
const j = x => JSON.parse(JSON.stringify(x));

test('5x2 com 42h, entrada 08:00 e 1h de intervalo: 8h24 por dia, de segunda a sexta', () => {
  const r = j(ctx()({ tipo: '5x2', metaMin: 42 * 60, entrada: '08:00', intervalo: 60, intIni: '', folgas: [5, 6], iso: '2026-12-20' }));
  assert.equal(r.ok, true);
  assert.equal(r.texto, '08:00-12:00, 13:00-17:24');
  assert.deepEqual(r.dias, [0, 1, 2, 3, 4]);
  assert.equal(r.minDia, 504); assert.equal(r.minSemana, 42 * 60); assert.equal(r.diasSemana, 5);
  assert.equal(r.saida, '17:24'); assert.equal(r.acima, false);
});

test('5x2 com 44h passa até 15/12/2026 e fica acima do limite a partir de 16/12/2026', () => {
  const f = ctx(), o = { tipo: '5x2', metaMin: 44 * 60, entrada: '08:00', intervalo: 60, intIni: '12:00', folgas: [5, 6] };
  assert.equal(f({ ...o, iso: '2026-12-10' }).acima, false);
  const r = f({ ...o, iso: '2026-12-20' });
  assert.equal(r.acima, true); assert.equal(r.ok, false); assert.equal(r.limite, 42 * 60);
});

test('6x1 com 42h, folga no domingo: 7h por dia', () => {
  const r = j(ctx()({ tipo: '6x1', metaMin: 42 * 60, entrada: '07:00', intervalo: 60, intIni: '11:00', folgas: [6], iso: '2026-12-20' }));
  assert.equal(r.texto, '07:00-11:00, 12:00-15:00');
  assert.deepEqual(r.dias, [0, 1, 2, 3, 4, 5]);
  assert.equal(r.minDia, 420); assert.equal(r.minSemana, 42 * 60);
});

test('12x36 noturno com 1h de intervalo: plantão das 19:00 às 07:00, 38,5h por semana em média', () => {
  const r = j(ctx()({ tipo: '12x36', entrada: '19:00', intervalo: 60, intIni: '', iso: '2026-12-20' }));
  assert.equal(r.ok, true);
  assert.equal(r.texto, '19:00-23:00, 00:00-07:00');
  assert.equal(r.minDia, 660); assert.equal(r.minSemana, 2310); assert.equal(r.saida, '07:00'); assert.equal(r.diasSemana, 3.5);
});

test('erros e avisos: número de folgas, intervalo fora da jornada e intervalo mínimo da CLT', () => {
  const f = ctx();
  assert.match(f({ tipo: '5x2', metaMin: 2520, entrada: '08:00', intervalo: 60, folgas: [4, 5, 6], iso: '2026-12-20' }).erros.join(' '), /marque 2/);
  assert.match(f({ tipo: '5x2', metaMin: 2520, entrada: '', intervalo: 60, folgas: [5, 6], iso: '2026-12-20' }).erros.join(' '), /entrada/);
  assert.match(f({ tipo: '5x2', metaMin: 2520, entrada: '08:00', intervalo: 60, intIni: '07:00', folgas: [5, 6], iso: '2026-12-20' }).erros.join(' '), /intervalo/i);
  const sem = f({ tipo: '6x1', metaMin: 2520, entrada: '08:00', intervalo: 0, folgas: [6], iso: '2026-12-20' });
  assert.equal(sem.texto, '08:00-15:00');
  assert.match(sem.avisos.join(' '), /1h.*art\. 71/);
});
