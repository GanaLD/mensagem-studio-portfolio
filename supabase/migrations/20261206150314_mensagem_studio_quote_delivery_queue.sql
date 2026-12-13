-- Server-only queue RPCs. The ms_quote_private schema remains inaccessible to API roles.
alter table ms_quote_private.deliveries drop constraint if exists deliveries_kind_check;
alter table ms_quote_private.deliveries add constraint deliveries_kind_check check (kind = any (array['studio','customer','marketing']));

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
    if coalesce((p_data ->> 'marketing_opt_in')::boolean, false) then
      insert into ms_quote_private.deliveries(request_id, kind) values (p_request_id, 'marketing');
    end if;
  end if;
  return result_protocol;
end
$function$;

create or replace function public.ms_quote_get_request(p_request_id uuid)
returns table(protocol text, contact_email text, request_data jsonb)
language sql
security definer
set search_path to ''
as $function$
  select r.protocol, r.contact_email, r.request_data
  from ms_quote_private.requests as r
  where r.request_id = p_request_id
$function$;

create or replace function public.ms_quote_claim_delivery(p_request_id uuid, p_kind text)
returns table(request_id uuid, kind text, attempts integer, first_attempt_at timestamptz)
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if p_kind not in ('studio','customer','marketing') then
    raise exception using errcode = '22023', message = 'invalid_delivery';
  end if;
  return query
    update ms_quote_private.deliveries as d
    set state = 'sending',
        attempts = d.attempts + 1,
        first_attempt_at = coalesce(d.first_attempt_at, pg_catalog.now())
    where d.request_id = p_request_id
      and d.kind = p_kind
      and d.state = 'pending'
      and d.next_attempt_at <= pg_catalog.now()
    returning d.request_id, d.kind, d.attempts, d.first_attempt_at;
end
$function$;

create or replace function public.ms_quote_finish_delivery(
  p_request_id uuid,
  p_kind text,
  p_state text,
  p_provider_id text default null,
  p_retry_seconds integer default 0
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare changed integer;
begin
  if p_kind not in ('studio','customer','marketing')
    or p_state not in ('sent','pending','review')
    or p_retry_seconds < 0 or p_retry_seconds > 604800 then
    raise exception using errcode = '22023', message = 'invalid_delivery_update';
  end if;
  update ms_quote_private.deliveries as d
  set state = p_state,
      provider_id = coalesce(p_provider_id, d.provider_id),
      next_attempt_at = pg_catalog.now() + pg_catalog.make_interval(secs => p_retry_seconds)
  where d.request_id = p_request_id and d.kind = p_kind and d.state = 'sending';
  get diagnostics changed = row_count;
  return changed = 1;
end
$function$;

create or replace function public.ms_quote_due_deliveries(p_limit integer default 20)
returns table(request_id uuid, kind text)
language sql
security definer
set search_path to ''
as $function$
  select d.request_id, d.kind
  from ms_quote_private.deliveries as d
  where d.state = 'pending' and d.next_attempt_at <= pg_catalog.now()
  order by d.next_attempt_at
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
$function$;

revoke all on function public.ms_quote_record(uuid, text, jsonb, text) from public, anon, authenticated;
revoke all on function public.ms_quote_get_request(uuid) from public, anon, authenticated;
revoke all on function public.ms_quote_claim_delivery(uuid, text) from public, anon, authenticated;
revoke all on function public.ms_quote_finish_delivery(uuid, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.ms_quote_due_deliveries(integer) from public, anon, authenticated;
grant execute on function public.ms_quote_record(uuid, text, jsonb, text) to service_role;
grant execute on function public.ms_quote_get_request(uuid) to service_role;
grant execute on function public.ms_quote_claim_delivery(uuid, text) to service_role;
grant execute on function public.ms_quote_finish_delivery(uuid, text, text, text, integer) to service_role;
grant execute on function public.ms_quote_due_deliveries(integer) to service_role;