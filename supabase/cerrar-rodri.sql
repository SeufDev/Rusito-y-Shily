-- El refugio de Shil · paso 2 (solo después del ok de Rodri). Supabase → SQL Editor → Run.
-- Cierra la cuenta de Rodri: no puede volver a entrar ni leer nada de la web.
-- (Si algún día hiciera falta deshacerlo: banned_until = null y volver a sumarlo en public.people.)
update auth.users set banned_until = 'infinity'
where id = (select user_id from public.people where who = 'b');
delete from auth.sessions where user_id = (select user_id from public.people where who = 'b');
delete from public.people where who = 'b';
