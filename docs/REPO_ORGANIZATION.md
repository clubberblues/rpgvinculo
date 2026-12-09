# Organização do repositório — histórico de auditoria e estado final

## Princípio

Os levantamentos datados abaixo preservam o histórico da auditoria inicial e suas conclusões à época. **Para a estrutura vigente, consulte a seção final “Estado final da organização física”.** A organização física foi aplicada seletivamente após comparar hashes, referências internas e contratos de CI/publicação. Páginas e recursos ativos continuam nos caminhos exigidos pela aplicação; SQL histórico e artefatos sem uso operacional foram arquivados, sem apagar conteúdo.

## Raiz — grupos identificados

### Aplicação web e recursos diretamente associados

- Páginas: `index.html`, `lobby.html`, `mesa.html`, `ficha.html`, `../archive/legacy-pages/ficha-original.html`, `dice.html`.
- Implementação da ficha Mago: `mage-sheet-app.js`, `mage-sheet-core.js`.
- Interface/estilos compartilhados e VTT: `friends-vtt-ui.js`, `mesa-theme.css`, `vinculo-ui.css`, `vinculo-ui.js`, `vtt-theme.css`.
- Configuração de empacotamento: `capacitor.config.json`, `package.json`, `mobile-build-trigger.txt`.
- Imagens e arte: `capa-*.png`, `fundo-livro.png`, `owl_*.png`.

Manter esses caminhos até confirmar que publicação, imports, HTML, Capacitor e automações suportam outra estrutura.

### Documentação e planejamento na raiz

- `README.md`, `PROJECT_CHARTER.md`, `DND35_RULE_ENGINE_ARCHITECTURE.md`.
- Planos datados: `PLANO_AUDITORIA_MESA_2026-11-02.md`, `PLANO_MESTRE_MESA.md`.
- Fonte/licença: `OPEN_GAME_LICENSE_1.0a.txt`.

O índice geral de documentação está em [docs/README.md](README.md).

### SQL na raiz

A raiz contém migrations de várias áreas: segurança, papéis, iniciativa/movimento, ficha/personagem, combate, catálogo SRD e conteúdo de magias, talentos, perícias, equipamentos, itens mágicos e monstros. Há também arquivos de partes de catálogo e scripts de verificação.

**Não executar nem mover em lote.** Antes de reorganizar:
1. confirmar quais arquivos são migrations aplicadas, pendentes ou apenas scripts de carga/verificação;
2. comparar com `supabase/migrations` e o estado remoto;
3. localizar referências em documentação, scripts e instruções de implantação;
4. definir uma convenção de nomes e um índice de execução, sem alterar a ordem histórica.

### Arquivos que exigem confirmação de uso

- `../archive/legacy-pages/lobby_atualizado.html`: indicado no README como legado e não sincronizado com `lobby.html`; manter até verificar referências externas e intenção de arquivamento.
- `archive/release-artifacts/vinculo_dnd35_entrega (5).zip`: identificar conteúdo, origem e se é artefato reproduzível antes de arquivar ou remover.
- `mobile-build-trigger.txt`: verificar qual workflow/serviço o consome antes de editar ou remover.
- `supabase/manual_sql_archive/root-unversioned/vtt_dnd35_final_migration.sql` e demais SQL de raiz: preservar até reconciliação explícita com migrations e banco remoto.

## Próxima sequência recomendada

1. Fazer busca de referências aos arquivos candidatos a legado/artefato.
2. Comparar SQL da raiz com `supabase/migrations` e inventariar duplicatas por conteúdo, não apenas por nome.
3. Atualizar README para refletir apenas fatos verificados e apontar para os índices.
4. Só então propor movimentos/arquivamentos em um commit pequeno, com caminhos e referências atualizados.
5. Validar publicação estática e testes disponíveis após cada mudança estrutural.

## Limite desta etapa

Este inventário é baseado na listagem da raiz da branch `main`; não prova uso em produção, aplicação de migrations nem ausência de referências externas. Nenhum arquivo de aplicação ou SQL foi movido, renomeado ou removido nesta etapa.


## Resultado da busca de referências — 29/11/2026

A busca de código do GitHub pela branch padrão não retornou ocorrências para `../archive/legacy-pages/lobby_atualizado.html`, `mobile-build-trigger.txt`, `vinculo_dnd35_entrega` ou `supabase/manual_sql_archive/root-unversioned/vtt_dnd35_final_migration.sql`. Esse resultado é inconclusivo: a busca pode não indexar todos os arquivos, não cobre referências externas nem comprova o consumo por serviços de publicação. Portanto, nenhum dos quatro arquivos foi removido ou movido com base apenas nessa busca.

O README da raiz confirma que `../archive/legacy-pages/lobby_atualizado.html` é tratado como legado e que o pacote publicado utiliza caminhos da raiz. Também contém instruções e afirmações históricas de implantação; revisar e reconciliar esse conteúdo com o escopo atual antes de reescrevê-lo. A próxima ação segura é comparar os arquivos SQL da raiz com `supabase/migrations` por conteúdo e conferir os workflows de publicação/empacotamento.


## Reconciliação inicial dos SQL — 29/11/2026

A listagem da branch `main` mostra 92 arquivos `.sql` na raiz e 693 arquivos em `supabase/migrations`. A comparação por nomes identificou diversos pares de raiz/migration com nomes equivalentes (por exemplo, segurança, economia de ações, iniciativa, catálogo e equipamento), mas também SQL raiz sem par de nome evidente e arquivos de carga `*_catalog_part_*.sql` que não aparecem como migrations com o mesmo nome.

Isso não determina duplicidade de conteúdo nem estado de aplicação: nomes semelhantes podem conter ajustes diferentes, e arquivos de catálogo por partes podem ser fontes de carga. Não mover, apagar ou executar esses arquivos como parte da organização. A reconciliação correta exige comparar conteúdo/hash e identificar quais arquivos são fontes de carga, histórico de implantação ou migrations efetivamente registradas no banco.

