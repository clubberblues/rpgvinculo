# SQL históricos sem cópia idêntica em migrations

Este diretório preserva 66 arquivos SQL que estavam na raiz do repositório e não possuem correspondência byte a byte em `supabase/migrations/`.

**Não são uma sequência de migrations e não devem ser executados em lote.** O conjunto contém scripts manuais de carga de catálogo, verificações, correções e definições históricas. A ausência de uma cópia idêntica não comprova que o script esteja pendente, aplicado ou obsoleto.

Antes de reutilizar um arquivo:
1. confira seu conteúdo e dependências;
2. consulte `supabase/migrations/` e o histórico remoto;
3. confirme o estado atual do schema e dos dados;
4. revise permissões e efeitos antes de qualquer execução.

Os arquivos foram movidos sem alteração de conteúdo. Nenhuma migration foi executada e nenhum dado do Supabase foi alterado.
