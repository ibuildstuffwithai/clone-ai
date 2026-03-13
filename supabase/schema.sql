-- CloneAI Database Schema
-- Run this in your Supabase SQL editor to set up all tables.

-- Projects table
create table projects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id),
  name text not null,
  problem_statement text not null,
  status text default 'draft' check (status in ('draft', 'proposal', 'building', 'completed', 'archived')),
  enterprise_context jsonb default '{}',
  technical_proposal jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Project files
create table project_files (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  path text not null,
  content text default '',
  language text default 'plaintext',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(project_id, path)
);

-- Chat messages per project
create table messages (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

-- Interaction scores per project/session
create table interaction_scores (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  alignment_score integer default 0,
  steerability_score integer default 0,
  verification_score integer default 0,
  adaptability_score integer default 0,
  overall_score integer default 0,
  details jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Control points (steerability decisions)
create table control_points (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  label text not null,
  urgency text default 'minor' check (urgency in ('blocking', 'important', 'minor')),
  options jsonb not null default '[]',
  selected_option text,
  decided_by text default 'agent' check (decided_by in ('user', 'agent')),
  rationale text,
  created_at timestamptz default now()
);

-- User preferences (adaptability/memory)
create table preferences (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id),
  category text not null,
  key text not null,
  value text not null,
  source text default 'explicit' check (source in ('explicit', 'inferred')),
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, category, key)
);

-- Enterprise contexts (reusable across projects)
create table enterprise_contexts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id),
  name text not null default 'Default',
  org_name text,
  industry text,
  team_size text,
  tech_stack text[] default '{}',
  cloud_providers text[] default '{}',
  databases text[] default '{}',
  compliance_frameworks text[] default '{}',
  design_standards jsonb default '{}',
  data_sources jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Verification artifacts
create table verification_artifacts (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  type text not null check (type in ('preview', 'api-test', 'data', 'diff', 'custom')),
  content text default '',
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

-- Design documents per project
create table design_docs (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  requirements jsonb default '[]',
  architecture text,
  plan jsonb default '[]',
  files jsonb default '[]',
  tradeoffs jsonb default '[]',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS on all tables
alter table projects enable row level security;
alter table project_files enable row level security;
alter table messages enable row level security;
alter table interaction_scores enable row level security;
alter table control_points enable row level security;
alter table preferences enable row level security;
alter table enterprise_contexts enable row level security;
alter table verification_artifacts enable row level security;
alter table design_docs enable row level security;

-- RLS policies (users can only access their own data)
create policy "Users can CRUD own projects" on projects for all using (auth.uid() = user_id);
create policy "Users can CRUD own project files" on project_files for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy "Users can CRUD own messages" on messages for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy "Users can CRUD own scores" on interaction_scores for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy "Users can CRUD own control points" on control_points for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy "Users can CRUD own preferences" on preferences for all using (auth.uid() = user_id);
create policy "Users can CRUD own contexts" on enterprise_contexts for all using (auth.uid() = user_id);
create policy "Users can CRUD own artifacts" on verification_artifacts for all using (project_id in (select id from projects where user_id = auth.uid()));
create policy "Users can CRUD own design docs" on design_docs for all using (project_id in (select id from projects where user_id = auth.uid()));

-- Indexes
create index idx_projects_user on projects(user_id);
create index idx_project_files_project on project_files(project_id);
create index idx_messages_project on messages(project_id);
create index idx_scores_project on interaction_scores(project_id);
create index idx_preferences_user on preferences(user_id);
create index idx_contexts_user on enterprise_contexts(user_id);

-- Updated_at trigger
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger projects_updated_at before update on projects for each row execute function update_updated_at();
create trigger project_files_updated_at before update on project_files for each row execute function update_updated_at();
create trigger scores_updated_at before update on interaction_scores for each row execute function update_updated_at();
create trigger preferences_updated_at before update on preferences for each row execute function update_updated_at();
create trigger contexts_updated_at before update on enterprise_contexts for each row execute function update_updated_at();
create trigger design_docs_updated_at before update on design_docs for each row execute function update_updated_at();
