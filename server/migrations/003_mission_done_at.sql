alter table missions add column done_at timestamptz;

update missions
set done_at = ends_at
where status = 'done';
