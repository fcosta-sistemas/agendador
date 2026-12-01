-- =====================================================================
-- FCOSTA Sites: banco de dados (Supabase)
-- Tudo com prefixo fs_ . Nao mexe em nenhuma outra tabela (R-17 fica igual).
-- Pode rodar de novo sem perder nada.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.fs_admin(chave text primary key, valor text);
create table if not exists public.fs_lojas(
  slug text primary key,
  nome text not null,
  plano text not null default 'teste',
  validade timestamptz,                 -- vazio = vitalicio
  senha_hash text, rec_hash text, rec_dica text,
  config jsonb not null default '{}'::jsonb,
  criado timestamptz not null default now());
create table if not exists public.fs_codigos(
  codigo text primary key, slug text not null, nome text, plano text not null,
  criado timestamptz not null default now(), usado_em timestamptz);
create table if not exists public.fs_sessoes(
  token uuid primary key default gen_random_uuid(),
  slug text not null references public.fs_lojas(slug) on delete cascade,
  criado timestamptz not null default now(), ultimo timestamptz not null default now());
create table if not exists public.fs_tentativas(chave text not null, em timestamptz not null default now());
create table if not exists public.fs_agenda(
  id uuid primary key default gen_random_uuid(), slug text not null,
  data date not null, hora time not null, nome text not null, fone text, servico text,
  preco numeric, valor numeric, feito boolean not null default false, feito_em timestamptz,
  cancelado boolean not null default false, criado timestamptz not null default now());
create table if not exists public.fs_saidas(
  id uuid primary key default gen_random_uuid(), slug text not null, data date not null,
  descricao text, valor numeric not null, cancelado boolean not null default false,
  criado timestamptz not null default now());
create table if not exists public.fs_midia(
  id uuid primary key default gen_random_uuid(), slug text not null, tipo text not null,
  url text not null, legenda text, criado timestamptz not null default now());
create table if not exists public.fs_produtos(
  id uuid primary key default gen_random_uuid(), slug text not null, nome text not null,
  custo numeric not null default 0, preco numeric not null default 0, estoque numeric not null default 0,
  excluido boolean not null default false, criado timestamptz not null default now());
create table if not exists public.fs_fiado(
  id uuid primary key default gen_random_uuid(), slug text not null, data date not null,
  nome text not null, fone text, descricao text, valor numeric not null,
  produto_id uuid, qtd numeric, pago boolean not null default false,
  cancelado boolean not null default false, criado timestamptz not null default now());
create table if not exists public.fs_movs(
  id uuid primary key default gen_random_uuid(), slug text not null, data date not null,
  tipo text not null,                    -- venda | entrada | saida
  descricao text, valor numeric not null default 0, produto_id uuid, qtd numeric, fiado_id uuid,
  cancelado boolean not null default false, criado timestamptz not null default now());

create index if not exists fs_agenda_i on public.fs_agenda(slug, data);
create index if not exists fs_saidas_i on public.fs_saidas(slug, data);
create index if not exists fs_midia_i on public.fs_midia(slug);
create index if not exists fs_movs_i on public.fs_movs(slug, data);
create index if not exists fs_fiado_i on public.fs_fiado(slug);
create index if not exists fs_produtos_i on public.fs_produtos(slug);

