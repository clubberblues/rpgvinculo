ALTER TABLE public.srd_character_sheets
  ADD COLUMN IF NOT EXISTS magias_preparacao_em timestamptz;

COMMENT ON COLUMN public.srd_character_sheets.magias_preparacao_em IS
  'Momento da última sessão de preparação do Mago; usado para impedir substituição de magias sem novo descanso longo.';

-- Fichas antigas com magias preparadas passam a respeitar o bloqueio até o próximo descanso.
UPDATE public.srd_character_sheets sh
   SET magias_preparacao_em=clock_timestamp()
  FROM public.srd_classes cl
 WHERE cl.id=sh.classe_id
   AND COALESCE(NULLIF(cl.class_key,''),public._srd35_class_key(cl.nome))='wizard'
   AND jsonb_typeof(sh.magias_preparadas->'preparadas')='array'
   AND jsonb_array_length(sh.magias_preparadas->'preparadas')>0
   AND sh.magias_preparacao_em IS NULL;

DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
BEGIN
  SELECT pg_get_functiondef('public.salvar_grimorio_srd(text,jsonb)'::regprocedure)
    INTO v_definition;

  v_old := $old$v_identity jsonb;$old$;
  v_new := $new$v_identity jsonb; v_preparation_changed boolean := false; v_rested boolean := false;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Declaração de identidade do salvamento do grimório não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);

  v_old := $old$IF v_class IS NULL THEN RAISE EXCEPTION 'Classe SRD referenciada por classe_id não encontrada ou incompatível'; END IF;$old$;
  v_new := $new$IF v_class IS NULL THEN RAISE EXCEPTION 'Classe SRD referenciada por classe_id não encontrada ou incompatível'; END IF;
  IF v_class='wizard' THEN
    v_preparation_changed := COALESCE(p_estado->'preparadas','[]'::jsonb)
      IS DISTINCT FROM COALESCE(v_old->'preparadas','[]'::jsonb);
    v_rested := v_sheet.magias_descanso_em IS NOT NULL
      AND (v_sheet.magias_preparacao_em IS NULL OR v_sheet.magias_descanso_em>v_sheet.magias_preparacao_em);
    IF v_preparation_changed AND NOT v_rested THEN
      IF v_sheet.magias_preparacao_em IS NULL THEN
        RAISE EXCEPTION 'O Mago precisa concluir um descanso longo de 8 horas antes da primeira preparação diária.';
      END IF;
      -- Sem novo descanso, só é permitido preencher espaços que estavam vazios.
      -- Ocorrências já preparadas (inclusive as conjuradas) não podem ser removidas ou substituídas.
      IF EXISTS (
        WITH old_rows AS (
          SELECT value->>'spell_id' AS spell_id,
                 value->>'slot_level' AS slot_level,
                 COALESCE(value->>'source_track','class') AS source_track,
                 count(*)::integer AS old_count
            FROM jsonb_array_elements(COALESCE(v_old->'preparadas','[]'::jsonb)) AS e(value)
           GROUP BY 1,2,3
        ), new_rows AS (
          SELECT value->>'spell_id' AS spell_id,
                 value->>'slot_level' AS slot_level,
                 COALESCE(value->>'source_track','class') AS source_track,
                 count(*)::integer AS new_count
            FROM jsonb_array_elements(COALESCE(p_estado->'preparadas','[]'::jsonb)) AS e(value)
           GROUP BY 1,2,3
        )
        SELECT 1 FROM old_rows o
        LEFT JOIN new_rows n USING (spell_id,slot_level,source_track)
        WHERE COALESCE(n.new_count,0)<o.old_count
      ) THEN
        RAISE EXCEPTION 'Magias já preparadas não podem ser removidas ou substituídas antes de um novo descanso longo.';
      END IF;
    END IF;
  END IF;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Ponto de validação de classe do grimório não encontrado.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);

  v_old := $old$'expended',CASE WHEN v_class IN ('wizard','druid') THEN false ELSE coalesce((v_entry->>'expended')::boolean,false) END$old$;
  v_new := $new$'expended',CASE WHEN v_class='druid' THEN false ELSE coalesce((v_entry->>'expended')::boolean,false) END$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Regra de consumo de espaços preparados não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);

  v_old := $old$IF v_class NOT IN ('wizard','druid') AND v_new_ordinal<=v_old_expended THEN$old$;
  v_new := $new$IF v_class<>'druid' AND v_new_ordinal<=v_old_expended THEN$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Preservação de espaços gastos (primeiro bloco) não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);

  v_old := $old$IF v_class NOT IN ('wizard','druid') AND v_new_ordinal<v_old_expended THEN$old$;
  v_new := $new$IF v_class<>'druid' AND v_new_ordinal<v_old_expended THEN$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Preservação de espaços gastos (segundo bloco) não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);

  v_old := $old$SET magias_preparadas=jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level,'aprendidas_por_copia',v_copied_output)
   WHERE character_id::text=p_character_id;$old$;
  v_new := $new$SET magias_preparadas=jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level,'aprendidas_por_copia',v_copied_output),
         magias_preparacao_em=CASE
           WHEN v_class='wizard' AND v_preparation_changed AND v_rested THEN clock_timestamp()
           ELSE magias_preparacao_em
         END
   WHERE character_id::text=p_character_id;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Atualização final do grimório não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;

  SELECT pg_get_functiondef('public.conjurar_magia_srd(text,text,smallint,text)'::regprocedure)
    INTO v_definition;
  v_old := $old$v_state:=jsonb_build_object('version',1,'conhecidas',v_known,'preparadas',v_prepared,'dominio_preparadas',v_domain_prepared,'usos',v_usos);$old$;
  v_new := $new$v_state:=COALESCE(v_state,'{}'::jsonb)||jsonb_build_object('version',1,'conhecidas',v_known,'preparadas',v_prepared,'dominio_preparadas',v_domain_prepared,'usos',v_usos);$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Atualização de estado após conjuração não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;
END
$migration$;
