-- CloneAI initial schema

create extension if not exists "uuid-ossp";

create table projects (
  id uuid primary key default uuid_generate_v4(),
  user_id text not null,
  name text not null,
  description text default '',
  status text not null default 'proposal',
  context_data jsonb default '{}',
  technical_proposal jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table preferences (
  id uuid primary key default uuid_generate_v4(),
  user_id text not null,
  key text not null,
  value jsonb default '{}',
  learned_from text,
  confidence float default 0.5,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table user_context (
  id uuid primary key default uuid_generate_v4(),
  user_id text not null unique,
  org_profile jsonb default '{}',
  infrastructure jsonb default '{}',
  compliance jsonb default '{}',
  design_standards jsonb default '{}',
  data_sources jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table session_history (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references projects(id) on delete cascade,
  user_id text not null,
  messages jsonb default '[]',
  created_at timestamptz default now()
);

create table interaction_scores (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references projects(id) on delete cascade,
  user_id text not null,
  alignment float default 0,
  steerability float default 0,
  verification float default 0,
  adaptability float default 0,
  details jsonb default '{}',
  created_at timestamptz default now()
);

-- Indexes
create index idx_projects_user on projects(user_id);
create index idx_preferences_user on preferences(user_id);
create index idx_session_history_project on session_history(project_id);
create index idx_interaction_scores_project on interaction_scores(project_id);

-- Updated_at trigger
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger projects_updated_at before update on projects
  for each row execute function update_updated_at();
create trigger preferences_updated_at before update on preferences
  for each row execute function update_updated_at();
create trigger user_context_updated_at before update on user_context
  for each row execute function update_updated_at();
