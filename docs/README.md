# Índice da documentação

Este arquivo é o ponto de entrada para a documentação do repositório. Os documentos permanecem em suas localizações atuais; este índice organiza sua descoberta sem mover arquivos nem alterar o produto.

## Como interpretar a documentação

- **Estado e comportamento observados:** consulte os documentos de estado e, para comportamento implementado, confirme no código da branch `main`.
- **Escopo e decisões:** consulte a carta do projeto e decisões registradas; elas descrevem a direção acordada, não necessariamente o estado implementado.
- **Planos, blueprints e especificações:** podem ser históricos ou representar intenção. Compare-os com o estado atual antes de tratá-los como requisitos executáveis.
- **Snapshots, inventários e reconciliações de banco:** são evidências datadas. Não comprovam o estado remoto atual nem que uma migration foi aplicada.
- **SQL:** não execute arquivos isolados com base apenas no nome ou em instruções antigas. Verifique propósito, dependências, histórico e estado remoto.

Para a classificação dos arquivos da raiz, dependências de publicação/CI, comparação de SQL e limites conhecidos da organização, consulte [Inventário e plano de organização do repositório](REPO_ORGANIZATION.md).

## Estado atual e direção

- [Estado atual do projeto](PROJECT_STATE.md) — visão geral do estado registrado.
- [Status da reconstrução da ficha do Mago](MAGE_SHEET_REBUILD_STATUS.md) — implementação, verificações e pendências específicas do Mago.
- [Arquitetura](ARCHITECTURE.md) — visão arquitetural; distingue implementação atual de arquitetura-alvo.
- [Carta do projeto](../PROJECT_CHARTER.md) — escopo e princípios.
- [Roadmap](ROADMAP.md) — planejamento, com ressalvas de atualidade descritas no próprio documento.
- [Item de trabalho ativo/histórico](ACTIVE_WORK_ITEM.md) — registro de trabalho anterior; consultar o aviso de status no início.
- [Inventário e plano de organização do repositório](REPO_ORGANIZATION.md) — classificação da raiz e sequência segura antes de mover arquivos.

## Fichas de personagem

- [Especificação da reconstrução da ficha](character-sheet-rework-spec.md)
- [Contrato de integração da ficha original](original-sheet-integration-contract.md)
- [Blueprint da ficha de Mago](wizard-character-sheet-blueprint.md)
- [Especificação da ficha de Mago](wizard-character-sheet-spec.md)
- [Contrato de mecânicas de habilidades](ability-mechanics-contract.md)

Leia esses documentos junto do status atual do Mago; especificações e blueprints podem descrever intenção ou decisões históricas, não necessariamente funcionalidades concluídas.

## Mesa e VTT

- [Escopo da interface VTT de amigos](FRIENDS_VTT_SCOPE.md)
- [Auditoria da interface VTT de amigos](FRIENDS_VTT_AUDIT.md)
- [Mapa de integração](INTEGRATION_MAP.md)
- [Sistema visual da mesa](mesa-visual-system.md)
- [Sistema visual do VTT](vtt-visual-system.md)
- [Plano de auditoria da mesa — 2 nov. 2026](../PLANO_AUDITORIA_MESA_2026-11-02.md)
- [Plano mestre da mesa](../PLANO_MESTRE_MESA.md)

## Dados, banco e segurança

- [Modelo de dados](DATA_MODEL.md)
- [Reconciliação de migrations](MIGRATION_RECONCILIATION.md)
- [Snapshot do schema remoto](REMOTE_SCHEMA_SNAPSHOT.md)
- [Inventário de RPCs](RPC_INVENTORY.md)
- [Contratos de ações](ACTION_CONTRACTS.md)
- [Inventário de mutações CBA](CBA_MUTATION_INVENTORY.md)
- [Revisão de SECURITY DEFINER](SECURITY_DEFINER_REVIEW.md)
- [Políticas de Storage — snapshot](STORAGE_POLICIES_SNAPSHOT.md)
- [Funções remotas de movimento de turno](REMOTE_TURN_MOVEMENT_FUNCTIONS.md)
- [Funções remotas de AOO](REMOTE_AOO_FUNCTIONS.sql.md)
- [Protocolo de ordem de locks — rascunho](LOCK_ORDER_PROTOCOL_DRAFT.md)
- [Reconciliação de AOO](AOO_RECONCILIATION.md)

Snapshots e inventários são registros de auditoria datados; não os trate como garantia de que o estado remoto permanece idêntico.

## Testes, operação e plataforma

- [Estratégia de testes](TEST_STRATEGY.md)
- [Arquitetura de testes de CI](CI_TEST_ARCHITECTURE.md)
- [Aplicativo Android](ANDROID_APP.md)
- [Registro de auditoria](AUDIT_REGISTER.md)
- [Progresso](PROGRESS.md)
- [Snapshot do consultor — 9 nov. 2026](ADVISOR_SNAPSHOT_2026-11-09.md)

## Fontes e proveniência dos catálogos


- [Fontes do compêndio D&D 3.5](../srd35_compendium_sources.md) — referências e proveniência do catálogo.
- [Fontes de conjuração D&D 3.5](../srd35_spellcasting_sources.md) — referências específicas do sistema de magia.

## Arquivos preservados e histórico

- [Cópias SQL históricas idênticas](../archive/sql-root-duplicates/README.md) — 26 cópias byte a byte idênticas a migrations.
- [SQL sem versão arquivados](../supabase/manual_sql_archive/README.md) — scripts auxiliares e 66 SQL antes mantidos na raiz, sem correspondência idêntica em migrations.
- [Páginas web antigas](../archive/legacy-pages/README.md) — versões antigas do lobby e da ficha, com redirecionamentos nos caminhos originais.
- [Artefatos de entrega antigos](../archive/release-artifacts/README.md) — pacote ZIP preservado para referência.

## Histórico e snapshots

- [Snapshots](snapshots/) — materiais preservados para referência histórica.

## Documentos na raiz

A raiz também contém documentos de arquitetura, escopo e planos datados. Consulte [Carta do projeto](../PROJECT_CHARTER.md), [Arquitetura do motor de regras D&D 3.5](../DND35_RULE_ENGINE_ARCHITECTURE.md), [Plano de auditoria da mesa](../PLANO_AUDITORIA_MESA_2026-11-02.md) e [Plano mestre da mesa](../PLANO_MESTRE_MESA.md). Arquivos SQL na raiz incluem scripts e migrations de épocas distintas; não execute um arquivo isoladamente sem verificar seu propósito, dependências e se já foi aplicado.


## Padrões oficiais da ficha

- [Modelo visual oficial da ficha](FICHA_VISUAL_OFICIAL.md) — identidade carvão/grafite/bronze, tipografia, composição, interação e critérios de aceite.
