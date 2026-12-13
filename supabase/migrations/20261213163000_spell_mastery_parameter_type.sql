-- Expõe ao front-end o parâmetro de escolha das magias da Maestria em Magia.
UPDATE public.srd_feats
SET requisitos = jsonb_set(
  COALESCE(requisitos,'{}'::jsonb),
  '{parameter_type}',
  to_jsonb('spell_list'::text),
  true
)
WHERE id='srd35_feat_spell_mastery';
