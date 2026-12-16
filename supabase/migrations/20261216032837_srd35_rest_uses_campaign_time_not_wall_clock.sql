DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
BEGIN
  v_old := $old$IF v_last_rest IS NOT NULL AND v_last_rest>clock_timestamp()-INTERVAL '8 hours' THEN
   RAISE EXCEPTION 'O descanso longo exige 8 horas entre descansos.';
 END IF;$old$;
  v_new := $new$-- O tempo de descanso é tempo ficcional da campanha, confirmado pelo jogador/Mestre.
 -- Não aplicar um bloqueio de 8 horas do relógio real entre descansos.$new$;

  SELECT pg_get_functiondef('public.descanso_longo_personagem_srd(bigint,text)'::regprocedure)
    INTO v_definition;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Cooldown de relógio real do descanso de personagem não encontrado.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;

  SELECT pg_get_functiondef('priv.descanso_longo_npc_vinculado_srd_impl(bigint,text)'::regprocedure)
    INTO v_definition;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Cooldown de relógio real do descanso de NPC não encontrado.';
  END IF;
  v_definition:=replace(v_definition,v_old,v_new);
  EXECUTE v_definition;
END
$migration$;
