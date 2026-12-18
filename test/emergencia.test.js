'use strict';
/* Relatório de emergência (pronto atendimento): junta os dados que já estão no sistema.
   Rode com: npm test — dados inventados */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../src/app', f), 'utf8').replace(/\r\n/g, '\n');
const trecho = (f, ini, fim) => { const s = ler(f), a = s.indexOf(ini), b = s.indexOf(fim, a); assert.ok(a >= 0 && b > a, 'trecho não encontrado em ' + f); return s.slice(a, b); };
function ctx(cfg, evos) {
  const c = { CFG: cfg, EVOS: evos };
  vm.createContext(c);
  vm.runInContext(['const xmcfg=m=>CFG[m]||{};const evoAll=()=>EVOS;const brDate=d=>d.split("-").reverse().join("/");const resNome=r=>r.apelido||r.nome;',
    'const idadeDe=()=>87;const S={integrantes:{i1:{nome:"Carla Enfermeira"}}};const nomeInteg=i=>i.nome;const cgLista=()=>[{nome:"Enfermeiro",sigla:"COREN",rt:"i1"}];',
    'const medHoras=t=>String(t||"").includes("8h")?["08:00"]:[];const GRAU_CURTO={1:"Grau I",2:"Grau II",3:"Grau III"};',
    trecho('088-zzzz-relatorio-emergencia.js', 'const EMG_SN', 'async function emgPdf'), 'this.f={emgDados,emgTxt};'].join('\n'), c);
  return c.f;
}
const R = { id: 'r1', nome: 'Maria Inventada Souza', nasc: '1939-03-25', entrada: '2026-11-02', cpf: '000.000.000-00', rg: '12345', natCidade: 'Lisboa', natPais: 'Portugal',
  peso: '45.5', dieta: 'Geral', liquido: 'Néctar', hospital: 'Hospital Fictício', riscos: ['Queda', 'Fuga'], alergias: 'Dipirona', grau: 3, resp: { nome: 'João Inventado', parent: 'Filho', tel: '(12) 90000-0000' },
  anam: { dx: ['Alzheimer'], via: 'Oral', q: { has: { r: 's' }, dm: { r: 'n' }, fralda: { r: 's', d: 'noite' } } },
  meds: [{ nome: 'Losartana', dose: '50 mg', via: 'oral', horarios: '8h', inicio: '2026-01-01' }, { nome: 'Antigo', fim: '2026-01-01' }, { nome: 'Dipirona', dose: '1 g', horarios: '' }] };

test('identificação, comorbidades, riscos e medicamentos em uso vêm da ficha', () => {
  const D = JSON.parse(JSON.stringify(ctx({ res: { perfil: { r1: { cns: '898000' } }, contatos: [{ res: 'r1', nome: 'Ana Prima', parent: 'Prima', tel: '1199', prio: 1 }] },
    pres: { medresp: { r1: { medico: 'Dra. Teste', crm: '999', plano: 'Plano X' } } } }, []).emgDados(R, '2026-12-18', true)));
  const id = Object.fromEntries(D.ident);
  assert.equal(id['Data nasc.'], '25/03/1939 (87 anos)');
  assert.equal(id['Cartão SUS'], '898000');
  assert.equal(id['Naturalidade'], 'Lisboa - Portugal');
  assert.equal(id['Responsável'], 'João Inventado (Filho) (12) 90000-0000');
  assert.equal(id['Corresponsável'], 'Ana Prima (Prima) 1199');
  assert.deepEqual(D.comorb.map(c => c[1]), ['Sim', 'Não', '-', '-']);
  assert.equal(D.peso, '45,5 kg');
  assert.equal(D.plano, 'Plano X');
  assert.equal(D.medico, 'Dra. Teste - CRM 999');
  assert.equal(D.rt, 'Carla Enfermeira (COREN)');
  assert.deepEqual(D.riscos.find(x => x[0] === 'Queda'), ['Queda', 'Sim']);
  assert.equal(D.outrosRiscos, 'Fuga');
  assert.equal(D.fralda, 'Sim - noite');
  assert.equal(D.enteral, 'Não');
  assert.deepEqual(D.meds.map(m => [m.nome, m.horario]), [['Losartana - 50 mg', '08:00'], ['Dipirona - 1 g', 'S/N']]);
});

test('evoluções: só as 3 mais recentes do residente; sem alergia informada diz "Não informado"', () => {
  const ev = [1, 2, 3, 4].map(i => ({ res: 'r1', data: '2026-12-1' + i, hora: '08:00', texto: 'Texto ' + i, prof: 'Bia' })).concat([{ res: 'r2', data: '2026-12-19', texto: 'outro' }]);
  const D = ctx({}, ev).emgDados({ ...R, alergias: '' }, '2026-12-18');
  assert.equal(D.evolucao.length, 3);
  assert.ok(D.evolucao[0].startsWith('14/12/2026 08:00 - Bia: Texto 4'));
  assert.equal(D.alergia, 'Não informado');
});

test('texto do PDF: troca caracteres que a fonte do PDF não tem', () => {
  assert.equal(ctx({}, []).emgTxt('SpO₂ – “ok” ✓'), 'SpO2 - "ok"');
});

test('quem não é administrador recebe os dados pessoais censurados', () => {
  const f = ctx({ res: { perfil: { r1: { cns: '898001441825047' } } } }, []);
  const comp = Object.fromEntries(f.emgDados(R, '2026-12-18', true).ident);
  assert.equal(comp['CPF nº'], '000.000.000-00');
  const c = f.emgDados({ ...R, cpf: '045.035.208-06', pai: 'Pai Inventado', mae: 'Mãe Inventada', endereco: 'Rua X, 1', cidade: 'Caraguatatuba' }, '2026-12-18', false);
  const id = Object.fromEntries(c.ident);
  assert.equal(id['CPF nº'], '***.***.***-06');
  assert.equal(id['RG nº'], '***45');
  assert.equal(id['Cartão SUS'], '***********5047');
  assert.equal(id['Pai'], 'Restrito'); assert.equal(id['Mãe'], 'Restrito'); assert.equal(id['Endereço'], 'Restrito');
  assert.equal(id['Nome'], 'Maria Inventada Souza');
  assert.equal(c.censurado, true);
});
