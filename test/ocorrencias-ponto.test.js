'use strict';
/* Lançamentos do ponto "Abateu no banco de horas" e "Dobrou horário", e plantão que vira a noite (rode com: npm test)
   - abateu no banco: a falta deixa de ser falta e sai das pendências, mas as horas do dia saem do banco
   - dobrou horário: o dia trabalhado fora da escala sai das pendências e as horas continuam indo para o banco */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const ler = f => fs.readFileSync(path.join(__dirname, '../src/app', f), 'utf8').replace(/\r\n/g, '\n'); // alguns arquivos têm quebra de linha do Windows
const trecho = (f, ini, fim) => { const s = ler(f), a = s.indexOf(ini), b = s.indexOf(fim, a); assert.ok(a >= 0 && b > a, 'trecho não encontrado em ' + f); return s.slice(a, b); };
const linha = (f, re) => { const m = ler(f).match(re); assert.ok(m, 'trecho não encontrado em ' + f); return m[0]; };

// cálculo do ponto (010) com o motor (002, 003, 004), os tipos de ocorrência (005) e os turnos (009); dados inventados
function calcula(S, ini, fim) {
  const ctx = { S, console, hojeIso: () => '2026-12-31', go() {} };
  vm.createContext(ctx);
  vm.runInContext([
    ler('002-motor-de-ponto-mantido.js'),
    ler('003-calendario-de-feriados.js'),
    ler('004-ajustes-de-escala-por-dia.js'),
    linha('005-utilidades.js', /const OC=.*\n/),
    linha('005-utilidades.js', /const OC_FALTA=.*\n/),
    trecho('009-turnos-integrantes.js', 'const WD_FULL', 'function shiftSummary'),
    ler('009-turnos-integrantes.js').slice(ler('009-turnos-integrantes.js').indexOf('const integList')),
    linha('013-prontuario.js', /const cadRelogio=.*\n/),
    linha('020-rotina-tarefas-documentos-com-validade.js', /const eh1236=.*\n/),
    'const cfgG=()=>S.config.geral||{};const turnosList=()=>cfgG().turnos;',
    linha('087-planilha-do-ponto-edicao-em.js', /function prevManual.*\n/),
    trecho('087-planilha-do-ponto-edicao-em.js', 'function aplicaPrevManual(', '\nFLAG_LABEL'),
    trecho('010-ponto.js', 'const POINT=', '/* ponto do período'),
    linha('010-ponto.js', /const foraDoContrato=.*\n/),
    trecho('010-ponto.js', 'function calcular(', '\nconst CLR'),
    `POINT.start=${JSON.stringify(ini)};POINT.end=${JSON.stringify(fim)};calcular(false);this.R=POINT.result;this.err=POINT.err;`
  ].join('\n'), ctx);
  assert.ok(ctx.R, 'cálculo falhou: ' + ctx.err);
  return ctx.R.users[0];
}
const turno = { no: 1, nome: 'Manhã', texto: '08:00-12:00' };
const ana = { id: 'ana', uid: 7, nome: 'Ana', nomeCompleto: 'Ana Teste', turno: '1', escalaModo: 'semana', dias: [0, 1, 2, 3, 4], admissao: '2026-01-05', situacao: 'Ativo' };
const marca = (id, ts) => ({ id, uid: 7, ts });
// uma batida antiga qualquer: sem nenhuma batida o cálculo pede o arquivo do relógio
const antiga = { m0: marca('m0', '2026-10-01T08:00:00') };
const base = (marcacoes, ocorr) => ({ integrantes: { ana }, marcacoes: { ...antiga, ...marcacoes }, ocorr, config: { geral: { turnos: [turno] } } });

test('falta sem lançamento: conta como falta, fica pendente e tira 4h do banco', () => {
  const u = calcula(base({}, {}), '2026-11-09', '2026-11-09'); // segunda, sem batida
  assert.strictEqual(u.t.faltas, 1);
  assert.strictEqual(u.pendencies.length, 1);
  assert.strictEqual(u.t.saldo, -240);
});

test('abateu no banco de horas: deixa de ser falta e de ser pendência, mas as 4h saem do banco', () => {
  const ocorr = { o1: { id: 'o1', uid: 'ana', tipo: 'banco_horas', de: '2026-11-09', ate: '2026-11-09', texto: '' } };
  const u = calcula(base({}, ocorr), '2026-11-09', '2026-11-09');
  assert.strictEqual(u.t.faltas, 0);
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(u.t.saldo, -240);
  assert.strictEqual(u.rows[0].oc.tipo, 'banco_horas');
  assert.strictEqual(u.rows[0].status, 'compensada'); // não vira "justificada": a falta foi paga com o banco
  assert.strictEqual(u.t.justificadas, 0);
});

