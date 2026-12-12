DO $migration$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.srd_feats WHERE id='srd35_feat_spell_mastery') THEN
    RAISE EXCEPTION 'Maestria em Magia não foi encontrada no catálogo.';
  END IF;

  UPDATE public.srd_feats
  SET requisitos=jsonb_set(coalesce(requisitos,'{}'::jsonb),'{repeatable}','true'::jsonb,true),
      updated_at=now()
  WHERE id='srd35_feat_spell_mastery'
    AND coalesce((requisitos->>'repeatable')::boolean,false)=false;
END;
$migration$;