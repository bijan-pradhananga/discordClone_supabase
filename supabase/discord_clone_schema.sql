-- ============================================================
-- Discord Clone — Supabase Schema + Row Level Security
-- Updated with stricter constraints, safer RLS, and DM helpers
-- ============================================================

-- ─────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────
create extension if not exists "pgcrypto";


-- ============================================================
-- TYPES
-- ============================================================
create type if not exists public.friend_request_status as enum ('pending', 'accepted', 'rejected');
create type if not exists public.channel_type as enum ('text', 'voice');


-- ============================================================
-- TABLES
-- ============================================================

-- ─────────────────────────────
-- USERS  (mirrors auth.users — password is managed by Supabase Auth)
-- ─────────────────────────────
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique not null,
  email       text unique not null,
  avatar      text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ─────────────────────────────
-- FRIENDS  (symmetric — lower uuid is always user_id)
-- ─────────────────────────────
create table if not exists public.friends (
  user_id    uuid not null references public.users(id) on delete cascade,
  friend_id  uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  constraint friends_no_self check (user_id <> friend_id),
  constraint friends_ordered check (user_id < friend_id)
);

-- ─────────────────────────────
-- FRIEND REQUESTS
-- ─────────────────────────────
create table if not exists public.friend_requests (
  id           uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.users(id) on delete cascade,
  to_user_id   uuid not null references public.users(id) on delete cascade,
  status       public.friend_request_status not null default 'pending',
  created_at   timestamptz not null default now(),
  constraint friend_requests_no_self check (from_user_id <> to_user_id)
);

-- ─────────────────────────────
-- SERVERS
-- ─────────────────────────────
create table if not exists public.servers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  owner_id   uuid not null references public.users(id) on delete restrict,
  icon       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────
