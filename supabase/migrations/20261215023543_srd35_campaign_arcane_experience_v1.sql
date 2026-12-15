-- Entregas de equipamento pelo Mestre: datas de atualização e confirmação de leitura pelo dono.
CREATE OR REPLACE FUNCTION public.entregar_item_srd(p_campaign_id bigint, p_character_id text, p_equipment_id text, p_quantidade integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_role TEXT; v_item public.srd_equipment%ROWTYPE; v_has_bag BOOLEAN; v_equipped BOOLEAN; v_slot TEXT;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'É necessário estar autenticado.'; END IF;
  SELECT member.role INTO v_role FROM public.members AS member
  WHERE member.campaign_id=p_campaign_id AND member.user_id=(SELECT auth.uid()) LIMIT 1;
  IF v_role IS DISTINCT FROM 'GM' THEN RAISE EXCEPTION 'Somente o Mestre pode entregar equipamento.'; END IF;
  IF p_quantidade IS NULL OR p_quantidade<1 OR p_quantidade>99 THEN RAISE EXCEPTION 'Quantidade inválida.'; END IF;
  SELECT * INTO v_item FROM public.srd_equipment WHERE id=p_equipment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Equipamento não encontrado.'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.characters AS character JOIN public.members AS player
    ON player.campaign_id=character.campaign_id AND player.user_id=character.user_id AND player.role='PLAYER'
    WHERE character.id::TEXT=BTRIM(p_character_id) AND character.campaign_id=p_campaign_id) THEN
    RAISE EXCEPTION 'A ficha não pertence a um jogador desta campanha.'; END IF;
  SELECT EXISTS(SELECT 1 FROM public.srd_character_equipment AS held JOIN public.srd_equipment AS gear ON gear.id=held.equipment_id
    WHERE held.character_id=BTRIM(p_character_id) AND held.quantidade>0
      AND (gear.categoria='mochila' OR gear.id='srd35_equipment_gear_backpack_empty')) INTO v_has_bag;
  v_slot:=public.srd35_equipment_slot(v_item.categoria,v_item.nome);
  v_equipped:=NOT v_has_bag AND v_slot<>'';
  IF v_equipped AND v_slot<>'acessorio' THEN
    UPDATE public.srd_character_equipment AS held SET equipado=FALSE FROM public.srd_equipment AS old
    WHERE held.character_id=BTRIM(p_character_id) AND held.equipment_id=old.id
      AND public.srd35_equipment_slot(old.categoria,old.nome)=v_slot;
  END IF;
  INSERT INTO public.srd_character_equipment(character_id,equipment_id,quantidade,equipado)
  VALUES(BTRIM(p_character_id),p_equipment_id,p_quantidade,v_equipped)
  ON CONFLICT(character_id,equipment_id) DO UPDATE SET
    quantidade=srd_character_equipment.quantidade+EXCLUDED.quantidade,
    equipado=srd_character_equipment.equipado OR EXCLUDED.equipado,
    criado_em=now();
  RETURN jsonb_build_object('character_id',BTRIM(p_character_id),'equipment_id',p_equipment_id,'quantidade',p_quantidade,
    'equipado',v_equipped,'guardado_na_mochila',v_has_bag);
END;
$function$

CREATE OR REPLACE FUNCTION public.srd35_marcar_entregas_equipamento_vistas(p_character_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_character_id bigint;
  v_seen_at timestamptz := clock_timestamp();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Autenticação obrigatória.'; END IF;
  SELECT ch.id INTO v_character_id
    FROM public.characters ch
   WHERE ch.id::text=BTRIM(p_character_id) AND ch.user_id=v_user
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Somente o dono da ficha pode reconhecer os equipamentos recebidos.'; END IF;
  UPDATE public.srd_character_sheets
     SET identidade=jsonb_set(COALESCE(identidade,'{}'::jsonb),'{equipment_grants_seen_at}',to_jsonb(v_seen_at),true)
   WHERE character_id=v_character_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ficha D&D 3.5 não encontrada.'; END IF;
  RETURN jsonb_build_object('seen_at',v_seen_at);
END;
$function$
REVOKE ALL ON FUNCTION public.srd35_marcar_entregas_equipamento_vistas(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.srd35_marcar_entregas_equipamento_vistas(text) TO authenticated;