-- ninguem le as tabelas direto: so pelas funcoes abaixo
do $$ declare t text; begin
  foreach t in array array['fs_admin','fs_lojas','fs_codigos','fs_sessoes','fs_tentativas','fs_agenda','fs_saidas','fs_midia','fs_produtos','fs_fiado','fs_movs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------- ajudantes ----------------
create or replace function public._fs_hoje() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function public._fs_freio(p_chave text) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.fs_tentativas where em < now() - interval '1 day';
  if (select count(*) from public.fs_tentativas where chave = p_chave and em > now() - interval '15 minutes') >= 8 then
    raise exception 'bloqueado';
  end if;
end $$;

create or replace function public._fs_erro(p_chave text) returns void language sql security definer set search_path = '' as $$
  insert into public.fs_tentativas(chave) values (p_chave) $$;

create or replace function public._fs_dias(p_plano text) returns int language sql immutable set search_path = '' as $$
  select case p_plano when 'teste' then 7 when 'tri' then 90 when 'ano' then 365 else null end $$;

create or replace function public._fs_sessao(p_token uuid, p_valido boolean default true) returns text
language plpgsql security definer set search_path = '' as $$
declare l text; v timestamptz;
begin
  select s.slug into l from public.fs_sessoes s where s.token = p_token and s.ultimo > now() - interval '90 days';
  if l is null then raise exception 'sessao'; end if;
  update public.fs_sessoes set ultimo = now() where token = p_token and ultimo < now() - interval '1 hour';
  if p_valido then
    select validade into v from public.fs_lojas where slug = l;
    if v is not null and v < now() then raise exception 'vencido'; end if;
  end if;
  return l;
end $$;

-- confere a senha mestre. Nao usa raise no erro, para a tentativa errada ficar gravada.
create or replace function public._fs_mestre(p_senha text) returns boolean language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  perform public._fs_freio('mestre');
  select valor into h from public.fs_admin where chave = 'mestre';
  if h is null or h <> extensions.crypt(coalesce(p_senha,''), h) then
    perform public._fs_erro('mestre'); return false;
  end if;
  return true;
end $$;

create or replace function public._fs_token(p_slug text) returns uuid language sql security definer set search_path = '' as $$
  insert into public.fs_sessoes(slug) values (p_slug) returning token $$;

-- ---------------- site do cliente (publico) ----------------
create or replace function public.fs_publico(p_slug text) returns jsonb
language sql security definer set search_path = '' stable as $$
  select jsonb_build_object(
    'slug', l.slug, 'nome', l.nome, 'config', l.config,
    'ativo', (l.validade is null or l.validade > now() - interval '3 days'),
    'midia', coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'tipo',m.tipo,'url',m.url,'legenda',m.legenda) order by m.criado desc)
               from (select * from public.fs_midia where slug = l.slug order by criado desc limit 40) m), '[]'::jsonb))
  from public.fs_lojas l where l.slug = lower(trim(p_slug)) $$;

