create table users (
  id varchar(128) primary key,
  dingtalk_user_id varchar(128),
  union_id varchar(128),
  corp_id varchar(128),
  name varchar(128) not null,
  department varchar(128),
  role varchar(128),
  mentor varchar(128),
  joined_at date,
  created_at timestamp not null default current_timestamp,
  updated_at timestamp not null default current_timestamp
);

create table learning_maps (
  id varchar(128) primary key,
  title varchar(255) not null,
  description text,
  created_at timestamp not null default current_timestamp,
  updated_at timestamp not null default current_timestamp
);

create table checkpoints (
  id varchar(128) primary key,
  map_id varchar(128) not null references learning_maps(id),
  display_order integer not null,
  title varchar(255) not null,
  subtitle text,
  estimated_minutes integer not null default 0,
  pass_score integer not null default 80,
  source_url text
);

create table materials (
  id varchar(128) primary key,
  checkpoint_id varchar(128) not null references checkpoints(id),
  material_type varchar(64) not null,
  title varchar(255) not null,
  body text,
  href text,
  display_order integer not null default 0
);

create table questions (
  id varchar(128) primary key,
  question_key varchar(128),
  checkpoint_id varchar(128) not null references checkpoints(id),
  question_type varchar(32) not null,
  prompt text not null,
  explanation text,
  display_order integer not null default 0
);

create table question_options (
  id varchar(128) primary key,
  question_id varchar(128) not null references questions(id),
  option_key varchar(32) not null,
  label text not null,
  is_correct boolean not null default false,
  display_order integer not null default 0
);

create table checkpoint_progress (
  user_id varchar(128) not null references users(id),
  checkpoint_id varchar(128) not null references checkpoints(id),
  status varchar(32) not null,
  score integer,
  attempts integer not null default 0,
  completed_at timestamp,
  updated_at timestamp not null default current_timestamp,
  primary key (user_id, checkpoint_id)
);

create table quiz_attempts (
  id varchar(128) primary key,
  user_id varchar(128) not null references users(id),
  checkpoint_id varchar(128) not null references checkpoints(id),
  score integer not null,
  pass_score integer not null,
  passed boolean not null,
  submitted_at timestamp not null default current_timestamp
);

create table answer_records (
  id varchar(128) primary key,
  attempt_id varchar(128) not null references quiz_attempts(id),
  question_id varchar(128) not null references questions(id),
  question_key varchar(128),
  selected_option_keys text not null,
  correct_option_keys text not null,
  correct boolean not null
);

create table document_sources (
  id varchar(128) primary key,
  checkpoint_id varchar(128) references checkpoints(id),
  title varchar(255) not null,
  source_type varchar(128),
  source_url text,
  local_path text,
  imported_at timestamp not null default current_timestamp
);
