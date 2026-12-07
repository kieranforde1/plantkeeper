-- The photo bucket. Photos are public to view by address. Uploads use one-off
-- links made by the server, so the public key needs no write access.
insert into storage.buckets (id, name, public)
values ('plant-photos', 'plant-photos', true)
on conflict (id) do nothing;

-- Remove the write policies that earlier copies of the app needed.
drop policy if exists "anon can upload plant photos" on storage.objects;
drop policy if exists "anon can update plant photos" on storage.objects;
drop policy if exists "anon can delete plant photos" on storage.objects;

-- Newer Supabase projects don't give the server access to new tables by default.
grant all on table watering_groups, plants, care_logs, plant_photos, settings to service_role;
