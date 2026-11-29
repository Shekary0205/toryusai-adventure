-- Isolated from existing application tables. Browsers cannot enumerate or edit saves.
create schema toryusai_private;
revoke all on schema toryusai_private from public, anon, authenticated;
grant usage on schema toryusai_private to service_role;

create table toryusai_private.saves (
  code text primary key check (code ~ '^[0-9]{6}$'),
  backup text not null check (length(backup) <= 16000 and backup ~ '^RYU1\.[A-Za-z0-9_-]+\.[a-f0-9]{8}$'),
  created_at timestamptz not null default now()
);
create table toryusai_private.save_limits (
  actor text not null check (actor ~ '^[a-f0-9]{64}$'),
  action text not null check (action in ('create', 'read')),
  bucket timestamptz not null,
  hits integer not null,
  primary key (actor, action)
);
alter table toryusai_private.saves enable row level security;
alter table toryusai_private.save_limits enable row level security;
revoke all on all tables in schema toryusai_private from public, anon, authenticated;
grant select, insert on toryusai_private.saves to service_role;
grant select, insert, update on toryusai_private.save_limits to service_role;

create function public.toryusai_save_allow(p_actor text, p_action text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  current_bucket timestamptz := date_trunc('minute', now());
  current_hits integer;
begin
  insert into toryusai_private.save_limits as limits (actor, action, bucket, hits)
  values (p_actor, p_action, current_bucket, 1)
  on conflict (actor, action) do update
  set bucket = excluded.bucket,
      hits = case when limits.bucket = excluded.bucket then limits.hits + 1 else 1 end
  returning hits into current_hits;
  return current_hits <= case when p_action = 'create' then 60 else 120 end;
end;
$$;

create function public.toryusai_save_create(p_code text, p_backup text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  insert into toryusai_private.saves (code, backup) values (p_code, p_backup)
  on conflict (code) do nothing;
  return found;
end;
$$;

create function public.toryusai_save_read(p_code text)
returns text language sql stable security invoker set search_path = '' as $$
  select backup from toryusai_private.saves where code = p_code;
$$;

revoke all on function public.toryusai_save_allow(text, text) from public, anon, authenticated;
revoke all on function public.toryusai_save_create(text, text) from public, anon, authenticated;
revoke all on function public.toryusai_save_read(text) from public, anon, authenticated;
grant execute on function public.toryusai_save_allow(text, text) to service_role;
grant execute on function public.toryusai_save_create(text, text) to service_role;
grant execute on function public.toryusai_save_read(text) to service_role;
