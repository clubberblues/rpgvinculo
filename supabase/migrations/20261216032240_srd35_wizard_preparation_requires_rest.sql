DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
BEGIN
  SELECT pg_get_functiondef('public.salvar_grimorio_srd(text,jsonb)'::regprocedure)
    INTO v_definition;
  v_old := $old$IF v_preparation_changed AND NOT v_rested THEN
      IF v_sheet.magias_preparacao_em IS NULL THEN
        RAISE EXCEPTION 'O Mago precisa concluir um descanso longo de 8 horas antes da primeira preparação diária.';
      END IF;$old$;
  v_new := $new$IF v_preparation_changed AND NOT v_rested THEN
      IF v_sheet.magias_descanso_em IS NULL OR v_sheet.magias_preparacao_em IS NULL THEN
        RAISE EXCEPTION 'O Mago precisa concluir um descanso longo de 8 horas antes de preparar ou alterar magias.';
      END IF;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Validação de descanso do Mago não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;
END
$migration$;