test('dobrou horário em dia de folga: sai das pendências e as 5h entram no banco', () => {
  const m = { m1: marca('m1', '2026-11-07T07:00:00'), m2: marca('m2', '2026-11-07T12:00:00') }; // sábado, folga
  const sem = calcula(base(m, {}), '2026-11-07', '2026-11-07');
  assert.strictEqual(sem.pendencies.map(p => p.kind).join(), 'marcacao_sem_escala');
  const ocorr = { o2: { id: 'o2', uid: 'ana', tipo: 'dobra', de: '2026-11-07', ate: '2026-11-07', texto: 'cobriu plantão' } };
  const u = calcula(base(m, ocorr), '2026-11-07', '2026-11-07');
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(u.t.saldo, 300);
});

test('dobrou horário não esconde batida faltando no mesmo dia', () => {
  const m = { m1: marca('m1', '2026-11-07T07:00:00'), m2: marca('m2', '2026-11-07T12:00:00'), m3: marca('m3', '2026-11-07T13:00:00') };
  const ocorr = { o2: { id: 'o2', uid: 'ana', tipo: 'dobra', de: '2026-11-07', ate: '2026-11-07', texto: '' } };
  const u = calcula(base(m, ocorr), '2026-11-07', '2026-11-07');
  assert.strictEqual(u.pendencies.map(p => p.kind).join(), 'falta_saida');
});

/* plantão fora da escala que vira a noite com intervalo depois da meia-noite: tudo é um plantão só */
test('plantão em dia de folga que passa da meia-noite com intervalo na madrugada conta inteiro no dia em que começou', () => {
  // sábado 07/11 (folga): 07:05–12:09, 13:00–01:00 (+1), 02:00–05:35 (+1) = 5h04 + 12h00 + 3h35 = 20h39
  const m = { a: marca('a', '2026-11-07T07:05:00'), b: marca('b', '2026-11-07T12:09:00'), c: marca('c', '2026-11-07T13:00:00'),
    d: marca('d', '2026-11-08T01:00:00'), e: marca('e', '2026-11-08T02:00:00'), f: marca('f', '2026-11-08T05:35:00') };
  const u = calcula(base(m, {}), '2026-11-07', '2026-11-08');
  const sab = u.rows.find(r => r.day === '2026-11-07'), dom = u.rows.find(r => r.day === '2026-11-08');
  assert.strictEqual(sab.workedMin, 1239);
  assert.strictEqual(dom ? dom.workedMin : 0, 0); // a madrugada não vira outro dia trabalhado
  assert.strictEqual(u.t.saldo, 1239);
  assert.strictEqual(u.pendencies.map(p => p.day + ' ' + p.kind).join(), '2026-11-07 marcacao_sem_escala');
});

test('plantão noturno simples fora da escala continua igual (19:00–07:00)', () => {
  const m = { a: marca('a', '2026-11-07T19:00:00'), b: marca('b', '2026-11-08T07:00:00') };
  const u = calcula(base(m, {}), '2026-11-07', '2026-11-08');
  assert.strictEqual(u.rows.find(r => r.day === '2026-11-07').workedMin, 720);
  assert.strictEqual(u.rows.filter(r => r.day === '2026-11-08' && r.workedMin).length, 0);
});

test('batida de manhã no dia seguinte, longe do fim do plantão, não é puxada para a véspera', () => {
  // sábado 19:00–01:00 (+1); domingo 09:00–13:00 é outro trabalho (8h de diferença)
  const m = { a: marca('a', '2026-11-07T19:00:00'), b: marca('b', '2026-11-08T01:00:00'), c: marca('c', '2026-11-08T09:00:00'), d: marca('d', '2026-11-08T13:00:00') };
  const u = calcula(base(m, {}), '2026-11-07', '2026-11-08');
  assert.strictEqual(u.rows.find(r => r.day === '2026-11-07').workedMin, 360);
  assert.strictEqual(u.rows.find(r => r.day === '2026-11-08').workedMin, 240);
});

