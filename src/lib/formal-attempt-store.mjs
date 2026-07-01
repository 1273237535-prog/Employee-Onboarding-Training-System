import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseSqliteDatabaseUrl } from './storage/sqlite-storage.mjs';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createMemoryFormalAttemptStore(initialState = { attempts: [], manualReviewItems: [] }) {
  let state = clone(initialState);

  return {
    adapter: 'memory',
    async read() {
      return clone(state);
    },
    async write(nextState) {
      state = clone(nextState);
      return clone(state);
    },
    async update(mutator) {
      const draft = clone(state);
      const nextState = (await mutator(draft)) || draft;
      state = clone(nextState);
      return clone(state);
    },
  };
}

export function createDevFileFormalAttemptStore({ filePath, seedState = { attempts: [], manualReviewItems: [] } }) {
  const resolvedPath = path.resolve(filePath);

  async function read() {
    try {
      const raw = await fs.readFile(resolvedPath, 'utf8');
      return JSON.parse(raw);
    } catch (error) {
      if (error.code === 'ENOENT') return clone(seedState);
      throw error;
    }
  }

  async function write(nextState) {
    await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
    const tempPath = `${resolvedPath}.${process.pid}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(nextState, null, 2), 'utf8');
    await fs.rename(tempPath, resolvedPath);
    return clone(nextState);
  }

  return {
    adapter: 'dev-json',
    filePath: resolvedPath,
    read,
    write,
    async update(mutator) {
      const draft = await read();
      const nextState = (await mutator(draft)) || draft;
      return write(nextState);
    },
  };
}

function openFormalDatabase(databasePath) {
  if (databasePath !== ':memory:') {
    fsSync.mkdirSync(path.dirname(databasePath), { recursive: true });
  }
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

function ensureFormalAttemptSchema(db) {
  db.exec(`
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
}

function readFormalSqliteState(db) {
  return {
    attempts: db
      .prepare('select payload_json from formal_attempts order by rowid desc')
      .all()
      .map((row) => JSON.parse(row.payload_json)),
    manualReviewItems: db
      .prepare('select payload_json from formal_manual_review_items order by rowid desc')
      .all()
      .map((row) => JSON.parse(row.payload_json)),
  };
}

function writeFormalSqliteState(db, state) {
  db.exec('begin immediate transaction');
  try {
    db.exec(`
      delete from formal_manual_review_items;
      delete from formal_attempts;
    `);

    for (const attempt of state.attempts || []) {
      db.prepare(`
        insert into formal_attempts (
          id, learner_id, learner_name, checkpoint_id, checkpoint_title, score, pass_score, passed,
          objective_passed, requires_manual_review, assessment_status, progress_status, submitted_at, payload_json
        )
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        attempt.id,
        attempt.learnerId,
        attempt.learnerName || null,
        attempt.checkpointId,
        attempt.checkpointTitle || null,
        attempt.score,
        attempt.passScore,
        attempt.passed ? 1 : 0,
        attempt.objectivePassed ? 1 : 0,
        attempt.requiresManualReview ? 1 : 0,
        attempt.assessmentStatus,
        attempt.progressStatus,
        attempt.submittedAt,
        JSON.stringify(attempt),
      );
    }

    for (const item of state.manualReviewItems || []) {
      db.prepare(`
        insert into formal_manual_review_items (
          id, attempt_id, user_id, learner_name, checkpoint_id, checkpoint_title, question_id, prompt,
          answer_text, max_score, score_awarded, status, reviewer_id, reviewer_name, review_comment,
          submitted_at, reviewed_at, payload_json
        )
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        item.id,
        item.attemptId,
        item.userId,
        item.learnerName || null,
        item.checkpointId,
        item.checkpointTitle || null,
        item.questionId,
        item.prompt,
        item.answerText,
        item.maxScore,
        item.scoreAwarded ?? null,
        item.status,
        item.reviewerId || null,
        item.reviewerName || null,
        item.reviewComment || null,
        item.submittedAt,
        item.reviewedAt || null,
        JSON.stringify(item),
      );
    }

    db.exec('commit');
  } catch (error) {
    db.exec('rollback');
    throw error;
  }
}

export function createSqliteFormalAttemptStore({ databaseUrl, seedState = { attempts: [], manualReviewItems: [] } }) {
  const databasePath = parseSqliteDatabaseUrl(databaseUrl);
  const db = openFormalDatabase(databasePath);
  ensureFormalAttemptSchema(db);

  const current = readFormalSqliteState(db);
  if ((current.attempts.length === 0 && current.manualReviewItems.length === 0) && seedState) {
    writeFormalSqliteState(db, clone(seedState));
  }

  return {
    adapter: 'sqlite',
    databasePath,
    async read() {
      return clone(readFormalSqliteState(db));
    },
    async write(nextState) {
      writeFormalSqliteState(db, clone(nextState));
      return clone(nextState);
    },
    async update(mutator) {
      const draft = readFormalSqliteState(db);
      const nextState = (await mutator(clone(draft))) || draft;
      writeFormalSqliteState(db, clone(nextState));
      return clone(nextState);
    },
    close() {
      db.close();
    },
  };
}

export function createFormalAttemptStoreForEnvironment({ env = process.env, cwd = process.cwd() } = {}) {
  const databaseUrl = env.FORMAL_LEARNING_DATABASE_URL || env.LEARNING_DATABASE_URL || env.DATABASE_URL || '';

  if (databaseUrl && databaseUrl.startsWith('sqlite:')) {
    return createSqliteFormalAttemptStore({ databaseUrl });
  }

  if (databaseUrl) {
    throw new Error(`Unsupported formal learning database URL protocol for ${databaseUrl}. Use sqlite:///... in this build.`);
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('Production formal learning persistence requires FORMAL_LEARNING_DATABASE_URL, LEARNING_DATABASE_URL, or DATABASE_URL.');
  }

  return createDevFileFormalAttemptStore({
    filePath: env.FORMAL_LEARNING_STORE_PATH || path.join(cwd, 'data', 'formal-learning-attempts.json'),
  });
}

let singletonStore;

export function getFormalAttemptStore() {
  if (!singletonStore) {
    singletonStore = createFormalAttemptStoreForEnvironment();
  }
  return singletonStore;
}
