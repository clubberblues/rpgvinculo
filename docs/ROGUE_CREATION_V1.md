# Modelo de criação — Ladino D&D 3.5, nível 1

**Página:** `criacao-ladino.html`  
**Implementação:** `rogue-creation-v1.js`  
**Fonte normativa:** D&D 3.5 SRD, página Rogue: https://www.d20srd.org/srd/classes/rogue.htm

## Regras próprias da classe

- Dado de Vida d6; PV no 1º nível = 6 + modificador de Constituição (mínimo 1).
- BBA +0; Fortitude +0, Reflexos +2 e Vontade +0 antes dos modificadores de atributo.
- Perícias por nível: 8 + modificador de Inteligência, multiplicado por 4 no 1º nível.
- Tendência: qualquer uma.
- **Ataque Furtivo +1d6:** dano adicional quando o alvo perde seu bônus de Destreza na CA ou quando está flanqueado. Ataques à distância só aplicam o dano extra até 9 m. O dano adicional não é multiplicado em acertos críticos e não afeta criaturas imunes a acertos críticos ou sem anatomia vulnerável. Com porrete ou ataque desarmado, pode causar dano não letal.
- **Encontrar Armadilhas:** permite localizar armadilhas com CD acima de 20 e armadilhas mágicas, além de desarmar armadilhas mágicas com Operar Mecanismo. A resolução permanece narrativa/manual, sem automação de armadilhas na ficha.
- Proficiências: todas as armas simples, além de besta de mão, rapieira, porrete, arco curto e espada curta; armaduras leves; sem escudos.
- Não possui conjuração nem talento adicional de classe no 1º nível.
- Riqueza inicial: 4d4 × 10 PO. Inventário livre para registro manual; sem kit ou loja.

## Fluxo

1. Identidade e idade.
2. Distribuição de atributos (25 pontos).
3. Distribuição de perícias (8 + INT, ×4 no 1º nível).
4. Confirmação das características automáticas: Ataque Furtivo e Encontrar Armadilhas.
5. Escolha do talento normal e do talento adicional racial humano, se aplicável.
6. Riqueza inicial e traje.
7. Revisão e salvamento.

## Persistência

Usa o RPC existente `criar_personagem_srd` e atualiza `srd_character_sheets` com atributos, PV, perícias, talentos normais, riqueza e proficiências. As duas características de classe são registradas em `identidade.caracteristicas_classe`; o estado de conjuração é marcado como inexistente.

## Estado de verificação

- Regras de 1º nível conferidas contra o SRD 3.5.
- Progressão de BBA, resistências, perícias e características de classe conferidas no catálogo de regras.
- Teste prático de navegador e criação autenticada ficam reservados para a rodada final, após as classes restantes estarem prontas.
