'use strict';
/* Escala mostrada na folha de ponto (rode com: npm test) — dados inventados
   a folha mostra a escala do cadastro, mesmo com previsto lançado à mão no ponto */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../src/app', f), 'utf8').replace(/\r\n/g, '\n');
const trecho = (f, ini, fim) => { const s = ler(f), a = s.indexOf(ini), b = s.indexOf(fim, a); assert.ok(a >= 0 && b > a, 'trecho não encontrado em ' + f); return s.slice(a, b); };
const linha = (f, re) => { const m = ler(f).match(re); assert.ok(m, 'trecho não encontrado em ' + f); return m[0]; };

function ctx(nomes) {
  const c = { escalasTexto: () => 'DO CADASTRO', escalaMinSemana: () => 54 * 60, igNaData: g => g, escalasPeriodo: () => (nomes || ['Semanal']).map(nome => ({ nome })) };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('009-turnos-integrantes.js', 'const WD_FULL', 'function shiftSummary'),
    trecho('004-ajustes-de-escala-por-dia.js', '// texto da escala para a folha', 'function escalasTexto('), 'this.f={escalaDaFolha};'].join('\n'), c);
  return c.f.escalaDaFolha;
}
// 26/10 (segunda) a 25/11: seg a sáb com 7h20 lançadas à mão, um domingo trabalhado
function linhas(flag) {
  const rows = []; let d = new Date(Date.UTC(2026, 9, 26));
  while (d <= new Date(Date.UTC(2026, 10, 25))) {
    const iso = d.toISOString().slice(0, 10), w = (d.getUTCDay() + 6) % 7;
    rows.push({ day: iso, expectedMin: w < 6 || iso === '2026-11-08' ? 440 : 0, flags: flag ? ['previsto_manual'] : [] });
    d = new Date(d.getTime() + 86400000);
  }
  return rows;
}
const R = { start: '2026-10-26', end: '2026-11-25' };

// a escala da folha é a do cadastro (o contrato): previsto digitado num dia de troca ou dobra (ex.: dois domingos)
// não pode virar "53h semanais (Seg a Dom)". Se o cadastro está errado, corrige-se o turno.
test('previsto lançado à mão, com domingos trabalhados: a folha mostra a escala do cadastro', () => {
  const rows = linhas(true).map(r => r.day === '2026-11-01' || r.day === '2026-11-15' ? { ...r, expectedMin: 480 } : r);
  const e = ctx()({ ig: { id: 'a' }, rows }, R);
  assert.strictEqual(e.texto, 'DO CADASTRO');
  assert.strictEqual(e.min, 54 * 60);
});

test('12x36 no cadastro: previsto lançado à mão não vira "44h semanais"', () => {
  const e = ctx(['12x36'])({ ig: { id: 'a' }, rows: linhas(true) }, R);
  assert.strictEqual(e.texto, 'DO CADASTRO');
});

test('ciclo 6x1 no cadastro: previsto lançado à mão também não vira escala semanal', () => {
  const e = ctx(['Ciclo 6x1'])({ ig: { id: 'a' }, rows: linhas(true) }, R);
  assert.strictEqual(e.texto, 'DO CADASTRO');
});

test('sem previsto lançado à mão: continua a escala do cadastro', () => {
  const e = ctx()({ ig: { id: 'a' }, rows: linhas(false) }, R);
  assert.strictEqual(e.texto, 'DO CADASTRO');
  assert.strictEqual(e.min, 54 * 60);
});

// escala de cada trecho do período: só a partir da admissão (e até o desligamento)
function ctxPeriodo() {
  const c = { igNaData: (g, d) => d <= '2026-10-20' ? { nome: 'ANTIGA' } : { nome: 'ATUAL' }, escalaNome: g => g.nome, brDate: s => s.split('-').reverse().join('/') };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('004-ajustes-de-escala-por-dia.js', '// trechos do período', '// texto da escala para a folha'),
    trecho('004-ajustes-de-escala-por-dia.js', 'function escalasTexto(', '\n}\n') + '\n}', 'this.f={escalasPeriodo,escalasTexto};'].join('\n'), c);
  return c.f;
}

