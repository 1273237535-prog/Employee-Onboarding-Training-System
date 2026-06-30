const test = require('node:test');
const assert = require('node:assert/strict');

async function loadModel() {
  return import('../src/lib/learning-model.mjs');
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

test('learning home highlights the next incomplete checkpoint', async () => {
  const { getLearningHomeState } = await loadModel();

  const home = getLearningHomeState('user-chen');

  assert.equal(home.learner.name, '陈晓雨');
  assert.equal(home.map.title, '醉清风新人学习通关');
  assert.equal(home.nextCheckpoint.id, 'mission-vision-values');
  assert.equal(home.progress.completedCount, 1);
  assert.equal(home.progress.totalCount, 6);
  assert.equal(home.progress.percent, 17);
});

test('learning map distinguishes culture, learning ecosystem, quiz, and remediation modules', async () => {
  const { learningMap } = await loadModel();

  const serialized = JSON.stringify(learningMap);
  const moduleTypes = new Set(learningMap.checkpoints.map((checkpoint) => checkpoint.moduleType));

  assert.match(serialized, /2008/);
  assert.match(serialized, /让性更健康、更愉悦、更和谐/);
  assert.match(serialized, /成为世界第一的两性健康用品公司/);
  assert.match(serialized, /本分/);
  assert.match(serialized, /用户第一/);
  assert.match(serialized, /不做清单/);
  assert.match(serialized, /健康/);
  assert.match(serialized, /实惠/);
  assert.match(serialized, /品位/);
  assert.match(serialized, /私密/);
  assert.match(serialized, /资料入口/);
  assert.match(serialized, /导师机制/);
  assert.match(serialized, /学习地图节奏/);
  assert.match(serialized, /复盘动作/);
  assert.match(serialized, /通关规则/);
  assert.doesNotMatch(serialized, /example\.dingtalk\.com/);
  assert.deepEqual([...moduleTypes].sort(), ['culture', 'final', 'learning_ecosystem'].sort());

  for (const checkpoint of learningMap.checkpoints) {
    assert.match(checkpoint.source.path, /^(obsidian-export\/钉钉文档导入\/|docs\/)/);
    assert.equal(checkpoint.materials.some((block) => block.type === 'source'), true);
  }
});

test('learning ecosystem checkpoint covers entry points, mentor loop, cadence, review, and pass rules', async () => {
  const { getCheckpointDetail, gradeQuiz } = await loadModel();

  const checkpoint = getCheckpointDetail('learning-ecosystem');
  const serialized = JSON.stringify(checkpoint);

  assert.equal(checkpoint.moduleType, 'learning_ecosystem');
  assert.equal(checkpoint.title, '学习生态与通关规则');
  assert.equal(checkpoint.source.title, '内部学习通关系统项目讨论总结');
  assert.match(serialized, /钉钉工作台入口/);
  assert.match(serialized, /系统自己的内容库/);
  assert.match(serialized, /导师/);
  assert.match(serialized, /第 1 天/);
  assert.match(serialized, /每周复盘/);
  assert.match(serialized, /测验达到设定分数后通关/);

  const passed = gradeQuiz('learning-ecosystem', {
    q1: ['a'],
    q2: ['a', 'c', 'd'],
    q3: ['b'],
  });
  const failed = gradeQuiz('learning-ecosystem', {
    q1: ['b'],
    q2: ['a', 'd'],
    q3: ['c'],
  });

  assert.equal(passed.passed, true);
  assert.equal(failed.passed, false);
  assert.deepEqual(
    failed.answers.filter((answer) => !answer.correct).map((answer) => answer.questionId),
    ['q1', 'q2', 'q3'],
  );
});

test('all checkpoints, materials, questions, answers, and explanations carry review metadata', async () => {
  const { learningMap } = await loadModel();

  for (const checkpoint of learningMap.checkpoints) {
    assertReviewMeta(checkpoint.review);
    assert.equal(checkpoint.materials.length > 0, true);
    assert.equal(checkpoint.quiz.questions.length > 0, true);

    for (const material of checkpoint.materials) {
      assertReviewMeta(material.review);
    }

    for (const question of checkpoint.quiz.questions) {
      assertReviewMeta(question.review);
      assertReviewMeta(question.answerReview);
      assertReviewMeta(question.explanationReview);
    }
  }
});

test('learning ecosystem content is blocked from final publish until formal source confirmation', async () => {
  const { getCheckpointDetail } = await loadModel();

  const checkpoint = getCheckpointDetail('learning-ecosystem');
  const pendingReviews = [
    checkpoint.review,
    ...checkpoint.materials.map((material) => material.review),
    ...checkpoint.quiz.questions.flatMap((question) => [
      question.review,
      question.answerReview,
      question.explanationReview,
    ]),
  ].filter((review) => review.status === 'pending_source_confirmation');

  assert.equal(checkpoint.review.status, 'pending_source_confirmation');
  assert.equal(checkpoint.review.publishStatus, 'blocked');
  assert.match(checkpoint.review.pendingReason, /正式学习生态手册\/学习地图原文/);
  assert.equal(pendingReviews.length > 0, true);
});

test('mission checkpoint exposes source-backed material blocks and quiz explanations', async () => {
  const { getCheckpointDetail } = await loadModel();

  const checkpoint = getCheckpointDetail('mission-vision-values');
  const questionText = checkpoint.quiz.questions.map((question) => `${question.prompt} ${question.explanation}`).join('\n');

  assert.equal(checkpoint.title, '使命愿景价值观');
  assert.equal(checkpoint.source.title, '醉清风企业文化标准解析2511');
  assert.equal(checkpoint.materials.length >= 4, true);
  assert.match(questionText, /让性更健康、更愉悦、更和谐/);
  assert.match(questionText, /好、强、大/);
  assert.match(questionText, /本分、用户第一/);
});

test('quiz grading supports single and multi select answers with pass threshold', async () => {
  const { gradeQuiz } = await loadModel();

  const passed = gradeQuiz('mission-vision-values', {
    q1: ['a'],
    q2: ['a'],
    q3: ['a', 'c', 'd'],
  });
  const failed = gradeQuiz('mission-vision-values', {
    q1: ['b'],
    q2: ['a'],
    q3: ['a', 'c'],
  });

  assert.equal(passed.score, 100);
  assert.equal(passed.passed, true);
  assert.equal(failed.score, 34);
  assert.equal(failed.passed, false);
  assert.deepEqual(
    failed.answers.filter((answer) => !answer.correct).map((answer) => answer.questionId),
    ['q1', 'q3'],
  );
});

test('seed quiz attempts include result copy and remediation details', async () => {
  const { savedAttempts } = await loadModel();

  const attempt = savedAttempts.find((item) => item.id === 'attempt-mission-retry');

  assert.equal(attempt.id, 'attempt-mission-retry');
  assert.equal(attempt.checkpointId, 'mission-vision-values');
  assert.equal(attempt.passed, false);
  assert.equal(attempt.resultTitle, '还差一步，再试一次');
  assert.equal(attempt.incorrectAnswers.length, 2);
});

test('not-to-do checkpoint turns the bottom-line list into case questions', async () => {
  const { getCheckpointDetail, gradeQuiz } = await loadModel();

  const checkpoint = getCheckpointDetail('not-to-do-list');
  const serialized = JSON.stringify(checkpoint);

  assert.equal(checkpoint.title, '不做清单与底线');
  assert.equal(checkpoint.source.title, '附录：宣言与不做清单');
  assert.match(serialized, /不卖口服/);
  assert.match(serialized, /不卖假货、水货、A货/);
  assert.match(serialized, /不用杠杆/);

  const result = gradeQuiz('not-to-do-list', {
    q1: ['b'],
    q2: ['a', 'c', 'd'],
    q3: ['a'],
  });
  assert.equal(result.passed, true);
});

test('admin dashboard summarizes learners and keeps per-checkpoint detail', async () => {
  const { getAdminDashboard, learningMap } = await loadModel();

  const dashboard = getAdminDashboard();
  const expectedCheckpointIds = learningMap.checkpoints.map((checkpoint) => checkpoint.id);
  const expectedTitles = new Map(learningMap.checkpoints.map((checkpoint) => [checkpoint.id, checkpoint.title]));

  assert.equal(dashboard.summary.totalLearners, 5);
  assert.equal(dashboard.summary.completedLearners, 2);
  assert.equal(dashboard.summary.atRiskLearners, 1);
  assert.equal(dashboard.learners[0].checkpoints.length, learningMap.checkpoints.length);
  assert.ok(dashboard.contentAudit);
  assert.equal(dashboard.contentAudit.checkpoints.length, learningMap.checkpoints.length);
  assert.equal(dashboard.contentAudit.summary.pendingCount >= 1, true);
  assert.equal(dashboard.contentAudit.summary.blockedCount >= 1, true);
  assert.equal(
    dashboard.contentAudit.checkpoints.find((item) => item.checkpointId === 'learning-ecosystem').reviewStatus,
    'pending_source_confirmation',
  );
  assert.equal(
    dashboard.contentAudit.checkpoints.find((item) => item.checkpointId === 'learning-ecosystem').riskHint,
    '缺正式学习生态手册/学习地图原文，待业务确认',
  );
  assert.equal(dashboard.learners.every((learner) => 'stuckCheckpointTitle' in learner), true);
  assert.equal(dashboard.learners.every((learner) => 'latestScore' in learner), true);
  assert.equal(dashboard.learners.every((learner) => 'totalAttempts' in learner), true);
  assert.equal(dashboard.learners.every((learner) => 'needsFollowUp' in learner), true);
  assert.equal(
    dashboard.learners.find((learner) => learner.status === 'needs_attention').stuckCheckpointTitle,
    '使命愿景价值观',
  );
  assert.equal(
    dashboard.learners.find((learner) => learner.status === 'needs_attention').latestScore,
    73,
  );
  for (const learner of dashboard.learners) {
    assert.deepEqual(
      learner.checkpoints.map((checkpoint) => checkpoint.checkpointId),
      expectedCheckpointIds,
    );
    for (const checkpoint of learner.checkpoints) {
      assert.equal(checkpoint.title, expectedTitles.get(checkpoint.checkpointId));
    }
  }
  assert.equal(
    dashboard.learners.some((learner) => learner.status === 'needs_attention'),
    true,
  );
});
