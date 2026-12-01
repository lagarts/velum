-- Hace administradora a TU cuenta. Antes creá el usuario en
-- Supabase > Authentication > Users > Add user (con tu email y una contraseña).
-- Cambiá el email de abajo por el tuyo y ejecutá.
insert into public.admins (user_id)
select id from auth.users where email = 'TU_EMAIL@ejemplo.com'
on conflict do nothing;
