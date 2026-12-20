begin;
-- Dedicated private data schema: no browser can read tables directly.
create schema if not exists studio_private;
revoke all on schema studio_private from public, anon, authenticated;
create table if not exists studio_private.staff (
 email text primary key check(email=lower(email) and length(email)<=254),
 role text not null check(role in ('owner','admin'))
);
create table if not exists studio_private.state (
 id integer primary key check(id=1),
 revision bigint not null default 0,
 data jsonb not null,
 hours jsonb not null default '{"enabled":false,"days":[1,2,3,4,5,6],"open":540,"close":1080}'::jsonb
);
alter table studio_private.staff enable row level security;
alter table studio_private.state enable row level security;
revoke all on all tables in schema studio_private from public, anon, authenticated;
insert into studio_private.state(id,data) values(1,'{"version":1,"clients":[],"appointments":[],"expenses":[],"services":[{"id":"cut","name":"Corte","duration":30,"cents":null},{"id":"beard","name":"Barba","duration":20,"cents":null},{"id":"combo","name":"Corte + barba","duration":50,"cents":null}]}'::jsonb) on conflict(id) do nothing;
create or replace function studio_private.current_role() returns text language sql stable security definer set search_path='' as $$
 select coalesce(s.role,'client') from auth.users u left join studio_private.staff s on s.email=lower(u.email) where u.id=auth.uid() and u.email_confirmed_at is not null
$$;
create or replace function studio_private.require_role(p_roles text[]) returns void language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(studio_private.current_role()=any(p_roles),false) then raise exception 'Acesso não autorizado.' using errcode='42501'; end if;
end $$;
create or replace function studio_private.studio_me() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('role',studio_private.current_role(),'email',u.email,'name',left(coalesce(nullif(u.raw_user_meta_data->>'name',''),split_part(u.email,'@',1)),100)) from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null
$$;
create or replace function studio_private.studio_staff_load() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform studio_private.require_role(array['owner','admin']);
 return (select jsonb_build_object('data',data,'revision',revision,'hours',hours) from studio_private.state where id=1);
end $$;
create or replace function studio_private.valid_snapshot(p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare k text; a jsonb;
begin
 if p is null or p->'version' is distinct from '1'::jsonb or pg_column_size(p)>3000000 then raise exception 'Backup inválido.'; end if;
 foreach k in array array['clients','appointments','expenses','services'] loop
  if jsonb_typeof(p->k) is distinct from 'array' or jsonb_array_length(p->k)>20000 then raise exception 'Lista inválida.'; end if;
  if exists(select 1 from jsonb_array_elements(p->k) x where jsonb_typeof(x) is distinct from 'object' or not coalesce((x->>'id') ~ '^[A-Za-z0-9_-]{1,100}$',false)) then raise exception 'Identificador inválido.'; end if;
  if (select count(*) from jsonb_array_elements(p->k))<>(select count(distinct x->>'id') from jsonb_array_elements(p->k) x) then raise exception 'Registros duplicados.'; end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(p->'clients') x where not coalesce(length(trim(x->>'name')) between 1 and 100 and length(x->>'phone')<=40 and length(x->>'note')<=500,false)) then raise exception 'Cliente inválido.'; end if;
 if exists(select 1 from jsonb_array_elements(p->'services') x where not coalesce(length(trim(x->>'name')) between 1 and 100 and jsonb_typeof(x->'duration')='number' and (x->>'duration')::integer between 5 and 480 and (x->'cents'='null'::jsonb or (jsonb_typeof(x->'cents')='number' and (x->>'cents')::integer between 0 and 100000000)),false)) then raise exception 'Serviço inválido.'; end if;
 if exists(select 1 from jsonb_array_elements(p->'expenses') x where not coalesce(length(trim(x->>'name')) between 1 and 100 and (x->>'date')::date::text=x->>'date' and jsonb_typeof(x->'cents')='number' and (x->>'cents')::integer between 1 and 100000000,false)) then raise exception 'Despesa inválida.'; end if;
 if exists(select 1 from jsonb_array_elements(p->'appointments') x where not coalesce(
  exists(select 1 from jsonb_array_elements(p->'clients') c where c->>'id'=x->>'clientId') and
  length(trim(x->>'service')) between 1 and 100 and (x->>'date')::date::text=x->>'date' and
  (x->>'time') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and jsonb_typeof(x->'duration')='number' and (x->>'duration')::integer between 5 and 480 and
  (extract(hour from (x->>'time')::time)*60+extract(minute from (x->>'time')::time)+(x->>'duration')::integer)<=1440 and
  jsonb_typeof(x->'cents')='number' and (x->>'cents')::integer between 0 and 100000000 and (x->>'status') in ('scheduled','completed','cancelled') and length(x->>'note')<=500 and
  (case when x->>'status'='completed' then ((x->>'payment') in ('Pix','Dinheiro','Cartão de crédito','Cartão de débito','Outro') and (x->>'paidDate')::date::text=x->>'paidDate') else true end),false)) then raise exception 'Atendimento inválido.'; end if;
 if exists(
  with times as(select x->>'date' d,extract(hour from (x->>'time')::time)*60+extract(minute from (x->>'time')::time) st,(x->>'duration')::integer dur from jsonb_array_elements(p->'appointments') x where x->>'status'<>'cancelled'),
  overlap_checks as(select st,max(st+dur) over(partition by d order by st,dur rows between unbounded preceding and 1 preceding) prev from times)
  select 1 from overlap_checks where st<prev
 ) then raise exception 'Existem horários em conflito.'; end if;
