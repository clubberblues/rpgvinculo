# Organização do repositório — inventário e plano seguro

## Princípio

Este documento registra a organização lógica da raiz sem mover arquivos. A aplicação publica páginas e recursos a partir de caminhos existentes; migrations e scripts SQL também podem ter dependências operacionais. Antes de mover qualquer arquivo, verificar referências no código, workflows, publicação e histórico de aplicação no Supabase.

## Raiz — grupos identificados

### Aplicação web e recursos diretamente associados

- Páginas: `index.html`, `lobby.html`, `mesa.html`, `ficha.html`, `ficha-original.html`, `dice.html`.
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

- `lobby_atualizado.html`: indicado no README como legado e não sincronizado com `lobby.html`; manter até verificar referências externas e intenção de arquivamento.
- `vinculo_dnd35_entrega (5).zip`: identificar conteúdo, origem e se é artefato reproduzível antes de arquivar ou remover.
- `mobile-build-trigger.txt`: verificar qual workflow/serviço o consome antes de editar ou remover.
- `vtt_dnd35_final_migration.sql` e demais SQL de raiz: preservar até reconciliação explícita com migrations e banco remoto.

## Próxima sequência recomendada

1. Fazer busca de referências aos arquivos candidatos a legado/artefato.
2. Comparar SQL da raiz com `supabase/migrations` e inventariar duplicatas por conteúdo, não apenas por nome.
3. Atualizar README para refletir apenas fatos verificados e apontar para os índices.
4. Só então propor movimentos/arquivamentos em um commit pequeno, com caminhos e referências atualizados.
5. Validar publicação estática e testes disponíveis após cada mudança estrutural.

## Limite desta etapa

Este inventário é baseado na listagem da raiz da branch `main`; não prova uso em produção, aplicação de migrations nem ausência de referências externas. Nenhum arquivo de aplicação ou SQL foi movido, renomeado ou removido nesta etapa.


## Resultado da busca de referências — 29/11/2026

A busca de código do GitHub pela branch padrão não retornou ocorrências para `lobby_atualizado.html`, `mobile-build-trigger.txt`, `vinculo_dnd35_entrega` ou `vtt_dnd35_final_migration.sql`. Esse resultado é inconclusivo: a busca pode não indexar todos os arquivos, não cobre referências externas nem comprova o consumo por serviços de publicação. Portanto, nenhum dos quatro arquivos foi removido ou movido com base apenas nessa busca.

O README da raiz confirma que `lobby_atualizado.html` é tratado como legado e que o pacote publicado utiliza caminhos da raiz. Também contém instruções e afirmações históricas de implantação; revisar e reconciliar esse conteúdo com o escopo atual antes de reescrevê-lo. A próxima ação segura é comparar os arquivos SQL da raiz com `supabase/migrations` por conteúdo e conferir os workflows de publicação/empacotamento.


## Reconciliação inicial dos SQL — 29/11/2026

A listagem da branch `main` mostra 92 arquivos `.sql` na raiz e 693 arquivos em `supabase/migrations`. A comparação por nomes identificou diversos pares de raiz/migration com nomes equivalentes (por exemplo, segurança, economia de ações, iniciativa, catálogo e equipamento), mas também SQL raiz sem par de nome evidente e arquivos de carga `*_catalog_part_*.sql` que não aparecem como migrations com o mesmo nome.

Isso não determina duplicidade de conteúdo nem estado de aplicação: nomes semelhantes podem conter ajustes diferentes, e arquivos de catálogo por partes podem ser fontes de carga. Não mover, apagar ou executar esses arquivos como parte da organização. A reconciliação correta exige comparar conteúdo/hash e identificar quais arquivos são fontes de carga, histórico de implantação ou migrations efetivamente registradas no banco.

A pasta `.github/workflows` contém workflows de APK Android, validações de sintaxe da ficha e mesa, smoke check do Pages, testes PostgreSQL e validação estática. Antes de alterar caminhos da raiz, revisar os `paths` e comandos desses workflows, além do `capacitor.config.json` e dos imports das páginas.

**Resultado desta rodada:** inventário e comparação nominal documentados; nenhuma alteração em código, SQL, banco ou caminhos de publicação.
