-- Safe, repeatable setup for the existing LearnX project schema.
-- It preserves existing subjects, units, accounts, and materials.

insert into public.subjects (slug, name, description, icon, sort_order)
select
  'fundamentals-of-mechanical-engineering',
  'Fundamentals of Mechanical Engineering',
  'Explore mechanics, machines, and engineering principles.',
  'wrench',
  coalesce((select max(sort_order) + 1 from public.subjects), 1)
where not exists (
  select 1 from public.subjects where slug = 'fundamentals-of-mechanical-engineering'
);

insert into public.units (subject_id, unit_number, title)
select subject.id, unit.unit_number, 'Unit ' || unit.unit_number
from public.subjects as subject
cross join generate_series(1, 5) as unit(unit_number)
where subject.slug = 'fundamentals-of-mechanical-engineering'
  and not exists (
    select 1 from public.units as existing
    where existing.subject_id = subject.id
      and existing.unit_number = unit.unit_number
  );

grant insert on table public.material_downloads to authenticated;
drop policy if exists material_downloads_insert_own_published on public.material_downloads;
create policy material_downloads_insert_own_published
on public.material_downloads
for insert to authenticated
with check (
  user_id = auth.uid()
  and public.is_active_student()
  and exists (
    select 1 from public.study_materials as material
    where material.id = material_downloads.material_id
      and material.status = 'published'
  )
);
