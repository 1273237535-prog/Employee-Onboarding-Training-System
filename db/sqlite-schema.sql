pragma foreign_keys = on;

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
