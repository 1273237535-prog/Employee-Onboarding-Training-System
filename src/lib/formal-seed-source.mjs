import { DatabaseSync } from 'node:sqlite';
import { loadFormalSeed } from './formal-learning-engine.mjs';
import { parseSqliteDatabaseUrl } from './storage/sqlite-storage.mjs';

function parseJson(value, fallback) {
  if (!value) return fallback;
  return JSON.parse(value);
}

function typeLabelFor(type) {
  const labels = {
    fill_blank: '填空题',
    single_choice: '单选题',
    multiple_choice: '多选题',
    subjective: '主观题',
  };
  return labels[type] || type;
}

function computeSummary(checkpoints) {
  const examCheckpoints = checkpoints.filter((checkpoint) => checkpoint.examRequired);
  const questions = checkpoints.flatMap((checkpoint) => checkpoint.questions || []);
  return {
    stageCount: 0,
    checkpointCount: checkpoints.length,
    examCheckpointCount: examCheckpoints.length,
    questionCount: questions.length,
    fillBlankCount: questions.filter((question) => question.type === 'fill_blank').length,
    singleChoiceCount: questions.filter((question) => question.type === 'single_choice').length,
    multipleChoiceCount: questions.filter((question) => question.type === 'multiple_choice').length,
    subjectiveCount: questions.filter((question) => question.type === 'subjective').length,
  };
}

export function loadFormalSeedFromSqlite({ databaseUrl }) {
  const db = new DatabaseSync(parseSqliteDatabaseUrl(databaseUrl));
  db.exec('pragma foreign_keys = on');

  try {
    const mapRow = db.prepare('select * from learning_maps order by rowid limit 1').get();
    if (!mapRow) {
      throw new Error('No formal learning map found in SQLite database.');
    }

    const metadata = parseJson(mapRow.description, {});
    const stages = db
      .prepare('select * from learning_stages where map_id = ? order by display_order')
      .all(mapRow.id)
      .map((row) =>
        parseJson(row.payload_json, {
          id: row.id,
          title: row.title,
          description: row.description || '',
          order: row.display_order,
          signoffStatus: row.signoff_status,
          publishStatus: row.publish_status,
          checkpointIds: [],
        }),
      );
    const stageById = new Map(stages.map((stage) => [stage.id, stage]));
    const questionRows = db.prepare('select * from questions order by display_order').all();
    const optionRows = db.prepare('select * from question_options order by display_order').all();

    const checkpoints = db
      .prepare('select * from checkpoints where map_id = ? order by display_order')
      .all(mapRow.id)
      .map((row) => {
        const questions = questionRows
          .filter((question) => question.checkpoint_id === row.id)
          .map((question) => ({
            id: question.question_key,
            checkpointId: row.id,
            type: question.question_type,
            typeLabel: typeLabelFor(question.question_type),
            prompt: question.prompt,
            score: question.score,
            explanation: question.explanation || '',
            source: parseJson(question.source_json, null),
            review: parseJson(question.review_json, null),
            answerMode: question.answer_mode || '',
            options: optionRows
              .filter((option) => option.question_id === question.id)
              .map((option) => ({
                id: option.option_key,
                label: option.label,
              })),
            answer: parseJson(question.answer_json, null),
            requiresManualReview: question.question_type === 'subjective' || question.answer_mode === 'manual_rubric',
          }));
        const stage = stageById.get(row.stage_id);

        return {
          id: row.id,
          title: row.title,
          stageId: row.stage_id,
          stageTitle: stage?.title || row.subtitle || '',
          stageOrder: stage?.order ?? stage?.displayOrder ?? 0,
          requiredFor: [],
          sourceDocs: parseJson(row.source_json, []),
          examRequired: Boolean(row.exam_required),
          submissionRequired: Boolean(row.submission_required),
          depth: '',
          passScore: row.pass_score,
          questionBankTarget: null,
          examDrawCount: row.exam_draw_count,
          unlockRule: parseJson(row.unlock_rule_json, null),
          signoffStatus: row.signoff_status || metadata.signoffStatus,
          publishStatus: row.publish_status || metadata.publishStatus,
          questionCount: questions.length,
          manualQuestionCount: questions.filter((question) => question.type === 'subjective').length,
          questions,
        };
      });

    return {
      version: metadata.version || '',
      status: metadata.status || 'formal',
      signoffStatus: metadata.signoffStatus || '',
      publishStatus: metadata.publishStatus || '',
      sourceVersions: metadata.sourceVersions || {},
      summary: {
        ...computeSummary(checkpoints),
        ...(metadata.summary || {}),
        stageCount: stages.length,
      },
      map: {
        id: mapRow.id,
        title: mapRow.title,
        passRules: metadata.passRules || {},
        roleRules: metadata.roleRules || {},
        sourceScope: metadata.sourceScope || {},
        stages,
      },
      checkpoints,
    };
  } finally {
    db.close();
  }
}

export function loadFormalSeedForEnvironment({ env = process.env, seedPath } = {}) {
  const source = env.FORMAL_LEARNING_CONTENT_SOURCE || env.FORMAL_LEARNING_SEED_SOURCE || 'json';
  if (source === 'sqlite') {
    const databaseUrl = env.FORMAL_LEARNING_DATABASE_URL || env.LEARNING_DATABASE_URL || env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('SQLite formal content source requires FORMAL_LEARNING_DATABASE_URL, LEARNING_DATABASE_URL, or DATABASE_URL.');
    }
    return loadFormalSeedFromSqlite({ databaseUrl });
  }

  if (source !== 'json') {
    throw new Error(`Unsupported formal learning content source: ${source}`);
  }

  return loadFormalSeed(seedPath);
}
