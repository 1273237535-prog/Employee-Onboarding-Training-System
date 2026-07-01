import { assertAdminUser, getCurrentUser } from './auth.mjs';
import {
  gradeFormalAttempt,
  publicFormalCheckpoint,
  publicFormalLearningMap,
} from './formal-learning-engine.mjs';
import { loadFormalSeedForEnvironment } from './formal-seed-source.mjs';
import { getFormalAttemptStore } from './formal-attempt-store.mjs';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function formatTime(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}

function initialProgressFor(seed) {
  let firstExamSeen = false;
  return seed.checkpoints.map((checkpoint) => {
    const isFirstOpenCheckpoint = checkpoint.examRequired && !firstExamSeen;
    if (isFirstOpenCheckpoint) firstExamSeen = true;
    return {
      checkpointId: checkpoint.id,
      status: checkpoint.examRequired ? (isFirstOpenCheckpoint ? 'in_progress' : 'locked') : 'not_started',
      score: null,
      attempts: 0,
      completedAt: null,
      requiresManualReview: checkpoint.manualQuestionCount > 0,
    };
  });
}

function attemptsForUser(state, userId) {
  return (state.attempts || []).filter((attempt) => !attempt.learnerId || attempt.learnerId === userId);
}

function buildProgressFromAttempts(seed, attempts) {
  const attemptsByCheckpoint = new Map();
  for (const attempt of attempts) {
    if (!attemptsByCheckpoint.has(attempt.checkpointId)) {
      attemptsByCheckpoint.set(attempt.checkpointId, []);
    }
    attemptsByCheckpoint.get(attempt.checkpointId).push(attempt);
  }

  let nextExamUnlocked = true;
  return seed.checkpoints.map((checkpoint) => {
    const checkpointAttempts = attemptsByCheckpoint.get(checkpoint.id) || [];
    const passedAttempt = checkpointAttempts.find(
      (attempt) => attempt.passed || attempt.assessmentStatus === 'passed' || attempt.progressStatus === 'passed',
    );
    const latestAttempt = checkpointAttempts[0] || null;
    const score =
      checkpointAttempts.length === 0
        ? null
        : Math.max(...checkpointAttempts.map((attempt) => (typeof attempt.score === 'number' ? attempt.score : 0)));

    let status = checkpoint.examRequired ? 'locked' : 'not_started';
    if (checkpoint.examRequired) {
      if (passedAttempt) {
        status = 'passed';
      } else if (latestAttempt?.progressStatus) {
        status = latestAttempt.progressStatus;
      } else if (latestAttempt) {
        status = latestAttempt.passed ? 'passed' : 'failed';
      } else if (nextExamUnlocked) {
        status = 'in_progress';
      }

      if (status !== 'passed') {
        nextExamUnlocked = false;
      }
    }

    return {
      checkpointId: checkpoint.id,
      status,
      score,
      attempts: checkpointAttempts.length,
      completedAt: passedAttempt?.submittedAt || null,
      requiresManualReview: checkpoint.manualQuestionCount > 0 || Boolean(latestAttempt?.requiresManualReview),
    };
  });
}

function nextActionCheckpoint(map) {
  return (
    map.stages
      .flatMap((stage) => stage.checkpoints)
      .find(
        (checkpoint) =>
          checkpoint.examRequired &&
          ['failed', 'homework_returned', 'homework_pending', 'in_progress'].includes(checkpoint.progress.status),
      ) ?? null
  );
}

function buildHome(seed, user, attempts = []) {
  const progress = attempts.length > 0 ? buildProgressFromAttempts(seed, attempts) : initialProgressFor(seed);
  const map = publicFormalLearningMap(seed);
  const progressById = new Map(progress.map((item) => [item.checkpointId, item]));
  map.stages = map.stages.map((stage) => ({
    ...stage,
    checkpoints: stage.checkpoints.map((checkpoint) => ({
      ...checkpoint,
      progress: clone(progressById.get(checkpoint.id)),
    })),
  }));

  return {
    learner: clone(user),
    map,
    progress: {
      completedCount: progress.filter((item) => item.status === 'passed').length,
      totalCount: seed.summary.examCheckpointCount,
      percent: Math.round((progress.filter((item) => item.status === 'passed').length / seed.summary.examCheckpointCount) * 100),
      checkpoints: progress,
    },
    nextCheckpoint: nextActionCheckpoint(map),
  };
}

