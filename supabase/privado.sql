-- Para que lo privado (diario, metas privadas) quede privado de verdad.
-- Pegalo una sola vez en Supabase → SQL Editor → Run.
drop policy if exists "items: leer" on public.items;
create policy "items: leer" on public.items for select to authenticated
  using (public.my_who() is not null and (author = public.my_who() or coalesce(data->>'private', 'false') <> 'true'));