A pasta `.github/workflows` contém workflows de APK Android, validações de sintaxe da ficha e mesa, smoke check do Pages, testes PostgreSQL e validação estática. Antes de alterar caminhos da raiz, revisar os `paths` e comandos desses workflows, além do `capacitor.config.json` e dos imports das páginas.

**Resultado desta rodada:** inventário e comparação nominal documentados; nenhuma alteração em código, SQL, banco ou caminhos de publicação.


## Dependências confirmadas nos workflows e no empacotamento — 29/11/2026

A leitura dos seis workflows confirma dependências diretas de caminhos da raiz:

- `android-apk.yml` observa páginas HTML, arquivos JS/CSS/PNG da raiz, `package.json`, `capacitor.config.json`, `scripts/prepare-mobile.mjs` e `mobile-build-trigger.txt`; executa `npm run mobile:prepare`, `npx cap add android` e `npx cap sync android`.
- `ficha-syntax-check.yml` lê `ficha.html` e `lobby.html`; `mesa-syntax-check.yml` lê `mesa.html`.
- `pages-smoke-check.yml` observa as páginas publicadas e executa `scripts/pages-smoke-check.mjs` contra o endereço do GitHub Pages.
- `validate-static.yml` executa `scripts/check-static.mjs` e observa HTML/JS da raiz e `scripts/**`.
- `postgres-fixture-tests.yml` executa especificamente `tests/sql/footprint_fixture.sql`, `tests/sql/footprint_test.sql` e `tests/sql/lock_cycle_test.sh`.

O `capacitor.config.json` define `webDir: "www"`. Já `scripts/prepare-mobile.mjs` apaga e recria `www/` e copia uma lista explícita de páginas, scripts, estilos e imagens a partir da raiz. Portanto, mover qualquer item dessa lista exige atualizar o script e validar o APK; não basta corrigir imports HTML. A lista também nomeia capas específicas, cuja presença deve ser confirmada antes de tratar o empacotamento como reproduzível.

**Conclusão operacional:** os caminhos da raiz são contratos ativos de CI/publicação/empacotamento. A organização segura continua sendo documental até que cada candidato tenha referências e destino validados. Nenhum workflow, script, arquivo de aplicação ou SQL foi alterado nesta rodada.


## Comparação de SQL por conteúdo Git — 29/11/2026

Comparei os hashes de blob do Git (conteúdo exato) dos 92 SQL na raiz com os 693 SQL em `supabase/migrations`:

- **26 arquivos da raiz têm conteúdo byte a byte idêntico** a um arquivo de migration, embora o nome normalmente não seja igual. Esses pares podem ser candidatos a arquivo redundante, mas ainda não devem ser apagados: confirmar referências e finalidade de cópia local/histórica.
- **66 SQL da raiz não têm correspondência exata** entre os arquivos de `supabase/migrations`. Isso inclui os arquivos de carga de catálogo por partes e scripts antigos/temáticos; ausência de hash igual não significa que estejam obsoletos ou não aplicados.
- Hash idêntico comprova apenas igualdade do conteúdo versionado. Não comprova que a migration foi aplicada ao Supabase, nem que o SQL raiz seja seguro para executar novamente.

A lista de 26 pares exatos foi obtida diretamente dos hashes de blob do Git; a comparação nominal anterior não deve ser usada como critério de remoção. Próxima verificação: referências dos nomes candidatos nos HTML/JS/README/scripts e distinguir arquivos de carga reproduzíveis de registros históricos. Até essa confirmação, preservar todos os SQL.


## Referências locais das páginas ativas — 29/11/2026

A inspeção dos atributos `src`/`href` em `index.html`, `lobby.html`, `ficha.html`, `mesa.html` e `dice.html` confirma dependências relativas na raiz: `vinculo-ui.css`, `vtt-theme.css`, `vinculo-ui.js`, `mesa-theme.css`, `friends-vtt-ui.js`, `dice.html`, `lobby.html`, `ficha.html` e imagens usadas pelo lobby. As páginas também navegam entre si por caminhos relativos e parâmetros de URL. O script `scripts/check-static.mjs` valida a existência de scripts locais referenciados, além de exigir os arquivos compartilhados `vinculo-ui.js`, `mage-sheet-core.js` e `mage-sheet-app.js`.

O README ainda contém instruções de implantação e aplicação de migrations específicas, incluindo afirmações históricas sobre quais SQL foram aplicados. Elas não foram tratadas como prova do estado atual do banco. A reorganização deve preservar esses registros até que sejam reconciliados com o histórico remoto; não converter nomes de arquivos em ordem de execução presumida.

**Limite desta verificação:** referências de páginas e contratos de CI foram conferidos; não foi concluída uma busca exaustiva de cada nome SQL em todos os arquivos e serviços externos. Assim, os 26 blobs idênticos continuam apenas candidatos a revisão, não a exclusão. Nenhum arquivo foi movido ou removido.


## Pares SQL com conteúdo idêntico — identificação nominal dos 26 casos — 29/11/2026

A comparação por SHA de blob foi detalhada em pares. Em cada linha, o arquivo da raiz tem conteúdo idêntico ao arquivo de migration indicado:

