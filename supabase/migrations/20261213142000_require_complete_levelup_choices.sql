-- Exige o registro completo das duas magias gratuitas de cada nível do Mago
-- e impede que pontos de perícia sejam guardados entre níveis.
CREATE OR REPLACE FUNCTION public.salvar_grimorio_srd(p_character_id text, p_estado jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_sheet public.srd_character_sheets%ROWTYPE;
  v_doc jsonb; v_class text; v_level integer; v_score integer;
  v_known jsonb; v_prepared jsonb; v_usos jsonb; v_old jsonb;
  v_spell record; v_entry jsonb; v_spell_id text; v_circle integer; v_spell_level integer; v_slot integer;
  v_expended boolean; v_capacity integer; v_count integer; v_count_known integer;
  v_old_expended integer; v_new_ordinal integer; v_slot_key text; v_prepared_out jsonb := '[]'::jsonb;
  v_known_out jsonb := '[]'::jsonb; v_usos_out jsonb := '{}'::jsonb;
  v_key text; v_count_value integer; v_known_limits jsonb;
  v_domain_input jsonb; v_domain_out jsonb := '[]'::jsonb; v_domain_id text; v_domain_spell_id text;
  v_domain_level integer; v_domain_expended boolean; v_has_domain boolean;
  v_identity jsonb; v_specialization text; v_prohibited jsonb; v_base_capacity integer; v_specialized_count integer;
  v_learned_by_level jsonb; v_learned_entry jsonb; v_learned_total integer; v_required_learning_level integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Autenticação obrigatória'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.characters c
                  WHERE c.id::text=p_character_id AND c.user_id=auth.uid()) THEN
    RAISE EXCEPTION 'Personagem não encontrado ou sem autorização';
  END IF;
  SELECT s.* INTO v_sheet FROM public.srd_character_sheets s
   WHERE s.character_id::text=p_character_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ficha SRD não encontrada'; END IF;
  v_old := coalesce(v_sheet.magias_preparadas,'{"version":1,"conhecidas":[],"preparadas":[],"usos":{}}'::jsonb);
  IF p_estado IS NULL OR jsonb_typeof(p_estado) <> 'object' OR p_estado->>'version' <> '1'
     OR jsonb_typeof(p_estado->'conhecidas') <> 'array'
     OR jsonb_typeof(p_estado->'preparadas') <> 'array'
     OR jsonb_typeof(p_estado->'usos') <> 'object' THEN
    RAISE EXCEPTION 'Formato inválido; esperado {version:1, conhecidas:[], preparadas:[], usos:{}}';
  END IF;
  v_doc := to_jsonb(v_sheet);
  v_identity := coalesce(v_sheet.identidade,'{}'::jsonb);
  v_specialization := coalesce(v_identity->>'wizard_specialization','universalista');
  v_prohibited := coalesce(v_identity->'wizard_prohibited_schools','[]'::jsonb);
  SELECT public._srd35_class_key(cl.nome) INTO v_class FROM public.srd_classes cl WHERE cl.id=v_sheet.classe_id;
  IF v_class IS NULL THEN RAISE EXCEPTION 'Classe SRD referenciada por classe_id não encontrada ou incompatível'; END IF;
  v_level := public._srd35_character_class_level(p_character_id,v_class,v_sheet.classe_id,v_sheet.nivel);
  IF v_level IS NULL OR v_level NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Nível de conjurador ausente ou fora de 1..20'; END IF;
  v_score := CASE
    WHEN v_class='wizard' THEN public._srd35_attr(v_doc,ARRAY['INT','inteligencia','intelligence','int_score','score_inteligencia'])::integer
    WHEN v_class IN ('sorcerer','bard') THEN public._srd35_attr(v_doc,ARRAY['CAR','carisma','charisma','cha','cha_score','score_carisma'])::integer
    ELSE public._srd35_attr(v_doc,ARRAY['SAB','sabedoria','wisdom','wis','wis_score','score_sabedoria'])::integer END;
  IF v_score IS NULL OR v_score < 1 THEN RAISE EXCEPTION 'Atributo-chave ausente ou inválido'; END IF;
  v_known := p_estado->'conhecidas'; v_prepared := p_estado->'preparadas'; v_usos := p_estado->'usos';
  IF v_class='wizard' THEN
    IF EXISTS (
      SELECT 1 FROM public.srd_spells sp
      WHERE v_score>=10 AND public._srd35_spell_level_for_class(sp.nivel,v_class,sp.circulo)=0 AND public._srd35_spell_class_ok(sp.classes,'wizard')
        AND NOT (public._srd35_school_key(sp.escola)=ANY(ARRAY(SELECT jsonb_array_elements_text(v_prohibited))))
        AND NOT (v_known ? sp.id)
    ) THEN
      RAISE EXCEPTION 'O grimório inicial do Mago deve conter todos os truques (círculo 0) permitidos.';
    END IF;
    SELECT count(*)::integer INTO v_count_known
    FROM jsonb_array_elements_text(v_known) AS k(spell_id)
    JOIN public.srd_spells sp ON sp.id=k.spell_id
    WHERE public._srd35_spell_level_for_class(sp.nivel,v_class,sp.circulo)=1;
    v_capacity:=greatest(3,3+floor((v_score-10)/2)::integer);
    IF v_count_known<v_capacity THEN
      RAISE EXCEPTION 'O grimório do Mago deve conter ao menos % magia(s) iniciais de 1º círculo (3 + modificador de Inteligência, quando o atributo permite aprender).',v_capacity;
    END IF;
  END IF;
  v_domain_input := coalesce(p_estado->'dominio_preparadas',v_old->'dominio_preparadas','[]'::jsonb);
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_known) AS x(value) WHERE jsonb_typeof(x.value) <> 'string')
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_prepared) AS x(value) WHERE jsonb_typeof(x.value) <> 'object') THEN
    RAISE EXCEPTION 'Conhecidas deve conter IDs string e preparadas deve conter objetos';
  END IF;
  IF jsonb_typeof(v_domain_input)<>'array' THEN RAISE EXCEPTION 'dominio_preparadas deve ser uma lista'; END IF;
  IF v_class<>'cleric' AND jsonb_array_length(v_domain_input)>0 THEN RAISE EXCEPTION 'Somente clérigos têm espaços de domínio'; END IF;
  IF (SELECT count(*) FROM jsonb_array_elements_text(v_known)) <>
     (SELECT count(DISTINCT x) FROM jsonb_array_elements_text(v_known) AS t(x)) THEN
    RAISE EXCEPTION 'IDs duplicados em conhecidas';
  END IF;
  FOR v_spell_id IN SELECT x FROM jsonb_array_elements_text(v_known) AS t(x) LOOP
    SELECT id,circulo,classes,escola,nivel INTO v_spell FROM public.srd_spells WHERE id=v_spell_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Magia conhecida inexistente, nível inválido ou incompatível: %',v_spell_id; END IF;
    v_spell_level:=public._srd35_spell_level_for_class(v_spell.nivel,v_class,v_spell.circulo);
    IF v_spell_level NOT BETWEEN 0 AND 9 OR NOT public._srd35_spell_class_ok(v_spell.classes,v_class) THEN
      RAISE EXCEPTION 'Magia conhecida inexistente, nível inválido ou incompatível: %',v_spell_id;
    END IF;
    IF coalesce((SELECT (slots_by_level -> (v_level-1) ->> v_spell_level)::integer
                   FROM public.srd_spell_progressions WHERE class_key=v_class),0)=0 THEN
      RAISE EXCEPTION 'Círculo não acessível neste nível: %',v_spell_id;
    END IF;
    IF v_score < 10+v_spell_level AND NOT (v_class='wizard' AND v_level=1 AND v_spell_level IN (0,1)) THEN RAISE EXCEPTION 'Atributo insuficiente para conhecer a magia: %',v_spell_id; END IF;
    IF v_class='wizard' AND public._srd35_school_key(v_spell.escola)=ANY(ARRAY(SELECT jsonb_array_elements_text(v_prohibited))) THEN
      RAISE EXCEPTION 'O Mago não pode conhecer magias de escola proibida: %',v_spell_id;
    END IF;
    v_known_out := v_known_out || to_jsonb(v_spell_id);
  END LOOP;
  -- Histórico das duas magias gratuitas que o Mago aprende em cada nível.
  -- Magias copiadas são registradas no grimório, mas não consomem essa cota.
  v_learned_by_level := coalesce(p_estado->'aprendidas_por_nivel', v_old->'aprendidas_por_nivel', '{}'::jsonb);
  IF jsonb_typeof(v_learned_by_level) <> 'object' THEN
    RAISE EXCEPTION 'aprendidas_por_nivel deve ser um objeto por nível';
  END IF;
  FOR v_key,v_learned_entry IN SELECT key,value FROM jsonb_each(v_learned_by_level) LOOP
    IF v_key !~ '^[0-9]+$' OR v_key::integer < 2 OR v_key::integer > 20 OR v_key::integer > v_level THEN
      RAISE EXCEPTION 'Nível inválido em aprendidas_por_nivel: %',v_key;
    END IF;
    IF jsonb_typeof(v_learned_entry) <> 'array' THEN
      RAISE EXCEPTION 'Cada nível deve conter uma lista de magias gratuitas';
    END IF;
    IF jsonb_array_length(v_learned_entry) > 2 THEN
      RAISE EXCEPTION 'Cada nível pode conter no máximo duas magias gratuitas';
    END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_learned_entry) AS x(value) WHERE jsonb_typeof(x.value) <> 'string') THEN
      RAISE EXCEPTION 'IDs de magias aprendidas por nível devem ser textos';
    END IF;
    IF (SELECT count(*) FROM jsonb_array_elements_text(v_learned_entry) AS x(id)) <>
       (SELECT count(DISTINCT id) FROM jsonb_array_elements_text(v_learned_entry) AS x(id)) THEN
      RAISE EXCEPTION 'Há magias duplicadas no registro de progressão do nível %',v_key;
    END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_learned_entry) AS x(id) WHERE NOT (v_known ? x.id)) THEN
      RAISE EXCEPTION 'Toda magia aprendida por progressão precisa constar no grimório';
    END IF;
    IF v_class <> 'wizard' AND jsonb_array_length(v_learned_entry) > 0 THEN
      RAISE EXCEPTION 'O histórico de magias gratuitas por nível é exclusivo do Mago';
    END IF;
    IF EXISTS (
      SELECT 1
        FROM jsonb_array_elements_text(v_learned_entry) AS x(id)
        JOIN public.srd_spells sp ON sp.id=x.id
       WHERE NOT public._srd35_spell_class_ok(sp.classes,'wizard')
          OR coalesce((SELECT (slots_by_level -> (v_key::integer-1) ->> public._srd35_spell_level_for_class(sp.nivel,'wizard',sp.circulo))::integer
                         FROM public.srd_spell_progressions WHERE class_key='wizard'),0)=0
          OR v_score < 10+public._srd35_spell_level_for_class(sp.nivel,'wizard',sp.circulo)
    ) THEN
      RAISE EXCEPTION 'Magia registrada em nível no qual ainda não era acessível: %',v_key;
    END IF;

    -- Um Mago especialista deve aprender ao menos uma magia da escola
    -- especializada entre as duas magias gratuitas de cada nível adquirido.
    IF v_class='wizard'
       AND v_specialization <> 'universalista'
       AND jsonb_array_length(v_learned_entry)>0
       AND NOT EXISTS (
         SELECT 1
           FROM jsonb_array_elements_text(v_learned_entry) AS x(id)
           JOIN public.srd_spells sp ON sp.id=x.id
          WHERE public._srd35_school_key(sp.escola)=v_specialization
       ) THEN
      RAISE EXCEPTION 'O Mago especialista deve aprender ao menos uma magia da escola especializada no nível %.',v_key;
    END IF;
  END LOOP;
  -- Todo nível de Mago acima do 1º concede exatamente duas magias gratuitas.
  IF v_class='wizard' THEN
    FOR v_required_learning_level IN 2..v_level LOOP
      v_learned_entry := v_learned_by_level -> v_required_learning_level::text;
      IF jsonb_typeof(v_learned_entry) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Registre exatamente duas magias gratuitas do nível % antes de salvar o grimório.',v_required_learning_level;
      ELSIF jsonb_array_length(v_learned_entry) <> 2 THEN
        RAISE EXCEPTION 'O Mago deve registrar exatamente duas magias gratuitas no nível % antes de salvar o grimório.',v_required_learning_level;
      END IF;
    END LOOP;
  END IF;
  SELECT count(*) INTO v_learned_total FROM (
    SELECT jsonb_array_elements_text(value) AS spell_id FROM jsonb_each(v_learned_by_level)
  ) learned;
  IF v_learned_total <> (SELECT count(DISTINCT spell_id) FROM (
    SELECT jsonb_array_elements_text(value) AS spell_id FROM jsonb_each(v_learned_by_level)
  ) all_learned) THEN
    RAISE EXCEPTION 'Uma magia não pode ser registrada como aprendizado gratuito em mais de um nível';
  END IF;
  IF v_class IN ('sorcerer','bard') THEN
    SELECT known_by_level -> (v_level-1) INTO v_known_limits
      FROM public.srd_spell_progressions WHERE class_key=v_class;
    FOR v_circle IN 0..9 LOOP
      SELECT count(*) INTO v_count_known
        FROM jsonb_array_elements_text(v_known) AS k(spell_id)
        JOIN public.srd_spells sp ON sp.id=k.spell_id WHERE public._srd35_spell_level_for_class(sp.nivel,v_class,sp.circulo)=v_circle;
      v_capacity := GREATEST(0,COALESCE((v_known_limits ->> v_circle)::integer,0));
      IF v_count_known > v_capacity THEN RAISE EXCEPTION 'Magias conhecidas excedem o limite do círculo %',v_circle; END IF;
    END LOOP;
  ELSIF v_usos <> '{}'::jsonb THEN
    RAISE EXCEPTION 'O mapa usos só é aceito para Bardo e Feiticeiro';
  END IF;
  IF v_class IN ('sorcerer','bard') AND ((SELECT count(*) FROM jsonb_object_keys(v_usos))>0 OR (SELECT count(*) FROM jsonb_object_keys(coalesce(v_old->'usos','{}'::jsonb)))>0) THEN
    FOR v_key,v_count_value IN
      SELECT k, greatest(coalesce((v_usos->>k)::integer,0),coalesce((v_old->'usos'->>k)::integer,0))
        FROM (SELECT key AS k FROM jsonb_each(v_usos)
              UNION SELECT key AS k FROM jsonb_each(coalesce(v_old->'usos','{}'::jsonb))) AS all_keys
    LOOP
      IF v_key !~ '^(0|[1-9])$' OR v_count_value<0 THEN RAISE EXCEPTION 'Usos deve mapear círculos 0..9 a inteiros não negativos'; END IF;
      v_circle := v_key::integer;
      IF coalesce((SELECT (slots_by_level -> (v_level-1) ->> v_circle)::integer
                     FROM public.srd_spell_progressions WHERE class_key=v_class),0)=0
         OR v_count_value > GREATEST(0,public._srd35_slots(v_class,v_level,v_score,v_circle)) THEN
        RAISE EXCEPTION 'Usos excedem os espaços diários no círculo %',v_circle;
      END IF;
      v_usos_out := jsonb_set(v_usos_out,ARRAY[v_key],to_jsonb(v_count_value),true);
    END LOOP;
  END IF;
  FOR v_entry IN SELECT value FROM jsonb_array_elements(v_prepared) LOOP
    v_spell_id := v_entry->>'spell_id';
    IF v_spell_id IS NULL OR jsonb_typeof(v_entry->'slot_level') <> 'number'
       OR jsonb_typeof(v_entry->'expended') <> 'boolean' THEN
      RAISE EXCEPTION 'Cada preparado requer spell_id, slot_level inteiro e expended boolean';
    END IF;
    IF (v_entry->>'slot_level') !~ '^(0|[1-9])$' THEN RAISE EXCEPTION 'slot_level deve estar entre 0 e 9'; END IF;
    v_slot := (v_entry->>'slot_level')::integer;
    SELECT id,circulo,classes,escola,nivel INTO v_spell FROM public.srd_spells WHERE id=v_spell_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Magia preparada inexistente, nível/slot inválido ou incompatível: %',v_spell_id; END IF;
    v_spell_level:=public._srd35_spell_level_for_class(v_spell.nivel,v_class,v_spell.circulo);
    IF v_spell_level NOT BETWEEN 0 AND 9 OR v_slot < v_spell_level
       OR NOT public._srd35_spell_class_ok(v_spell.classes,v_class) THEN
      RAISE EXCEPTION 'Magia preparada inexistente, nível/slot inválido ou incompatível: %',v_spell_id;
    END IF;
    IF v_class IN ('sorcerer','bard') THEN RAISE EXCEPTION 'Bardo e Feiticeiro usam conhecidas/usos, não preparam magias'; END IF;
    IF v_class='wizard' AND NOT (v_known ? v_spell_id) THEN
      RAISE EXCEPTION 'Mago só pode preparar magias conhecidas/no grimório: %',v_spell_id;
    END IF;
    IF v_class='wizard' AND public._srd35_school_key(v_spell.escola)=ANY(ARRAY(SELECT jsonb_array_elements_text(v_prohibited))) THEN
      RAISE EXCEPTION 'O Mago não pode preparar magias de escola proibida: %',v_spell_id;
    END IF;
    IF coalesce((SELECT (slots_by_level -> (v_level-1) ->> v_spell_level)::integer
                   FROM public.srd_spell_progressions WHERE class_key=v_class),0)=0 THEN
      RAISE EXCEPTION 'Círculo da magia não acessível neste nível: %',v_spell_id;
    END IF;
    IF v_score < 10+v_spell_level THEN RAISE EXCEPTION 'Atributo insuficiente para preparar a magia: %',v_spell_id; END IF;
    IF v_class='wizard' AND (
      coalesce((SELECT (slots_by_level -> (v_level-1) ->> v_slot)::integer
                  FROM public.srd_spell_progressions WHERE class_key=v_class),0)=0
      OR v_score < 10+v_slot
    ) THEN
      RAISE EXCEPTION 'O círculo escolhido para preparar a magia não está acessível neste nível/atributo: %',v_spell_id;
    END IF;
    v_prepared_out := v_prepared_out || jsonb_build_array(jsonb_build_object(
      'spell_id',v_spell_id,'slot_level',v_slot,'expended',CASE WHEN v_class IN ('wizard','druid') THEN false ELSE coalesce((v_entry->>'expended')::boolean,false) END));
  END LOOP;
  -- Domain slots are a separate daily slot, one per accessible circle for clerics.
  IF v_class='cleric' THEN
    IF (SELECT count(*) FROM jsonb_array_elements(v_domain_input)) <>
       (SELECT count(DISTINCT (value->>'slot_level')::integer) FROM jsonb_array_elements(v_domain_input)) THEN
      RAISE EXCEPTION 'Há mais de uma preparação no mesmo espaço de domínio';
    END IF;
    FOR v_entry IN SELECT value FROM jsonb_array_elements(v_domain_input) LOOP
      v_domain_id:=v_entry->>'domain_id'; v_domain_spell_id:=v_entry->>'spell_id';
      IF v_domain_id IS NULL OR v_domain_spell_id IS NULL
         OR jsonb_typeof(v_entry->'slot_level')<>'number'
         OR jsonb_typeof(v_entry->'expended')<>'boolean'
         OR (v_entry->>'slot_level') !~ '^[1-9]$' THEN
        RAISE EXCEPTION 'Cada espaço de domínio requer domain_id, spell_id, círculo 1..9 e expended';
      END IF;
      v_domain_level:=(v_entry->>'slot_level')::integer;
      SELECT EXISTS (
        SELECT 1 FROM public.srd_character_domain_choices choice
        JOIN public.srd_domain_spells ds USING (domain_id)
        WHERE choice.character_id::text=p_character_id AND choice.domain_id=v_domain_id
          AND ds.spell_id=v_domain_spell_id AND ds.spell_level=v_domain_level
      ) INTO v_has_domain;
      IF NOT v_has_domain THEN RAISE EXCEPTION 'A magia não pertence a um domínio escolhido ou círculo informado'; END IF;
      IF coalesce((SELECT (slots_by_level -> (v_level-1) ->> v_domain_level)::integer
                     FROM public.srd_spell_progressions WHERE class_key='cleric'),0)=0
         OR v_score < 10+v_domain_level THEN
        RAISE EXCEPTION 'O círculo de domínio não está acessível para este nível/atributo';
      END IF;
      v_domain_expended:=coalesce((v_entry->>'expended')::boolean,false);
      IF EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(v_old->'dominio_preparadas','[]'::jsonb)) old_slot
                   WHERE (old_slot->>'slot_level')::integer=v_domain_level
                     AND coalesce((old_slot->>'expended')::boolean,false)) THEN
        v_domain_expended:=true;
      END IF;
      v_domain_out:=v_domain_out||jsonb_build_array(jsonb_build_object(
        'domain_id',v_domain_id,'spell_id',v_domain_spell_id,'slot_level',v_domain_level,'expended',v_domain_expended));
    END LOOP;
    -- A spent domain slot cannot be restored by changing its spell; only a daily rest resets it.
    FOR v_entry IN SELECT value FROM jsonb_array_elements(coalesce(v_old->'dominio_preparadas','[]'::jsonb)) old_slot(value)
      WHERE coalesce((value->>'expended')::boolean,false) LOOP
      IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_domain_out) x(value)
                     WHERE (value->>'slot_level')::integer=(v_entry->>'slot_level')::integer) THEN
        v_domain_out:=v_domain_out||jsonb_build_array(v_entry);
      END IF;
    END LOOP;
  END IF;
  -- Preserve previously expended slots by occurrence of the same spell/slot pair.
  FOR v_count IN 0..jsonb_array_length(v_prepared_out)-1 LOOP
    v_entry := v_prepared_out -> v_count;
    v_spell_id := v_entry->>'spell_id'; v_slot := (v_entry->>'slot_level')::integer;
    v_slot_key := v_spell_id || ':' || v_slot::text;
    SELECT count(*) INTO v_new_ordinal FROM jsonb_array_elements(v_prepared_out) WITH ORDINALITY q(value,ord)
      WHERE value->>'spell_id'=v_spell_id AND (value->>'slot_level')::integer=v_slot AND ord<=v_count+1;
    SELECT count(*) INTO v_old_expended FROM jsonb_array_elements(coalesce(v_old->'preparadas','[]'::jsonb)) q(value)
      WHERE value->>'spell_id'=v_spell_id AND (value->>'slot_level')::integer=v_slot
        AND coalesce((value->>'expended')::boolean,false);
    IF v_class NOT IN ('wizard','druid') AND v_new_ordinal<=v_old_expended THEN
      v_prepared_out := jsonb_set(v_prepared_out,ARRAY[v_count::text,'expended'],'true'::jsonb,true);
    END IF;
  END LOOP;
  -- Preserve previously expended slots even if the client submits a different spell list.
  FOR v_entry IN SELECT value FROM jsonb_array_elements(coalesce(v_old->'preparadas','[]'::jsonb)) q(value)
    WHERE coalesce((value->>'expended')::boolean,false)
  LOOP
    v_spell_id:=v_entry->>'spell_id'; v_slot:=(v_entry->>'slot_level')::integer;
    SELECT count(*) INTO v_old_expended FROM jsonb_array_elements(coalesce(v_old->'preparadas','[]'::jsonb)) q(value)
      WHERE value->>'spell_id'=v_spell_id AND (value->>'slot_level')::integer=v_slot
        AND coalesce((value->>'expended')::boolean,false);
    SELECT count(*) INTO v_new_ordinal FROM jsonb_array_elements(v_prepared_out) q(value)
      WHERE value->>'spell_id'=v_spell_id AND (value->>'slot_level')::integer=v_slot
        AND coalesce((value->>'expended')::boolean,false);
    IF v_class NOT IN ('wizard','druid') AND v_new_ordinal<v_old_expended THEN
      v_prepared_out:=v_prepared_out||jsonb_build_array(jsonb_set(v_entry,'{expended}','true'::jsonb,true));
    END IF;
  END LOOP;
  FOR v_circle IN 0..9 LOOP
    SELECT count(*) INTO v_count FROM jsonb_array_elements(v_prepared_out) e
      WHERE (e->>'slot_level')::integer=v_circle;
    v_base_capacity := GREATEST(0,public._srd35_slots(v_class,v_level,v_score,v_circle));
    v_capacity := v_base_capacity;
    IF v_class='wizard' AND v_specialization<>'universalista' AND v_base_capacity>0 THEN v_capacity:=v_base_capacity+1; END IF;
    IF v_class NOT IN ('wizard','druid') AND v_count>v_capacity THEN RAISE EXCEPTION 'Preparadas excedem espaços diários do círculo % (% > %)',v_circle,v_count,v_capacity; END IF;
  END LOOP;
  UPDATE public.srd_character_sheets
     SET magias_preparadas=jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level)
   WHERE character_id::text=p_character_id;
  RETURN jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level);
