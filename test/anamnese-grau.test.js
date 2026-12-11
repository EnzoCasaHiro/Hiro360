// Grau de dependência sugerido pela anamnese de ingresso (RDC 502) — dados inventados.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '088-zzzz-ficha-do-residente.js'), 'utf8');
const fn = src.match(/function rfGrauSugerido[\s\S]*?\n}/);
const ctx = {};
vm.runInNewContext((fn ? fn[0] : '') + ';this.f=typeof rfGrauSugerido==="function"?rfGrauSugerido:null', ctx);
const g = ctx.f;

test('a função existe', () => assert.ok(g));
test('sem resposta sobre a cognição, não sugere', () => assert.strictEqual(g(['higiene'], ''), null));
test('com comprometimento cognitivo é Grau III', () => assert.strictEqual(g([], 'com'), 3));
test('ajuda em alimentação, mobilidade e higiene é Grau III', () => assert.strictEqual(g(['alimentação', 'mobilidade', 'higiene'], 'sem'), 3));
test('ajuda em uma ou duas atividades é Grau II', () => {
  assert.strictEqual(g(['higiene'], 'sem'), 2);
  assert.strictEqual(g(['alimentação', 'mobilidade'], 'sem'), 2);
  assert.strictEqual(g(['outras'], 'sem'), 2);
});
test('sem ajuda e sem comprometimento é Grau I', () => assert.strictEqual(g([], 'sem'), 1));
