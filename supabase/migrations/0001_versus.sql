create table public.versus (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 3 and 120),
  created_at timestamptz not null default now()
);

create table public.options (
  id uuid primary key default gen_random_uuid(),
  versus_id uuid not null references public.versus on delete cascade,
  label text not null check (char_length(label) between 1 and 40),
  rating numeric not null default 1000,
  wins int not null default 0,
  ordinal int not null
);
create index options_versus_idx on public.options (versus_id);

create table public.votes (
  id bigint generated always as identity primary key,
  versus_id uuid not null references public.versus on delete cascade,
  voter uuid not null,
  winner_id uuid not null references public.options on delete cascade,
  loser_id uuid not null references public.options on delete cascade,
  created_at timestamptz not null default now(),
  check (winner_id <> loser_id)
);
create unique index votes_one_per_pair on public.votes
  (voter, versus_id, least(winner_id, loser_id), greatest(winner_id, loser_id));
create index votes_versus_idx on public.votes (versus_id);
create index votes_winner_idx on public.votes (winner_id);
create index votes_loser_idx on public.votes (loser_id);

alter table public.versus enable row level security;
alter table public.options enable row level security;
alter table public.votes enable row level security;

revoke all on public.versus, public.options, public.votes from anon, authenticated;
grant select on public.versus, public.options to anon, authenticated;
grant select on public.votes to authenticated;

create policy "lectura publica" on public.versus for select to anon, authenticated using (true);
create policy "lectura publica" on public.options for select to anon, authenticated using (true);
create policy "mis votos" on public.votes for select to authenticated using (voter = (select auth.uid()));

create function public.create_versus(p_question text, p_options text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_question text := btrim(coalesce(p_question, ''));
  v_labels text[];
begin
  if auth.uid() is null then raise exception 'sin sesion'; end if;
  select array_agg(btrim(coalesce(o, '')) order by n) into v_labels
    from unnest(p_options) with ordinality as t(o, n);
  if char_length(v_question) not between 3 and 120 then
    raise exception 'la pregunta debe tener de 3 a 120 caracteres';
  end if;
  if coalesce(cardinality(v_labels), 0) not between 2 and 8 then
    raise exception 'debe haber de 2 a 8 opciones';
  end if;
  if exists (select 1 from unnest(v_labels) l where char_length(l) not between 1 and 40) then
    raise exception 'cada opcion debe tener de 1 a 40 caracteres';
  end if;
  if (select count(distinct lower(l)) from unnest(v_labels) l) <> cardinality(v_labels) then
    raise exception 'hay opciones repetidas';
  end if;
  insert into public.versus (question) values (v_question) returning id into v_id;
  insert into public.options (versus_id, label, ordinal)
    select v_id, l, n from unnest(v_labels) with ordinality as t(l, n);
  return v_id;
end $$;

create function public.cast_vote(p_winner uuid, p_loser uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w public.options;
  l public.options;
  delta numeric;
begin
  if auth.uid() is null then raise exception 'sin sesion'; end if;
  if p_winner is null or p_loser is null or p_winner = p_loser then
    raise exception 'duelo invalido';
  end if;
  -- bloqueo en orden de id para evitar deadlocks entre votos simultaneos
  perform 1 from public.options where id in (p_winner, p_loser) order by id for update;
  select * into w from public.options where id = p_winner;
  select * into l from public.options where id = p_loser;
  if w.id is null or l.id is null or w.versus_id <> l.versus_id then
    raise exception 'duelo invalido';
  end if;
  insert into public.votes (versus_id, voter, winner_id, loser_id)
    values (w.versus_id, auth.uid(), w.id, l.id);
  delta := 32 * (1 - 1 / (1 + power(10::numeric, (l.rating - w.rating) / 400)));
  update public.options set rating = rating + delta, wins = wins + 1 where id = w.id;
  update public.options set rating = rating - delta where id = l.id;
end $$;

revoke execute on function public.create_versus(text, text[]), public.cast_vote(uuid, uuid) from public, anon;
grant execute on function public.create_versus(text, text[]), public.cast_vote(uuid, uuid) to authenticated;

alter publication supabase_realtime add table public.options;
