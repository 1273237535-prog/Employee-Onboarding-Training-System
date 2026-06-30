const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function loadModel() {
  return import('../src/lib/learning-model.mjs');
}

function readWorkspaceFile(relativePath) {
  return fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
}

function assertReviewMeta(review) {
  assert.ok(review, 'review metadata is required');
  assert.ok(review.sourceTitle, 'review sourceTitle is required');
  assert.ok(review.sourcePath, 'review sourcePath is required');
  assert.ok(review.status, 'review status is required');
  assert.ok(review.version, 'review version is required');
  assert.ok(review.updatedAt || review.pendingReason, 'review must have updatedAt or pendingReason');
  assert.ok(review.reviewer || review.pendingReviewer, 'review must have reviewer or pendingReviewer');
  assert.ok(review.publishStatus, 'review publishStatus is required');
}

test('learning home highlights a seven checkpoint brand culture map', async () => {
  const { getLearningHomeState } = await loadModel();

  const home = getLearningHomeState('user-chen');

  assert.equal(home.map.title, '醉清风新人文化通关');
  assert.equal(home.map.checkpoints.length, 7);
  assert.equal(home.nextCheckpoint.id, 'why-exist');
  assert.equal(home.progress.completedCount, 1);
  assert.equal(home.progress.totalCount, 7);
  assert.equal(home.progress.percent, 14);
});

