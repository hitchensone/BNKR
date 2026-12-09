-- =====================================================================
-- GO Bunker! · BUNKER CHAT (parte 3)
--   grupos     → conversa interna com pessoas escolhidas, nome e cor
--   cor        → grupos e canais têm cor no menu da lista
--   apagar     → "apagar conversa" limpa o histórico só para você;
--                grupos e canais podem ser excluídos para todos
--   adicionar  → em conversa direta vira um grupo novo; em grupo, entra
--   editar     → o autor edita o texto (marca "editada")
-- =====================================================================

alter table public.chat_channels
  add column color text check (color in ('red', 'yellow', 'green', 'blue', 'purple', 'orange'));

alter table public.chat_channels drop constraint chat_channels_kind_check;
alter table public.chat_channels add constraint chat_channels_kind_check
  check (kind in ('canal', 'direto', 'projeto', 'grupo'));

alter table public.chat_channels drop constraint chat_kind_shape;
alter table public.chat_channels add constraint chat_kind_shape check (
  (kind = 'canal'   and name is not null and project_id is null and direct_key is null) or
  (kind = 'grupo'   and name is not null and project_id is null and direct_key is null) or
  (kind = 'direto'  and direct_key is not null and project_id is null) or
  (kind = 'projeto' and project_id is not null and direct_key is null)
);

-- Até quando a pessoa limpou o histórico da conversa
alter table public.chat_reads add column cleared_at timestamptz;

-- ---------------------------------------------------------------------
-- Acesso: grupo = equipe e participante
-- ---------------------------------------------------------------------
create or replace function public.can_access_channel(_channel_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.chat_channels c
     where c.id = _channel_id
       and case c.kind
             when 'canal'   then public.is_staff()
             when 'direto'  then public.is_staff() and exists (
                                   select 1 from public.chat_members m
                                    where m.channel_id = c.id and m.user_id = auth.uid())
             when 'grupo'   then public.is_staff() and exists (
                                   select 1 from public.chat_members m
                                    where m.channel_id = c.id and m.user_id = auth.uid())
             when 'projeto' then public.can_see_project(c.project_id)
           end
  );
$$;

-- Edição: só o texto, marca a hora da edição
create or replace function public.chat_message_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.body is distinct from old.body then
    if old.deleted_at is not null then
      raise exception 'Mensagem apagada não pode ser editada.';
    end if;
    new.body = trim(new.body);
    new.edited_at = now();
  end if;
  return new;
end;
$$;

create trigger chat_message_before_update
  before update on public.chat_messages
  for each row execute function public.chat_message_before_update();

-- Mensagem de aviso no grupo ("Fulano adicionou Ciclano")
create or replace function public.chat_notice(_channel uuid, _text text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.chat_messages (channel_id, author_id, author_name, kind, body)
  values (_channel, null, null, 'sistema', _text);
$$;

create or replace function public.my_first_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(split_part(trim(full_name), ' ', 1), ''), 'Alguém') from public.profiles where id = auth.uid();
$$;

create or replace function public.names_of(_users uuid[])
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select string_agg(coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'alguém'), ', ' order by p.full_name)
    from public.profiles p where p.id = any(_users);
$$;

-- ---------------------------------------------------------------------
-- Ações (RPC)
-- ---------------------------------------------------------------------

