DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
BEGIN
  SELECT pg_get_functiondef('public.repor_magias_srd(text)'::regprocedure)
    INTO v_definition;
  v_old := $old$SELECT jsonb_build_object('version',1,'conhecidas',coalesce(v_state->'conhecidas','[]'::jsonb),
      'preparadas',coalesce(jsonb_agg(jsonb_set(e.value,'{expended}','false'::jsonb,true) ORDER BY e.ord),'[]'::jsonb),
      'dominio_preparadas',coalesce((SELECT jsonb_agg(jsonb_set(d.value,'{expended}','false'::jsonb,true) ORDER BY d.ord)
        FROM jsonb_array_elements(coalesce(v_state->'dominio_preparadas','[]'::jsonb)) WITH ORDINALITY d(value,ord)),'[]'::jsonb),
      'usos',CASE WHEN v_class IN ('sorcerer','bard') THEN '{}'::jsonb ELSE coalesce(v_state->'usos','{}'::jsonb) END)
    INTO v_state FROM jsonb_array_elements(v_state->'preparadas') WITH ORDINALITY e(value,ord);$old$;
  v_new := $new$SELECT v_state||jsonb_build_object(
      'preparadas',coalesce(jsonb_agg(jsonb_set(e.value,'{expended}','false'::jsonb,true) ORDER BY e.ord),'[]'::jsonb),
      'dominio_preparadas',coalesce((SELECT jsonb_agg(jsonb_set(d.value,'{expended}','false'::jsonb,true) ORDER BY d.ord)
        FROM jsonb_array_elements(coalesce(v_state->'dominio_preparadas','[]'::jsonb)) WITH ORDINALITY d(value,ord)),'[]'::jsonb),
      'usos',CASE WHEN v_class IN ('sorcerer','bard') THEN '{}'::jsonb ELSE coalesce(v_state->'usos','{}'::jsonb) END)
    INTO v_state FROM jsonb_array_elements(v_state->'preparadas') WITH ORDINALITY e(value,ord);$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Construção do estado de magias no descanso de personagem não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;

  SELECT pg_get_functiondef('priv.descanso_longo_npc_vinculado_srd_impl(bigint,text)'::regprocedure)
    INTO v_definition;
  v_old := $old$SELECT jsonb_build_object(
   'version',1,'conhecidas',COALESCE(v_spell_state->'conhecidas','[]'::jsonb),
   'preparadas',COALESCE(jsonb_agg(jsonb_set(e.value,'{expended}','false'::jsonb,true) ORDER BY e.ord),'[]'::jsonb),
   'dominio_preparadas',COALESCE((SELECT jsonb_agg(jsonb_set(d.value,'{expended}','false'::jsonb,true) ORDER BY d.ord)
     FROM jsonb_array_elements(COALESCE(v_spell_state->'dominio_preparadas','[]'::jsonb)) WITH ORDINALITY d(value,ord)),'[]'::jsonb),
   'usos',CASE WHEN v_class_key IN ('sorcerer','bard') THEN '{}'::jsonb ELSE COALESCE(v_spell_state->'usos','{}'::jsonb) END
 ) INTO v_spell_state FROM jsonb_array_elements(v_spell_state->'preparadas') WITH ORDINALITY e(value,ord);$old$;
  v_new := $new$SELECT v_spell_state||jsonb_build_object(
   'preparadas',COALESCE(jsonb_agg(jsonb_set(e.value,'{expended}','false'::jsonb,true) ORDER BY e.ord),'[]'::jsonb),
   'dominio_preparadas',COALESCE((SELECT jsonb_agg(jsonb_set(d.value,'{expended}','false'::jsonb,true) ORDER BY d.ord)
     FROM jsonb_array_elements(COALESCE(v_spell_state->'dominio_preparadas','[]'::jsonb)) WITH ORDINALITY d(value,ord)),'[]'::jsonb),
   'usos',CASE WHEN v_class_key IN ('sorcerer','bard') THEN '{}'::jsonb ELSE COALESCE(v_spell_state->'usos','{}'::jsonb) END
 ) INTO v_spell_state FROM jsonb_array_elements(v_spell_state->'preparadas') WITH ORDINALITY e(value,ord);$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Construção do estado de magias no descanso de NPC não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);

  v_old := $old$UPDATE public.srd_character_sheets SET pv_atual=v_new_hp,pv_max=v_max,magias_preparadas=v_spell_state,magias_descanso_em=clock_timestamp()
 WHERE character_id=v_character.id;$old$;
  v_new := $new$UPDATE public.srd_character_sheets
     SET pv_atual=v_new_hp,pv_max=v_max,
         magias_preparadas=v_spell_state,
         magias_descanso_em=clock_timestamp(),
         magias_estudo_pendente=(v_class_key='wizard')
   WHERE character_id=v_character.id;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Atualização da ficha no descanso de NPC não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;
END
$migration$;
