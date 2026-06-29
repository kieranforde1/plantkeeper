-- Watering groups
create table watering_groups (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  color         text not null default '#7B9E87',
  schedule_days int  not null,
  created_at    timestamptz default now()
);

-- Plants
create table plants (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  common_name   text,
  scientific_name text,
  photo_url     text,
  room          text,
  pot_diameter_cm int,
  pot_type      text,
  watering_group_id uuid references watering_groups(id) on delete set null,
  watering_frequency_days int,
  feeding_frequency_days  int,
  feed_type     text,
  light_requirement  text,
  humidity_preference text,
  temperature_min_c  int,
  temperature_max_c  int,
  difficulty         text,
  toxicity           text,
  positioning_notes text,
  repotting_notes   text,
  seasonal_notes    text,
  common_problems   text[],
  last_watered_at  timestamptz,
  last_fed_at      timestamptz,
  last_repotted_at timestamptz,
  date_acquired    date,
  identified_at    timestamptz,
  identification_confidence text,
  notes            text,
  is_retired       boolean not null default false,
  retired_at       timestamptz,
  retired_reason   text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger plants_updated_at
  before update on plants
  for each row execute function set_updated_at();

-- Care logs
create table care_logs (
  id        uuid primary key default gen_random_uuid(),
  plant_id  uuid not null references plants(id) on delete cascade,
  log_type  text not null,
  logged_at timestamptz not null default now(),
  notes     text,
  photo_url text,
  created_at timestamptz default now()
);

-- Plant photos
create table plant_photos (
  id        uuid primary key default gen_random_uuid(),
  plant_id  uuid not null references plants(id) on delete cascade,
  url       text not null,
  caption   text,
  tags      text[],
  taken_at  timestamptz default now(),
  created_at timestamptz default now()
);

-- Settings (single-row table)
create table settings (
  id              int primary key default 1,
  reminder_email  text,
  reminder_hour   int default 8,
  reminder_tz     text default 'UTC',
  room_light_levels jsonb default '{}',
  winter_mode     boolean default false,
  snooze_until    date,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

insert into settings (id) values (1);

create trigger settings_updated_at
  before update on settings
  for each row execute function set_updated_at();
