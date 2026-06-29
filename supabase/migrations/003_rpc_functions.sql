-- 1. Log a care event and update the plant's timestamp in one transaction
create or replace function log_care_event(
  p_plant_id  uuid,
  p_log_type  text,
  p_notes     text    default null,
  p_photo_url text    default null
) returns care_logs language plpgsql as $$
declare v_log care_logs;
begin
  insert into care_logs (plant_id, log_type, notes, photo_url)
  values (p_plant_id, p_log_type, p_notes, p_photo_url)
  returning * into v_log;
  case p_log_type
    when 'watered'  then update plants set last_watered_at  = v_log.logged_at where id = p_plant_id;
    when 'fed'      then update plants set last_fed_at      = v_log.logged_at where id = p_plant_id;
    when 'repotted' then update plants set last_repotted_at = v_log.logged_at where id = p_plant_id;
    else null;
  end case;
  return v_log;
end $$;

-- 2. Undo the most recent care log of a given type for a plant
create or replace function undo_care_log(p_log_id uuid)
returns void language plpgsql as $$
declare
  v_log         care_logs;
  v_prev_time   timestamptz;
begin
  select * into v_log from care_logs where id = p_log_id;
  if not found then raise exception 'Log % not found', p_log_id; end if;
  case v_log.log_type
    when 'watered' then
      select logged_at into v_prev_time from care_logs
      where plant_id = v_log.plant_id and log_type = 'watered' and id != p_log_id
      order by logged_at desc limit 1;
      update plants set last_watered_at = v_prev_time where id = v_log.plant_id;
    when 'fed' then
      select logged_at into v_prev_time from care_logs
      where plant_id = v_log.plant_id and log_type = 'fed' and id != p_log_id
      order by logged_at desc limit 1;
      update plants set last_fed_at = v_prev_time where id = v_log.plant_id;
    when 'repotted' then
      select logged_at into v_prev_time from care_logs
      where plant_id = v_log.plant_id and log_type = 'repotted' and id != p_log_id
      order by logged_at desc limit 1;
      update plants set last_repotted_at = v_prev_time where id = v_log.plant_id;
    else null;
  end case;
  delete from care_logs where id = p_log_id;
end $$;

-- 3. Water every plant in a group atomically
create or replace function water_group(p_group_id uuid)
returns setof care_logs language plpgsql as $$
declare
  v_plant plants%rowtype;
  v_log   care_logs;
begin
  for v_plant in
    select * from plants
    where watering_group_id = p_group_id and is_retired = false
  loop
    insert into care_logs (plant_id, log_type)
    values (v_plant.id, 'watered')
    returning * into v_log;
    update plants set last_watered_at = v_log.logged_at where id = v_plant.id;
    return next v_log;
  end loop;
end $$;

-- 4. Rename a room across all plant records atomically
create or replace function rename_room(p_old text, p_new text)
returns integer language plpgsql as $$
declare v_count integer;
begin
  update plants set room = p_new where room = p_old;
  get diagnostics v_count = row_count;
  return v_count;
end $$;
