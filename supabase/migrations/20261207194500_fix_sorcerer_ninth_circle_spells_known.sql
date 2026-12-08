-- Corrige as magias conhecidas de 9º círculo do Feiticeiro nos níveis 18–20.
-- Fonte: D&D 3.5 SRD, tabela Sorcerer Spells Known.
-- 18º nível: 1; 19º nível: 2; 20º nível: 3.
BEGIN;

UPDATE public.srd_spell_progressions
SET known_by_level = jsonb_set(
  jsonb_set(
    jsonb_set(known_by_level, '{17,9}', '1'::jsonb, false),
    '{18,9}', '2'::jsonb, false
  ),
  '{19,9}', '3'::jsonb, false
)
WHERE class_key = 'sorcerer';

UPDATE public.srd_spell_level_progressions
SET known_spells = CASE class_level
  WHEN 18 THEN 1
  WHEN 19 THEN 2
  WHEN 20 THEN 3
END,
verification_status = 'verified_srd'
WHERE class_id = 'feiticeiro'
  AND spell_level = 9
  AND class_level BETWEEN 18 AND 20
  AND known_spells = -1
  AND source_id = 'dnd35-srd-ogl';

COMMIT;
