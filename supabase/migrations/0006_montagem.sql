-- O cliente pode mudar móvel de lugar, se a loja deixar. Lugar não mexe em preço.
-- Só entra id que existe na proposta, com número de verdade: o resto do que vier do navegador é descartado.
create function orc_lugar(c jsonb, l jsonb) returns jsonb language sql immutable set search_path = public as $$
  select coalesce(jsonb_object_agg(k, jsonb_strip_nulls(jsonb_build_object('lado', v->'lado', 'x', v->'x', 'y', v->'y', 'z', case when jsonb_typeof(v->'z') = 'number' then v->'z' end, 'g', case when jsonb_typeof(v->'g') = 'number' then v->'g' end))), '{}')
  from jsonb_each(case when jsonb_typeof(l) = 'object' then l else '{}'::jsonb end) t(k, v)
  where jsonb_typeof(v) = 'object' and v->>'lado' in ('fundo','esq','dir','meio') and jsonb_typeof(v->'x') = 'number' and jsonb_typeof(v->'y') = 'number'
    and exists (select 1 from jsonb_array_elements(coalesce(c->'ambientes','[]')) a, jsonb_array_elements(coalesce(a->'itens','[]')) i where i->>'id' = k) $$;

create or replace function escolher(t uuid, e jsonb, nota text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p orc_propostas;
begin
  if length(e::text) > 20000 then raise exception 'Muita coisa de uma vez'; end if;
  update orc_propostas set escolhas = jsonb_build_object('itens',coalesce(e->'itens','{}'),'porta',coalesce(e->'porta','{}'),'tampo',coalesce(e->'tampo','{}'),
      'lugar', case when coalesce((conteudo->>'livre')::boolean, true) then orc_lugar(conteudo, e->'lugar') else '{}'::jsonb end)
    where token = t and situacao in ('enviada','vista') and validade >= current_date returning * into p;
  if p.id is null then raise exception 'Esta proposta não aceita mais mudanças'; end if;
  if papel_em(p.empresa_id) is null and length(coalesce(nota,'')) between 1 and 140 and (select count(*) from orc_eventos where proposta_id = p.id) < 400 then
    insert into orc_eventos (empresa_id, proposta_id, quem, texto) values (p.empresa_id, p.id, 'cliente', nota); end if;
  return orc_publico(p);
end $$;
