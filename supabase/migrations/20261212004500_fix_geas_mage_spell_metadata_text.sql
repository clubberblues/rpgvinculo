-- Remove duplicated technical labels introduced while completing Geas/Missão.
DO $migration$
DECLARE
  current_text text;
  first_line text;
  level_line text;
  body_text text;
  body_marker constant text := E'\n\nEsta magia';
BEGIN
  SELECT descricao_pt INTO current_text
  FROM public.srd_spells
  WHERE id='srd35_spell_geas_quest'
  FOR UPDATE;
  IF current_text IS NULL OR position(body_marker IN current_text)=0 THEN
    RAISE EXCEPTION 'Descrição de Geas/Missão não está no formato esperado.';
  END IF;

  first_line := split_part(current_text,E'\n',1);
  level_line := split_part(current_text,E'\n',2);
  body_text := substring(current_text FROM position(body_marker IN current_text)+2);

  UPDATE public.srd_spells
  SET descricao_pt = first_line || E'\n' || level_line ||
      E'\nComponentes: V\nTempo de Execução: 10 minutos' ||
      E'\nAlcance: Curto (7,5 m + 1,5 m/2 níveis)' ||
      E'\nAlvo: Uma criatura viva' ||
      E'\nDuração: 1 dia/nível ou até ser cumprida (D)' ||
      E'\nTeste de Resistência: Nenhum' ||
      E'\nResistência à Magia: Sim' ||
      E'\n\n' || body_text,
      dados_tecnicos=jsonb_set(
        coalesce(dados_tecnicos,'{}'::jsonb),
        '{source_field_values}',
        coalesce(dados_tecnicos->'source_field_values','{}'::jsonb) - 'Component' ||
          '{"Components":"V","Range":"Close (25 ft. + 5 ft./2 levels)","Duration":"1 day/level or until discharged (D)","Spell Resistance":"Yes"}'::jsonb,
        true
      ),
      updated_at=now()
  WHERE id='srd35_spell_geas_quest';

  UPDATE public.srd_spells
  SET dados_tecnicos=jsonb_set(
        coalesce(dados_tecnicos,'{}'::jsonb),
        '{source_field_values}',
        coalesce(dados_tecnicos->'source_field_values','{}'::jsonb) - 'Component',
        true
      ),
      updated_at=now()
  WHERE id='srd35_spell_hold_portal';
END;
$migration$;