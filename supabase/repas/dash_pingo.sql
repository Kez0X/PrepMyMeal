-- ============================================================
-- Tableau de bord : séances Pingo de la semaine (lecture seule)
-- Protégé par la clé du foyer (repas.check_key). Ne modifie aucune table de Pingo.
-- ============================================================

create table if not exists repas.settings (
  key text primary key,
  value text not null
);
alter table repas.settings enable row level security;
revoke all on repas.settings from public, anon, authenticated;

-- Compte Pingo affiché : celui qui a le plus de séances (Luka)
insert into repas.settings (key, value)
select 'pingo_user', w.user_id::text
from public.workouts w
where w.deleted_at is null
group by w.user_id
order by count(*) desc
limit 1
on conflict (key) do update set value = excluded.value;

create or replace function public.dash_pingo(p_key text, p_week date)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid;
  v_enr record;
begin
  perform repas.check_key(p_key);
  select value::uuid into v_user from repas.settings where key = 'pingo_user';
  if v_user is null then
    return jsonb_build_object('done', '[]'::jsonb, 'next', null, 'weeks', '[]'::jsonb);
  end if;

  select e.current_position, p.id as program_id, p.name, p.sessions_per_week
    into v_enr
  from public.program_enrollments e
  join public.programs p on p.id = e.program_id
  where e.user_id = v_user and e.status = 'active'
  order by e.started_on desc
  limit 1;

  return jsonb_build_object(
    -- séances terminées de la semaine
    'done', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', w.training_day,
        'title', coalesce(w.title, 'Séance'),
        'minutes', round(coalesce(w.active_seconds, extract(epoch from (w.ended_at - w.started_at)))::numeric / 60),
        'volume', (select round(coalesce(sum(s.volume_kg), 0)) from public.workout_sets s
                   where s.workout_id = w.id and s.deleted_at is null),
        'sets', (select count(*) from public.workout_sets s
                 where s.workout_id = w.id and s.deleted_at is null)
      ) order by w.training_day), '[]'::jsonb)
      from public.workouts w
      where w.user_id = v_user and w.deleted_at is null and w.status = 'completed'
        and w.training_day between p_week and p_week + 6
    ),
    -- programme en cours et prochaine séance
    'program', case when v_enr.program_id is null then null else jsonb_build_object(
      'name', v_enr.name,
      'per_week', v_enr.sessions_per_week,
      'next', (select jsonb_build_object('name', ps.name, 'minutes', ps.estimated_minutes)
               from public.program_sessions ps
               where ps.program_id = v_enr.program_id
               order by (ps.position < v_enr.current_position), ps.position
               limit 1)
    ) end,
    -- nombre de séances des 6 dernières semaines (tendance)
    'weeks', (
      select coalesce(jsonb_agg(jsonb_build_object('week', g.wk, 'count', (
        select count(*) from public.workouts w
        where w.user_id = v_user and w.deleted_at is null and w.status = 'completed'
          and w.training_day between g.wk and g.wk + 6)) order by g.wk), '[]'::jsonb)
      from (select (p_week - (7 * i))::date as wk from generate_series(5, 0, -1) i) g
    )
  );
end $$;

revoke all on function public.dash_pingo(text, date) from public, anon, authenticated;
grant execute on function public.dash_pingo(text, date) to anon, authenticated;

select (select value from repas.settings where key = 'pingo_user') is not null as compte_pingo_trouve;
