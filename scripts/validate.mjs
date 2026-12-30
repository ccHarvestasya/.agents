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
assert.match(workflow, /製作・レビューモードで RECEIVED かつ COMPLETED かつ FAIL の場合のみ/);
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
assert.match(format, /報告未受領時に品質判定や末尾コードを代入しない/);
assert.match(workflow, /実行状態が COMPLETED または BLOCKED となったら/);
assert.match(workflow, /RECEIVED かつ COMPLETED でなければ手順4・5へ進まない/);
const stateRows = [...completion.matchAll(/^\| (RECEIVED|NOT_RECEIVED) \| (COMPLETED|BLOCKED|IN_PROGRESS \/ INTERRUPTED) \| (.*?) \| (.*?) \|$/gm)].map(m => m.slice(1, 4));
assert.deepEqual(stateRows, [
  ['RECEIVED', 'COMPLETED', 'READY / PASS'],
  ['RECEIVED', 'COMPLETED', 'REVISE / FAIL'],
  ['RECEIVED', 'BLOCKED', 'REVISE / FAIL'],
  ['RECEIVED', 'BLOCKED', 'INDETERMINATE / BLOCKED'],
  ['NOT_RECEIVED', 'IN_PROGRESS / INTERRUPTED', '未受領'],
  ['NOT_RECEIVED', 'BLOCKED', '未受領'],
]);
assert.match(playbook, /中断した試行も最終枠1回・累計1回以上を消費/);
assert.match(playbook, /代替モデル・追加費用だけの承認は再開計画や最終枠の例外承認を兼ねない/);
assert.match(playbook, /完了済み最終レビューの再実施は禁止のまま/);
const profile = read('skills/project-common/development-profile.md');
const template = read('templates/AGENTS.md');
for (const value of ['type_1', 'type_2', 'type_3', 'low', 'medium', 'high', 'trust', 'data_network', 'friction', 'craft_spec', 'agent_ui']) {
  assert.ok(profile.includes('`' + value + '`') || profile.includes('| ' + value + ' |'), 'missing profile value: ' + value);
  assert.ok(template.includes(value), 'missing template value: ' + value);
}
for (const field of ['Audience', 'Criticality', 'Success Criteria', 'Why not DIY?', 'Primary Moat']) {
  assert.ok(template.includes(field + ':'), 'missing profile field: ' + field);
}
for (const file of ['README.md', 'skills/project-common/project-profile.md', 'skills/project-coordinator/SKILL.md', 'skills/development-author/SKILL.md', 'skills/development-review/SKILL.md', 'skills/produce-and-review/SKILL.md']) {
  assert.ok(read(file).includes('development-profile.md'), file + ': profile not referenced');
}
assert.match(profile, /既存プロジェクトに宣言がない場合は従来の規約・契約・工程を維持/);
assert.match(profile, /既存の承認・凍結・仕様・検証・依頼されたレビューは下限/);
assert.match(profile, /重大な契約や保護条件を新設・変更する作業は独立レビュー必須/);
assert.match(profile, /レビューだけの依頼では成果物を編集しない/);
assert.match(profile, /初回・指摘追跡・最終のどれを実施するかは \[同スキルの手順\]/);
const audience = [...profile.matchAll(/^\| (type_[123]) \| ([^|]+) \| [^|]+ \|$/gm)].slice(0, 3).map(match => match.slice(1, 3));
assert.deepEqual(audience, [
  ['type_1', '自分だけが使うことを目的とする'],
  ['type_2', '自分以外を含む、限定した利用者への提供を目的とする'],
  ['type_3', '利用者を限定しない提供を目的とする'],
]);
assert.match(profile, /開発対象を誰に提供することを目的とするかだけで決める/);
assert.match(profile, /利用環境、利用人数、利用条件への合意、保守体制、課金の有無、ソースコードの公開範囲、障害時の影響度は分類に使わず/);
assert.match(profile, /重大な影響があれば high、low の条件をすべて満たせば low、それ以外は medium とする/);
assert.match(profile, /今回開発する版の提供先で分類し、宣言に対象の版を示す/);
assert.match(profile, /Audience を未確定とし、推奨案を示して利用者に確認する/);
assert.match(read('skills/produce-and-review/references/independent-review.md'), /認証情報は、レビュー担当が実行するコマンドやツールから読める状態にしない/);
console.log('Validated ' + skills + ' skills, ' + links + ' relative links, result codes, review-only policy.');
