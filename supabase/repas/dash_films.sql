-- « Nos films » : reprise des séries partagée entre tous les appareils du foyer (téléphones, tableau de bord, Alfred)
create table if not exists repas.films_vus (
  dir text primary key check (length(dir) between 1 and 400),
  chemin text not null check (length(chemin) between 1 and 600),
  t bigint not null
);
alter table repas.films_vus enable row level security;
revoke all on repas.films_vus from public, anon, authenticated;

create or replace function public.dash_vus_get(p_key text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  return (select coalesce(jsonb_object_agg(v.dir, jsonb_build_object('chemin', v.chemin, 't', v.t)), '{}') from repas.films_vus v);
end $$;

create or replace function public.dash_vus_set(p_key text, p_dir text, p_chemin text, p_t bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  insert into repas.films_vus (dir, chemin, t) values (p_dir, p_chemin, p_t)
  on conflict (dir) do update set chemin = excluded.chemin, t = excluded.t where repas.films_vus.t <= excluded.t;
end $$;

revoke all on function public.dash_vus_get(text) from public;
revoke all on function public.dash_vus_set(text, text, text, bigint) from public;
grant execute on function public.dash_vus_get(text) to anon, authenticated;
grant execute on function public.dash_vus_set(text, text, text, bigint) to anon, authenticated;
select 'ok' as dash_films;
