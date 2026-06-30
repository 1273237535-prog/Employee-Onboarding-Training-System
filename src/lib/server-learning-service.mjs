import { getCurrentUser } from './auth.mjs';
import { buildContentAudit } from './learning-model.mjs';
import { getLearningStore, createMemoryLearningStore } from './storage/learning-store.mjs';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeAnswer(answer) {
  return [...(answer ?? [])].sort();
}

function answersMatch(selected, expected) {
  const selectedIds = normalizeAnswer(selected);
  const expectedIds = normalizeAnswer(expected);
  return selectedIds.length === expectedIds.length && selectedIds.every((id, index) => id === expectedIds[index]);
}

function publicQuestion(question) {
  const { answer, explanation, review, answerReview, explanationReview, ...safeQuestion } = question;
  return clone(safeQuestion);
}

function publicCheckpoint(checkpoint, { includeAnswers = true } = {}) {
  const next = clone(checkpoint);
  if (!includeAnswers) {
    next.quiz = {
      ...next.quiz,
      questions: next.quiz.questions.map(publicQuestion),
    };
  }
  return next;
}

function getUserProgress(state, userId) {
  if (!state.progressByUser[userId]) {
    state.progressByUser[userId] = state.map.checkpoints.map((checkpoint, index) => ({
      checkpointId: checkpoint.id,
      status: index === 0 ? 'in_progress' : 'locked',
      score: null,
      attempts: 0,
      completedAt: null,
    }));
  }
  return state.progressByUser[userId];
}

function getCheckpoint(state, checkpointId) {
  const checkpoint = state.map.checkpoints.find((item) => item.id === checkpointId);
  if (!checkpoint) {
    const error = new Error(`Unknown checkpoint: ${checkpointId}`);
    error.status = 404;
    throw error;
  }
  return checkpoint;
}

function getProgressItem(state, userId, checkpointId) {
  const progress = getUserProgress(state, userId).find((item) => item.checkpointId === checkpointId);
  if (!progress) {
    const error = new Error(`Unknown checkpoint progress: ${checkpointId}`);
    error.status = 404;
    throw error;
  }
  return progress;
}

function formatTime(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}

function statusForLearner(progress) {
  if (progress.every((item) => item.status === 'passed')) return 'completed';
  if (progress.some((item) => item.status === 'failed')) return 'needs_attention';
  if (progress.some((item) => item.status === 'passed' || item.status === 'in_progress')) return 'in_progress';
  return 'not_started';
}

function averageScore(progress) {
  const scored = progress.filter((item) => typeof item.score === 'number');
  if (scored.length === 0) return null;
  return Math.round(scored.reduce((sum, item) => sum + item.score, 0) / scored.length);
}

function buildHomeState(state, user) {
  const progress = getUserProgress(state, user.id);
  const completedCount = progress.filter((item) => item.status === 'passed').length;
  const totalCount = state.map.checkpoints.length;
  const nextProgress =
    progress.find((item) => item.status === 'in_progress' || item.status === 'not_started' || item.status === 'failed') ??
    progress.find((item) => item.status !== 'passed');
  const nextCheckpoint = nextProgress ? getCheckpoint(state, nextProgress.checkpointId) : state.map.checkpoints.at(-1);

  return {
    learner: clone(user),
    map: clone(state.map),
    progress: {
      completedCount,
      totalCount,
      percent: Math.round((completedCount / totalCount) * 100),
      checkpoints: progress.map((item) => ({
        ...publicCheckpoint(getCheckpoint(state, item.checkpointId)),
        progress: clone(item),
      })),
    },
    nextCheckpoint: publicCheckpoint(nextCheckpoint),
  };
}

function buildDashboard(state) {
  const learners = state.learners.map((learner) => {
    const progress = getUserProgress(state, learner.id);
    const completed = progress.filter((item) => item.status === 'passed').length;
    const failed = progress.find((item) => item.status === 'failed');
    const active = progress.find((item) => item.status === 'in_progress');
    const notStarted = progress.find((item) => item.status === 'not_started');
    const firstLocked = progress.find((item) => item.status === 'locked');
    const stuckCheckpoint = failed ?? active ?? notStarted ?? firstLocked ?? null;
    const scored = progress.filter((item) => typeof item.score === 'number');
    const latest = progress
      .map((item) => item.completedAt)
      .filter(Boolean)
      .at(-1);

    return {
      id: learner.id,
      name: learner.name,
      department: learner.department,
      mentor: learner.mentor,
      progressPercent: Math.round((completed / state.map.checkpoints.length) * 100),
      averageScore: averageScore(progress),
      status: statusForLearner(progress),
      lastActiveAt: latest || '尚未开始',
      stuckCheckpointId: stuckCheckpoint?.checkpointId ?? null,
      stuckCheckpointTitle: stuckCheckpoint ? getCheckpoint(state, stuckCheckpoint.checkpointId).title : '全部通关',
      latestScore: scored.length > 0 ? scored.at(-1).score : null,
      totalAttempts: progress.reduce((sum, item) => sum + (item.attempts ?? 0), 0),
      needsFollowUp: progress.some((item) => item.status === 'failed'),
      checkpoints: progress.map((item) => ({
        checkpointId: item.checkpointId,
        title: getCheckpoint(state, item.checkpointId).title,
        moduleType: getCheckpoint(state, item.checkpointId).moduleType,
        status: item.status,
        score: item.score,
        attempts: item.attempts,
      })),
    };
  });
  const completedLearners = learners.filter((learner) => learner.status === 'completed').length;
  const atRiskLearners = learners.filter((learner) => learner.status === 'needs_attention').length;
  const scoredLearners = learners.filter((learner) => typeof learner.averageScore === 'number');

  return {
    summary: {
      totalLearners: learners.length,
      completedLearners,
      atRiskLearners,
      completionRate: Math.round((completedLearners / learners.length) * 100),
      averageScore:
        scoredLearners.length === 0
          ? null
          : Math.round(scoredLearners.reduce((sum, learner) => sum + learner.averageScore, 0) / scoredLearners.length),
    },
    contentAudit: buildContentAudit(state.map),
    learners,
  };
}

