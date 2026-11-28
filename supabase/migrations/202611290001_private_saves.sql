create table public.game_saves (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=524288),
 revision integer not null default 1 check (revision>0),
 updated_at timestamptz not null default now()
);
alter table public.game_saves enable row level security;
revoke all on public.game_saves from anon, authenticated;
grant select, delete on public.game_saves to authenticated;
create policy own_save_read on public.game_saves for select to authenticated using ((select auth.uid())=user_id);
create policy own_save_delete on public.game_saves for delete to authenticated using ((select auth.uid())=user_id);

create function public.save_game(p_payload jsonb,p_expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare owner_id uuid := auth.uid(); next_rev integer;
begin
 if owner_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>524288
 or p_payload->>'version' is distinct from '2' or jsonb_typeof(p_payload->'profile') is distinct from 'object'
 or p_expected_revision is null or p_expected_revision<0 then
 raise exception 'Invalid save' using errcode='22023'; end if;
 if p_expected_revision=0 then
  insert into public.game_saves(user_id,payload,revision) values(owner_id,p_payload,1)
  on conflict(user_id) do nothing returning revision into next_rev;
 else
  update public.game_saves set payload=p_payload,revision=revision+1,updated_at=now()
   where user_id=owner_id and revision=p_expected_revision returning revision into next_rev;
 end if;
 if next_rev is null then raise exception 'Save conflict: reload the newer save' using errcode='40001'; end if;
 return next_rev;
end $$;
revoke all on function public.save_game(jsonb,integer) from public,anon;
grant execute on function public.save_game(jsonb,integer) to authenticated;

create function public.delete_game_account() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 delete from auth.users where id=auth.uid();
end $$;
revoke all on function public.delete_game_account() from public,anon;
grant execute on function public.delete_game_account() to authenticated;
