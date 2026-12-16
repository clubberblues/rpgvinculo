CREATE OR REPLACE FUNCTION public.srd35_consumir_magia_preparada_mago(
  p_character_id text,
  p_spell_id text,
  p_slot_level smallint,
  p_source_track text DEFAULT 'class'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth','pg_temp'
AS $function$
DECLARE
  v_owner uuid;
  v_sheet public.srd_character_sheets%ROWTYPE;
  v_class text;
  v_state jsonb;
  v_prepared jsonb;
  v_track text;
  v_ordinal bigint;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Autenticação obrigatória.'; END IF;
  IF BTRIM(COALESCE(p_spell_id,''))='' OR p_slot_level<0 THEN
    RAISE EXCEPTION 'Magia ou círculo inválido.';
  END IF;
  v_track:=COALESCE(NULLIF(BTRIM(p_source_track),''),'class');
  IF v_track NOT IN ('class','special') THEN RAISE EXCEPTION 'Tipo de espaço inválido.'; END IF;

  SELECT ch.user_id INTO v_owner
    FROM public.characters ch
   WHERE ch.id::text=BTRIM(p_character_id)
   FOR UPDATE;
  IF NOT FOUND OR v_owner IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Personagem não encontrado ou sem autorização.';
  END IF;

  SELECT sh.* INTO v_sheet
    FROM public.srd_character_sheets sh
   WHERE sh.character_id::text=BTRIM(p_character_id)
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ficha SRD não encontrada.'; END IF;

  SELECT COALESCE(NULLIF(cl.class_key,''),public._srd35_class_key(cl.nome))
    INTO v_class
    FROM public.srd_classes cl
   WHERE cl.id=v_sheet.classe_id;
  IF v_class IS DISTINCT FROM 'wizard' THEN
    RAISE EXCEPTION 'O registro rápido de conjuração está disponível apenas para o Mago.';
  END IF;
  IF v_sheet.magias_descanso_em IS NULL
     OR v_sheet.magias_preparacao_em IS NULL
     OR v_sheet.magias_preparacao_em<=v_sheet.magias_descanso_em
     OR COALESCE(v_sheet.magias_estudo_pendente,true) THEN
    RAISE EXCEPTION 'Conclua o descanso e o estudo do grimório antes de conjurar.';
  END IF;

  v_state:=COALESCE(v_sheet.magias_preparadas,'{}'::jsonb);
  SELECT e.ordinality INTO v_ordinal
    FROM jsonb_array_elements(COALESCE(v_state->'preparadas','[]'::jsonb))
         WITH ORDINALITY AS e(value,ordinality)
   WHERE e.value->>'spell_id'=BTRIM(p_spell_id)
     AND COALESCE((e.value->>'slot_level')::integer,0)=p_slot_level
     AND COALESCE(e.value->>'source_track','class')=v_track
     AND NOT COALESCE((e.value->>'expended')::boolean,false)
   ORDER BY e.ordinality
   LIMIT 1;
  IF v_ordinal IS NULL THEN
    RAISE EXCEPTION 'Não há uma ocorrência disponível dessa magia nesse espaço diário.';
  END IF;

  SELECT jsonb_agg(
           CASE WHEN e.ordinality=v_ordinal
             THEN e.value||jsonb_build_object('expended',true)
             ELSE e.value
           END
           ORDER BY e.ordinality
         )
    INTO v_prepared
    FROM jsonb_array_elements(COALESCE(v_state->'preparadas','[]'::jsonb))
         WITH ORDINALITY AS e(value,ordinality);

  v_state:=v_state||jsonb_build_object('preparadas',COALESCE(v_prepared,'[]'::jsonb));
  UPDATE public.srd_character_sheets
     SET magias_preparadas=v_state
   WHERE character_id::text=BTRIM(p_character_id);

  RETURN jsonb_build_object(
    'consumido',true,
    'spell_id',BTRIM(p_spell_id),
    'slot_level',p_slot_level,
    'source_track',v_track,
    'magias_preparadas',v_state
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.srd35_consumir_magia_preparada_mago(text,text,smallint,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.srd35_consumir_magia_preparada_mago(text,text,smallint,text) TO authenticated;