-- Cria um grupo com quem chama + as pessoas escolhidas (todas da equipe)
create or replace function public.create_chat_group(_name text, _color text, _members uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_others uuid[];
begin
  if not public.is_staff() then raise exception 'Só a equipe cria grupos.'; end if;
  _name = trim(coalesce(_name, ''));
  if char_length(_name) not between 1 and 60 then raise exception 'Dê um nome de até 60 caracteres ao grupo.'; end if;
  select coalesce(array_agg(distinct u), '{}') into v_others
    from unnest(coalesce(_members, '{}')) u
   where u <> auth.uid()
     and exists (select 1 from public.user_roles r where r.user_id = u and r.role in ('owner', 'admin', 'team'));
  if cardinality(v_others) = 0 then raise exception 'Escolha pelo menos uma pessoa da equipe.'; end if;

  insert into public.chat_channels (kind, name, color) values ('grupo', _name, _color) returning id into v_id;
  insert into public.chat_members (channel_id, user_id)
  select v_id, u from unnest(v_others || auth.uid()) u on conflict do nothing;
  perform public.chat_notice(v_id, public.my_first_name() || ' criou o grupo');
  return v_id;
end;
$$;

-- Adiciona pessoas. Em conversa direta, cria um grupo novo com as três (ou mais) pessoas.
create or replace function public.add_chat_members(_channel uuid, _users uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.chat_channels;
  v_new uuid[];
  v_id uuid;
begin
  select * into c from public.chat_channels where id = _channel;
  if c.id is null or not public.can_access_channel(_channel) then raise exception 'Conversa não encontrada.'; end if;
  if c.kind not in ('direto', 'grupo') or c.is_assistant then raise exception 'Nesta conversa não dá para adicionar pessoas.'; end if;

  select coalesce(array_agg(distinct u), '{}') into v_new
    from unnest(coalesce(_users, '{}')) u
   where not exists (select 1 from public.chat_members m where m.channel_id = _channel and m.user_id = u)
     and exists (select 1 from public.user_roles r where r.user_id = u and r.role in ('owner', 'admin', 'team'));
  if cardinality(v_new) = 0 then raise exception 'Escolha alguém da equipe que ainda não está na conversa.'; end if;

  if c.kind = 'direto' then
    insert into public.chat_channels (kind, name)
    select 'grupo', left(public.names_of(array_agg(m.user_id) || v_new), 60)
      from public.chat_members m where m.channel_id = _channel
    returning id into v_id;
    insert into public.chat_members (channel_id, user_id)
    select v_id, m.user_id from public.chat_members m where m.channel_id = _channel
    union select v_id, u from unnest(v_new) u
    on conflict do nothing;
    perform public.chat_notice(v_id, public.my_first_name() || ' criou o grupo');
    return v_id;
  end if;

  insert into public.chat_members (channel_id, user_id) select _channel, u from unnest(v_new) u on conflict do nothing;
  perform public.chat_notice(_channel, public.my_first_name() || ' adicionou ' || public.names_of(v_new));
  return _channel;
end;
$$;

-- Nome e cor: grupo (participantes) ou canal (administração)
create or replace function public.style_chat(_channel uuid, _name text, _color text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.chat_channels;
begin
  select * into c from public.chat_channels where id = _channel;
  if c.id is null or not public.can_access_channel(_channel) then raise exception 'Conversa não encontrada.'; end if;
  if not (c.kind = 'grupo' or (c.kind = 'canal' and public.is_admin())) then
    raise exception 'Você não pode mudar esta conversa.';
  end if;
  _name = nullif(trim(coalesce(_name, '')), '');
  if c.kind = 'canal' then
    _name = lower(regexp_replace(regexp_replace(coalesce(_name, c.name), '^#', ''), '\s+', '-', 'g'));
    if _name !~ '^[a-z0-9à-ú_-]{2,40}$' then raise exception 'Nome do canal: de 2 a 40 letras, números ou hífen.'; end if;
  elsif _name is null or char_length(_name) > 60 then
    raise exception 'Dê um nome de até 60 caracteres ao grupo.';
  end if;
  update public.chat_channels set name = _name, color = _color where id = _channel;
  if c.kind = 'grupo' and _name is distinct from c.name then
    perform public.chat_notice(_channel, public.my_first_name() || ' renomeou o grupo para "' || _name || '"');
  end if;
end;
$$;

-- Sai do grupo (o grupo some quando não sobra ninguém)
create or replace function public.leave_chat_group(_channel uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.chat_channels where id = _channel and kind = 'grupo')
     or not public.can_access_channel(_channel) then
    raise exception 'Grupo não encontrado.';
  end if;
  perform public.chat_notice(_channel, public.my_first_name() || ' saiu do grupo');
  delete from public.chat_members where channel_id = _channel and user_id = auth.uid();
  delete from public.chat_channels c where c.id = _channel
     and not exists (select 1 from public.chat_members m where m.channel_id = c.id);
end;
$$;

-- Exclui para todos: grupo (quem criou ou administração) ou canal (administração, menos o #geral)
create or replace function public.delete_chat(_channel uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.chat_channels;
begin
  select * into c from public.chat_channels where id = _channel;
  if c.id is null or not public.can_access_channel(_channel) then raise exception 'Conversa não encontrada.'; end if;
  if c.kind = 'grupo' and (c.created_by = auth.uid() or public.is_admin()) then
    delete from public.chat_channels where id = _channel;
  elsif c.kind = 'canal' and public.is_admin() and c.name <> 'geral' then
    delete from public.chat_channels where id = _channel;
  else
    raise exception 'Você não pode excluir esta conversa para todos.';
  end if;
end;
$$;

-- Apaga a conversa só para você: some da lista até chegar mensagem nova
create or replace function public.clear_chat(_channel uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_access_channel(_channel) then raise exception 'Conversa não encontrada.'; end if;
  insert into public.chat_reads (channel_id, user_id, last_read_at, cleared_at)
  values (_channel, auth.uid(), now(), now())
  on conflict (channel_id, user_id) do update set last_read_at = now(), cleared_at = now();
end;
$$;

-- Lista de conversas: com cor, criador, participantes e respeitando o "apagar"
drop function public.my_chats();
create function public.my_chats()
returns table (
  id uuid, kind text, name text, description text, project_id uuid, archived boolean,
  last_message_at timestamptz, unread integer, last_body text, last_author text, other_user uuid,
  color text, created_by uuid, members integer
)
language sql
stable
set search_path = ''
as $$
  select c.id, c.kind, c.name, c.description, c.project_id, c.archived, c.last_message_at,
         (select count(*)::int from public.chat_messages m
           where m.channel_id = c.id and m.deleted_at is null and m.kind <> 'sistema'
             and (m.author_id is distinct from auth.uid())
             and m.created_at > coalesce(r.last_read_at, '-infinity')) as unread,
         lm.body, lm.author_name,
         (select mb.user_id from public.chat_members mb
           where mb.channel_id = c.id and mb.user_id <> auth.uid() limit 1) as other_user,
         c.color, c.created_by,
         (select count(*)::int from public.chat_members mb where mb.channel_id = c.id) as members
    from public.chat_channels c
    left join public.chat_reads r on r.channel_id = c.id and r.user_id = auth.uid()
    left join lateral (
      select m.body, m.author_name from public.chat_messages m
       where m.channel_id = c.id and m.deleted_at is null
         and m.created_at > coalesce(r.cleared_at, '-infinity')
       order by m.created_at desc limit 1
    ) lm on true
   where r.cleared_at is null or c.last_message_at > r.cleared_at
   order by c.last_message_at desc nulls last, c.created_at;
$$;

revoke execute on function public.chat_message_before_update() from public, anon, authenticated;
revoke execute on function public.chat_notice(uuid, text) from public, anon, authenticated;
revoke execute on function public.my_first_name() from public, anon, authenticated;
revoke execute on function public.names_of(uuid[]) from public, anon, authenticated;
revoke execute on function public.create_chat_group(text, text, uuid[]) from public, anon;
revoke execute on function public.add_chat_members(uuid, uuid[]) from public, anon;
revoke execute on function public.style_chat(uuid, text, text) from public, anon;
revoke execute on function public.leave_chat_group(uuid) from public, anon;
revoke execute on function public.delete_chat(uuid) from public, anon;
revoke execute on function public.clear_chat(uuid) from public, anon;
revoke execute on function public.my_chats() from public, anon;
grant  execute on function public.create_chat_group(text, text, uuid[]) to authenticated;
grant  execute on function public.add_chat_members(uuid, uuid[]) to authenticated;
grant  execute on function public.style_chat(uuid, text, text) to authenticated;
grant  execute on function public.leave_chat_group(uuid) to authenticated;
grant  execute on function public.delete_chat(uuid) to authenticated;
grant  execute on function public.clear_chat(uuid) to authenticated;
grant  execute on function public.my_chats() to authenticated;
