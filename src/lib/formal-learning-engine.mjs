import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_FORMAL_SEED_PATH = path.join(
  process.cwd(),
  'data',
  'learning-content',
  'backend-formal-seed.json',
);

const OBJECTIVE_TYPES = new Set(['fill_blank', 'single_choice', 'multiple_choice']);
const MANUAL_TYPES = new Set(['subjective']);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function loadFormalSeed(seedPath = DEFAULT_FORMAL_SEED_PATH) {
  return JSON.parse(fs.readFileSync(seedPath, 'utf8'));
}

export function normalizeFormalText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .trim();
}

function normalizeKeys(keys) {
  return [...(Array.isArray(keys) ? keys : [])].map((key) => String(key).trim()).filter(Boolean).sort();
}

function keysMatch(actual, expected) {
  const actualKeys = normalizeKeys(actual);
  const expectedKeys = normalizeKeys(expected);
  return actualKeys.length === expectedKeys.length && actualKeys.every((key, index) => key === expectedKeys[index]);
}

export function getFormalCheckpoint(seed, checkpointId) {
  const checkpoint = seed.checkpoints.find((item) => item.id === checkpointId);
  if (!checkpoint) {
    const error = new Error(`Unknown formal checkpoint: ${checkpointId}`);
    error.status = 404;
    throw error;
  }
  return checkpoint;
}

export function publicFormalQuestion(question) {
  const { answer, explanation, source, review, ...safeQuestion } = question;
  return clone(safeQuestion);
}

export function publicFormalCheckpoint(seed, checkpointId) {
  const checkpoint = clone(getFormalCheckpoint(seed, checkpointId));
  checkpoint.questions = checkpoint.questions.map(publicFormalQuestion);
  return checkpoint;
}

export function publicFormalLearningMap(seed) {
  return {
    id: seed.map.id,
    title: seed.map.title,
    version: seed.version,
    status: seed.status,
    signoffStatus: seed.signoffStatus,
    publishStatus: seed.publishStatus,
    passRules: clone(seed.map.passRules),
    roleRules: clone(seed.map.roleRules),
    summary: clone(seed.summary),
    stages: seed.map.stages.map((stage) => ({
      ...clone(stage),
      checkpoints: seed.checkpoints
        .filter((checkpoint) => checkpoint.stageId === stage.id)
        .map((checkpoint) => ({
          id: checkpoint.id,
          title: checkpoint.title,
          examRequired: checkpoint.examRequired,
          submissionRequired: checkpoint.submissionRequired,
          passScore: checkpoint.passScore,
          questionCount: checkpoint.questionCount,
          manualQuestionCount: checkpoint.manualQuestionCount,
          unlockRule: checkpoint.unlockRule,
          signoffStatus: checkpoint.signoffStatus,
          publishStatus: checkpoint.publishStatus,
        })),
    })),
  };
}

function validationError(message, status = 400, details) {
  const error = new Error(message);
  error.status = status;
  if (details) error.details = details;
  return error;
}

function validateFormalAnswerPayload(question, answerPayload) {
  if (!answerPayload || typeof answerPayload !== 'object') {
    throw validationError(`Question ${question.id} requires an answer payload.`);
  }

  if (question.type === 'fill_blank') {
    if (typeof answerPayload.text !== 'string' || normalizeFormalText(answerPayload.text).length === 0) {
      throw validationError(`Question ${question.id} requires text.`);
    }
    return;
  }

  if (question.type === 'single_choice') {
    const optionKeys = normalizeKeys(answerPayload.optionKeys);
    if (optionKeys.length !== 1) {
      throw validationError(`Question ${question.id} requires exactly one option key.`);
    }
    const validKeys = new Set(question.options.map((option) => option.id));
    if (optionKeys.some((key) => !validKeys.has(key))) {
      throw validationError(`Question ${question.id} contains an invalid option key.`);
    }
    return;
  }

  if (question.type === 'multiple_choice') {
    const optionKeys = normalizeKeys(answerPayload.optionKeys);
    if (optionKeys.length === 0) {
      throw validationError(`Question ${question.id} requires at least one option key.`);
    }
    const validKeys = new Set(question.options.map((option) => option.id));
    if (optionKeys.some((key) => !validKeys.has(key))) {
      throw validationError(`Question ${question.id} contains an invalid option key.`);
    }
    return;
  }

  if (question.type === 'subjective') {
    if (typeof answerPayload.text !== 'string' || answerPayload.text.trim().length === 0) {
      throw validationError(`Question ${question.id} requires subjective text.`);
    }
    return;
  }

  throw validationError(`Unsupported question type: ${question.type}`, 500);
}

