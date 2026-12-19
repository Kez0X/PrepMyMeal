-- ============================================================
-- PrepMyMeal v2 : schéma `repas`, hébergé dans le projet Supabase de Pingo.
--
-- Isolement :
--   * toutes les tables vivent dans le schéma `repas`, qui n'est PAS exposé
--     par l'API et n'est accessible ni à `anon` ni à `authenticated` ;
--   * l'application passe uniquement par les fonctions `public.repas_*`
--     (security definer), qui exigent la clé du foyer ;
--   * aucune table ni fonction de Pingo n'est modifiée.
-- Idempotent : peut être relancé.
-- ============================================================

create schema if not exists repas;
revoke all on schema repas from public, anon, authenticated;

-- Foyer : une seule ligne, l'empreinte SHA-256 de la clé partagée.
create table if not exists repas.household (
  id int primary key default 1 check (id = 1),
  key_hash bytea not null
);

create table if not exists repas.ingredients (
  key text primary key,
  name text not null,
  aisle text not null,
  kcal numeric not null default 0,      -- pour 100 g
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  price_per_kg numeric not null default 0,
  unit_grams numeric,                   -- poids d'une pièce (œuf, oignon...)
  pantry boolean not null default false -- placard : à vérifier, hors coût
);

create table if not exists repas.recipes (
  slug text primary key,
  name text not null,
  season text not null default 'toute',
  minutes int,
  tags text[] not null default '{}',
  steps text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists repas.recipe_ingredients (
  recipe_slug text not null references repas.recipes(slug) on delete cascade,
  ingredient_key text not null references repas.ingredients(key),
  grams numeric not null,               -- pour UNE portion de Luka
  position int not null default 0,
  primary key (recipe_slug, ingredient_key)
);

-- Menu : un plat par jour (0 = lundi ... 6 = dimanche) et par semaine
create table if not exists repas.plan_meals (
  week_start date not null,
  day smallint not null check (day between 0 and 6),
  recipe_slug text not null references repas.recipes(slug) on delete cascade,
  primary key (week_start, day)
);

-- Cases cochées de la liste de courses (clé = clé d'ingrédient)
create table if not exists repas.shopping_checks (
  week_start date not null,
  item_key text not null,
  checked boolean not null default true,
  primary key (week_start, item_key)
);

-- Articles ajoutés à la main
create table if not exists repas.custom_items (
  id uuid primary key default gen_random_uuid(),
  week_start date not null,
  label text not null check (length(label) between 1 and 120),
  checked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table repas.household enable row level security;
alter table repas.ingredients enable row level security;
alter table repas.recipes enable row level security;
alter table repas.recipe_ingredients enable row level security;
alter table repas.plan_meals enable row level security;
alter table repas.shopping_checks enable row level security;
alter table repas.custom_items enable row level security;
revoke all on all tables in schema repas from public, anon, authenticated;

-- ------------------------------------------------------------
-- Vérification de la clé
-- ------------------------------------------------------------
create or replace function repas.check_key(p_key text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_key is null or not exists (
    select 1 from repas.household
    where key_hash = extensions.digest(p_key, 'sha256')
  ) then
    raise exception 'Clé du foyer invalide' using errcode = '28000';
  end if;
end $$;
revoke all on function repas.check_key(text) from public, anon, authenticated;

-- ------------------------------------------------------------
-- API (seules fonctions accessibles depuis l'application)
-- ------------------------------------------------------------

-- Tout l'état utile pour une semaine
create or replace function public.repas_state(p_key text, p_week date)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  return jsonb_build_object(
    'ingredients', (select coalesce(jsonb_agg(to_jsonb(i) order by i.name), '[]') from repas.ingredients i),
    'recipes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'slug', r.slug, 'name', r.name, 'season', r.season, 'minutes', r.minutes,
        'tags', r.tags, 'steps', r.steps,
        'items', (select coalesce(jsonb_agg(jsonb_build_object('key', ri.ingredient_key, 'grams', ri.grams) order by ri.position), '[]')
                  from repas.recipe_ingredients ri where ri.recipe_slug = r.slug)
      ) order by r.name), '[]')
      from repas.recipes r where r.active
    ),
    'plan', (select coalesce(jsonb_agg(jsonb_build_object('day', p.day, 'slug', p.recipe_slug) order by p.day), '[]')
             from repas.plan_meals p where p.week_start = p_week),
    'checks', (select coalesce(jsonb_object_agg(c.item_key, c.checked), '{}')
               from repas.shopping_checks c where c.week_start = p_week),
    'custom', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'label', c.label, 'checked', c.checked) order by c.created_at), '[]')
               from repas.custom_items c where c.week_start = p_week),
    -- plats des 3 semaines précédentes, pour varier les propositions
    'recent', (select coalesce(jsonb_agg(distinct p.recipe_slug), '[]')
               from repas.plan_meals p
               where p.week_start >= p_week - 21 and p.week_start < p_week)
  );
end $$;

-- Remplace le menu d'une semaine (tableau de 7 slugs, null = jour libre)
create or replace function public.repas_set_plan(p_key text, p_week date, p_slugs text[])
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  if coalesce(array_length(p_slugs, 1), 0) > 7 then
    raise exception 'Au plus 7 jours';
  end if;
  delete from repas.plan_meals where week_start = p_week;
  insert into repas.plan_meals (week_start, day, recipe_slug)
  select p_week, (t.ord - 1)::smallint, t.slug
  from unnest(p_slugs) with ordinality as t(slug, ord)
  where t.slug is not null;
end $$;

-- Cocher / décocher un article de la liste générée
create or replace function public.repas_check(p_key text, p_week date, p_item text, p_checked boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  insert into repas.shopping_checks (week_start, item_key, checked)
  values (p_week, p_item, p_checked)
  on conflict (week_start, item_key) do update set checked = excluded.checked;
end $$;

-- Articles ajoutés à la main
create or replace function public.repas_add_item(p_key text, p_week date, p_label text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  perform repas.check_key(p_key);
  insert into repas.custom_items (week_start, label) values (p_week, trim(p_label)) returning id into v_id;
  return v_id;
end $$;

create or replace function public.repas_set_item(p_key text, p_id uuid, p_checked boolean, p_delete boolean default false)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  if p_delete then
    delete from repas.custom_items where id = p_id;
  else
    update repas.custom_items set checked = p_checked where id = p_id;
  end if;
end $$;

-- Droits : uniquement l'exécution des fonctions de l'API, pour anon
revoke all on function public.repas_state(text, date) from public, anon, authenticated;
revoke all on function public.repas_set_plan(text, date, text[]) from public, anon, authenticated;
revoke all on function public.repas_check(text, date, text, boolean) from public, anon, authenticated;
revoke all on function public.repas_add_item(text, date, text) from public, anon, authenticated;
revoke all on function public.repas_set_item(text, uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.repas_state(text, date) to anon, authenticated;
grant execute on function public.repas_set_plan(text, date, text[]) to anon, authenticated;
grant execute on function public.repas_check(text, date, text, boolean) to anon, authenticated;
grant execute on function public.repas_add_item(text, date, text) to anon, authenticated;
grant execute on function public.repas_set_item(text, uuid, boolean, boolean) to anon, authenticated;
