-- Si Shil se olvida la contraseña (te llega un correo cuando toca "Me olvidé mi contraseña"):
-- 1. Entrá a supabase.com → el proyecto de la web → SQL Editor.
-- 2. Pegá esta línea y tocá Run.
-- 3. Listo. Durante 3 días, cuando ella entre a la web le aparece para elegir una contraseña nueva.
--    Apenas la elige, se cierra sola. Si pasan los 3 días sin que entre, repetí el paso 2.
update public.refugio set reset_open_until = now() + interval '3 days' where id = 1;
