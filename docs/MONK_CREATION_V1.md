# Modelo de criação — Monge D&D 3.5, nível 1

**Página:** `criacao-monge.html`  
**Implementação:** `monk-creation-v1.js`  
**Fonte normativa:** D&D 3.5 SRD, página Monk: https://www.d20srd.org/srd/classes/monk.htm

## Regras próprias da classe

- Dado de Vida d8; PV no 1º nível = 8 + modificador de Constituição (mínimo 1).
- BBA +0; Fortitude +2, Reflexos +2 e Vontade +2 antes dos modificadores de atributo.
- Perícias por nível: 4 + modificador de Inteligência, multiplicado por 4 no 1º nível.
- Tendência obrigatoriamente leal: leal e bom, leal e neutro ou leal e mau.
- **Bônus na CA:** soma o modificador de Sabedoria enquanto estiver sem armadura, sem escudo e sem carga média ou pesada.
- **Rajada de Golpes:** no 1º nível, um ataque adicional durante um ataque total; os ataques da rajada sofrem –2. Requer as condições de classe: sem armadura, escudo ou carga média/pesada.
- **Ataque Desarmado:** dano base 1d6 para criatura Média, 1d4 para Pequena e 1d8 para Grande; pode causar dano letal ou não letal e aplica o modificador total de Força.
- **Talento automático:** Ataque Desarmado Aprimorado, recebido no 1º nível.
- **Talento adicional de classe:** escolha entre Agarrar Aprimorado e Punho Atordoante. O Monge pode escolher um deles no 1º nível mesmo sem atender aos pré-requisitos normais. A escolha é separada dos talentos normais e do talento adicional racial humano.
- Proficiências: clube, besta leve, besta pesada, adaga, machadinha, azagaia, kama, nunchaku, bordão, sai, shuriken, siangham e funda. Sem proficiência com armaduras ou escudos.
- Não possui conjuração nem deslocamento aprimorado no 1º nível.
- Riqueza inicial: 5d4 PO. Inventário livre para registro manual; sem kit ou loja.

## Fluxo

1. Identidade, idade e tendência leal.
2. Distribuição de atributos (25 pontos).
3. Distribuição de perícias (4 + INT, ×4 no 1º nível).
4. Confirmação do Ataque Desarmado Aprimorado automático e escolha do talento adicional de Monge.
5. Escolha do talento normal e do talento adicional racial humano, se aplicável.
6. Riqueza inicial e traje.
7. Revisão e salvamento.

## Persistência

Usa o RPC existente `criar_personagem_srd` e atualiza `srd_character_sheets` com atributos, PV, perícias, talentos normais, os dois talentos de classe, riqueza e proficiências. O talento de classe escolhido é registrado com a origem `talento_adicional_de_classe` e a dispensa de pré-requisitos; Ataque Desarmado Aprimorado é registrado como recebido automaticamente. O estado de conjuração é marcado como inexistente.

## Estado de verificação

- Regras de 1º nível conferidas contra o SRD 3.5.
- IDs e descrições em português dos três talentos de classe conferidos no catálogo.
- Teste prático de navegador e criação autenticada ficam reservados para a rodada final, após as classes restantes estarem prontas.
