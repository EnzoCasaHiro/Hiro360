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
  assert.equal(r.acima, true); assert.equal(r.limite, 42 * 60);
  assert.equal(r.ok, true, 'fora da regra só avisa: dá para aplicar'); assert.equal(r.fora, true); assert.match(r.regras.join(' '), /44h.*42h/);
});

test('4x3 com 40h: 10h por dia, de segunda a quinta', () => {
  const r = j(ctx()({ tipo: '4x3', metaMin: 40 * 60, entrada: '07:00', intervalo: 60, intIni: '12:00', folgas: [4, 5, 6], iso: '2026-12-20' }));
  assert.equal(r.ok, true); assert.equal(r.texto, '07:00-12:00, 13:00-18:00');
  assert.deepEqual(r.dias, [0, 1, 2, 3]); assert.equal(r.minDia, 600); assert.equal(r.minSemana, 40 * 60);
});

test('6x1 e menos de 2 folgas: monta, mas avisa que está fora da regra', () => {
  const f = ctx();
  const seis = f({ tipo: '6x1', metaMin: 2520, entrada: '08:00', intervalo: 60, folgas: [6], iso: '2026-12-20' });
  assert.equal(seis.ok, true); assert.equal(seis.fora, true); assert.match(seis.regras.join(' '), /2 folgas/); assert.equal(seis.minDia, 420);
  assert.equal(f({ tipo: '6x1', metaMin: 2520, entrada: '08:00', intervalo: 60, folgas: [6], iso: '2026-12-10' }).fora, false, 'antes de 16/12 a 6x1 era permitida');
  assert.match(f({ tipo: 'pers', metaMin: 2520, entrada: '08:00', intervalo: 60, folgas: [6], iso: '2026-12-20' }).regras.join(' '), /2 folgas/);
  const r = j(f({ tipo: 'pers', metaMin: 30 * 60, entrada: '13:00', intervalo: 15, intIni: '16:00', folgas: [0, 5, 6], iso: '2026-12-20' }));
  assert.deepEqual(r.dias, [1, 2, 3, 4]); assert.equal(r.minDia, 450); assert.equal(r.texto, '13:00-16:00, 16:15-20:45');
});

test('5x2 com sábado curto: 4h no sábado, o resto dividido de segunda a sexta', () => {
  const r = j(ctx()({ tipo: 'pers', metaMin: 42 * 60, entrada: '08:00', intervalo: 60, intIni: '12:00', folgas: [6], curto: { dia: 5, min: 240 }, iso: '2026-12-20' }));
  assert.equal(r.fora, true, '6 dias de trabalho: fora da regra das 2 folgas'); assert.equal(r.ok, true);
  const ok = j(ctx()({ tipo: 'pers', metaMin: 40 * 60, entrada: '08:00', intervalo: 60, intIni: '12:00', folgas: [0, 6], curto: { dia: 5, min: 240 }, iso: '2026-12-20' }));
  assert.equal(ok.ok, true); assert.deepEqual(ok.dias, [1, 2, 3, 4, 5]);
  assert.equal(ok.minDia, 540); assert.equal(ok.texto, '08:00-12:00, 13:00-18:00'); assert.deepEqual(ok.diasTexto, { 5: '08:00-12:00' });
  assert.equal(ok.minSemana, 40 * 60);
});

test('24x72: plantão de 24h, folga de 3 dias', () => {
  const r = j(ctx()({ tipo: '24x72', entrada: '07:00', intervalo: 120, intIni: '12:00', iso: '2026-12-20' }));
  assert.equal(r.texto, '07:00-12:00, 14:00-07:00'); assert.equal(r.minDia, 1320); assert.equal(r.diasSemana, 1.75); assert.equal(r.minSemana, 2310);
  assert.deepEqual(r.ciclo, [1, 3]);
});

