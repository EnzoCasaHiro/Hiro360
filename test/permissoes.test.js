'use strict';
/* Testes das permissões do servidor (rode com: npm test) */
const test = require('node:test');
const assert = require('node:assert');
const perm = require('../lib/permissoes');

const dbFalso = dados => ({ get: async p => dados[p] ?? null });
const ctx = async (dados, u) => perm.contexto(dbFalso(dados), u);
const ana = { id: 'u_ana', admin: 0 }, adm = { id: 'u_adm', admin: 1 };

test('sem perfil liberado não lê nem grava dados', async () => {
  const c = await ctx({}, ana);
  assert.equal(perm.podeLer(c, 'integrantes/x', {}), false);
  assert.equal(perm.podeLer(c, 'config/fin_2026', {}), false);
  assert.equal(perm.podeGravar(c, 'config/geral'), false);
  assert.equal(perm.podeGravar(c, 'pedidos/u_ana'), true);
  assert.equal(perm.podeGravar(c, 'pedidos/u_outro'), false);
  assert.equal(perm.temPerfil(c), false);
});

test('suspenso é igual a sem perfil', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'direcao', ativo: false } }, ana);
  assert.equal(perm.podeLer(c, 'integrantes/x', {}), false);
});

test('ninguém além da administração muda permissões', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'direcao', ativo: true } }, ana);
  assert.equal(perm.podeGravar(c, 'acessos/u_ana'), false);
  assert.equal(perm.podeGravar(c, 'perfis/matriz'), false);
  assert.equal(perm.podeLer(c, 'acessos/u_outro', {}), false);
});

test('enfermagem: sem financeiro, sem CPF e sem salário', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  assert.equal(perm.podeLer(c, 'config/fin_2026', {}), false);
  assert.equal(perm.podeLer(c, 'config/residentes', {}), true);
  assert.equal(perm.podeGravar(c, 'config/residentes'), true);
  assert.equal(perm.podeGravar(c, 'integrantes/x'), false);
  const f = perm.filtra(c, 'integrantes/x', { nome: 'A', cpf: '1', salario: 9, dependentes: [{ cpf: '2' }] });
  assert.deepEqual(f, { nome: 'A' });
  assert.equal(perm.filtra(c, 'hist/h', { col: 'integrantes', antes: '{"cpf":"1"}' }).antes, '');
  assert.equal(perm.podeLer(c, 'hist/h', { col: 'config', rid: 'fin_2026' }), false);
});

test('quem grava a ficha sem ver dados pessoais não apaga esses campos', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'rh2', ativo: true }, 'perfis/matriz': { custom: { rh2: { mods: { pront: 2 }, pii: 0, salario: 0 } } } }, ana);
  const novo = perm.preserva(c, 'integrantes/x', { nome: 'B', cpf: 'forjado' }, { nome: 'A', cpf: '123', salario: 5 });
  assert.deepEqual(novo, { nome: 'B', cpf: '123', salario: 5 });
});

test('quem grava um dado também consegue lê-lo (para não sobrescrever o ano inteiro)', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'est', ativo: true } }, ana);
  assert.equal(perm.podeGravar(c, 'config/fin_2026'), true);
  assert.equal(perm.podeLer(c, 'config/fin_2026', {}), true);
});

test('histórico e registro de auditoria não podem ser apagados por quem não é administração', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'direcao', ativo: true } }, ana);
  assert.equal(perm.podeGravar(c, 'hist/h1', true), false);
  assert.equal(perm.podeGravar(c, 'auditoria/u_ana/m/202611', true), false);
  assert.equal(perm.podeGravar(c, 'auditoria/u_ana/m/202611'), true);
});

test('administração vê tudo', async () => {
  const c = await ctx({}, adm);
  assert.equal(perm.podeLer(c, 'config/fin_2026', {}), true);
  assert.equal(perm.filtra(c, 'integrantes/x', { cpf: '1' }).cpf, '1');
});

test('documentos escaneados dos integrantes exigem permissão de dados pessoais', async () => {
  const lei = await ctx({ 'acessos/u_ana': { perfil: 'leitura', ativo: true } }, ana);
  const dp = await ctx({ 'acessos/u_ana': { perfil: 'dp', ativo: true } }, ana);
  const doc = { uid: 'ig1', cat: 'Documentos pessoais', assetId: 'a1' };
  assert.equal(perm.podeLer(lei, 'docs/d1', doc), false);
  assert.equal(perm.podeLer(lei, 'hist/h1', { col: 'docs', rid: 'd1' }), false);
  assert.equal(perm.podeLer(dp, 'docs/d1', doc), true);
  assert.equal(perm.podeGravar(dp, 'docs/d1'), true);
});