| SQL na raiz | Migration com conteúdo idêntico |
|---|---|
| `gm_move_player_tokens_on_their_turn.sql` | `supabase/migrations/20261102162548_gm_move_player_tokens_on_their_turn.sql` |
| `srd35_action_economy_migration.sql` | `supabase/migrations/20261031160944_srd35_action_economy.sql` |
| `srd35_catalog_completion_migration.sql` | `supabase/migrations/20261101232635_srd35_catalog_completion.sql` |
| `srd35_catalog_descriptions_completion_migration.sql` | `supabase/migrations/20261101234051_srd35_catalog_descriptions_completion.sql` |
| `srd35_catalog_index_audit_metadata_migration.sql` | `supabase/migrations/20261102050225_srd35_catalog_index_audit_metadata.sql` |
| `srd35_catalog_official_references_migration.sql` | `supabase/migrations/20261102050149_srd35_catalog_official_references.sql` |
| `srd35_cba_token_combat_migration.sql` | `supabase/migrations/20261101174139_srd35_cba_token_combat.sql` |
| `srd35_class_feature_translation_migration.sql` | `supabase/migrations/20261101230811_srd35_class_feature_translation.sql` |
| `srd35_equipment_acido_frasco_migration.sql` | `supabase/migrations/20261102045720_srd35_equipment_acido_frasco.sql` |
| `srd35_equipment_adaga_migration.sql` | `supabase/migrations/20261102045736_srd35_equipment_adaga.sql` |
| `srd35_equipment_arcos_armaduras_migration.sql` | `supabase/migrations/20261102045919_srd35_equipment_arcos_armaduras.sql` |
| `srd35_equipment_armaduras_bestas_migration.sql` | `supabase/migrations/20261102045936_srd35_equipment_armaduras_bestas.sql` |
| `srd35_equipment_category_mapping_migration.sql` | `supabase/migrations/20261101142147_srd35_equipment_category_mapping.sql` |
| `srd35_equipment_official_catalog_references_migration.sql` | `supabase/migrations/20261102050105_srd35_equipment_official_catalog_references.sql` |
| `srd35_feat_parameter_catalog_migration.sql` | `supabase/migrations/20261101233355_srd35_feat_parameter_catalog.sql` |
| `srd35_feat_prerequisites_migration.sql` | `supabase/migrations/20261101232838_srd35_feat_prerequisites.sql` |
| `srd35_feat_remaining_prerequisites_migration.sql` | `supabase/migrations/20261101234633_srd35_feat_remaining_prerequisites.sql` |
| `srd35_feat_server_requirements_migration.sql` | `supabase/migrations/20261101235009_srd35_feat_server_requirements.sql` |
| `srd35_initiative_turn_controls_migration.sql` | `supabase/migrations/20261101140641_srd35_initiative_turn_controls.sql` |
| `srd35_race_class_catalog_corrections.sql` | `supabase/migrations/20261101230631_srd35_race_class_catalog_corrections.sql` |
| `srd35_rule_engine_foundation_migration.sql` | `supabase/migrations/20261101201351_srd35_rule_engine_foundation.sql` |
| `srd35_schema_reconciliation.sql` | `supabase/migrations/20261031180609_srd35_schema_reconciliation.sql` |
| `srd35_secure_domain_choice_rpc_migration.sql` | `supabase/migrations/20261101224947_srd35_secure_domain_choice_rpc.sql` |
| `srd35_skills_missing_summaries_migration.sql` | `supabase/migrations/20261102045404_srd35_skills_missing_summaries.sql` |
| `srd35_token_equipment_migration.sql` | `supabase/migrations/20261101141742_srd35_token_equipment.sql` |
| `srd35_verify_recent_spells_migration.sql` | `supabase/migrations/20261101225238_srd35_verify_recent_spells.sql` |

A tabela identifica duplicação byte a byte, não redundância operacional. A decisão sobre arquivar/remover qualquer cópia depende de referências, propósito histórico e confirmação do estado remoto do Supabase; esta etapa não executou SQL nem alterou arquivos de aplicação.


## Divergências documentais a reconciliar antes de reorganizar — 29/11/2026

A leitura do README identifica descrições operacionais que não devem ser tomadas como especificação vigente sem conferência: compra por catálogo e kits sugeridos no equipamento inicial; preparação de magias vinculada a descanso/reposição; controles de conjuração e consumo de ações no VTT; e várias afirmações de migrations “aplicadas”. Essas descrições podem refletir estados anteriores do produto e/ou do banco. O escopo atualmente confirmado para a ficha prioriza equipamento manual, preparação de magias conduzida pela narrativa e ausência de automação de descansos/limites de uso. Não alterei o README nesta etapa para evitar apagar histórico ou transformar intenção em estado implementado.

Próxima verificação necessária antes de editar o README: confrontar cada afirmação com o código atualmente publicado, decisões/escopo vigente e estado remoto do Supabase. Separar explicitamente “histórico”, “implementado no código” e “confirmado no banco”. Nenhuma migration foi executada e nenhuma alteração de aplicação foi feita.


## Conferência pontual do fluxo atual do Mago — 29/11/2026

A inspeção de `mage-sheet-app.js` confirma que o fluxo atual do Mago já apresenta preparação livre: os controles permitem marcar/desmarcar magias, e o texto da interface declara que não há contador diário nem bloqueio por descanso. Isso contradiz a descrição do README sobre reposição após descanso e bloqueio de usos preparados, ao menos para esse fluxo de ficha.

A inspeção também encontrou referências de ajuda a “equipamento inicial da classe” e cálculo derivado de armadura/CA, mas isso, isoladamente, não confirma compra por catálogo, kits ou persistência de inventário. Não usei esses trechos como prova desses recursos.

**Resultado:** há evidência de divergência funcional concreta na preparação de magias do Mago. A verificação permanece parcial: não foi auditado todo o fluxo legado de ficha nem o estado remoto do banco; nenhuma correção de código/README ou operação no Supabase foi realizada.


## Conferência adicional do README: compra de equipamento e preparação do Mago — 29/11/2026

A revisão de `mage-sheet-app.js` reforça a divergência já registrada para o Mago: a interface habilita marcar/desmarcar magias preparadas e declara que a preparação é livre, sem contador diário ou bloqueio por descanso. O texto do README que descreve reposição após descanso e bloqueio de espaços preparados não representa esse comportamento atual do fluxo inspecionado.

Na mesma inspeção, não foi encontrada ocorrência do termo `comprar` no arquivo `mage-sheet-app.js`; há referências de ajuda a equipamento inicial da classe e a valores derivados de ataque/armadura. Isso é evidência limitada ao arquivo, não prova de ausência de compra em outros módulos, nem confirmação de que o inventário manual/persistência esteja completo. A descrição do README sobre kits, compra no catálogo e finalização por RPC permanece sem reconciliação ponta a ponta nesta etapa.

