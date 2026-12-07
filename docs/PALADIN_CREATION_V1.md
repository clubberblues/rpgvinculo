# Modelo de criação — Paladino D&D 3.5, nível 1

**Página:** `criacao-paladino.html`  
**Implementação:** `paladin-creation-v1.js`  
**Entrada:** seleção prévia de raça e classe no compêndio do lobby.  
**Fonte normativa:** D&D 3.5 SRD, página Paladin: https://www.d20srd.org/srd/classes/paladin.htm

## Regras próprias da classe

- Tendência obrigatória: Leal e Boa. A ficha fixa essa opção e não permite substituí-la durante a criação.
- Dado de Vida d10; PV no 1º nível = 10 + modificador de Constituição (mínimo 1).
- BBA +1; Fortitude +2, Reflexos +0 e Vontade +0 antes dos modificadores de atributo.
- Perícias por nível: 2 + modificador de Inteligência, multiplicado por 4 no 1º nível.
- Perícias de classe: Concentração, Ofício, Diplomacia, Adestrar Animais, Cura, Conhecimento (Nobreza), Conhecimento (Religião), Profissão, Cavalgar e Sentir Motivação.
- Características de 1º nível concedidas automaticamente:
  - **Aura do Bem (Ext):** força equivalente ao nível de Paladino.
  - **Detectar o Mal (SM):** uso à vontade, como a magia.
  - **Destruir o Mal (Sob):** uma vez por dia; em um ataque corpo a corpo normal contra criatura maligna, soma o modificador de Carisma à jogada de ataque e causa dano adicional igual ao nível de Paladino. Se o alvo não for maligno, o uso é desperdiçado.
- Não antecipar características posteriores: Graça Divina e Imposição das Mãos (2º), Aura de Coragem e Saúde Divina (3º), Expulsar Mortos-vivos e início da conjuração (4º), montaria especial (5º), Remover Doença (6º).
- Proficiências: armas simples e marciais; armaduras leves, médias e pesadas; escudos, exceto escudo de corpo.
- O Paladino não recebe talento adicional de classe no 1º nível. O personagem escolhe o talento normal e, se humano, o talento adicional racial.
- Conjuração divina preparada começa no 4º nível, usa Sabedoria e tem nível de conjurador igual à metade do nível de Paladino. No 1º nível não há espaços nem seleção de magias. O catálogo apresenta 45 magias da classe com nome e descrição em português para consulta; preparação fica para a campanha.
- Riqueza inicial: 6d4 × 10 PO. O inventário permanece livre para anotações manuais; não há loja nem kit inventado. O traje comum gratuito é escolhido entre as opções padrão.

## Fluxo

1. Identidade e idade, com tendência Leal e Boa fixa.
2. Compra de atributos (25 pontos, ajustes raciais/etários aplicados depois).
3. Distribuição de perícias, mantendo todas as perícias visíveis e destacando as de classe.
4. Escolha dos talentos válidos para o 1º nível.
5. Apresentação das três características automáticas do Paladino.
6. Consulta à lista de magias (sem seleção ou preparação antecipada).
7. Riqueza inicial e traje.
8. Revisão da ficha e salvamento.

## Persistência

A criação usa o RPC existente `criar_personagem_srd`, depois atualiza `srd_character_sheets` com atributos, PV, perícias, talentos, riqueza, estado de conjuração futuro e os dados de classe em `identidade.caracteristicas_classe`. A tendência Leal e Boa também fica registrada na identidade da ficha. A imagem segue o bucket existente `character-portraits`.

## Correção do catálogo

A auditoria contra a tabela SRD encontrou a Vontade do Paladino indevidamente marcada como progressão boa no catálogo. A regra correta é Fortitude boa, Reflexos ruins e Vontade ruim. O registro `srd_classes.von_bom` foi corrigido para `false`, e os 20 valores de `srd_class_level_progressions.base_will` foram alinhados à progressão de Reflexos. A ficha apresenta os valores do 1º nível como Fortitude +2, Reflexos +0 e Vontade +0.

## Estado de verificação

- Regras do 1º nível conferidas contra o SRD 3.5.
- Catálogo de magias da classe: 45 registros com nome e descrição em português.
- Progressão de classe: 20 níveis; progressão de espaços começa no 4º nível.
- Teste prático de navegador e criação autenticada ficam reservados para a rodada final, após as classes restantes estarem prontas.