-- ---------------- ativacao, senha e plano ----------------
create or replace function public.fs_ativar(p_codigo text, p_senha text, p_rec text, p_dica text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; cod text := upper(trim(coalesce(p_codigo,'')));
begin
  perform public._fs_freio('ativar');
  select * into c from public.fs_codigos where codigo = cod and usado_em is null;
  if c is null then perform public._fs_erro('ativar'); return jsonb_build_object('erro','codigo'); end if;
  if exists(select 1 from public.fs_lojas where slug = c.slug) then raise exception 'ja_ativado'; end if;
  if length(coalesce(p_senha,'')) < 4 then raise exception 'senha_curta'; end if;
  if length(coalesce(p_rec,'')) < 4 then raise exception 'rec_curto'; end if;
  insert into public.fs_lojas(slug, nome, plano, validade, senha_hash, rec_hash, rec_dica, config)
  values (c.slug, c.nome, c.plano,
          case when public._fs_dias(c.plano) is null then null else now() + make_interval(days => public._fs_dias(c.plano)) end,
          extensions.crypt(p_senha, extensions.gen_salt('bf')),
          extensions.crypt(lower(trim(p_rec)), extensions.gen_salt('bf')), p_dica,
          jsonb_build_object('nome', c.nome, 'nome_curto', left(c.nome, 12)));
  update public.fs_codigos set usado_em = now() where codigo = cod;
  return jsonb_build_object('slug', c.slug, 'token', public._fs_token(c.slug));
end $$;

create or replace function public.fs_renovar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; cod text := upper(trim(coalesce(p_codigo,''))); d int;
begin
  perform public._fs_freio('ativar');
  select * into c from public.fs_codigos where codigo = cod and usado_em is null;
  if c is null or not exists(select 1 from public.fs_lojas where slug = c.slug) then
    perform public._fs_erro('ativar'); return jsonb_build_object('erro','codigo'); end if;
  d := public._fs_dias(c.plano);
  update public.fs_lojas set plano = c.plano,
    validade = case when d is null then null
                    else greatest(coalesce(validade, now()), now()) + make_interval(days => d) end
  where slug = c.slug;
  update public.fs_codigos set usado_em = now() where codigo = cod;
  return (select jsonb_build_object('slug', slug, 'plano', plano, 'validade', validade) from public.fs_lojas where slug = c.slug);
end $$;

create or replace function public.fs_entrar(p_slug text, p_senha text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h text; s text := lower(trim(coalesce(p_slug,'')));
begin
  perform public._fs_freio('entrar:' || s);
  select senha_hash into h from public.fs_lojas where slug = s;
  if h is null or h <> extensions.crypt(coalesce(p_senha,''), h) then perform public._fs_erro('entrar:' || s); return null; end if;
  return public._fs_token(s);
end $$;

create or replace function public.fs_dica(p_slug text) returns text language sql security definer set search_path = '' stable as $$
  select rec_dica from public.fs_lojas where slug = lower(trim(p_slug)) $$;

create or replace function public.fs_nova_senha(p_slug text, p_rec text, p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h text; s text := lower(trim(coalesce(p_slug,'')));
begin
  perform public._fs_freio('rec:' || s);
  select rec_hash into h from public.fs_lojas where slug = s;
  if h is null or h <> extensions.crypt(lower(trim(coalesce(p_rec,''))), h) then perform public._fs_erro('rec:' || s); return jsonb_build_object('erro','codigo'); end if;
  if length(coalesce(p_senha,'')) < 4 then raise exception 'senha_curta'; end if;
  update public.fs_lojas set senha_hash = extensions.crypt(p_senha, extensions.gen_salt('bf')) where slug = s;
  return jsonb_build_object('token', public._fs_token(s));
end $$;

create or replace function public.fs_trocar_senha(p_token uuid, p_senha text) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token, false);
begin
  if length(coalesce(p_senha,'')) < 4 then raise exception 'senha_curta'; end if;
  update public.fs_lojas set senha_hash = extensions.crypt(p_senha, extensions.gen_salt('bf')) where slug = l;
end $$;

create or replace function public.fs_sair(p_token uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.fs_sessoes where token = p_token $$;

create or replace function public.fs_info(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token, false);
begin
  return (select jsonb_build_object('slug', slug, 'nome', nome, 'plano', plano, 'validade', validade,
          'vencido', (validade is not null and validade < now()), 'config', config)
          from public.fs_lojas where slug = l);
end $$;

create or replace function public.fs_config_salvar(p_token uuid, p_config jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  if jsonb_typeof(p_config) <> 'object' then raise exception 'dados'; end if;
  if length(p_config::text) > 3000000 then raise exception 'grande'; end if;
  update public.fs_lojas set config = config || p_config,
    nome = coalesce(nullif(trim(p_config->>'nome'),''), nome) where slug = l;
  return (select config from public.fs_lojas where slug = l);
end $$;

-- ---------------- agenda ----------------
create or replace function public.fs_agenda_dia(p_token uuid, p_data date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'data',data,'hora',to_char(hora,'HH24:MI'),'nome',nome,'fone',fone,
      'servico',servico,'preco',preco,'valor',valor,'feito',feito) order by hora)
    from public.fs_agenda where slug = l and data = p_data and not cancelado), '[]'::jsonb);
end $$;

create or replace function public.fs_agenda_salvar(p_token uuid, p_id uuid, p_data date, p_hora time, p_nome text, p_fone text, p_servico text, p_preco numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); i uuid;
begin
  if coalesce(trim(p_nome),'') = '' then raise exception 'nome'; end if;
  if exists(select 1 from public.fs_agenda where slug = l and data = p_data and hora = p_hora and not cancelado and id is distinct from p_id) then
    raise exception 'ocupado'; end if;
  if p_id is null then
    insert into public.fs_agenda(slug, data, hora, nome, fone, servico, preco)
    values (l, p_data, p_hora, trim(p_nome), p_fone, p_servico, p_preco) returning id into i;
  else
    update public.fs_agenda set data = p_data, hora = p_hora, nome = trim(p_nome), fone = p_fone, servico = p_servico, preco = p_preco
    where id = p_id and slug = l returning id into i;
  end if;
  return i;
end $$;

create or replace function public.fs_agenda_feito(p_token uuid, p_id uuid, p_feito boolean, p_valor numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  update public.fs_agenda set feito = coalesce(p_feito,false), valor = coalesce(p_valor, valor, preco),
    feito_em = case when coalesce(p_feito,false) then now() else null end
  where id = p_id and slug = l;
end $$;

create or replace function public.fs_agenda_cancelar(p_token uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  update public.fs_agenda set cancelado = true where id = p_id and slug = l;
end $$;

-- ---------------- caixa (soma pelo DIA DO ATENDIMENTO) ----------------
create or replace function public.fs_caixa(p_token uuid, p_de date, p_ate date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  return jsonb_build_object(
    'entradas', coalesce((select jsonb_agg(jsonb_build_object('id',id,'data',data,'hora',to_char(hora,'HH24:MI'),'nome',nome,'servico',servico,
        'valor',coalesce(valor,preco,0)) order by data, hora)
      from public.fs_agenda where slug = l and feito and not cancelado and data between p_de and p_ate), '[]'::jsonb),
    'saidas', coalesce((select jsonb_agg(jsonb_build_object('id',id,'data',data,'descricao',descricao,'valor',valor) order by data, criado)
      from public.fs_saidas where slug = l and not cancelado and data between p_de and p_ate), '[]'::jsonb));
end $$;

create or replace function public.fs_saida_salvar(p_token uuid, p_data date, p_descricao text, p_valor numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  if coalesce(p_valor,0) <= 0 then raise exception 'valor'; end if;
  insert into public.fs_saidas(slug, data, descricao, valor) values (l, coalesce(p_data, public._fs_hoje()), p_descricao, p_valor);
end $$;

create or replace function public.fs_saida_cancelar(p_token uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin update public.fs_saidas set cancelado = true where id = p_id and slug = l; end $$;

-- ---------------- fotos e videos do site ----------------
create or replace function public.fs_midia_add(p_token uuid, p_tipo text, p_url text, p_legenda text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); i uuid;
begin
  if p_tipo not in ('foto','video') or coalesce(p_url,'') = '' then raise exception 'dados'; end if;
  if length(p_url) > 1500000 then raise exception 'grande'; end if;
  insert into public.fs_midia(slug, tipo, url, legenda) values (l, p_tipo, p_url, p_legenda) returning id into i;
  return i;
end $$;

create or replace function public.fs_midia_del(p_token uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin delete from public.fs_midia where id = p_id and slug = l; end $$;

-- ---------------- loja ----------------
create or replace function public.fs_lj_dados(p_token uuid, p_de date, p_ate date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  return jsonb_build_object(
    'produtos', coalesce((select jsonb_agg(to_jsonb(p) - 'slug' order by p.nome) from public.fs_produtos p where p.slug = l and not p.excluido), '[]'::jsonb),
    'fiados', coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'data',f.data,'nome',f.nome,'fone',f.fone,'descricao',f.descricao,
        'valor',f.valor,'pago',f.pago,
        'abatido', coalesce((select sum(m.valor) from public.fs_movs m where m.fiado_id = f.id and not m.cancelado),0),
        'pagamentos', coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'data',m.data,'valor',m.valor) order by m.criado)
            from public.fs_movs m where m.fiado_id = f.id and not m.cancelado), '[]'::jsonb)) order by f.pago, f.data desc)
      from public.fs_fiado f where f.slug = l and not f.cancelado and (not f.pago or f.data >= p_de)), '[]'::jsonb),
    'movs', coalesce((select jsonb_agg(to_jsonb(m) - 'slug' order by m.data desc, m.criado desc)
      from public.fs_movs m where m.slug = l and not m.cancelado and m.data between p_de and p_ate), '[]'::jsonb));