A leitura pontual de `mesa.html` confirma que a página contém interface de catálogo/entrega de equipamentos e controles de combate. Isso não basta para validar as alegações do README sobre autorização, transações, consumo de ações ou estado remoto; essas afirmações exigem rastrear handlers/RPCs e, quando aplicável, verificar o banco. Nenhum desses fluxos foi alterado.

**Próxima verificação:** rastrear no código os pontos de entrada de equipamento inicial e conjuração na mesa até suas chamadas RPC, e separar o que está implementado no frontend do que depende de migrações remotas. Não executar SQL nem alterar comportamento nesta revisão documental.


## Rastreamento parcial das chamadas de equipamento e conjuração na mesa — 29/11/2026

A inspeção de `mesa.html` encontrou leitura do inventário de personagens pela relação `srd_character_equipment`, com junção a `srd_equipment`; a página também carrega inventário de tokens pela relação `srd_cba_token_equipment`. Isso comprova dependência do schema dessas relações para exibir equipamento, mas não demonstra por si só regras completas de edição, autorização ou persistência.

O fluxo de conjuração da mesa chama RPCs distintas conforme o tipo de magia: `conjurar_magia_com_acao_srd_manual`, `conjurar_missil_magico_srd_manual` e uma variante de múltiplos alvos. A resposta pode atualizar o estado de magias da ficha, dados de combate e cena CBA. Portanto, o README não deve ser interpretado como se a mesa chamasse diretamente apenas `conjurar_magia_srd`; há wrappers/variantes no frontend atual. Ainda falta rastrear as definições SQL exatas dessas RPCs e confirmar quais migrations estão presentes no banco remoto.

A criação de Mago em `mage-sheet-app.js` chama `criar_mago_ficha_original_v2` e envia `p_equipamentos` junto aos demais dados da ficha. Isso não equivale ao fluxo descrito no README para `finalizar_equipamento_inicial_srd`: o código inspecionado aponta para uma RPC de criação própria e não prova compra/kit pelo catálogo. O SQL de equipamento inicial, por sua vez, define `finalizar_equipamento_inicial_srd` e coluna `equipamento_inicial`; sua existência no repositório não confirma que seja chamada pela interface ativa nem que esteja aplicada remotamente.

**Limite:** este rastreamento é parcial, baseado em chamadas encontradas nos arquivos citados. Não foram inspecionadas todas as definições SQL das RPCs de conjuração, o fluxo completo de edição de inventário ou o estado remoto. Não houve execução de SQL nem alteração funcional.


## Definições SQL localizadas para conjuração e equipamento inicial — 29/11/2026

A busca no snapshot versionado `docs/snapshots/remote_public_functions.sql` localizou definições para as RPCs de conjuração citadas no rastreamento anterior. O snapshot é evidência documental versionada, não consulta ao banco remoto atual.

- `conjurar_magia_com_acao_srd_manual` valida autenticação e propriedade da ficha, obtém a campanha e, quando ela está em `COMBATE`, chama `consumir_acao_turno_srd(..., 'padrao')`; em seguida delega a resolução a `conjurar_magia_srd_manual`. A resposta inclui dados de combate/economia de ações durante combate.
- `conjurar_magia_com_acao_srd_multialvo` segue o mesmo padrão de autorização/consumo de ação padrão em combate e delega a `conjurar_magia_srd_multialvo`. O snapshot também contém variantes `_v2` e `_v3`; não se deve presumir que sejam a variante chamada pelo frontend sem conferir o nome e os argumentos no ponto de chamada.
- `conjurar_missil_magico_srd_manual` restringe a resolução ao identificador de Míssil Mágico, valida ficha/nível e resultados individuais de d4, calcula o dano e delega a `conjurar_missil_magico_srd`. A definição encontrada não consome ação por si só; a camada de chamada precisa ser verificada separadamente.
- `finalizar_equipamento_inicial_srd` aceita método `pacote` ou `ouro`, valida itens contra `srd_equipment`, verifica custo contra riqueza inicial e grava em `srd_character_equipment`; os itens são inseridos inicialmente sem equipamento ativo. A função também grava o resumo de equipamento inicial na ficha. Isso comprova a lógica existente no snapshot, mas não que o frontend ativo a invoque nem que a definição esteja hoje aplicada remotamente.

O snapshot consultado não contém uma definição com o nome exato `criar_mago_ficha_original_v2`; isso não prova ausência no banco atual ou em outro snapshot. A evidência localizada reforça que há lógica SQL de compra/pacote inicial e consumo de ação em combate, mas não resolve o alinhamento dessas rotinas com o fluxo vigente de ficha nem a implantação remota.

**Limite desta rodada:** comparação entre chamadas frontend já registradas e definições presentes no snapshot documental. Não houve conexão/consulta ao Supabase, execução de SQL ou alteração funcional.


## Rastreamento final das rotas de conjuração da mesa — 29/11/2026

A conferência do handler de conjuração em `mesa.html` identificou os nomes efetivamente chamados pelo frontend:

- Alvo único, exceto Míssil Mágico: `conjurar_magia_com_acao_srd_manual`, com personagem, magia, nível do espaço, alvo e resultados de rolagem.
- Míssil Mágico: `conjurar_missil_magico_srd_manual`, com resultados individuais de dano.
- Cura multialvo: `conjurar_magia_com_acao_srd_multialvo_v3`.
- Outras resoluções multialvo: `conjurar_magia_dano_multialvo_srd` ou `conjurar_magia_efeitos_multialvo`, conforme classificação e regra de efeito.

Após resposta bem-sucedida, o frontend pode atualizar a lista de magias preparadas, dados de combate e cena CBA quando esses campos vêm na resposta. A função `conjurar_magia_com_acao_srd_multialvo_v3` é, portanto, a variante específica de cura multialvo chamada pelo código observado; não se deve confundi-la com as variantes sem sufixo ou `_v2`.

O frontend também consulta inventário de ficha e token por relações distintas e, no caso de NPC vinculado, consulta equipamento/instâncias da ficha de origem e chama `equipar_item_npc_vinculado_srd`. Isso documenta caminhos existentes na mesa, mas não valida o contrato completo de todas as RPCs, sua autorização no estado remoto ou o comportamento em produção.

