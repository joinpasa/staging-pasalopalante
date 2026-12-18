-- BI Leads: scheduling + drip sending. Run AFTER 002. Safe to re-run.
alter table broadcasts add column if not exists send_mode             text    not null default 'now';   -- 'now' | 'schedule'
alter table broadcasts add column if not exists schedule_local        text    not null default '';      -- what the person typed, e.g. 2026-12-20T09:00
alter table broadcasts add column if not exists timezone              text    not null default '';      -- IANA name, e.g. Europe/London
alter table broadcasts add column if not exists scheduled_at          timestamptz;                      -- the real moment (UTC) it starts
alter table broadcasts add column if not exists schedule_error        text    not null default '';
alter table broadcasts add column if not exists drip_enabled          boolean not null default false;
alter table broadcasts add column if not exists drip_batch_size       int     not null default 50;
alter table broadcasts add column if not exists drip_interval_minutes int     not null default 1440;
alter table broadcasts add column if not exists drip_limit            int     not null default 0;       -- max people in total, 0 = everyone
alter table broadcasts add column if not exists batch_started_at      timestamptz;                      -- set while a batch is being sent
alter table broadcasts add column if not exists next_batch_at         timestamptz;                      -- next batch is not sent before this

-- Allow the new "scheduled" status.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'broadcasts'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%draft%sending%'
  loop
    execute format('alter table broadcasts drop constraint %I', c);
  end loop;
  alter table broadcasts add constraint broadcasts_status_check
    check (status in ('draft', 'scheduled', 'sending', 'sent', 'cancelled'));
end $$;

create index if not exists broadcasts_scheduled_idx on broadcasts (scheduled_at) where status = 'scheduled';

grant select, insert, update, delete on all tables in schema public to service_role;
