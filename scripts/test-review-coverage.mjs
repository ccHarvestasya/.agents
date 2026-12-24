import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const tool = fileURLToPath(new URL('../skills/review-common/scripts/review-coverage.mjs', import.meta.url));
const run = (args, input) => spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8', input });
const verify = (ledger, status) => {
  const r = run(['check'], JSON.stringify(ledger));
  assert.equal(r.status, status, r.stderr || r.stdout);
  return status === 2 ? null : JSON.parse(r.stdout);
};
const base = { documents: [{ id: 'v1/doc', lines: 5, ranges: [[1, 2], [2, 5]] }],
  expected: ['old:R1', 'new:R1', 'gate:G1'], checked: ['old:R1', 'new:R1', 'gate:G1'] };
assert.equal(verify(base, 0).complete, true);
assert.deepEqual(verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, ranges: [[1, 2], [4, 4]] }] }, 1).documents[0].missing, [[3, 3], [5, 5]]);
assert.deepEqual(verify({ ...base, checked: ['old:R1', 'gate:G1'] }, 1).missing, ['new:R1']);
assert.deepEqual(verify({ ...base, checked: [...base.checked, 'unknown'] }, 1).unknown, ['unknown']);
assert.deepEqual(verify({ ...base, checked: [...base.checked, 'old:R1'] }, 1).duplicates.checked, ['old:R1']);
assert.deepEqual(verify({ ...base, expected: [...base.expected, 'old:R1'] }, 1).duplicates.expected, ['old:R1']);
assert.deepEqual(verify({ ...base, documents: [...base.documents, ...base.documents] }, 1).duplicates.documents, ['v1/doc']);
assert.deepEqual(verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, required: [[1, 2], [4, 5]], ranges: [[1, 5]] }] }, 1).documents[0].outside, [[3, 3]]);
assert.equal(verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, required: [[1, 2], [4, 5]], ranges: [[1, 2], [4, 5]] }] }, 0).complete, true);
assert.equal(verify({ ...base, documents: [{ id: 'empty', lines: 0, ranges: [] }] }, 0).complete, true);
verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, ranges: [[0, 3]] }] }, 2);
verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, ranges: [[3, 6]] }] }, 2);
verify({ ...base, checked: null }, 2);
verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, required: null, ranges: [[1, 5]] }] }, 2);
verify({ ...base, documents: [{ id: '  \t', lines: 5, ranges: [[1, 5]] }] }, 2);
verify({ ...base, expected: [' \t'], checked: [' \t'] }, 2);
verify({ ...base, checked: [...base.checked, '  '] }, 2);
assert.equal(verify({ ...base, documents: [{ id: 'v1/doc', lines: 5, required: [], ranges: [] }] }, 0).complete, true);
assert.equal(run(['check'], '{bad json').status, 2);

const dir = mkdtempSync(join(tmpdir(), 'review-coverage-'));
try {
  const file = join(dir, 'source.md');
  writeFileSync(file, '一行\r\n二行\r\n三行\r\n');
  const r = run(['read', file, '2', '3']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /2: 二行\n3: 三行\nREVIEW_RANGE_END 2-3\/3 sha256=[0-9a-f]{64}\n$/);
  assert.equal(run(['read', file, '1', '4']).status, 2);
  writeFileSync(file, 'a\n'.repeat(161));
  assert.equal(run(['read', file, '1', '161']).status, 2);
  writeFileSync(file, 'a'.repeat(11997));
  const boundary = run(['read', file, '1', '1']);
  assert.equal(boundary.status, 0, boundary.stderr);
  assert.match(boundary.stdout, /REVIEW_RANGE_END 1-1\/1 sha256=[0-9a-f]{64}\n$/);
  writeFileSync(file, 'a'.repeat(11998));
  const oversized = run(['read', file, '1', '1']);
  assert.equal(oversized.status, 2);
  assert.match(oversized.stderr, /bounded partial-line reader/);
  assert.equal(oversized.stdout, '');
  writeFileSync(file, 'あ'.repeat(4001));
  assert.equal(run(['read', file, '1', '1']).status, 2);
  writeFileSync(file, 'a\rb\r');
  const loneCr = run(['read', file, '1', '1']);
  assert.equal(loneCr.status, 2);
  assert.match(loneCr.stderr, /unsupported lone CR/);
  writeFileSync(file, 'a\nb\r\nc');
  const mixed = run(['read', file, '1', '3']);
  assert.equal(mixed.status, 0, mixed.stderr);
  assert.match(mixed.stdout, /1: a\n2: b\n3: c\nREVIEW_RANGE_END 1-3\/3/);
  writeFileSync(file, Buffer.from([0xff]));
  assert.equal(run(['read', file, '1', '1']).status, 2);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log('Review coverage checks passed.');