## Fechamento do escopo documental desta rodada

A organização realizada é **lógica e documental**: inventário, agrupamento por função, dependências de publicação/CI, comparação de SQL por hash, referências locais, divergências do README e rastreamento parcial das rotas de ficha/equipamento/conjuração. Não houve reorganização física de diretórios, exclusão/arquivamento de arquivos, execução de SQL, alteração do Supabase ou teste de campanha real.

A reorganização física permanece bloqueada por três evidências ausentes: finalidade operacional dos SQL da raiz sem par exato; confirmação do estado remoto das migrations/RPCs; e validação de referências externas/serviços para candidatos sem referência interna. Remover ou mover arquivos antes disso não seria uma conclusão segura. A lista de candidatos e os limites acima constituem o inventário de pendências, não uma autorização para apagá-los.

## Conferência direta do Supabase remoto — 29/11/2026

Foi consultado em modo somente leitura o projeto Supabase `Vinculo` (`grrgwxcagvvafdmzsmro`), que está ativo. A tabela `supabase_migrations.schema_migrations` contém **981 registros**, do primeiro versionamento `20261031160944` até `20261123004307`. Foram confirmados registros remotos para as migrations de textos de magias em português (`20261118020707`), conclusão da criação de ficha (`20261121022356`), grimório/preparação/idiomas livres (`20261121023852`), criação da ficha original do Mago v2 (`20261121215802`) e descrições de monstros em português (`20261123004307`).

A consulta ao catálogo de funções confirmou no banco remoto as assinaturas atuais de `criar_mago_ficha_original_v2`, `conjurar_magia_com_acao_srd_manual`, `conjurar_missil_magico_srd_manual`, `conjurar_magia_com_acao_srd_multialvo_v3`, `finalizar_equipamento_inicial_srd` e `equipar_item_npc_vinculado_srd`. Isso elimina a incerteza anterior sobre a presença dessas rotinas no banco, mas não valida seu comportamento integral nem sua correspondência exata com cada arquivo SQL local.

A listagem remota também confirma os catálogos SRD: 607 magias, 110 talentos, 1.021 equipamentos e 445 monstros; existem ainda tabelas de grimório, magias conhecidas e preparadas. A contagem de linhas, isoladamente, não atesta completude, qualidade de tradução ou estado de cada ficha.

**Reconciliação:** o estado remoto já pode ser usado para comparar versões e objetos com o repositório. Ainda não foi feito o diff integral entre os 981 registros remotos e os arquivos locais de migration, nem verificada a finalidade dos SQL de raiz sem par exato. Nenhuma migration foi aplicada; nenhuma tabela, função ou dado foi alterado. As consultas desta seção foram somente leitura.


## Diff integral do histórico remoto de migrations — 29/11/2026

A comparação programática dos **981 registros remotos** com os **693 arquivos locais** em `supabase/migrations` foi concluída por versão e por nome:

- **692 nomes de migration aparecem nos dois lados** (a versão local nem sempre coincide com a remota).
- **289 registros remotos não têm arquivo local com o mesmo nome**.
- **3 arquivos locais não têm registro remoto com o mesmo nome**: `20261104190000_dwarf_barbarian_n1_racial_movement_fixes.sql`, `20261104194500_dwarf_armor_load_classification.sql` e `20261114100500_srd_equipment_toggle_column_grant.sql`.
- A comparação exata por versão+nome não corresponde para a maioria dos registros, pois há divergências de timestamp/versão mesmo quando o nome é igual.

Isso revela **drift significativo entre o histórico remoto e a pasta versionada**, mas não permite concluir que os 289 registros estejam “perdidos”, nem que os 3 arquivos locais devam ser aplicados: migrations podem ter sido registradas fora deste repositório, renomeadas/reversionadas, ou representar históricos diferentes. Aplicar os arquivos locais ausentes sem comparar seus SQL com o schema/estado remoto pode duplicar ou alterar objetos; reconstruir arquivos ausentes a partir de nomes também seria inseguro.

**Pendência documental atualizada:** antes de reorganizar ou executar qualquer SQL, é necessário obter o conteúdo dos registros remotos sem arquivo correspondente e compará-lo semanticamente com os arquivos locais (incluindo os 3 sem registro por nome), além de classificar os 92 SQL da raiz. Nesta rodada, a comparação foi somente leitura; nenhum SQL foi executado e nenhum arquivo foi movido ou removido.


## Análise dos três SQL locais sem registro remoto por nome — 29/11/2026

Os três arquivos foram lidos e confrontados com o objeto remoto quando aplicável:

- `20261104190000_dwarf_barbarian_n1_racial_movement_fixes.sql` redefine `public.srd35_deslocamento_personagem` com cálculo de carga, armadura, movimento acelerado e exceção de anão; também redefine funções de resistência/resolução de magia.
- `20261104194500_dwarf_armor_load_classification.sql` redefine a mesma função de deslocamento, com classificação de armadura por categoria e bônus de monge/bárbaro.
- `20261114100500_srd_equipment_toggle_column_grant.sql` concede UPDATE somente na coluna `equipado` para `authenticated`, mantendo a alteração de quantidade fora desse grant.

A definição remota atual de `srd35_deslocamento_personagem` foi consultada somente para leitura. Ela contém, além do cálculo funcional, verificações de autenticação/autorização e tratamento de peso importado que não aparecem integralmente nesses arquivos locais. Portanto, os dois SQL de deslocamento são versões parciais/anteriores em relação ao objeto remoto; **não devem ser aplicados por repetição**. O grant de coluna foi identificado como alteração de privilégio; a presença remota do privilégio ainda precisa ser verificada diretamente antes de classificar esse arquivo como já refletido.

**Decisão segura:** manter os três arquivos versionados, marcados como históricos/fora do registro remoto nominal, sem aplicar ou remover. A próxima reconciliação deve verificar o privilégio efetivo de `UPDATE(equipado)` e examinar os 92 SQL da raiz por categoria (migration histórica, carga de catálogo, auditoria/consulta ou artefato), preservando os caminhos enquanto houver consumidores não descartados.


