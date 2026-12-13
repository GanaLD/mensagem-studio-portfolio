-- Versioned copy of the already-applied Mensagem Studio quote intake migration.
-- Do not reapply to project ktkikndmcsezuivfcsft.
create schema if not exists ms_quote_private;
revoke all on schema ms_quote_private from public, anon, authenticated, service_role;

create table if not exists ms_quote_private.requests (
  request_id uuid primary key,
  protocol text not null unique default ('MS-' || upper(replace(gen_random_uuid()::text, '-', ''))),
  created_at timestamptz not null default now(),
  contact_email text null check (char_length(contact_email) >= 3 and char_length(contact_email) <= 254) check (contact_email is null or contact_email = lower(contact_email)),
  request_data jsonb not null check (jsonb_typeof(request_data) = 'object' and octet_length(request_data::text) <= 16384),
  rate_key text not null check (rate_key ~ '^[0-9a-f]{64}$')
);

create table if not exists ms_quote_private.deliveries (
  request_id uuid not null references ms_quote_private.requests(request_id) on delete cascade,
  kind text not null check (kind = any (array['studio','customer'])),
  state text not null default 'pending' check (state = any (array['pending','sending','sent','review'])),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  first_attempt_at timestamptz null,
  provider_id text null,
  primary key (request_id, kind)
);

alter table ms_quote_private.requests enable row level security;
alter table ms_quote_private.deliveries enable row level security;

create or replace function public.ms_quote_record(p_request_id uuid, p_email text, p_data jsonb, p_rate_key text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare prior ms_quote_private.requests%rowtype;
declare result_protocol text;
begin
  if p_request_id is null or p_data is null or p_rate_key is null or p_rate_key !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_request';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(817420, 1);
  select * into prior from ms_quote_private.requests where request_id = p_request_id;
  if found then
    if prior.contact_email is distinct from p_email or prior.request_data is distinct from p_data then
      raise exception using errcode = '22023', message = 'request_mismatch';
    end if;
    return prior.protocol;
  end if;
  if (select count(*) from ms_quote_private.requests where created_at > now() - interval '1 hour' and rate_key = p_rate_key) >= 8
    or (p_email is not null and (select count(*) from ms_quote_private.requests where created_at > now() - interval '24 hours' and contact_email = p_email) >= 3)
    or (select count(*) from ms_quote_private.requests where created_at > now() - interval '24 hours') >= 40 then
    raise exception using errcode = 'P0001', message = 'rate_limited';
  end if;
  insert into ms_quote_private.requests (request_id, contact_email, request_data, rate_key)
    values (p_request_id, p_email, p_data, p_rate_key)
    returning protocol into result_protocol;
  insert into ms_quote_private.deliveries(request_id, kind) values (p_request_id, 'studio');
  if p_email is not null then
    insert into ms_quote_private.deliveries(request_id, kind) values (p_request_id, 'customer');
  end if;
  return result_protocol;
end
$function$;

revoke all on function public.ms_quote_record(uuid, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.ms_quote_record(uuid, text, jsonb, text) to service_role;