test('configurações das telas novas têm dona: prescrições, reajustes e ponto fechados para o estoque', async () => {
  const est = await ctx({ 'acessos/u_ana': { perfil: 'est', ativo: true } }, ana);
  const enf = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  const fin = await ctx({ 'acessos/u_ana': { perfil: 'fin', ativo: true } }, ana);
  assert.equal(perm.podeLer(est, 'config/x_m_pres', {}), false);
  assert.equal(perm.podeLer(est, 'config/x_m_contador', {}), false);
  assert.equal(perm.podeGravar(est, 'config/x_m_ponto'), false);
  assert.equal(perm.podeLer(est, 'config/x_foto_r1', {}), false);
  assert.equal(perm.podeLer(enf, 'config/x_m_pres', {}), true);
  assert.equal(perm.podeGravar(enf, 'config/x_m_pres'), true);
  assert.equal(perm.podeLer(fin, 'config/x_m_ponto', {}), true); // folha do contador
  assert.equal(perm.podeGravar(fin, 'config/x_m_ponto'), false);
  assert.equal(perm.podeGravar(enf, 'config/x_m_acesso'), false);
  assert.equal(perm.podeLer(enf, 'config/x_m_acesso', {}), true);
  assert.equal(perm.podeGravar(enf, 'config/x_m_telainventada'), false);
  assert.equal(perm.podeGravar(est, 'config/x_m_home'), true); // sugestões e preferências de cada um
});

test('CPF do termo de confidencialidade só para quem vê dados pessoais', async () => {
  const enf = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  const f = perm.filtra(enf, 'config/x_m_acesso', { confid: [{ nome: 'A', doc: '123' }] });
  assert.deepEqual(f.confid, [{ nome: 'A' }]);
});

test('coleção desconhecida: só a administração cria', async () => {
  const dp = await ctx({ 'acessos/u_ana': { perfil: 'dp', ativo: true } }, ana);
  assert.equal(perm.podeGravar(dp, 'qualquer/x'), false);
  assert.equal(perm.podeGravar(await ctx({}, adm), 'qualquer/x'), true);
});

test('histórico: só registro novo, de algo que a pessoa pode alterar', async () => {
  const dp = await ctx({ 'acessos/u_ana': { perfil: 'dp', ativo: true } }, ana);
  assert.equal(perm.podeGravarHist(dp, { col: 'marcacoes', rid: 'm1', op: 'edit' }, null), true);
  assert.equal(perm.podeGravarHist(dp, { col: 'marcacoes', rid: 'm1', op: 'edit' }, { col: 'marcacoes' }), false);
  assert.equal(perm.podeGravarHist(dp, { col: 'config', rid: 'fin_2026', op: 'edit' }, null), false);
  assert.equal(perm.podeGravarHist(dp, { col: 'hist', rid: 'x' }, null), false);
});

test('endereço, telefone, e-mail, contato de emergência e estado civil são dados pessoais', async () => {
  const est = await ctx({ 'acessos/u_ana': { perfil: 'est', ativo: true } }, ana);
  const dado = { nomeCompleto: 'X', endereco: 'Rua A', cep: '1', cidade: 'C', telefone: '1', email: 'e', emergNome: 'N', emergTel: '2', estadoCivil: 'solteiro', cargo: 'Cozinha' };
  const f = perm.filtra(est, 'integrantes/i1', dado);
  for (const k of ['endereco', 'cep', 'cidade', 'telefone', 'email', 'emergNome', 'emergTel', 'estadoCivil']) assert.equal(f[k], undefined, k);
  assert.equal(f.cargo, 'Cozinha');
  const antigo = { endereco: 'Antigo', telefone: '9' };
  const salvo = perm.preserva(est, 'integrantes/i1', { nomeCompleto: 'X', endereco: 'Novo' }, antigo);
  assert.equal(salvo.endereco, 'Antigo'); // quem não vê não apaga nem troca
});