end $$;
create or replace function studio_private.studio_staff_save(p_data jsonb,p_revision bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare rev bigint;
begin
 perform studio_private.require_role(array['owner','admin']);
 select revision into rev from studio_private.state where id=1 for update;
 if rev is distinct from p_revision then raise exception 'A agenda foi atualizada.' using errcode='40001'; end if;
 perform studio_private.valid_snapshot(p_data);
 update studio_private.state set data=p_data,revision=revision+1 where id=1 returning revision into rev;
 return jsonb_build_object('revision',rev);
end $$;
create or replace function studio_private.studio_staff_settings(p_days integer[],p_open integer,p_close integer,p_enabled boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare h jsonb;
begin
 perform studio_private.require_role(array['owner','admin']);
 if p_days is null or cardinality(p_days)>7 or exists(select 1 from unnest(p_days) d where d is null or d<0 or d>6) or p_open is null or p_close is null or p_open<0 or p_close>1440 or p_close<=p_open or p_enabled is null or (p_enabled and cardinality(p_days)=0) then raise exception 'Horário de funcionamento inválido.'; end if;
 h=jsonb_build_object('days',to_jsonb(p_days),'open',p_open,'close',p_close,'enabled',p_enabled);
 update studio_private.state set hours=h,revision=revision+1 where id=1;
 return studio_private.studio_staff_load();
end $$;
create or replace function studio_private.studio_owner_list() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform studio_private.require_role(array['owner']);
 return coalesce((select jsonb_agg(jsonb_build_object('email',email,'role',role) order by role desc,email) from studio_private.staff),'[]'::jsonb);
end $$;
create or replace function studio_private.studio_owner_admin(p_email text,p_enabled boolean) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform studio_private.require_role(array['owner']);
 p_email=lower(trim(p_email));
 if p_email is null or length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or p_enabled is null then raise exception 'E-mail inválido.'; end if;
 if exists(select 1 from studio_private.staff where email=p_email and role='owner') then raise exception 'Não é possível alterar o dono do studio.'; end if;
 if p_enabled then insert into studio_private.staff(email,role) values(p_email,'admin') on conflict(email) do nothing;
 else delete from studio_private.staff where email=p_email and role='admin'; end if;
 return studio_private.studio_owner_list();
end $$;
create or replace function studio_private.client_id() returns text language sql stable set search_path='' as $$ select 'auth-'||auth.uid()::text $$;
create or replace function studio_private.local_now() returns timestamp language sql stable set search_path='' as $$ select now() at time zone 'America/Fortaleza' $$;
create or replace function studio_private.is_available(p_data jsonb,p_hours jsonb,p_date date,p_start integer,p_duration integer) returns boolean language sql stable set search_path='' as $$
 select coalesce((p_hours->>'enabled')::boolean,false)
 and p_date between studio_private.local_now()::date and studio_private.local_now()::date+60
 and (p_date+p_start*interval '1 minute')>studio_private.local_now()
 and (p_hours->'days') @> jsonb_build_array(extract(dow from p_date)::integer)
 and p_start >= (p_hours->>'open')::integer and p_start+p_duration <= (p_hours->>'close')::integer
 and mod(p_start-(p_hours->>'open')::integer,30)=0
 and not exists(select 1 from jsonb_array_elements(p_data->'appointments') a where a->>'date'=p_date::text and a->>'status'<>'cancelled' and extract(hour from (a->>'time')::time)*60+extract(minute from (a->>'time')::time)<p_start+p_duration and extract(hour from (a->>'time')::time)*60+extract(minute from (a->>'time')::time)+(a->>'duration')::integer>p_start)
$$;
create or replace function studio_private.studio_customer() returns jsonb language plpgsql security definer set search_path='' as $$
declare d jsonb;
begin
 perform studio_private.require_role(array['client']);
 select data into d from studio_private.state where id=1;
 return jsonb_build_object('services',coalesce((select jsonb_agg(jsonb_build_object('id',s->>'id','name',s->>'name','duration',s->'duration','cents',s->'cents')) from jsonb_array_elements(d->'services') s where s->'cents' is not null and s->'cents'<>'null'::jsonb),'[]'::jsonb),'bookings',coalesce((select jsonb_agg(jsonb_build_object('id',a->>'id','date',a->>'date','time',a->>'time','service',a->>'service','duration',a->'duration','cents',a->'cents','status',a->>'status') order by a->>'date' desc,a->>'time' desc) from jsonb_array_elements(d->'appointments') a where a->>'clientId'=studio_private.client_id()),'[]'::jsonb));
end $$;
create or replace function studio_private.studio_slots(p_service text,p_date date) returns jsonb language plpgsql security definer set search_path='' as $$
declare d jsonb; h jsonb; dur integer;
begin
 perform studio_private.require_role(array['client']);
 select data,hours into d,h from studio_private.state where id=1;
 select (s->>'duration')::integer into dur from jsonb_array_elements(d->'services') s where s->>'id'=p_service and s->'cents'<>'null'::jsonb;
 if dur is null then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(to_char(timestamp '2000-01-01 00:00'+m*interval '1 minute','HH24:MI') order by m) from generate_series((h->>'open')::integer,(h->>'close')::integer-dur,30) m where studio_private.is_available(d,h,p_date,m,dur)),'[]'::jsonb);
