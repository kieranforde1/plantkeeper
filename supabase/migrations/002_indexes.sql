create index care_logs_plant_id_idx  on care_logs(plant_id);
create index care_logs_logged_at_idx on care_logs(logged_at desc);
create index plant_photos_plant_id_idx on plant_photos(plant_id);
create index plants_room_idx         on plants(room) where room is not null;
create index plants_group_idx        on plants(watering_group_id) where watering_group_id is not null;
create index plants_active_idx       on plants(is_retired) where is_retired = false;
