const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const DEFAULT_SEED_PATH = path.join("data", "learning-content", "backend-formal-seed.json");
const DEFAULT_SCHEMA_PATH = path.join("db", "sqlite-schema.sql");

function parseSqliteDatabaseUrl(databaseUrl) {
  if (databaseUrl === "sqlite::memory:" || databaseUrl === "sqlite://:memory:") return ":memory:";

  const url = new URL(databaseUrl);
  if (url.protocol !== "sqlite:") {
    throw new Error(`Unsupported SQLite database URL protocol: ${url.protocol || databaseUrl}`);
  }

  let filePath = decodeURIComponent(url.pathname);
  if (/^\/[A-Za-z]:\//.test(filePath)) filePath = filePath.slice(1);
  if (!filePath || filePath === "/") {
    throw new Error("SQLite database URL must include a file path.");
  }
  return filePath;
}

function sqliteUrlFor(filePath) {
  return `sqlite:///${path.resolve(filePath).replace(/\\/g, "/")}`;
}

function hasColumn(db, tableName, columnName) {
  return db.prepare(`pragma table_info(${tableName})`).all().some((column) => column.name === columnName);
}

function ensureColumn(db, tableName, columnDefinition) {
  const columnName = columnDefinition.split(/\s+/)[0];
  if (!hasColumn(db, tableName, columnName)) {
    db.exec(`alter table ${tableName} add column ${columnDefinition}`);
  }
}

function ensureFormalSchema(db, { schemaPath = DEFAULT_SCHEMA_PATH } = {}) {
  db.exec(fs.readFileSync(schemaPath, "utf8"));

  db.exec(`
    create table if not exists learning_stages (
      id text primary key,
      map_id text not null,
      title text not null,
      description text,
      display_order integer not null default 0,
      signoff_status text not null,
      publish_status text not null,
      payload_json text not null,
      created_at text not null default current_timestamp,
      updated_at text not null default current_timestamp
    );

    create table if not exists manual_review_items (
      id text primary key,
      attempt_id text not null references quiz_attempts(id) on delete cascade,
      user_id text not null references users(id),
      checkpoint_id text not null references checkpoints(id),
      question_id text not null references questions(id),
      question_key text not null,
      prompt text not null,
      answer_text text not null,
      rubric_json text not null,
      max_score integer not null,
      score_awarded integer,
      status text not null check (status in ('pending_manual_review', 'approved', 'returned')),
      reviewer_id text,
      reviewer_name text,
      review_comment text,
      submitted_at text not null,
      reviewed_at text
    );

    create table if not exists formal_attempts (
      id text primary key,
      learner_id text not null,
      learner_name text,
      checkpoint_id text not null,
      checkpoint_title text,
      score integer not null,
      pass_score integer not null,
      passed integer not null,
      objective_passed integer not null,
      requires_manual_review integer not null,
      assessment_status text not null,
      progress_status text not null,
      submitted_at text not null,
      payload_json text not null
    );

    create table if not exists formal_manual_review_items (
      id text primary key,
      attempt_id text not null references formal_attempts(id) on delete cascade,
      user_id text not null,
      learner_name text,
      checkpoint_id text not null,
      checkpoint_title text,
      question_id text not null,
      prompt text not null,
      answer_text text not null,
      max_score integer not null,
      score_awarded integer,
      status text not null check (status in ('pending_manual_review', 'approved', 'returned')),
      reviewer_id text,
      reviewer_name text,
      review_comment text,
      submitted_at text not null,
      reviewed_at text,
      payload_json text not null
    );
  `);

  ensureColumn(db, "checkpoints", "stage_id text");
  ensureColumn(db, "checkpoints", "exam_required integer not null default 1");
  ensureColumn(db, "checkpoints", "submission_required integer not null default 0");
  ensureColumn(db, "checkpoints", "exam_draw_count integer");
  ensureColumn(db, "checkpoints", "unlock_rule_json text");
  ensureColumn(db, "checkpoints", "signoff_status text");
  ensureColumn(db, "checkpoints", "publish_status text");

  ensureColumn(db, "questions", "score integer not null default 4");
  ensureColumn(db, "questions", "answer_mode text");
  ensureColumn(db, "questions", "source_json text");
  ensureColumn(db, "questions", "review_json text");

  ensureColumn(db, "quiz_attempts", "objective_score_awarded integer");
  ensureColumn(db, "quiz_attempts", "objective_max_score integer");
  ensureColumn(db, "quiz_attempts", "objective_passed integer not null default 0");
  ensureColumn(db, "quiz_attempts", "requires_manual_review integer not null default 0");
  ensureColumn(db, "quiz_attempts", "assessment_status text");
  ensureColumn(db, "quiz_attempts", "progress_status text");

  ensureColumn(db, "answer_records", "selected_text text");
  ensureColumn(db, "answer_records", "score_awarded integer");
  ensureColumn(db, "answer_records", "max_score integer");
  ensureColumn(db, "answer_records", "requires_manual_review integer not null default 0");
  ensureColumn(db, "answer_records", "review_status text");
}

function clearFormalSeed(db, mapId) {
  const checkpointIds = db.prepare("select id from checkpoints where map_id = ?").all(mapId).map((row) => row.id);
  for (const checkpointId of checkpointIds) {
    db.prepare("delete from question_options where question_id in (select id from questions where checkpoint_id = ?)").run(checkpointId);
    db.prepare("delete from questions where checkpoint_id = ?").run(checkpointId);
    db.prepare("delete from materials where checkpoint_id = ?").run(checkpointId);
    db.prepare("delete from document_sources where checkpoint_id = ?").run(checkpointId);
  }
  db.prepare("delete from checkpoints where map_id = ?").run(mapId);
  db.prepare("delete from learning_stages where map_id = ?").run(mapId);
  db.prepare("delete from learning_maps where id = ?").run(mapId);
}

function importFormalSeedIntoDatabase(db, seed, { reset = true } = {}) {
  ensureFormalSchema(db);

  db.exec("begin immediate transaction");
  try {
    if (reset) clearFormalSeed(db, seed.map.id);

    const mapMetadata = {
      version: seed.version,
      status: seed.status,
      signoffStatus: seed.signoffStatus,
      publishStatus: seed.publishStatus,
      sourceVersions: seed.sourceVersions || {},
      summary: seed.summary,
      passRules: seed.map.passRules || {},
      roleRules: seed.map.roleRules || {},
      sourceScope: seed.map.sourceScope || {},
    };

    db.prepare("insert into learning_maps (id, title, description) values (?, ?, ?)").run(
      seed.map.id,
      seed.map.title,
      JSON.stringify(mapMetadata),
    );

    seed.map.stages.forEach((stage, index) => {
      db.prepare(`
        insert into learning_stages (
          id, map_id, title, description, display_order, signoff_status, publish_status, payload_json
        )
        values (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        stage.id,
        seed.map.id,
        stage.title,
        stage.description || null,
        stage.order ?? index,
        stage.signoffStatus || seed.signoffStatus,
        stage.publishStatus || seed.publishStatus,
        JSON.stringify(stage),
      );
    });

    seed.checkpoints.forEach((checkpoint, index) => {
      db.prepare(`
        insert into checkpoints (
          id, map_id, display_order, title, subtitle, estimated_minutes, pass_score, source_url, source_json,
          stage_id, exam_required, submission_required, exam_draw_count, unlock_rule_json, signoff_status, publish_status
        )
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        checkpoint.id,
        seed.map.id,
        index,
        checkpoint.title,
        checkpoint.stageTitle || null,
        0,
        checkpoint.passScore || 80,
        Array.isArray(checkpoint.sourceDocs) ? checkpoint.sourceDocs[0] || null : null,
        JSON.stringify(checkpoint.sourceDocs || []),
        checkpoint.stageId || null,
        checkpoint.examRequired ? 1 : 0,
        checkpoint.submissionRequired ? 1 : 0,
        checkpoint.examDrawCount ?? null,
        JSON.stringify(checkpoint.unlockRule || null),
        checkpoint.signoffStatus || seed.signoffStatus,
        checkpoint.publishStatus || seed.publishStatus,
      );

      (checkpoint.sourceDocs || []).forEach((sourcePath, sourceIndex) => {
        db.prepare(`
          insert into document_sources (id, checkpoint_id, title, source_type, source_url, local_path)
          values (?, ?, ?, ?, ?, ?)
        `).run(
          `${checkpoint.id}::source-${sourceIndex + 1}`,
          checkpoint.id,
          path.basename(sourcePath),
          "formal_seed_source",
          null,
          sourcePath,
        );
      });

      (checkpoint.questions || []).forEach((question, questionIndex) => {
        db.prepare(`
          insert into questions (
            id, question_key, checkpoint_id, question_type, prompt, explanation, answer_json, display_order,
            score, answer_mode, source_json, review_json
          )
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          question.id,
          question.id,
          checkpoint.id,
          question.type,
          question.prompt,
          question.explanation || null,
          JSON.stringify(question.answer || null),
          questionIndex,
          question.score || 0,
          question.answerMode || null,
          JSON.stringify(question.source || null),
          JSON.stringify(question.review || null),
        );

        (question.options || []).forEach((option, optionIndex) => {
          db.prepare(`
            insert into question_options (id, question_id, option_key, label, display_order)
            values (?, ?, ?, ?, ?)
          `).run(`${question.id}::${option.id}`, question.id, option.id, option.label, optionIndex);
        });
      });
    });

    db.exec("commit");
  } catch (error) {
    db.exec("rollback");
    throw error;
  }

  return {
    mapId: seed.map.id,
    stageCount: db.prepare("select count(*) as count from learning_stages where map_id = ?").get(seed.map.id).count,
    checkpointCount: db.prepare("select count(*) as count from checkpoints where map_id = ?").get(seed.map.id).count,
    examCheckpointCount: db.prepare("select count(*) as count from checkpoints where map_id = ? and exam_required = 1").get(seed.map.id).count,
    questionCount: db
      .prepare("select count(*) as count from questions where checkpoint_id in (select id from checkpoints where map_id = ?)")
      .get(seed.map.id).count,
  };
}

function importFormalSeedToSqlite({ databaseUrl, databasePath, seedPath = DEFAULT_SEED_PATH, reset = true }) {
  const resolvedDatabaseUrl = databaseUrl || sqliteUrlFor(databasePath);
  const resolvedDatabasePath = parseSqliteDatabaseUrl(resolvedDatabaseUrl);
  if (resolvedDatabasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(resolvedDatabasePath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedDatabasePath);
  db.exec("pragma foreign_keys = on");
  try {
    const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
    return importFormalSeedIntoDatabase(db, seed, { reset });
  } finally {
    db.close();
  }
}

function readArg(name) {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

function runCli() {
  const databaseUrl = readArg("--database-url") || process.env.FORMAL_LEARNING_DATABASE_URL || process.env.LEARNING_DATABASE_URL || process.env.DATABASE_URL;
  const databasePath = readArg("--database");
  if (!databaseUrl && !databasePath) {
    throw new Error("Pass --database-url sqlite:///path/to/learning.sqlite or --database path/to/learning.sqlite.");
  }

  const summary = importFormalSeedToSqlite({
    databaseUrl,
    databasePath,
    seedPath: readArg("--seed") || DEFAULT_SEED_PATH,
    reset: !process.argv.includes("--no-reset"),
  });
  console.log(JSON.stringify(summary, null, 2));
}

if (require.main === module) {
  runCli();
}

module.exports = {
  ensureFormalSchema,
  importFormalSeedIntoDatabase,
  importFormalSeedToSqlite,
  parseSqliteDatabaseUrl,
  sqliteUrlFor,
};
