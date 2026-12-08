-- Detalha a Rajada de Golpes do Monge no 1º nível conforme o SRD 3.5.
UPDATE public.srd_class_level_features
SET summary='Recebe um talento adicional de monge — Agarrar Aprimorado ou Ataque Atordoante — e Rajada de Golpes. Ao realizar uma ação de ataque total, pode fazer um ataque adicional desarmado ou com uma arma especial de monge, aplicando –2 a todas as jogadas de ataque da rajada. A habilidade exige que não use armadura ou escudo e não carregue carga média ou pesada. Seus ataques desarmados causam dano letal ou não letal à escolha e podem ser usados mesmo com as mãos ocupadas.'
WHERE class_id='monge' AND class_level=1 AND feature_key='features';