test('folha de ponto enviada (config/pfolha_): grava quem edita o ponto; contador e gestão de pessoas leem', async () => {
  const mat = { custom: { pto: { mods: { ponto: 2 } }, cont: { mods: { contador: 1 } }, fin: { mods: { fin: 2 } } } };
  const c = async p => ctx({ 'acessos/u_ana': { perfil: p, ativo: true }, 'perfis/matriz': mat }, ana);
  assert.equal(perm.podeGravar(await c('pto'), 'config/pfolha_2026-11'), true);
  assert.equal(perm.podeLer(await c('cont'), 'config/pfolha_2026-11', {}), true);
  assert.equal(perm.podeGravar(await c('cont'), 'config/pfolha_2026-11'), false);
  assert.equal(perm.podeLer(await c('fin'), 'config/pfolha_2026-11', {}), false);
});

test('mês fechado (config/fech_): só gestão de pessoas grava; ponto e contador leem o saldo guardado; financeiro não', async () => {
  const mat = { custom: { pto: { mods: { ponto: 2 } }, cont: { mods: { contador: 1 } }, gp: { mods: { gp: 2 } }, fin: { mods: { fin: 2 } } } };
  const c = async p => ctx({ 'acessos/u_ana': { perfil: p, ativo: true }, 'perfis/matriz': mat }, ana);
  assert.equal(perm.podeGravar(await c('gp'), 'config/fech_202611'), true);
  assert.equal(perm.podeGravar(await c('pto'), 'config/fech_202611'), false);
  assert.equal(perm.podeLer(await c('pto'), 'config/fech_202611', {}), true);
  assert.equal(perm.podeLer(await c('cont'), 'config/fech_202611', {}), true);
  assert.equal(perm.podeLer(await c('fin'), 'config/fech_202611', {}), false);
});

test('cuidador(a): consulta residentes e prontuário e registra o plantão, sem editar cadastros', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }, ana);
  assert.equal(perm.temPerfil(c), true);
  assert.equal(c.perfil.mods.res, 1); // ficha do residente só em consulta
  assert.equal(c.perfil.mods.pres, 1); // prontuário só em consulta
  assert.equal(c.perfil.mods.cuid, 2); // registra medicação, evolução, sinais vitais e rotina
  assert.equal(c.perfil.pii, 0);
  assert.equal(perm.podeLer(c, 'config/residentes', {}), true);
  assert.equal(perm.podeGravar(c, 'medreg/x'), true);
  assert.equal(perm.podeGravar(c, 'config/evo_2026'), true);
  assert.equal(perm.podeGravar(c, 'config/x_m_pres'), true);
  assert.equal(perm.podeLer(c, 'config/fin_2026', {}), false);
  assert.equal(perm.podeGravar(c, 'integrantes/x'), false);
  assert.equal(perm.podeGravar(c, 'config/x_m_admres'), false);
});

