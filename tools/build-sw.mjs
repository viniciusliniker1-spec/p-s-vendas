// Gera sw.js com a lista de arquivos e uma versao calculada do conteudo.
// Rode depois de qualquer mudanca no jogo: node tools/build-sw.mjs   (--check so confere)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const files = ['index.html', 'manifest.json', ...['assets', 'css', 'icons', 'js'].flatMap(d => walk(join(root, d)).map(f => relative(root, f).replaceAll('\\', '/')))]
  .filter(f => !/\.(md|txt)$/.test(f)).sort();
const tpl = readFileSync(join(root, 'tools/sw.template.js'), 'utf8');
const h = createHash('sha256').update(tpl);
for (const f of files) h.update(f).update(readFileSync(join(root, f)));
const out = tpl.replace('__VERSAO__', h.digest('hex').slice(0, 10)).replace('__ARQUIVOS__', JSON.stringify(files, null, 1));
const dst = join(root, 'sw.js');
if (process.argv.includes('--check')) {
  if (readFileSync(dst, 'utf8') !== out) { console.error('sw.js desatualizado: rode node tools/build-sw.mjs'); process.exit(1); }
  console.log('sw.js em dia');
} else { writeFileSync(dst, out); console.log(`sw.js: ${files.length} arquivos`); }
