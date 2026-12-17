-- D&D 3.5: corrige a conversão de libras, os limites de carga e o peso do traje inicial.
-- 1 lb = 0.45359237 kg; 50 moedas = 1 lb.
DO $carrying_capacity_patch$
DECLARE
  v_definition text;
  v_old text;
BEGIN
  SELECT pg_get_functiondef('public.srd35_deslocamento_personagem(text,numeric)'::regprocedure)
    INTO v_definition;

  v_old := 'v_manual_weight NUMERIC := 0;';
  IF position(v_old IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Não foi possível localizar a declaração de peso manual em srd35_deslocamento_personagem.';
  END IF;
  v_definition := replace(v_definition, v_old,
    v_old || E'\n  v_clothing_weight_lb NUMERIC := 0;');

  v_old := 'v_heavy_table NUMERIC[] := ARRAY[5,10,15,20,25,30,35,40,45,50,57.5,65,75,87.5,100,115,130,150,175,200,230,260,300,350,400,460,520,600,700]::NUMERIC[];';
  IF position(v_old IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Não foi possível localizar a tabela de carga em srd35_deslocamento_personagem.';
  END IF;
  v_definition := replace(v_definition, v_old,
    'v_heavy_table NUMERIC[] := ARRAY[10,20,30,40,50,60,70,80,90,100,115,130,150,175,200,230,260,300,350,400,460,520,600,700,800,920,1040,1200,1400]::NUMERIC[];');

  v_old := 'THEN 0.5 ELSE 1 END*GREATEST(1,ce.quantidade)),0),';
  IF position(v_old IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Não foi possível localizar a conversão de peso de equipamentos em srd35_deslocamento_personagem.';
  END IF;
  v_definition := replace(v_definition, v_old,
    'THEN 0.45359237 ELSE 1 END*GREATEST(1,ce.quantidade)),0),');

  v_old := E'  -- 500 PO weigh 5 kg.\n  v_weight_kg:=v_weight_kg+(v_gold/100.0);';
  IF position(v_old IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Não foi possível localizar o cálculo de peso das moedas em srd35_deslocamento_personagem.';
  END IF;
  v_definition := replace(v_definition, v_old,
    E'  -- Trajes iniciais também contam como carga; pesos conforme o SRD 3.5.\n  v_clothing_weight_lb:=CASE public.srd35_normalizar_parametro_talento(COALESCE(v_identity->>''traje'',v_identity->>''starting_clothing'',''''))\n    WHEN ''trajedeartesao'' THEN 4\n    WHEN ''trajedeclerigo'' THEN 6\n    WHEN ''trajedefrio'' THEN 7\n    WHEN ''trajedecortesao'' THEN 6\n    WHEN ''trajedeartista'' THEN 4\n    WHEN ''trajedeexplorador'' THEN 8\n    WHEN ''trajedemonge'' THEN 2\n    WHEN ''trajedeplebeu'' THEN 2\n    WHEN ''trajedenobre'' THEN 10\n    WHEN ''trajedereal'' THEN 15\n    WHEN ''trajedeestudioso'' THEN 6\n    WHEN ''trajedeviajante'' THEN 5\n    ELSE 0 END;\n  v_weight_kg:=v_weight_kg+(v_clothing_weight_lb*0.45359237);\n\n  -- Cinquenta moedas pesam uma libra.\n  v_weight_kg:=v_weight_kg+((v_gold/50.0)*0.45359237);');

  v_old := E'  v_heavy_max:=v_heavy_table[v_table_strength]*POWER(4::NUMERIC,v_decades)*v_size_multiplier;\n  v_light_max:=FLOOR((v_heavy_max/3.0)*2.0)/2.0;\n  v_medium_max:=FLOOR((v_heavy_max*2.0/3.0)*2.0)/2.0;';
  IF position(v_old IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Não foi possível localizar as fórmulas dos limites de carga em srd35_deslocamento_personagem.';
  END IF;
  v_definition := replace(v_definition, v_old,
    E'  v_heavy_max:=v_heavy_table[v_table_strength]*POWER(4::NUMERIC,v_decades)*v_size_multiplier*0.45359237;\n  v_light_max:=v_heavy_max/3.0;\n  v_medium_max:=v_heavy_max*2.0/3.0;');

  EXECUTE v_definition;
END
$carrying_capacity_patch$;
