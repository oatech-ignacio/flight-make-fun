import { readdirSync, readFileSync, statSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { sourceImports } from '../vendor/makefun-game.ts';

function files(root, prefix = '') {
  return readdirSync(root).sort().flatMap(name => {
    const full = join(root, name), relative = join(prefix, name);
    return statSync(full).isDirectory() ? files(full, relative) : [relative];
  });
}
function hashOutput() {
  return Object.fromEntries(files('out').map(name => [name, createHash('sha256').update(readFileSync(join('out', name))).digest('hex')]));
}
const own = files('game').filter(name => !name.startsWith('vendor/'));
let sourceBytes = 0;
for (const name of own) {
  const source = readFileSync(join('game', name), 'utf8'); sourceBytes += Buffer.byteLength(source);
  assert(!/https?:\/\//.test(source), `Network URL in ${name}`);
  if (name.endsWith('.js')) {
    const parse = spawnSync(process.execPath, ['--check', join('game', name)], { encoding: 'utf8' });
    assert.equal(parse.status, 0, `${name}: ${parse.stderr}`);
  }
}
assert(sourceBytes < 163840, 'Own source must fit in the dossier');
const index = readFileSync('game/index.html', 'utf8');
assert.equal((index.match(/type="importmap"/g) || []).length, 1);
const imports = JSON.parse(index.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
const root = resolve('game');
for (const name of files('game').filter(name => name.endsWith('.js'))) {
  for (const specifier of sourceImports(readFileSync(join('game', name), 'utf8'))) {
    if (specifier.startsWith('data:')) continue;
    const mapped = imports[specifier], reference = mapped || specifier;
    assert(mapped || reference.startsWith('.'), `${name}: unmapped import ${specifier}`);
    const target = mapped ? resolve(root, reference) : resolve(root, dirname(name), reference);
    assert(target.startsWith(root + sep), `Import escapes game: ${target}`);
    assert(statSync(target).isFile(), `Missing import ${specifier}`);
  }
}
assert.equal(createHash('sha256').update(readFileSync('vendor/makefun-game.ts')).digest('hex'), 'dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129', 'Kit dossier library changed');
let first;
for (let run = 1; run <= 2; run++) {
  rmSync('out', { recursive: true, force: true }); mkdirSync('out');
  const build = spawnSync(process.execPath, ['main.ts'], { env: { ...process.env, MAKEFUN_OUTPUT_DIR: 'out' }, encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr);
  const hashes = hashOutput();
  assert(statSync('out/dossier.json').size <= 1572864, 'Dossier exceeds 1.5 MiB');
  if (first) assert.deepEqual(hashes, first, 'Build outputs differ'); else first = hashes;
  console.log(`Build ${run}: ${Object.keys(hashes).length} files; dossier ${statSync('out/dossier.json').size} bytes`);
}
const shots = files('screenshots').map(name => ({ name, bytes: statSync(join('screenshots', name)).size }));
assert.equal(shots.length, 4); shots.forEach(shot => assert(shot.bytes <= 245760));
const report = { deterministic: true, files: Object.keys(first).length, sourceFiles: own.length, sourceBytes, screenshots: shots, hashes: first };
writeFileSync('/tmp/skyhaven-build-verification.json', JSON.stringify(report, null, 2));
console.log(`PASS: identical output bytes, ${own.length} own files / ${sourceBytes} bytes, unchanged kit library, four screenshots under 240 KiB.`);