test('escala da folha começa na admissão: nada antes de a pessoa entrar', () => {
  const f = ctxPeriodo();
  const l = f.escalasPeriodo({ admissao: '2026-10-20' }, '2026-09-26', '2026-10-25');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(l.map(x => [x.nome, x.de, x.ate]))), [['ANTIGA', '2026-10-20', '2026-10-20'], ['ATUAL', '2026-10-21', '2026-10-25']]);
});

test('escala da folha termina no desligamento', () => {
  const f = ctxPeriodo();
  const l = f.escalasPeriodo({ desligamento: '2026-10-10' }, '2026-09-26', '2026-10-25');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(l.map(x => [x.nome, x.de, x.ate]))), [['ANTIGA', '2026-09-26', '2026-10-10']]);
});

test('admitida depois do período: escala aparece como "—"', () => {
  const f = ctxPeriodo();
  assert.strictEqual(f.escalasTexto({ admissao: '2026-11-01' }, '2026-09-26', '2026-10-25'), '—');
});

// 12x36: os plantões saem das batidas (dia sim, dia não), mesmo com o ciclo sem data ou nos dias pares/ímpares
function ctx1236(batidas) {
  const marcacoes = {}; batidas.forEach((ts, k) => { marcacoes['m' + k] = { uid: 2, ts }; });
  const c = { S: { marcacoes }, igNaData: g => g, ajusteDe: () => null, Date,
    turnosList: () => [{ no: 2, texto: '07:00-19:00', dias: {} }, { no: 5, texto: '19:00-07:00', dias: {} }] };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', '// diz se o integrante trabalha', '// escala que valia antes'), 'this.f={escalaDia,inicio1236};'].join('\n'), c);
  return c.f;
}
const diasDe = (de, ate) => { const l = []; for (let d = new Date(de + 'T12:00:00'); d <= new Date(ate + 'T12:00:00'); d.setDate(d.getDate() + 1)) l.push(d.toISOString().slice(0, 10)); return l; };
// plantões de 27/10 a 24/11, dia sim, dia não (passa pelo dia 31), com uma falta em 06/11
const plantoes = diasDe('2026-10-27', '2026-11-24').filter((d, k) => k % 2 === 0 && d !== '2026-11-06');
const diurno = plantoes.flatMap(d => [d + 'T06:58:00', d + 'T19:05:00']);

test('12x36 sem data no ciclo: folga nos dias sem plantão, não 9h todo dia', () => {
  const f = ctx1236(diurno), ig = { id: 'v', uid: 2, turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1, cicloInicio: '' };
  diasDe('2026-10-27', '2026-11-25').forEach((d, k) => assert.strictEqual(f.escalaDia(ig, d).on, k % 2 === 0, d));
  assert.strictEqual(f.escalaDia(ig, '2026-11-06').on, true, 'falta continua sendo dia de plantão');
  assert.strictEqual(f.inicio1236(ig), '2026-11-24');
});

test('12x36 em dias ímpares: depois do dia 31 segue as batidas', () => {
  const f = ctx1236(diurno), ig = { id: 'w', uid: 2, turno: 2, escalaModo: 'impar' };
  assert.strictEqual(f.escalaDia(ig, '2026-11-01').on, false);
  assert.strictEqual(f.escalaDia(ig, '2026-11-02').on, true);
  assert.strictEqual(f.escalaDia(ig, '2026-11-25').on, false);
});

test('12x36 noturno: a saída de manhã não marca o dia seguinte como plantão', () => {
  const f = ctx1236(plantoes.flatMap(d => [d + 'T18:55:00', diasDe(d, '2026-12-31')[1] + 'T07:02:00'])), ig = { id: 'n', uid: 2, turno: 5, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1 };
  assert.strictEqual(f.escalaDia(ig, '2026-11-02').on, true);
  assert.strictEqual(f.escalaDia(ig, '2026-11-03').on, false);
});

test('12x36 sem batidas: vale o ciclo do cadastro', () => {
  const f = ctx1236([]), ig = { id: 'x', uid: 2, turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1, cicloInicio: '2026-11-01' };
  assert.strictEqual(f.escalaDia(ig, '2026-11-01').on, true);
  assert.strictEqual(f.escalaDia(ig, '2026-11-02').on, false);
});