function validateSelections(checkpoint, selections) {
  for (const question of checkpoint.quiz.questions) {
    const selected = selections?.[question.id];
    if (!Array.isArray(selected) || selected.length === 0) {
      const error = new Error('All questions must be answered before submitting.');
      error.status = 400;
      throw error;
    }
    const validOptionIds = new Set(question.options.map((option) => option.id));
    if (selected.some((optionId) => !validOptionIds.has(optionId))) {
      const error = new Error(`Invalid option selected for question ${question.id}.`);
      error.status = 400;
      throw error;
    }
    if (question.type === 'single' && selected.length !== 1) {
      const error = new Error(`Question ${question.id} requires exactly one answer.`);
      error.status = 400;
      throw error;
    }
  }
}

export function createLearningService({
  store = getLearningStore(),
  user,
  now = () => new Date(),
  idFactory = () => `attempt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
} = {}) {
  async function resolveUser() {
    return user || getCurrentUser();
  }

  return {
    async getLearningHome() {
      const currentUser = await resolveUser();
      const state = await store.read();
      return buildHomeState(state, currentUser);
    },

    async getCheckpoint(checkpointId) {
      const currentUser = await resolveUser();
      const state = await store.read();
      const checkpoint = publicCheckpoint(getCheckpoint(state, checkpointId));
      checkpoint.status = getProgressItem(state, currentUser.id, checkpointId).status;
      return checkpoint;
    },

    async getQuiz(checkpointId) {
      const currentUser = await resolveUser();
      const state = await store.read();
      const progress = getProgressItem(state, currentUser.id, checkpointId);
      if (progress.status === 'locked') {
        const error = new Error('Checkpoint is locked.');
        error.status = 403;
        throw error;
      }
      return publicCheckpoint(getCheckpoint(state, checkpointId), { includeAnswers: false });
    },

    async submitAttempt(checkpointId, selections) {
      const currentUser = await resolveUser();
      let savedAttempt;

      await store.update((state) => {
        const checkpoint = getCheckpoint(state, checkpointId);
        const progress = getProgressItem(state, currentUser.id, checkpointId);
        if (progress.status === 'locked') {
          const error = new Error('Checkpoint is locked.');
          error.status = 403;
          throw error;
        }
        validateSelections(checkpoint, selections);

        const answers = checkpoint.quiz.questions.map((question) => {
          const selected = normalizeAnswer(selections[question.id]);
          const correct = answersMatch(selected, question.answer);
          return {
            questionId: question.id,
            prompt: question.prompt,
            selected,
            correctAnswer: normalizeAnswer(question.answer),
            correct,
            explanation: question.explanation,
          };
        });
        const correctCount = answers.filter((answer) => answer.correct).length;
        const score = Math.ceil((correctCount / answers.length) * 100);
        const passed = score >= checkpoint.passScore;
        const submittedAt = formatTime(now());
        const incorrectAnswers = answers.filter((answer) => !answer.correct);

        savedAttempt = {
          id: idFactory(),
          learnerId: currentUser.id,
          learnerName: currentUser.name,
          checkpointId,
          checkpointTitle: checkpoint.title,
          score,
          passScore: checkpoint.passScore,
          passed,
          submittedAt,
          resultTitle: passed ? '已达标，关卡通过' : '还差一步，再试一次',
          resultCopy: passed
            ? '你已经达到本关通关线，可以返回学习地图进入下一关。'
            : '建议回到学习材料，复习下方错题对应的知识点后再测一次。',
          answers,
          incorrectAnswers,
        };

        state.attempts.unshift(savedAttempt);
        progress.status = passed ? 'passed' : 'failed';
        progress.score = Math.max(progress.score ?? 0, score);
        progress.attempts = (progress.attempts ?? 0) + 1;
        progress.completedAt = passed ? submittedAt : progress.completedAt;

        if (passed) {
          const ordered = [...state.map.checkpoints].sort((a, b) => a.order - b.order);
          const currentIndex = ordered.findIndex((item) => item.id === checkpointId);
          const nextCheckpoint = ordered[currentIndex + 1];
          if (nextCheckpoint) {
            const nextProgress = getProgressItem(state, currentUser.id, nextCheckpoint.id);
            if (nextProgress.status === 'locked' || nextProgress.status === 'not_started') {
              nextProgress.status = 'in_progress';
            }
          }
        }

        return state;
      });

      return clone(savedAttempt);
    },

    async getAttempt(attemptId) {
      const currentUser = await resolveUser();
      const state = await store.read();
      const attempt = state.attempts.find(
        (item) => item.id === attemptId && (!item.learnerId || item.learnerId === currentUser.id),
      );
      return attempt ? clone(attempt) : null;
    },

    async getAdminDashboard() {
      const state = await store.read();
      return buildDashboard(state);
    },
  };
}

export function getServerLearningService(options = {}) {
  return createLearningService(options);
}

export { createMemoryLearningStore };
