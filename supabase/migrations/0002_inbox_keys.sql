-- Personal keys that let Apple Shortcuts (Siri, Action button, OCR) add tasks without a sign-in.
-- Only a hash is stored; the plain key is shown once in the app.
create table public.inbox_keys (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  key_hash   text not null unique,
  created_at timestamptz not null default now()
);
alter table public.inbox_keys enable row level security;
create policy "own key: read" on public.inbox_keys for select to authenticated using ((select auth.uid()) = user_id);

-- Makes (or replaces) the caller's key and returns it once.
create function public.new_inbox_key() returns text
language plpgsql security definer set search_path = '' as $$
declare
  k text := 'cs_' || encode(extensions.gen_random_bytes(18), 'hex');
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.inbox_keys (user_id, key_hash)
  values (auth.uid(), encode(extensions.digest(k, 'sha256'), 'hex'))
  on conflict (user_id) do update set key_hash = excluded.key_hash, created_at = now();
  return k;
end $$;
revoke all on function public.new_inbox_key() from public, anon;
grant execute on function public.new_inbox_key() to authenticated;
