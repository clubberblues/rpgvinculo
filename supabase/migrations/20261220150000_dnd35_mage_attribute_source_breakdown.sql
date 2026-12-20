-- D&D 3.5: provenance for the six ability scores, scoped to the current Mago sheet work.
ALTER TABLE public.srd_character_sheets
  ADD COLUMN IF NOT EXISTS atributos_fontes jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Reconstruct existing records without changing their authoritative final scores.
WITH raw AS (
  SELECT s.character_id, COALESCE(s.atributos,'{}'::jsonb) final,
         COALESCE(r.ajustes_atributos,'{}'::jsonb) racial,
         COALESCE(c.idade,NULLIF(s.identidade->>'idade','')::integer) age, r.id race_id,
         CASE r.id WHEN 'humano' THEN 35 WHEN 'anao' THEN 125 WHEN 'elfo' THEN 175 WHEN 'gnomo' THEN 100 WHEN 'meio-elfo' THEN 62 WHEN 'meio-orc' THEN 30 WHEN 'halfling' THEN 50 ELSE 999999 END middle_age,
         CASE r.id WHEN 'humano' THEN 53 WHEN 'anao' THEN 188 WHEN 'elfo' THEN 263 WHEN 'gnomo' THEN 150 WHEN 'meio-elfo' THEN 93 WHEN 'meio-orc' THEN 45 WHEN 'halfling' THEN 75 ELSE 999999 END old_age,
         CASE r.id WHEN 'humano' THEN 70 WHEN 'anao' THEN 250 WHEN 'elfo' THEN 350 WHEN 'gnomo' THEN 200 WHEN 'meio-elfo' THEN 125 WHEN 'meio-orc' THEN 60 WHEN 'halfling' THEN 100 ELSE 999999 END venerable_age,
         COALESCE((SELECT jsonb_object_agg(x.ability,x.amount) FROM (
           SELECT upper(d.resolved_decisions->>'ability_increase') ability,count(*)::integer amount
           FROM public.srd_character_level_decisions d
           WHERE d.character_id=s.character_id AND d.character_level IN (4,8,12,16,20)
             AND upper(COALESCE(d.resolved_decisions->>'ability_increase','')) IN ('FOR','DES','CON','INT','SAB','CAR')
           GROUP BY 1
         ) x),'{}'::jsonb) level_increases
  FROM public.srd_character_sheets s
  LEFT JOIN public.srd_races r ON r.id=s.raca_id
  LEFT JOIN public.characters c ON c.id=s.character_id
  WHERE COALESCE(s.atributos_fontes,'{}'::jsonb)='{}'::jsonb
), parts AS (
  SELECT raw.*,
    CASE WHEN age>=venerable_age THEN -6 WHEN age>=old_age THEN -3 WHEN age>=middle_age THEN -1 ELSE 0 END physical_age,
    CASE WHEN age>=venerable_age THEN 3 WHEN age>=old_age THEN 2 WHEN age>=middle_age THEN 1 ELSE 0 END mental_age
  FROM raw
), sources AS (
  SELECT parts.*,
    jsonb_build_object('FOR',physical_age,'DES',physical_age,'CON',physical_age,
                       'INT',mental_age,'SAB',mental_age,'CAR',mental_age) aging
  FROM parts
)
UPDATE public.srd_character_sheets s
SET atributos_fontes=jsonb_build_object(
  'version',1,'origem','legado_reconstruido',
  'base',jsonb_build_object(
    'FOR',COALESCE(NULLIF(final->>'FOR','')::integer,10)-COALESCE(NULLIF(racial->>'FOR','')::integer,0)-physical_age-COALESCE(NULLIF(level_increases->>'FOR','')::integer,0),
    'DES',COALESCE(NULLIF(final->>'DES','')::integer,10)-COALESCE(NULLIF(racial->>'DES','')::integer,0)-physical_age-COALESCE(NULLIF(level_increases->>'DES','')::integer,0),
    'CON',COALESCE(NULLIF(final->>'CON','')::integer,10)-COALESCE(NULLIF(racial->>'CON','')::integer,0)-physical_age-COALESCE(NULLIF(level_increases->>'CON','')::integer,0),
    'INT',COALESCE(NULLIF(final->>'INT','')::integer,10)-COALESCE(NULLIF(racial->>'INT','')::integer,0)-mental_age-COALESCE(NULLIF(level_increases->>'INT','')::integer,0),
    'SAB',COALESCE(NULLIF(final->>'SAB','')::integer,10)-COALESCE(NULLIF(racial->>'SAB','')::integer,0)-mental_age-COALESCE(NULLIF(level_increases->>'SAB','')::integer,0),
    'CAR',COALESCE(NULLIF(final->>'CAR','')::integer,10)-COALESCE(NULLIF(racial->>'CAR','')::integer,0)-mental_age-COALESCE(NULLIF(level_increases->>'CAR','')::integer,0)
  ),
  'racial',racial,'idade',aging,'nivel',level_increases,
  'outros','{"FOR":0,"DES":0,"CON":0,"INT":0,"SAB":0,"CAR":0}'::jsonb,
  'efeitos','[]'::jsonb
)
FROM sources
WHERE s.character_id=sources.character_id;

