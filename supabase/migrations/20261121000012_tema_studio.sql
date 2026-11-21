-- =====================================================================
-- GO Bunker! · Ajustes: tema Studio (claro, painel único com menu lateral)
-- =====================================================================
alter table public.profiles
  drop constraint profiles_theme_check,
  add constraint profiles_theme_check check (theme in ('padrao', 'dark', 'glass', 'glass-ish', 'liquid', 'studio'));
