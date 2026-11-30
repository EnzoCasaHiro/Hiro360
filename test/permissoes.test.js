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
