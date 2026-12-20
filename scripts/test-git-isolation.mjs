import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const temporaryRoot = resolve(tmpdir());
const repository = mkdtempSync(join(temporaryRoot, 'skill-git-isolation-'));
const gitDir = join(repository, '.git');
const index = join(gitDir, 'index');
const objects = join(gitDir, 'objects');
const testScript = fileURLToPath(new URL('./test-partial-stage.mjs', import.meta.url));
const cleanEnv = Object.fromEntries(Object.entries(process.env)
  .filter(([name]) => !name.toUpperCase().startsWith('GIT_')));
const git = (...args) => execFileSync('git', args, {
  cwd: repository,
  env: cleanEnv,
  encoding: 'utf8',
}).trim();

try {
  git('init', '-q');
  git('config', 'core.autocrlf', 'false');
  writeFileSync(join(repository, 'sentinel.txt'), 'external staged change\n');
  git('add', 'sentinel.txt');
  const originalIndex = readFileSync(index);
  const originalEntries = git('ls-files', '--stage');

  const cases = [
    { GIT_INDEX_FILE: index },
    {
      GIT_DIR: gitDir,
      GIT_WORK_TREE: repository,
      GIT_INDEX_FILE: index,
      GIT_COMMON_DIR: gitDir,
      GIT_OBJECT_DIRECTORY: objects,
      GIT_ALTERNATE_OBJECT_DIRECTORIES: objects,
    },
  ];
  if (process.platform === 'win32') {
    cases.push({ git_index_file: index });
  }

  for (const overrides of cases) {
    execFileSync(process.execPath, [testScript], {
      cwd: repository,
      env: { ...cleanEnv, ...overrides },
      stdio: 'inherit',
    });
    assert.deepEqual(readFileSync(index), originalIndex, 'External Git index changed');
    assert.equal(git('ls-files', '--stage'), originalEntries);
  }
  console.log('Git environment isolation preserves the external index.');
} finally {
  assert.equal(dirname(repository), temporaryRoot);
  rmSync(repository, { recursive: true, force: true });
}