test('admissão gravada como dd/mm/aaaa também vale: dia antes da admissão não vira falta nem pendência', () => {
  const S = { integrantes: { ana: { ...ana, admissao: '10/11/2026' } }, marcacoes: { ...antiga }, ocorr: {}, config: { geral: { turnos: [turno] } } };
  const u = calcula(S, '2026-11-09', '2026-11-11'); // segunda a quarta, sem batida; admitida na terça
  assert.ok(u, 'a integrante precisa aparecer no período');
  assert.deepStrictEqual([...u.rows.map(r => r.day)], ['2026-11-10', '2026-11-11']);
  assert.ok(!u.pendencies.some(p => p.day === '2026-11-09'));
});

test('sem data de admissão: conta só a partir da primeira batida da pessoa (antes não há falta nem pendência)', () => {
  const semAdm = { ...ana, admissao: '' };
  const m = { x0: { id: 'x0', uid: 8, ts: '2026-10-01T08:00:00' }, a: marca('a', '2026-11-11T08:00:00'), b: marca('b', '2026-11-11T12:00:00') };
  const S = { integrantes: { ana: semAdm }, marcacoes: m, ocorr: {}, config: { geral: { turnos: [turno] } } };
  const u = calcula(S, '2026-11-09', '2026-11-11'); // primeira batida da Ana em 11/11
  assert.deepStrictEqual([...u.rows.map(r => r.day)], ['2026-11-11']);
  assert.strictEqual(u.t.faltas, 0);
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(u.admInferida, '2026-11-11');
});

test('sem data de admissão e sem nenhuma batida: aparece, mas sem dias, falta nem pendência', () => {
  const S = { integrantes: { ana: { ...ana, admissao: '' } }, marcacoes: { x0: { id: 'x0', uid: 8, ts: '2026-10-01T08:00:00' } }, ocorr: {}, config: { geral: { turnos: [turno] } } };
  const u = calcula(S, '2026-11-09', '2026-11-11');
  assert.strictEqual(u.uid, 7);
  assert.strictEqual(u.rows.length, 0);
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(u.t.saldo, 0);
});

test('feriado trabalhado: escala 5x2/6x1 tem adicional; escala 12x36 não recebe nada a mais', () => {
  const m = { a: marca('a', '2026-11-20T08:00:00'), b: marca('b', '2026-11-20T12:00:00') }; // 20/11, Consciência Negra
  const semana = calcula(base(m, {}), '2026-11-20', '2026-11-20').rows[0];
  assert.ok(semana.flags.includes('trabalhou_feriado'));
  assert.strictEqual(semana.feriadoMin, 240);
  const S = base(m, {}); S.integrantes = { ana: { ...ana, escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1, cicloInicio: '2026-11-20' } };
  const r = calcula(S, '2026-11-20', '2026-11-20').rows[0];
  assert.ok(!r.flags.includes('trabalhou_feriado'));
  assert.ok(r.flags.includes('feriado_1236'));
  assert.strictEqual(r.feriadoMin, 0);
  assert.strictEqual(r.workedMin, semana.workedMin); // as horas continuam iguais no banco
});

test('todos os dias do período aparecem: sábado e domingo sem escala entram como folga, sem mudar os totais', () => {
  const u = calcula(base({}, {}), '2026-11-13', '2026-11-16'); // sexta a segunda, sem batida
  assert.deepStrictEqual([...u.rows.map(r => r.day + ' ' + r.status)], ['2026-11-13 falta', '2026-11-14 folga', '2026-11-15 folga', '2026-11-16 falta']);
  assert.strictEqual(u.t.faltas, 2);
  assert.strictEqual(u.t.saldo, -480);
  assert.strictEqual(u.t.expected, 480);
});

// previsto digitado à mão na planilha do ponto: as pendências seguem o dia como ficou, não o cálculo da escala
const prev = dias => ({ prevm_ana: { dias } });
const comPrev = (marcacoes, ocorr, dias) => ({ ...base(marcacoes, ocorr), config: { geral: { turnos: [turno] }, ...prev(dias) } });

test('previsto 0 num dia de escala sem batida: vira folga, sem falta nem pendência', () => {
  const u = calcula(comPrev({}, {}, { '2026-11-09': 0 }), '2026-11-09', '2026-11-09'); // segunda
  assert.strictEqual(u.rows[0].status, 'folga');
  assert.strictEqual(u.t.faltas, 0);
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(u.t.saldo, 0);
});

test('previsto lançado num dia fora da escala em que a pessoa trabalhou: sai a pendência de "marcação sem escala"', () => {
  const m = { m1: marca('m1', '2026-11-07T07:00:00'), m2: marca('m2', '2026-11-07T11:00:00') }; // sábado
  const u = calcula(comPrev(m, {}, { '2026-11-07': 240 }), '2026-11-07', '2026-11-07');
  assert.strictEqual(u.rows[0].status, 'ok');
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(u.t.saldo, 0);
});

