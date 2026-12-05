-- D&D 3.5 Druid preparation follows the campaign narrative.
-- Druids may freely add/remove prepared spells; do not enforce daily slot counts
-- or preserve expended entries for this class. Other prepared casters are unchanged.
DO $migration$
DECLARE
  v_definition text;
  v_original text;
BEGIN
  v_definition := pg_get_functiondef('public.salvar_grimorio_srd(text,jsonb)'::regprocedure);
  v_original := v_definition;

  IF position('CASE WHEN v_class=''wizard'' THEN false ELSE coalesce((v_entry->>''expended'')::boolean,false) END' in v_definition)=0
     OR position('IF v_class<>''wizard'' AND v_new_ordinal<=v_old_expended THEN' in v_definition)=0
     OR position('IF v_class<>''wizard'' AND v_new_ordinal<v_old_expended THEN' in v_definition)=0
     OR position('IF v_class<>''wizard'' AND v_count>v_capacity THEN' in v_definition)=0 THEN
    RAISE EXCEPTION 'salvar_grimorio_srd changed unexpectedly; migration aborted without modifying the function';
  END IF;

  v_definition := replace(v_definition,
    'CASE WHEN v_class=''wizard'' THEN false ELSE coalesce((v_entry->>''expended'')::boolean,false) END',
    'CASE WHEN v_class IN (''wizard'',''druid'') THEN false ELSE coalesce((v_entry->>''expended'')::boolean,false) END');
  v_definition := replace(v_definition,
    'IF v_class<>''wizard'' AND v_new_ordinal<=v_old_expended THEN',
    'IF v_class NOT IN (''wizard'',''druid'') AND v_new_ordinal<=v_old_expended THEN');
  v_definition := replace(v_definition,
    'IF v_class<>''wizard'' AND v_new_ordinal<v_old_expended THEN',
    'IF v_class NOT IN (''wizard'',''druid'') AND v_new_ordinal<v_old_expended THEN');
  v_definition := replace(v_definition,
    'IF v_class<>''wizard'' AND v_count>v_capacity THEN',
    'IF v_class NOT IN (''wizard'',''druid'') AND v_count>v_capacity THEN');

  IF v_definition=v_original THEN
    RAISE EXCEPTION 'No Druid preparation rules were changed; migration aborted';
  END IF;

  EXECUTE v_definition;
END
$migration$;