// aviso "escala errada" da 12x36 nas Pendências: compara as batidas com o CADASTRO (o ponto já segue as batidas)
function ctxAviso(batidas, esc) {
  const marcacoes = {}; batidas.forEach((ts, k) => { marcacoes['m' + k] = { uid: 2, ts }; });
  const c = { S: { marcacoes, config: esc ? { esc_2026: { itens: esc } } : {} }, Date, console,
    turnosList: () => [{ no: 2, nome: 'Diurno', texto: '07:00-19:00', dias: {} }] };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    linha('079-v39-escalas-folgas-no-mes.js', /const xfoTurno12=.*\n/), linha('009-turnos-integrantes.js', /const marcasOf=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', 'const escalaEx=', '// minutos por semana'),
    trecho('081-x-ponto-pendencias.js', 'function ppd1236(', '\nfunction ppdBotoes'), 'this.f={ppd1236};'].join('\n'), c);
  return c.f.ppd1236;
}
const D11 = { ini: '2026-10-26', fim: '2026-11-25' };
const diurnoAviso = plantoes.flatMap(d => [d + 'T06:58:00', d + 'T19:05:00']);

test('aviso 12x36: dias ímpares que se desencontram depois do dia 31 continuam avisando', () => {
  const e = ctxAviso(diurnoAviso)({ id: 'w', uid: 2, turno: 2, escalaModo: 'impar' }, 2, D11);
  assert.ok(e && e.errados >= 3, JSON.stringify(e));
  assert.strictEqual(e.inicio, '2026-10-27');
});

test('aviso 12x36: ciclo sem "data em que trabalhou" avisa, mesmo com turno sem "12x36" no nome', () => {
  const e = ctxAviso(diurnoAviso)({ id: 'v', uid: 2, turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1, cicloInicio: '' }, 2, D11);
  assert.ok(e && e.semData, JSON.stringify(e));
  assert.strictEqual(e.inicio, '2026-10-27');
});

test('aviso 12x36: ciclo com a data certa não avisa', () => {
  const e = ctxAviso(diurnoAviso)({ id: 'v', uid: 2, turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1, cicloInicio: '2026-10-27' }, 2, D11);
  assert.strictEqual(e, null);
});

// 12x36 com turno que não é de plantão: o previsto de cada plantão sai com as horas do turno (ex.: 9h)
function ctxTurno(turnos) {
  const c = { turnosList: () => turnos, esc: s => String(s) };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('009-turnos-integrantes.js', 'const WD_FULL', 'const integList'),
    trecho('004-ajustes-de-escala-por-dia.js', 'const periodsFor=', 'function dedupe('),
    linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', 'function aviso1236Turno(', '// trechos do período'), 'this.f={aviso1236Turno};'].join('\n'), c);
  return c.f.aviso1236Turno;
}
const t44 = { no: 2, nome: 'Diurno comercial', texto: '08:00-12:00, 13:00-18:00', dias: { 4: '08:00-12:00, 13:00-17:00' } };
const t12 = { no: 5, nome: 'Plantão', texto: '07:00-19:00', dias: {} };
const t11 = { no: 6, nome: 'Plantão com intervalo', texto: '07:00-13:00, 14:00-19:00', dias: {} };

test('aviso: 12x36 com turno de 9h/8h avisa e diz as horas', () => {
  const t = ctxTurno([t44])({ turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1 });
  assert.ok(t && /9h ou 8h/.test(t), t);
});

test('aviso: 12x36 com turno de 12h (ou 11h com intervalo) não avisa', () => {
  assert.strictEqual(ctxTurno([t12])({ turno: 5, escalaModo: 'impar' }), null);
  assert.strictEqual(ctxTurno([t11])({ turno: 6, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1 }), null);
});

test('aviso: escala semanal com turno de 9h não avisa (não é 12x36)', () => {
  assert.strictEqual(ctxTurno([t44])({ turno: 2, escalaModo: 'semana', dias: [0, 1, 2, 3, 4] }), null);
});

// folha impressa: cada escala do período em uma linha, com datas e horário do turno (ex.: três escalas no mesmo mês)
function ctxDetalhe() {
  const c = { brDate: s => s.split('-').reverse().join('/'),
    turnosList: () => [{ no: 1, texto: '08:00-12:00, 13:00-17:20', dias: { 5: '08:00-12:00' } }, { no: 2, texto: '07:00-19:00', dias: {} }, { no: 3, texto: '08:00-12:00, 13:00-16:48', dias: {} }] };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('009-turnos-integrantes.js', 'const WD_FULL', 'function shiftSummary'),
    trecho('009-turnos-integrantes.js', 'function shiftSummary', 'const integList'),
    linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', '// escala que valia antes', '// texto da escala para a folha'),
    trecho('004-ajustes-de-escala-por-dia.js', 'function escalasTexto(', '\nconst ROW_RE'), 'this.f={escalasDetalhe};'].join('\n'), c);
  return c.f;
}
const aline = { id: 'x', admissao: '2026-11-26', turno: 2, escalaModo: 'par', escalaHist: [
  { ate: '2026-12-06', turno: 1, escalaModo: 'semana', dias: [0, 1, 2, 3, 4, 5] },
  { ate: '2026-12-15', turno: 3, escalaModo: 'semana', dias: [0, 1, 2, 3, 4] }] };

