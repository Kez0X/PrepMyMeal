-- ============================================================
-- PrepMyMeal - Script complet (reset + setup)
-- À exécuter en UNE SEULE FOIS dans le SQL Editor Supabase
-- ============================================================

-- ============================================================
-- 1. NETTOYAGE COMPLET
-- ============================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS enforce_couple_limit ON couple_members;

DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS update_updated_at() CASCADE;
DROP FUNCTION IF EXISTS check_couple_member_limit() CASCADE;
DROP FUNCTION IF EXISTS get_user_couple_id() CASCADE;

DROP TABLE IF EXISTS shopping_list_items CASCADE;
DROP TABLE IF EXISTS daily_api_proposals CASCADE;
DROP TABLE IF EXISTS calendar_events CASCADE;
DROP TABLE IF EXISTS ingredients CASCADE;
DROP TABLE IF EXISTS activities CASCADE;
DROP TABLE IF EXISTS meals CASCADE;
DROP TABLE IF EXISTS couple_members CASCADE;
DROP TABLE IF EXISTS couples CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- ============================================================
-- 2. EXTENSION
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 3. TABLES
-- ============================================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE couples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE couple_members (
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (couple_id, user_id)
);

CREATE TABLE meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id),
  is_api_proposal BOOLEAN DEFAULT FALSE,
  api_meal_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  recipe TEXT,
  image_url TEXT,
  external_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  order_index INTEGER DEFAULT 0
);

CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id),
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  external_url TEXT,
  budget_min NUMERIC(10,2),
  budget_max NUMERIC(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id),
  event_date DATE NOT NULL,
  meal_time TEXT CHECK (meal_time IN ('lunch', 'dinner')),
  meal_id UUID REFERENCES meals(id) ON DELETE CASCADE,
  activity_id UUID REFERENCES activities(id) ON DELETE CASCADE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT event_has_one_item CHECK (
    (meal_id IS NOT NULL AND activity_id IS NULL) OR
    (meal_id IS NULL AND activity_id IS NOT NULL)
  ),
  CONSTRAINT meal_time_for_meals CHECK (
    (meal_id IS NOT NULL AND meal_time IS NOT NULL) OR
    (activity_id IS NOT NULL AND meal_time IS NULL)
  )
);

CREATE TABLE daily_api_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  proposed_date DATE NOT NULL,
  UNIQUE(couple_id, proposed_date, meal_id)
);

CREATE TABLE shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  ingredient_name TEXT NOT NULL,
  quantity_text TEXT,
  is_checked BOOLEAN DEFAULT FALSE,
  week_start DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX meals_couple_id_idx ON meals(couple_id);
CREATE INDEX meals_created_by_idx ON meals(created_by);
CREATE INDEX ingredients_meal_id_idx ON ingredients(meal_id);
CREATE INDEX activities_couple_id_idx ON activities(couple_id);
CREATE INDEX activities_created_by_idx ON activities(created_by);
CREATE INDEX calendar_events_couple_date_idx ON calendar_events(couple_id, event_date);
CREATE INDEX daily_proposals_couple_date_idx ON daily_api_proposals(couple_id, proposed_date);
CREATE INDEX shopping_list_couple_week_idx ON shopping_list_items(couple_id, week_start);

-- ============================================================
-- 4. FONCTIONS & TRIGGERS
-- ============================================================

-- Trigger: créer le profil à l'inscription Google
-- IMPORTANT: security definer + search_path vide pour bypasser RLS
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  name_part TEXT;
BEGIN
  name_part := COALESCE(
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'full_name',
    initcap(split_part(split_part(NEW.email, '@', 1), '.', 1)),
    'Utilisateur'
  );

  INSERT INTO public.profiles (id, email, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    name_part,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger: updated_at auto
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Trigger: max 2 membres par couple
CREATE OR REPLACE FUNCTION check_couple_member_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM couple_members WHERE couple_id = NEW.couple_id) >= 2 THEN
    RAISE EXCEPTION 'Ce couple a déjà 2 membres';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_couple_limit
  BEFORE INSERT ON couple_members
  FOR EACH ROW EXECUTE FUNCTION check_couple_member_limit();

-- ============================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE couple_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_api_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_list_items ENABLE ROW LEVEL SECURITY;

-- Fonction helper
CREATE OR REPLACE FUNCTION get_user_couple_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT couple_id FROM couple_members WHERE user_id = auth.uid() LIMIT 1;
$$;

-- PROFILES
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (
    id = auth.uid() OR
    id IN (SELECT user_id FROM couple_members WHERE couple_id = get_user_couple_id())
  );

