-- Cold Start sync: one row per record (card, session, habit, project, reminder, settings).
create table public.records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text        not null check (kind in ('items', 'sessions', 'habits', 'projects', 'reminders', 'settings')),
  id         text        not null,
  data       jsonb,
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

create index records_user_updated on public.records (user_id, updated_at);

-- The server stamps every write, so phones with a wrong clock still sync in order.
create function public.records_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

create trigger records_touch before insert or update on public.records
for each row execute function public.records_touch();

alter table public.records enable row level security;

create policy "own records: read"   on public.records for select to authenticated using ((select auth.uid()) = user_id);
create policy "own records: add"    on public.records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own records: change" on public.records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own records: remove" on public.records for delete to authenticated using ((select auth.uid()) = user_id);
