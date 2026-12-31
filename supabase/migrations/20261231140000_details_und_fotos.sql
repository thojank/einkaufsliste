-- Längere Details und Fotos am Artikel.

alter table public.items drop constraint items_note_check;
alter table public.items add constraint items_note_check check (length(note) <= 2000);
-- Pfade im Bucket „fotos“, je Bild <Haushalt>/<Kennung>.jpg.
alter table public.items add column photos text[] not null default '{}'
  constraint items_photos_check check (cardinality(photos) <= 10);

-- Gemeinsam Eingetragenes behält so seine Reihenfolge, now() wäre für alle gleich.
alter table public.items alter column created_at set default clock_timestamp();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 4194304, array['image/jpeg'])
on conflict (id) do nothing;

-- Der erste Ordner im Pfad ist der Haushalt. Assistenten dürfen Fotos nur ansehen.
create policy "eigene Fotos ansehen" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select private.my_household())::text);
create policy "eigene Fotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select private.my_household())::text
    and (select private.is_direct_session()));
create policy "eigene Fotos entfernen" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select private.my_household())::text
    and (select private.is_direct_session()));

-- Anhängen und Entfernen in einem Schritt, damit zwei Leute sich nichts überschreiben.
create function public.add_item_photo(p_item uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_household uuid := private.my_household();
begin
  if not private.is_direct_session() or p_path not like v_household || '/%' then
    raise exception 'nur in der App möglich' using errcode = '42501';
  end if;
  update public.items set photos = photos || p_path where id = p_item and household_id = v_household;
  if not found then
    raise exception 'Artikel nicht gefunden' using errcode = 'P0002';
  end if;
end $$;

create function public.remove_item_photo(p_item uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_direct_session() then
    raise exception 'nur in der App möglich' using errcode = '42501';
  end if;
  update public.items set photos = array_remove(photos, p_path)
  where id = p_item and household_id = private.my_household();
end $$;

revoke execute on function public.add_item_photo(uuid, text), public.remove_item_photo(uuid, text)
  from public, anon, authenticated;
grant execute on function public.add_item_photo(uuid, text), public.remove_item_photo(uuid, text)
  to authenticated;
