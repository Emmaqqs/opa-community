-- Función para obtener los correos de todos los usuarios registrados, de forma segura
-- Solo puede ser ejecutado por usuarios autenticados para que un anónimo no extraiga nuestra DB de correos.
create or replace function public.get_all_user_emails()
returns setof text 
language plpgsql
security definer -- Security Definer corre la función con el privilegio del creador (admin bypass RLS limit)
as $$
begin
  -- Pequeña capa de seguridad: el requester debe estar autenticado en Supabase
  if auth.role() = 'authenticated' then
    return query select email::text from auth.users where email is not null;
  else
    raise exception 'Not authorized';
  end if;
end;
$$;