end $$;
create or replace function studio_private.studio_book(p_service text,p_date date,p_time text) returns jsonb language plpgsql security definer set search_path='' as $$
declare d jsonb; h jsonb; s jsonb; c text; p integer; id text; u record; ap jsonb;
begin
 perform studio_private.require_role(array['client']);
 if p_time is null or p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Horário inválido.'; end if;
 select data,hours into d,h from studio_private.state where studio_private.state.id=1 for update;
 select x into s from jsonb_array_elements(d->'services') x where x->>'id'=p_service and x->'cents'<>'null'::jsonb;
 if s is null or p_date is null then raise exception 'Serviço indisponível.'; end if;
 p=extract(hour from p_time::time)*60+extract(minute from p_time::time);
 if not coalesce(studio_private.is_available(d,h,p_date,p,(s->>'duration')::integer),false) then raise exception 'Esse horário não está mais disponível.'; end if;
 c=studio_private.client_id();
 if (select count(*) from jsonb_array_elements(d->'appointments') a where a->>'clientId'=c and a->>'status'='scheduled' and (a->>'date')::date>=studio_private.local_now()::date)>=5 then raise exception 'Você já tem cinco reservas futuras. Cancele uma antes de reservar outra.'; end if;
 select email,raw_user_meta_data into u from auth.users where auth.users.id=auth.uid();
 if not exists(select 1 from jsonb_array_elements(d->'clients') x where x->>'id'=c) then
  d=jsonb_set(d,'{clients}',d->'clients'||jsonb_build_array(jsonb_build_object('id',c,'name',left(coalesce(nullif(trim(u.raw_user_meta_data->>'name'),''),split_part(u.email,'@',1)),100),'phone',left(coalesce(u.raw_user_meta_data->>'phone',''),40),'note','')));
 end if;
 id=gen_random_uuid()::text;
 ap=jsonb_build_object('id',id,'clientId',c,'service',s->>'name','duration',s->'duration','cents',s->'cents','date',p_date::text,'time',p_time,'status','scheduled','payment','','paidDate','','note','');
 d=jsonb_set(d,'{appointments}',d->'appointments'||jsonb_build_array(ap));
 update studio_private.state set data=d,revision=revision+1 where studio_private.state.id=1;
 return jsonb_build_object('id',id);