end $$;

create or replace function public.fs_lj_produto_salvar(p_token uuid, p_id uuid, p_nome text, p_custo numeric, p_preco numeric, p_estoque numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); i uuid;
begin
  if coalesce(trim(p_nome),'') = '' then raise exception 'nome'; end if;
  if p_id is null then
    insert into public.fs_produtos(slug, nome, custo, preco, estoque) values (l, trim(p_nome), coalesce(p_custo,0), coalesce(p_preco,0), coalesce(p_estoque,0)) returning id into i;
  else
    update public.fs_produtos set nome = trim(p_nome), custo = coalesce(p_custo,0), preco = coalesce(p_preco,0), estoque = coalesce(p_estoque, estoque)
    where id = p_id and slug = l returning id into i;
  end if;
  return i;
end $$;

create or replace function public.fs_lj_produto_excluir(p_token uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin update public.fs_produtos set excluido = true where id = p_id and slug = l; end $$;

-- chegou mercadoria: soma no estoque e (se tiver valor) lanca saida no caixa da loja
create or replace function public.fs_lj_chegou(p_token uuid, p_id uuid, p_qtd numeric, p_valor numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); n text;
begin
  update public.fs_produtos set estoque = estoque + coalesce(p_qtd,0) where id = p_id and slug = l returning nome into n;
  if n is null then raise exception 'dados'; end if;
  if coalesce(p_valor,0) > 0 then
    insert into public.fs_movs(slug, data, tipo, descricao, valor, produto_id, qtd)
    values (l, public._fs_hoje(), 'saida', 'Compra: ' || n, p_valor, p_id, p_qtd);
  end if;
end $$;

create or replace function public.fs_lj_vender(p_token uuid, p_produto uuid, p_descricao text, p_qtd numeric, p_valor numeric, p_fiado boolean, p_nome text, p_fone text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); n text; i uuid; q numeric := coalesce(nullif(p_qtd,0),1);
begin
  if coalesce(p_valor,0) <= 0 then raise exception 'valor'; end if;
  if p_produto is not null then
    update public.fs_produtos set estoque = estoque - q where id = p_produto and slug = l returning nome into n;
  end if;
  n := coalesce(nullif(trim(p_descricao),''), n, 'Venda');
  if coalesce(p_fiado,false) then
    if coalesce(trim(p_nome),'') = '' then raise exception 'nome'; end if;
    insert into public.fs_fiado(slug, data, nome, fone, descricao, valor, produto_id, qtd)
    values (l, public._fs_hoje(), trim(p_nome), p_fone, case when q <> 1 then q::text || 'x ' else '' end || n, p_valor, p_produto, q) returning id into i;
  else
    insert into public.fs_movs(slug, data, tipo, descricao, valor, produto_id, qtd)
    values (l, public._fs_hoje(), 'venda', case when q <> 1 then q::text || 'x ' else '' end || n, p_valor, p_produto, q) returning id into i;
  end if;
  return i;
end $$;

create or replace function public.fs_lj_mov_add(p_token uuid, p_tipo text, p_descricao text, p_valor numeric, p_data date) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token);
begin
  if p_tipo not in ('entrada','saida') or coalesce(p_valor,0) <= 0 then raise exception 'valor'; end if;
  insert into public.fs_movs(slug, data, tipo, descricao, valor) values (l, coalesce(p_data, public._fs_hoje()), p_tipo, p_descricao, p_valor);
