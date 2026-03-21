-- ============================================================
-- PrepMyMeal - Storage Policies (idempotent, re-exécutable)
-- ============================================================

-- AVATARS
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "avatars_select" ON storage.objects;
CREATE POLICY "avatars_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_insert" ON storage.objects;
CREATE POLICY "avatars_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "avatars_update" ON storage.objects;
CREATE POLICY "avatars_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "avatars_delete" ON storage.objects;
CREATE POLICY "avatars_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- MEAL IMAGES
INSERT INTO storage.buckets (id, name, public) VALUES ('meal-images', 'meal-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "meal_images_select" ON storage.objects;
CREATE POLICY "meal_images_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'meal-images');

DROP POLICY IF EXISTS "meal_images_insert" ON storage.objects;
CREATE POLICY "meal_images_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'meal-images' AND auth.uid() IS NOT NULL
  );

DROP POLICY IF EXISTS "meal_images_delete" ON storage.objects;
CREATE POLICY "meal_images_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'meal-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ACTIVITY IMAGES
INSERT INTO storage.buckets (id, name, public) VALUES ('activity-images', 'activity-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "activity_images_select" ON storage.objects;
CREATE POLICY "activity_images_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'activity-images');

DROP POLICY IF EXISTS "activity_images_insert" ON storage.objects;
CREATE POLICY "activity_images_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'activity-images' AND auth.uid() IS NOT NULL
  );

DROP POLICY IF EXISTS "activity_images_delete" ON storage.objects;
CREATE POLICY "activity_images_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'activity-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
