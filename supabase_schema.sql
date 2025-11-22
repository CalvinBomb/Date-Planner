-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create profiles table to store user data and partner connection
create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  partner_id uuid references public.profiles(id),
  invite_code text unique,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;

-- Create policies for profiles
create policy "Public profiles are viewable by everyone"
  on profiles for select
  using ( true );

create policy "Users can insert their own profile"
  on profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update own profile"
  on profiles for update
  using ( auth.uid() = id );

-- Create date_plans table
create table public.date_plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) not null,
  activity jsonb not null,
  selected_time jsonb not null,
  status text default 'planned',
  location text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.date_plans enable row level security;

-- Create policies for date_plans
create policy "Users can view their own and partner's plans"
  on date_plans for select
  using ( 
    auth.uid() = user_id OR 
    auth.uid() in (select partner_id from profiles where id = user_id)
  );

create policy "Users can insert their own plans"
  on date_plans for insert
  with check ( auth.uid() = user_id );

create policy "Users can update their own plans"
  on date_plans for update
  using ( auth.uid() = user_id );

-- Function to handle new user signup automatically
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, invite_code)
  values (new.id, new.email, substring(md5(random()::text) from 0 for 7));
  return new;
end;
$$ language plpgsql security definer;

-- Trigger the function every time a user is created
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- NEW: Collaborative Planning Tables

-- Planning Sessions
create table public.planning_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) not null,
  partner_id uuid references public.profiles(id),
  status text default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Questionnaire Responses
create table public.questionnaire_responses (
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
create table public.generated_suggestions (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references public.planning_sessions(id) not null,
  activity_data jsonb not null,
  score integer,
  match_reasons text[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Votes
create table public.votes (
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
