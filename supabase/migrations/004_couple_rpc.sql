-- ============================================================
-- PrepMyMeal - Fonctions RPC pour la gestion du couple
-- À exécuter dans le SQL Editor Supabase
-- ============================================================

-- Créer un couple ET y ajouter l'utilisateur en une transaction
CREATE OR REPLACE FUNCTION create_couple(p_invite_code TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_couple_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  -- Insérer le couple
  INSERT INTO couples (invite_code)
  VALUES (p_invite_code)
  RETURNING id INTO new_couple_id;

  -- Ajouter l'utilisateur comme membre
  INSERT INTO couple_members (couple_id, user_id)
  VALUES (new_couple_id, auth.uid());

  RETURN json_build_object(
    'couple_id', new_couple_id,
    'invite_code', p_invite_code
  );
END;
$$;

-- Rejoindre un couple via code d'invitation
CREATE OR REPLACE FUNCTION join_couple(p_invite_code TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  found_couple_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  -- Trouver le couple par code
  SELECT id INTO found_couple_id
  FROM couples
  WHERE invite_code = upper(trim(p_invite_code));

  IF found_couple_id IS NULL THEN
    RAISE EXCEPTION 'Code invalide ou introuvable';
  END IF;

  -- Vérifier que l'utilisateur n'est pas déjà dans ce couple
  IF EXISTS (SELECT 1 FROM couple_members WHERE couple_id = found_couple_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Tu es déjà membre de ce couple';
  END IF;

  -- Ajouter l'utilisateur (le trigger check_couple_member_limit bloquera si > 2)
  INSERT INTO couple_members (couple_id, user_id)
  VALUES (found_couple_id, auth.uid());

  RETURN json_build_object('couple_id', found_couple_id);
END;
$$;
