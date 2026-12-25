# LearnX

LearnX is a responsive study library for students, with separate student and administrator sign-in, subject and unit organization, secure PDF uploads, an in-browser PDF reader, bookmarks, search, and download tracking. The reader uses the browser’s native PDF controls for page navigation and zoom.

## Run the app

Requirements: Node.js 20 or newer and a Supabase project.

### Create a Supabase project

1. Sign in to the [Supabase Dashboard](https://supabase.com/dashboard) and choose **New project**.
2. Select an organization, name the project **LearnX**, choose a region close to the students who will use it, and set a strong database password. Save that password privately; LearnX does not need it.
3. Wait for the project to finish provisioning. Open its **Connect** dialog and copy the project URL and publishable key.

Project creation must be completed by the project owner in their Supabase account. Do not share the database password or any secret/service-role key.

```sh
pnpm install
Copy-Item .env.example .env
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` using the project URL and publishable key from Supabase’s project **Connect** dialog. The older `VITE_SUPABASE_ANON_KEY` name is also accepted. Publishable keys are intended for browser apps and are limited by the included RLS policies; never put a secret/service-role key in frontend code.

This LearnX workspace is connected to an existing Supabase project that already has users, students, subjects, units, storage, and access policies. Do **not** run `supabase/schema.sql` on that project: it is for a separate, empty database layout. Run [`supabase/migrations/20261213_existing_learnx_project.sql`](supabase/migrations/20261213_existing_learnx_project.sql) in that project's SQL Editor. It adds the seventh subject and any missing Units 1–5, and enables each active student to record their own published-material downloads. The script keeps existing accounts, materials, and units.

Also run [`supabase/migrations/20261214_admin_material_insert_grant.sql`](supabase/migrations/20261214_admin_material_insert_grant.sql) in the same SQL Editor. The upload flow needs an INSERT grant on `public.study_materials`; the existing `materials_admin_ins` row-level security policy continues to restrict inserts to administrators.

Then start the development server:

```sh
pnpm dev --host 127.0.0.1
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) on the same computer. Students use `/student/login`; administrators use `/admin/login`.

## Create the first administrator

There is no public administrator registration. Create the account in Supabase Dashboard → Authentication → Users → Add user, then run the following in SQL Editor, replacing the email:

```sql
insert into public.administrators (user_id)
select id from public.users where email = 'admin@example.com'
on conflict (user_id) do nothing;

delete from public.students
where user_id = (select id from public.users where email = 'admin@example.com');
```

The Supabase Auth user must exist before these statements run. Use the separate Admin sign-in page after promotion.

## Authentication and email settings

Enable email/password authentication in Supabase. If email confirmation is enabled, add the app’s local and deployed URLs to Supabase Auth’s redirect allow list. Student registration creates a student profile; administrators can pause or re-enable access from **Student access**. Paused accounts are blocked by both the UI and database/storage policies.

Configure a password recovery email template in Supabase that sends users through the redirect URL supplied by LearnX. The student and admin pages each handle the recovery link and let the user choose a new password.

## Security model

- Student and admin routes are separate, and the role is checked after Supabase sign-in.
- RLS on PostgreSQL tables controls records by authenticated role and student account status.
- The PDF bucket is private. Only admins can upload, replace or delete objects; active students can read objects attached to published materials.
- Download events are recorded per signed-in student. The app only uses the Supabase publishable/anon key.
- Admin accounts are provisioned privately in Supabase; the public site has no admin registration flow.

The frontend expects this project schema. For production, keep Supabase Auth redirect URLs limited to your app’s origins and do not weaken the included RLS/storage policies.

## Initial catalog

The catalog includes the six names in the original list plus **Fundamentals of Mechanical Engineering**, supplied as the seventh subject. No sample PDFs are shown as real content.
