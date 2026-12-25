-- LearnX schema, access policies, private PDF storage and initial subject catalog.
-- Run this once in Supabase SQL Editor on a new project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.administrators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  icon text not null default 'atom' check (icon in ('calculator', 'braces', 'atom', 'flask', 'globe', 'messages', 'wrench')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists subjects_name_ci_unique on public.subjects (lower(name));

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  unit_number integer not null check (unit_number between 1 and 5),
  title text not null default '',
  created_at timestamptz not null default now(),
  unique (subject_id, unit_number),
  unique (subject_id, id)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null,
  unit_id uuid not null,
  name text not null,
  created_at timestamptz not null default now(),
  foreign key (subject_id, unit_id) references public.units(subject_id, id) on delete restrict,
  unique (subject_id, unit_id, id)
);
create unique index if not exists topics_name_ci_unique on public.topics (unit_id, lower(name));

create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  subject_id uuid not null,
  unit_id uuid not null,
  topic_id uuid,
  storage_path text not null unique,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  mime_type text not null default 'application/pdf' check (mime_type = 'application/pdf'),
  is_published boolean not null default false,
  created_by uuid not null references public.administrators(user_id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  foreign key (subject_id, unit_id) references public.units(subject_id, id) on delete restrict,
  foreign key (subject_id, unit_id, topic_id) references public.topics(subject_id, unit_id, id) on delete restrict
);
create index if not exists materials_published_created_idx on public.study_materials (is_published, created_at desc);
create index if not exists materials_subject_unit_idx on public.study_materials (subject_id, unit_id);

create table if not exists public.bookmarks (
  user_id uuid not null references public.students(user_id) on delete cascade,
  material_id uuid not null references public.study_materials(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, material_id)
);

create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.students(user_id) on delete cascade,
  material_id uuid not null references public.study_materials(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists downloads_material_idx on public.downloads(material_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.students, public.administrators,
  public.subjects, public.units, public.topics, public.study_materials, public.bookmarks, public.downloads
to authenticated;

-- The role helpers run as the schema owner to avoid recursive RLS lookups.
create or replace function public.is_learnx_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles p join public.administrators a on a.user_id = p.id where p.id = auth.uid() and p.role = 'admin') $$;

create or replace function public.is_active_learnx_student()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles p join public.students s on s.user_id = p.id where p.id = auth.uid() and p.role = 'student' and s.active) $$;
grant execute on function public.is_learnx_admin() to authenticated;
grant execute on function public.is_active_learnx_student() to authenticated;

create or replace function public.create_learnx_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'student');
  insert into public.students (user_id, active) values (new.id, true);
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_learnx on auth.users;
create trigger on_auth_user_created_learnx after insert on auth.users for each row execute procedure public.create_learnx_profile();

create or replace function public.protect_learnx_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and (new.id <> old.id or new.role <> old.role or new.email <> old.email) then
    raise exception 'Profile identity and role are managed by LearnX.' using errcode = '42501';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists protect_learnx_profile_fields on public.profiles;
create trigger protect_learnx_profile_fields before update on public.profiles for each row execute procedure public.protect_learnx_profile();

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.administrators enable row level security;
alter table public.subjects enable row level security;
alter table public.units enable row level security;
alter table public.topics enable row level security;
alter table public.study_materials enable row level security;
alter table public.bookmarks enable row level security;
alter table public.downloads enable row level security;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_learnx_admin());
drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin" on public.profiles for update to authenticated using (id = auth.uid() or public.is_learnx_admin()) with check (id = auth.uid() or public.is_learnx_admin());

drop policy if exists "students read own or admin" on public.students;
create policy "students read own or admin" on public.students for select to authenticated using (user_id = auth.uid() or public.is_learnx_admin());
drop policy if exists "students admin manage" on public.students;
create policy "students admin manage" on public.students for all to authenticated using (public.is_learnx_admin()) with check (public.is_learnx_admin());

drop policy if exists "administrators read own or admin" on public.administrators;
create policy "administrators read own or admin" on public.administrators for select to authenticated using (user_id = auth.uid() or public.is_learnx_admin());
drop policy if exists "subjects read" on public.subjects;
create policy "subjects read" on public.subjects for select to authenticated using (public.is_active_learnx_student() or public.is_learnx_admin());
drop policy if exists "subjects admin manage" on public.subjects;
create policy "subjects admin manage" on public.subjects for all to authenticated using (public.is_learnx_admin()) with check (public.is_learnx_admin());

drop policy if exists "units read" on public.units;
create policy "units read" on public.units for select to authenticated using (public.is_active_learnx_student() or public.is_learnx_admin());
drop policy if exists "units admin manage" on public.units;
create policy "units admin manage" on public.units for all to authenticated using (public.is_learnx_admin()) with check (public.is_learnx_admin());

drop policy if exists "topics read" on public.topics;
create policy "topics read" on public.topics for select to authenticated using (public.is_active_learnx_student() or public.is_learnx_admin());
drop policy if exists "topics admin manage" on public.topics;
create policy "topics admin manage" on public.topics for all to authenticated using (public.is_learnx_admin()) with check (public.is_learnx_admin());