test('folha impressa lista as três escalas do período, cada uma com datas e horário', () => {
  const l = JSON.parse(JSON.stringify(ctxDetalhe().escalasDetalhe(aline, '2026-11-26', '2026-12-25')));
  assert.deepStrictEqual(l.map(x => [x.de, x.ate]), [['2026-11-26', '2026-12-06'], ['2026-12-07', '2026-12-15'], ['2026-12-16', '2026-12-25']]);
  assert.match(l[0].texto, /^26\/11 a 06\/12: [^·(]+ · Seg a Sex 08:00 às 12:00 e 13:00 às 17:20; Sáb 08:00 às 12:00$/, 'dias seguidos viram "Seg a Sex" e sai a lista repetida entre parênteses');
  assert.match(l[1].texto, /^07\/12 a 15\/12: .*\(Seg, Ter, Qua, Qui, Sex\) · 08:00 às 12:00 e 13:00 às 16:48$/);
  assert.strictEqual(l[2].texto, '16/12 a 25/12: 12x36 · 07:00 às 19:00');
});

test('troca só do horário (mesma escala, outro turno) também vira linha nova', () => {
  const ig = { id: 'y', turno: 2, escalaModo: 'par', escalaHist: [{ ate: '2026-12-10', turno: 3, escalaModo: 'par' }] };
  const l = ctxDetalhe().escalasDetalhe(ig, '2026-11-26', '2026-12-25');
  assert.strictEqual(l.length, 2);
  assert.strictEqual(l[0].texto, '26/11 a 10/12: 12x36 · 08:00 às 12:00 e 13:00 às 16:48');
});

// limite da escala: 44h por semana até 15/12/2026; a partir de 16/12/2026, no máximo 42h (em qualquer tipo de escala)
function ctxLimite() {
  const c = { turnosList: () => [{ no: 1, texto: '08:00-12:00, 13:00-17:48', dias: {} }, { no: 2, texto: '07:00-19:00', dias: {} }, { no: 3, texto: '08:00-16:00', dias: {} }, { no: 4, texto: '08:00-12:00, 13:00-16:24', dias: {} }] };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('009-turnos-integrantes.js', 'const WD_FULL', 'const integList'),
    linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', 'const periodsFor', 'function dedupe('),
    trecho('004-ajustes-de-escala-por-dia.js', '// minutos por semana de uma escala', 'function escalaNome('), 'this.f={escalaLimiteMin,escalaMediaSemana,escalaAcimaLimite};'].join('\n'), c);
  return c.f;
}

test('limite semanal: 44h até 15/12/2026 e 42h a partir de 16/12/2026', () => {
  const f = ctxLimite();
  assert.strictEqual(f.escalaLimiteMin('2026-12-15'), 44 * 60);
  assert.strictEqual(f.escalaLimiteMin('2026-12-16'), 42 * 60);
  assert.strictEqual(f.escalaLimiteMin('2027-03-01'), 42 * 60);
});

test('44h (8h48 de seg a sex) passa até 15/12 e é recusada a partir de 16/12', () => {
  const f = ctxLimite(), g = { turno: 1, escalaModo: 'semana', dias: [0, 1, 2, 3, 4] };
  assert.strictEqual(f.escalaMediaSemana(g), 44 * 60);
  assert.strictEqual(f.escalaAcimaLimite(g, '2026-12-15'), null);
  assert.match(f.escalaAcimaLimite(g, '2026-12-16'), /44h por semana.*42h/);
});

