# Modelo de criação — Guerreiro D&D 3.5, nível 1

**Página:** `criacao-guerreiro.html`  
**Implementação:** `fighter-creation-v1.js`  
**Fonte normativa:** D&D 3.5 SRD, página Fighter: https://www.d20srd.org/srd/classes/fighter.htm

## Regras próprias da classe

- Dado de Vida d10; PV no 1º nível = 10 + modificador de Constituição (mínimo 1).
- BBA +1; Fortitude +2, Reflexos +0 e Vontade +0 antes dos modificadores de atributo.
- Perícias por nível: 2 + modificador de Inteligência, multiplicado por 4 no 1º nível.
- Perícias de classe: Adestrar Animais, Escalar, Ofício, Intimidação, Saltar, Cavalgar e Natação.
- **Talento adicional de Guerreiro:** uma escolha adicional no 1º nível, separada do talento normal e do talento adicional racial humano. A lista é filtrada pelas descrições portuguesas que marcam explicitamente os talentos adicionais de Guerreiro (46 entradas do catálogo). Os pré-requisitos de atributos, BBA, classe, nível, perícias, proficiência e talentos exigidos são conferidos. Pré-requisitos que dependam de um talento normal podem ser completados na etapa seguinte; a ficha revalida tudo antes de salvar.
- Proficiências: todas as armas simples e marciais; armaduras leves, médias e pesadas; todos os escudos, inclusive escudo de corpo.
- Não possui conjuração nem outras características de classe no 1º nível além do talento adicional.
- Riqueza inicial: 6d4 × 10 PO. Inventário livre para registro manual; sem kit ou loja.

## Fluxo

1. Identidade e idade.
2. Distribuição de atributos (25 pontos).
3. Distribuição de perícias (2 + INT, ×4 no 1º nível).
4. Escolha do talento adicional de Guerreiro, com busca e catálogo próprio.
5. Escolha do talento normal e do talento racial humano, se aplicável.
6. Riqueza inicial e traje.
7. Revisão e salvamento.

## Persistência

Usa o RPC existente `criar_personagem_srd` e atualiza `srd_character_sheets` com atributos, PV, perícias, talentos normais, talento adicional, riqueza e proficiências. O talento de classe é registrado em `identidade.caracteristicas_classe.talento_adicional` e em `talentos_detalhados` com origem própria. O estado de conjuração é marcado como inexistente.

## Estado de verificação

- Regras de 1º nível conferidas contra o SRD 3.5.
- Catálogo português de talentos disponível; 46 entradas marcadas como talentos adicionais de Guerreiro.
- Teste prático de navegador e criação autenticada ficam reservados para a rodada final, após as classes restantes estarem prontas.
