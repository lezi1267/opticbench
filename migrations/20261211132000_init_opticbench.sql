-- OpticBench initial schema: optical designs, version snapshots, guided lab progress, and safe public fork counter RPC.
-- Follows AWS Amplify Gen 3 PostgreSQL & RLS security rules strictly:
--   * All application tables live in public schema
--   * owner_id is text referencing auth."user"(id) on delete cascade
--   * Explicit ENABLE ROW LEVEL SECURITY, per-operation policies wrapping (select auth.uid()), and explicit GRANTs

create table public.optical_designs (
  id              uuid primary key default gen_random_uuid(),
  owner_id        text not null default auth.uid() references auth."user"(id) on delete cascade,
  author_name     text not null default 'Anonymous Builder',
  slug            text not null unique,
  title           text not null,
  description     text not null default '',
  category        text not null default 'custom',
  prescription    jsonb not null,
  metrics         jsonb not null default '{}'::jsonb,
  is_public       boolean not null default false,
  forked_from_id  uuid references public.optical_designs(id) on delete set null,
  fork_count      integer not null default 0 check (fork_count >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index optical_designs_owner_idx on public.optical_designs (owner_id);
create index optical_designs_public_idx on public.optical_designs (is_public, updated_at desc);

alter table public.optical_designs enable row level security;

create policy "optical_designs_select_public_or_own"
  on public.optical_designs for select
  to anon, authenticated
  using (is_public = true or owner_id = (select auth.uid()));

create policy "optical_designs_insert_own"
  on public.optical_designs for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "optical_designs_update_own"
  on public.optical_designs for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "optical_designs_delete_own"
  on public.optical_designs for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

grant select on public.optical_designs to anon, authenticated;
grant insert, update, delete on public.optical_designs to authenticated;

-- Version snapshots for before/after ray overlay comparison
create table public.design_snapshots (
  id              bigint generated always as identity primary key,
  design_id       uuid not null references public.optical_designs(id) on delete cascade,
  owner_id        text not null default auth.uid() references auth."user"(id) on delete cascade,
  label           text not null,
  prescription    jsonb not null,
  metrics         jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index design_snapshots_owner_idx on public.design_snapshots (owner_id);
create index design_snapshots_design_idx on public.design_snapshots (design_id, created_at desc);

alter table public.design_snapshots enable row level security;

create policy "design_snapshots_select_own"
  on public.design_snapshots for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "design_snapshots_insert_own"
  on public.design_snapshots for insert
  to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.optical_designs d
      where d.id = design_id and d.owner_id = (select auth.uid())
    )
  );

create policy "design_snapshots_delete_own"
  on public.design_snapshots for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

grant select, insert, delete on public.design_snapshots to authenticated;

-- Guided Optical Lab Challenge progress (owner-private)
create table public.challenge_progress (
  id                bigint generated always as identity primary key,
  owner_id          text not null default auth.uid() references auth."user"(id) on delete cascade,
  challenge_id      text not null,
  completed         boolean not null default false,
  best_rms_um       double precision,
  best_lca_mm       double precision,
  best_prescription jsonb,
  completed_at      timestamptz,
  updated_at        timestamptz not null default now(),
  unique (owner_id, challenge_id)
);

create index challenge_progress_owner_idx on public.challenge_progress (owner_id);

alter table public.challenge_progress enable row level security;

create policy "challenge_progress_select_own"
  on public.challenge_progress for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "challenge_progress_insert_own"
  on public.challenge_progress for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "challenge_progress_update_own"
  on public.challenge_progress for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "challenge_progress_delete_own"
  on public.challenge_progress for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.challenge_progress to authenticated;

-- Safe RPC to increment fork_count on a public design when remixed by another signed-in user
create function public.increment_fork_count(target_design_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  update public.optical_designs
  set fork_count = fork_count + 1
  where id = target_design_id and is_public = true
  returning fork_count into next_count;

  return coalesce(next_count, 0);
end;
$$;

revoke execute on function public.increment_fork_count(uuid) from public, anon;
grant execute on function public.increment_fork_count(uuid) to authenticated;
