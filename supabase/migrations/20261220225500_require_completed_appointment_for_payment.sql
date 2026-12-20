do $$ declare current_data jsonb; begin select data into current_data from studio_private.state where id=1 for update; if jsonb_array_length(coalesce(current_data->'manualReceipts','[]'::jsonb))<>0 then raise exception 'Há recebimentos avulsos existentes. Preserve estes dados antes de alterar o fluxo.'; end if; end $$;
CREATE OR REPLACE FUNCTION studio_private.valid_snapshot(p jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  (case when x->>'status'='completed' and (x->>'payment'<>'' or x->>'paidDate'<>'') then
  ((x->>'payment') in ('Pix','Dinheiro','Cartão de crédito','Cartão de débito','Outro') and (x->>'paidDate')::date::text=x->>'paidDate' and (x->>'paidDate')::date >= (x->>'date')::date and (x->>'paidDate')::date <= studio_private.local_now()::date)
  else (x->>'payment'='' and x->>'paidDate'='') end),false)) then raise exception 'Atendimento inválido.'; end if;
 if p?'manualReceipts' then
  if jsonb_typeof(p->'manualReceipts') is distinct from 'array' or jsonb_array_length(p->'manualReceipts')<>0 then raise exception 'Pagamentos sem agendamento não são permitidos.'; end if;
 end if;
 if exists(
  with times as(select x->>'date' d,extract(hour from (x->>'time')::time)*60+extract(minute from (x->>'time')::time) st,(x->>'duration')::integer dur from jsonb_array_elements(p->'appointments') x where x->>'status'<>'cancelled'),
  overlap_checks as(select st,max(st+dur) over(partition by d order by st,dur rows between unbounded preceding and 1 preceding) prev from times)
  select 1 from overlap_checks where st<prev
 ) then raise exception 'Existem horários em conflito.'; end if;
end $function$
;
CREATE OR REPLACE FUNCTION studio_private.studio_staff_save(p_data jsonb, p_revision bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare rev bigint; previous jsonb;
begin
 perform studio_private.require_role(array['owner','admin']);
 select revision,data into rev,previous from studio_private.state where id=1 for update;
 if rev is distinct from p_revision then raise exception 'A agenda foi atualizada.' using errcode='40001'; end if;
 perform studio_private.valid_snapshot(p_data);
 if exists(
  select 1 from jsonb_array_elements(p_data->'appointments') a
  where a->>'status'='completed' and a->>'payment'<>''
  and not exists(select 1 from jsonb_array_elements(previous->'appointments') old
   where old->>'id'=a->>'id' and old->>'clientId'=a->>'clientId' and old->>'status'='completed')
 ) then raise exception 'Conclua o atendimento do cliente antes de registrar o pagamento.'; end if;
 if exists(
  select 1 from jsonb_array_elements(p_data->'appointments') a
  where a->>'status'='completed' and (a->>'date')::date > studio_private.local_now()::date
 ) then raise exception 'Conclua o atendimento somente depois de realizar o serviço.'; end if;
 update studio_private.state set data=p_data,revision=revision+1 where id=1 returning revision into rev;
 return jsonb_build_object('revision',rev);
end $function$
;

create or replace function studio_private.studio_owner_restore(p_data jsonb,p_revision bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rev bigint;
begin
 perform studio_private.require_role(array['owner']);
 select revision into rev from studio_private.state where id=1 for update;
 if rev is distinct from p_revision then raise exception 'A agenda foi atualizada.' using errcode='40001'; end if;
 perform studio_private.valid_snapshot(p_data);
 update studio_private.state set data=p_data,revision=revision+1 where id=1 returning revision into rev;
 return jsonb_build_object('revision',rev);
end $$;
create or replace function public.studio_owner_restore(p_data jsonb,p_revision bigint)
returns jsonb language sql set search_path='' as $$select studio_private.studio_owner_restore(p_data,p_revision)$$;
revoke all on function studio_private.studio_owner_restore(jsonb,bigint), public.studio_owner_restore(jsonb,bigint) from public,anon,authenticated;
grant execute on function studio_private.studio_owner_restore(jsonb,bigint),public.studio_owner_restore(jsonb,bigint) to authenticated;
