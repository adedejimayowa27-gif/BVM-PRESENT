create table admins (user_id uuid primary key references auth.users on delete cascade);
create table mentees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create table christmas_messages (
  mentee_id uuid primary key references mentees on delete cascade,
  body text not null, remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create table recognition_awards (
  mentee_id uuid primary key references mentees on delete cascade,
  title text not null, citation text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create table access_tokens (
  id uuid primary key default gen_random_uuid(),
  mentee_id uuid not null references mentees on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz, revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

create function touch() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['mentees','christmas_messages','recognition_awards','access_tokens'] loop
    execute format('create trigger touch before update on %I for each row execute function touch()', t);
  end loop;
end $$;