-- Le trigger SECURITY DEFINER bypasse RLS, mais on ajoute quand même
-- une policy INSERT pour les cas directs
CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- COUPLES
CREATE POLICY "couples_select" ON couples
  FOR SELECT USING (id = get_user_couple_id());

CREATE POLICY "couples_insert" ON couples
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- COUPLE_MEMBERS
CREATE POLICY "couple_members_select" ON couple_members
  FOR SELECT USING (couple_id = get_user_couple_id() OR user_id = auth.uid());

CREATE POLICY "couple_members_insert" ON couple_members
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- MEALS
CREATE POLICY "meals_select" ON meals
  FOR SELECT USING (couple_id = get_user_couple_id());

CREATE POLICY "meals_insert" ON meals
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id() AND created_by = auth.uid());

CREATE POLICY "meals_update" ON meals
  FOR UPDATE USING (couple_id = get_user_couple_id());

CREATE POLICY "meals_delete" ON meals
  FOR DELETE USING (couple_id = get_user_couple_id() AND created_by = auth.uid());

-- INGREDIENTS
CREATE POLICY "ingredients_select" ON ingredients
  FOR SELECT USING (meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id()));

CREATE POLICY "ingredients_insert" ON ingredients
  FOR INSERT WITH CHECK (meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id()));

CREATE POLICY "ingredients_update" ON ingredients
  FOR UPDATE USING (meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id()));

CREATE POLICY "ingredients_delete" ON ingredients
  FOR DELETE USING (meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id()));

-- ACTIVITIES
CREATE POLICY "activities_select" ON activities
  FOR SELECT USING (couple_id = get_user_couple_id());

CREATE POLICY "activities_insert" ON activities
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id() AND created_by = auth.uid());

CREATE POLICY "activities_update" ON activities
  FOR UPDATE USING (couple_id = get_user_couple_id());

CREATE POLICY "activities_delete" ON activities
  FOR DELETE USING (couple_id = get_user_couple_id() AND created_by = auth.uid());

-- CALENDAR_EVENTS
CREATE POLICY "calendar_events_select" ON calendar_events
  FOR SELECT USING (couple_id = get_user_couple_id());

CREATE POLICY "calendar_events_insert" ON calendar_events
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id() AND created_by = auth.uid());

CREATE POLICY "calendar_events_update" ON calendar_events
  FOR UPDATE USING (couple_id = get_user_couple_id());

CREATE POLICY "calendar_events_delete" ON calendar_events
  FOR DELETE USING (couple_id = get_user_couple_id());

-- DAILY_API_PROPOSALS
CREATE POLICY "daily_proposals_select" ON daily_api_proposals
  FOR SELECT USING (couple_id = get_user_couple_id());

CREATE POLICY "daily_proposals_insert" ON daily_api_proposals
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id());

-- SHOPPING_LIST_ITEMS
CREATE POLICY "shopping_list_select" ON shopping_list_items
  FOR SELECT USING (couple_id = get_user_couple_id());

CREATE POLICY "shopping_list_insert" ON shopping_list_items
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id());

CREATE POLICY "shopping_list_update" ON shopping_list_items
  FOR UPDATE USING (couple_id = get_user_couple_id());

CREATE POLICY "shopping_list_delete" ON shopping_list_items
  FOR DELETE USING (couple_id = get_user_couple_id());

-- ============================================================
-- 6. STORAGE BUCKETS
-- ============================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('meal-images', 'meal-images', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('activity-images', 'activity-images', true) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "avatars_select" ON storage.objects;
DROP POLICY IF EXISTS "avatars_insert" ON storage.objects;
DROP POLICY IF EXISTS "avatars_update" ON storage.objects;
DROP POLICY IF EXISTS "avatars_delete" ON storage.objects;
DROP POLICY IF EXISTS "meal_images_select" ON storage.objects;
DROP POLICY IF EXISTS "meal_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "meal_images_delete" ON storage.objects;
DROP POLICY IF EXISTS "activity_images_select" ON storage.objects;
DROP POLICY IF EXISTS "activity_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "activity_images_delete" ON storage.objects;

CREATE POLICY "avatars_select" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "avatars_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "avatars_update" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "avatars_delete" ON storage.objects FOR DELETE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "meal_images_select" ON storage.objects FOR SELECT USING (bucket_id = 'meal-images');
CREATE POLICY "meal_images_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'meal-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "meal_images_delete" ON storage.objects FOR DELETE USING (bucket_id = 'meal-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "activity_images_select" ON storage.objects FOR SELECT USING (bucket_id = 'activity-images');
CREATE POLICY "activity_images_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'activity-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "activity_images_delete" ON storage.objects FOR DELETE USING (bucket_id = 'activity-images' AND auth.uid()::text = (storage.foldername(name))[1]);
