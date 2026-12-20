-- Silbenbau: Spielstand-Sync. Einmal im Supabase SQL-Editor ausführen.
create table if not exists public.spielstand(
  code text primary key check (length(code) >= 12),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- Kein direkter Zugriff von außen: RLS an, keine Policies.
alter table public.spielstand enable row level security;

create or replace function public.get_state(p_code text)
returns table(data jsonb, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select s.data, s.updated_at from public.spielstand s where s.code = p_code;
$$;

create or replace function public.put_state(p_code text, p_data jsonb)
returns timestamptz
language sql security definer set search_path = public as $$
  insert into public.spielstand(code, data, updated_at) values (p_code, p_data, now())
  on conflict (code) do update set data = excluded.data, updated_at = now()
  returning updated_at;
$$;

revoke all on function public.get_state(text) from public;
revoke all on function public.put_state(text, jsonb) from public;
grant execute on function public.get_state(text) to anon;
grant execute on function public.put_state(text, jsonb) to anon;
