-- Keeps the movement/load RPC aligned with the outfit stored outside identity JSON.
DO $patch$
DECLARE
  v_definition text;
  v_old text;
BEGIN
  SELECT pg_get_functiondef('public.srd35_deslocamento_personagem(text,numeric)'::regprocedure)
    INTO v_definition;

  v_old := '  v_identity JSONB := ''{}''::jsonb;';
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Declaration of v_identity was not found.';
  END IF;
  v_definition := replace(v_definition,v_old,
    v_old || E'\n  v_initial_equipment JSONB := ''{}''::jsonb;');

  v_old := E'  SELECT sh.atributos,sh.raca_id,COALESCE(sh.ouro,0),race.nome,race.tamanho,COALESCE(sh.identidade,''{}''::jsonb)\n    INTO v_attrs,v_race_id,v_gold,v_race_name,v_size,v_identity';
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Character-sheet SELECT was not found.';
  END IF;
  v_definition := replace(v_definition,v_old,
    E'  SELECT sh.atributos,sh.raca_id,COALESCE(sh.ouro,0),race.nome,race.tamanho,COALESCE(sh.identidade,''{}''::jsonb),COALESCE(sh.equipamento_inicial,''{}''::jsonb)\n    INTO v_attrs,v_race_id,v_gold,v_race_name,v_size,v_identity,v_initial_equipment');

  v_old := E'  v_clothing_weight_lb:=CASE public.srd35_normalizar_parametro_talento(COALESCE(v_identity->>''traje'',v_identity->>''starting_clothing'',''''))';
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Initial outfit weight expression was not found.';
  END IF;
  v_definition := replace(v_definition,v_old,
    E'  v_clothing_weight_lb:=CASE public.srd35_normalizar_parametro_talento(COALESCE(v_identity->>''traje'',v_identity->>''starting_clothing'',v_initial_equipment->>''traje'',v_initial_equipment->>''starting_clothing'',''''))');

  EXECUTE v_definition;
END
$patch$;
