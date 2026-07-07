-- Enable Row-Level Security on all public tables.
-- The app has no end-user auth; every table read/write goes through the
-- server-side API routes using the service role key (lib/supabase-server.ts),
-- which bypasses RLS regardless of policies. The anon key (lib/supabase.ts)
-- is only used client-side for Storage uploads, never for table access.
-- With RLS enabled and no policies, the anon/authenticated roles lose direct
-- table access while the service role keeps working unaffected.

alter table watering_groups enable row level security;
alter table plants           enable row level security;
alter table care_logs        enable row level security;
alter table plant_photos     enable row level security;
alter table settings         enable row level security;
