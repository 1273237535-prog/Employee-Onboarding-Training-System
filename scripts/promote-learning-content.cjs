const fs = require("fs");
const path = require("path");

const CONTENT_DIR = path.join("data", "learning-content");
const DRAFT_MAP_PATH = path.join(CONTENT_DIR, "learning-map.json");
const DRAFT_BANK_PATH = path.join(CONTENT_DIR, "question-bank-draft.json");
const FORMAL_MAP_PATH = path.join(CONTENT_DIR, "learning-map-formal.json");
const FORMAL_BANK_PATH = path.join(CONTENT_DIR, "question-bank-formal.json");

const APPROVED_SIGNOFF = "business_approved";
const FORMAL_STATUS = "formal_exam_ready";

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function updateCheckpointStatus(learningMap) {
  const approvedAt = new Date().toISOString();
  const formalMap = structuredClone(learningMap);

  formalMap.generatedAt = approvedAt;
  formalMap.approvedAt = approvedAt;
  formalMap.version = learningMap.version.includes(".formal.")
    ? learningMap.version
    : learningMap.version.replace(/\.v(\d+)$/, ".formal.v$1");
  formalMap.signoffStatus = APPROVED_SIGNOFF;
  formalMap.publishStatus = FORMAL_STATUS;
  formalMap.approval = {
    approvedAt,
    approvedBy: "user_confirmed_in_codex_thread",
    confirmationText: "确认签核通过，转正式题"
  };
  formalMap.sourceScope = {
    ...formalMap.sourceScope,
    signoffPolicy: "用户已确认业务签核通过。正式题库可用于正式考试发布。"
  };

  for (const stage of formalMap.stages || []) {
    stage.signoffStatus = APPROVED_SIGNOFF;
    stage.publishStatus = stage.stageId === "stage-continuous-learning" ? "formal_submission_ready" : FORMAL_STATUS;
    for (const checkpoint of stage.checkpoints || []) {
      checkpoint.signoffStatus = APPROVED_SIGNOFF;
      checkpoint.publishStatus = checkpoint.examRequired ? FORMAL_STATUS : "formal_content_ready";
    }
  }

  return formalMap;
}

function updateQuestionStatus(questionBank) {
  const approvedAt = new Date().toISOString();
  const formalBank = structuredClone(questionBank);

  formalBank.generatedAt = approvedAt;
  formalBank.approvedAt = approvedAt;
  formalBank.version = questionBank.version.includes(".formal.")
    ? questionBank.version
    : questionBank.version.replace(".draft.", ".formal.");
  formalBank.status = FORMAL_STATUS;
  formalBank.signoffStatus = APPROVED_SIGNOFF;
  formalBank.publishStatus = FORMAL_STATUS;
  formalBank.note = "用户已确认业务签核通过。本题库为正式考试题库。";
  formalBank.approval = {
    approvedAt,
    approvedBy: "user_confirmed_in_codex_thread",
    confirmationText: "确认签核通过，转正式题"
  };

  formalBank.questions = formalBank.questions.map((question) => ({
    ...question,
    signoffStatus: APPROVED_SIGNOFF,
    publishStatus: FORMAL_STATUS,
    approvedAt
  }));

  return formalBank;
}

function main() {
  if (!fs.existsSync(DRAFT_MAP_PATH)) {
    throw new Error(`Missing draft map: ${DRAFT_MAP_PATH}`);
  }
  if (!fs.existsSync(DRAFT_BANK_PATH)) {
    throw new Error(`Missing draft question bank: ${DRAFT_BANK_PATH}`);
  }

  const learningMap = readJson(DRAFT_MAP_PATH);
  const questionBank = readJson(DRAFT_BANK_PATH);

  const formalMap = updateCheckpointStatus(learningMap);
  const formalBank = updateQuestionStatus(questionBank);

  writeJson(FORMAL_MAP_PATH, formalMap);
  writeJson(FORMAL_BANK_PATH, formalBank);

  console.log(`Promoted learning map: ${FORMAL_MAP_PATH}`);
  console.log(`Promoted question bank: ${FORMAL_BANK_PATH}`);
  console.log(`Formal questions: ${formalBank.questions.length}`);
}

main();
