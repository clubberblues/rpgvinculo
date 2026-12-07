# Modelo de criação — Bárbaro D&D 3.5, nível 1

**Página:** `criacao-barbaro.html`  
**Implementação:** `barbarian-creation-v1.js`  
**Fonte normativa:** D&D 3.5 SRD, página Barbarian: https://www.d20srd.org/srd/classes/barbarian.htm

## Regras próprias da classe

- Tendência: qualquer tendência não leal. As três tendências leais ficam indisponíveis e a criação exige uma escolha não leal.
- Dado de Vida d12; PV no 1º nível = 12 + modificador de Constituição (mínimo 1).
- BBA +1; Fortitude +2, Reflexos +0 e Vontade +0 antes dos modificadores de atributo.
- Perícias por nível: 4 + modificador de Inteligência, multiplicado por 4 no 1º nível.
- Perícias de classe: Escalar, Ofício, Adestrar Animais, Intimidação, Saltar, Ouvir, Cavalgar, Sobrevivência e Natação.
- **Deslocamento Rápido:** +3 m ao deslocamento terrestre quando estiver sem armadura, com armadura leve ou média e sem carga pesada. O bônus é apresentado como condicional; não altera automaticamente o deslocamento base.
- **Analfabetismo:** o Bárbaro não sabe ler nem escrever por padrão. Antes da distribuição de perícias, pode optar por gastar 2 pontos de perícia para aprender a ler e escrever todos os idiomas que consegue falar. O custo é descontado do orçamento e registrado separadamente.
- **Fúria (1/dia):** +4 Força, +4 Constituição, +2 de bônus moral em testes de Vontade e –2 na CA. Dura 3 + o modificador de Constituição após o aumento de +4. O aumento de Constituição concede +2 PV por nível durante a Fúria. Ao terminar, o Bárbaro fica fatigado pelo restante do encontro. A ficha registra a regra, sem ativar efeitos automáticos de combate ou controlar usos narrativos.
- Proficiências: armas simples e marciais; armaduras leves e médias; escudos, exceto escudo de corpo.
- Não recebe talento adicional de classe no 1º nível. Mantém o talento normal e o talento adicional racial, se humano.
- Não possui conjuração.
- Riqueza inicial: 4d4 × 10 PO. Inventário livre para registro manual; sem kit ou loja.

## Fluxo

1. Identidade e idade, com escolha obrigatória de tendência não leal.
2. Distribuição de atributos (25 pontos).
3. Características do Bárbaro e decisão opcional de alfabetização.
4. Distribuição de perícias com o orçamento já descontando os 2 pontos, se escolhida a alfabetização.
5. Talentos normais e raciais elegíveis.
6. Riqueza inicial e traje.
7. Revisão e salvamento.

## Persistência

Usa o RPC existente `criar_personagem_srd` e atualiza `srd_character_sheets` com atributos, PV, perícias, talentos, riqueza, proficiências e as três características em `identidade.caracteristicas_classe`. A alfabetização fica registrada como estado e custo de perícia; os totais de pontos incluem esse custo. O estado de conjuração é marcado como inexistente.

## Estado de verificação

- Dados de classe conferidos contra o SRD 3.5.
- Progressão de 20 níveis e características de 1º nível já existem no catálogo.
- Teste prático de navegador e criação autenticada ficam reservados para a rodada final, após as classes restantes estarem prontas.