**Verificação complementar do grant:** a consulta de privilégios efetivos confirmou que `authenticated` pode atualizar a coluna `equipado` e não pode atualizar `quantidade` em `public.srd_character_equipment`. O efeito pretendido pelo terceiro SQL está presente no banco remoto; isso não identifica qual migration o introduziu. Consulta somente leitura.


## Classificação funcional dos SQL da raiz — 29/11/2026

A classificação abaixo é feita pelo nome e pelo papel aparente; ela organiza a revisão, mas não substitui a leitura do conteúdo nem prova que um arquivo seja executável, aplicado ou descartável. Os caminhos permanecem inalterados.

| Grupo | Arquivos identificados | Tratamento recomendado |
|---|---|---|
| Iniciativa, turno, movimento e combate | `supabase/manual_sql_archive/root-unversioned/cba_iniciativa_migration.sql`, `supabase/manual_sql_archive/root-unversioned/fichas_iniciativa_migration.sql`, `gm_move_player_tokens_on_their_turn.sql`, `srd35_cba_token_combat_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_combat_resolution_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_initiative_3d_roll.sql`, `srd35_initiative_turn_controls_migration.sql`, `srd35_action_economy_migration.sql` | Histórico funcional; comparar com migrations e código antes de qualquer ação. |
| Segurança, identidade e papéis | `supabase/manual_sql_archive/root-unversioned/profile_avatar_migration.sql`, `supabase/manual_sql_archive/root-unversioned/role_ownership_migration.sql`, `supabase/manual_sql_archive/root-unversioned/security_hardening_migration.sql`, `supabase/manual_sql_archive/root-unversioned/security_rpc_guards_migration.sql` | Manter como histórico de segurança; não reaplicar sem análise de efeitos e estado remoto. |
| Estrutura e fluxo de ficha/personagem | `supabase/manual_sql_archive/root-unversioned/srd35_character_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_character_hp_rpc_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_character_sheets_cleanup_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_character_starting_equipment_migration.sql`, `srd35_rule_engine_foundation_migration.sql`, `srd35_schema_reconciliation.sql`, `srd35_race_class_catalog_corrections.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_races_classes_briefing_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_races_classes_progressions_skills_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_npc_archetypes_migration.sql` | Histórico de schema e regras; mudanças de estrutura exigem comparação com banco e aplicação. |
| Magias e conjuração | `supabase/manual_sql_archive/root-unversioned/srd35_domain_spell_casting_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_domain_slot_runtime_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_cleric_domain_slots_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_spell_mastery_parameter_compat_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_spell_progressions_bard_paladin_ranger.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_spell_progressions_core.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_spellcasting_migration.sql`, `srd35_secure_domain_choice_rpc_migration.sql`, `srd35_verify_recent_spells_migration.sql` | Distinguir estrutura/runtime, compatibilidade, progressões e verificação; não presumir fluxo atual de descanso ou consumo. |
| Catálogo de magias — cargas por partes | `supabase/manual_sql_archive/root-unversioned/srd35_spells_catalog_part_01.sql` a `supabase/manual_sql_archive/root-unversioned/srd35_spells_catalog_part_09.sql` | Fontes de carga de conteúdo; preservar e nunca executar em lote sem validar idempotência e destino. |
| Talentos e requisitos | `supabase/manual_sql_archive/root-unversioned/srd35_skills_feats_migration.sql`, `srd35_feat_parameter_catalog_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_feat_parameter_normalization_server_migration.sql`, `srd35_feat_prerequisites_migration.sql`, `srd35_feat_remaining_prerequisites_migration.sql`, `srd35_feat_server_requirements_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_feats_catalog_part_01.sql` a `supabase/manual_sql_archive/root-unversioned/srd35_feats_catalog_part_03.sql` | Separar regras/validação de requisitos das cargas de catálogo. |
| Perícias | `supabase/manual_sql_archive/root-unversioned/srd35_skill_details.sql`, `srd35_skills_missing_summaries_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_skills_catalog_part_01.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_skills_catalog_part_02.sql` | Conteúdo e metadados; conferir dependências com criação/revisão de ficha. |
| Equipamentos e itens mundanos | `supabase/manual_sql_archive/root-unversioned/srd35_equipment_a_entries_migration.sql`, `srd35_equipment_acido_frasco_migration.sql`, `srd35_equipment_adaga_migration.sql`, `srd35_equipment_arcos_armaduras_migration.sql`, `srd35_equipment_armaduras_bestas_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_equipment_audit_exceptions_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_equipment_audit_not_applicable_migration.sql`, `srd35_equipment_category_mapping_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_equipment_individual_audit_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_equipment_individual_audit_v2_migration.sql`, `srd35_equipment_official_catalog_references_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_equipment_catalog_part_01.sql` a `supabase/manual_sql_archive/root-unversioned/srd35_equipment_catalog_part_05.sql`, `srd35_token_equipment_migration.sql` | Separar carga, ajustes pontuais, mapeamento e auditoria; auditorias não são automaticamente migrations de produto. |
| Itens mágicos e monstros — cargas por partes | `supabase/manual_sql_archive/root-unversioned/srd35_magic_items_catalog_part_01.sql` a `supabase/manual_sql_archive/root-unversioned/srd35_magic_items_catalog_part_07.sql`; `supabase/manual_sql_archive/root-unversioned/srd35_monsters_catalog_part_01.sql` a `supabase/manual_sql_archive/root-unversioned/srd35_monsters_catalog_part_05.sql` | Cargas de catálogo; não fazem parte do escopo imediato da ficha Mago e devem permanecer preservadas. |
| Catálogo transversal, traduções e auditoria | `srd35_catalog_completion_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_catalog_conditions_domains_migration.sql`, `srd35_catalog_descriptions_completion_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_catalog_entry_audit_migration.sql`, `srd35_catalog_index_audit_metadata_migration.sql`, `srd35_catalog_official_references_migration.sql`, `srd35_class_feature_translation_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_condition_ability_damaged_verification_migration.sql`, `supabase/manual_sql_archive/root-unversioned/srd35_compendium_migration.sql` | Classificar individualmente como conteúdo, metadado, auditoria ou regra após leitura do SQL. |
| Não classificado só pelo nome | `supabase/manual_sql_archive/root-unversioned/vtt_dnd35_final_migration.sql` | Revisar conteúdo e histórico de aplicação; o sufixo “final” não é evidência de estado final. |

