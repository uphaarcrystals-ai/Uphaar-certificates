-- R.G.S.T — Real Gem Stone Testing Lab
-- Run this in the Supabase SQL editor.

create extension if not exists "pgcrypto";

-- Admin access is handled in the app: a single password in ADMIN_PASSWORD
-- grants a signed session cookie, and all admin writes run server-side with
-- the service-role key. Nothing in this database trusts the anon key.

-- ---------------------------------------------------------------- crystals
create table if not exists crystals (
  id             uuid primary key default gen_random_uuid(),
  name           text not null unique,
  indian_name    text,
  category       text,          -- Quartz, Chalcedony, Feldspar, Beryl, Organic…
  ri             text,          -- "1.544-1.553" or "1.81"
  sg             text,          -- "2.65"
  hardness       text,          -- "7"
  default_colour text,
  default_shape  text default 'Beads',
  -- Warning surfaced in the admin UI when this stone is selected. Used for
  -- man-made materials and anything routinely mis-sold as natural.
  notes          text,
  created_at     timestamptz not null default now()
);

-- Safe to re-run against an existing install.
alter table crystals add column if not exists category text;
alter table crystals add column if not exists notes    text;

-- ---------------------------------------------------------------- batches
create table if not exists batches (
  id            uuid primary key default gen_random_uuid(),
  crystal_id    uuid references crystals(id),
  -- snapshot of the gem data at issue time (never changes if master data changes)
  crystal_name  text not null,
  indian_name   text,
  identification text,          -- "NATURAL SULEMANI (BRACELET)"
  colour        text,
  shape_cut     text,
  beads         text,
  weight_ct     text,
  dimension     text,
  ri            text,
  sg            text,
  hardness      text,
  inclusions    text,
  comment_type  text,           -- Natural | Semi-Natural | Treated | Synthetic | Lab-Grown
  remark        text,
  image_url     text,
  issued_via_name text,
  issued_via_logo text,
  copies        int not null default 1,
  created_at    timestamptz not null default now()
);

-- ------------------------------------------------------------ certificates
create sequence if not exists report_no_seq start 50001;

create table if not exists certificates (
  id               uuid primary key default gen_random_uuid(),
  batch_id         uuid not null references batches(id) on delete cascade,
  report_no        text not null unique,
  pin              text not null,
  qr_token         text not null unique,
  status           text not null default 'active',   -- active | revoked
  revoked_reason   text,
  scan_count       int not null default 0,
  first_scanned_at timestamptz,
  last_scanned_at  timestamptz,
  issued_on        date not null default current_date,
  created_at       timestamptz not null default now()
);

create index if not exists certificates_batch_idx on certificates(batch_id);
create index if not exists certificates_report_idx on certificates(report_no);

-- ---------------------------------------------------------------- scans
create table if not exists scans (
  id             bigserial primary key,
  certificate_id uuid not null references certificates(id) on delete cascade,
  scanned_at     timestamptz not null default now(),
  ip_hash        text,
  user_agent     text,
  referrer       text
);
create index if not exists scans_cert_idx on scans(certificate_id);

-- ------------------------------------------------------------- audit log
create table if not exists audit_log (
  id         bigserial primary key,
  action     text not null,
  target     text,
  detail     jsonb,
  created_at timestamptz not null default now()
);

-- =================================================================== RLS
-- RLS is on for every table and NO policies are defined, which denies anon and
-- authenticated outright. The admin app reaches these tables only through the
-- service-role key (which bypasses RLS) from server-side code that has already
-- checked the session cookie. The public verify pages reach them only through
-- the security-definer RPCs below, so report numbers and PINs can never be
-- enumerated with the anon key.
alter table crystals     enable row level security;
alter table batches      enable row level security;
alter table certificates enable row level security;
alter table scans        enable row level security;
alter table audit_log    enable row level security;

-- ====================================================== certificate minting

-- Creates N certificates for a batch. Report numbers come from a sequence so
-- concurrent admins can never collide; PIN and QR token are random per copy.
--
-- The QR token is built from gen_random_uuid() rather than pgcrypto's
-- gen_random_bytes: gen_random_uuid is core Postgres, so it resolves under the
-- pinned `search_path = public` above. pgcrypto lives in the `extensions`
-- schema on Supabase and would not be visible here. A v4 UUID carries 122 bits
-- of entropy — unguessable, while keeping the token short enough that the
-- printed QR code stays sparse and easy to scan off a small card.
create or replace function mint_certificates(p_batch_id uuid, p_count int)
returns setof certificates language plpgsql security definer set search_path = public as $$
declare i int;
begin
  if p_count < 1 or p_count > 500 then raise exception 'copies must be 1-500'; end if;

  for i in 1..p_count loop
    return query
      insert into certificates (batch_id, report_no, pin, qr_token)
      values (
        p_batch_id,
        'RGST-S' || nextval('report_no_seq'),
        lpad((floor(random() * 10000))::int::text, 4, '0'),
        replace(gen_random_uuid()::text, '-', '')
      )
      returning *;
  end loop;
end $$;

-- Callable only by the service role, never by anon or a signed-in end user.
revoke execute on function mint_certificates(uuid, int) from public, anon, authenticated;
grant execute on function mint_certificates(uuid, int) to service_role;

-- ============================================================ public RPCs

-- Look up a certificate by its unguessable QR token and record the scan.
create or replace function verify_by_token(p_token text, p_ua text default null, p_ref text default null)
returns json language plpgsql security definer set search_path = public as $$
declare c certificates; b batches;
begin
  select * into c from certificates where qr_token = p_token;
  if not found then return json_build_object('found', false); end if;
  select * into b from batches where id = c.batch_id;

  update certificates
     set scan_count       = scan_count + 1,
         first_scanned_at = coalesce(first_scanned_at, now()),
         last_scanned_at  = now()
   where id = c.id;

  insert into scans (certificate_id, user_agent, referrer) values (c.id, p_ua, p_ref);

  return json_build_object(
    'found', true,
    'status', c.status,
    'revoked_reason', c.revoked_reason,
    'report_no', c.report_no,
    'issued_on', c.issued_on,
    'scan_count', c.scan_count + 1,
    'gem', to_jsonb(b) - 'created_by' - 'crystal_id' - 'id'
  );
end $$;

-- Manual lookup: report number + PIN (what's printed on the card).
create or replace function verify_by_report(p_report text, p_pin text)
returns json language plpgsql security definer set search_path = public as $$
declare c certificates; b batches;
begin
  select * into c from certificates
   where upper(replace(report_no,' ','')) = upper(replace(p_report,' ','')) and pin = p_pin;
  if not found then return json_build_object('found', false); end if;
  select * into b from batches where id = c.batch_id;
  return json_build_object(
    'found', true,
    'status', c.status,
    'revoked_reason', c.revoked_reason,
    'report_no', c.report_no,
    'issued_on', c.issued_on,
    'token', c.qr_token,
    'gem', to_jsonb(b) - 'created_by' - 'crystal_id' - 'id'
  );
end $$;

grant execute on function verify_by_token(text, text, text) to anon, authenticated;
grant execute on function verify_by_report(text, text) to anon, authenticated;

-- =============================================================== storage
insert into storage.buckets (id, name, public)
values ('gems', 'gems', true)
on conflict (id) do nothing;

drop policy if exists gems_public_read on storage.objects;
create policy gems_public_read on storage.objects
  for select using (bucket_id = 'gems');

-- No write policy: uploads happen server-side with the service-role key.
drop policy if exists gems_admin_write on storage.objects;

-- ============================================================= seed data
-- The crystal library lives in seed-crystals.sql — run that after this file.
