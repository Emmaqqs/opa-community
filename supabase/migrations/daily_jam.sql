-- Tabla para Anuncios Generales (Jams, Eventos, Avisos)
create table if not exists public.announcements (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text not null check (type in ('jam', 'info', 'warning', 'event')) default 'info',
  title text not null,
  content text,
  url text,
  is_active boolean default true,
  starts_at timestamp with time zone default timezone('utc'::text, now()),
  expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Trigger: Solo puede haber UN ANUNCIO de tipo 'jam' activo a la vez
create or replace function public.ensure_single_active_jam()
returns trigger as $$
begin
  -- Si el nuevo anuncio es un 'jam' y está activo...
  if new.is_active = true and new.type = 'jam' then
    -- ...desactiva todos los otros anuncios que también sean 'jam' y estén activos
    update public.announcements
    set is_active = false
    where id != new.id and type = 'jam' and is_active = true;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_active_jam on public.announcements;
create trigger on_active_jam
  before insert or update on public.announcements
  for each row execute procedure public.ensure_single_active_jam();

-- Habilitar RLS
alter table public.announcements enable row level security;

-- Borrar politicas existentes para eviter errores de duplicado
drop policy if exists "Announcements viewable by everyone" on public.announcements;
drop policy if exists "Authenticated users can insert announcements" on public.announcements;
drop policy if exists "Authenticated users can update announcements" on public.announcements;

-- Crear las nuevas politicas de RLS
create policy "Announcements viewable by everyone" 
  on public.announcements for select 
  using (true);

create policy "Authenticated users can insert announcements" 
  on public.announcements for insert 
  with check (auth.role() = 'authenticated');

create policy "Authenticated users can update announcements" 
  on public.announcements for update 
  using (auth.role() = 'authenticated');
