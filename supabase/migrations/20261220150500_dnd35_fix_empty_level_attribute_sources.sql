-- Ensure the nested level-increase map exists even for legacy sheets with no recorded increase yet.
DO $migration$
DECLARE d text;
  old_load text := $old$v_attr_sources:=COALESCE(v_sheet.atributos_fontes,'{}'::jsonb);$old$;
  new_load text := $new$v_attr_sources:=jsonb_set(
    COALESCE(v_sheet.atributos_fontes,'{}'::jsonb),
    '{nivel}',
    '{"FOR":0,"DES":0,"CON":0,"INT":0,"SAB":0,"CAR":0}'::jsonb
      || COALESCE(v_sheet.atributos_fontes->'nivel','{}'::jsonb),
    true
  );$new$;
BEGIN
  SELECT pg_get_functiondef('priv.concluir_avanco_nivel_personagem_srd(bigint,text,integer,jsonb,jsonb,text)'::regprocedure) INTO d;
  IF position(new_load IN d)=0 THEN
    IF position(old_load IN d)=0 THEN RAISE EXCEPTION 'Inicialização da composição dos atributos não encontrada.'; END IF;
    d:=replace(d,old_load,new_load);
    EXECUTE d;
  END IF;
END
$migration$;