test('cuidador(a) no servidor: não apaga, só acrescenta registros e no cadastro só mexe no estoque do remédio', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }, ana);
  const enf = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  for (const p of ['config/residentes', 'config/evo_2026', 'config/x_m_pres', 'config/x_m_res', 'config/x_foto_r1']) {
    assert.equal(perm.podeGravar(c, p, true), false, 'apagar ' + p);
    assert.equal(perm.podeGravar(enf, p, true), true, 'enfermagem continua podendo ' + p);
  }
  assert.equal(perm.podeGravar(c, 'config/x_m_res'), false); // contatos, SUS e religião do residente
  assert.equal(perm.podeGravar(c, 'config/x_foto_r1'), false); // foto que identifica o residente
  // evolução: o novo entra, o antigo não muda nem some
  const evoAnt = { itens: [{ id: 'e1', texto: 'original' }, { id: 'e2', texto: 'outro' }] };
  const evoNovo = { itens: [{ id: 'e1', texto: 'ALTERADO' }, { id: 'e3', texto: 'novo' }] };
  assert.deepEqual(perm.preserva(c, 'config/evo_2026', evoNovo, evoAnt).itens, [{ id: 'e1', texto: 'original' }, { id: 'e2', texto: 'outro' }, { id: 'e3', texto: 'novo' }]);
  // prontuário: sinais vitais novos entram; receitas e fichas não mudam
  const presAnt = { vitais: [{ id: 'v1', pa: '12x8' }], receitas: [{ id: 'r1', med: 'A' }], dieta: { r1: { cons: 'Pastosa' } } };
  const presNovo = { vitais: [{ id: 'v2', pa: '13x8' }], receitas: [], dieta: { r1: { cons: 'Normal' } } };
  const p = perm.preserva(c, 'config/x_m_pres', presNovo, presAnt);
  assert.deepEqual(p.vitais.map(x => x.id), ['v1', 'v2']);
  assert.deepEqual(p.receitas, [{ id: 'r1', med: 'A' }]);
  assert.deepEqual(p.dieta, { r1: { cons: 'Pastosa' } });
  // cadastro: só o estoque dos remédios que já existem
  const resAnt = { itens: [{ id: 'r1', nome: 'Maria', alergias: 'dipirona', meds: [{ id: 'm1', nome: 'X', dose: '1', estoque: 10 }] }] };
  const resNovo = { itens: [{ id: 'r1', nome: 'Outro nome', alergias: '', meds: [{ id: 'm1', nome: 'X', dose: '9', estoque: 9 }, { id: 'm2', nome: 'Y' }] }, { id: 'r2', nome: 'Novo' }] };
  assert.deepEqual(perm.preserva(c, 'config/residentes', resNovo, resAnt).itens, [{ id: 'r1', nome: 'Maria', alergias: 'dipirona', meds: [{ id: 'm1', nome: 'X', dose: '1', estoque: 9 }] }]);
  // quem edita o prontuário (enfermagem) continua gravando normalmente
  assert.deepEqual(perm.preserva(enf, 'config/evo_2026', evoNovo, evoAnt), evoNovo);
});

test('cuidador(a): estoque só muda de 1 em 1 e só nas listas do plantão; ids repetidos não entram', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }, ana);
  const ant = { itens: [{ id: 'r1', meds: [{ id: 'a', estoque: 10 }, { id: 'b', estoque: 30 }, { id: 'c', estoque: 5 }] }] };
  const novo = { itens: [{ id: 'r1', meds: [{ id: 'a', estoque: 9 }, { id: 'b', estoque: 0 }, { id: 'c', estoque: '<b>x</b>' }] }] };
  assert.deepEqual(perm.preserva(c, 'config/residentes', novo, ant).itens[0].meds.map(m => m.estoque), [9, 30, 5]);
  const p = perm.preserva(c, 'config/x_m_pres', { vitais: [{ id: 'v1' }, { id: 'v1' }, { id: 7 }], receitas: [{ id: 'r9' }], nova: [{ id: 'z' }] }, { vitais: [] });
  assert.deepEqual(p.vitais, [{ id: 'v1' }]);
  assert.equal(p.receitas, undefined);
  assert.equal(p.nova, undefined);
  assert.deepEqual(perm.preserva(c, 'config/evo_2026', { itens: [{ id: 'e1' }], outra: [{ id: 'q' }] }, null), { itens: [{ id: 'e1' }] });
});

test('passagem de plantão (plantao): cuidador(a) escreve recado novo, mas não altera nem apaga; enfermagem pode', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }, ana);
  const enf = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  const fin = await ctx({ 'acessos/u_ana': { perfil: 'fin', ativo: true } }, ana);
  assert.equal(perm.podeGravar(c, 'plantao/p1'), true);
  assert.equal(perm.podeLer(c, 'plantao/p1', {}), true);
  assert.equal(perm.podeGravar(c, 'plantao/p1', true), false, 'cuidador(a) não apaga recado');
  assert.equal(perm.podeGravar(enf, 'plantao/p1', true), true);
  assert.equal(perm.podeGravar(fin, 'plantao/p1'), false, 'financeiro não grava');
  assert.equal(perm.podeLer(fin, 'plantao/p1', {}), false, 'financeiro não lê');
  const antigo = { turno: '2026-12-11_D', texto: 'original', por: 'Bia', em: '2026-12-11T10:00:00.000Z' }, novo = { turno: '2026-12-11_D', texto: 'ALTERADO', por: 'Ana' };
  assert.deepEqual(perm.preserva(c, 'plantao/p1', novo, antigo), antigo, 'recado salvo não muda');
  assert.equal(perm.preserva(c, 'plantao/p2', novo, null).texto, 'ALTERADO', 'recado novo entra');
  assert.deepEqual(perm.preserva(enf, 'plantao/p1', novo, antigo), { ...antigo, texto: 'ALTERADO' }, 'enfermagem corrige o texto; autor e hora ficam');
});

