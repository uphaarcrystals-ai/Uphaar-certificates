-- Fix: "function gen_random_bytes(integer) does not exist"
--
-- mint_certificates ran with `search_path = public`, but gen_random_bytes
-- belongs to pgcrypto, which Supabase installs into the `extensions` schema.
-- It was therefore invisible to the function. gen_random_uuid() is core
-- Postgres, so it resolves under the pinned search_path — and a v4 UUID gives
-- 122 bits of entropy, which is plenty for an unguessable QR token.
--
-- Run this once in the Supabase SQL editor. Safe to re-run.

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

revoke execute on function mint_certificates(uuid, int) from public, anon, authenticated;
grant execute on function mint_certificates(uuid, int) to service_role;

-- Clean up batches left behind by the failed minting attempts. Each of these
-- has zero certificates, so nothing was ever issued or printed from them.
delete from batches b
where not exists (select 1 from certificates c where c.batch_id = b.id);