test('12x36 noturno com 1h de intervalo: plantão das 19:00 às 07:00, 38,5h por semana em média', () => {
  const r = j(ctx()({ tipo: '12x36', entrada: '19:00', intervalo: 60, intIni: '', iso: '2026-12-20' }));
  assert.equal(r.ok, true);
  assert.equal(r.texto, '19:00-23:00, 00:00-07:00');
  assert.equal(r.minDia, 660); assert.equal(r.minSemana, 2310); assert.equal(r.saida, '07:00'); assert.equal(r.diasSemana, 3.5);
  assert.equal(r.noturnoDia, 360, '22h-23h e 0h-5h são noturnas (o intervalo das 23h não conta)');
});

test('erros e avisos: número de folgas, intervalo fora da jornada e intervalo mínimo da CLT', () => {
  const f = ctx();
  assert.match(f({ tipo: '5x2', metaMin: 2520, entrada: '08:00', intervalo: 60, folgas: [4, 5, 6], iso: '2026-12-20' }).erros.join(' '), /marque 2/);
  assert.match(f({ tipo: '5x2', metaMin: 2520, entrada: '', intervalo: 60, folgas: [5, 6], iso: '2026-12-20' }).erros.join(' '), /entrada/);
  assert.match(f({ tipo: '5x2', metaMin: 2520, entrada: '08:00', intervalo: 60, intIni: '07:00', folgas: [5, 6], iso: '2026-12-20' }).erros.join(' '), /intervalo/i);
  const sem = f({ tipo: '5x2', metaMin: 35 * 60, entrada: '08:00', intervalo: 0, folgas: [5, 6], iso: '2026-12-20' });
  assert.equal(sem.texto, '08:00-15:00');
  assert.match(sem.avisos.join(' '), /1h.*art\. 71/);
});

// "Dia a dia": cada dia com entrada, saída e intervalo próprios
const dd = (ent, sai, ivIni, ivFim) => ({ on: true, ent, sai, ivIni: ivIni || '', ivFim: ivFim || '' });
test('dia a dia: segunda a quinta 8h, sexta 7h, fim de semana de folga = 39h', () => {
  const diaDia = { 0: dd('08:00', '17:00', '12:00', '13:00'), 1: dd('08:00', '17:00', '12:00', '13:00'), 2: dd('08:00', '17:00', '12:00', '13:00'), 3: dd('08:00', '17:00', '12:00', '13:00'), 4: dd('08:00', '16:00', '12:00', '13:00') };
  const r = j(ctx()({ tipo: 'dia', diaDia, iso: '2026-12-20' }));
  assert.equal(r.ok, true);
  assert.equal(r.texto, '08:00-12:00, 13:00-17:00');
  assert.deepEqual(r.diasTexto, { 4: '08:00-12:00, 13:00-16:00' });
  assert.deepEqual(r.dias, [0, 1, 2, 3, 4]);
  assert.equal(r.minSemana, 39 * 60); assert.equal(r.porDia[4], 420);
});

test('dia a dia: 6 dias de trabalho só avisa; intervalo fora do horário é recusado', () => {
  const f = ctx(), seis = {}; for (let w = 0; w < 6; w++) seis[w] = dd('08:00', '14:00');
  assert.match(f({ tipo: 'dia', diaDia: seis, iso: '2026-12-20' }).regras.join(' '), /2 folgas/);
  assert.equal(f({ tipo: 'dia', diaDia: seis, iso: '2026-12-20' }).ok, true);
  assert.match(f({ tipo: 'dia', diaDia: { 0: dd('08:00', '17:00', '18:00', '19:00') }, iso: '2026-12-20' }).erros.join(' '), /Seg.*intervalo/);
  assert.match(f({ tipo: 'dia', diaDia: { 0: dd('08:00', '') }, iso: '2026-12-20' }).erros.join(' '), /Seg.*saída/);
});

test('dia a dia: plantão noturno de segunda (22:00 às 06:00) conta 8h, 7h delas noturnas', () => {
  const r = j(ctx()({ tipo: 'dia', diaDia: { 0: dd('22:00', '06:00') }, iso: '2026-12-20' }));
  assert.equal(r.porDia[0], 480); assert.equal(r.noturnoSemana, 420); assert.equal(r.texto, '22:00-06:00');
  assert.match(r.avisos.join(' '), /Seg.*1h/);
});