test('passagem de plantão: o servidor confere o formato do recado e preenche autor e hora', async () => {
  const c = await perm.contexto(dbFalso({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }), { ...ana, name: 'Ana Cuidadora' });
  const r = perm.preserva(c, 'plantao/p9', { turno: '2026-12-11_D', texto: 'x'.repeat(5000), por: 'Outra Pessoa', em: 123, lixo: { a: 1 } }, null);
  assert.equal(r.turno, '2026-12-11_D');
  assert.equal(r.texto.length, 2000);
  assert.equal(r.por, 'Ana Cuidadora', 'autor é sempre a conta logada');
  assert.equal(typeof r.em, 'string');
  assert.ok(!isNaN(Date.parse(r.em)));
  assert.equal(r.lixo, undefined);
  assert.equal(perm.preserva(c, 'plantao/p8', { turno: '../x', texto: 5 }, null).turno, '');
  assert.equal(perm.preserva(c, 'plantao/p8', { turno: '../x', texto: 5 }, null).texto, '');
});

test('entrada de remédios (entmed): enfermagem registra; cuidador(a) e financeiro não gravam', async () => {
  const c = await ctx({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }, ana);
  const enf = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  const fin = await ctx({ 'acessos/u_ana': { perfil: 'fin', ativo: true } }, ana);
  assert.equal(perm.podeGravar(enf, 'entmed/e1'), true);
  assert.equal(perm.podeGravar(enf, 'entmed/e1', true), true, 'enfermagem apaga entrada lançada errada');
  assert.equal(perm.podeGravar(c, 'entmed/e1'), false, 'cuidador(a) não lança entrada');
  assert.equal(perm.podeGravar(fin, 'entmed/e1'), false);
  assert.equal(perm.podeLer(fin, 'entmed/e1', {}), false, 'financeiro não lê (é dado de saúde)');
});

test('entrada de remédios: o servidor confere o formato e preenche autor e hora', async () => {
  const enf = await perm.contexto(dbFalso({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }), { ...ana, name: 'Ana Enfermeira' });
  const r = perm.preserva(enf, 'entmed/e9', { rid: 'r1', medId: 'm1', data: '2026-12-18', item: 'Quetiapina 25 mg', qtd: '30', un: 'un', marca: 'x'.repeat(500),
    nota: '123', forn: 'Farmácia Teste', aquis: 'casa', valor: '45.9', obs: 'ok', por: 'Outra', em: 5, lixo: 1 }, null);
  assert.equal(r.rid, 'r1'); assert.equal(r.medId, 'm1'); assert.equal(r.data, '2026-12-18'); assert.equal(r.qtd, 30); assert.equal(r.valor, 45.9);
  assert.equal(r.aquis, 'casa'); assert.equal(r.marca.length, 200); assert.equal(r.por, 'Ana Enfermeira'); assert.ok(!isNaN(Date.parse(r.em)));
  assert.equal(r.lixo, undefined);
  const ruim = perm.preserva(enf, 'entmed/e8', { rid: '../x', data: '18/12', qtd: -3, valor: 'abc', aquis: 'roubo', un: '<b>' }, null);
  assert.equal(ruim.rid, ''); assert.equal(ruim.data, ''); assert.equal(perm.preserva(enf, 'entmed/e7', { data: '9999-99-99' }, null).data, '', 'data impossível fica vazia'); assert.equal(ruim.qtd, 0); assert.equal(ruim.valor, 0); assert.equal(ruim.aquis, 'outro');
  const antigo = { ...r, por: 'Bia', em: '2026-12-18T10:00:00.000Z' };
  assert.equal(perm.preserva(enf, 'entmed/e9', { ...r, por: 'X' }, antigo).por, 'Bia', 'autor e hora da entrada não mudam');
});

