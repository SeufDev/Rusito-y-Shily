-- Empezar de nuevo.
-- Queda: la fecha en que empezaron (el contador del universo), los animalitos de cada perfil,
-- la ciudad de cada uno y las canciones subidas al reproductor.
-- Se borra todo lo demás: cartas, recuerdos, juegos, ranking, logros, semillas, jardín, casita, hogar, refugio…
-- ANTES: en la web, Ajustes → "Descargar copia (.zip)", por las dudas. Esto no se puede deshacer.
-- Pegalo en Supabase → SQL Editor → Run.
begin;

delete from public.items where kind not in ('settings', 'profile', 'track');

-- de cada perfil quedan solo quién es, su huso horario y su ciudad
update public.items
set data = jsonb_strip_nulls(jsonb_build_object('who', data->'who', 'tz', data->'tz', 'place', data->'place'))
where kind = 'profile';

-- el próximo encuentro también vuelve a cero; la marca avisa a cada celu que borre sus logros vistos
update public.items
set data = (data - 'nextMeet') || jsonb_build_object('resetAt', now()::text)
where kind = 'settings';

commit;
