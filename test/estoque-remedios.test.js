'use strict';
/* Estoque dos remédios da prescrição: quanto sai por dose, uso por dia, dias até acabar (rode com: npm test) */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const perm = require('../lib/permissoes');
const { medConsumo } = require('../lib/estoque-med');

/* a tela: carrega medHoras (032) e o arquivo do estoque num contexto isolado */
function tela(hoje) {
  const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'app', f), 'utf8');
  const c032 = src('032-cuidados-e-rotina.js');
  const medHoras = c032.slice(c032.indexOf('function medHoras('), c032.indexOf('const MAR='));
  const ctx = { hojeIso: () => hoje, addDaysIso: (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const x = new Date(y, m - 1, d + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); } };
  vm.createContext(ctx);
  vm.runInContext(medHoras + '\n' + src('032-z-estoque-dos-remedios.js') + '\n;this.medEst=medEst;this.medConsumo=medConsumo;', ctx);
  return ctx;
}

test('quanto sai do estoque a cada dose', () => {
  assert.equal(medConsumo({ estoque: 30 }), 1, 'sem informar: 1 comprimido por dose (como era)');
  assert.equal(medConsumo({ estoque: 30, porDose: 2 }), 2);
  assert.equal(medConsumo({ estoque: 20, estUn: 'mL', doseUn: 'gotas', porDose: 40 }), 2, '40 gotas = 2 mL (20 gotas/mL)');
  assert.equal(medConsumo({ estoque: 20, estUn: 'mL', doseUn: 'gotas', porDose: 15, gotasMl: 30 }), 0.5);
  assert.equal(medConsumo({ estoque: 100, estUn: 'mL', doseUn: 'mL', porDose: 5 }), 5);
  assert.equal(medConsumo({ estoque: 10, porDose: 0 }), 1, 'zero ou vazio vira 1');
});

test('tela: uso por dia, dias até acabar e data em que acaba', () => {
  const t = tela('2026-12-11');
  assert.equal(t.medConsumo({ estoque: 20, estUn: 'mL', doseUn: 'gotas', porDose: 40 }), 2, 'tela e servidor fazem a mesma conta');
  // 30 comprimidos, 1 de 12/12h = 2 por dia: 15 dias, acaba em 26/12
  let e = t.medEst({ estoque: 30, horarios: '8h e 20h' });
  assert.equal(e.dosesDia, 2); assert.equal(e.usoDia, 2); assert.equal(e.dias, 15); assert.equal(e.acaba, '2026-12-26');
  // frasco de 20 mL, 20 gotas 3x ao dia (20 gotas/mL): 3 mL por dia, 6 dias
  e = t.medEst({ estoque: 20, estUn: 'mL', doseUn: 'gotas', porDose: 20, horarios: '8/8h' });
  assert.equal(e.usoDia, 3); assert.equal(e.dias, 6); assert.equal(e.acaba, '2026-12-17');
  // estoque zerado: acaba hoje
  e = t.medEst({ estoque: 0, horarios: '8h' });
  assert.equal(e.dias, 0); assert.equal(e.acaba, '2026-12-11');
  // sem estoque informado ou sem horário fixo: não dá para calcular
  assert.equal(t.medEst({ horarios: '8h' }), null);
  e = t.medEst({ estoque: 10, horarios: 'se necessário' });
  assert.equal(e.usoDia, 0); assert.equal(e.dias, null);
  assert.equal(t.medEst({ estoque: '', horarios: '8h' }), null);
});

test('cuidador(a): estoque baixa uma dose daquele remédio (gotas e mL também), nada além disso', async () => {
  const c = await perm.contexto({ get: async p => ({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } })[p] ?? null }, { id: 'u_ana', admin: 0 });
  const gotas = { id: 'g', estoque: 20, estUn: 'mL', doseUn: 'gotas', porDose: 40 };
  const comp = { id: 'p', estoque: 10, porDose: 2 };
  const ant = { itens: [{ id: 'r1', meds: [gotas, comp, { id: 'q', estoque: 1, porDose: 2 }] }] };
  const vai = (g, p, q) => perm.preserva(c, 'config/residentes', { itens: [{ id: 'r1', meds: [{ id: 'g', estoque: g, porDose: 1 }, { id: 'p', estoque: p }, { id: 'q', estoque: q }] }] }, ant).itens[0].meds;
  let m = vai(18, 8, 0);
  assert.deepEqual(m.map(x => x.estoque), [18, 8, 0], 'uma dose de cada; com 1 restante e dose de 2, zera');
  assert.equal(m[0].porDose, 40, 'cuidador(a) não muda quanto vai por dose');
  m = vai(22, 12, 3);
  assert.deepEqual(m.map(x => x.estoque), [22, 12, 3], 'desfazer devolve uma dose');
  m = vai(17, 9, -1);
  assert.deepEqual(m.map(x => x.estoque), [20, 10, 1], 'qualquer outra mudança é ignorada');
});

test('cuidador(a): dose com dízima (10 gotas, 30 gotas/mL) e saldos como 1,005 também descontam; dose absurda não libera zerar', async () => {
  const c = await perm.contexto({ get: async p => ({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } })[p] ?? null }, { id: 'u_ana', admin: 0 });
  const ant = { itens: [{ id: 'r1', meds: [{ id: 'g', estoque: 10, estUn: 'mL', doseUn: 'gotas', porDose: 10, gotasMl: 30 }, { id: 'h', estoque: 1.338 }, { id: 'x', estoque: 50, porDose: 'Infinity' }] }] };
  const m = perm.preserva(c, 'config/residentes', { itens: [{ id: 'r1', meds: [{ id: 'g', estoque: 9.667 }, { id: 'h', estoque: 0.338 }, { id: 'x', estoque: 0 }] }] }, ant).itens[0].meds;
  assert.deepEqual(m.map(x => x.estoque), [9.667, 0.338, 50]);
  assert.equal(medConsumo({ porDose: 'Infinity' }), 1, 'dose fora do limite vira 1');
  assert.equal(medConsumo({ porDose: 5000 }), 1);
});
