-- Orçamento Vivo
create table orc_materiais (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  uso text not null check (uso in ('porta','tampo')),
  nome text not null check (length(trim(nome)) > 0),
  cor text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),
  veio boolean not null default false,
  ajuste numeric not null default 0 check (ajuste between -50 and 300), -- porta: % sobre o módulo. tampo: não usa
  preco numeric not null default 0 check (preco >= 0),                  -- tampo: R$ por metro
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table orc_modulos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  forma text not null, -- desenho 3D: portas, gavetas, pia, cooktop, aereo, torre, cristaleira, alto, correr, nicho, painel, rack, mesa, ilha, led, servico
  grupo text not null default 'Outros',
  largura int not null default 60 check (largura between 0 and 600),
  altura int not null default 90 check (altura between 0 and 320),
  profundidade int not null default 58 check (profundidade between 0 and 200),
  cobranca text not null default 'unidade' check (cobranca in ('unidade','metro','m2')),
  preco numeric not null check (preco >= 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table orc_propostas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  numero int not null,
  vendedor_id uuid not null references membros,
  cliente text not null check (length(trim(cliente)) between 2 and 80),
  telefone text not null default '',
  titulo text not null check (length(trim(titulo)) between 2 and 80),
  situacao text not null default 'rascunho' check (situacao in ('rascunho','enviada','vista','aprovada','producao','entregue','perdida')),
  conteudo jsonb not null default '{"ambientes":[],"materiais":[]}', -- foto do catálogo no dia: mudar preço lá não mexe aqui
  escolhas jsonb not null default '{}',
  desconto numeric not null default 0 check (desconto between 0 and 90),
  validade date not null default current_date + 15,
  token uuid not null unique default gen_random_uuid(),
  total numeric not null default 0,
  enviada_em timestamptz, vista_em timestamptz, aprovada_em timestamptz, aprovada_por text,
  criada_em timestamptz not null default now(), atualizada_em timestamptz not null default now(),
  unique (empresa_id, numero)
);
create table orc_eventos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  proposta_id uuid not null references orc_propostas on delete cascade,
  quem text not null check (quem in ('cliente','loja')),
  texto text not null,
  criado_em timestamptz not null default now()
);
create index on orc_materiais (empresa_id); create index on orc_modulos (empresa_id); create index on orc_propostas (empresa_id); create index on orc_eventos (proposta_id, criado_em);

-- Total calculado no banco. A mesma conta existe em src/conta.ts só pra tela responder na hora; quem vale é esta.
create function orc_total(c jsonb, e jsonb, desconto numeric) returns numeric language plpgsql immutable set search_path = public as $$
declare a jsonb; i jsonb; soma numeric := 0; pid text; tid text; aj numeric; pt numeric; ligado boolean;
begin
  for a in select * from jsonb_array_elements(coalesce(c->'ambientes','[]')) loop
    pid := coalesce(e->'porta'->>(a->>'id'), a->>'porta'); tid := coalesce(e->'tampo'->>(a->>'id'), a->>'tampo');
    select coalesce(max((m->>'ajuste')::numeric),0) into aj from jsonb_array_elements(coalesce(c->'materiais','[]')) m where m->>'id' = pid and m->>'uso' = 'porta';
    select coalesce(max((m->>'preco')::numeric),0) into pt from jsonb_array_elements(coalesce(c->'materiais','[]')) m where m->>'id' = tid and m->>'uso' = 'tampo';
    for i in select * from jsonb_array_elements(coalesce(a->'itens','[]')) loop
      ligado := not coalesce((i->>'opcional')::boolean,false) or coalesce((e->'itens'->>(i->>'id'))::boolean, (i->>'escolhido')::boolean, true);
      if ligado then
        soma := soma + (i->>'preco')::numeric * (case when i->>'forma' in ('servico','led') then 1 else 1 + aj/100 end);
        if i->>'forma' in ('portas','gavetas','pia','cooktop','ilha') then soma := soma + pt * (i->>'l')::numeric / 100; end if;
      end if;
    end loop;
  end loop;
  return round(soma * (1 - coalesce(desconto,0)/100));
end $$;

create function orc_antes() returns trigger language plpgsql security definer set search_path = public as $$
declare p text := papel_em(new.empresa_id); teto numeric;
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('orc'||new.empresa_id));
    select coalesce(max(numero),100)+1 into new.numero from orc_propostas where empresa_id = new.empresa_id;
    if p = 'vendedor' then new.vendedor_id := membro_em(new.empresa_id); end if;
  elsif old.situacao in ('aprovada','producao','entregue') and new.situacao in ('aprovada','producao','entregue')
        and (new.conteudo, new.escolhas, new.desconto) is distinct from (old.conteudo, old.escolhas, old.desconto) then
    raise exception 'Proposta aprovada não muda. Peça pro dono reabrir.';
  end if;
  if p = 'vendedor' then
    select coalesce((config->>'desconto_max')::numeric, 5) into teto from empresas where id = new.empresa_id;
    if new.desconto > teto then raise exception 'Seu limite de desconto é %', teto || '%'; end if;
    if tg_op = 'UPDATE' and old.situacao in ('aprovada','producao','entregue') and new.situacao is distinct from old.situacao then raise exception 'Só o dono muda uma proposta aprovada'; end if;
  end if;
  new.total := orc_total(new.conteudo, new.escolhas, new.desconto); new.atualizada_em := now();
  return new;
end $$;
create trigger antes before insert or update on orc_propostas for each row execute function orc_antes();

