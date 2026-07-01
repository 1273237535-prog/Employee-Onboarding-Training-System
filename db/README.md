# Learning Database Operations

This directory defines the production persistence contract for the onboarding learning system.

## Storage Modes

- Development and test may use the explicit JSON fallback at `data/dev-learning-store.json`.
- Production must not use `data/dev-learning-store.json`.
- Production requires `LEARNING_DATABASE_URL` or `DATABASE_URL`.
- This repository currently ships a real SQLite database adapter using Node 24 `node:sqlite`.
- PostgreSQL/MySQL URLs are intentionally rejected in this build until a matching Node driver adapter is implemented.

## Required Environment

Production-ready local database URL:

```bash
NODE_ENV=production
LEARNING_DATABASE_URL=sqlite:///var/lib/employee-learning/learning.sqlite
```

`DATABASE_URL` may be used instead of `LEARNING_DATABASE_URL`.

Do not set `LEARNING_STORE_PATH` in production. That variable is only for local JSON fallback development.

## Migration And Initialization

1. Create the database directory:

```bash
mkdir -p /var/lib/employee-learning
```

2. Apply the SQLite schema if initializing outside the app:

```bash
sqlite3 /var/lib/employee-learning/learning.sqlite < db/sqlite-schema.sql
```

The application also creates missing SQLite tables on first access. The SQL file is kept as deployment evidence and for manual initialization.

3. Import the formal learning-pass content seed when enabling the formal question bank:

```bash
node scripts/import-formal-seed-to-sqlite.cjs --database /var/lib/employee-learning/learning.sqlite
```

This creates the additive formal schema columns/tables if needed and imports `data/learning-content/backend-formal-seed.json`.

4. Configure formal admin reviewers:

```bash
FORMAL_ADMIN_USER_IDS=user-001,union-abc
```

Admin access is also granted for roles `admin`, `training_admin`, and `hr_admin`.

5. Start the app with:

```bash
NODE_ENV=production \
LEARNING_DATABASE_URL=sqlite:///var/lib/employee-learning/learning.sqlite \
FORMAL_LEARNING_CONTENT_SOURCE=sqlite \
node_modules/.bin/next start
```

6. Submit one test attempt and verify the attempt, checkpoint progress, unlock state, and admin dashboard are all read from the same database.

The generic `db/schema.sql` remains the relational table contract for a future PostgreSQL/MySQL adapter.

## Backup

Run a database backup before any migration or seed refresh:

```bash
sqlite3 /var/lib/employee-learning/learning.sqlite ".backup '/var/backups/learning-$(date +%Y%m%d%H%M%S).sqlite'"
```

The backup must include these tables:

- `users`
- `checkpoint_progress`
- `quiz_attempts`
- `answer_records`
- `learning_maps`, `checkpoints`, `materials`, `questions`, `question_options`
- `learning_stages`, `formal_attempts`, `formal_manual_review_items`

`quiz_attempts`, `answer_records`, and `checkpoint_progress` are the audit trail for scores and unlock status.

## Restore

Restore into an empty database or a staging clone first:

```bash
cp /var/backups/learning-YYYYMMDDHHMMSS.sqlite /var/lib/employee-learning/learning.sqlite
```

After restore, verify:

- `users` contains expected learners.
- `quiz_attempts` and `answer_records` contain historical submissions.
- `checkpoint_progress` still matches the latest passed/failed state.
- `/api/admin/dashboard` returns the same aggregate counts as before backup.

## Boundary

The JSON fallback is not a production data layer. It exists only so local development can run without database dependencies.

SQLite is the current production-capable adapter in this repository. For higher concurrency or managed database operations, implement a PostgreSQL/MySQL adapter behind the same storage interface and apply the table contract in `db/schema.sql`.
