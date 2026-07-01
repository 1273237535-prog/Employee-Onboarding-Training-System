const fs = require("fs");
const path = require("path");

const DEFAULT_SEED_PATH = path.join("data", "learning-content", "backend-formal-seed.json");

const OBJECTIVE_TYPES = new Set(["fill_blank", "single_choice", "multiple_choice"]);
const MANUAL_TYPES = new Set(["subjective"]);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadFormalSeed(seedPath = DEFAULT_SEED_PATH) {
  return JSON.parse(fs.readFileSync(seedPath, "utf8"));
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/\s+/g, "")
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

function getCheckpoint(seed, checkpointId) {
  const checkpoint = seed.checkpoints.find((item) => item.id === checkpointId);
  if (!checkpoint) {
    const error = new Error(`Unknown checkpoint: ${checkpointId}`);
    error.status = 404;
    throw error;
  }
  return checkpoint;
}

function publicQuestion(question) {
  const { answer, explanation, source, review, ...safeQuestion } = question;
  return clone(safeQuestion);
}

function publicCheckpoint(seed, checkpointId) {
  const checkpoint = clone(getCheckpoint(seed, checkpointId));
  checkpoint.questions = checkpoint.questions.map(publicQuestion);
  return checkpoint;
}

function publicLearningMap(seed) {
  return {
    id: seed.map.id,
    title: seed.map.title,
    version: seed.version,
    status: seed.status,
    signoffStatus: seed.signoffStatus,
    publishStatus: seed.publishStatus,
    passRules: clone(seed.map.passRules),
    roleRules: clone(seed.map.roleRules),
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
          publishStatus: checkpoint.publishStatus
        }))
    }))
  };
}

function validateAnswerPayload(question, answerPayload) {
  if (!answerPayload || typeof answerPayload !== "object") {
    throw new Error(`Question ${question.id} requires an answer payload.`);
  }

  if (question.type === "fill_blank") {
    if (typeof answerPayload.text !== "string" || normalizeText(answerPayload.text).length === 0) {
      throw new Error(`Question ${question.id} requires text.`);
    }
    return;
  }

  if (question.type === "single_choice") {
    const optionKeys = normalizeKeys(answerPayload.optionKeys);
    if (optionKeys.length !== 1) {
      throw new Error(`Question ${question.id} requires exactly one option key.`);
    }
    const validKeys = new Set(question.options.map((option) => option.id));
    if (optionKeys.some((key) => !validKeys.has(key))) {
      throw new Error(`Question ${question.id} contains an invalid option key.`);
    }
    return;
  }

  if (question.type === "multiple_choice") {
    const optionKeys = normalizeKeys(answerPayload.optionKeys);
    if (optionKeys.length === 0) {
      throw new Error(`Question ${question.id} requires at least one option key.`);
    }
    const validKeys = new Set(question.options.map((option) => option.id));
    if (optionKeys.some((key) => !validKeys.has(key))) {
      throw new Error(`Question ${question.id} contains an invalid option key.`);
    }
    return;
  }

  if (question.type === "subjective") {
    if (typeof answerPayload.text !== "string" || answerPayload.text.trim().length === 0) {
      throw new Error(`Question ${question.id} requires subjective text.`);
    }
    return;
  }

  throw new Error(`Unsupported question type: ${question.type}`);
}

function gradeObjectiveQuestion(question, answerPayload) {
  if (question.type === "fill_blank") {
    const actual = normalizeText(answerPayload.text);
    const acceptedTexts = question.answer.acceptedTexts || [];
    const correct = acceptedTexts.some((text) => normalizeText(text) === actual);
    return {
      questionId: question.id,
      type: question.type,
      prompt: question.prompt,
      selectedText: answerPayload.text,
      correctAnswerText: acceptedTexts[0] || "",
      correct,
      scoreAwarded: correct ? question.score : 0,
      maxScore: question.score,
      explanation: question.explanation
    };
  }

  if (question.type === "single_choice" || question.type === "multiple_choice") {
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
      explanation: question.explanation
    };
  }

  throw new Error(`Question ${question.id} is not objective.`);
}

function buildManualReviewRecord(question, answerPayload) {
  return {
    questionId: question.id,
    type: question.type,
    prompt: question.prompt,
    answerText: answerPayload.text.trim(),
    maxScore: question.score,
    rubric: clone(question.answer.rubric || []),
    status: "pending_manual_review",
    explanation: question.explanation
  };
}

