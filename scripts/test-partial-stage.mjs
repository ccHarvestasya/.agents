import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';

const temporaryRoot = resolve(tmpdir());
const repository = mkdtempSync(join(temporaryRoot, 'skill-git-test-'));
// Git hooks can pass repository-specific settings to child processes.
const gitEnv = Object.fromEntries(Object.entries(process.env)
  .filter(([name]) => !name.toUpperCase().startsWith('GIT_')));
const git = (...args) => execFileSync('git', args, {
  cwd: repository,
  env: gitEnv,
  encoding: 'utf8',
}).trim();
const file = join(repository, 'sample.txt');

try {
  git('init', '-q');
  git('config', 'user.name', 'Regression Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.autocrlf', 'false');
  writeFileSync(file, 'original\nother\n');
  git('add', 'sample.txt');
  git('commit', '-qm', 'initial');
  writeFileSync(file, 'requested\nother\n');
  git('add', 'sample.txt');
  writeFileSync(file, 'requested\nunrelated\n');

  const staged = git('diff', '--cached');
  const unstaged = git('diff');
  assert.ok(staged.includes('+requested'));
  assert.ok(unstaged.includes('+unrelated'));
  git('diff', '--cached', '--check');
  git('commit', '-qm', 'requested change');

  assert.equal(git('show', 'HEAD:sample.txt'), 'requested\nother');
  assert.equal(git('diff', '--cached'), '');
  assert.equal(git('diff'), unstaged);
  assert.equal(git('status', '--short'), 'M sample.txt');
  console.log('Partial-stage commit preserves unrelated unstaged changes.');
} finally {
  assert.equal(dirname(repository), temporaryRoot);
  rmSync(repository, { recursive: true, force: true });
}
