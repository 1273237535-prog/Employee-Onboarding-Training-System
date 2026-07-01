-- Formal learning-pass content schema extension draft.
-- This file is intentionally additive. Apply only after the application source tree is restored
-- and the existing SQLite/PostgreSQL schema migration path is confirmed.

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

alter table checkpoints add column stage_id text;
alter table checkpoints add column exam_required integer not null default 1;
alter table checkpoints add column submission_required integer not null default 0;
alter table checkpoints add column exam_draw_count integer;
alter table checkpoints add column unlock_rule_json text;
alter table checkpoints add column signoff_status text;
alter table checkpoints add column publish_status text;

alter table questions add column score integer not null default 4;
alter table questions add column answer_mode text;
alter table questions add column source_json text;
alter table questions add column review_json text;

alter table quiz_attempts add column objective_score_awarded integer;
alter table quiz_attempts add column objective_max_score integer;
alter table quiz_attempts add column objective_passed integer not null default 0;
alter table quiz_attempts add column requires_manual_review integer not null default 0;
alter table quiz_attempts add column assessment_status text;
alter table quiz_attempts add column progress_status text;

alter table answer_records add column selected_text text;
alter table answer_records add column score_awarded integer;
alter table answer_records add column max_score integer;
alter table answer_records add column requires_manual_review integer not null default 0;
alter table answer_records add column review_status text;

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