end $$;

-- cancelar so risca (nada e apagado) e devolve o estoque da venda
create or replace function public.fs_lj_mov_cancelar(p_token uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); m record;
begin
  update public.fs_movs set cancelado = true where id = p_id and slug = l and not cancelado returning * into m;
  if m.id is not null and m.produto_id is not null then
    if m.tipo = 'venda' then update public.fs_produtos set estoque = estoque + coalesce(m.qtd,1) where id = m.produto_id and slug = l;
    elsif m.tipo = 'saida' then update public.fs_produtos set estoque = estoque - coalesce(m.qtd,0) where id = m.produto_id and slug = l; end if;
  end if;
  if m.fiado_id is not null then update public.fs_fiado set pago = false where id = m.fiado_id and slug = l; end if;
end $$;

-- fiado: abate um valor (ou tudo). Cada pagamento entra no caixa da loja no dia.
create or replace function public.fs_lj_fiado_abater(p_token uuid, p_id uuid, p_valor numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); f record; ja numeric; v numeric;
begin
  select * into f from public.fs_fiado where id = p_id and slug = l and not cancelado and not pago;
  if f is null then raise exception 'dados'; end if;
  select coalesce(sum(valor),0) into ja from public.fs_movs where fiado_id = p_id and not cancelado;
  v := least(coalesce(p_valor, f.valor - ja), f.valor - ja);
  if v <= 0 then raise exception 'valor'; end if;
  insert into public.fs_movs(slug, data, tipo, descricao, valor, fiado_id)
  values (l, public._fs_hoje(), 'entrada', 'Fiado pago: ' || f.nome, v, p_id);
  if ja + v >= f.valor then update public.fs_fiado set pago = true where id = p_id; end if;