test('evolução: o profissional é sempre quem está logado (novas) e não muda nas que já existem', async () => {
  const bia = { id: 'u_bia', admin: 0, name: 'Bia Cuidadora' };
  const cuid = await ctx({ 'acessos/u_bia': { perfil: 'cuidador', ativo: true } }, bia);
  const enf = await ctx({ 'acessos/u_bia': { perfil: 'enf', ativo: true } }, bia);
  const ant = { itens: [{ id: 'e1', prof: 'Carla Enfermeira', texto: 'a' }] };
  const novo = { itens: [{ id: 'e1', prof: 'Outra Pessoa', texto: 'a' }, { id: 'e2', prof: 'Dr. Fulano', texto: 'b' }, { id: 'e3', texto: 'c' }] };
  for (const c of [cuid, enf]) {
    const r = perm.preserva(c, 'config/evo_2026', novo, ant).itens;
    assert.deepEqual(r.map(x => x.prof), ['Carla Enfermeira', 'Bia Cuidadora', 'Bia Cuidadora']);
  }
  // documento novo do ano: todas entram com o nome de quem grava
  assert.deepEqual(perm.preserva(enf, 'config/evo_2027', { itens: [{ id: 'e9', prof: 'X' }] }, null).itens, [{ id: 'e9', prof: 'Bia Cuidadora' }]);
});

test('evolução: id repetido, item sem id, assinatura e conta sem nome não burlam o profissional', async () => {
  const bia = { id: 'u_bia', admin: 0, name: 'Bia Cuidadora' };
  const enf = await ctx({ 'acessos/u_bia': { perfil: 'enf', ativo: true } }, bia);
  const ant = { itens: [{ id: 'e1', prof: 'Carla', texto: 'a', ass: { por: 'Carla', h: 'x' } }, { prof: 'Dr Sem Id', texto: 'velho' }] };
  const novo = { itens: [...ant.itens, { id: 'e1', prof: 'Carla', texto: 'falso' }, { prof: 'Dr Sem Id', texto: 'novo' }, { id: 'e2', texto: 'b', ass: { por: 'Carla', h: 'y' } }] };
  const r = perm.preserva(enf, 'config/evo_2026', novo, ant).itens;
  assert.deepEqual(r.map(x => x.prof), ['Carla', 'Dr Sem Id', 'Bia Cuidadora', 'Bia Cuidadora', 'Bia Cuidadora']);
  assert.equal(r[0].ass.por, 'Carla'); // assinatura antiga fica
  assert.equal(r[4].ass.por, 'Bia Cuidadora'); // assinatura nova é de quem grava
  // assinatura de registro antigo não pode ser trocada
  const r2 = perm.preserva(enf, 'config/evo_2026', { itens: [{ ...ant.itens[0], ass: { por: 'Outro', h: 'z' } }] }, ant).itens;
  assert.deepEqual(r2[0].ass, { por: 'Carla', h: 'x' });
  // conta sem nome: o nome mandado pela tela não vale
  const semNome = await ctx({ 'acessos/u_ana': { perfil: 'enf', ativo: true } }, ana);
  assert.equal(perm.preserva(semNome, 'config/evo_2026', { itens: [{ id: 'e9', prof: 'Dr Falso' }] }, null).itens[0].prof, undefined);
});

test('medicação (medreg): quem administrou é sempre a conta logada, o nome mandado pela tela não vale', async () => {
  const bia = { id: 'u_bia', admin: 0, name: 'Bia Cuidadora' };
  const c = await ctx({ 'acessos/u_bia': { perfil: 'cuidador', ativo: true } }, bia);
  const r = perm.preserva(c, 'medreg/r1_m1_2026-12-18_0800', { res: 'r1', status: 'dado', por: 'i_outra', porNome: 'Outra Pessoa' }, null);
  assert.equal(r.porNome, 'Bia Cuidadora');
  const semNome = await ctx({ 'acessos/u_ana': { perfil: 'cuidador', ativo: true } }, ana);
  assert.equal(perm.preserva(semNome, 'medreg/x', { status: 'dado', porNome: 'Falso' }, null).porNome, undefined);
});

test('restauração de backup pelo administrador mantém os nomes originais das doses e evoluções', async () => {
  const chefe = await ctx({}, { id: 'u_adm', admin: 1, name: 'Direção' });
  assert.equal(perm.preserva(chefe, 'medreg/x', { status: 'dado', porNome: 'Bia Cuidadora' }, null).porNome, 'Bia Cuidadora');
  assert.deepEqual(perm.preserva(chefe, 'config/evo_2026', { itens: [{ id: 'e1', prof: 'Carla' }] }, null).itens, [{ id: 'e1', prof: 'Carla' }]);
});
