-- Completa metadados técnicos ausentes em duas magias do catálogo D&D 3.5.
-- Geas/Missão: Player's Handbook v.3.5, p. 234.
-- Trancar Portal: componente verbal já estava registrado no texto e nos dados-fonte.
DO $migration$
DECLARE
  geas public.srd_spells%ROWTYPE;
  portal public.srd_spells%ROWTYPE;
BEGIN
  SELECT * INTO geas FROM public.srd_spells WHERE id='srd35_spell_geas_quest';
  IF NOT FOUND THEN RAISE EXCEPTION 'Geas/Missão não encontrada.'; END IF;
  IF geas.alcance IS NOT NULL OR geas.duracao IS NOT NULL OR geas.componentes IS NOT NULL THEN
    RAISE EXCEPTION 'Geas/Missão já possui metadados preenchidos; revisar antes de aplicar.';
  END IF;

  UPDATE public.srd_spells
  SET alcance='Close (25 ft. + 5 ft./2 levels)',
      duracao='1 day/level or until discharged (D)',
      componentes='V',
      descricao_pt=replace(
        descricao_pt,
        'Alvo: Uma criatura viva',
        E'Componentes: V\nTempo de Execução: 10 minutos\nAlcance: Curto (7,5 m + 1,5 m/2 níveis)\nAlvo: Uma criatura viva\nDuração: 1 dia/nível ou até ser cumprida (D)\nTeste de Resistência: Nenhum\nResistência à Magia: Sim'
      ),
      dados_tecnicos=jsonb_set(
        coalesce(dados_tecnicos,'{}'::jsonb),
        '{source_field_values}',
        coalesce(dados_tecnicos->'source_field_values','{}'::jsonb) ||
          '{"Components":"V","Range":"Close (25 ft. + 5 ft./2 levels)","Duration":"1 day/level or until discharged (D)","Spell Resistance":"Yes"}'::jsonb,
        true
      ),
      source_notes=concat_ws(' | ',nullif(source_notes,''),'Metadados técnicos conferidos em D&D 3.5 Player''s Handbook, p. 234 (Geas/Quest).'),
      updated_at=now()
  WHERE id='srd35_spell_geas_quest';

  SELECT * INTO portal FROM public.srd_spells WHERE id='srd35_spell_hold_portal';
  IF NOT FOUND THEN RAISE EXCEPTION 'Trancar Portal não encontrada.'; END IF;
  IF portal.componentes IS NOT NULL THEN
    RAISE EXCEPTION 'Trancar Portal já possui componente preenchido; revisar antes de aplicar.';
  END IF;

  UPDATE public.srd_spells
  SET componentes='V',
      descricao_pt=replace(descricao_pt,'Componente: V','Componentes: V'),
      dados_tecnicos=jsonb_set(
        coalesce(dados_tecnicos,'{}'::jsonb),
        '{source_field_values}',
        coalesce(dados_tecnicos->'source_field_values','{}'::jsonb) || '{"Components":"V"}'::jsonb,
        true
      ),
      source_notes=concat_ws(' | ',nullif(source_notes,''),'Componente verbal normalizado para o leitor técnico da ficha.'),
      updated_at=now()
  WHERE id='srd35_spell_hold_portal';
END;
$migration$;