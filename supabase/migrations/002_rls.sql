-- ============================================================
-- PrepMyMeal - Row Level Security (idempotent, re-exécutable)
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

CREATE OR REPLACE FUNCTION get_user_couple_id()
RETURNS UUID AS $$
  SELECT couple_id FROM couple_members WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- PROFILES
-- ============================================================
DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (
    id = auth.uid() OR
    id IN (
      SELECT user_id FROM couple_members
      WHERE couple_id = get_user_couple_id()
    )
  );

DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- INSERT pour le trigger handle_new_user (SECURITY DEFINER)
DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (true);

-- ============================================================
-- COUPLES
-- ============================================================
DROP POLICY IF EXISTS "couples_select" ON couples;
CREATE POLICY "couples_select" ON couples
  FOR SELECT USING (id = get_user_couple_id());

DROP POLICY IF EXISTS "couples_insert" ON couples;
CREATE POLICY "couples_insert" ON couples
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================
-- COUPLE_MEMBERS
-- ============================================================
DROP POLICY IF EXISTS "couple_members_select" ON couple_members;
CREATE POLICY "couple_members_select" ON couple_members
  FOR SELECT USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "couple_members_insert" ON couple_members;
CREATE POLICY "couple_members_insert" ON couple_members
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- ============================================================
-- MEALS
-- ============================================================
DROP POLICY IF EXISTS "meals_select" ON meals;
CREATE POLICY "meals_select" ON meals
  FOR SELECT USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "meals_insert" ON meals;
CREATE POLICY "meals_insert" ON meals
  FOR INSERT WITH CHECK (
    couple_id = get_user_couple_id() AND
    created_by = auth.uid()
  );

DROP POLICY IF EXISTS "meals_update" ON meals;
CREATE POLICY "meals_update" ON meals
  FOR UPDATE USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "meals_delete" ON meals;
CREATE POLICY "meals_delete" ON meals
  FOR DELETE USING (
    couple_id = get_user_couple_id() AND
    created_by = auth.uid()
  );

-- ============================================================
-- INGREDIENTS
-- ============================================================
DROP POLICY IF EXISTS "ingredients_select" ON ingredients;
CREATE POLICY "ingredients_select" ON ingredients
  FOR SELECT USING (
    meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id())
  );

DROP POLICY IF EXISTS "ingredients_insert" ON ingredients;
CREATE POLICY "ingredients_insert" ON ingredients
  FOR INSERT WITH CHECK (
    meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id())
  );

DROP POLICY IF EXISTS "ingredients_update" ON ingredients;
CREATE POLICY "ingredients_update" ON ingredients
  FOR UPDATE USING (
    meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id())
  );

DROP POLICY IF EXISTS "ingredients_delete" ON ingredients;
CREATE POLICY "ingredients_delete" ON ingredients
  FOR DELETE USING (
    meal_id IN (SELECT id FROM meals WHERE couple_id = get_user_couple_id())
  );

-- ============================================================
-- ACTIVITIES
-- ============================================================
DROP POLICY IF EXISTS "activities_select" ON activities;
CREATE POLICY "activities_select" ON activities
  FOR SELECT USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "activities_insert" ON activities;
CREATE POLICY "activities_insert" ON activities
  FOR INSERT WITH CHECK (
    couple_id = get_user_couple_id() AND
    created_by = auth.uid()
  );

DROP POLICY IF EXISTS "activities_update" ON activities;
CREATE POLICY "activities_update" ON activities
  FOR UPDATE USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "activities_delete" ON activities;
CREATE POLICY "activities_delete" ON activities
  FOR DELETE USING (
    couple_id = get_user_couple_id() AND
    created_by = auth.uid()
  );

-- ============================================================
-- CALENDAR_EVENTS
-- ============================================================
DROP POLICY IF EXISTS "calendar_events_select" ON calendar_events;
CREATE POLICY "calendar_events_select" ON calendar_events
  FOR SELECT USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "calendar_events_insert" ON calendar_events;
CREATE POLICY "calendar_events_insert" ON calendar_events
  FOR INSERT WITH CHECK (
    couple_id = get_user_couple_id() AND
    created_by = auth.uid()
  );

DROP POLICY IF EXISTS "calendar_events_update" ON calendar_events;
CREATE POLICY "calendar_events_update" ON calendar_events
  FOR UPDATE USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "calendar_events_delete" ON calendar_events;
CREATE POLICY "calendar_events_delete" ON calendar_events
  FOR DELETE USING (couple_id = get_user_couple_id());

-- ============================================================
-- DAILY_API_PROPOSALS
-- ============================================================
DROP POLICY IF EXISTS "daily_proposals_select" ON daily_api_proposals;
CREATE POLICY "daily_proposals_select" ON daily_api_proposals
  FOR SELECT USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "daily_proposals_insert" ON daily_api_proposals;
CREATE POLICY "daily_proposals_insert" ON daily_api_proposals
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id());

-- ============================================================
-- SHOPPING_LIST_ITEMS
-- ============================================================
DROP POLICY IF EXISTS "shopping_list_select" ON shopping_list_items;
CREATE POLICY "shopping_list_select" ON shopping_list_items
  FOR SELECT USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "shopping_list_insert" ON shopping_list_items;
CREATE POLICY "shopping_list_insert" ON shopping_list_items
  FOR INSERT WITH CHECK (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "shopping_list_update" ON shopping_list_items;
CREATE POLICY "shopping_list_update" ON shopping_list_items
  FOR UPDATE USING (couple_id = get_user_couple_id());

DROP POLICY IF EXISTS "shopping_list_delete" ON shopping_list_items;
CREATE POLICY "shopping_list_delete" ON shopping_list_items
  FOR DELETE USING (couple_id = get_user_couple_id());
