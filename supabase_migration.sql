-- NEW: Collaborative Planning Tables

-- Planning Sessions
create table if not exists public.planning_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) not null,
  partner_id uuid references public.profiles(id),
  status text default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Questionnaire Responses
create table if not exists public.questionnaire_responses (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references public.planning_sessions(id) not null,
  user_id uuid references public.profiles(id) not null,
  mood text[],
  activity_type text[],
  budget text,
  time_preference text[],
  social_preference text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Generated Suggestions
create table if not exists public.generated_suggestions (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references public.planning_sessions(id) not null,
  activity_data jsonb not null,
  score integer,
  match_reasons text[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Votes
create table if not exists public.votes (
  id uuid default uuid_generate_v4() primary key,
  suggestion_id uuid references public.generated_suggestions(id) not null,
  user_id uuid references public.profiles(id) not null,
  vote_type text check (vote_type in ('love', 'like', 'dislike')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for new tables
alter table public.planning_sessions enable row level security;
alter table public.questionnaire_responses enable row level security;
alter table public.generated_suggestions enable row level security;
alter table public.votes enable row level security;

-- Policies for Planning Sessions
create policy "Users can view their own or partner's sessions"
  on planning_sessions for select
  using ( 
    auth.uid() = user_id OR 
    auth.uid() = partner_id OR
    auth.uid() in (select partner_id from profiles where id = user_id)
  );

create policy "Users can insert sessions"
  on planning_sessions for insert
  with check ( auth.uid() = user_id );

-- Policies for Questionnaire Responses
create policy "Users can view responses in their sessions"
  on questionnaire_responses for select
  using ( 
    exists (
      select 1 from planning_sessions s
      where s.id = session_id
      and (s.user_id = auth.uid() OR s.partner_id = auth.uid() OR s.user_id in (select partner_id from profiles where id = auth.uid()))
    )
  );

create policy "Users can insert their own responses"
  on questionnaire_responses for insert
  with check ( auth.uid() = user_id );

-- Policies for Generated Suggestions
create policy "Users can view suggestions in their sessions"
  on generated_suggestions for select
  using ( 
    exists (
      select 1 from planning_sessions s
      where s.id = session_id
      and (s.user_id = auth.uid() OR s.partner_id = auth.uid() OR s.user_id in (select partner_id from profiles where id = auth.uid()))
    )
  );

create policy "Users can insert suggestions"
  on generated_suggestions for insert
  with check ( 
    exists (
      select 1 from planning_sessions s
      where s.id = session_id
      and s.user_id = auth.uid()
    )
  );

-- Policies for Votes
create policy "Users can view votes in their sessions"
  on votes for select
  using ( 
    exists (
      select 1 from generated_suggestions g
      join planning_sessions s on s.id = g.session_id
      where g.id = suggestion_id
      and (s.user_id = auth.uid() OR s.partner_id = auth.uid() OR s.user_id in (select partner_id from profiles where id = auth.uid()))
    )
  );

create policy "Users can insert their own votes"
  on votes for insert
  with check ( auth.uid() = user_id );
