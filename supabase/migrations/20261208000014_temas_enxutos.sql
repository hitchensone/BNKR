-- =====================================================================
-- GO Bunker! · Ajustes: ficam só os temas Padrão, Dark e Studio.
-- Quem estava num tema de vidro volta para o Padrão.
-- =====================================================================
update public.profiles set theme = 'padrao' where theme in ('glass', 'glass-ish', 'liquid');

alter table public.profiles
  drop constraint profiles_theme_check,
  add constraint profiles_theme_check check (theme in ('padrao', 'dark', 'studio'));