test('learning map covers seven onboarding judgment capabilities', async () => {
  const { learningMap } = await loadModel();
  const expected = [
    ['who-is-zqf', '醉清风是谁'],
    ['why-exist', '为什么存在'],
    ['how-we-work', '怎样做事'],
    ['what-not-to-do', '选择不做什么'],
    ['serve-users', '怎样服务用户'],
    ['learn-collaborate', '怎样学习协同'],
    ['scenario-final-gate', '综合场景通关'],
  ];

  assert.deepEqual(
    learningMap.checkpoints.map((checkpoint) => [checkpoint.id, checkpoint.title]),
    expected,
  );

  const serialized = JSON.stringify(learningMap);
  for (const keyword of [
    '始于2008 · 让性更美好',
    '中国领先的综合性情趣用品零售品牌',
    '天猫旗舰店',
    '即时零售',
    '醉清风 APP/小程序',
    '自研产品',
    '让性更健康、更愉悦、更和谐',
    '好、强、大',
    '本分',
    '长期主义',
    '利润观',
    '竞争观',
    '不做清单',
    '隐私保护',
    '羞耻感',
    '专业表达',
    '721 法则',
    '凡培训必有考试',
    '凡培训必有作业',
    '凡培训必有奖惩',
    '会议与周报复盘',
  ]) {
    assert.match(serialized, new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  assert.doesNotMatch(serialized, /example\.dingtalk\.com/);
});

test('each checkpoint has source backed materials, scenario questions, and review metadata', async () => {
  const { learningMap } = await loadModel();

  for (const checkpoint of learningMap.checkpoints) {
    assertReviewMeta(checkpoint.review);
    assert.equal(checkpoint.materials.some((block) => block.type === 'source'), true);
    assert.equal(checkpoint.quiz.questions.length >= 3, true);
    assert.equal(
      checkpoint.quiz.questions.some((question) => question.scenario === true),
      true,
      `${checkpoint.id} should include at least one business judgment scenario`,
    );
    assert.match(checkpoint.source.path, /^(obsidian-export\/钉钉文档导入\/|docs\/|brand-pdf:)/);

    for (const material of checkpoint.materials) assertReviewMeta(material.review);
    for (const question of checkpoint.quiz.questions) {
      assertReviewMeta(question.review);
      assertReviewMeta(question.answerReview);
      assertReviewMeta(question.explanationReview);
    }
  }
});

test('partial-source documents are not marked as fully signed off', async () => {
  const { learningMap } = await loadModel();
  const partialSourceCheckpoints = learningMap.checkpoints.filter((checkpoint) =>
    ['highlights整理', '核心段落已整理'].includes(checkpoint.review.evidenceScope),
  );
  const partialSourceMaterials = learningMap.checkpoints.flatMap((checkpoint) =>
    checkpoint.materials.filter((material) => ['highlights整理', '核心段落已整理'].includes(material.review.evidenceScope)),
  );

  assert.equal(partialSourceCheckpoints.length >= 2, true);
  for (const checkpoint of partialSourceCheckpoints) {
    assert.notEqual(checkpoint.review.status, 'business_signed_off');
    assert.match(checkpoint.review.pendingReason, /核心段落已整理|待业务确认|正式签核/);
  }
  assert.equal(partialSourceMaterials.length >= 1, true);
  for (const material of partialSourceMaterials) {
    assert.notEqual(material.review.status, 'business_signed_off');
    assert.match(material.review.pendingReason, /核心段落已整理|待业务确认|正式签核/);
  }
});

test('learning collaboration stays blocked until formal ecosystem source is signed', async () => {
  const { getCheckpointDetail } = await loadModel();

  const checkpoint = getCheckpointDetail('learn-collaborate');

  assert.equal(checkpoint.review.status, 'pending_source_confirmation');
  assert.equal(checkpoint.review.publishStatus, 'blocked');
  assert.match(checkpoint.review.pendingReason, /学习生态|学习地图|正式原文/);
});

test('content audit exposes coverage areas for admin review', async () => {
  const { getAdminDashboard } = await loadModel();

  const dashboard = getAdminDashboard();
  const expectedCoverage = ['文化', '品牌业务', '用户服务', '性健康基础', '学习协同', '综合通关'];

  assert.deepEqual(dashboard.contentAudit.summary.coverageAreas.sort(), expectedCoverage.sort());
  assert.equal(dashboard.contentAudit.summary.totalCheckpoints, 7);
  assert.equal(dashboard.contentAudit.summary.blockedCount >= 1, true);

  for (const item of dashboard.contentAudit.checkpoints) {
    assert.equal(Array.isArray(item.coverageAreas), true);
    assert.equal(item.coverageAreas.length > 0, true);
  }

  const brand = dashboard.contentAudit.checkpoints.find((item) => item.checkpointId === 'who-is-zqf');
  assert.deepEqual(brand.coverageAreas.sort(), ['品牌业务', '文化'].sort());
});

test('brand UI tokens and copy are exported for page rendering', async () => {
  const { brandUi } = await loadModel();

  assert.equal(brandUi.slogan, '始于2008 · 让性更美好');
  assert.equal(brandUi.primaryColor, '#FE4A72');
  assert.deepEqual(brandUi.accentColors, ['#FD7175', '#FFC3EB', '#A8AEEE']);
  assert.match(brandUi.fonts.join(' '), /MiSans/);
  assert.match(brandUi.fonts.join(' '), /Alimama ShuHeiTi/);
});

test('quiz grading supports scenario-based pass and fail paths', async () => {
  const { gradeQuiz } = await loadModel();

  const passed = gradeQuiz('serve-users', {
    q1: ['a'],
    q2: ['a', 'b', 'c'],
    q3: ['a'],
  });
  const failed = gradeQuiz('serve-users', {
    q1: ['b'],
    q2: ['d'],
    q3: ['c'],
  });

  assert.equal(passed.score, 100);
  assert.equal(passed.passed, true);
  assert.equal(failed.passed, false);
  assert.deepEqual(
    failed.answers.filter((answer) => !answer.correct).map((answer) => answer.questionId),
    ['q1', 'q2', 'q3'],
  );
});

test('admin dashboard summarizes learners and keeps per-checkpoint detail', async () => {
  const { getAdminDashboard, learningMap } = await loadModel();

  const dashboard = getAdminDashboard();
  const expectedCheckpointIds = learningMap.checkpoints.map((checkpoint) => checkpoint.id);
  const expectedTitles = new Map(learningMap.checkpoints.map((checkpoint) => [checkpoint.id, checkpoint.title]));

  assert.equal(dashboard.summary.totalLearners, 5);
  assert.equal(dashboard.learners[0].checkpoints.length, learningMap.checkpoints.length);
  assert.ok(dashboard.contentAudit);
  assert.equal(dashboard.contentAudit.checkpoints.length, learningMap.checkpoints.length);
  assert.equal(dashboard.learners.every((learner) => 'stuckCheckpointTitle' in learner), true);
  assert.equal(dashboard.learners.every((learner) => 'latestScore' in learner), true);
  assert.equal(dashboard.learners.every((learner) => 'totalAttempts' in learner), true);
  assert.equal(dashboard.learners.every((learner) => 'needsFollowUp' in learner), true);

  for (const learner of dashboard.learners) {
    assert.deepEqual(
      learner.checkpoints.map((checkpoint) => checkpoint.checkpointId),
      expectedCheckpointIds,
    );
    for (const checkpoint of learner.checkpoints) {
      assert.equal(checkpoint.title, expectedTitles.get(checkpoint.checkpointId));
    }
  }
});

test('prototype brand assets are available to Next pages', () => {
  for (const asset of ['public/brand/zqf-logo-black.png', 'public/brand/zqf-icon-clean.png']) {
    const filePath = path.join(__dirname, '..', asset);
    assert.equal(fs.existsSync(filePath), true, `${asset} should be extracted from the approved UI prototype`);
    assert.equal(fs.statSync(filePath).size > 1000, true, `${asset} should not be an empty placeholder`);
  }
});

test('learner pages use the approved prototype mobile H5 visual structure', () => {
  const learnPage = readWorkspaceFile('app/learn/page.jsx');
  const checkpointPage = readWorkspaceFile('app/learn/checkpoints/[id]/page.jsx');
  const quizClient = readWorkspaceFile('src/components/QuizClient.jsx');
  const resultClient = readWorkspaceFile('src/components/ResultClient.jsx');
  const css = readWorkspaceFile('app/globals.css');
  const learnerUi = [learnPage, checkpointPage, quizClient, resultClient, css].join('\n');

  for (const token of [
    '/brand/zqf-logo-black.png',
    '/brand/zqf-icon-clean.png',
    'phone-shell',
    'h5-topbar',
    'hero-card',
    'quick-actions',
    'stat-card',
    'h5-tabbar',
    'exam-header',
    'question-card',
    'result-card',
  ]) {
    assert.match(learnerUi, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  assert.match(css, /#ff5070/i);
  assert.match(css, /#ee365f/i);
});

test('admin dashboard uses the approved prototype web dashboard visual language', () => {
  const adminDashboard = readWorkspaceFile('src/components/AdminDashboard.jsx');
  const css = readWorkspaceFile('app/globals.css');
  const adminUi = `${adminDashboard}\n${css}`;

  for (const token of [
    '/brand/zqf-icon-clean.png',
    'admin-app-shell',
    'admin-sidebar',
    'admin-logo',
    'dashboard-grid',
    'kpi-card',
    'table-panel',
    'coverage-strip',
  ]) {
    assert.match(adminUi, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  assert.match(css, /#ff5070/i);
  assert.match(css, /#ee365f/i);
});