drop policy if exists "materials read published or admin" on public.study_materials;
create policy "materials read published or admin" on public.study_materials for select to authenticated using ((is_published and public.is_active_learnx_student()) or public.is_learnx_admin());
drop policy if exists "materials admin insert" on public.study_materials;
create policy "materials admin insert" on public.study_materials for insert to authenticated with check (public.is_learnx_admin() and created_by = auth.uid());
drop policy if exists "materials admin update" on public.study_materials;
create policy "materials admin update" on public.study_materials for update to authenticated using (public.is_learnx_admin()) with check (public.is_learnx_admin());
drop policy if exists "materials admin delete" on public.study_materials;
create policy "materials admin delete" on public.study_materials for delete to authenticated using (public.is_learnx_admin());

drop policy if exists "bookmarks read own" on public.bookmarks;
create policy "bookmarks read own" on public.bookmarks for select to authenticated using (user_id = auth.uid() and public.is_active_learnx_student());
drop policy if exists "bookmarks insert own published" on public.bookmarks;
create policy "bookmarks insert own published" on public.bookmarks for insert to authenticated with check (user_id = auth.uid() and public.is_active_learnx_student() and exists (select 1 from public.study_materials m where m.id = material_id and m.is_published));
drop policy if exists "bookmarks delete own" on public.bookmarks;
create policy "bookmarks delete own" on public.bookmarks for delete to authenticated using (user_id = auth.uid() and public.is_active_learnx_student());

drop policy if exists "downloads read own or admin" on public.downloads;
create policy "downloads read own or admin" on public.downloads for select to authenticated using (user_id = auth.uid() or public.is_learnx_admin());
drop policy if exists "downloads insert own published" on public.downloads;
create policy "downloads insert own published" on public.downloads for insert to authenticated with check (user_id = auth.uid() and public.is_active_learnx_student() and exists (select 1 from public.study_materials m where m.id = material_id and m.is_published));

-- Private storage: students may only read an object attached to a published note.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('study-materials', 'study-materials', false, 26214400, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 26214400, allowed_mime_types = array['application/pdf'];

drop policy if exists "learnx admin upload pdf" on storage.objects;
create policy "learnx admin upload pdf" on storage.objects for insert to authenticated with check (bucket_id = 'study-materials' and public.is_learnx_admin());
drop policy if exists "learnx read published pdf" on storage.objects;
create policy "learnx read published pdf" on storage.objects for select to authenticated using (
  bucket_id = 'study-materials' and (public.is_learnx_admin() or (public.is_active_learnx_student() and exists (
    select 1 from public.study_materials m where m.storage_path = name and m.is_published
  )))
);
drop policy if exists "learnx admin update pdf" on storage.objects;
create policy "learnx admin update pdf" on storage.objects for update to authenticated using (bucket_id = 'study-materials' and public.is_learnx_admin()) with check (bucket_id = 'study-materials' and public.is_learnx_admin());
drop policy if exists "learnx admin delete pdf" on storage.objects;
create policy "learnx admin delete pdf" on storage.objects for delete to authenticated using (bucket_id = 'study-materials' and public.is_learnx_admin());

-- Official subjects named in the brief (it says seven but lists six).
insert into public.subjects (name, description, icon) values
  ('Engineering Mathematics', 'Build confidence with the mathematical foundations behind engineering.', 'calculator'),
  ('Programming Language', 'Explore programming concepts, logic and practical coding skills.', 'braces'),
  ('Fundamentals of Electronic Engineering', 'Understand the circuits and principles that power modern devices.', 'atom'),
  ('Applied Chemistry for Smart Systems', 'Connect chemistry fundamentals to materials and smart technologies.', 'flask'),
  ('Environmental Studies', 'Learn the systems, choices and science shaping a sustainable future.', 'globe'),
  ('Professional Communication and Technical Writing', 'Communicate ideas clearly in academic and professional settings.', 'messages'),
  ('Fundamentals of Mechanical Engineering', 'Explore mechanics, machines, and engineering principles.', 'wrench')
on conflict do nothing;

insert into public.units (subject_id, unit_number, title)
select s.id, n.unit_number, ''
from public.subjects s cross join generate_series(1, 5) as n(unit_number)
where s.name in (
  'Engineering Mathematics', 'Programming Language', 'Fundamentals of Electronic Engineering',
  'Applied Chemistry for Smart Systems', 'Environmental Studies', 'Professional Communication and Technical Writing',
  'Fundamentals of Mechanical Engineering'
)
on conflict (subject_id, unit_number) do nothing;

-- No study materials are seeded. The dashboard reflects only real uploaded PDFs.

-- Promote an administrator manually after creating their Auth user in Supabase:
-- update public.profiles set role = 'admin' where email = 'admin@example.com';
-- delete from public.students where user_id = (select id from public.profiles where email = 'admin@example.com');
-- insert into public.administrators (user_id) select id from public.profiles where email = 'admin@example.com'
-- on conflict (user_id) do nothing;
