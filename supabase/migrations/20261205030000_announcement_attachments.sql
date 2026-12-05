-- Files attached to announcements (PDF, images, documents), members only.
alter table public.announcements
  add column attachments jsonb not null default '[]'::jsonb
  check (jsonb_typeof(attachments) = 'array');

insert into storage.buckets (id, name, public, file_size_limit) values
  ('announcement-files', 'announcement-files', false, 20 * 1024 * 1024)
on conflict (id) do nothing;

create policy announcement_files_read on storage.objects for select to authenticated
  using (bucket_id = 'announcement-files' and (select private.is_active_member()));
create policy announcement_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'announcement-files' and (select private.is_admin()));
create policy announcement_files_update on storage.objects for update to authenticated
  using (bucket_id = 'announcement-files' and (select private.is_admin()))
  with check (bucket_id = 'announcement-files' and (select private.is_admin()));
create policy announcement_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'announcement-files' and (select private.is_admin()));