-- New characters store the exact point-buy, racial and age components.
DO $migration$
DECLARE d text;
  old_part text := $old$  update public.srd_character_sheets
     set identidade = v_identity,
         idiomas_conhecidos = COALESCE(v_identity->'idiomas_conhecidos','{}'::jsonb),
         atributos = v_attrs,
         pv_atual = v_pv,
         pv_max = v_pv
   where character_id=v_sheet.character_id;$old$;
  new_part text := $new$  update public.srd_character_sheets
     set identidade = v_identity,
         idiomas_conhecidos = COALESCE(v_identity->'idiomas_conhecidos','{}'::jsonb),
         atributos = v_attrs,
         atributos_fontes = jsonb_build_object(
           'version',1,'origem','criacao','base',p_atributos,
           'racial',COALESCE(v_race.ajustes_atributos,'{"FOR":0,"DES":0,"CON":0,"INT":0,"SAB":0,"CAR":0}'::jsonb),
           'idade',jsonb_build_object('FOR',v_age_physical,'DES',v_age_physical,'CON',v_age_physical,'INT',v_age_mental,'SAB',v_age_mental,'CAR',v_age_mental),
           'nivel','{"FOR":0,"DES":0,"CON":0,"INT":0,"SAB":0,"CAR":0}'::jsonb,
           'outros','{"FOR":0,"DES":0,"CON":0,"INT":0,"SAB":0,"CAR":0}'::jsonb,
           'efeitos','[]'::jsonb
         ),
         pv_atual = v_pv,
         pv_max = v_pv
   where character_id=v_sheet.character_id;$new$;
BEGIN
  SELECT pg_get_functiondef('public.criar_personagem_srd_completo(text,text,text,jsonb,jsonb,jsonb,jsonb)'::regprocedure) INTO d;
  IF position(new_part IN d)=0 THEN
    IF position(old_part IN d)=0 THEN RAISE EXCEPTION 'Persistência de criação não corresponde à versão esperada.'; END IF;
    EXECUTE replace(d,old_part,new_part);
  END IF;
END
$migration$;

-- The level-up transaction records each chosen +1 in the provenance map.
DO $migration$
DECLARE d text;
  old_decl text := $old$v_attrs JSONB;$old$;
  new_decl text := $new$v_attrs JSONB;
  v_attr_sources JSONB;$new$;
  old_load text := $old$v_attrs:=COALESCE(v_sheet.atributos,'{}'::jsonb);$old$;
  new_load text := $new$v_attrs:=COALESCE(v_sheet.atributos,'{}'::jsonb);
  v_attr_sources:=COALESCE(v_sheet.atributos_fontes,'{}'::jsonb);$new$;
  old_increase text := $old$v_attrs:=jsonb_set(v_attrs,ARRAY[p_attribute],to_jsonb(COALESCE(NULLIF(v_attrs->>p_attribute,'')::integer,10)+1),true);$old$;
  new_increase text := $new$v_attrs:=jsonb_set(v_attrs,ARRAY[p_attribute],to_jsonb(COALESCE(NULLIF(v_attrs->>p_attribute,'')::integer,10)+1),true);
    v_attr_sources:=jsonb_set(COALESCE(v_attr_sources,'{}'::jsonb),ARRAY['nivel',p_attribute],
      to_jsonb(COALESCE(NULLIF(v_attr_sources->'nivel'->>p_attribute,'')::integer,0)+1),true);$new$;
  old_update text := $old$         atributos=v_attrs,$old$;
  new_update text := $new$         atributos=v_attrs,
         atributos_fontes=v_attr_sources,$new$;
BEGIN
  SELECT pg_get_functiondef('priv.concluir_avanco_nivel_personagem_srd(bigint,text,integer,jsonb,jsonb,text)'::regprocedure) INTO d;
  IF position(new_decl IN d)=0 THEN
    IF position(old_decl IN d)=0 THEN RAISE EXCEPTION 'Declaração de atributos não encontrada.'; END IF;
    d:=replace(d,old_decl,new_decl);
  END IF;
  IF position(new_load IN d)=0 THEN
    IF position(old_load IN d)=0 THEN RAISE EXCEPTION 'Leitura dos atributos não encontrada.'; END IF;
    d:=replace(d,old_load,new_load);
  END IF;
  IF position(new_increase IN d)=0 THEN
    IF position(old_increase IN d)=0 THEN RAISE EXCEPTION 'Aumento por nível não encontrado.'; END IF;
    d:=replace(d,old_increase,new_increase);
  END IF;
  IF position(new_update IN d)=0 THEN
    IF position(old_update IN d)=0 THEN RAISE EXCEPTION 'Persistência dos atributos não encontrada.'; END IF;
    d:=replace(d,old_update,new_update);
  END IF;
  EXECUTE d;
END
$migration$;

COMMENT ON COLUMN public.srd_character_sheets.atributos_fontes IS
  'Composição dos atributos: base, raça, idade, aumentos por nível e efeitos adicionais. atributos permanece o total final autoritativo.';