alter table orc_materiais enable row level security; alter table orc_modulos enable row level security;
alter table orc_propostas enable row level security; alter table orc_eventos enable row level security;
create policy ler on orc_materiais for select to authenticated using (papel_em(empresa_id) in ('dono','vendedor'));
create policy dono on orc_materiais for all to authenticated using (papel_em(empresa_id) = 'dono') with check (papel_em(empresa_id) = 'dono');
create policy ler on orc_modulos for select to authenticated using (papel_em(empresa_id) in ('dono','vendedor'));
create policy dono on orc_modulos for all to authenticated using (papel_em(empresa_id) = 'dono') with check (papel_em(empresa_id) = 'dono');
create policy dono on orc_propostas for all to authenticated using (papel_em(empresa_id) = 'dono') with check (papel_em(empresa_id) = 'dono');
create policy vendedor on orc_propostas for all to authenticated using (papel_em(empresa_id) = 'vendedor' and vendedor_id = membro_em(empresa_id))
  with check (papel_em(empresa_id) = 'vendedor' and vendedor_id = membro_em(empresa_id));
create policy ler on orc_eventos for select to authenticated using (exists (select 1 from orc_propostas p where p.id = proposta_id));
create policy anotar on orc_eventos for insert to authenticated with check (quem = 'loja' and exists (select 1 from orc_propostas p where p.id = proposta_id and p.empresa_id = orc_eventos.empresa_id));

-- Produção: medidas sem preço. Não existe política de leitura da tabela pra esse cargo, só esta função.
create function orc_producao(e uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(papel_em(e),'') not in ('dono','producao') then raise exception 'Sem permissão'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'numero',p.numero,'cliente',p.cliente,'titulo',p.titulo,'situacao',p.situacao,'aprovada_em',p.aprovada_em,'escolhas',p.escolhas,
    'conteudo', jsonb_build_object('materiais',(select coalesce(jsonb_agg(m - 'preco' - 'ajuste'),'[]') from jsonb_array_elements(p.conteudo->'materiais') m),
      'ambientes',(select coalesce(jsonb_agg(a || jsonb_build_object('itens',(select coalesce(jsonb_agg(i - 'preco' - 'base'),'[]') from jsonb_array_elements(a->'itens') i))),'[]') from jsonb_array_elements(p.conteudo->'ambientes') a))
    ) order by p.aprovada_em) from orc_propostas p where p.empresa_id = e and p.situacao in ('aprovada','producao','entregue')), '[]');
end $$;
create function orc_andar(p uuid, nova text) returns void language plpgsql security definer set search_path = public as $$
declare e uuid;
begin
  select empresa_id into e from orc_propostas where id = p;
  if coalesce(papel_em(e),'') not in ('dono','producao') or nova not in ('aprovada','producao','entregue') then raise exception 'Sem permissão'; end if;
  update orc_propostas set situacao = nova where id = p and situacao in ('aprovada','producao','entregue');
end $$;

-- Lado do cliente: só pelo token do link, sem login.
create function orc_publico(p orc_propostas) returns jsonb language sql stable security definer set search_path = public as
$$ select jsonb_build_object('numero',p.numero,'cliente',p.cliente,'titulo',p.titulo,'situacao',p.situacao,'conteudo',p.conteudo,'escolhas',p.escolhas,'desconto',p.desconto,'validade',p.validade,'total',p.total,
   'aprovada_por',p.aprovada_por,'aprovada_em',p.aprovada_em,'vencida',p.validade < current_date,'empresa',jsonb_build_object('nome',e.nome,'telefone',e.telefone,'condicoes',coalesce(e.config->>'condicoes',''))) from empresas e where e.id = p.empresa_id $$;
create function ver_proposta(t uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare p orc_propostas;
begin
  select * into p from orc_propostas where token = t and situacao <> 'rascunho';
  if p.id is null then return null; end if;
  if p.situacao = 'enviada' and papel_em(p.empresa_id) is null then -- a própria loja espiando o link não conta
    update orc_propostas set situacao = 'vista', vista_em = now() where id = p.id returning * into p;
    insert into orc_eventos (empresa_id, proposta_id, quem, texto) values (p.empresa_id, p.id, 'cliente', 'Abriu a proposta');
  end if;
  return orc_publico(p);
end $$;
-- O cliente manda só escolhas (ids). Preço nunca vem do navegador dele.
create function escolher(t uuid, e jsonb, nota text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p orc_propostas;
begin
  if length(e::text) > 20000 then raise exception 'Muita coisa de uma vez'; end if;
  update orc_propostas set escolhas = jsonb_build_object('itens',coalesce(e->'itens','{}'),'porta',coalesce(e->'porta','{}'),'tampo',coalesce(e->'tampo','{}'))
    where token = t and situacao in ('enviada','vista') and validade >= current_date returning * into p;
  if p.id is null then raise exception 'Esta proposta não aceita mais mudanças'; end if;
  if papel_em(p.empresa_id) is null and length(coalesce(nota,'')) between 1 and 140 and (select count(*) from orc_eventos where proposta_id = p.id) < 400 then
    insert into orc_eventos (empresa_id, proposta_id, quem, texto) values (p.empresa_id, p.id, 'cliente', nota); end if;
  return orc_publico(p);
end $$;
create function aprovar_proposta(t uuid, nome text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p orc_propostas;
begin
  if length(trim(coalesce(nome,''))) < 3 then raise exception 'Escreva seu nome completo'; end if;
  update orc_propostas set situacao = 'aprovada', aprovada_em = now(), aprovada_por = left(trim(nome),80)
    where token = t and situacao in ('enviada','vista') and validade >= current_date returning * into p;
  if p.id is null then raise exception 'Esta proposta venceu ou já foi respondida'; end if;
  insert into orc_eventos (empresa_id, proposta_id, quem, texto) values (p.empresa_id, p.id, 'cliente', p.aprovada_por || ' aprovou');
  return orc_publico(p);
end $$;

