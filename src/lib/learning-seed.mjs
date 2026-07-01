import {
  currentLearner,
  getAdminDashboard,
  getLearningHomeState,
  learningMap,
  savedAttempts,
} from './learning-model.mjs';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeProgress(progress) {
  return {
    checkpointId: progress.checkpointId,
    status: progress.status,
    score: progress.score ?? null,
    attempts: progress.attempts ?? 0,
    completedAt: progress.completedAt ?? null,
  };
}

function learnerFromAdmin(learner) {
  return {
    id: learner.id,
    name: learner.name,
    department: learner.department,
    role: '新人学员',
    mentor: learner.mentor,
    joinedAt: '',
  };
}

export function buildInitialLearningState() {
  const home = getLearningHomeState(currentLearner.id);
  const dashboard = getAdminDashboard();
  const learners = [{ ...currentLearner }];
  const seenLearners = new Set([currentLearner.id]);
  const progressByUser = {
    [currentLearner.id]: home.progress.checkpoints.map((item) => normalizeProgress(item.progress)),
  };

  for (const learner of dashboard.learners) {
    if (!seenLearners.has(learner.id)) {
      learners.push(learnerFromAdmin(learner));
      seenLearners.add(learner.id);
    }
    progressByUser[learner.id] = learner.checkpoints.map((checkpoint) =>
      normalizeProgress({
        checkpointId: checkpoint.checkpointId,
        status: checkpoint.status,
        score: checkpoint.score,
        attempts: checkpoint.attempts,
        completedAt: checkpoint.status === 'passed' ? learner.lastActiveAt : null,
      }),
    );
  }

  return {
    learners: clone(learners),
    map: clone(learningMap),
    progressByUser: clone(progressByUser),
    attempts: savedAttempts.map((attempt) => ({
      ...clone(attempt),
      learnerId: currentLearner.id,
    })),
  };
}
