-- A migração do sistema exige que fichas antigas iniciem um novo ciclo de descanso.
-- Isso evita tratar um descanso antigo, anterior ao controle de preparação, como descanso atual.
UPDATE public.srd_character_sheets sh
   SET magias_descanso_em=NULL,
       magias_estudo_pendente=true
  FROM public.srd_classes cl
 WHERE cl.id=sh.classe_id
   AND COALESCE(NULLIF(cl.class_key,''),public._srd35_class_key(cl.nome))='wizard'
   AND sh.magias_preparacao_em IS NOT NULL
   AND sh.magias_descanso_em IS NOT NULL
   AND sh.magias_descanso_em<=sh.magias_preparacao_em;

DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
BEGIN
  SELECT pg_get_functiondef('public.salvar_grimorio_srd(text,jsonb)'::regprocedure)
    INTO v_definition;
  v_old := $old$magias_preparacao_em=CASE
           WHEN v_class='wizard' AND v_preparation_changed AND v_rested THEN magias_descanso_em
           ELSE magias_preparacao_em
         END$old$;
  v_new := $new$magias_preparacao_em=CASE
           WHEN v_class='wizard' AND v_preparation_changed THEN magias_descanso_em
           ELSE magias_preparacao_em
         END$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Atualização do horário de preparação do Mago não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;

  SELECT pg_get_functiondef('public.srd35_confirmar_estudo_grimorio_mago(text)'::regprocedure)
    INTO v_definition;
  v_old := $old$IF v_sheet.magias_descanso_em IS NULL THEN
    RAISE EXCEPTION 'Conclua primeiro um descanso longo de 8 horas.';
  END IF;$old$;
  v_new := $new$IF v_sheet.magias_descanso_em IS NULL THEN
    RAISE EXCEPTION 'Conclua primeiro um descanso longo de 8 horas.';
  END IF;
  IF v_sheet.magias_preparacao_em IS NOT NULL
     AND v_sheet.magias_preparacao_em>v_sheet.magias_descanso_em THEN
    RAISE EXCEPTION 'Conclua um novo descanso longo antes de iniciar outra preparação diária.';
  END IF;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Validação de descanso do estudo não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;
END
$migration$;
