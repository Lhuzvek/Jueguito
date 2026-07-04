create extension if not exists pgcrypto;

create table public.quickplay_queue (
  player_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  enqueued_at timestamptz not null default now()
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  status text not null check (status in ('initializing', 'active', 'resolving', 'finished')),
  state jsonb,
  state_version bigint not null default 0 check (state_version >= 0),
  round_number integer not null default 1 check (round_number >= 1),
  resolving_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.match_players (
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  side text not null check (side in ('playerA', 'playerB')),
  joined_at timestamptz not null default now(),
  primary key (match_id, player_id),
  unique (match_id, side)
);

create index match_players_player_id_idx on public.match_players(player_id, joined_at desc);

create table public.match_selections (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  player_id uuid not null references auth.users(id) on delete cascade,
  side text not null check (side in ('playerA', 'playerB')),
  card_id text not null,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  unique (match_id, round_number, player_id),
  unique (player_id, idempotency_key)
);

create table public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  type text not null,
  state_version bigint not null,
  payload jsonb not null default '{}'::jsonb,
  recipients uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now()
);

create index match_events_match_version_idx on public.match_events(match_id, state_version, created_at);

alter table public.quickplay_queue enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.match_selections enable row level security;
alter table public.match_events enable row level security;

-- No client policies are created for canonical game tables. Route Handlers use the
-- service role after authenticating the guest JWT and return allowlisted views.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.quickplay_queue to service_role;
grant select, insert, update, delete on public.matches to service_role;
grant select, insert, update, delete on public.match_players to service_role;
grant select, insert, update, delete on public.match_selections to service_role;
grant select, insert, update, delete on public.match_events to service_role;

