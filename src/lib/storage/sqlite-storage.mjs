import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function parseJson(value, fallback) {
  if (!value) return fallback;
  return JSON.parse(value);
}

export function parseSqliteDatabaseUrl(databaseUrl) {
  if (databaseUrl === 'sqlite::memory:' || databaseUrl === 'sqlite://:memory:') {
    return ':memory:';
  }

  const url = new URL(databaseUrl);
  if (url.protocol !== 'sqlite:') {
    throw new Error(`Unsupported learning database URL protocol: ${url.protocol || databaseUrl}`);
  }

  let filePath = decodeURIComponent(url.pathname);
  if (/^\/[A-Za-z]:\//.test(filePath)) {
    filePath = filePath.slice(1);
  }
  if (!filePath || filePath === '/') {
    throw new Error('SQLite learning database URL must include a file path.');
  }
  return filePath;
}

function openDatabase(databasePath) {
  if (databasePath !== ':memory:') {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

function ensureSchema(db) {
  db.exec(`
    create table if not exists users (
      id text primary key,
      dingtalk_user_id text,
      union_id text,
      corp_id text,
      name text not null,
      department text,
      role text,
      mentor text,
      joined_at text,
      created_at text not null default current_timestamp,
      updated_at text not null default current_timestamp
    );

    create table if not exists learning_maps (
      id text primary key,
      title text not null,
      description text,
      created_at text not null default current_timestamp,
      updated_at text not null default current_timestamp
    );

    create table if not exists checkpoints (
      id text primary key,
      map_id text not null references learning_maps(id),
      display_order integer not null,
      title text not null,
      subtitle text,
      estimated_minutes integer not null default 0,
      pass_score integer not null default 80,
      source_url text,
      source_json text
    );

    create table if not exists materials (
      id text primary key,
      checkpoint_id text not null references checkpoints(id),
      material_type text not null,
      title text not null,
      body text,
      href text,
      display_order integer not null default 0,
      payload_json text not null
    );

    create table if not exists questions (
      id text primary key,
      question_key text not null,
      checkpoint_id text not null references checkpoints(id),
      question_type text not null,
      prompt text not null,
      explanation text,
      answer_json text not null,
      display_order integer not null default 0
    );

    create table if not exists question_options (
      id text primary key,
      question_id text not null references questions(id),
      option_key text not null,
      label text not null,
      display_order integer not null default 0
    );

    create table if not exists checkpoint_progress (
      user_id text not null references users(id),
      checkpoint_id text not null references checkpoints(id),
      status text not null,
      score integer,
      attempts integer not null default 0,
      completed_at text,
      updated_at text not null default current_timestamp,
      primary key (user_id, checkpoint_id)
    );

    create table if not exists quiz_attempts (
      id text primary key,
      user_id text not null references users(id),
      learner_name text,
      checkpoint_id text not null references checkpoints(id),
      checkpoint_title text,
      score integer not null,
      pass_score integer not null,
      passed integer not null,
      submitted_at text not null,
      result_title text,
      result_copy text
    );

    create table if not exists answer_records (
      id text primary key,
      attempt_id text not null references quiz_attempts(id) on delete cascade,
      question_id text not null references questions(id),
      question_key text not null,
      prompt text,
      selected_option_keys text not null,
      correct_option_keys text not null,
      correct integer not null,
      explanation text
    );

    create table if not exists document_sources (
      id text primary key,
      checkpoint_id text references checkpoints(id),
      title text not null,
      source_type text,
      source_url text,
      local_path text,
      imported_at text not null default current_timestamp
    );
  `);
}

function isEmpty(db) {
  const row = db.prepare('select count(*) as count from learning_maps').get();
  return row.count === 0;
}

function insertUser(db, learner) {
  db.prepare(`
    insert into users (id, dingtalk_user_id, union_id, corp_id, name, department, role, mentor, joined_at)
    values (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    learner.id,
    learner.dingtalkUserId || null,
    learner.unionId || null,
    learner.corpId || null,
    learner.name,
    learner.department || null,
    learner.role || null,
    learner.mentor || null,
    learner.joinedAt || null,
  );
}

function writeState(db, state) {
  db.exec('begin immediate transaction');
  try {
    db.exec(`
      delete from answer_records;
      delete from quiz_attempts;
      delete from checkpoint_progress;
      delete from question_options;
      delete from questions;
      delete from materials;
      delete from document_sources;
      delete from checkpoints;
      delete from learning_maps;
      delete from users;
    `);

    for (const learner of state.learners) {
      insertUser(db, learner);
    }

    db.prepare('insert into learning_maps (id, title, description) values (?, ?, ?)').run(
      state.map.id,
      state.map.title,
      state.map.description || null,
    );

    for (const checkpoint of state.map.checkpoints) {
      db.prepare(`
        insert into checkpoints (
          id, map_id, display_order, title, subtitle, estimated_minutes, pass_score, source_url, source_json
        )
        values (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        checkpoint.id,
        state.map.id,
        checkpoint.order,
        checkpoint.title,
        checkpoint.subtitle || null,
        checkpoint.estimatedMinutes || 0,
        checkpoint.passScore || 80,
        checkpoint.sourceUrl || checkpoint.source?.path || null,
        JSON.stringify(checkpoint.source || null),
      );

      if (checkpoint.source) {
        db.prepare(`
          insert into document_sources (id, checkpoint_id, title, source_type, source_url, local_path)
          values (?, ?, ?, ?, ?, ?)
        `).run(
          `source-${checkpoint.id}`,
          checkpoint.id,
          checkpoint.source.title || checkpoint.title,
          checkpoint.source.type || null,
          checkpoint.source.sourceUrl || null,
          checkpoint.source.path || null,
        );
      }

      checkpoint.materials.forEach((material, index) => {
        db.prepare(`
          insert into materials (id, checkpoint_id, material_type, title, body, href, display_order, payload_json)
          values (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          material.id,
          checkpoint.id,
          material.type,
          material.title,
          material.body || null,
          material.href || null,
          index,
          JSON.stringify(material),
        );
      });

      checkpoint.quiz.questions.forEach((question, questionIndex) => {
        const questionPrimaryKey = `${checkpoint.id}::${question.id}`;
        db.prepare(`
          insert into questions (
            id, question_key, checkpoint_id, question_type, prompt, explanation, answer_json, display_order
          )
          values (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          questionPrimaryKey,
          question.id,
          checkpoint.id,
          question.type,
          question.prompt,
          question.explanation || null,
          JSON.stringify(question.answer || []),
          questionIndex,
        );

        question.options.forEach((option, optionIndex) => {
          db.prepare(`
            insert into question_options (id, question_id, option_key, label, display_order)
            values (?, ?, ?, ?, ?)
          `).run(`${questionPrimaryKey}::${option.id}`, questionPrimaryKey, option.id, option.label, optionIndex);
        });
      });
    }

    for (const [userId, progressRows] of Object.entries(state.progressByUser || {})) {
      for (const progress of progressRows) {
        db.prepare(`
          insert into checkpoint_progress (user_id, checkpoint_id, status, score, attempts, completed_at)
          values (?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          progress.checkpointId,
          progress.status,
          progress.score ?? null,
          progress.attempts ?? 0,
          progress.completedAt || null,
        );
      }
    }

    for (const attempt of state.attempts || []) {
      db.prepare(`
        insert into quiz_attempts (
          id, user_id, learner_name, checkpoint_id, checkpoint_title, score, pass_score,
          passed, submitted_at, result_title, result_copy
        )
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        attempt.id,
        attempt.learnerId || attempt.userId,
        attempt.learnerName || null,
        attempt.checkpointId,
        attempt.checkpointTitle || null,
        attempt.score,
        attempt.passScore,
        attempt.passed ? 1 : 0,
        attempt.submittedAt,
        attempt.resultTitle || null,
        attempt.resultCopy || null,
      );

      (attempt.answers || []).forEach((answer, index) => {
        const questionPrimaryKey = `${attempt.checkpointId}::${answer.questionId}`;
        db.prepare(`
          insert into answer_records (
            id, attempt_id, question_id, question_key, prompt, selected_option_keys, correct_option_keys,
            correct, explanation
          )
          values (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          `${attempt.id}-${answer.questionId}-${index}`,
          attempt.id,
          questionPrimaryKey,
          answer.questionId,
          answer.prompt || null,
          JSON.stringify(answer.selected || []),
          JSON.stringify(answer.correctAnswer || []),
          answer.correct ? 1 : 0,
          answer.explanation || null,
        );
      });
    }

    db.exec('commit');
  } catch (error) {
    db.exec('rollback');
    throw error;
  }
}

function readState(db) {
  const mapRow = db.prepare('select * from learning_maps order by rowid limit 1').get();
  if (!mapRow) {
    return { learners: [], map: { id: '', title: '', description: '', checkpoints: [] }, progressByUser: {}, attempts: [] };
  }

  const learners = db
    .prepare('select * from users order by rowid')
    .all()
    .map((row) => ({
      id: row.id,
      dingtalkUserId: row.dingtalk_user_id || '',
      unionId: row.union_id || '',
      corpId: row.corp_id || '',
      name: row.name,
      department: row.department || '',
      role: row.role || '',
      mentor: row.mentor || '',
      joinedAt: row.joined_at || '',
    }));

  const materialRows = db.prepare('select * from materials order by display_order').all();
  const questionRows = db.prepare('select * from questions order by display_order').all();
  const optionRows = db.prepare('select * from question_options order by display_order').all();

  const checkpoints = db
    .prepare('select * from checkpoints where map_id = ? order by display_order')
    .all(mapRow.id)
    .map((checkpoint) => {
      const questions = questionRows
        .filter((question) => question.checkpoint_id === checkpoint.id)
        .map((question) => ({
          id: question.question_key,
          type: question.question_type,
          prompt: question.prompt,
          options: optionRows
            .filter((option) => option.question_id === question.id)
            .map((option) => ({ id: option.option_key, label: option.label })),
          answer: parseJson(question.answer_json, []),
          explanation: question.explanation || '',
        }));

      return {
        id: checkpoint.id,
        order: checkpoint.display_order,
        title: checkpoint.title,
        subtitle: checkpoint.subtitle || '',
        estimatedMinutes: checkpoint.estimated_minutes,
        passScore: checkpoint.pass_score,
        sourceUrl: checkpoint.source_url || '',
        source: parseJson(checkpoint.source_json, null),
        materials: materialRows
          .filter((material) => material.checkpoint_id === checkpoint.id)
          .map((material) => parseJson(material.payload_json, {
            id: material.id,
            type: material.material_type,
            title: material.title,
            body: material.body,
            href: material.href,
          })),
        quiz: { questions },
      };
    });

  const progressByUser = {};
  for (const progress of db.prepare('select * from checkpoint_progress order by rowid').all()) {
    if (!progressByUser[progress.user_id]) progressByUser[progress.user_id] = [];
    progressByUser[progress.user_id].push({
      checkpointId: progress.checkpoint_id,
      status: progress.status,
      score: progress.score,
      attempts: progress.attempts,
      completedAt: progress.completed_at,
    });
  }

  const answerRows = db.prepare('select * from answer_records order by rowid').all();
  const attempts = db
    .prepare('select rowid as row_id, * from quiz_attempts order by rowid desc')
    .all()
    .map((attempt) => {
      const answers = answerRows
        .filter((answer) => answer.attempt_id === attempt.id)
        .map((answer) => ({
          questionId: answer.question_key || answer.question_id,
          prompt: answer.prompt || '',
          selected: parseJson(answer.selected_option_keys, []),
          correctAnswer: parseJson(answer.correct_option_keys, []),
          correct: Boolean(answer.correct),
          explanation: answer.explanation || '',
        }));

      return {
        id: attempt.id,
        learnerId: attempt.user_id,
        learnerName: attempt.learner_name || '',
        checkpointId: attempt.checkpoint_id,
        checkpointTitle: attempt.checkpoint_title || '',
        score: attempt.score,
        passScore: attempt.pass_score,
        passed: Boolean(attempt.passed),
        submittedAt: attempt.submitted_at,
        resultTitle: attempt.result_title || '',
        resultCopy: attempt.result_copy || '',
        answers,
        incorrectAnswers: answers.filter((answer) => !answer.correct),
      };
    });

  return {
    learners,
    map: {
      id: mapRow.id,
      title: mapRow.title,
      description: mapRow.description || '',
      checkpoints,
    },
    progressByUser,
    attempts,
  };
}

export function createSqliteLearningStore({ databaseUrl, seedState }) {
  const databasePath = parseSqliteDatabaseUrl(databaseUrl);
  const db = openDatabase(databasePath);
  ensureSchema(db);

  if (seedState && isEmpty(db)) {
    writeState(db, clone(seedState));
  }

  return {
    adapter: 'sqlite',
    databasePath,
    async read() {
      return clone(readState(db));
    },
    async write(nextState) {
      writeState(db, clone(nextState));
      return clone(nextState);
    },
    async update(mutator) {
      const draft = readState(db);
      const nextState = (await mutator(clone(draft))) || draft;
      writeState(db, clone(nextState));
      return clone(nextState);
    },
    close() {
      db.close();
    },
  };
}
