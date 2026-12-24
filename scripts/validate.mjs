import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.name.startsWith('.')) return [];
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.name.endsWith('.md') ? [path] : [];
  });
}

let skills = 0;
let links = 0;
for (const path of markdownFiles(root)) {
  const content = readFileSync(path, 'utf8');
  if (basename(path) === 'SKILL.md') {
    const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    assert.ok(frontmatter, path + ': missing frontmatter');
    const fields = new Map();
    for (const line of frontmatter[1].split(/\r?\n/)) {
      const field = line.match(/^([a-z][a-z-]*):\s+(.+)$/);
      assert.ok(field, path + ': invalid scalar metadata: ' + line);
      assert.ok(!fields.has(field[1]), path + ': duplicate field');
      fields.set(field[1], field[2]);
    }
    assert.match(fields.get('name') ?? '', /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(fields.get('name'), basename(dirname(path)));
    assert.ok(fields.get('description')?.trim(), path + ': description missing');
    skills++;
  }
  const body = content.replace(/^```[^\n]*\n[\s\S]*?^```.*$/gm, '');
  for (const match of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    const [target] = match[1].split('#');
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    assert.ok(existsSync(resolve(dirname(path), decodeURIComponent(target))), path + ': broken link: ' + target);
    links++;
  }
}
assert.ok(skills > 0);

const format = read('skills/review-common/output-format.md');
const codes = [...format.matchAll(/^\| (READY|REVISE|INDETERMINATE) \| ([A-Z]+) \|$/gm)]
  .map(match => match.slice(1));
assert.deepEqual(codes, [['READY', 'PASS'], ['REVISE', 'FAIL'], ['INDETERMINATE', 'BLOCKED']]);
const playbook = read('skills/review-common/review-playbook.md');
for (const [code] of codes) assert.ok(playbook.includes('| `' + code + '` |'));
const workflow = read('skills/produce-and-review/SKILL.md');
const permissions = [...workflow.matchAll(/^\| (成果物の作成|独立レビュー|指摘に基づく修正|修正後の再レビュー) \| (.+?) \| (.+?) \|$/gm)]
  .map(match => match.slice(1));
assert.deepEqual(permissions, [
  ['成果物の作成', '可', '不可'],
  ['独立レビュー', '可', '可'],
  ['指摘に基づく修正', '可', '不可'],
  ['修正後の再レビュー', '可', '別途依頼時のみ'],
]);
assert.match(workflow, /レビューのみの場合はここで終了する/);
assert.match(workflow, /製作・レビューモードで FAIL の場合のみ/);
const completion = read('skills/review-common/execution-completion.md');
for (const state of ['IN_PROGRESS', 'COMPLETED', 'INTERRUPTED', 'BLOCKED']) {
  assert.ok(completion.includes('| ' + state + ' |'));
}
for (const file of ['skills/development-review/SKILL.md', 'skills/project-coordinator/SKILL.md',
  'skills/produce-and-review/SKILL.md', 'skills/produce-and-review/references/independent-review.md',
  'skills/review-common/review-playbook.md', 'skills/review-common/output-format.md']) {
  assert.ok(read(file).includes('execution-completion.md'), file + ': completion rules not referenced');
}
assert.match(completion, /CLI を終了して再呼び出しする場合は共通のレビュー呼び出し上限に含め/);
assert.match(format, /まず実行状態 INTERRUPTED/);
assert.match(workflow, /正式な確認完了または復旧不能を確認してから/);
console.log('Validated ' + skills + ' skills, ' + links + ' relative links, result codes, review-only policy.');
