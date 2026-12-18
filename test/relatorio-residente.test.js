'use strict';
/* Relatório do residente por período (Central de Cuidados): datas do período e contas do resumo.
   Rode com: npm test — dados inventados */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const trecho = (f, ini, fim) => { const s = ler(f), a = s.indexOf(ini), b = s.indexOf(fim, a); assert.ok(a >= 0 && b > a, 'trecho não encontrado em ' + f); return s.slice(a, b); };
function ctx(dados) {
  const c = { D: dados };
  vm.createContext(c);
  vm.runInContext([
    'function addDaysIso(iso,n){const d=new Date(iso+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}',
    'const hojeIso=()=>"2026-12-18";const xmcfg=()=>({vitais:D.vitais,glicemia:D.glic});const evoAll=()=>D.evo;const xs=()=>D.ocor;const S={medreg:D.medreg};',
    'const xpMeta=()=>({min:70,max:180});const xpVitaisFlags=v=>v.pas>=160?["PA sistólica "+v.pas]:[];',
    // marSlots inventado: um remédio às 08:00 e 20:00 todos os dias
    'const marSlots=d=>["08:00","20:00"].map(h=>({r:{id:"r1"},m:{id:"m1",nome:"Losartana",dose:"50 mg"},h,id:"r1_m1_"+d+"_"+h.replace(":","")}));',
    trecho('src/cuidados/012-relatorio-do-residente.js', 'function relResPeriodo', 'function ccRel('), 'this.f={relResPeriodo,relResDados,relResTabelas};'].join('\n'), c);
  return c.f;
}
const vazio = { vitais: [], glic: [], evo: [], ocor: [], medreg: {} };

test('período: semana, 15 dias, mês, mês passado, toda a estadia e escolhido (nunca antes da entrada)', () => {
  const { relResPeriodo: P } = ctx(vazio), r = { entrada: '2026-10-04' };
  assert.deepEqual([...P(r, 'sem', '', '', '2026-12-18')], ['2026-12-12', '2026-12-18']);
  assert.deepEqual([...P(r, 'quinz', '', '', '2026-12-18')], ['2026-12-04', '2026-12-18']);
  assert.deepEqual([...P(r, 'mes', '', '', '2026-12-18')], ['2026-11-19', '2026-12-18']);
  assert.deepEqual([...P(r, 'mesant', '', '', '2026-12-18')], ['2026-11-01', '2026-11-30']);
  assert.deepEqual([...P(r, 'mesant', '', '', '2027-01-10')], ['2026-12-01', '2026-12-31']);
  assert.deepEqual([...P(r, 'tudo', '', '', '2026-12-18')], ['2026-10-04', '2026-12-18']);
  assert.deepEqual([...P({ entrada: '2026-12-15' }, 'mes', '', '', '2026-12-18')], ['2026-12-15', '2026-12-18']);
  assert.deepEqual([...P(r, 'per', '2026-11-01', '2026-11-10', '2026-12-18')], ['2026-11-01', '2026-11-10']);
});

test('resumo: doses previstas × dadas, recusas, sinais vitais e evoluções só do período', () => {
  const d = {
    ...vazio,
    medreg: { 'r1_m1_2026-12-16_0800': { status: 'dado' }, 'r1_m1_2026-12-16_2000': { status: 'recusado' }, 'r1_m1_2026-12-17_0800': { status: 'dado' } },
    vitais: [{ res: 'r1', data: '2026-12-16', pas: 120, pad: 80 }, { res: 'r1', data: '2026-12-17', pas: 165, pad: 90 }, { res: 'r1', data: '2026-11-01', pas: 200 }, { res: 'r2', data: '2026-12-17', pas: 300 }],
    glic: [{ res: 'r1', data: '2026-12-16', v: 200 }, { res: 'r1', data: '2026-12-17', v: 100 }],
    evo: [{ res: 'r1', data: '2026-12-16', texto: 'a', cat: 'Cuidador' }, { res: 'r1', data: '2026-12-17', texto: 'b', cat: 'Enfermagem', interc: true }, { res: 'r1', data: '2026-12-10', texto: 'fora' }, { res: 'r2', data: '2026-12-16', texto: 'outro' }],
    ocor: [{ res: 'r1', data: '2026-12-17', tipo: 'Queda' }, { res: 'r2', data: '2026-12-17', tipo: 'Queda' }],
  };
  const { relResDados, relResTabelas } = ctx(d), D = JSON.parse(JSON.stringify(relResDados({ id: 'r1' }, '2026-12-16', '2026-12-17', '2026-12-18')));
  assert.equal(D.dias, 2);
  assert.deepEqual(D.tot, { prev: 4, dado: 2, recusado: 1, indisponivel: 0, sem: 1 });
  assert.equal(D.adesao, 50);
  assert.equal(D.evo.length, 2); assert.equal(D.interc.length, 1); assert.equal(D.ocor.length, 1);
  assert.deepEqual(D.cats, { Cuidador: 1, Enfermagem: 1 });
  assert.deepEqual(D.vitais.pas, { n: 2, min: 120, max: 165, med: 142.5 });
  assert.equal(D.alertas.length, 1);
  assert.equal(D.glicFora, 1);
  const T = relResTabelas(D);
  assert.deepEqual(T.med[0], ['Losartana - 50 mg', '4', '2', '1', '0', '1', '50%']);
});

test('período no futuro não conta doses que ainda não chegaram', () => {
  const { relResDados } = ctx(vazio), D = relResDados({ id: 'r1' }, '2026-12-18', '2026-12-25', '2026-12-18');
  assert.equal(D.tot.prev, 2);
});