create or replace function public.join_quickplay(p_player_id uuid, p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_match_id uuid;
  opponent record;
  new_match_id uuid;
begin
  if p_nickname is null or char_length(trim(p_nickname)) not between 1 and 24 then
    raise exception 'INVALID_NICKNAME';
  end if;

  perform pg_advisory_xact_lock(hashtext('jueguito:quickplay'));

  select mp.match_id into existing_match_id
  from public.match_players mp
  join public.matches m on m.id = mp.match_id
  where mp.player_id = p_player_id and m.status in ('initializing', 'active', 'resolving')
  order by mp.joined_at desc
  limit 1;

  if existing_match_id is not null then
    return jsonb_build_object('status', 'matched', 'match_id', existing_match_id);
  end if;

  select q.player_id, q.nickname into opponent
  from public.quickplay_queue q
  where q.player_id <> p_player_id
  order by q.enqueued_at
  for update skip locked
  limit 1;

  if opponent.player_id is null then
    insert into public.quickplay_queue(player_id, nickname, enqueued_at)
    values (p_player_id, trim(p_nickname), now())
    on conflict (player_id) do update set nickname = excluded.nickname;
    return jsonb_build_object('status', 'waiting', 'match_id', null);
  end if;

  delete from public.quickplay_queue where player_id in (opponent.player_id, p_player_id);
  insert into public.matches(status) values ('initializing') returning id into new_match_id;
  insert into public.match_players(match_id, player_id, nickname, side)
  values
    (new_match_id, opponent.player_id, opponent.nickname, 'playerA'),
    (new_match_id, p_player_id, trim(p_nickname), 'playerB');

  return jsonb_build_object('status', 'matched', 'match_id', new_match_id);
end;
$$;

create or replace function public.submit_match_selection(
  p_match_id uuid,
  p_player_id uuid,
  p_card_id text,
  p_expected_state_version bigint,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_match public.matches%rowtype;
  player_side text;
  existing_selection public.match_selections%rowtype;
  selection_count integer;
begin
  select * into current_match from public.matches where id = p_match_id for update;
  if current_match.id is null then raise exception 'MATCH_NOT_FOUND'; end if;
  if current_match.status <> 'active' then raise exception 'MATCH_NOT_SELECTABLE'; end if;
  if current_match.state_version <> p_expected_state_version then raise exception 'VERSION_CONFLICT'; end if;

  select side into player_side from public.match_players
  where match_id = p_match_id and player_id = p_player_id;
  if player_side is null then raise exception 'FORBIDDEN'; end if;

  if not exists (
    select 1
    from jsonb_array_elements_text(current_match.state #> array['players', player_side, 'hand']) as card(value)
    where card.value = p_card_id
  ) then
    raise exception 'CARD_NOT_IN_HAND';
  end if;

  select * into existing_selection from public.match_selections
  where match_id = p_match_id and round_number = current_match.round_number and player_id = p_player_id;

  if existing_selection.id is not null then
    if existing_selection.idempotency_key <> p_idempotency_key or existing_selection.card_id <> p_card_id then
      raise exception 'SELECTION_ALREADY_SUBMITTED';
    end if;
  else
    insert into public.match_selections(match_id, round_number, player_id, side, card_id, idempotency_key)
    values (p_match_id, current_match.round_number, p_player_id, player_side, p_card_id, p_idempotency_key);
  end if;

  select count(*) into selection_count from public.match_selections
  where match_id = p_match_id and round_number = current_match.round_number;
  return jsonb_build_object('ready_to_resolve', selection_count = 2);
end;
$$;

create or replace function public.claim_round_resolution(p_match_id uuid, p_expected_state_version bigint)
returns table (
  state jsonb,
  player_a_card_id text,
  player_b_card_id text,
  state_version bigint,
  round_number integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with claimed as (
    update public.matches m
    set status = 'resolving', resolving_at = now(), updated_at = now()
    where m.id = p_match_id
      and m.state_version = p_expected_state_version
      and (m.status = 'active' or (m.status = 'resolving' and m.resolving_at < now() - interval '30 seconds'))
      and (select count(*) from public.match_selections s where s.match_id = m.id and s.round_number = m.round_number) = 2
    returning m.state, m.state_version, m.round_number
  )
  select
    c.state,
    max(s.card_id) filter (where s.side = 'playerA'),
    max(s.card_id) filter (where s.side = 'playerB'),
    c.state_version,
    c.round_number
  from claimed c
  join public.match_selections s on s.match_id = p_match_id and s.round_number = c.round_number
  group by c.state, c.state_version, c.round_number;
end;
$$;

create or replace function public.complete_round_resolution(
  p_match_id uuid,
  p_expected_state_version bigint,
  p_round_number integer,
  p_next_state jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  next_status text;
  next_version bigint := p_expected_state_version + 1;
  recipient_ids uuid[];
begin
  next_status := case when coalesce((p_next_state ->> 'isFinished')::boolean, false) then 'finished' else 'active' end;

  update public.matches
  set state = p_next_state,
      state_version = next_version,
      round_number = (p_next_state ->> 'roundNumber')::integer,
      status = next_status,
      resolving_at = null,
      updated_at = now()
  where id = p_match_id and status = 'resolving' and state_version = p_expected_state_version and round_number = p_round_number;

  if not found then raise exception 'RESOLUTION_CONFLICT'; end if;

  delete from public.match_selections where match_id = p_match_id and round_number = p_round_number;
  select array_agg(player_id) into recipient_ids from public.match_players where match_id = p_match_id;
  insert into public.match_events(match_id, type, state_version, payload, recipients)
  values (
    p_match_id,
    case when next_status = 'finished' then 'match_finished' else 'round_resolved' end,
    next_version,
    jsonb_build_object('roundNumber', p_round_number),
    recipient_ids
  );
end;
$$;

revoke all on function public.join_quickplay(uuid, text) from public, anon, authenticated;
revoke all on function public.submit_match_selection(uuid, uuid, text, bigint, uuid) from public, anon, authenticated;
revoke all on function public.claim_round_resolution(uuid, bigint) from public, anon, authenticated;
revoke all on function public.complete_round_resolution(uuid, bigint, integer, jsonb) from public, anon, authenticated;
grant execute on function public.join_quickplay(uuid, text) to service_role;
grant execute on function public.submit_match_selection(uuid, uuid, text, bigint, uuid) to service_role;
grant execute on function public.claim_round_resolution(uuid, bigint) to service_role;
grant execute on function public.complete_round_resolution(uuid, bigint, integer, jsonb) to service_role;

create or replace function public.broadcast_match_event()
returns trigger
language plpgsql
security definer
set search_path = public, realtime
as $$
declare
  recipient uuid;
begin
  foreach recipient in array new.recipients loop
    perform realtime.send(
      jsonb_build_object('matchId', new.match_id, 'stateVersion', new.state_version),
      new.type,
      'player:' || recipient::text,
      true
    );
  end loop;
  return new;
end;
$$;

create trigger match_event_broadcast
after insert on public.match_events
for each row execute function public.broadcast_match_event();

create policy "players receive their private notifications"
on realtime.messages
for select
to authenticated
using (realtime.topic() = 'player:' || auth.uid()::text);
