-- =====================================================================
-- GO Bunker! · Dados da agência (usados nos contratos e mensagens)
-- Antes ficavam em variáveis do servidor; agora a administração edita
-- em Ajustes. Uma linha só.
-- =====================================================================
create table public.agency_settings (
  id          boolean primary key default true check (id),
  nome        text not null default 'GO Bunker! Mídia e Tecnologia',
  documento   text,               -- CNPJ ou CPF
  endereco    text,
  cidade_foro text,
  updated_at  timestamptz not null default now()
);

insert into public.agency_settings default values;

create trigger agency_settings_updated_at
  before update on public.agency_settings
  for each row execute function public.set_updated_at();

alter table public.agency_settings enable row level security;

create policy "equipe lê os dados da agência" on public.agency_settings
  for select using (public.is_staff());
create policy "administração edita os dados da agência" on public.agency_settings
  for update using (public.is_admin()) with check (public.is_admin());
