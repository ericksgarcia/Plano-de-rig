// Cada publicação precisa de um NOME novo em sw.js; sem isso, quem já usa o app fica com a versão antiga.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const R = path.join(__dirname, '..'), sw = fs.readFileSync(path.join(R, 'sw.js'), 'utf8'), NOME = sw.match(/NOME = '([^']+)'/)[1], ARQ = eval(sw.match(/ARQ = (\[[^\]]*\])/)[1]);
test('todo script da página está na lista do sw.js, e a versão impressa é a do sw.js', () => {
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'); for (const [, s] of html.matchAll(/<script src="([^"]+)"/g)) assert.ok(ARQ.includes(s), s);
  assert.equal('rigging-' + require('../calc.js').VERSAO, NOME);
});
test('arquivos mudaram: mude NOME em sw.js, VERSAO em calc.js e o código abaixo', () => {
  const h = createHash('sha256'); for (const a of ARQ) if (a !== './') h.update(fs.readFileSync(path.join(R, a), 'utf8').replace(/\r/g, ''));
  assert.deepEqual([NOME, h.digest('hex').slice(0, 12)], ['rigging-7', '81542ec52813']);
});
