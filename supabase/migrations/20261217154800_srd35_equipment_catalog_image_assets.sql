-- Imagens do catálogo de equipamentos D&D 3.5.
-- O asset é versionado no repositório e sua URL fica indexada no registro do item.
alter table public.srd_equipment
  add column if not exists imagem_url text;

alter table public.srd_equipment
  add column if not exists imagem_alt text;

comment on column public.srd_equipment.imagem_url is
  'URL pública do asset visual associado ao item do catálogo.';

comment on column public.srd_equipment.imagem_alt is
  'Texto alternativo da imagem do item do catálogo.';

update public.srd_equipment
set imagem_url = 'https://raw.githubusercontent.com/clubberblues/rpgvinculo/main/assets/equipamentos/adaga.webp',
    imagem_alt = 'Adaga de aço com guarda dourada e empunhadura de couro',
    detalhes = coalesce(detalhes, '{}'::jsonb)
      || jsonb_build_object(
        'asset_path', 'assets/equipamentos/adaga.webp',
        'asset_source', 'Vínculo · arte original',
        'asset_version', 1
      )
where id = 'srd35_equipment_simple_weapons_light_melee_weapons_dagger';
