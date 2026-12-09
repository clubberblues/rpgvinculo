# Modelo visual oficial da ficha — Vínculo RPG

**Status:** padrão oficial aprovado em 2026-12-08.  
**Aplicação:** criação, revisão, consulta e edição das fichas D&D 3.5 das 11 classes básicas.

Este documento transforma o modelo visual recuperado e aprovado pelo usuário em referência obrigatória para novas telas e refatorações. Em caso de divergência entre protótipos antigos e este padrão, este documento prevalece para decisões visuais; regras, fluxos de classe e contratos de dados continuam regidos por suas especificações próprias.

## Identidade visual

- **Tema:** carvão, grafite e bronze envelhecido; aparência sóbria, editorial e de livro de fantasia.
- **Fundo:** carvão quase preto (#0b0c0e / #111315).
- **Superfícies:** carvão e grafite (#151719, #1b1e20, #202426).
- **Linhas e divisórias:** cinza-aço escuro (#34383a, #454238).
- **Destaque:** bronze/dourado envelhecido (#c4a46a); realce claro (#e1c58d).
- **Texto principal:** marfim (#eee9df); texto secundário cinza neutro (#a7a39a).
- **Estados:** verde somente para sucesso pontual; vermelho somente para erro/perigo. Nenhuma cor de estado pode virar cor estrutural do tema.
- **Proibido:** fundo verde, cartões verdes dominantes, gradientes verdes, cores saturadas sem função semântica.

## Tipografia

- Títulos e pequenos rótulos editoriais: Cinzel.
- Texto, descrições, controles e leitura contínua: EB Garamond ou uma serifada legível equivalente, conforme o modelo aprovado.
- Números, tabelas e controles compactos: fonte altamente legível e com algarismos tabulares quando apropriado.
- Hierarquia clara; não usar letras minúsculas demais, tracking excessivo em textos longos ou títulos gigantes.

## Composição e comportamento

1. A ficha deve parecer um documento de personagem de RPG, não um painel administrativo genérico.
2. Priorizar alinhamento, simetria, respiro e leitura. Cards devem ter alturas e larguras coerentes com seu conteúdo.
3. Evitar cartões gigantes, grids espremidos, excesso de bordas, cabeçalhos redundantes e espaços vazios sem função.
4. A arte do personagem deve integrar a composição sem moldura quadrada ostensiva; preservar escala e posicionamento quando a funcionalidade estiver disponível.
5. A identidade e os dados centrais devem ter hierarquia visual clara; atributos, defesa e status não podem se sobrepor.
6. Navegação de etapas deve ser discreta e contextual, sem competir com o conteúdo.
7. Transições entre etapas devem levar o conteúdo ao topo da nova etapa.
8. Em telas menores, reorganizar conteúdo sem cortar campos, controles, descrições ou ações.
9. Não criar títulos, grupos ou seções de regras que não tenham sido solicitados ou que não pertençam à ficha.
10. Cada classe conserva seu próprio fluxo e suas particularidades. Compartilhar componentes e tokens visuais não autoriza transformar as 11 fichas em um formulário genérico.

## Componentes e interação

- Controles de atributo usam botões de diminuir/aumentar ao redor do valor, com modificador claramente separado.
- Cards de perícia e talento devem ser compactos, legíveis e consistentes; detalhes longos podem abrir em uma área de briefing.
- Estados desabilitados devem explicar visualmente a restrição, sem esconder requisitos importantes.
- Botões primários usam bronze; ações secundárias usam grafite e borda neutra.
- Foco, hover, seleção, erro e sucesso precisam de contraste acessível e não podem depender apenas da cor.

## Regras de preservação técnica

- Não alterar IDs, nomes de campos, classes CSS, atributos data-*, contratos JS, parâmetros de URL, persistência ou RPCs em uma mudança somente visual.
- Não substituir um fluxo individual de classe por `ficha.html` ou por um fluxo universal sem decisão explícita e testes.
- Não remover páginas, scripts, estilos, assets, tabelas, RPCs ou migrations antigos apenas por parecerem redundantes.
- Antes de apagar qualquer legado: provar que não há referências ativas em HTML/JS/CSS, imports dinâmicos, URLs, workflows, Capacitor, testes, documentação operacional ou consumidores externos; comparar conteúdo e função; garantir cópia/rollback; executar os testes afetados.
- Arquivos históricos já arquivados devem permanecer como histórico até existir decisão de descarte baseada em dependências verificadas.
- Mudanças visuais não podem alterar regras D&D 3.5 nem dados salvos.

## Critérios de aceite visual

- Nenhum elemento cortado, sobreposto ou fora do card.
- Nenhuma barra/coluna horizontal inesperada em desktop; rolagem horizontal só quando for necessária e evidente em conteúdo tabular.
- Texto integralmente legível em desktop e celular.
- Componentes equivalentes mantêm dimensões, espaçamentos e estados consistentes.
- Os 11 fluxos mantêm suas escolhas e etapas próprias.
- Testes automatizados passam e a inspeção manual cobre criação, revisão/consulta e edição quando aplicável.

## Relação com outros documentos

- Este documento define a identidade visual da ficha.
- `docs/character-creation-flow-v2.md` e documentos por classe definem fluxo e escolhas.
- `docs/character-sheet-rework-spec.md` define escopo funcional.
- `docs/ARCHITECTURE.md` e `docs/DATA_MODEL.md` definem arquitetura e persistência.
- `docs/mesa-visual-system.md` permanece referência visual da Mesa/VTT; sua identidade carvão/bronze é compatível, mas as regras de composição da Mesa não substituem o layout da ficha.
