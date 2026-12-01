-- El refugio de Shil · paso 1 (se pega UNA vez en Supabase → SQL Editor → Run).
-- No cambia nada de lo que ya está: suma lo necesario para que ella elija su propia contraseña
-- y para habilitarle una nueva si se la olvida.

-- Lo privado ("private": true) lo lee solo quien lo escribió (por si no se había corrido privado.sql).
drop policy if exists "items: leer" on public.items;
create policy "items: leer" on public.items for select to authenticated
  using (public.my_who() is not null and (author = public.my_who() or coalesce(data->>'private', 'false') <> 'true'));

-- Una sola fila: cuándo eligió su contraseña y hasta cuándo puede elegir una nueva sin la anterior.
create table if not exists public.refugio (
  id int primary key default 1 check (id = 1),
  pw_set_at timestamptz,
  reset_open_until timestamptz
);
insert into public.refugio (id) values (1) on conflict (id) do nothing;
alter table public.refugio enable row level security; -- nadie la lee directo: solo con las funciones de abajo

-- Qué tiene que mostrar la entrada (no dice nada secreto).
create or replace function public.refugio_estado() returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object('needs_password', pw_set_at is null, 'reset_open', coalesce(reset_open_until > now(), false))
  from public.refugio where id = 1
$$;

-- Guarda la contraseña de Shil. Vale si la pide ella (con su sesión abierta)
-- o si Rodri habilitó una nueva (supabase/nueva-clave.sql) y todavía no venció.
create or replace function public.refugio_nueva_clave(clave text) returns boolean
language plpgsql security definer set search_path = public, extensions
as $$
declare
  abierta boolean;
  ella uuid;
begin
  if clave is null or length(clave) < 8 then raise exception 'La contraseña tiene que tener por lo menos 8 caracteres'; end if;
  select coalesce(reset_open_until > now(), false) into abierta from public.refugio where id = 1 for update;
  if not (coalesce(public.my_who() = 'a', false) or coalesce(abierta, false)) then return false; end if;
  select user_id into ella from public.people where who = 'a';
  if ella is null then return false; end if;
  update auth.users set encrypted_password = crypt(clave, gen_salt('bf', 10)), updated_at = now() where id = ella;
  update public.refugio set pw_set_at = now(), reset_open_until = null where id = 1;
  return true;
end
$$;

-- Si había una contraseña nueva habilitada pero ella entró con la de siempre, se vuelve a cerrar.
create or replace function public.refugio_cerrar() returns void
language sql security definer set search_path = public
as $$ update public.refugio set reset_open_until = null where id = 1 and public.my_who() = 'a' $$;

revoke all on function public.refugio_estado() from public;
revoke all on function public.refugio_nueva_clave(text) from public;
revoke all on function public.refugio_cerrar() from public;
grant execute on function public.refugio_estado() to anon, authenticated;
grant execute on function public.refugio_nueva_clave(text) to anon, authenticated;
grant execute on function public.refugio_cerrar() to authenticated;
