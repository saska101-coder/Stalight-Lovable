create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create type public.character_state as enum
  ('neutral', 'nervous', 'angry', 'afraid', 'lying', 'confused', 'cooperative', 'exhausted');
create type public.character_asset_kind as enum ('portrait', 'loop');

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  game_key text unique,
  name text not null,
  rank_job text not null default '',
  gameplay_role text not null default '',
  description text not null default '',
  story_notes text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index characters_sort_idx on public.characters (sort_order, created_at);
grant select, insert, update, delete on public.characters to authenticated;
grant all on public.characters to service_role;
alter table public.characters enable row level security;
create policy "Admins manage characters" on public.characters
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger characters_touch before update on public.characters
  for each row execute function public.touch_updated_at();

create table public.character_relationships (
  id uuid primary key default gen_random_uuid(),
  from_character_id uuid not null references public.characters(id) on delete cascade,
  to_character_id uuid not null references public.characters(id) on delete cascade,
  kind text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (from_character_id, to_character_id, kind),
  check (from_character_id <> to_character_id)
);
create index character_relationships_to_idx on public.character_relationships (to_character_id);
grant select, insert, update, delete on public.character_relationships to authenticated;
grant all on public.character_relationships to service_role;
alter table public.character_relationships enable row level security;
create policy "Admins manage character relationships" on public.character_relationships
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.character_assets (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters(id) on delete cascade,
  state public.character_state not null,
  kind public.character_asset_kind not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (character_id, state, kind)
);
grant select, insert, update, delete on public.character_assets to authenticated;
grant all on public.character_assets to service_role;
alter table public.character_assets enable row level security;
create policy "Admins manage character assets" on public.character_assets
  for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger character_assets_touch before update on public.character_assets
  for each row execute function public.touch_updated_at();

create policy "Admins read character media" on storage.objects
  for select to authenticated
  using (bucket_id = 'character-media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins upload character media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'character-media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins replace character media" on storage.objects
  for update to authenticated
  using (bucket_id = 'character-media' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'character-media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete character media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'character-media' and (select public.has_role((select auth.uid()), 'admin')));

insert into public.characters (game_key, name, rank_job, description, sort_order) values
  ('mara', 'Mara Solberg', 'dokkmérnök', 'Udvarias, szakmai, kerüli a konkrét időpontokat.', 1),
  ('reyhe', 'Tomas Reyhe', 'teherhajó-kapitány', 'Ingerült, védekező, gyorsan felkapja a vizet.', 2),
  ('juno', 'Juno Abara', 'éjszakai takarítódrón-kezelő', 'Ideges, kapkodó, fél a bajtól.', 3),
  ('okafor', 'Okafor főnök', 'állomásbiztonsági vezető', 'Fáradt, hivatalos, le akarja zárni az ügyet.', 4);