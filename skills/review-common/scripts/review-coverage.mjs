import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { TextDecoder } from 'node:util';

const integer = n => Number.isSafeInteger(n);
const validId = id => typeof id === 'string' && id.trim().length > 0;
function requireInput(condition, message) {
  if (!condition) throw new Error(message);
}
function intervals(ranges, lines, label) {
  requireInput(Array.isArray(ranges), label + ': ranges must be an array');
  return ranges.map(r => {
    requireInput(Array.isArray(r) && r.length === 2 && r.every(integer) &&
      r[0] >= 1 && r[0] <= r[1] && r[1] <= lines, label + ': invalid range');
    return r;
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
function union(ranges) {
  const merged = [];
  for (const [start, end] of ranges) {
    const prev = merged.at(-1);
    if (prev && start - 1 <= prev[1]) prev[1] = Math.max(prev[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
function difference(required, actual) {
  const missing = [];
  for (const [start, end] of required) {
    let cursor = start;
    for (const [a, b] of actual) {
      if (b < cursor) continue;
      if (a > end) break;
      if (a > cursor) missing.push([cursor, Math.min(a - 1, end)]);
      cursor = Math.max(cursor, b + 1);
      if (cursor > end) break;
    }
    if (cursor <= end) missing.push([cursor, end]);
  }
  return missing;
}
function ids(values, label) {
  requireInput(Array.isArray(values) && values.every(validId), label + ': invalid IDs');
  const seen = new Set(), duplicates = new Set();
  for (const id of values) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return { seen, duplicates: [...duplicates] };
}
function check(ledger) {
  requireInput(ledger && Array.isArray(ledger.documents), 'documents must be an array');
  const documentIds = ids(ledger.documents.map(d => d?.id), 'document');
  const documents = ledger.documents.map(doc => {
    requireInput(integer(doc.lines) && doc.lines >= 0 && doc.lines < Number.MAX_SAFE_INTEGER,
      doc.id + ': invalid line count');
    const required = union(intervals(Object.hasOwn(doc, 'required') ? doc.required : (doc.lines ? [[1, doc.lines]] : []), doc.lines, doc.id));
    const actual = union(intervals(doc.ranges, doc.lines, doc.id));
    return { id: doc.id, missing: difference(required, actual), outside: difference(actual, required) };
  });
  const expected = ids(ledger.expected, 'expected');
  const checked = ids(ledger.checked, 'checked');
  const missing = [...expected.seen].filter(id => !checked.seen.has(id));
  const unknown = [...checked.seen].filter(id => !expected.seen.has(id));
  const duplicates = { documents: documentIds.duplicates, expected: expected.duplicates, checked: checked.duplicates };
  const complete = documents.every(d => !d.missing.length && !d.outside.length) &&
    !missing.length && !unknown.length && Object.values(duplicates).every(d => !d.length);
  return { complete, documents, missing, unknown, duplicates };
}
function readRange(path, first, last) {
  requireInput(path && /^[0-9]+$/.test(first ?? '') && /^[0-9]+$/.test(last ?? ''), 'read PATH START END');
  const raw = readFileSync(path);
  const content = new TextDecoder('utf-8', { fatal: true }).decode(raw);
  requireInput(!/\r(?!\n)/.test(content), 'unsupported lone CR: use a reader with explicit line convention');
  const lines = content === '' ? [] : content.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  const [start, end] = intervals([[Number(first), Number(last)]], lines.length, 'read')[0];
  requireInput(end - start < 160, 'range too large: split to at most 160 lines');
  const body = lines.slice(start - 1, end).map((line, i) => (start + i) + ': ' + line).join('\n');
  requireInput(Buffer.byteLength(body, 'utf8') <= 12000, start === end
    ? 'single numbered line exceeds 12000 UTF-8 bytes: use a bounded partial-line reader'
    : 'range too large: split to at most 12000 UTF-8 body bytes');
  const hash = createHash('sha256').update(raw).digest('hex');
  const marker = 'REVIEW_RANGE_END ' + start + '-' + end + '/' + lines.length + ' sha256=' + hash;
  process.stdout.write(marker.replace('END', 'BEGIN') + '\n' + body + '\n' + marker + '\n');
}
try {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === 'read' && args.length === 3) readRange(...args);
  else if (mode === 'check' && args.length === 0) {
    const result = check(JSON.parse(readFileSync(0, 'utf8')));
    console.log(JSON.stringify(result));
    if (!result.complete) process.exitCode = 1;
  } else throw new Error('usage: read PATH START END | check < ledger.json');
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