-- SERVER MEMBERS
-- ─────────────────────────────
create table if not exists public.server_members (
  server_id  uuid not null references public.servers(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (server_id, user_id)
);

-- ─────────────────────────────
-- CHANNELS
-- ─────────────────────────────
create table if not exists public.channels (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  type       public.channel_type not null default 'text',
  server_id  uuid not null references public.servers(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────
-- CONVERSATIONS  (DMs)
-- ─────────────────────────────
create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────
-- CONVERSATION PARTICIPANTS
-- ─────────────────────────────
create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.users(id) on delete cascade,
  primary key (conversation_id, user_id)
);

-- ─────────────────────────────
-- MESSAGES
-- ─────────────────────────────
create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  content         text not null,
  author_id       uuid not null references public.users(id) on delete cascade,
  channel_id      uuid references public.channels(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  attachments     text[] not null default '{}',
  edited          boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint message_has_exactly_one_target check (
    (channel_id is not null and conversation_id is null)
    or
    (channel_id is null and conversation_id is not null)
  )
);


-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_messages_channel_id on public.messages(channel_id);
create index if not exists idx_messages_conversation_id on public.messages(conversation_id);
create index if not exists idx_messages_author_id on public.messages(author_id);
create index if not exists idx_channels_server_id on public.channels(server_id);
create index if not exists idx_server_members_user_id on public.server_members(user_id);
create index if not exists idx_friend_requests_to_user on public.friend_requests(to_user_id);
create index if not exists idx_friend_requests_from_user on public.friend_requests(from_user_id);
create unique index if not exists uq_friend_requests_pending_pair
  on public.friend_requests (from_user_id, to_user_id)
  where status = 'pending';


-- ============================================================
-- TRIGGER FUNCTIONS
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, username)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'username',
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.handle_auth_user_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.users
  set email = new.email,
      updated_at = now()
  where id = new.id;

  return new;
end;
$$;

create or replace function public.add_server_owner_as_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.server_members (server_id, user_id)
  values (new.id, new.owner_id)
  on conflict do nothing;

  return new;
end;
$$;


drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email on auth.users
  for each row execute procedure public.handle_auth_user_updated();

drop trigger if exists trg_users_set_updated_at on public.users;
create trigger trg_users_set_updated_at
  before update on public.users
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_servers_set_updated_at on public.servers;
create trigger trg_servers_set_updated_at
  before update on public.servers
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_channels_set_updated_at on public.channels;
create trigger trg_channels_set_updated_at
  before update on public.channels
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_conversations_set_updated_at on public.conversations;
create trigger trg_conversations_set_updated_at
  before update on public.conversations
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_messages_set_updated_at on public.messages;
create trigger trg_messages_set_updated_at
  before update on public.messages
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_add_server_owner_as_member on public.servers;
create trigger trg_add_server_owner_as_member
  after insert on public.servers
  for each row execute procedure public.add_server_owner_as_member();


-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Is the calling user a member of a given server?
create or replace function public.is_server_member(p_server_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.server_members
    where server_id = p_server_id
      and user_id = auth.uid()
  );
$$;

-- Is the calling user a participant in a given conversation?
create or replace function public.is_conversation_participant(p_conversation_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_participants
    where conversation_id = p_conversation_id
      and user_id = auth.uid()
  );
$$;

-- Are two users friends? (ordered storage in friends table)
create or replace function public.are_friends(p_user1 uuid, p_user2 uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.friends
    where user_id = least(p_user1, p_user2)
      and friend_id = greatest(p_user1, p_user2)
  );
$$;

-- Find existing true 1-to-1 conversation between two users
create or replace function public.find_dm_conversation(p_user1 uuid, p_user2 uuid)
returns uuid
language sql
stable
set search_path = public
as $$
  select cp1.conversation_id
  from public.conversation_participants cp1
  join public.conversation_participants cp2
    on cp1.conversation_id = cp2.conversation_id
  where cp1.user_id = p_user1
    and cp2.user_id = p_user2
    and (
      select count(*)
      from public.conversation_participants cp
      where cp.conversation_id = cp1.conversation_id
    ) = 2
  limit 1;
$$;

-- Create or get a direct conversation with another user
create or replace function public.create_or_get_direct_conversation(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conversation_id uuid;
  v_self uuid := auth.uid();
begin
  if v_self is null then
    raise exception 'Authentication required';
  end if;

  if p_other_user_id is null then
    raise exception 'Other user is required';
  end if;

  if p_other_user_id = v_self then
    raise exception 'Cannot create a DM with yourself';
  end if;

  if not exists (select 1 from public.users where id = p_other_user_id) then
    raise exception 'Target user does not exist';
  end if;

  -- Optional safety gate: only allow DMs between friends.
  if not public.are_friends(v_self, p_other_user_id) then
    raise exception 'You can only create DMs with friends';
  end if;

  v_conversation_id := public.find_dm_conversation(v_self, p_other_user_id);

  if v_conversation_id is not null then
    return v_conversation_id;
  end if;

  insert into public.conversations default values
  returning id into v_conversation_id;

  insert into public.conversation_participants (conversation_id, user_id)
  values
    (v_conversation_id, v_self),
    (v_conversation_id, p_other_user_id)
  on conflict do nothing;

  return v_conversation_id;
end;
$$;


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.users enable row level security;
alter table public.friends enable row level security;
alter table public.friend_requests enable row level security;
alter table public.servers enable row level security;
alter table public.server_members enable row level security;
alter table public.channels enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;


-- ============================================================
-- POLICIES
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- USERS
-- ────────────────────────────────────────────────────────────
create policy "users_select"
  on public.users for select
  to authenticated
  using (true);

create policy "users_insert_self"
  on public.users for insert
  to authenticated
  with check (id = auth.uid());

create policy "users_update_own"
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "users_delete_own"
  on public.users for delete
  to authenticated
  using (id = auth.uid());


-- ────────────────────────────────────────────────────────────
-- FRIENDS
-- ────────────────────────────────────────────────────────────
create policy "friends_select_own"
  on public.friends for select
  to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());

create policy "friends_insert_own"
  on public.friends for insert
  to authenticated
  with check (user_id = auth.uid() or friend_id = auth.uid());

create policy "friends_delete_own"
  on public.friends for delete
  to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());


-- ────────────────────────────────────────────────────────────
-- FRIEND REQUESTS
-- ────────────────────────────────────────────────────────────
create policy "friend_requests_select"
  on public.friend_requests for select
  to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

create policy "friend_requests_insert"
  on public.friend_requests for insert
  to authenticated
  with check (
    from_user_id = auth.uid()
    and not exists (
      select 1
      from public.friend_requests fr
      where fr.status = 'pending'
        and (
          (fr.from_user_id = from_user_id and fr.to_user_id = to_user_id)
          or
          (fr.from_user_id = to_user_id and fr.to_user_id = from_user_id)
        )
    )
    and not public.are_friends(from_user_id, to_user_id)
  );

