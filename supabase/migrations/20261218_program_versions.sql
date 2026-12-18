-- Aplicar durante una pausa de escrituras de programas. Si hay duplicados,
-- la transacción falla sin elegir ni borrar ninguna versión.
begin;
set local lock_timeout = '5s';
create unique index program_version_per_client on public.programas_generados(cliente_id, version);
create unique index current_program_per_client on public.programas_generados(cliente_id) where vigente;

create function public.save_program_version(
  p_client uuid, p_expected uuid, p_program jsonb, p_origin text, p_model text,
  p_meta jsonb, p_onboarding uuid, p_reviewed boolean, p_week integer
) returns table (id uuid, version integer)
language plpgsql security invoker set search_path = ''
as $$
declare
  current_id uuid;
  onboarding uuid;
  next_version integer;
  saved_id uuid;
begin
  select c.onboarding_id into onboarding from public.cliente_perfil c where c.id = p_client for update;
  if not found then raise exception 'Missing client'; end if;
  select g.id into current_id from public.programas_generados g where g.cliente_id = p_client and g.vigente;
  if current_id is distinct from p_expected then raise exception 'Stale program'; end if;
  if p_origin = 'ajuste' then
    if current_id is null or p_onboarding is not null then raise exception 'Missing adjustment base'; end if;
  elsif p_onboarding is null or p_onboarding is distinct from onboarding or p_reviewed then
    raise exception 'Invalid onboarding';
  end if;
  select coalesce(max(g.version), 0) + 1 into next_version from public.programas_generados g where g.cliente_id = p_client;
  update public.programas_generados g set vigente = false where g.id = current_id;
  insert into public.programas_generados as g
    (cliente_id, onboarding_id, version, vigente, programa, origen, modelo, meta, revisado, revisado_en)
  values (p_client, p_onboarding, next_version, true, p_program, p_origin, p_model, p_meta, p_reviewed,
          case when p_reviewed then now() end)
  returning g.id into saved_id;

  if p_origin = 'ajuste' then
    insert into public.eventos_cliente(cliente_id, semana, tipo, contenido)
    values (p_client, p_week, 'ajuste', jsonb_build_object('resumen_cambios', p_meta->'resumen_cambios',
            'programa_id', saved_id, 'version', next_version));
    if p_week is not null then
      update public.cliente_perfil c set semana_actual = p_week, actualizado_en = now() where c.id = p_client;
    end if;
  else
    insert into public.eventos_cliente(cliente_id, semana, tipo, contenido)
    values (p_client, 1, 'nota', jsonb_build_object('mensaje', 'Programa inicial generado', 'programa_id', saved_id));
    update public.onboarding_respuestas o set estado = 'generado' where o.id = p_onboarding;
  end if;
  return query select saved_id, next_version;
end;
$$;
revoke all on function public.save_program_version(uuid,uuid,jsonb,text,text,jsonb,uuid,boolean,integer)
  from public, anon, authenticated;
grant execute on function public.save_program_version(uuid,uuid,jsonb,text,text,jsonb,uuid,boolean,integer)
  to service_role;
commit;