end $$;

create or replace function public.fs_lj_fiado_excluir(p_token uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l text := public._fs_sessao(p_token); f record;
begin
  update public.fs_fiado set cancelado = true where id = p_id and slug = l and not cancelado returning * into f;
  if f.id is not null then
    if f.produto_id is not null then update public.fs_produtos set estoque = estoque + coalesce(f.qtd,1) where id = f.produto_id and slug = l; end if;
    update public.fs_movs set cancelado = true where fiado_id = p_id and slug = l;
  end if;
end $$;

-- ---------------- area do Sergio (senha mestre) ----------------
create or replace function public.fs_adm_gerar(p_mestre text, p_slug text, p_nome text, p_plano text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s text := lower(trim(coalesce(p_slug,''))); cod text; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; i int;
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  if s !~ '^[a-z0-9][a-z0-9-]{1,29}$' then raise exception 'slug'; end if;
  if p_plano not in ('teste','tri','ano','vita') then raise exception 'plano'; end if;
  loop
    b := extensions.gen_random_bytes(8); cod := '';
    for i in 0..7 loop cod := cod || substr(a, (get_byte(b,i) % length(a)) + 1, 1); if i = 3 then cod := cod || '-'; end if; end loop;
    exit when not exists(select 1 from public.fs_codigos where codigo = cod);
  end loop;
  insert into public.fs_codigos(codigo, slug, nome, plano)
  values (cod, s, coalesce(nullif(trim(p_nome),''), (select nome from public.fs_lojas where slug = s), s), p_plano);
  return jsonb_build_object('codigo', cod);
end $$;

create or replace function public.fs_adm_lista(p_mestre text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  return jsonb_build_object(
    'lojas', coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'nome',nome,'plano',plano,'validade',validade,'criado',criado,
        'whatsapp', config->>'whatsapp') order by criado desc) from public.fs_lojas), '[]'::jsonb),
    'codigos', coalesce((select jsonb_agg(jsonb_build_object('codigo',codigo,'slug',slug,'nome',nome,'plano',plano,'criado',criado) order by criado desc)
      from public.fs_codigos where usado_em is null), '[]'::jsonb));
end $$;

create or replace function public.fs_adm_renovar(p_mestre text, p_slug text, p_plano text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d int := public._fs_dias(p_plano);
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  if p_plano not in ('teste','tri','ano','vita') then raise exception 'plano'; end if;
  update public.fs_lojas set plano = p_plano,
    validade = case when d is null then null else greatest(coalesce(validade, now()), now()) + make_interval(days => d) end
  where slug = p_slug;
  return (select jsonb_build_object('slug',slug,'plano',plano,'validade',validade) from public.fs_lojas where slug = p_slug);
end $$;

create or replace function public.fs_adm_bloquear(p_mestre text, p_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  update public.fs_lojas set validade = now() - interval '4 days' where slug = p_slug;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.fs_adm_senha(p_mestre text, p_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n text := lpad((floor(random()*1000000))::int::text, 6, '0');
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  update public.fs_lojas set senha_hash = extensions.crypt(n, extensions.gen_salt('bf')) where slug = p_slug;
  if not found then raise exception 'slug'; end if;
  delete from public.fs_sessoes where slug = p_slug;
  return jsonb_build_object('senha', n);
end $$;

create or replace function public.fs_adm_apagar_codigo(p_mestre text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  delete from public.fs_codigos where codigo = p_codigo and usado_em is null;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.fs_adm_mestre(p_mestre text, p_nova text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public._fs_mestre(p_mestre) then return jsonb_build_object('erro','mestre'); end if;
  if length(coalesce(p_nova,'')) < 6 then raise exception 'senha_curta'; end if;
  update public.fs_admin set valor = extensions.crypt(p_nova, extensions.gen_salt('bf')) where chave = 'mestre';
  return jsonb_build_object('ok', true);
end $$;

-- so as funcoes publicas podem ser chamadas pelo site/painel
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'fs\_%' or p.proname like '\_fs\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'fs\_%' then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
  end loop;
end $$;
