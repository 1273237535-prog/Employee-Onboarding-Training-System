const fs = require("fs");
const path = require("path");

const CONTENT_DIR = path.join("data", "learning-content");
const DEFAULT_MAP_PATH = path.join(CONTENT_DIR, "learning-map.json");
const DEFAULT_BANK_PATH = path.join(CONTENT_DIR, "question-bank-draft.json");
const DEFAULT_REPORT_PATH = path.join(CONTENT_DIR, "validation-report.json");

const REQUIRED_EXAM_CHECKPOINTS = [
  "lianqi-company-profile",
  "lianqi-brand-overview",
  "lianqi-development-history",
  "lianqi-culture",
  "zhuji-proactive",
  "zhuji-passion",
  "zhuji-structured-thinking",
  "zhuji-personal-efficiency",
  "zhuji-customer-service",
  "zhuji-operations",
  "jindan-business-system",
  "jindan-culture-subtle",
  "jindan-org-development",
  "jindan-product-business",
  "jindan-management",
  "jindan-user-first",
  "yuanying-effective-manager",
  "yuanying-good-to-great",
  "yuanying-built-to-last"
];

const REQUIRED_NON_EXAM_CHECKPOINTS = [
  "intro-pass-manual-rules",
  "continuous-learning-record"
];

const REQUIRED_TYPES = ["fill_blank", "single_choice", "multiple_choice"];
const DRAFT_SIGNOFF = "draft_pending_business_signoff";
const FORMAL_SIGNOFF = "business_approved";
const FORMAL_STATUS = "formal_exam_ready";

function parseArgs(argv) {
  const args = {
    mapPath: process.env.LEARNING_MAP_FILE || DEFAULT_MAP_PATH,
    bankPath: process.env.LEARNING_BANK_FILE || DEFAULT_BANK_PATH,
    reportPath: process.env.LEARNING_VALIDATION_REPORT || DEFAULT_REPORT_PATH,
    expectedSignoff: process.env.EXPECTED_SIGNOFF_STATUS || null
  };

  for (let index = 2; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--bank") {
      args.bankPath = path.normalize(argv[index + 1]);
      index += 1;
    } else if (arg === "--map") {
      args.mapPath = path.normalize(argv[index + 1]);
      index += 1;
    } else if (arg === "--report") {
      args.reportPath = path.normalize(argv[index + 1]);
      index += 1;
    } else if (arg === "--expected-signoff") {
      args.expectedSignoff = argv[index + 1];
      index += 1;
    } else {
      fail(`Unknown argument: ${arg}`);
    }
  }

  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function fail(message, details) {
  const suffix = details ? `\n${JSON.stringify(details, null, 2)}` : "";
  throw new Error(`${message}${suffix}`);
}

function groupQuestions(questions) {
  const byCheckpoint = new Map();
  for (const question of questions) {
    if (!byCheckpoint.has(question.checkpointId)) byCheckpoint.set(question.checkpointId, []);
    byCheckpoint.get(question.checkpointId).push(question);
  }
  return byCheckpoint;
}

function checkpointMap(learningMap) {
  const checkpoints = new Map();
  for (const stage of learningMap.stages) {
    for (const checkpoint of stage.checkpoints || []) {
      checkpoints.set(checkpoint.checkpointId, { stage, checkpoint });
    }
  }
  return checkpoints;
}

function assertMapCoverage(checkpoints) {
  for (const id of REQUIRED_EXAM_CHECKPOINTS) {
    const record = checkpoints.get(id);
    if (!record) fail(`Missing exam checkpoint: ${id}`);
    if (!record.checkpoint.examRequired) fail(`Checkpoint should require exam: ${id}`);
  }
  for (const id of REQUIRED_NON_EXAM_CHECKPOINTS) {
    const record = checkpoints.get(id);
    if (!record) fail(`Missing non-exam checkpoint: ${id}`);
    if (record.checkpoint.examRequired) fail(`Checkpoint should not require exam: ${id}`);
  }
}

function inferExpectedSignoff(questionBank, explicitExpectedSignoff) {
  if (explicitExpectedSignoff) return explicitExpectedSignoff;
  if (questionBank.status === FORMAL_STATUS) return FORMAL_SIGNOFF;
  return DRAFT_SIGNOFF;
}

