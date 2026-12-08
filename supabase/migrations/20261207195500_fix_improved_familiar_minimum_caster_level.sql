-- O talento Familiar Aprimorado exige nível de conjurador arcano suficiente.
-- O menor requisito da tabela SRD é nível 3; opções específicas podem exigir 5 ou 7.
UPDATE public.srd_feats
SET requisitos = jsonb_set(coalesce(requisitos,'{}'::jsonb), '{caster_level_min}', '3'::jsonb, true)
WHERE id='srd35_feat_improved_familiar'
  AND coalesce((requisitos->>'caster_level_min')::int,0)<3;