end $$;
create or replace function studio_private.studio_cancel(p_id text) returns jsonb language plpgsql security definer set search_path='' as $$
declare d jsonb; found_ap jsonb;
begin
 perform studio_private.require_role(array['client']);
 select data into d from studio_private.state where id=1 for update;
 select a into found_ap from jsonb_array_elements(d->'appointments') a where a->>'id'=p_id and a->>'clientId'=studio_private.client_id() and a->>'status'='scheduled';
 if found_ap is null or (found_ap->>'date')::date+(found_ap->>'time')::time <= studio_private.local_now() then raise exception 'Este horário não pode ser cancelado.'; end if;
 d=jsonb_set(d,'{appointments}',(select jsonb_agg(case when a->>'id'=p_id then jsonb_set(a,'{status}','"cancelled"'::jsonb) else a end order by ord) from jsonb_array_elements(d->'appointments') with ordinality as x(a,ord)));
 update studio_private.state set data=d,revision=revision+1 where id=1;
 return jsonb_build_object('ok',true);
end $$;

revoke all on all functions in schema studio_private from public,anon,authenticated;
grant usage on schema studio_private to authenticated;
grant execute on function studio_private.studio_me() to authenticated;
create or replace function public.studio_me() returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_me() $$;
revoke all on function public.studio_me() from public,anon,authenticated;
grant execute on function public.studio_me() to authenticated;
grant execute on function studio_private.studio_staff_load() to authenticated;
create or replace function public.studio_staff_load() returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_staff_load() $$;
revoke all on function public.studio_staff_load() from public,anon,authenticated;
grant execute on function public.studio_staff_load() to authenticated;
grant execute on function studio_private.studio_staff_save(jsonb,bigint) to authenticated;
create or replace function public.studio_staff_save(p_data jsonb,p_revision bigint) returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_staff_save(p_data,p_revision) $$;
revoke all on function public.studio_staff_save(jsonb,bigint) from public,anon,authenticated;
grant execute on function public.studio_staff_save(jsonb,bigint) to authenticated;
grant execute on function studio_private.studio_staff_settings(integer[],integer,integer,boolean) to authenticated;
create or replace function public.studio_staff_settings(p_days integer[],p_open integer,p_close integer,p_enabled boolean) returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_staff_settings(p_days,p_open,p_close,p_enabled) $$;
revoke all on function public.studio_staff_settings(integer[],integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.studio_staff_settings(integer[],integer,integer,boolean) to authenticated;
grant execute on function studio_private.studio_owner_list() to authenticated;
create or replace function public.studio_owner_list() returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_owner_list() $$;
revoke all on function public.studio_owner_list() from public,anon,authenticated;
grant execute on function public.studio_owner_list() to authenticated;
grant execute on function studio_private.studio_owner_admin(text,boolean) to authenticated;
create or replace function public.studio_owner_admin(p_email text,p_enabled boolean) returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_owner_admin(p_email,p_enabled) $$;
revoke all on function public.studio_owner_admin(text,boolean) from public,anon,authenticated;
grant execute on function public.studio_owner_admin(text,boolean) to authenticated;
grant execute on function studio_private.studio_customer() to authenticated;
create or replace function public.studio_customer() returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_customer() $$;
revoke all on function public.studio_customer() from public,anon,authenticated;
grant execute on function public.studio_customer() to authenticated;
grant execute on function studio_private.studio_slots(text,date) to authenticated;
create or replace function public.studio_slots(p_service text,p_date date) returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_slots(p_service,p_date) $$;
revoke all on function public.studio_slots(text,date) from public,anon,authenticated;
grant execute on function public.studio_slots(text,date) to authenticated;
grant execute on function studio_private.studio_book(text,date,text) to authenticated;
create or replace function public.studio_book(p_service text,p_date date,p_time text) returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_book(p_service,p_date,p_time) $$;
revoke all on function public.studio_book(text,date,text) from public,anon,authenticated;
grant execute on function public.studio_book(text,date,text) to authenticated;
grant execute on function studio_private.studio_cancel(text) to authenticated;
create or replace function public.studio_cancel(p_id text) returns jsonb language sql security invoker set search_path='' as $$ select studio_private.studio_cancel(p_id) $$;
revoke all on function public.studio_cancel(text) from public,anon,authenticated;
grant execute on function public.studio_cancel(text) to authenticated;
commit;
