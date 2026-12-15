-- Grimório do Mago: pares de magia gratuitos por nível e cópias aprovadas exclusivamente pelo Mestre.
CREATE TABLE IF NOT EXISTS public.srd_character_spellbook_copy_approvals (
  character_id bigint NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  class_id text NOT NULL REFERENCES public.srd_classes(id) ON DELETE CASCADE,
  spell_id text NOT NULL REFERENCES public.srd_spells(id) ON DELETE RESTRICT,
  source_type text NOT NULL CHECK (source_type IN ('scroll','spellbook')),
  source_description text NOT NULL CHECK (length(btrim(source_description)) BETWEEN 3 AND 400),
  approved_by uuid NOT NULL,
  learned_at_character_level integer NOT NULL CHECK (learned_at_character_level BETWEEN 1 AND 20),
  approved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(character_id,class_id,spell_id)
);
ALTER TABLE public.srd_character_spellbook_copy_approvals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.srd_character_spellbook_copy_approvals FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.srd35_aprovar_copia_magia_mago(p_campaign_id bigint, p_character_id text, p_spell_id text, p_source_type text, p_source_description text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_character public.characters%ROWTYPE;
  v_sheet public.srd_character_sheets%ROWTYPE;
  v_spell public.srd_spells%ROWTYPE;
  v_class public.srd_classes%ROWTYPE;
  v_class_level integer;
  v_spell_level integer;
  v_int integer;
  v_identity jsonb;
  v_prohibited jsonb;
  v_state jsonb;
  v_known jsonb;
  v_copied jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Autenticação obrigatória.'; END IF;
  IF p_source_type NOT IN ('scroll','spellbook') THEN RAISE EXCEPTION 'Origem inválida: escolha pergaminho ou outro grimório.'; END IF;
  IF length(btrim(coalesce(p_source_description,''))) NOT BETWEEN 3 AND 400 THEN
    RAISE EXCEPTION 'Descreva a fonte da cópia (3 a 400 caracteres).';
  END IF;
  SELECT ch.* INTO v_character
    FROM public.characters ch
   WHERE ch.id::text=BTRIM(p_character_id) AND ch.campaign_id=p_campaign_id
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Personagem não encontrado nesta campanha.'; END IF;
  IF public.my_role(p_campaign_id) IS DISTINCT FROM 'GM'
     AND NOT EXISTS(SELECT 1 FROM public.campaigns c WHERE c.id=p_campaign_id AND c.owner_id=v_user) THEN
    RAISE EXCEPTION 'Somente o Mestre pode aprovar a cópia de uma magia.';
  END IF;
  SELECT sh.* INTO v_sheet FROM public.srd_character_sheets sh
   WHERE sh.character_id=v_character.id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ficha D&D 3.5 não encontrada.'; END IF;
  SELECT cls.* INTO v_class FROM public.srd_classes cls WHERE cls.id=v_sheet.classe_id;
  IF NOT FOUND OR public._srd35_class_key(v_class.nome)<>'wizard' THEN
    RAISE EXCEPTION 'A cópia deste fluxo é exclusiva do Mago.';
  END IF;
  v_identity:=coalesce(v_sheet.identidade,'{}'::jsonb);
  v_prohibited:=coalesce(v_identity->'wizard_prohibited_schools','[]'::jsonb);
  v_class_level:=public._srd35_character_class_level(p_character_id,'wizard',v_sheet.classe_id,v_sheet.nivel);
  IF v_class_level IS NULL OR v_class_level NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Nível de Mago inválido.'; END IF;
  v_int:=public._srd35_attr(to_jsonb(v_sheet),ARRAY['INT','inteligencia','intelligence','int_score','score_inteligencia'])::integer;
  SELECT * INTO v_spell FROM public.srd_spells WHERE id=p_spell_id;
  IF NOT FOUND OR NOT public._srd35_spell_class_ok(v_spell.classes,'wizard') THEN
    RAISE EXCEPTION 'Magia não encontrada no catálogo de Mago.';
  END IF;
  v_spell_level:=public._srd35_spell_level_for_class(v_spell.nivel,'wizard',v_spell.circulo);
  IF v_spell_level NOT BETWEEN 0 AND 9
     OR coalesce((SELECT (slots_by_level -> (v_class_level-1) ->> v_spell_level)::integer
                    FROM public.srd_spell_progressions WHERE class_key='wizard'),0)=0
     OR v_int<10+v_spell_level THEN
    RAISE EXCEPTION 'O nível de Mago ou a Inteligência ainda não permite aprender esta magia.';
  END IF;
  IF public._srd35_school_key(v_spell.escola)=ANY(ARRAY(SELECT jsonb_array_elements_text(v_prohibited))) THEN
    RAISE EXCEPTION 'O Mago não pode copiar magias de escola proibida.';
  END IF;
  v_state:=coalesce(v_sheet.magias_preparadas,'{"version":1,"conhecidas":[],"preparadas":[],"usos":{}}'::jsonb);
  v_known:=coalesce(v_state->'conhecidas','[]'::jsonb);
  IF v_known ? p_spell_id THEN RAISE EXCEPTION 'Esta magia já consta no grimório.'; END IF;
  IF EXISTS(SELECT 1 FROM public.srd_character_spellbook_copy_approvals a WHERE a.character_id=v_character.id AND a.class_id=v_class.id AND a.spell_id=p_spell_id) THEN
    RAISE EXCEPTION 'Esta cópia já foi aprovada anteriormente.';
  END IF;
  INSERT INTO public.srd_character_spellbook_copy_approvals
    (character_id,class_id,spell_id,source_type,source_description,approved_by,learned_at_character_level)
  VALUES(v_character.id,v_class.id,p_spell_id,p_source_type,btrim(p_source_description),v_user,v_class_level);
  INSERT INTO public.srd_character_spellbook(character_id,class_id,spell_id,source_note)
  VALUES(v_character.id,v_class.id,p_spell_id,'Cópia aprovada pelo Mestre: '||p_source_type||' — '||btrim(p_source_description))
  ON CONFLICT(character_id,class_id,spell_id) DO NOTHING;
  INSERT INTO public.srd_character_known_spells(character_id,class_id,spell_id,learned_at_character_level,source_note)
  VALUES(v_character.id,v_class.id,p_spell_id,v_class_level,'Cópia aprovada pelo Mestre')
  ON CONFLICT(character_id,class_id,spell_id) DO NOTHING;
  v_copied:=coalesce(v_state->'aprendidas_por_copia','[]'::jsonb);
  v_copied:=v_copied||jsonb_build_array(jsonb_build_object(
    'spell_id',p_spell_id,'source_type',p_source_type,'source_description',btrim(p_source_description),
    'learned_at_character_level',v_class_level));
  UPDATE public.srd_character_sheets
     SET magias_preparadas=jsonb_set(
       jsonb_set(v_state,'{conhecidas}',v_known||to_jsonb(p_spell_id),true),
       '{aprendidas_por_copia}',v_copied,true)
   WHERE character_id=v_character.id;
  RETURN jsonb_build_object('character_id',v_character.id,'spell_id',p_spell_id,
    'source_type',p_source_type,'learned_at_character_level',v_class_level,'approved_at',now());
END;
$function$
REVOKE ALL ON FUNCTION public.srd35_aprovar_copia_magia_mago(bigint,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.srd35_aprovar_copia_magia_mago(bigint,text,text,text,text) TO authenticated;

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
  RETURN jsonb_build_object('version',1,'conhecidas',v_known_out,'preparadas',v_prepared_out,'dominio_preparadas',v_domain_out,'usos',v_usos_out,'aprendidas_por_nivel',v_learned_by_level,'aprendidas_por_copia',v_copied_output);
END
$function$
