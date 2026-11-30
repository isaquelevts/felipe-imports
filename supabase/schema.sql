-- Felipe Imports — esquema para a versão com Supabase (o protótipo usa localStorage).
-- Mesmos campos de lib/types.ts. Leitura pública do catálogo; escrita só para a equipe logada.

create table produtos (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  nome text not null,
  marca text not null,
  categoria text not null check (categoria in ('iphone','android','tablets','fones','relogios','carregadores','capas','outros')),
  condicao text not null default 'lacrado' check (condicao in ('lacrado','seminovo','vitrine')),
  armazenamento text,
  cor text,
  cor_hex text,
  saude_bateria int,
  preco numeric(10,2) not null,
  preco_pix numeric(10,2),
  preco_antigo numeric(10,2),
  parcelas int not null default 12,
  estoque int not null default 0,
  estoque_minimo int not null default 1,
  garantia_meses int not null default 12,
  descricao text not null default '',
  specs jsonb not null default '[]',
  imagens text[] not null default '{}',     -- URLs do Storage (bucket "produtos")
  destaque boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  ultima_entrada_em timestamptz not null default now()
);

-- custo fica separado para nunca ir para o site público
create table produtos_custo (
  produto_id uuid primary key references produtos(id) on delete cascade,
  custo numeric(10,2) not null default 0
);

create table vendas (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid references produtos(id) on delete set null,
  qtd int not null default 1,
  valor numeric(10,2) not null,
  canal text not null default 'whatsapp',
  em timestamptz not null default now()
);

create table entradas (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid references produtos(id) on delete set null,
  qtd int not null,
  custo numeric(10,2) not null,
  em timestamptz not null default now()
);

-- acessos, buscas e cliques no WhatsApp (o site só insere)
create table eventos (
  id bigint generated always as identity primary key,
  t text not null check (t in ('visita','view','busca','wa')),
  produto_id uuid,
  termo text,
  resultados int,
  origem text,
  pagina text,
  sessao text not null,
  em timestamptz not null default now()
);
create index eventos_em_idx on eventos (em desc);
create index eventos_produto_idx on eventos (produto_id, t);

create table config (
  id int primary key default 1 check (id = 1),
  dados jsonb not null
);

alter table produtos enable row level security;
alter table produtos_custo enable row level security;
alter table vendas enable row level security;
alter table entradas enable row level security;
alter table eventos enable row level security;
alter table config enable row level security;

create policy "catalogo publico" on produtos for select using (ativo or auth.role() = 'authenticated');
create policy "config publica" on config for select using (true);
create policy "site registra eventos" on eventos for insert with check (true);

create policy "equipe produtos" on produtos for all to authenticated using (true) with check (true);
create policy "equipe custo" on produtos_custo for all to authenticated using (true) with check (true);
create policy "equipe vendas" on vendas for all to authenticated using (true) with check (true);
create policy "equipe entradas" on entradas for all to authenticated using (true) with check (true);
create policy "equipe eventos" on eventos for select to authenticated using (true);
create policy "equipe config" on config for all to authenticated using (true) with check (true);