function gradeFormalObjectiveQuestion(question, answerPayload) {
  if (question.type === 'fill_blank') {
    const actual = normalizeFormalText(answerPayload.text);
    const acceptedTexts = question.answer.acceptedTexts || [];
    const correct = acceptedTexts.some((text) => normalizeFormalText(text) === actual);
    return {
      questionId: question.id,
      type: question.type,
      prompt: question.prompt,
      selectedText: answerPayload.text,
      correctAnswerText: acceptedTexts[0] || '',
      correct,
      scoreAwarded: correct ? question.score : 0,
      maxScore: question.score,
      explanation: question.explanation,
    };
  }

  if (question.type === 'single_choice' || question.type === 'multiple_choice') {
    const selected = normalizeKeys(answerPayload.optionKeys);
    const correctAnswer = normalizeKeys(question.answer.optionKeys);
    const correct = keysMatch(selected, correctAnswer);
    return {
      questionId: question.id,
      type: question.type,
      prompt: question.prompt,
      selected,
      correctAnswer,
      correct,
      scoreAwarded: correct ? question.score : 0,
      maxScore: question.score,
      explanation: question.explanation,
    };
  }

  throw validationError(`Question ${question.id} is not objective.`, 500);
}

function buildManualReviewRecord(question, answerPayload) {
  return {
    questionId: question.id,
    type: question.type,
    prompt: question.prompt,
    answerText: answerPayload.text.trim(),
    maxScore: question.score,
    rubric: clone(question.answer.rubric || []),
    status: 'pending_manual_review',
    explanation: question.explanation,
  };
}

export function gradeFormalAttempt(seed, checkpointId, answersByQuestionId) {
  const checkpoint = getFormalCheckpoint(seed, checkpointId);
  if (!checkpoint.examRequired) {
    throw validationError(`Checkpoint does not require an exam: ${checkpointId}`, 409);
  }

  const answerMap = answersByQuestionId || {};
  const objectiveAnswers = [];
  const manualReviewItems = [];
  const missing = [];

  for (const question of checkpoint.questions) {
    const payload = answerMap[question.id];
    if (!payload) {
      missing.push(question.id);
      continue;
    }
    validateFormalAnswerPayload(question, payload);
    if (OBJECTIVE_TYPES.has(question.type)) {
      objectiveAnswers.push(gradeFormalObjectiveQuestion(question, payload));
    } else if (MANUAL_TYPES.has(question.type)) {
      manualReviewItems.push(buildManualReviewRecord(question, payload));
    } else {
      throw validationError(`Unsupported question type: ${question.type}`, 500);
    }
  }

  if (missing.length > 0) {
    throw validationError('All questions must be answered before submitting.', 400, { missingQuestionIds: missing });
  }

  const objectiveMaxScore = objectiveAnswers.reduce((sum, answer) => sum + answer.maxScore, 0);
  const objectiveScoreAwarded = objectiveAnswers.reduce((sum, answer) => sum + answer.scoreAwarded, 0);
  const score = objectiveMaxScore === 0 ? 0 : Math.round((objectiveScoreAwarded / objectiveMaxScore) * 100);
  const requiresManualReview = manualReviewItems.length > 0;
  const objectivePassed = score >= checkpoint.passScore;
  const assessmentStatus = !objectivePassed
    ? 'not_passed'
    : requiresManualReview
      ? 'manual_review_pending'
      : 'passed';
  const progressStatus = !objectivePassed ? 'failed' : requiresManualReview ? 'homework_pending' : 'passed';

  return {
    checkpointId,
    checkpointTitle: checkpoint.title,
    score,
    objectiveScoreAwarded,
    objectiveMaxScore,
    passScore: checkpoint.passScore,
    passed: objectivePassed && !requiresManualReview,
    objectivePassed,
    requiresManualReview,
    progressStatus,
    assessmentStatus,
    needsMentorCoaching: !objectivePassed,
    answers: objectiveAnswers,
    incorrectAnswers: objectiveAnswers.filter((answer) => !answer.correct),
    manualReviewItems,
  };
}

export function buildPerfectFormalAnswers(checkpoint) {
  const answers = {};
  for (const question of checkpoint.questions) {
    if (question.type === 'fill_blank') {
      answers[question.id] = { text: question.answer.acceptedTexts[0] };
    } else if (question.type === 'single_choice' || question.type === 'multiple_choice') {
      answers[question.id] = { optionKeys: question.answer.optionKeys };
    } else if (question.type === 'subjective') {
      answers[question.id] = { text: '我会结合本关标准，在真实岗位场景中写出具体行动，并按复核意见改进。' };
    }
  }
  return answers;
}

export function buildFailedFormalAnswers(checkpoint) {
  const answers = {};
  for (const question of checkpoint.questions) {
    if (question.type === 'fill_blank') {
      answers[question.id] = { text: '__wrong__' };
    } else if (question.type === 'single_choice' || question.type === 'multiple_choice') {
      const wrongKey = question.options.find((option) => !(question.answer.optionKeys || []).includes(option.id))?.id;
      answers[question.id] = { optionKeys: wrongKey ? [wrongKey] : [] };
    } else if (question.type === 'subjective') {
      answers[question.id] = { text: '需要复核。' };
    }
  }
  return answers;
}
