-- Themen je Haushalt in eigener Reihenfolge und bekannte Artikel für Vorschläge.

create table public.topics (
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 50),
  position int not null,
  primary key (household_id, name)
);

-- Ein Artikel ohne Menge: aus „Butter 3x“ und „2 Stück Butter“ wird „Butter“.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  topic text not null check (length(btrim(topic)) between 1 and 50),
  -- Andere Schreibweisen, klein geschrieben: „leche“, „hacffleisch“.
  aliases text[] not null default '{}',
  uses int not null default 0 check (uses >= 0),
  last_used_at timestamptz
);
create unique index products_name_idx on public.products (household_id, lower(name));

alter table public.topics enable row level security;
alter table public.products enable row level security;
create policy "eigene Themen" on public.topics for select to authenticated
  using (household_id = (select private.my_household()));
create policy "eigene Artikel" on public.products for select to authenticated
  using (household_id = (select private.my_household()));
revoke all on public.topics, public.products from public, anon, authenticated;
grant select on public.topics, public.products to authenticated;

-- Entfernt Mengen am Anfang und am Ende, lässt aber „WD 40“ und „Mehl 405“ stehen.
-- Bleibt nichts übrig, gilt der ganze Text.
create function private.base_name(p_name text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(regexp_replace(regexp_replace(
    btrim(p_name),
    '^\d+([.,]\d+)?\s*((x|l|ml|kg|g|liter|gramm|kilo|stück|stk\.?|pack|packung(en)?|päckchen|dosen?|flaschen?|gläser|glas|becher|bund|beutel|tüten?|kisten?|kasten|rollen?)\s+|\s)\s*', '', 'i'),
    '(\s*\(\s*\d+\s*x?\s*\)|\s\d+\s*x|\sx\s*\d+|(?<=\w{3})\s\d{1,2})$', '', 'i')), ''), btrim(p_name))
$$;

create function private.find_product(p_household uuid, p_name text) returns public.products
language sql stable security definer set search_path = '' as $$
  select p.* from public.products p
  where p.household_id = p_household
    and (lower(p.name) = lower(private.base_name(p_name))
         or lower(private.base_name(p_name)) = any (p.aliases))
  order by lower(p.name) = lower(private.base_name(p_name)) desc
  limit 1
$$;

-- Merkt sich, was wie oft gekauft wird und wohin es gehört.
create function private.learn_from_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_product public.products := private.find_product(new.household_id, new.name);
begin
  if v_product.id is null then
    insert into public.products (household_id, name, topic, uses, last_used_at)
    values (new.household_id, private.base_name(new.name), new.topic, 1, new.created_at)
    on conflict (household_id, lower(name)) do nothing;
  elsif tg_op = 'INSERT' then
    update public.products set uses = uses + 1, last_used_at = new.created_at where id = v_product.id;
  else
    update public.products set topic = new.topic where id = v_product.id;
  end if;
  return null;
end $$;

-- Bisherige Einträge einmalig auswerten, dann laufend.
insert into public.products (household_id, name, topic, uses, last_used_at)
select distinct on (household_id, lower(private.base_name(name)))
  household_id, private.base_name(name), topic,
  count(*) over (partition by household_id, lower(private.base_name(name))),
  created_at
from public.items
order by household_id, lower(private.base_name(name)), created_at desc;

create trigger learn_new_item after insert on public.items
  for each row execute function private.learn_from_item();
create trigger learn_new_topic after update of topic on public.items
  for each row when (old.topic is distinct from new.topic)
  execute function private.learn_from_item();

-- Das Thema kommt jetzt vom bekannten Artikel, auch bei anderer Menge.
create or replace function private.put_items(
  p_household uuid, p_items jsonb, p_source text, p_user uuid
) returns setof public.items
language plpgsql security definer set search_path = '' as $$
declare
  entry jsonb;
  v_name text;
  v_topic text;
  v_product public.products;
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
    v_product := private.find_product(p_household, v_name);
    -- Andere Schreibweise ohne Menge: den gewohnten Namen nehmen.
    if lower(v_name) = any (v_product.aliases) then
      v_name := v_product.name;
    end if;

    -- Hat der Haushalt eigene Themen, gelten nur diese.
    v_topic := nullif(btrim(entry ->> 'topic'), '');
    if exists (select 1 from public.topics t where t.household_id = p_household) then
      select t.name into v_topic from public.topics t
      where t.household_id = p_household and lower(t.name) = lower(v_topic);
    end if;

    return query
      insert into public.items (household_id, name, topic, note, link, source, created_by)
      values (
        p_household, v_name,
        coalesce(v_topic, v_product.topic,
                 nullif(btrim(entry ->> 'guess'), ''), 'Andere'),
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

revoke execute on function
  private.base_name(text), private.find_product(uuid, text), private.learn_from_item()
  from public, anon, authenticated;