create policy "friend_requests_update_receiver"
  on public.friend_requests for update
  to authenticated
  using (to_user_id = auth.uid())
  with check (to_user_id = auth.uid());

create policy "friend_requests_delete"
  on public.friend_requests for delete
  to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());


-- ────────────────────────────────────────────────────────────
-- SERVERS
-- ────────────────────────────────────────────────────────────
create policy "servers_select_members_or_owner"
  on public.servers for select
  to authenticated
  using (owner_id = auth.uid() or is_server_member(id));

create policy "servers_insert"
  on public.servers for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "servers_update_owner"
  on public.servers for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "servers_delete_owner"
  on public.servers for delete
  to authenticated
  using (owner_id = auth.uid());


-- ────────────────────────────────────────────────────────────
-- SERVER MEMBERS
-- ────────────────────────────────────────────────────────────
create policy "server_members_select"
  on public.server_members for select
  to authenticated
  using (
    is_server_member(server_id)
    or exists (
      select 1 from public.servers s
      where s.id = server_id and s.owner_id = auth.uid()
    )
  );

create policy "server_members_insert_owner_only"
  on public.server_members for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.servers s
      where s.id = server_id
        and s.owner_id = auth.uid()
    )
  );

create policy "server_members_delete_self_or_owner"
  on public.server_members for delete
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.servers s
      where s.id = server_id
        and s.owner_id = auth.uid()
    )
  );


-- ────────────────────────────────────────────────────────────
-- CHANNELS
-- ────────────────────────────────────────────────────────────
create policy "channels_select_members"
  on public.channels for select
  to authenticated
  using (is_server_member(server_id));

create policy "channels_insert_owner"
  on public.channels for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.servers s
      where s.id = server_id
        and s.owner_id = auth.uid()
    )
  );

create policy "channels_update_owner"
  on public.channels for update
  to authenticated
  using (
    exists (
      select 1
      from public.servers s
      where s.id = server_id
        and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.servers s
      where s.id = server_id
        and s.owner_id = auth.uid()
    )
  );

create policy "channels_delete_owner"
  on public.channels for delete
  to authenticated
  using (
    exists (
      select 1
      from public.servers s
      where s.id = server_id
        and s.owner_id = auth.uid()
    )
  );


-- ────────────────────────────────────────────────────────────
-- CONVERSATIONS
-- ────────────────────────────────────────────────────────────
create policy "conversations_select_participants"
  on public.conversations for select
  to authenticated
  using (is_conversation_participant(id));

-- direct inserts are blocked; use create_or_get_direct_conversation()
create policy "conversations_insert_none"
  on public.conversations for insert
  to authenticated
  with check (false);


-- ────────────────────────────────────────────────────────────
-- CONVERSATION PARTICIPANTS
-- ────────────────────────────────────────────────────────────
create policy "conversation_participants_select"
  on public.conversation_participants for select
  to authenticated
  using (is_conversation_participant(conversation_id));

-- direct inserts are blocked; use create_or_get_direct_conversation()
create policy "conversation_participants_insert_none"
  on public.conversation_participants for insert
  to authenticated
  with check (false);

create policy "conversation_participants_delete_self"
  on public.conversation_participants for delete
  to authenticated
  using (user_id = auth.uid());


-- ────────────────────────────────────────────────────────────
-- MESSAGES
-- ────────────────────────────────────────────────────────────
create policy "messages_select"
  on public.messages for select
  to authenticated
  using (
    (
      channel_id is not null
      and is_server_member(
        (select c.server_id from public.channels c where c.id = channel_id)
      )
    )
    or
    (
      conversation_id is not null
      and is_conversation_participant(conversation_id)
    )
  );

create policy "messages_insert"
  on public.messages for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and (
      (
        channel_id is not null
        and is_server_member(
          (select c.server_id from public.channels c where c.id = channel_id)
        )
      )
      or
      (
        conversation_id is not null
        and is_conversation_participant(conversation_id)
      )
    )
  );

create policy "messages_update_author"
  on public.messages for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy "messages_delete_author_or_server_owner"
  on public.messages for delete
  to authenticated
  using (
    author_id = auth.uid()
    or (
      channel_id is not null
      and exists (
        select 1
        from public.channels c
        join public.servers s on s.id = c.server_id
        where c.id = channel_id
          and s.owner_id = auth.uid()
      )
    )
  );