test('previsto lançado num dia sem escala e sem batida: é falta e aparece nas pendências', () => {
  const u = calcula(comPrev({}, {}, { '2026-11-08': 240 }), '2026-11-08', '2026-11-08'); // domingo
  assert.strictEqual(u.t.faltas, 1);
  assert.strictEqual(u.pendencies.map(p => p.day + ' ' + p.kind).join(), '2026-11-08 falta');
});

test('previsto lançado num dia sem escala e sem batida, com atestado: sem falta e sem pendência', () => {
  const ocorr = { o1: { id: 'o1', uid: 'ana', tipo: 'atestado', de: '2026-11-08', ate: '2026-11-08', texto: '' } };
  const u = calcula(comPrev({}, ocorr, { '2026-11-08': 240 }), '2026-11-08', '2026-11-08');
  assert.strictEqual(u.t.faltas, 0);
  assert.strictEqual(u.pendencies.length, 0);
});

// plantão noturno num dia escalado de dia (troca): entrada 19:00, intervalo 01:00–02:00 e saída 07:00 do dia seguinte
const diurno12 = { no: 1, nome: 'Diurno', texto: '07:00-19:00' };
const noturnoTrocado = { n1: marca('n1', '2026-11-13T19:00:00'), n2: marca('n2', '2026-11-14T01:00:00'), n3: marca('n3', '2026-11-14T02:00:00'), n4: marca('n4', '2026-11-14T07:00:00') };
const baseDiurno = (marcacoes, extraCfg) => ({ integrantes: { ana }, marcacoes: { ...antiga, ...marcacoes }, ocorr: {}, config: { geral: { turnos: [diurno12] }, ...(extraCfg || {}) } });

test('plantão noturno que começa num dia de escala diurna: conta inteiro no dia em que começou', () => {
  const u = calcula(baseDiurno(noturnoTrocado), '2026-11-13', '2026-11-14'); // sexta escalada, sábado folga
  const sex = u.rows.find(r => r.day === '2026-11-13'), sab = u.rows.find(r => r.day === '2026-11-14');
  assert.strictEqual(sex.status, 'ok');
  assert.strictEqual(sex.workedMin, 11 * 60); // 19:00–01:00 e 02:00–07:00
  assert.strictEqual(sab.workedMin, 0);
  assert.strictEqual(u.pendencies.length, 0);
  assert.strictEqual(sex.late, 0); // não é "atraso de 12h": foi um plantão trocado
});

test('plantão noturno trocado com previsto de 11h lançado à mão: saldo zero', () => {
  const u = calcula(baseDiurno(noturnoTrocado, { prevm_ana: { dias: { '2026-11-13': 660 } } }), '2026-11-13', '2026-11-14');
  assert.strictEqual(u.rows.find(r => r.day === '2026-11-13').saldo, 0);
  assert.strictEqual(u.t.saldo, 0);
});

// 12x36: feriado é plantão normal (o feriado já está incluso na escala). Faltar no plantão do feriado é falta.
const bel = { id: 'bel', uid: 8, nome: 'Bel', nomeCompleto: 'Bel Teste', turno: '1', escalaModo: 'ciclo', cicloTrab: 1, cicloFolga: 1, cicloInicio: '2026-11-15', admissao: '2026-01-05', situacao: 'Ativo' };
const base1236 = marcacoes => ({ integrantes: { bel }, marcacoes: { ...antiga, ...marcacoes }, ocorr: {}, config: { geral: { turnos: [diurno12] } } });

test('12x36: plantão em feriado sem batida é falta (não some como "feriado")', () => {
  const u = calcula(base1236({}), '2026-11-15', '2026-11-15'); // 15/11, Proclamação da República, dia de plantão
  assert.strictEqual(u.rows[0].status, 'falta');
  assert.strictEqual(u.t.faltas, 1);
  assert.strictEqual(u.pendencies.map(p => p.kind).join(), 'falta');
});

test('escala semanal: feriado sem batida continua sendo feriado (sem falta)', () => {
  const u = calcula(baseDiurno({}), '2026-11-02', '2026-11-02'); // 02/11, Finados, segunda
  assert.strictEqual(u.rows[0].status, 'feriado');
  assert.strictEqual(u.t.faltas, 0);
});
