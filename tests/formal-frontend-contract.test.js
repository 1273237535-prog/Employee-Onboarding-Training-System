const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const rootDir = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

test('formal learner pages are wired to the formal API surface', () => {
  for (const relativePath of [
    'app/learn/page.jsx',
    'app/learn/checkpoints/[id]/page.jsx',
    'app/learn/checkpoints/[id]/quiz/page.jsx',
    'app/learn/results/[attemptId]/page.jsx',
    'app/admin/page.jsx',
  ]) {
    assert.equal(fs.existsSync(path.join(rootDir, relativePath)), true, `${relativePath} should exist`);
  }

  const home = read('src/components/FormalLearnHome.jsx');
  const quiz = read('src/components/QuizClient.jsx');
  const result = read('src/components/ResultClient.jsx');

  assert.match(home, /\/api\/formal\/learn\/home/);
  assert.match(quiz, /\/api\/formal\/checkpoints\/\$\{checkpointId\}\/quiz/);
  assert.match(quiz, /\/api\/formal\/checkpoints\/\$\{checkpoint\.id\}\/attempts/);
  assert.match(result, /\/api\/formal\/attempts\/\$\{attemptId\}/);
});

test('formal quiz client supports mixed question payloads and review states', () => {
  const quiz = read('src/components/QuizClient.jsx');
  const result = read('src/components/ResultClient.jsx');
  const home = read('src/components/FormalLearnHome.jsx');

  for (const token of ['fill_blank', 'single_choice', 'multiple_choice', 'subjective']) {
    assert.match(quiz, new RegExp(token));
  }

  assert.match(quiz, /text/);
  assert.match(quiz, /optionKeys/);
  assert.match(quiz, /JSON\.stringify\(\{ answers \}\)/);

  for (const status of [
    'failed',
    'homework_pending',
    'homework_returned',
    'passed',
    'manual_review_pending',
    'manual_review_returned',
  ]) {
    assert.match(`${home}\n${result}`, new RegExp(status));
  }
});

test('formal admin dashboard supports manual review queue actions', () => {
  const admin = read('src/components/AdminDashboard.jsx');

  assert.match(admin, /\/api\/formal\/admin\/manual-reviews/);
  assert.match(admin, /method: 'PATCH'/);
  assert.match(admin, /approved/);
  assert.match(admin, /returned/);
  assert.match(admin, /scoreAwarded/);
  assert.match(admin, /reviewComment/);
  assert.match(admin, /Admin permission required/);
});
