-- Studio vira o único tema
update public.profiles set theme = 'studio';
alter table public.profiles alter column theme set default 'studio',
  drop constraint profiles_theme_check,
  add constraint profiles_theme_check check (theme = 'studio');

-- Dados da conta
alter table public.profiles
  add column cargo text check (char_length(cargo) <= 80),
  add column instagram text check (char_length(instagram) <= 60),
  add column nascimento date;
grant update (cargo, instagram, nascimento) on public.profiles to authenticated;

-- Fotos de perfil: leitura pública, cada um mexe só na própria pasta (<user_id>/...)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "foto própria: enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "foto própria: trocar" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "foto própria: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "foto própria: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
