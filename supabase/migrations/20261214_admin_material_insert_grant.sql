-- The upload flow stores the PDF, then inserts its metadata row.
-- The existing materials_admin_ins RLS policy keeps this insert admin-only.
-- This grant supplies the missing table-level INSERT privilege.

grant insert on table public.study_materials to authenticated;