**Resultado:** os SQL da raiz estão agrupados por finalidade aparente para orientar a revisão. Não foi feita reorganização física, execução, exclusão ou alteração do banco. O próximo passo seguro é cruzar cada arquivo com referências textuais no repositório e com seu conteúdo, começando pelos grupos de auditoria/verificação e pelas cargas por partes, sem assumir que ausência de referência significa descarte seguro.


## Fechamento da organização lógica — 29/11/2026

### Inventário consolidado da raiz

A árvore Git recursiva da branch `main` foi consultada integralmente (1.272 entradas; sem truncamento). A raiz contém:

- **Aplicação/publicação:** páginas `index.html`, `lobby.html`, `ficha.html`, `mesa.html`, `dice.html` e `../archive/legacy-pages/ficha-original.html); scripts `mage-sheet-app.js`, `mage-sheet-core.js`, `friends-vtt-ui.js`, `vinculo-ui.js`; folhas de estilo; `package.json` e `capacitor.config.json`.
- **Arte e recursos:** capas de jogador, Mestre, monstros e mundo; `fundo-livro.png`; imagens da coruja.
- **Documentação e especificações:** `README.md`, `PROJECT_CHARTER.md`, `DND35_RULE_ENGINE_ARCHITECTURE.md`, os dois planos da mesa, `srd35_compendium_sources.md` e `srd35_spellcasting_sources.md`.
- **SQL:** 92 arquivos, classificados funcionalmente na seção anterior.
- **Itens para confirmação:** `../archive/legacy-pages/lobby_atualizado.html`, `mobile-build-trigger.txt` e `archive/release-artifacts/vinculo_dnd35_entrega (5).zip`. O arquivo legado, o gatilho de build e o pacote ZIP foram mantidos; ausência de referência encontrada por busca não prova ausência de consumidor externo.
- **Diretórios especializados:** `.github/` (workflows), `docs/` (documentação e snapshots), `scripts/` (ferramentas de validação/empacotamento), `supabase/` (migrations e configuração do backend) e `tests/` (testes e fixtures).

### Decisão de estrutura

A organização foi concluída no nível de inventário, classificação, índice e regras de manutenção. **Não foi feita movimentação física de arquivos da raiz.** Isso é intencional, não uma pendência esquecida: os caminhos das páginas, scripts, estilos, imagens e gatilho de build são contratos consumidos por GitHub Pages, workflows, validação estática e empacotamento Capacitor. O histórico de SQL também é divergente em relação ao diretório de migrations e ao histórico remoto; mover ou eliminar cópias agora criaria uma falsa impressão de reconciliação operacional.

Os 26 pares de SQL byte a byte idênticos permanecem preservados. Os outros 66 arquivos sem par idêntico também permanecem, pois incluem fontes de carga e scripts sem substituto equivalente. Nenhum dos 92 deve ser tratado como instrução de execução. A decisão de manter os SQL na raiz evita quebrar instruções históricas e conserva a rastreabilidade até que haja uma política explícita de arquivamento.

### Validação após os commits documentais

A API do GitHub Actions mostrou a execução mais recente de publicação do Pages na branch `main`, para o commit `44f74e5b9e00f85dab2ec6bef92bbba5b08a9f4b`, concluída com sucesso. Essa evidência confirma a publicação documental desse commit; não equivale à execução de todos os workflows de teste nem valida mudanças de aplicação, pois esta rodada alterou apenas documentação.

### Regras permanentes de manutenção

1. Novos documentos de engenharia, auditoria e decisões devem entrar em `docs/` e ser adicionados ao índice `docs/README.md`.
2. A raiz deve permanecer reservada aos pontos de entrada da aplicação, recursos diretamente referenciados, arquivos de configuração essenciais e documentos-raiz que já tenham referências estáveis.
3. Novos scripts SQL de implantação devem ser criados em `supabase/migrations/` com timestamp e nome descritivo. Scripts de carga, auditoria e consulta não devem ser misturados às migrations sem justificativa explícita.
4. Não reaplicar SQL histórico da raiz. Confirmar primeiro o histórico remoto, os efeitos existentes e as permissões envolvidas.
5. Antes de qualquer movimentação futura, atualizar todas as referências, workflows e scripts de empacotamento no mesmo conjunto de mudanças e executar as validações correspondentes.
6. Manter os snapshots datados como evidência histórica; atualizar o estado atual em documentos próprios, sem reescrever auditorias passadas.
7. A Constituição do Projeto em `PROJECT_CHARTER.md` prevalece sobre planos e instruções antigas; conflito de escopo deve ser registrado antes de qualquer alteração funcional.

**Encerramento:** a estrutura está documentada e navegável, os arquivos têm classificação e critérios claros de manutenção, e os caminhos operacionais foram preservados. A organização física adicional fica deliberadamente condicionada a uma decisão específica sobre arquivamento de históricos, não sendo seguro inferi-la de uma auditoria documental.


### Verificação final do índice e publicação — 30/11/2026

O índice `docs/README.md` foi complementado com as duas referências de proveniência que permaneciam na raiz: `srd35_compendium_sources.md` e `srd35_spellcasting_sources.md`. A conferência automática dos 45 destinos Markdown do índice contra a árvore Git encontrou apenas o link de diretório `snapshots/`, que existe como diretório (e contém snapshots SQL); não há destino de arquivo ausente.

A execução do GitHub Pages para o commit de fechamento `c972902b6580f733e6c68630658734b8b7eef3be` terminou com sucesso. O commit subsequente, que apenas adicionou as duas entradas ao índice (`2aec775e47ab2bc901e4cc6d2027c5cc773a2d2c`), disparou nova publicação; seu resultado será acompanhado separadamente. A validação bem-sucedida do commit anterior não deve ser atribuída automaticamente ao posterior.

A organização documental está concluída. A raiz permanece estável por depender diretamente de publicação e empacotamento; os históricos SQL ficam preservados; e os documentos Markdown em `docs/` estão representados no índice. Não há mudança estrutural adicional que possa ser feita com segurança sem alterar contratos de caminho, descartar evidência histórica ou receber uma decisão explícita de arquivamento.


## Arquivamento seletivo de cópias SQL idênticas — 30/11/2026

A pedido do usuário, foi feita uma organização física conservadora: **26 dos 92 SQL que estavam na raiz** foram movidos para `archive/sql-root-duplicates/`. Cada um foi comparado pelo SHA do blob Git e é byte a byte idêntico a um arquivo em `supabase/migrations/`. O arquivo preserva a lista de pares e a orientação de não executar cópias arquivadas.

Os 66 SQL restantes continuam na raiz porque não há substituto idêntico confirmado. Não foram apagados nem alterados conteúdos SQL; somente seus caminhos foram reorganizados. Referências históricas no README foram atualizadas para os caminhos arquivados. Nenhuma migration foi executada e o Supabase não foi alterado.

A pasta `supabase/migrations/` permanece como repositório canônico de migrations versionadas. `archive/sql-root-duplicates/` é somente preservação de cópias redundantes da raiz.


## Arquivamento dos SQL sem cópia idêntica na raiz — 30/11/2026

Os 66 arquivos SQL restantes da raiz foram movidos, sem alteração de conteúdo, para `supabase/manual_sql_archive/root-unversioned/`. A comparação anterior mostrou que eles não têm blob idêntico em `supabase/migrations/`; por isso, não foram promovidos nem tratados como migrations aplicadas. O grupo inclui cargas de catálogo por partes, scripts de verificação e definições históricas/temáticas.

A busca exaustiva nos 47 documentos Markdown encontrou referências a esses nomes apenas no README da raiz e neste inventário; ambos foram atualizados para os novos caminhos. Os workflows e scripts de publicação não executam SQL da raiz. Nenhum arquivo foi apagado, nenhuma migration foi executada e o banco Supabase permaneceu intacto.

Os arquivos agora ficam organizados por função:
- `supabase/migrations/`: migrations versionadas.
- `supabase/manual_sql_archive/`: SQL auxiliar sem versão e históricos.
- `supabase/manual_sql_archive/root-unversioned/`: SQL antes mantidos na raiz sem cópia idêntica nas migrations.
- `supabase/verification/`: consultas e evidências de verificação.
- `archive/sql-root-duplicates/`: cópias da raiz idênticas a migrations.


## Estado final da organização física — 30/11/2026

A organização seletiva foi aplicada na branch `main`, preservando conteúdos e atualizando as referências internas:

- 26 SQL idênticos a migrations foram arquivados em `archive/sql-root-duplicates/`.
- Os outros 66 SQL antes na raiz, sem cópia byte a byte em migrations, foram arquivados em `supabase/manual_sql_archive/root-unversioned/`.
- O pacote ZIP antigo foi preservado em `archive/release-artifacts/`.
- `lobby_atualizado.html` e `ficha-original.html` foram preservados em `archive/legacy-pages/`; os caminhos originais na raiz agora redirecionam para as cópias arquivadas. Os recursos relativos nas cópias foram ajustados para manter o acesso aos arquivos compartilhados da raiz.
- Permanecem na raiz os pontos de entrada atuais da aplicação, recursos compartilhados, configurações e workflows, `README.md`, `PROJECT_CHARTER.md`, licença e documentos de referência ainda usados.

A estrutura SQL agora separa migrations versionadas, SQL manual/histórico, verificações e cópias redundantes. Os scripts arquivados não são uma sequência executável nem evidência de que tenham sido aplicados. Nenhum arquivo foi apagado; nenhum SQL foi executado; o Supabase não foi alterado.

A validação final deve confirmar a árvore, referências Markdown, sintaxe dos redirects e os workflows de publicação/validação. Arquivos mantidos na raiz por contrato de caminho não devem ser movidos sem atualizar e validar os consumidores.


## Padrão visual oficial e triagem de legado — 2026-12-08

- A ficha passa a seguir docs/FICHA_VISUAL_OFICIAL.md. O padrão fixa carvão/grafite/bronze, tipografia editorial legível, composição limpa e critérios de aceite, sem unificar os fluxos próprios das 11 classes.
- Não apagar ficha.html: continua sendo a rota de consulta/edição de fichas salvas e é referenciada pelo Lobby, pelos testes e pelo empacotamento.
- Não apagar criacao-*.html nem os 11 scripts de classe: são os fluxos individuais restaurados e fazem parte do produto atual.
- Não apagar ficha-original.html (stub da raiz) nem archive/legacy-pages/ficha-original.html: mage-sheet-app.js ainda navega para a rota antiga depois de criar um Mago; o stub encaminha para a página arquivada. Essa dependência deve ser migrada e testada antes de qualquer remoção.
- lobby_atualizado.html e archive/legacy-pages/lobby_atualizado.html são legado/histórico. O stub da raiz preserva links antigos; a cópia arquivada é referência histórica. Não há evidência suficiente para apagar a cópia sem consultar links externos e histórico operacional.
- O diretório archive/ é arquivo histórico, não código carregado automaticamente pela aplicação inteira. A presença de um arquivo nele não é motivo suficiente para apagá-lo.
- Resultado desta triagem: nenhum arquivo antigo foi apagado. As referências encontradas demonstram que pelo menos a rota antiga da ficha do Mago ainda é consumida. A limpeza deve continuar por grupos pequenos, com busca de referências, inspeção de workflows/Capacitor, teste de regressão e rollback antes de cada remoção.