function gradeAttempt(seed, checkpointId, answersByQuestionId) {
  const checkpoint = getCheckpoint(seed, checkpointId);
  if (!checkpoint.examRequired) {
    const error = new Error(`Checkpoint does not require an exam: ${checkpointId}`);
    error.status = 409;
    throw error;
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
    validateAnswerPayload(question, payload);
    if (OBJECTIVE_TYPES.has(question.type)) {
      objectiveAnswers.push(gradeObjectiveQuestion(question, payload));
    } else if (MANUAL_TYPES.has(question.type)) {
      manualReviewItems.push(buildManualReviewRecord(question, payload));
    } else {
      throw new Error(`Unsupported question type: ${question.type}`);
    }
  }

  if (missing.length > 0) {
    const error = new Error("All questions must be answered before submitting.");
    error.status = 400;
    error.details = { missingQuestionIds: missing };
    throw error;
  }

  const objectiveMaxScore = objectiveAnswers.reduce((sum, answer) => sum + answer.maxScore, 0);
  const objectiveScoreAwarded = objectiveAnswers.reduce((sum, answer) => sum + answer.scoreAwarded, 0);
  const objectiveScorePercent =
    objectiveMaxScore === 0 ? 0 : Math.round((objectiveScoreAwarded / objectiveMaxScore) * 100);
  const requiresManualReview = manualReviewItems.length > 0;
  const objectivePassed = objectiveScorePercent >= checkpoint.passScore;
  const assessmentStatus = !objectivePassed
    ? "not_passed"
    : requiresManualReview
      ? "manual_review_pending"
      : "passed";
  const progressStatus = !objectivePassed
    ? "failed"
    : requiresManualReview
      ? "homework_pending"
      : "passed";

  return {
    checkpointId,
    checkpointTitle: checkpoint.title,
    score: objectiveScorePercent,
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
    manualReviewItems
  };
}

function buildPerfectObjectiveAnswers(checkpoint) {
  const answers = {};
  for (const question of checkpoint.questions) {
    if (question.type === "fill_blank") {
      answers[question.id] = { text: question.answer.acceptedTexts[0] };
    } else if (question.type === "single_choice" || question.type === "multiple_choice") {
      answers[question.id] = { optionKeys: question.answer.optionKeys };
    } else if (question.type === "subjective") {
      answers[question.id] = { text: "我会结合本关标准，在真实岗位场景中写出具体行动，并按复核意见改进。" };
    }
  }
  return answers;
}

function buildIntentionallyFailedAnswers(checkpoint) {
  const answers = {};
  for (const question of checkpoint.questions) {
    if (question.type === "fill_blank") {
      answers[question.id] = { text: "__wrong__" };
    } else if (question.type === "single_choice" || question.type === "multiple_choice") {
      const wrongKey = question.options.find((option) => !(question.answer.optionKeys || []).includes(option.id))?.id;
      answers[question.id] = { optionKeys: wrongKey ? [wrongKey] : [] };
    } else if (question.type === "subjective") {
      answers[question.id] = { text: "需要复核。" };
    }
  }
  return answers;
}

function runCli() {
  const seed = loadFormalSeed(process.argv[2] || DEFAULT_SEED_PATH);
  const firstExam = seed.checkpoints.find((checkpoint) => checkpoint.examRequired);
  const firstManual = seed.checkpoints.find((checkpoint) => checkpoint.manualQuestionCount > 0);
  const firstPass = gradeAttempt(seed, firstExam.id, buildPerfectObjectiveAnswers(firstExam));
  const manualPass = gradeAttempt(seed, firstManual.id, buildPerfectObjectiveAnswers(firstManual));
  const failed = gradeAttempt(seed, firstExam.id, buildIntentionallyFailedAnswers(firstExam));

  console.log(
    JSON.stringify(
      {
        mapTitle: seed.map.title,
        publicStageCount: publicLearningMap(seed).stages.length,
        firstExam: {
          checkpointId: firstPass.checkpointId,
          score: firstPass.score,
          assessmentStatus: firstPass.assessmentStatus,
          sensitiveFieldLeakage: ["answer", "explanation", "source", "review"].some(
            (field) => field in publicCheckpoint(seed, firstExam.id).questions[0]
          )
        },
        manualReview: {
          checkpointId: manualPass.checkpointId,
          score: manualPass.score,
          assessmentStatus: manualPass.assessmentStatus,
          manualReviewItems: manualPass.manualReviewItems.length
        },
        failed: {
          checkpointId: failed.checkpointId,
          score: failed.score,
          assessmentStatus: failed.assessmentStatus,
          incorrectAnswers: failed.incorrectAnswers.length
        }
      },
      null,
      2
    )
  );
}

if (require.main === module) {
  runCli();
}

module.exports = {
  DEFAULT_SEED_PATH,
  loadFormalSeed,
  normalizeText,
  publicLearningMap,
  publicCheckpoint,
  gradeAttempt,
  buildPerfectObjectiveAnswers,
  buildIntentionallyFailedAnswers
};
