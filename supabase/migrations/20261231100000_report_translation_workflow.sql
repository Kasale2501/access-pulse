-- ACCESS PULSE: explicit-consent report translation workflow.
-- This migration is committed to the development branch only; it is not applied automatically.
alter table public.reports
  add column if not exists source_language text not null default 'de',
  add column if not exists translation_consent boolean not null default false,
  add column if not exists translation_consent_at timestamptz,
  add column if not exists translation_status text not null default 'not_requested';

alter table public.reports
  drop constraint if exists reports_source_language_check,
  add constraint reports_source_language_check
    check (source_language in ('de','en','fr','nl','pl','cs','da','lb','it','und')),
  drop constraint if exists reports_translation_status_check,
  add constraint reports_translation_status_check
    check (translation_status in ('not_requested','pending','translated','failed','not_required'));

create table if not exists public.report_translations (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  source_language text not null,
  target_language text not null check (target_language = 'en'),
  translated_text text not null,
  translation_method text not null default 'machine' check (translation_method = 'machine'),
  provider text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (report_id, target_language)
);

alter table public.report_translations enable row level security;

drop policy if exists "Admins can read report translations" on public.report_translations;
create policy "Admins can read report translations"
  on public.report_translations for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert report translations" on public.report_translations;
create policy "Admins can insert report translations"
  on public.report_translations for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update report translations" on public.report_translations;
create policy "Admins can update report translations"
  on public.report_translations for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

comment on table public.report_translations is
  'Machine translations of explicitly consented reports. Original reports.message remains unchanged; translation never changes verification status.';
comment on column public.reports.translation_consent is
  'Explicit submitter opt-in to send this report message to the configured external translation provider.';
comment on column public.reports.translation_status is
  'Translation workflow state only; it is not a report review or verification status.';
