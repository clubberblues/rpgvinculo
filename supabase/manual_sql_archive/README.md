# SQL auxiliar sem versão

Arquivos SQL auxiliares, experimentais, corretivos ou de reconciliação que não têm timestamp de migração. Alguns efeitos já aparecem no banco de produção; outros são marcadores supersedidos ou propostas ainda não verificadas.

**Não executar estes arquivos em lote.** Antes de reutilizar qualquer um, comparar sua definição com o estado atual do banco e com o histórico oficial em `supabase/migrations`.

## SQL históricos anteriormente mantidos na raiz

A subpasta `root-unversioned/` preserva 66 scripts SQL sem correspondência byte a byte em `supabase/migrations/`. São fontes manuais/históricas (incluindo cargas de catálogo e definições de épocas distintas), não migrations versionadas. Não os execute em lote nem presuma que estejam aplicados. A lista e o contexto de arquivamento estão em [README da subpasta](root-unversioned/README.md).