END
$function$
;
CREATE OR REPLACE FUNCTION priv.concluir_avanco_nivel_personagem_srd(p_campaign_id bigint, p_character_id text, p_hit_die_roll integer, p_skill_ranks jsonb DEFAULT '{}'::jsonb, p_feats jsonb DEFAULT '[]'::jsonb, p_attribute text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'priv', 'pg_temp'
AS $function$
DECLARE
  v_owner UUID;
  v_campaign BIGINT;
  v_xp INTEGER;
  v_pending INTEGER;
  v_level INTEGER;
  v_next_level INTEGER;
  v_required_level INTEGER;
  v_class public.srd_classes%ROWTYPE;
  v_race public.srd_races%ROWTYPE;
  v_sheet public.srd_character_sheets%ROWTYPE;
  v_attrs JSONB;
  v_skill_state JSONB;
  v_feat_state JSONB;
  v_class_skills JSONB;
  v_skill RECORD;
  v_skill_id TEXT;
  v_skill_name TEXT;
  v_is_class_skill BOOLEAN;
  v_old_rank NUMERIC;
  v_added_rank NUMERIC;
  v_new_rank NUMERIC;
  v_max_rank NUMERIC;
  v_skill_points INTEGER;
  v_spent NUMERIC := 0;
  v_skill_cost NUMERIC;
  v_con_mod INTEGER;
  v_con_mod_old INTEGER;
  v_int_mod INTEGER;
  v_int_mod_old INTEGER;
  v_die INTEGER;
  v_hit_die_roll INTEGER;
  v_hp_gain INTEGER;
  v_hp_delta INTEGER;
  v_hp_max INTEGER;
  v_hp_current INTEGER;
  v_general_feats INTEGER := 0;
  v_bonus_kind TEXT := NULL;
  v_choice_count INTEGER := 0;
  v_choice RECORD;
  v_feat public.srd_feats%ROWTYPE;
  v_feat_id TEXT;
  v_req JSONB;
  v_req_item TEXT;
  v_owned_ids TEXT[] := ARRAY[]::TEXT[];
  v_selected_ids TEXT[] := ARRAY[]::TEXT[];
  v_feat_parameter TEXT;
  v_feat_type TEXT;
  v_parameter_type TEXT;
  v_owned_parameter TEXT;
  v_param_key TEXT;
  v_param_expected TEXT;
  v_weapon_name TEXT;
  v_weapon_details JSONB;
  v_weapon_prof TEXT;
  v_has_proficiency BOOLEAN;
  v_conditional RECORD;
  v_bab INTEGER;
  v_caster_level INTEGER;
  v_minimum INTEGER;
  v_json_value JSONB;
  v_feature_names JSONB := '[]'::jsonb;
  v_human BOOLEAN;
  v_learning_level INTEGER;
  v_learning_entry JSONB;
  v_learning_by_level JSONB;
  v_class_skill_spend_delta JSONB := '{}'::jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'É necessário estar autenticado.';
  END IF;
  IF p_campaign_id IS NULL OR NULLIF(BTRIM(p_character_id),'') IS NULL THEN
    RAISE EXCEPTION 'Campanha e personagem são obrigatórios.';
  END IF;
  IF p_skill_ranks IS NULL OR jsonb_typeof(p_skill_ranks) <> 'object' THEN
    RAISE EXCEPTION 'As graduações de perícia precisam ser um objeto JSON.';
  END IF;
  IF p_feats IS NULL OR jsonb_typeof(p_feats) <> 'array' THEN
    RAISE EXCEPTION 'As escolhas de talentos precisam ser uma lista.';
  END IF;

  SELECT c.user_id,c.campaign_id,c.xp
    INTO v_owner,v_campaign,v_xp
    FROM public.characters c
   WHERE c.id::text=BTRIM(p_character_id)
   FOR UPDATE;
  IF NOT FOUND OR v_campaign IS DISTINCT FROM p_campaign_id THEN
    RAISE EXCEPTION 'Personagem não encontrado nesta campanha.';
  END IF;
  IF v_owner IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Somente o dono da ficha pode aplicar seu avanço de nível.';
  END IF;

  SELECT s.* INTO v_sheet
    FROM public.srd_character_sheets s
   WHERE s.character_id::text=BTRIM(p_character_id)
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ficha D&D 3.5 não encontrada.'; END IF;

  v_level:=GREATEST(1,COALESCE(v_sheet.nivel,1));
  v_pending:=GREATEST(0,COALESCE(v_sheet.niveis_pendentes,0));
  IF v_pending<1 THEN RAISE EXCEPTION 'Não há nível pendente para aplicar.'; END IF;
  IF v_level>=20 THEN RAISE EXCEPTION 'O personagem já atingiu o nível máximo 20.'; END IF;
  v_required_level:=LEAST(20,public.nivel_de_xp(GREATEST(0,COALESCE(v_xp,v_sheet.xp,0))));
  v_next_level:=v_level+1;
  IF v_required_level<v_next_level THEN
    RAISE EXCEPTION 'O XP atual ainda não libera o próximo nível.';
  END IF;

  SELECT c.* INTO v_class FROM public.srd_classes c WHERE c.id=v_sheet.classe_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Classe SRD da ficha não encontrada.'; END IF;
  SELECT r.* INTO v_race FROM public.srd_races r WHERE r.id=v_sheet.raca_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Raça SRD da ficha não encontrada.'; END IF;

  -- Bloqueia novo avanço enquanto faltarem as duas magias gratuitas de algum nível anterior do Mago.
  IF public._srd35_class_key(v_class.nome)='wizard' AND v_level>=2 THEN
    v_learning_by_level:=COALESCE(v_sheet.magias_preparadas->'aprendidas_por_nivel','{}'::jsonb);
    IF jsonb_typeof(v_learning_by_level) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'O histórico de magias gratuitas do Mago está inválido.';
    END IF;
    FOR v_learning_level IN 2..v_level LOOP
      v_learning_entry:=v_learning_by_level->v_learning_level::text;
      IF jsonb_typeof(v_learning_entry) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Antes de avançar, registre as duas magias gratuitas do Mago no nível %.',v_learning_level;
      ELSIF jsonb_array_length(v_learning_entry)<>2 THEN
        RAISE EXCEPTION 'Antes de avançar, registre exatamente duas magias gratuitas do Mago no nível %.',v_learning_level;
      END IF;
    END LOOP;
  END IF;

  v_die:=GREATEST(1,COALESCE(v_class.dado_vida,0));
  IF p_hit_die_roll IS NULL OR p_hit_die_roll < 1 OR p_hit_die_roll > v_die THEN
    RAISE EXCEPTION 'O resultado manual do dado de vida deve estar entre 1 e %.',v_die;
  END IF;
  v_hit_die_roll:=p_hit_die_roll;

  v_attrs:=COALESCE(v_sheet.atributos,'{}'::jsonb);
  -- Sheet attributes already include racial adjustments; never apply them twice.
  v_con_mod_old:=FLOOR((COALESCE(NULLIF(v_attrs->>'CON','')::numeric,10)-10)/2)::integer;
  v_int_mod_old:=FLOOR((COALESCE(NULLIF(v_attrs->>'INT','')::numeric,10)-10)/2)::integer;
  v_human:=public.srd35_normalizar_parametro_talento(v_race.id||' '||v_race.nome) LIKE '%humano%';

  -- Apply the character-level ability increase before validating feats and calculating skill points.
  IF MOD(v_next_level,4)=0 THEN
    IF p_attribute NOT IN ('FOR','DES','CON','INT','SAB','CAR') THEN
      RAISE EXCEPTION 'Escolha um atributo para receber +1 neste nível.';
    END IF;
    v_attrs:=jsonb_set(v_attrs,ARRAY[p_attribute],to_jsonb(COALESCE(NULLIF(v_attrs->>p_attribute,'')::integer,10)+1),true);
  ELSIF NULLIF(BTRIM(COALESCE(p_attribute,'')),'') IS NOT NULL THEN
    RAISE EXCEPTION 'Este nível não concede aumento de atributo.';
  END IF;
  v_con_mod:=FLOOR((COALESCE(NULLIF(v_attrs->>'CON','')::numeric,10)-10)/2)::integer;
  v_int_mod:=FLOOR((COALESCE(NULLIF(v_attrs->>'INT','')::numeric,10)-10)/2)::integer;

  -- INT increases apply retroactively to all class-level skill point awards.
  v_skill_points:=GREATEST(1,COALESCE(v_class.pericias_por_nivel,0)+v_int_mod)
    +(CASE WHEN v_human THEN 1 ELSE 0 END)
    +GREATEST(0,v_int_mod-v_int_mod_old)*v_level;
  v_skill_state:=COALESCE(v_sheet.pericias,'{}'::jsonb);
  v_class_skills:=COALESCE(v_class.pericias_classe,'[]'::jsonb);

  FOR v_skill IN
    SELECT e.key AS id,e.value AS amount,s.id AS skill_id,s.nome,s.treinada_apenas
      FROM jsonb_each(p_skill_ranks) e
      LEFT JOIN public.srd_skills s ON s.id=e.key
  LOOP
    v_skill_id:=v_skill.id;
    IF v_skill.skill_id IS NULL THEN RAISE EXCEPTION 'Perícia não encontrada: %.',v_skill_id; END IF;
    IF jsonb_typeof((p_skill_ranks->v_skill_id))<>'number' THEN
      RAISE EXCEPTION 'Graduação inválida para a perícia %.',v_skill.nome;
    END IF;
    v_added_rank:=(p_skill_ranks->>v_skill_id)::numeric;
    IF v_added_rank<0 OR v_added_rank<>round(v_added_rank*2)/2 THEN
      RAISE EXCEPTION 'Graduações para % devem ser incrementos positivos de 0,5.',v_skill.nome;
    END IF;
    IF v_added_rank=0 THEN CONTINUE; END IF;

    v_skill_name:=public.srd35_normalizar_parametro_talento(v_skill.nome);
    v_is_class_skill:=EXISTS (
      SELECT 1
        FROM jsonb_array_elements_text(v_class_skills) AS class_skill(name)
       WHERE public.srd35_normalizar_parametro_talento(class_skill.name)=v_skill_name
    ) OR (
      EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(v_class_skills) AS class_skill(name)
         WHERE public.srd35_normalizar_parametro_talento(class_skill.name)='conhecimentoqualquer'
      )
      AND v_skill.nome ILIKE 'Conhecimento%'
    );
    IF v_skill_id='srd35_skill_speak_language' AND v_added_rank<>trunc(v_added_rank) THEN
      RAISE EXCEPTION 'Falar Idioma é comprado em graduações inteiras.';
    END IF;
    IF v_is_class_skill AND v_added_rank<>trunc(v_added_rank) THEN
      RAISE EXCEPTION 'A perícia de classe % exige graduações inteiras.',v_skill.nome;
    END IF;

    v_old_rank:=COALESCE(NULLIF(v_skill_state->>v_skill_id,'')::numeric,0);
    v_new_rank:=v_old_rank+v_added_rank;
    IF v_skill_id<>'srd35_skill_speak_language' THEN
      v_max_rank:=CASE WHEN v_is_class_skill THEN v_next_level+3 ELSE (v_next_level+3)/2.0 END;
      IF v_new_rank>v_max_rank THEN
        RAISE EXCEPTION 'O máximo de graduações em % no nível % é %.',v_skill.nome,v_next_level,v_max_rank;
      END IF;
    END IF;
    v_skill_cost:=CASE WHEN v_is_class_skill OR v_skill_id='srd35_skill_speak_language' THEN 1 ELSE 2 END;
    v_spent:=v_spent+(v_added_rank*v_skill_cost);
    v_class_skill_spend_delta:=jsonb_set(v_class_skill_spend_delta,ARRAY[v_skill_id],to_jsonb(COALESCE(NULLIF(v_class_skill_spend_delta->>v_skill_id,'')::numeric,0)+(v_added_rank*v_skill_cost)),true);
    v_skill_state:=jsonb_set(v_skill_state,ARRAY[v_skill_id],to_jsonb(v_new_rank),true);
  END LOOP;
  IF v_spent>v_skill_points THEN
    RAISE EXCEPTION 'Pontos de perícia excedidos: % de %.',v_spent,v_skill_points;
  ELSIF v_spent<v_skill_points THEN
    RAISE EXCEPTION 'Distribua todos os pontos de perícia: % de %.',v_spent,v_skill_points;
  END IF;

  -- One general feat at each 3rd character level.
  IF MOD(v_next_level,3)=0 THEN v_general_feats:=1; END IF;
  IF (v_class.id IN ('guerreiro','fighter') OR v_class.class_key='fighter') AND MOD(v_next_level,2)=0 THEN
    v_bonus_kind:='fighter';
  ELSIF (v_class.id IN ('mago','wizard') OR v_class.class_key='wizard') AND v_next_level IN (5,10,15,20) THEN
    v_bonus_kind:='wizard';
  ELSIF (v_class.id IN ('monge','monk') OR v_class.class_key='monk') AND v_next_level IN (2,6) THEN
    v_bonus_kind:='monk';
  END IF;

  v_choice_count:=v_general_feats+CASE WHEN v_bonus_kind IS NULL THEN 0 ELSE 1 END;
  IF jsonb_array_length(p_feats)<>v_choice_count THEN
    RAISE EXCEPTION 'Este nível exige % escolha(s) de talento.',v_choice_count;
  END IF;
  v_feat_state:=CASE WHEN jsonb_typeof(v_sheet.talentos)='array' THEN v_sheet.talentos ELSE '[]'::jsonb END;
  SELECT COALESCE(array_agg(value->>'id'),'{}'::text[]) INTO v_owned_ids
    FROM jsonb_array_elements(v_feat_state) AS existing(value)
   WHERE value->>'id' IS NOT NULL;

  FOR v_choice IN SELECT value,ord FROM jsonb_array_elements(p_feats) WITH ORDINALITY AS choices(value,ord) ORDER BY ord LOOP
    IF jsonb_typeof(v_choice.value)<>'object' THEN RAISE EXCEPTION 'Escolha de talento inválida.'; END IF;
    v_feat_id:=NULLIF(BTRIM(v_choice.value->>'id'),'');
    v_feat_parameter:=BTRIM(COALESCE(v_choice.value->>'parametro',''));
    v_feat_type:=CASE WHEN v_choice.ord<=v_general_feats THEN 'general' ELSE COALESCE(v_choice.value->>'choice_type','') END;
    IF v_feat_id IS NULL THEN RAISE EXCEPTION 'Selecione todos os talentos exigidos.'; END IF;
    SELECT f.* INTO v_feat FROM public.srd_feats f WHERE f.id=v_feat_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Talento não encontrado: %.',v_feat_id; END IF;
    v_req:=COALESCE(v_feat.requisitos,'{}'::jsonb);
    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_feat_state) AS existing(value)
       WHERE existing.value->>'id'=v_feat_id
         AND (
           NOT COALESCE((v_req->>'repeatable')::boolean,false)
           OR (
             v_req->>'repeatable_mode'='different_parameter'
             AND public.srd35_normalizar_parametro_talento(COALESCE(existing.value->>'parametro',''))
                 = public.srd35_normalizar_parametro_talento(COALESCE(v_feat_parameter,''))
           )
         )
    ) THEN
      RAISE EXCEPTION 'Este talento já foi escolhido com a mesma opção ou não permite repetição: %.',v_feat.nome;
    END IF;

    IF v_feat_type='general' THEN
      IF COALESCE(v_req->>'type','General')<>'General' THEN
        RAISE EXCEPTION 'Escolha um talento geral para esta seleção.';
      END IF;
    ELSIF v_feat_type='fighter' AND v_bonus_kind='fighter' THEN
      IF v_feat_id NOT IN (
        'srd35_feat_blind_fight','srd35_feat_cleave','srd35_feat_combat_expertise','srd35_feat_deflect_arrows',
        'esquiva','srd35_feat_far_shot','srd35_feat_great_cleave','srd35_feat_improved_bull_rush',
        'srd35_feat_improved_critical','srd35_feat_improved_disarm','srd35_feat_improved_feint',
        'srd35_feat_improved_grapple','iniciativa_aprimorada','srd35_feat_improved_overrun',
        'srd35_feat_improved_precise_shot','srd35_feat_improved_shield_bash','srd35_feat_improved_sunder',
        'srd35_feat_improved_trip','srd35_feat_improved_two_weapon_fighting','srd35_feat_manyshot',
        'srd35_feat_mobility','srd35_feat_mounted_archery','srd35_feat_mounted_combat',
        'srd35_feat_point_blank_shot','ataque_poderoso','srd35_feat_precise_shot','srd35_feat_quick_draw',
        'srd35_feat_rapid_reload','srd35_feat_rapid_shot','srd35_feat_ride_by_attack',
        'srd35_feat_shot_on_the_run','srd35_feat_spring_attack','srd35_feat_spirited_charge',
        'srd35_feat_trample','srd35_feat_two_weapon_fighting','srd35_feat_weapon_finesse',
        'foco_em_arma','srd35_feat_weapon_specialization','srd35_feat_greater_weapon_focus',
        'srd35_feat_greater_weapon_specialization','srd35_feat_whirlwind_attack',
        'srd35_feat_improved_unarmed_strike','reflexos_de_combate','srd35_feat_stunning_fist'
      ) THEN RAISE EXCEPTION 'Este talento não está na lista de talentos adicionais do Guerreiro.'; END IF;
    ELSIF v_feat_type='wizard' AND v_bonus_kind='wizard' THEN
      -- SRD 3.5: wizard bonus feats are limited to Item Creation, Metamagic, or Spell Mastery.
      IF COALESCE(v_req->>'type','General') NOT IN ('Item Creation','Metamagic')
         AND v_feat_id<>'srd35_feat_spell_mastery' THEN
        RAISE EXCEPTION 'Talento adicional de Mago deve ser de criação de itens, metamágico ou Maestria em Magia.';
      END IF;
    ELSIF v_feat_type='monk' AND v_bonus_kind='monk' THEN
      IF NOT (
        (v_next_level=2 AND v_feat_id IN ('reflexos_de_combate','srd35_feat_deflect_arrows'))
        OR (v_next_level=6 AND v_feat_id IN ('srd35_feat_improved_disarm','srd35_feat_improved_trip'))
      ) THEN RAISE EXCEPTION 'Este talento não é uma opção de talento adicional de Monge neste nível.'; END IF;
    ELSE
      RAISE EXCEPTION 'Tipo de escolha de talento incompatível com a progressão desta classe.';
    END IF;

    -- Repetições válidas já foram verificadas contra v_feat_state e repeatable_mode.
    -- Monk bonus-feat lists explicitly waive each feat's normal prerequisites.
    IF v_feat_type<>'monk' THEN
    FOR v_req_item IN SELECT value FROM jsonb_array_elements_text(COALESCE(v_req->'feat_ids','[]'::jsonb)) AS reqs(value) LOOP
      IF NOT (v_req_item=ANY(v_owned_ids)) THEN
        RAISE EXCEPTION 'O talento % exige o pré-requisito %.',v_feat.nome,v_req_item;
      END IF;
    END LOOP;

    IF COALESCE(NULLIF(v_req->>'for_min','')::integer,0)>COALESCE(NULLIF(v_attrs->>'FOR','')::integer,10)
      OR COALESCE(NULLIF(v_req->>'des_min','')::integer,0)>COALESCE(NULLIF(v_attrs->>'DES','')::integer,10)
      OR COALESCE(NULLIF(v_req->>'con_min','')::integer,0)>COALESCE(NULLIF(v_attrs->>'CON','')::integer,10)
      OR COALESCE(NULLIF(v_req->>'int_min','')::integer,0)>COALESCE(NULLIF(v_attrs->>'INT','')::integer,10)
      OR COALESCE(NULLIF(v_req->>'sab_min','')::integer,0)>COALESCE(NULLIF(v_attrs->>'SAB','')::integer,10)
      OR COALESCE(NULLIF(v_req->>'car_min','')::integer,0)>COALESCE(NULLIF(v_attrs->>'CAR','')::integer,10) THEN
      RAISE EXCEPTION 'Os atributos atuais não atendem aos pré-requisitos de %.',v_feat.nome;
    END IF;

    v_bab:=CASE
      WHEN COALESCE(v_class.bab_progression,'') IN ('good','bom') THEN v_next_level
      WHEN COALESCE(v_class.bab_progression,'') IN ('average','medium','medio') THEN FLOOR(v_next_level*0.75)::integer
      WHEN COALESCE(v_class.bab_progression,'') IN ('poor','bad','ruim') THEN FLOOR(v_next_level/2.0)::integer
      ELSE COALESCE(v_class.dados_tecnicos->>'bab_nivel_1','0')::integer
    END;
    IF COALESCE(NULLIF(v_req->>'bab_min','')::integer,0)>v_bab THEN
      RAISE EXCEPTION '% exige BBA +%.',v_feat.nome,(v_req->>'bab_min');
    END IF;
    IF COALESCE(NULLIF(v_req->>'character_level_min','')::integer,0)>v_next_level
      OR COALESCE(NULLIF(v_req->>'class_level_min','')::integer,0)>v_next_level
      OR (NULLIF(v_req->>'class_key_required','') IS NOT NULL AND v_req->>'class_key_required' IS DISTINCT FROM v_class.class_key) THEN
      RAISE EXCEPTION 'O nível ou a classe atual ainda não atende aos pré-requisitos de %.',v_feat.nome;
    END IF;

    v_caster_level:=CASE
      WHEN COALESCE(v_class.class_key,'') IN ('wizard','sorcerer','cleric','druid','bard') THEN v_next_level
      WHEN COALESCE(v_class.class_key,'') IN ('paladin','ranger') THEN GREATEST(0,v_next_level-3)
      ELSE 0
    END;
    IF COALESCE(NULLIF(v_req->>'caster_level_min','')::integer,0)>v_caster_level THEN
      RAISE EXCEPTION '% exige nível de conjurador %.',v_feat.nome,(v_req->>'caster_level_min');
    END IF;
    IF v_req ? 'skill_ranks' THEN
      FOR v_skill_id IN SELECT key FROM jsonb_each(v_req->'skill_ranks') LOOP
        IF COALESCE(NULLIF(v_skill_state->>v_skill_id,'')::numeric,0)<COALESCE(NULLIF(v_req->'skill_ranks'->>v_skill_id,'')::numeric,0) THEN
          RAISE EXCEPTION '% exige mais graduações na perícia %.',v_feat.nome,v_skill_id;
        END IF;
      END LOOP;
    END IF;

    v_parameter_type:=COALESCE(NULLIF(v_req->>'parameter_type',''),CASE WHEN v_feat_id='srd35_feat_spell_mastery' THEN 'spell_list' ELSE '' END);
    IF (v_feat.exige_parametro OR v_parameter_type<>'') AND v_feat_parameter='' THEN
      RAISE EXCEPTION 'Informe a escolha exigida pelo talento %.',v_feat.nome;
    END IF;

    -- Validate selected weapon parameters against the SRD weapon catalogue.
    IF v_parameter_type IN ('weapon','weapon_martial','weapon_exotic','crossbow') THEN
      SELECT e.nome,e.detalhes INTO v_weapon_name,v_weapon_details
        FROM public.srd_equipment e
       WHERE public.srd35_equipment_slot(e.categoria,e.nome)='arma'
         AND public.srd35_normalizar_parametro_talento(e.nome)=public.srd35_normalizar_parametro_talento(v_feat_parameter)
       LIMIT 1;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'A arma informada para % não existe no catálogo SRD.',v_feat.nome;
      END IF;
      v_weapon_prof:=priv.srd_weapon_proficiency(v_weapon_details,v_weapon_name);
      IF v_race.id='anao' AND regexp_replace(lower(translate(v_weapon_name,'ã','a')),'[^a-z0-9]+','','g') IN ('waraxedwarven','dwarvenwaraxe','urgroshdwarven','dwarvenurgrosh','machadodeguerraanao','urgroshanao') THEN v_weapon_prof:='martial'; END IF;
      IF v_parameter_type='weapon_martial' AND v_weapon_prof<>'martial' THEN
        RAISE EXCEPTION 'A arma escolhida precisa ser marcial.';
      ELSIF v_parameter_type='weapon_exotic' AND v_weapon_prof<>'exotic' THEN
        RAISE EXCEPTION 'A arma escolhida precisa ser exótica.';
      ELSIF v_parameter_type='crossbow' AND public.srd35_normalizar_parametro_talento(v_weapon_name) NOT IN ('besta de mao','besta leve','besta pesada') THEN
        RAISE EXCEPTION 'Escolha besta de mão, besta leve ou besta pesada.';
      END IF;

      IF COALESCE((v_req->>'weapon_proficiency_required')::boolean,false) THEN
        v_has_proficiency:=EXISTS (
          SELECT 1
            FROM jsonb_array_elements_text(COALESCE(v_class.dados_tecnicos->'proficiencias'->'armas','[]'::jsonb)) AS proficiency(value)
           WHERE public.srd35_normalizar_parametro_talento(proficiency.value)=public.srd35_normalizar_parametro_talento(v_weapon_name)
              OR (public.srd35_normalizar_parametro_talento(proficiency.value)='armas simples' AND v_weapon_prof='simple')
              OR (public.srd35_normalizar_parametro_talento(proficiency.value)='todasasarmassimplesemarciais' AND v_weapon_prof IN ('simple','martial'))
        );
        IF NOT v_has_proficiency THEN
          RAISE EXCEPTION 'A classe não é proficiente com %; não pode escolher % ainda.',v_weapon_name,v_feat.nome;
        END IF;
      END IF;
    END IF;

    -- Conditional ability prerequisites apply only to their listed parameter choices.
    FOR v_conditional IN
      SELECT key,value FROM jsonb_each(COALESCE(v_req->'conditional_ability_min','{}'::jsonb))
    LOOP
      IF EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(COALESCE(v_conditional.value->'parameters','[]'::jsonb)) AS param(value)
         WHERE public.srd35_normalizar_parametro_talento(param.value)=public.srd35_normalizar_parametro_talento(v_feat_parameter)
      ) THEN
        v_minimum:=COALESCE(NULLIF(v_conditional.value->>'minimum','')::integer,0);
        IF COALESCE(NULLIF(v_attrs->>v_conditional.key,'')::integer,10)<v_minimum THEN
          RAISE EXCEPTION 'A escolha % exige % %.',v_feat.nome,v_conditional.key,v_minimum;
        END IF;
      END IF;
    END LOOP;

    -- Com talentos repetíveis, qualquer instância do pré-requisito com a opção
    -- correspondente satisfaz a cadeia; não assumir que a primeira instância é a correta.
    FOR v_param_key,v_param_expected IN
      SELECT key,value FROM jsonb_each_text(COALESCE(v_req->'feat_parameters','{}'::jsonb))
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_feat_state) AS existing(value)
         WHERE existing.value->>'id'=v_param_key
           AND public.srd35_normalizar_parametro_talento(COALESCE(existing.value->>'parametro',''))
               = public.srd35_normalizar_parametro_talento(v_param_expected)
      ) THEN
        RAISE EXCEPTION '% exige que o pré-requisito % use o parâmetro %.',v_feat.nome,v_param_key,v_param_expected;
      END IF;
    END LOOP;
    FOR v_param_key IN
      SELECT jsonb_array_elements_text(COALESCE(v_req->'feat_parameter_matches','[]'::jsonb))
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_feat_state) AS existing(value)
         WHERE existing.value->>'id'=v_param_key
           AND public.srd35_normalizar_parametro_talento(COALESCE(existing.value->>'parametro',''))
               = public.srd35_normalizar_parametro_talento(v_feat_parameter)
           AND public.srd35_normalizar_parametro_talento(v_feat_parameter)<>''
      ) THEN
        RAISE EXCEPTION '% exige o mesmo parâmetro (arma/escola) do talento %.',v_feat.nome,v_param_key;
      END IF;
    END LOOP;

    IF v_parameter_type='spell_list' THEN
      IF v_class.class_key<>'wizard' OR v_int_mod<1 THEN
        RAISE EXCEPTION 'Maestria em Magia exige Mago com modificador positivo de Inteligência.';
      END IF;
      IF cardinality(regexp_split_to_array(v_feat_parameter,'[,;]'))<>v_int_mod THEN
        RAISE EXCEPTION 'Maestria em Magia exige % magia(s) escolhida(s).',v_int_mod;
      END IF;
      IF cardinality(ARRAY(SELECT DISTINCT public.srd35_normalizar_parametro_talento(value) FROM unnest(regexp_split_to_array(v_feat_parameter,'[,;]')) AS spell(value)))<>v_int_mod THEN
        RAISE EXCEPTION 'Não repita uma magia em Maestria em Magia.';
      END IF;
      FOR v_req_item IN SELECT BTRIM(value) FROM unnest(regexp_split_to_array(v_feat_parameter,'[,;]')) AS spell(value) LOOP
        IF NOT EXISTS (
          SELECT 1
            FROM public.srd_character_spellbook book
            JOIN public.srd_spells spell ON spell.id=book.spell_id
           WHERE book.character_id::text=BTRIM(p_character_id)
             AND (book.class_id=v_class.id OR book.class_id=v_class.class_key)
             AND (spell.id=v_req_item OR public.srd35_normalizar_parametro_talento(spell.nome)=public.srd35_normalizar_parametro_talento(v_req_item))
        ) THEN
          RAISE EXCEPTION 'A magia % não consta no grimório deste personagem.',v_req_item;
        END IF;
      END LOOP;
    END IF;

    END IF;

    v_feat_state:=v_feat_state||jsonb_build_array(jsonb_build_object('id',v_feat_id,'parametro',NULLIF(v_feat_parameter,'')));
    v_owned_ids:=array_append(v_owned_ids,v_feat_id);
    v_selected_ids:=array_append(v_selected_ids,v_feat_id);
  END LOOP;

  -- A Constitution modifier increase changes HP for every Hit Die already gained.
  v_hp_gain:=GREATEST(1,v_hit_die_roll+v_con_mod)
    +GREATEST(0,v_con_mod-v_con_mod_old)*v_level;
  v_hp_delta:=v_hp_gain;
  v_hp_max:=GREATEST(1,COALESCE(v_sheet.pv_max,0))+v_hp_delta;
  v_hp_current:=LEAST(v_hp_max,GREATEST(0,COALESCE(v_sheet.pv_atual,v_sheet.pv_max,0))+v_hp_delta);

  SELECT COALESCE(jsonb_agg(jsonb_build_object('name',f.name,'summary',f.summary,'mechanics',f.mechanics) ORDER BY f.feature_key),'[]'::jsonb)
    INTO v_feature_names
    FROM public.srd_class_level_features f
   WHERE f.class_id=v_class.id AND f.class_level=v_next_level;

  UPDATE public.srd_character_sheets
     SET nivel=v_next_level,
         niveis_pendentes=GREATEST(0,v_pending-1),
         pv_max=v_hp_max,
         pv_atual=v_hp_current,
         atributos=v_attrs,
         pericias=v_skill_state,
         talentos=v_feat_state,
         xp=GREATEST(0,COALESCE(v_xp,v_sheet.xp,0))
   WHERE character_id::text=BTRIM(p_character_id);

  INSERT INTO public.srd_character_class_levels
    (character_id,class_id,class_level,taken_at_character_level,hit_points_gained,skill_points_spent)
  VALUES
    (v_sheet.character_id,v_class.id,v_next_level,1,v_hp_gain,v_class_skill_spend_delta)
  ON CONFLICT (character_id,class_id) DO UPDATE
    SET class_level=EXCLUDED.class_level,
        taken_at_character_level=COALESCE(public.srd_character_class_levels.taken_at_character_level,1),
        hit_points_gained=COALESCE(public.srd_character_class_levels.hit_points_gained,0)+v_hp_gain,
        skill_points_spent=(
          SELECT COALESCE(jsonb_object_agg(keys.skill_id,to_jsonb(
            COALESCE(NULLIF(public.srd_character_class_levels.skill_points_spent->>keys.skill_id,'')::numeric,0)
            +COALESCE(NULLIF(v_class_skill_spend_delta->>keys.skill_id,'')::numeric,0)
          )),'{}'::jsonb)
          FROM (
            SELECT key AS skill_id FROM jsonb_each(COALESCE(public.srd_character_class_levels.skill_points_spent,'{}'::jsonb))
            UNION
            SELECT key AS skill_id FROM jsonb_each(v_class_skill_spend_delta)
          ) keys
        );

  RETURN jsonb_build_object(
    'character_id',BTRIM(p_character_id),
    'nivel_anterior',v_level,
    'nivel',v_next_level,
    'niveis_pendentes',GREATEST(0,v_pending-1),
    'dado_vida',v_die,
    'rolagem_dado_vida',v_hit_die_roll,
    'modificador_constituicao',v_con_mod,
    'ajuste_pv_constituicao',GREATEST(0,v_con_mod-v_con_mod_old)*v_level,
    'ganho_pv',v_hp_delta,
    'pv_atual',v_hp_current,
    'pv_max',v_hp_max,
    'pontos_pericia',v_skill_points,
    'pontos_pericia_gastos',v_spent,
    'atributos',v_attrs,
    'caracteristicas',v_feature_names
  );
END;
$function$
;
