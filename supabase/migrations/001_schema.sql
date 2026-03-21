-- ============================================================
-- PrepMyMeal - Schéma principal (idempotent, re-exécutable)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PROFILS
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  name_from_email TEXT;
BEGIN
  name_from_email := split_part(NEW.email, '@', 1);
  name_from_email := initcap(split_part(name_from_email, '.', 1));

  INSERT INTO profiles (id, email, display_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', name_from_email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- COUPLES
-- ============================================================
CREATE TABLE IF NOT EXISTS couples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS couple_members (
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (couple_id, user_id)
);

CREATE OR REPLACE FUNCTION check_couple_member_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM couple_members WHERE couple_id = NEW.couple_id) >= 2 THEN
    RAISE EXCEPTION 'Ce couple a déjà 2 membres';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS enforce_couple_limit ON couple_members;
CREATE TRIGGER enforce_couple_limit
  BEFORE INSERT ON couple_members
  FOR EACH ROW EXECUTE FUNCTION check_couple_member_limit();

-- ============================================================
-- REPAS
-- ============================================================
CREATE TABLE IF NOT EXISTS meals (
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

CREATE INDEX IF NOT EXISTS meals_couple_id_idx ON meals(couple_id);
CREATE INDEX IF NOT EXISTS meals_created_by_idx ON meals(created_by);

-- ============================================================
-- INGRÉDIENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  order_index INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ingredients_meal_id_idx ON ingredients(meal_id);

-- ============================================================
-- ACTIVITÉS
-- ============================================================
CREATE TABLE IF NOT EXISTS activities (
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

CREATE INDEX IF NOT EXISTS activities_couple_id_idx ON activities(couple_id);
CREATE INDEX IF NOT EXISTS activities_created_by_idx ON activities(created_by);

-- ============================================================
-- ÉVÉNEMENTS CALENDRIER
-- ============================================================
CREATE TABLE IF NOT EXISTS calendar_events (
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

CREATE INDEX IF NOT EXISTS calendar_events_couple_date_idx ON calendar_events(couple_id, event_date);

-- ============================================================
-- PROPOSITIONS API QUOTIDIENNES
-- ============================================================
CREATE TABLE IF NOT EXISTS daily_api_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  proposed_date DATE NOT NULL,
  UNIQUE(couple_id, proposed_date, meal_id)
);

CREATE INDEX IF NOT EXISTS daily_proposals_couple_date_idx ON daily_api_proposals(couple_id, proposed_date);

-- ============================================================
-- LISTE DE COURSES
-- ============================================================
CREATE TABLE IF NOT EXISTS shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  ingredient_name TEXT NOT NULL,
  quantity_text TEXT,
  is_checked BOOLEAN DEFAULT FALSE,
  week_start DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS shopping_list_couple_week_idx ON shopping_list_items(couple_id, week_start);
