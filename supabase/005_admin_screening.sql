-- Run once in Supabase SQL Editor if submitter save fails

alter table public.profiles
  add column if not exists notes text,
  add column if not exists admin_meta jsonb not null default '{}'::jsonb;

create policy "Admins update candidate profiles"
  on public.profiles for update
  using (public.is_admin() and role = 'candidate');

create policy "Admins delete candidate profiles"
  on public.profiles for delete
  using (public.is_admin() and role = 'candidate');

create policy "Admins insert assessments"
  on public.assessments for insert
  with check (public.is_admin());

create policy "Admins update assessments"
  on public.assessments for update
  using (public.is_admin());

create policy "Admins delete assessments"
  on public.assessments for delete
  using (public.is_admin());
