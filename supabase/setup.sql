begin;
create schema if not exists effata;
revoke all on schema effata from public, anon, authenticated;
create table if not exists effata.equipe (uid uuid primary key references auth.users(id) on delete cascade);
create table if not exists effata.inscriptions (
 id uuid primary key default gen_random_uuid(),
 nom text not null check(length(nom) between 1 and 80),
 prenom text not null check(length(prenom) between 1 and 80),
 tel text not null check(tel ~ '^\+[1-9][0-9]{7,14}$'),
 inscrit timestamptz not null default now(),
 entree timestamptz
);
create unique index if not exists personne on effata.inscriptions(lower(nom),lower(prenom),tel);
alter table effata.equipe enable row level security;
alter table effata.inscriptions enable row level security;
create or replace function public.inscrire(n text,p text,t text) returns uuid
language sql security definer set search_path='' as $$
 insert into effata.inscriptions(nom,prenom,tel)
 values(trim(regexp_replace(n,'[[:space:]]+',' ','g')),trim(regexp_replace(p,'[[:space:]]+',' ','g')),t) returning id;
$$;
create or replace function public.participants() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from effata.equipe where uid=auth.uid()) then raise insufficient_privilege; end if;
 return (select coalesce(jsonb_agg(i order by inscrit desc),'[]') from effata.inscriptions i);
end $$;
create or replace function public.pointer(code uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r effata.inscriptions; deja boolean;
begin
 if not exists(select from effata.equipe where uid=auth.uid()) then raise insufficient_privilege; end if;
 select * into r from effata.inscriptions where id=code for update;
 if not found then return null; end if;
 deja:=r.entree is not null;
 if not deja then update effata.inscriptions set entree=clock_timestamp() where id=code returning * into r; end if;
 return to_jsonb(r)||jsonb_build_object('deja',deja);
end $$;
revoke all on function public.inscrire(text,text,text), public.participants(), public.pointer(uuid) from public,anon,authenticated;
grant execute on function public.inscrire(text,text,text) to anon,authenticated;
grant execute on function public.participants(),public.pointer(uuid) to authenticated;
commit;
