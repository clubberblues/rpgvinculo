-- D&D 3.5: talent category labels (General, Item Creation, Metamagic, Special)
-- describe talent families; they do not restrict ordinary feat selection.
-- Prerequisites remain enforced by public.salvar_talentos_srd.
DO $migration$
DECLARE
  v_signature regprocedure;
  v_definition text;
  v_guard constant text := $guard$IF COALESCE(v_feat.requisitos->>'type','General')<>'General' THEN
      RAISE EXCEPTION '% não é um talento geral disponível na criação básica.',v_feat.nome;
    END IF;$guard$;
  v_signatures regprocedure[] := ARRAY[
    'public.criar_personagem_srd_completo(text,text,text,jsonb,jsonb,jsonb)'::regprocedure,
    'public.criar_personagem_srd_completo(text,text,text,jsonb,jsonb,jsonb,jsonb)'::regprocedure
  ];
BEGIN
  FOREACH v_signature IN ARRAY v_signatures LOOP
    v_definition := pg_get_functiondef(v_signature);

    IF position(v_guard IN v_definition) = 0 THEN
      RAISE EXCEPTION 'Não foi possível localizar o bloqueio antigo de categoria em %.', v_signature;
    END IF;

    v_definition := replace(v_definition, v_guard, '');
    IF position('não é um talento geral disponível na criação básica.' IN v_definition) > 0 THEN
      RAISE EXCEPTION 'O bloqueio por categoria continuou presente em %.', v_signature;
    END IF;

    EXECUTE v_definition;
  END LOOP;
END;
$migration$;
