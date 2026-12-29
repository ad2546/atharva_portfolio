begin;
create schema if not exists portfolio;
revoke all on schema portfolio from public, anon, authenticated;
create table portfolio.jobs (
  id uuid primary key default gen_random_uuid(),
  ticket uuid unique not null,
  created timestamptz not null default now(),
  started timestamptz,
  domain text not null,
  contact jsonb not null,
  result jsonb,
  failed boolean not null default false
);
create index jobs_day on portfolio.jobs(created);
create table portfolio.events (created timestamptz default now(), data jsonb not null);
create index events_day on portfolio.events(created);
create table portfolio.worker (digest text primary key);
alter table portfolio.jobs enable row level security;
alter table portfolio.events enable row level security;
alter table portfolio.worker enable row level security;

create function public.portfolio_request(ticket_id uuid, details jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  job portfolio.jobs;
  site text;
  midnight timestamptz := date_trunc('day',now(),'UTC');
begin
  if ticket_id is null then raise exception 'Missing ticket'; end if;
  if details is not null then perform pg_advisory_xact_lock(45780291); end if;
  select * into job from portfolio.jobs where ticket=ticket_id;
  if found then
    if job.failed or job.created < now()-interval '2 hours' or
       (job.result is null and job.started < now()-interval '10 minutes') then
      return '{"phase":"failed","error":"This report expired or could not be completed."}';
    end if;
    if job.result is not null then return jsonb_build_object('phase','ready','result',job.result); end if;
    return jsonb_build_object('phase','running','stage',case when job.started is null then
       'Queued for the next scheduled run. This can take several minutes. You can refresh this tab.'
       else 'Reading public sources' end);
  end if;
  if details is null then return '{"phase":"idle"}'; end if;
  site := regexp_replace(lower(trim(details->>'competitor')), '^(https://)?(www\.)?', '');
  site := rtrim(site,'/');
  if not coalesce(
    octet_length(details::text)<=4096 and details->'consent'='true'::jsonb and
    length(trim(details->>'name')) between 1 and 100 and length(trim(details->>'company')) between 1 and 120 and
    length(details->>'email')<=254 and details->>'email' ~ '^[A-Za-z0-9._%+''-]+@[A-Za-z0-9.-]+\.[a-zA-Z]{2,24}$' and
    length(site)<=253 and site ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$',false)
  then return '{"phase":"failed","error":"Check your contact details, domain and consent."}'; end if;
  if (select count(*) from portfolio.jobs where created>=midnight)>=5 then
    return '{"phase":"failed","error":"All five briefs have been requested today. Try after midnight UTC."}';
  end if;
  insert into portfolio.jobs(ticket,domain,contact) values(ticket_id,site,
    jsonb_build_object('name',details->>'name','email',details->>'email','company',details->>'company','consent',true));
  return '{"phase":"running","stage":"Queued for the next scheduled run. This can take several minutes."}';
end $$;

create function public.portfolio_work(worker_key text, finished uuid default null, output jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare job portfolio.jobs;
begin
  if not exists(select 1 from portfolio.worker where digest=encode(sha256(convert_to(worker_key,'UTF8')),'hex')) then
    raise exception 'Unauthorized';
  end if;
  if finished is not null then
    if octet_length(output::text)>500000 then raise exception 'Oversized report'; end if;
    update portfolio.jobs set result=output,failed=(output is null)
      where id=finished and started is not null and result is null and not failed;
    return '{}'::jsonb;
  end if;
  delete from portfolio.jobs where created<now()-interval '90 days';
  delete from portfolio.events where created<now()-interval '30 days';
  update portfolio.jobs set result=null,failed=true where created<now()-interval '2 hours' and not failed;
  select * into job from portfolio.jobs where started is null and not failed order by created
    limit 1 for update skip locked;
  if not found then return '{}'::jsonb; end if;
  update portfolio.jobs set started=now() where id=job.id;
  return jsonb_build_object('id',job.id,'domain',job.domain);
end $$;

create function public.portfolio_event(payload jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(octet_length(payload::text)<=1600 and
    payload->>'action' in ('view','click','submit') and
    payload->>'visitor' ~ '^[0-9a-f-]{36}$' and payload->>'page' like '/%' and
    (payload - array['action','visitor','page','target','campaign'])='{}'::jsonb,false)
    then return; end if;
  perform pg_advisory_xact_lock(45780292);
  if (select count(*) from portfolio.events where created>=date_trunc('day',now(),'UTC')) < 1000 then
    insert into portfolio.events(data) values(payload);
  end if;
end $$;
revoke all on function public.portfolio_request(uuid,jsonb),public.portfolio_work(text,uuid,jsonb),public.portfolio_event(jsonb) from public,anon,authenticated;
grant execute on function public.portfolio_request(uuid,jsonb),public.portfolio_work(text,uuid,jsonb),public.portfolio_event(jsonb) to anon;
commit;
