-- Marca como implementadas as características de 1º nível do Mago no escopo da ficha.
UPDATE public.srd_class_level_features
SET mechanics = jsonb_set(
  jsonb_set(
    COALESCE(mechanics,'{}'::jsonb),
    '{engine_status}',
    to_jsonb('implemented'::text),
    true
  ),
  '{implementation_note}',
  to_jsonb('A ficha registra o familiar escolhido, seus benefícios condicionais e sua progressão por nível; Escrever Pergaminho é concedido automaticamente como talento de classe. Ritual de convocação e criação de pergaminhos permanecem decisões manuais/narrativas.'::text),
  true
)
WHERE class_id='mago' AND class_level=1 AND feature_key='features';
