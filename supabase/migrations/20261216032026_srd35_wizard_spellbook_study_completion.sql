ALTER TABLE public.srd_character_sheets
  ADD COLUMN IF NOT EXISTS magias_estudo_pendente boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.srd_character_sheets.magias_estudo_pendente IS
  'Indica que o Mago precisa concluir a sessão de estudo do grimório antes de conjurar.';

UPDATE public.srd_character_sheets sh
   SET magias_estudo_pendente=(COALESCE(NULLIF(cl.class_key,''),public._srd35_class_key(cl.nome))='wizard')
  FROM public.srd_classes cl
 WHERE cl.id=sh.classe_id;

DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
BEGIN
  -- Salvar preparações marca o estudo como pendente; a confirmação separada
  -- registra a conclusão do período de estudo.
  SELECT pg_get_functiondef('public.salvar_grimorio_srd(text,jsonb)'::regprocedure)
    INTO v_definition;
  v_old := $old$magias_preparacao_em=CASE
           WHEN v_class='wizard' AND v_preparation_changed AND v_rested THEN clock_timestamp()
           ELSE magias_preparacao_em
         END$old$;
  v_new := $new$magias_preparacao_em=CASE
           WHEN v_class='wizard' AND v_preparation_changed AND v_rested THEN magias_descanso_em
           ELSE magias_preparacao_em
         END,
         magias_estudo_pendente=CASE
           WHEN v_class='wizard' AND v_preparation_changed THEN true
           ELSE magias_estudo_pendente
         END$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Atualização do horário de preparação não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;

  -- O descanso restaura os espaços, mas exige novo estudo antes de conjurar.
  SELECT pg_get_functiondef('public.repor_magias_srd(text)'::regprocedure)
    INTO v_definition;
  v_old := $old$UPDATE public.srd_character_sheets SET magias_preparadas=v_state,magias_descanso_em=clock_timestamp()
    WHERE character_id::text=p_character_id;$old$;
  v_new := $new$UPDATE public.srd_character_sheets
     SET magias_preparadas=v_state,
         magias_descanso_em=clock_timestamp(),
         magias_estudo_pendente=(v_class='wizard')
   WHERE character_id::text=p_character_id;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Atualização do descanso mágico não encontrada.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;

  -- Bloqueia a conjuração se o estudo após o último descanso ainda estiver pendente.
  SELECT pg_get_functiondef('public.conjurar_magia_srd(text,text,smallint,text)'::regprocedure)
    INTO v_definition;
  v_old := $old$IF v_class IS NULL THEN RAISE EXCEPTION 'Classe SRD da ficha não encontrada ou incompatível'; END IF;$old$;
  v_new := $new$IF v_class IS NULL THEN RAISE EXCEPTION 'Classe SRD da ficha não encontrada ou incompatível'; END IF;
  IF v_class='wizard' AND (
    COALESCE(v_sheet.magias_estudo_pendente,true)
    OR v_sheet.magias_descanso_em IS NULL
    OR v_sheet.magias_preparacao_em IS NULL
    OR v_sheet.magias_preparacao_em<=v_sheet.magias_descanso_em
  ) THEN
    RAISE EXCEPTION 'O Mago precisa concluir o estudo do grimório após o descanso antes de conjurar.';
  END IF;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Ponto de validação de classe da conjuração não encontrado.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;
END
$migration$;

CREATE OR REPLACE FUNCTION public.srd35_confirmar_estudo_grimorio_mago(p_character_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth','pg_temp'
AS $function$
DECLARE
  v_owner uuid;
  v_sheet public.srd_character_sheets%ROWTYPE;
  v_class text;
  v_prepared_count integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Autenticação obrigatória.'; END IF;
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
    RAISE EXCEPTION 'A confirmação de estudo do grimório é exclusiva do Mago.';
  END IF;
  IF v_sheet.magias_descanso_em IS NULL THEN
    RAISE EXCEPTION 'Conclua primeiro um descanso longo de 8 horas.';
  END IF;
  IF NOT COALESCE(v_sheet.magias_estudo_pendente,true) THEN
    RAISE EXCEPTION 'Não há estudo do grimório pendente.';
  END IF;
  SELECT jsonb_array_length(COALESCE(v_sheet.magias_preparadas->'preparadas','[]'::jsonb))
    INTO v_prepared_count;
  IF COALESCE(v_prepared_count,0)=0 THEN
    RAISE EXCEPTION 'Prepare ao menos uma magia antes de concluir o estudo.';
  END IF;
  UPDATE public.srd_character_sheets
     SET magias_estudo_pendente=false,
         magias_preparacao_em=clock_timestamp()
   WHERE character_id::text=BTRIM(p_character_id)
   RETURNING magias_preparacao_em INTO v_sheet.magias_preparacao_em;
  RETURN jsonb_build_object(
    'character_id',BTRIM(p_character_id),
    'estudo_concluido',true,
    'preparacao_em',v_sheet.magias_preparacao_em,
    'descanso_em',v_sheet.magias_descanso_em,
    'magias_preparadas',v_prepared_count
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.srd35_confirmar_estudo_grimorio_mago(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.srd35_confirmar_estudo_grimorio_mago(text) TO authenticated;