export function createFormalLearningService({
  seed = loadFormalSeedForEnvironment(),
  store = getFormalAttemptStore(),
  user,
  now = () => new Date(),
  idFactory = () => `formal-attempt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  reviewIdFactory = (attemptId, questionId) => `${attemptId}-${questionId}`,
} = {}) {
  async function resolveUser() {
    return user || getCurrentUser();
  }

  async function resolveAdminUser() {
    return assertAdminUser(await resolveUser());
  }

  return {
    async getHome() {
      const currentUser = await resolveUser();
      const state = await store.read();
      return buildHome(seed, currentUser, attemptsForUser(state, currentUser.id));
    },

    async getCheckpoint(checkpointId) {
      const currentUser = await resolveUser();
      const state = await store.read();
      const checkpoint = publicFormalCheckpoint(seed, checkpointId);
      checkpoint.progress = buildProgressFromAttempts(seed, attemptsForUser(state, currentUser.id)).find(
        (item) => item.checkpointId === checkpointId,
      );
      return checkpoint;
    },

    async getQuiz(checkpointId) {
      const currentUser = await resolveUser();
      const state = await store.read();
      const checkpoint = publicFormalCheckpoint(seed, checkpointId);
      if (!checkpoint.examRequired) {
        const error = new Error(`Checkpoint does not require an exam: ${checkpointId}`);
        error.status = 409;
        throw error;
      }
      const progress = buildProgressFromAttempts(seed, attemptsForUser(state, currentUser.id)).find(
        (item) => item.checkpointId === checkpointId,
      );
      if (progress?.status === 'locked') {
        const error = new Error('Checkpoint is locked.');
        error.status = 403;
        throw error;
      }
      if (progress?.status === 'homework_pending') {
        const error = new Error('Manual review is still pending.');
        error.status = 409;
        throw error;
      }
      return checkpoint;
    },

    async submitAttempt(checkpointId, answers) {
      const currentUser = await resolveUser();
      let attempt;

      await store.update((state) => {
        if (!Array.isArray(state.attempts)) state.attempts = [];
        if (!Array.isArray(state.manualReviewItems)) state.manualReviewItems = [];
        const progress = buildProgressFromAttempts(seed, attemptsForUser(state, currentUser.id)).find(
          (item) => item.checkpointId === checkpointId,
        );
        if (progress?.status === 'locked') {
          const error = new Error('Checkpoint is locked.');
          error.status = 403;
          throw error;
        }
        if (progress?.status === 'homework_pending') {
          const error = new Error('Manual review is still pending.');
          error.status = 409;
          throw error;
        }

        const graded = gradeFormalAttempt(seed, checkpointId, answers);
        const submittedAt = formatTime(now());
        const id = idFactory();
        const reviewItems = graded.manualReviewItems.map((item) => ({
          id: reviewIdFactory(id, item.questionId),
          attemptId: id,
          userId: currentUser.id,
          learnerName: currentUser.name,
          checkpointId,
          checkpointTitle: graded.checkpointTitle,
          submittedAt,
          reviewedAt: null,
          reviewerId: null,
          reviewerName: null,
          reviewComment: null,
          scoreAwarded: null,
          ...item,
        }));
        attempt = {
          id,
          attemptId: id,
          learnerId: currentUser.id,
          learnerName: currentUser.name,
          submittedAt,
          ...graded,
          manualReviewItems: reviewItems,
        };
        state.attempts.unshift(attempt);
        state.manualReviewItems.unshift(...reviewItems);
        return state;
      });

      return clone(attempt);
    },

    async getAttempt(attemptId) {
      const currentUser = await resolveUser();
      const state = await store.read();
      const attempt = (state.attempts || []).find(
        (item) => item.id === attemptId && (!item.learnerId || item.learnerId === currentUser.id),
      );
      return attempt ? clone(attempt) : null;
    },

    async listManualReviews({ status } = {}) {
      await resolveAdminUser();
      const state = await store.read();
      return (state.manualReviewItems || []).filter((item) => !status || item.status === status).map(clone);
    },

    async reviewManualReview(reviewId, body) {
      if (!['approved', 'returned'].includes(body?.status)) {
        const error = new Error('Manual review status must be approved or returned.');
        error.status = 400;
        throw error;
      }

      const currentUser = await resolveAdminUser();
      let reviewedItem;
      let reviewedAttempt;

      await store.update((state) => {
        if (!Array.isArray(state.attempts)) state.attempts = [];
        if (!Array.isArray(state.manualReviewItems)) state.manualReviewItems = [];
        const item = state.manualReviewItems.find((entry) => entry.id === reviewId);
        if (!item) {
          const error = new Error('Manual review item not found.');
          error.status = 404;
          throw error;
        }

        item.status = body.status;
        item.scoreAwarded = typeof body.scoreAwarded === 'number' ? body.scoreAwarded : item.scoreAwarded;
        item.reviewComment = body.reviewComment || '';
        item.reviewerId = currentUser.id;
        item.reviewerName = currentUser.name;
        item.reviewedAt = formatTime(now());
        reviewedItem = item;

        const attempt = state.attempts.find((entry) => entry.id === item.attemptId);
        if (attempt) {
          const attemptReviews = state.manualReviewItems.filter((entry) => entry.attemptId === attempt.id);
          const hasReturned = attemptReviews.some((entry) => entry.status === 'returned');
          const allApproved = attemptReviews.length > 0 && attemptReviews.every((entry) => entry.status === 'approved');
          if (hasReturned) {
            attempt.passed = false;
            attempt.assessmentStatus = 'manual_review_returned';
            attempt.progressStatus = 'homework_returned';
          } else if (allApproved) {
            attempt.passed = true;
            attempt.assessmentStatus = 'passed';
            attempt.progressStatus = 'passed';
          }
          attempt.manualReviewItems = attemptReviews;
          reviewedAttempt = attempt;
        }

        return state;
      });

      return { item: clone(reviewedItem), attempt: reviewedAttempt ? clone(reviewedAttempt) : null };
    },
  };
}

export function getServerFormalLearningService(options = {}) {
  return createFormalLearningService(options);
}
