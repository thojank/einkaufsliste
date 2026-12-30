-- Grundgerüst: ein Haushalt, seine Mitglieder, die Liste und Geräteschlüssel.
-- Einträge werden nie gelöscht, nur abgehakt.

create schema if not exists private;
revoke all on schema private from public;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.household_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade
);
create index household_members_household_idx on public.household_members (household_id);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  topic text not null check (length(btrim(topic)) between 1 and 50),
  note text check (length(note) <= 500),
  -- Verweis, zum Beispiel auf eine Aufgabe in Plane.
  link text check (link ~ '^https?://' and length(link) <= 500),
  -- Woher der Eintrag kam: app, assistent, home-assistant, siri ...
  source text not null default 'app' check (length(source) between 1 and 50),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
-- Derselbe Artikel steht höchstens einmal offen auf der Liste.
create unique index items_open_name_idx
  on public.items (household_id, lower(name)) where done_at is null;
create index items_household_created_idx on public.items (household_id, created_at desc);

create table public.device_keys (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 50),
  key_hash bytea not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index device_keys_household_idx on public.device_keys (household_id);

-- Hilfsfunktionen -----------------------------------------------------------

create function private.my_household() returns uuid
language sql stable security definer set search_path = '' as $$
  select household_id from public.household_members where user_id = (select auth.uid())
$$;

-- Wahr, wenn ein Mensch in der App angemeldet ist, falsch bei Claude, ChatGPT und Co.
create function private.is_direct_session() returns boolean
language sql stable set search_path = '' as $$
  select (select auth.uid()) is not null and (select auth.jwt() ->> 'client_id') is null
$$;

-- Trägt Artikel ein. p_items: [{name, topic?, guess?, note?, link?}]
-- Thema: ausdrücklich genannt, sonst wie beim letzten Mal, sonst geraten.
create function private.put_items(
  p_household uuid, p_items jsonb, p_source text, p_user uuid
) returns setof public.items
language plpgsql security definer set search_path = '' as $$
declare
  entry jsonb;
  v_name text;
  v_topic text;
begin
  if p_household is null then
    raise exception 'kein Haushalt' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'zwischen 1 und 50 Artikel erwartet' using errcode = '22023';
  end if;

  for entry in select value from jsonb_array_elements(p_items) loop
    v_name := btrim(entry ->> 'name');
    v_topic := nullif(btrim(entry ->> 'topic'), '');
    if v_topic is null then
      select i.topic into v_topic from public.items i
      where i.household_id = p_household and lower(i.name) = lower(v_name)
      order by i.created_at desc limit 1;
    end if;

    return query
      insert into public.items (household_id, name, topic, note, link, source, created_by)
      values (
        p_household, v_name,
        coalesce(v_topic, nullif(btrim(entry ->> 'guess'), ''), 'Sonstiges'),
        nullif(btrim(entry ->> 'note'), ''), nullif(btrim(entry ->> 'link'), ''),
        p_source, p_user
      )
      on conflict (household_id, lower(name)) where done_at is null
      do update set
        note = coalesce(excluded.note, public.items.note),
        link = coalesce(excluded.link, public.items.link)
      returning *;
  end loop;
end $$;

-- Nutzt einen Geräteschlüssel und liefert den Haushalt dazu.
create function private.household_for_key(p_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_household uuid;
begin
  update public.device_keys set last_used_at = now()
  where key_hash = sha256(convert_to(p_key, 'UTF8')) and revoked_at is null
  returning household_id into v_household;
  if v_household is null then
    raise exception 'ungültiger Geräteschlüssel' using errcode = '28000';
  end if;
  return v_household;
end $$;

-- Schnittstelle für die App -------------------------------------------------

create function public.add_items(p_items jsonb, p_source text default 'app')
returns setof public.items
language sql security definer set search_path = '' as $$
  select * from private.put_items(private.my_household(), p_items, p_source, auth.uid())
$$;

create function public.add_items_with_key(p_key text, p_items jsonb, p_source text)
returns setof public.items
language sql security definer set search_path = '' as $$
  select * from private.put_items(private.household_for_key(p_key), p_items, p_source, null)
$$;

create function public.open_items_with_key(p_key text)
returns setof public.items
language plpgsql security definer set search_path = '' as $$
declare v_household uuid := private.household_for_key(p_key);
begin
  return query select * from public.items
    where household_id = v_household and done_at is null
    order by topic, created_at;
end $$;

-- Der Schlüssel wird nur hier einmal im Klartext zurückgegeben.
create function public.create_device_key(p_label text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_household uuid := private.my_household();
  v_key text := 'ekl_' || encode(extensions.gen_random_bytes(32), 'hex');
begin
  if v_household is null or not private.is_direct_session() then
    raise exception 'nur in der App möglich' using errcode = '42501';
  end if;
  insert into public.device_keys (household_id, label, key_hash)
  values (v_household, btrim(p_label), sha256(convert_to(v_key, 'UTF8')));
  return v_key;
end $$;

create function public.revoke_device_key(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_direct_session() then
    raise exception 'nur in der App möglich' using errcode = '42501';
  end if;
  update public.device_keys set revoked_at = now()
  where id = p_id and household_id = private.my_household() and revoked_at is null;
end $$;

-- Einmalig im SQL-Editor ausführen, nachdem die Konten angelegt sind:
--   select private.setup_household('Zuhause', array['a@example.org', 'b@example.org']);
create function private.setup_household(p_name text, p_emails text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_count int;
begin
  insert into public.households (name) values (p_name) returning id into v_id;
  insert into public.household_members (user_id, household_id)
  select u.id, v_id from auth.users u
  where lower(u.email) in (select lower(e) from unnest(p_emails) e);
  get diagnostics v_count = row_count;
  if v_count <> cardinality(p_emails) then
    raise exception 'nur % von % Konten gefunden', v_count, cardinality(p_emails);
  end if;
  return v_id;
end $$;

-- Rechte ----------------------------------------------------------------------

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.items enable row level security;
alter table public.device_keys enable row level security;

create policy "eigener Haushalt" on public.households for select to authenticated
  using (id = (select private.my_household()));
create policy "Mitglieder im eigenen Haushalt" on public.household_members for select to authenticated
  using (household_id = (select private.my_household()));
create policy "eigene Liste lesen" on public.items for select to authenticated
  using (household_id = (select private.my_household()));
create policy "eigene Liste ändern" on public.items for update to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household()));
create policy "eigene Geräteschlüssel" on public.device_keys for select to authenticated
  using (household_id = (select private.my_household()) and (select private.is_direct_session()));

revoke all on public.households, public.household_members, public.items, public.device_keys
  from public, anon, authenticated;
grant select on public.households, public.household_members, public.items to authenticated;
grant update (name, topic, note, link, done_at) on public.items to authenticated;
-- Der Hash bleibt in der Datenbank.
grant select (id, household_id, label, created_at, last_used_at, revoked_at)
  on public.device_keys to authenticated;

revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.my_household(), private.is_direct_session() to authenticated;

revoke execute on function
  public.add_items(jsonb, text), public.add_items_with_key(text, jsonb, text),
  public.open_items_with_key(text), public.create_device_key(text), public.revoke_device_key(uuid)
  from public, anon, authenticated;
grant execute on function
  public.add_items(jsonb, text), public.create_device_key(text), public.revoke_device_key(uuid)
  to authenticated;
grant execute on function
  public.add_items_with_key(text, jsonb, text), public.open_items_with_key(text) to anon;