function assertQuestionPolicy(checkpoints, byCheckpoint, expectedSignoff) {
  for (const id of REQUIRED_EXAM_CHECKPOINTS) {
    const record = checkpoints.get(id);
    const questions = byCheckpoint.get(id) || [];
    if (questions.length < 15) {
      fail(`Checkpoint ${id} has fewer than 15 questions`, { count: questions.length });
    }

    const types = new Set(questions.map((question) => question.type));
    for (const type of REQUIRED_TYPES) {
      if (!types.has(type)) fail(`Checkpoint ${id} is missing required question type: ${type}`);
    }

    const subjectiveCount = questions.filter((question) => question.type === "subjective").length;
    if (subjectiveCount > 3) {
      fail(`Checkpoint ${id} has more than 3 subjective questions`, { subjectiveCount });
    }

    const allowedSources = new Set(record.checkpoint.sourceDocs);
    for (const question of questions) {
      if (!allowedSources.has(question.sourceDoc)) {
        fail(`Question source is not allowed for checkpoint ${id}`, {
          questionId: question.questionId,
          sourceDoc: question.sourceDoc,
          allowedSources: [...allowedSources]
        });
      }
      if (question.signoffStatus !== expectedSignoff) {
        fail(`Question has unexpected signoff status`, {
          questionId: question.questionId,
          signoffStatus: question.signoffStatus,
          expectedSignoff
        });
      }
      if (expectedSignoff === FORMAL_SIGNOFF && question.publishStatus !== FORMAL_STATUS) {
        fail(`Formal question is not marked as formal exam ready`, {
          questionId: question.questionId,
          publishStatus: question.publishStatus
        });
      }
      if (!question.sourceSection || !question.sourceStatus) {
        fail(`Question is missing source trace fields`, { questionId: question.questionId });
      }
    }
  }
}

function assertNoQuestionsForNonExam(byCheckpoint) {
  for (const id of REQUIRED_NON_EXAM_CHECKPOINTS) {
    const count = (byCheckpoint.get(id) || []).length;
    if (count > 0) fail(`Non-exam checkpoint should not have objective questions: ${id}`, { count });
  }
}

function buildReport(learningMap, questionBank, byCheckpoint, expectedSignoff) {
  const byCheckpointReport = {};
  for (const id of REQUIRED_EXAM_CHECKPOINTS) {
    const questions = byCheckpoint.get(id) || [];
    byCheckpointReport[id] = {
      total: questions.length,
      fill_blank: questions.filter((question) => question.type === "fill_blank").length,
      single_choice: questions.filter((question) => question.type === "single_choice").length,
      multiple_choice: questions.filter((question) => question.type === "multiple_choice").length,
      subjective: questions.filter((question) => question.type === "subjective").length
    };
  }
  return {
    validatedAt: new Date().toISOString(),
    mapVersion: learningMap.version,
    questionBankVersion: questionBank.version,
    questionBankStatus: questionBank.status,
    expectedSignoff,
    examCheckpointCount: REQUIRED_EXAM_CHECKPOINTS.length,
    totalQuestionCount: questionBank.questions.length,
    status: "passed",
    byCheckpoint: byCheckpointReport
  };
}

function main() {
  const args = parseArgs(process.argv);
  if (!fs.existsSync(args.mapPath)) fail(`Missing ${args.mapPath}. Run scripts/generate-learning-content.cjs first.`);
  if (!fs.existsSync(args.bankPath)) fail(`Missing ${args.bankPath}. Run scripts/generate-learning-content.cjs first.`);

  const learningMap = readJson(args.mapPath);
  const questionBank = readJson(args.bankPath);
  const expectedSignoff = inferExpectedSignoff(questionBank, args.expectedSignoff);
  const checkpoints = checkpointMap(learningMap);
  const byCheckpoint = groupQuestions(questionBank.questions);

  assertMapCoverage(checkpoints);
  assertQuestionPolicy(checkpoints, byCheckpoint, expectedSignoff);
  assertNoQuestionsForNonExam(byCheckpoint);

  const report = buildReport(learningMap, questionBank, byCheckpoint, expectedSignoff);
  fs.writeFileSync(args.reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log(`Validation passed: ${report.examCheckpointCount} exam checkpoints, ${report.totalQuestionCount} questions.`);
  console.log(`Map: ${args.mapPath}`);
  console.log(`Bank: ${args.bankPath}`);
  console.log(`Expected signoff: ${expectedSignoff}`);
  console.log(`Report: ${args.reportPath}`);
}

main();
