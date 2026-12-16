-- Progressão D&D 3.5 em sequência: XP desbloqueia, jogador aplica um nível por vez.
CREATE OR REPLACE FUNCTION public.avancar_personagem_ate_nivel_srd(p_campaign_id bigint, p_character_id text, p_target_level integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'priv', 'pg_temp'
AS $function$
declare
  v_character public.characters%rowtype;
  v_sheet public.srd_character_sheets%rowtype;
  v_class public.srd_classes%rowtype;
  v_current_level integer;
  v_required_level integer;
  v_class_level integer;
  v_items jsonb;
  v_features jsonb;
  v_result jsonb;
begin
  if auth.uid() is null then raise exception 'É necessário estar autenticado.'; end if;
  if p_target_level is null or p_target_level < 1 or p_target_level > 20 then raise exception 'O nível de destino deve estar entre 1 e 20.'; end if;
  select * into v_character from public.characters where id::text=btrim(p_character_id) and campaign_id=p_campaign_id for update;
  if not found then raise exception 'Personagem não encontrado nesta campanha.'; end if;
  if v_character.user_id is distinct from auth.uid()
     and not exists(select 1 from public.members m where m.campaign_id=p_campaign_id and m.user_id=auth.uid() and m.role='GM') then
    raise exception 'Somente o dono da ficha ou o Mestre da campanha pode aplicar a progressão.';
  end if;
  select * into v_sheet from public.srd_character_sheets where character_id=v_character.id for update;
  if not found then raise exception 'Ficha D&D 3.5 não encontrada.'; end if;
  v_current_level:=greatest(1,coalesce(v_sheet.nivel,1));
  if p_target_level < v_current_level then raise exception 'A progressão não pode reduzir o nível do personagem.'; end if;
  v_required_level:=least(20,public.nivel_de_xp(greatest(0,coalesce(v_character.xp,v_sheet.xp,0))));
  if p_target_level>v_required_level then raise exception 'O XP atual ainda não libera o nível solicitado.'; end if;
  if p_target_level = v_current_level then
    update public.srd_character_sheets set xp=greatest(0,coalesce(v_character.xp,v_sheet.xp,0)) where character_id=v_character.id;
    return jsonb_build_object('character_id',v_character.id,'nivel',v_current_level,'xp',coalesce(v_character.xp,0),'already_at_target',true);
  end if;
  select * into v_class from public.srd_classes where id=v_sheet.classe_id;
  if not found then raise exception 'Classe SRD da ficha não encontrada.'; end if;
  for v_class_level in (v_current_level+1)..p_target_level loop
    v_items:=jsonb_build_array(
      jsonb_build_object('key','hit_die','label','Registrar dado de vida','required',true),
      jsonb_build_object('key','skill_points','label','Distribuir pontos de perícia','required',true)
    );
    if mod(v_class_level,3)=0 then v_items:=v_items||jsonb_build_array(jsonb_build_object('key','general_feat','label','Escolher talento geral','required',true)); end if;
    if mod(v_class_level,4)=0 then v_items:=v_items||jsonb_build_array(jsonb_build_object('key','ability_increase','label','Aumentar um atributo em +1','required',true)); end if;
    if v_class.class_key='wizard' and v_class_level in (5,10,15,20) then
      v_items:=v_items||jsonb_build_array(jsonb_build_object('key','wizard_bonus_feat','label','Escolher talento adicional de Mago','required',true,'allowed','Criação de Itens, Metamágico ou Maestria em Magia'));
    end if;
    if v_class.class_key='wizard' then v_items:=v_items||jsonb_build_array(jsonb_build_object('key','wizard_spells','label','Aprender duas magias gratuitas para o grimório','required',true,'count',2)); end if;
    select coalesce(jsonb_agg(jsonb_build_object('name',f.name,'summary',f.summary,'mechanics',f.mechanics) order by f.feature_key),'[]'::jsonb)
      into v_features from public.srd_class_level_features f where f.class_id=v_class.id and f.class_level=v_class_level;
    insert into public.srd_character_level_decisions(character_id,class_id,character_level,pending_decisions,automatic_features)
    values(v_character.id,v_class.id,v_class_level,jsonb_build_object('items',v_items),v_features)
    on conflict(character_id,character_level) do nothing;
  end loop;
  update public.srd_character_sheets
     set xp=greatest(0,coalesce(v_character.xp,v_sheet.xp,0)),
         niveis_pendentes=GREATEST(0,p_target_level-v_current_level)
   where character_id=v_character.id;
  insert into public.srd_character_class_levels(character_id,class_id,class_level,taken_at_character_level,hit_points_gained,skill_points_spent)
  values(v_character.id,v_class.id,v_current_level,1,0,'{}'::jsonb)
  on conflict(character_id,class_id) do update
    set class_level=GREATEST(public.srd_character_class_levels.class_level,excluded.class_level);
  select jsonb_agg(jsonb_build_object('level',character_level,'pending',pending_decisions->'items','features',automatic_features) order by character_level)
    into v_result from public.srd_character_level_decisions
   where character_id=v_character.id and class_id=v_class.id and character_level>v_current_level and character_level<=p_target_level;
  return jsonb_build_object('character_id',v_character.id,'class_id',v_class.id,'previous_level',v_current_level,'level',v_current_level,'level_unlocked',p_target_level,'xp',greatest(0,coalesce(v_character.xp,v_sheet.xp,0)),'pending_levels',p_target_level-v_current_level,'decisions',coalesce(v_result,'[]'::jsonb),'hit_points_pending',p_target_level-v_current_level);
end;
$function$;
CREATE OR REPLACE FUNCTION public.conceder_xp_personagem_srd(p_campaign_id bigint, p_character_id text, p_xp integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare
  v_xp integer;
  v_old_level integer;
  v_target_level integer;
  v_pending integer;
  v_srd boolean:=false;
  v_progression jsonb;
begin
  if auth.uid() is null then raise exception 'É necessário estar autenticado.'; end if;
  if p_xp is null or p_xp<1 or p_xp>1000000 then raise exception 'Quantidade de XP inválida.'; end if;
  if not exists(select 1 from public.members m where m.campaign_id=p_campaign_id and m.user_id=auth.uid() and m.role='GM') then raise exception 'Somente o Mestre desta campanha pode conceder XP.'; end if;
  perform 1 from public.characters c where c.id::text=btrim(p_character_id) and c.campaign_id=p_campaign_id for update;
  if not found then raise exception 'Personagem não encontrado nesta campanha.'; end if;
  update public.characters set xp=coalesce(xp,0)+p_xp where id::text=btrim(p_character_id) and campaign_id=p_campaign_id returning xp into v_xp;
  select s.nivel into v_old_level from public.srd_character_sheets s where s.character_id::text=btrim(p_character_id) for update;
  if found then
    v_srd:=true;
    v_old_level:=greatest(1,coalesce(v_old_level,1));
    v_target_level:=greatest(v_old_level,least(20,public.nivel_de_xp(v_xp)));
    update public.srd_character_sheets set xp=v_xp,niveis_pendentes=greatest(0,v_target_level-v_old_level) where character_id::text=btrim(p_character_id) returning niveis_pendentes into v_pending;
    if v_target_level>v_old_level then
      v_progression:=public.avancar_personagem_ate_nivel_srd(p_campaign_id,p_character_id,v_target_level);
      select s.niveis_pendentes into v_pending from public.srd_character_sheets s where s.character_id::text=btrim(p_character_id);
    end if;
  end if;
  return jsonb_build_object('character_id',btrim(p_character_id),'xp',v_xp,'nivel',v_old_level,'nivel_disponivel',v_target_level,'niveis_pendentes',coalesce(v_pending,0),'ficha_srd',v_srd,'progressao',v_progression);
end;
$function$;
CREATE OR REPLACE FUNCTION public.concluir_avanco_nivel_personagem_srd_v2(p_campaign_id bigint, p_character_id text, p_hit_die_roll integer, p_skill_ranks jsonb DEFAULT '{}'::jsonb, p_feats jsonb DEFAULT '[]'::jsonb, p_attribute text DEFAULT NULL::text, p_idiomas jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'priv', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_result jsonb;
  v_level integer;
  v_rows integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'É necessário estar autenticado.'; END IF;
  v_result:=priv.concluir_avanco_nivel_personagem_srd(
    p_campaign_id,p_character_id,p_hit_die_roll,p_skill_ranks,p_feats,p_attribute
  );
  v_level:=NULLIF(v_result->>'nivel','')::integer;
  IF v_level IS NULL THEN RAISE EXCEPTION 'A rotina de avanço não retornou o nível aplicado.'; END IF;
  IF p_idiomas IS NOT NULL THEN PERFORM public.salvar_idiomas_personagem_srd(p_character_id,p_idiomas); END IF;

  UPDATE public.srd_character_level_decisions d
     SET resolved_decisions=COALESCE(d.resolved_decisions,'{}'::jsonb)
       || jsonb_build_object(
         'hit_die',jsonb_build_object('roll',p_hit_die_roll,'gain',v_result->'ganho_pv'),
         'skill_points',COALESCE(p_skill_ranks,'{}'::jsonb),
         'feats',COALESCE(p_feats,'[]'::jsonb),
         'ability_increase',p_attribute,
         'applied_at',clock_timestamp()
       ),
         pending_decisions=jsonb_set(
           COALESCE(d.pending_decisions,'{"items":[]}'::jsonb),
           '{items}',
           COALESCE((
             SELECT jsonb_agg(item)
               FROM jsonb_array_elements(COALESCE(d.pending_decisions->'items','[]'::jsonb)) item
              WHERE item->>'key'='wizard_spells'
           ),'[]'::jsonb),
           true
         ),
         updated_at=clock_timestamp()
   WHERE d.character_id::text=BTRIM(p_character_id)
     AND d.character_level=v_level
     AND d.class_id=(SELECT s.classe_id FROM public.srd_character_sheets s WHERE s.character_id::text=BTRIM(p_character_id));
  GET DIAGNOSTICS v_rows=ROW_COUNT;
  IF v_rows<>1 THEN RAISE EXCEPTION 'Registro das decisões do nível % não foi encontrado; o avanço foi cancelado.',v_level; END IF;
  RETURN v_result;
END;
$function$;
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
  v_copied_input jsonb; v_copied_output jsonb := '[]'::jsonb; v_copied_entry jsonb; v_copy_spell_id text; v_copy_source_type text; v_copy_source_description text; v_copy_school text;
  v_source_track text; v_class_prepared integer; v_special_prepared integer;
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
  v_copied_input := '[]'::jsonb;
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
      v_learned_entry := coalesce(v_learned_by_level -> v_required_learning_level::text, '[]'::jsonb);
      IF jsonb_typeof(v_learned_entry) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'O nível % precisa conter uma lista de magias gratuitas.',v_required_learning_level;
      ELSIF jsonb_array_length(v_learned_entry) NOT IN (0,2) THEN
        RAISE EXCEPTION 'O nível % deve ficar sem escolhas ou registrar exatamente duas magias gratuitas.',v_required_learning_level;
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
    v_source_track := coalesce(nullif(v_entry->>'source_track',''),'class');
    IF v_source_track NOT IN ('class','special') THEN RAISE EXCEPTION 'Origem de espaço de magia inválida: %',v_source_track; END IF;
    IF v_class <> 'wizard' AND v_source_track <> 'class' THEN RAISE EXCEPTION 'Somente o Mago possui espaço adicional de escola especializada'; END IF;
    IF v_source_track='special' AND (v_specialization='universalista' OR public._srd35_school_key(v_spell.escola) IS DISTINCT FROM v_specialization) THEN
      RAISE EXCEPTION 'O espaço adicional exige uma magia da escola de especialização do Mago.';
    END IF;
    v_prepared_out := v_prepared_out || jsonb_build_array(jsonb_build_object(
      'spell_id',v_spell_id,'slot_level',v_slot,'source_track',v_source_track,'expended',CASE WHEN v_class IN ('wizard','druid') THEN false ELSE coalesce((v_entry->>'expended')::boolean,false) END));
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
    IF v_class='wizard' THEN
      SELECT count(*) INTO v_class_prepared FROM jsonb_array_elements(v_prepared_out) e
        WHERE (e->>'slot_level')::integer=v_circle AND coalesce(e->>'source_track','class')='class';
      SELECT count(*) INTO v_special_prepared FROM jsonb_array_elements(v_prepared_out) e
        WHERE (e->>'slot_level')::integer=v_circle AND coalesce(e->>'source_track','class')='special';
      IF v_class_prepared>v_base_capacity THEN
        RAISE EXCEPTION 'Preparações comuns excedem os espaços do círculo % (% > %)',v_circle,v_class_prepared,v_base_capacity;
      END IF;
      IF v_special_prepared>(CASE WHEN v_specialization<>'universalista' AND v_base_capacity>0 THEN 1 ELSE 0 END) THEN
        RAISE EXCEPTION 'Há mais de um espaço especial ou não existe espaço da escola especializada no círculo %',v_circle;
      END IF;
    ELSIF v_class<>'druid' AND v_count>v_base_capacity THEN
      RAISE EXCEPTION 'Preparadas excedem espaços diários do círculo % (% > %)',v_circle,v_count,v_base_capacity;
    END IF;
  END LOOP;
  -- Proveniência de magias copiadas; o Mestre continua validando origem, teste, tempo e custo.
  FOR v_copied_entry IN
    SELECT jsonb_build_object(
      'spell_id',approval.spell_id,
      'source_type',approval.source_type,
      'source_description',approval.source_description,
      'learned_at_character_level',approval.learned_at_character_level
    )
      FROM public.srd_character_spellbook_copy_approvals approval
     WHERE approval.character_id=v_sheet.character_id
     ORDER BY approval.approved_at,approval.spell_id
  LOOP
    IF jsonb_typeof(v_copied_entry)<>'object' THEN RAISE EXCEPTION 'Cada cópia deve registrar uma origem em formato de objeto'; END IF;
    v_copy_spell_id:=nullif(v_copied_entry->>'spell_id','');
    v_copy_source_type:=coalesce(v_copied_entry->>'source_type','');
    v_copy_source_description:=btrim(coalesce(v_copied_entry->>'source_description',''));
    IF v_copy_spell_id IS NULL OR v_copy_source_type NOT IN ('scroll','spellbook') OR v_copy_source_description='' THEN
      RAISE EXCEPTION 'A cópia exige magia, origem, descrição da fonte e aprovação do Mestre';
    END IF;
    IF NOT (v_known ? v_copy_spell_id) THEN RAISE EXCEPTION 'Toda magia copiada precisa constar no grimório'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_copied_output) old_entry WHERE old_entry->>'spell_id'=v_copy_spell_id) THEN
      RAISE EXCEPTION 'A magia % já possui uma origem de cópia registrada',v_copy_spell_id;
    END IF;
    SELECT escola INTO v_copy_school FROM public.srd_spells WHERE id=v_copy_spell_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Magia copiada não encontrada: %',v_copy_spell_id; END IF;
    IF v_class='wizard' AND public._srd35_school_key(v_copy_school)=ANY(ARRAY(SELECT jsonb_array_elements_text(v_prohibited))) THEN
      RAISE EXCEPTION 'O Mago não pode copiar magias de escola proibida';
    END IF;
    v_copied_output:=v_copied_output||jsonb_build_array(jsonb_build_object(
      'spell_id',v_copy_spell_id,'source_type',v_copy_source_type,'source_description',v_copy_source_description,
      'learned_at_character_level',v_level));
  END LOOP;
  UPDATE public.srd_character_sheets
     SET magias_preparadas=jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level,'aprendidas_por_copia',v_copied_output)
   WHERE character_id::text=p_character_id;

  IF v_class='wizard' THEN
    FOR v_required_learning_level IN 2..v_level LOOP
      v_learned_entry:=COALESCE(v_learned_by_level->v_required_learning_level::text,'[]'::jsonb);
      IF jsonb_typeof(v_learned_entry)='array' AND jsonb_array_length(v_learned_entry)=2 THEN
        UPDATE public.srd_character_level_decisions d
           SET resolved_decisions=COALESCE(d.resolved_decisions,'{}'::jsonb)
             || jsonb_build_object('wizard_spells',v_learned_entry,'wizard_spells_recorded_at',clock_timestamp()),
               pending_decisions=jsonb_set(
                 COALESCE(d.pending_decisions,'{"items":[]}'::jsonb),
                 '{items}',
                 COALESCE((
                   SELECT jsonb_agg(item)
                     FROM jsonb_array_elements(COALESCE(d.pending_decisions->'items','[]'::jsonb)) item
                    WHERE item->>'key'<>'wizard_spells'
                 ),'[]'::jsonb),
                 true
               ),
               updated_at=clock_timestamp()
         WHERE d.character_id=v_sheet.character_id
           AND d.class_id=v_sheet.classe_id
           AND d.character_level=v_required_learning_level;
      END IF;
    END LOOP;
  END IF;

  RETURN jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level,'aprendidas_por_copia',v_copied_output);
END
$function$;
REVOKE ALL ON FUNCTION public.concluir_avanco_nivel_personagem_srd_v2(bigint,text,integer,jsonb,jsonb,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.concluir_avanco_nivel_personagem_srd_v2(bigint,text,integer,jsonb,jsonb,text,jsonb) TO authenticated;