test('42h (8h24 de seg a sex) e 12x36 de 12h estão dentro do limite novo', () => {
  const f = ctxLimite();
  assert.strictEqual(f.escalaAcimaLimite({ turno: 4, escalaModo: 'semana', dias: [0, 1, 2, 3, 4] }, '2026-12-20'), null);
  assert.strictEqual(f.escalaMediaSemana({ turno: 2, escalaModo: 'par' }), 42 * 60);
  assert.strictEqual(f.escalaAcimaLimite({ turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1 }, '2026-12-20'), null);
});

test('ciclo 6x1 de 8h (48h por semana) é recusado a partir de 16/12', () => {
  const f = ctxLimite(), g = { turno: 3, escalaModo: 'ciclo', cicloTrab: 6, cicloFolga: 1 };
  assert.strictEqual(f.escalaMediaSemana(g), 48 * 60);
  assert.ok(f.escalaAcimaLimite(g, '2026-12-16'));
  assert.strictEqual(f.escalaAcimaLimite({}, '2026-12-16'), null, 'sem turno (folga) não tem limite a conferir');
});

test('antes de 16/12/2026: fora da 12x36 o máximo é 44h; a 12x36 não entra nesse limite', () => {
  const c = { turnosList: () => [{ no: 1, texto: '08:00-12:00, 13:00-18:12', dias: {} }, { no: 2, texto: '07:00-20:00', dias: {} }] };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('009-turnos-integrantes.js', 'const WD_FULL', 'const integList'),
    linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', 'const periodsFor', 'function dedupe('),
    trecho('004-ajustes-de-escala-por-dia.js', '// minutos por semana de uma escala', 'function escalaNome('), 'this.f={escalaAcimaLimite};'].join('\n'), c);
  const semana46 = { turno: 1, escalaModo: 'semana', dias: [0, 1, 2, 3, 4] }; // 9h12 x 5 = 46h
  assert.match(c.f.escalaAcimaLimite(semana46, '2026-11-30'), /46h por semana e o máximo é 44h\./);
  const p13 = { turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1 }; // 12x36 com plantão de 13h = 45,5h em média
  assert.strictEqual(c.f.escalaAcimaLimite(p13, '2026-11-30'), null, '12x36 fica fora do limite de 44h');
  assert.ok(c.f.escalaAcimaLimite(p13, '2026-12-20'), 'a partir de 16/12 o limite de 42h vale para todos');
});

test('6x1 (6 dias de trabalho na semana) é recusada a partir de 16/12/2026, mesmo abaixo de 42h; antes não', () => {
  const c = { turnosList: () => [{ no: 1, texto: '08:00-14:00', dias: {} }, { no: 2, texto: '07:00-19:00', dias: {} }] };
  vm.createContext(c);
  vm.runInContext([ler('002-motor-de-ponto-mantido.js'), trecho('009-turnos-integrantes.js', 'const WD_FULL', 'const integList'),
    linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    trecho('004-ajustes-de-escala-por-dia.js', 'const periodsFor', 'function dedupe('),
    trecho('004-ajustes-de-escala-por-dia.js', '// minutos por semana de uma escala', 'function escalaNome('), 'this.f={escalaAcimaLimite};'].join('\n'), c);
  const seis = { turno: 1, escalaModo: 'semana', dias: [0, 1, 2, 3, 4, 5] }; // 6h x 6 = 36h
  assert.match(c.f.escalaAcimaLimite(seis, '2026-12-20'), /2 folgas/);
  assert.strictEqual(c.f.escalaAcimaLimite(seis, '2026-12-10'), null);
  assert.match(c.f.escalaAcimaLimite({ turno: 1, escalaModo: 'ciclo', cicloTrab: 6, cicloFolga: 1 }, '2026-12-20'), /2 folgas/);
  assert.strictEqual(c.f.escalaAcimaLimite({ turno: 2, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1 }, '2026-12-20'), null, '12x36 continua');
  assert.strictEqual(c.f.escalaAcimaLimite({ turno: 1, escalaModo: 'semana', dias: [0, 1, 2, 3, 4] }, '2026-12-20'), null);
});
