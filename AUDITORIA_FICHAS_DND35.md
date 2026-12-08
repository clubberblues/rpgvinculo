# Auditoria das fichas D&D 3.5 — registro contínuo

## Objetivo e limites
- Auditar os 11 modelos já construídos, começando pelo **Mago**.
- Conferir fidelidade às regras D&D 3.5 e se os atributos/decisões atualizam os campos derivados corretamente.
- Conferir criação, edição, carregamento e persistência.
- **Não reconstruir fichas nem ampliar funcionalidades.**
- **Não alterar código de produção durante a auditoria.** Registrar defeitos comprovados; correções só em etapa separada e pontual.
- Diferenciar regras automatizadas de campos deliberadamente manuais/narrativos.

## Como retomar
1. Ler este arquivo primeiro.
2. Consultar os arquivos e SHAs listados abaixo na branch `main`; conferir se mudaram antes de continuar.
3. Retomar em **Mago — CA, atributos e dependências**, depois demais áreas da ficha do Mago.
4. Ao concluir cada classe, atualizar este registro com evidências, testes, defeitos e próximo ponto.
5. Ao final, consolidar a matriz das 11 classes.

## Escopo atual — Mago

### Arquivos identificados na main
- `mage-creation-v2.js` — criação guiada do Mago. SHA: `c4d4247fa88e581286b3dc36b3e14e4198595d62`.
- `criacao-mago.html` — página de criação que carrega `mage-creation-v2.js`. SHA: `3b71737bea76a946ff59fdc2b4b5901a0bb5cdea`.
- `archive/legacy-pages/ficha-original.html` — modelo original de ficha que carrega o motor de edição do Mago. SHA: `2007564e2866c76f862be047625a61912c1aff64`.
- `mage-sheet-app.js` — integração de edição/cálculos/salvamento da ficha do Mago. SHA: `f8f3ec9624bc408899aeaeb24ae654539c02a5cf`.
- `mage-sheet-core.js` — coleta/hidratação de campos da ficha. SHA: `1d9f4b495a0b19392d2096071187a55fba92fce9`.
- `character-creation-rules.js` — regras compartilhadas de compra de atributos, modificadores, tamanho, perícias e magias iniciais. SHA: `04661a8466357fd6c9deb9937d401b40dc9dec76`.
- `race-rules.js` — modificadores raciais compartilhados. SHA: `61aa7ba12947126ed7ca14cf9ce14c301162046b`.
- `tests/character-creation-rules.test.js` — testes compartilhados. SHA: `481436e02d085799d81806c8132c49016a68a223`.
- `tests/crossbow-proficiency.test.js` — teste de proficiência com bestas. SHA: `d2c16225dcddf1d647914eea14247c376b5474cb`.

## Achados confirmados até aqui

### 1. Cálculos básicos do Mago — parcialmente conferidos
Em `mage-sheet-app.js`, função `applyCalculatedFields`:
- Modificador de atributo usa `Math.floor((valor - 10) / 2)`, compatível com D&D 3.5.
- PV de Mago nível 1 usa máximo do d4 + modificador de Constituição, com mínimo de 1 PV.
- Resistências de Mago nível 1 usam Fortitude +0, Reflexos +0 e Vontade +2, somando Constituição/Destreza/Sabedoria, respectivamente.
- Iniciativa soma modificador de Destreza e bônus adicionais.
- Agarrar soma BBA, Força, modificador de tamanho e outros bônus.
- CA comum, toque e desprevenido são calculadas separadamente.

### 2. Defeito confirmado — limite máximo de Destreza da armadura não aplicado
Em `mage-sheet-app.js`, função `applyCalculatedFields`, a fórmula atual da CA comum soma diretamente `dexMod`:
`10 + armor + shield + dexMod + sizeMod + natural + deflection + other`.
Não foi encontrado, nessa rotina, limite de Destreza máxima da armadura. O próprio texto de ajuda da ficha afirma que a Destreza respeita o limite da armadura, mas a fórmula observada não o limita.
**Evidência adicional:** o modelo `archive/legacy-pages/ficha-original.html` possui, na seção de proteção, um campo `Des Max` junto dos dados da armadura. A rotina de cálculo não lê esse campo nem o aplica à Destreza somada na CA. Assim, não é apenas ausência de um campo de entrada: a informação já existe no modelo, mas não está conectada ao cálculo.
**Impacto:** ao usar armadura com limite máximo de Destreza inferior ao modificador do personagem, a CA pode ficar maior que o valor permitido pelas regras. A CA de toque e desprevenido também precisa ser revisada em conjunto para garantir que usem os componentes corretos.
**Status:** defeito confirmado na rotina de cálculo; ainda não corrigido. A seção de proteção também contém um campo de falha arcana, mas a rotina o deixa como `—` e declara explicitamente que o cálculo ainda não está conectado. Registrar como cobertura pendente; confirmar se deve ser automatizado a partir dos dados de armadura sem introduzir um fluxo de equipamento equipado que o usuário não solicitou.

### 3. Lacunas adicionais confirmadas — ataques e carga
- A seção `Ataques` do modelo possui campos de arma, bônus, dano, crítico, alcance e tipo. Na rotina de recálculo do Mago, os blocos de ataque recebem apenas notas/avisos raciais; não há recálculo do bônus de ataque ou do dano quando FOR/DES mudam. A ajuda contextual, porém, afirma que esses valores são calculados. **Classificação:** integração incompleta entre atributos e ataques; confirmar a extensão esperada para armas manuais antes de propor qualquer alteração.
- O peso total dos itens é somado automaticamente em `updateEquipmentWeight`, mas não encontrei cálculo das faixas de carga leve/média/pesada a partir de Força e tamanho, nem atualização do deslocamento por sobrecarga. A ficha tem os campos dessas faixas, e a regra compartilhada fornece apenas multiplicadores por tamanho. **Classificação:** cálculo de carga ainda não conectado; verificar se o projeto espera que as faixas sejam preenchidas automaticamente ou permaneçam manuais.

### 4. Criação — atributos e perícias
- O fluxo de criação do Mago inicializa os seis atributos em 10 (`DEFAULT_WIZARD_ATTRIBUTES`) e usa orçamento de 25 pontos; 10 em cada atributo consome 12 pontos segundo a tabela point-buy, portanto isso é uma distribuição inicial válida dentro do orçamento, não uma distribuição de custo zero.
- Mudanças nos atributos passam por `recalculateCreationFromAttributes` e chamam `applyCalculatedFields`; há recálculo dos campos derivados.
- Pontos de perícia são calculados por `max(1, perícias_por_nível + modificador de INT) × 4` no 1º nível, somando bônus racial aplicável.
- Graduações máximas e custos de perícias de classe/cruzadas são tratados na interface de criação. Ainda falta testar mudanças de INT depois de alocar graduações e confirmar a atualização/validação do orçamento.

### 5. Defeito confirmado — quantidade inicial de magias no grimório
O SRD 3.5 estabelece que o Mago começa com todos os truques de Mago (exceto escolas proibidas) e **três magias de 1º círculo**, recebendo uma magia adicional para cada ponto de bônus de Inteligência. A exigência de Inteligência 10 + círculo é uma regra separada para aprender/preparar/conjurar a magia; ela não elimina as três magias iniciais do grimório. Referência: https://www.d20srd.org/srd/classes/sorcererWizard.htm

Há três implementações divergentes/incorretas:
- `character-creation-rules.js`, `wizardInitialFirstLevelSpellCount`: retorna 0 quando INT < 11; o teste correspondente confirma essa regra incorreta.
- `mage-creation-v2.js`, `requiredFirstLevelSpells`: também retorna 0 quando INT < 11, impedindo registrar as três magias iniciais no grimório.
- `mage-sheet-app.js`, `expectedInitialSpellCount`: usa `Math.max(1, 3 + modificador INT)`; para INT 8, permite 2, quando a quantidade inicial deve continuar sendo 3.

Além disso, a rotina `spellEligibility` da ficha editável não verifica o requisito de INT 10 + círculo para preparar/conjurar. A preparação pode continuar sem limite diário/descanso, conforme a decisão do usuário, mas a exigência de atributo da regra-base deve ser respeitada ou claramente sinalizada.
**Status:** defeito de regra confirmado na contagem inicial e lacuna confirmada na validação de Inteligência para preparação. Ainda não corrigido.

### 6. Magias e escolhas de classe — verificação parcial
- O catálogo filtra magias da lista de Mago e exclui escolas proibidas.
- O maior círculo acessível usa `ceil(nível/2)`, limitado a 9; para níveis 1–20 essa expressão corresponde ao avanço de círculos do Mago.
- A CD é apresentada como 10 + modificador de Inteligência + círculo.
- O Mago recebe Escrever Pergaminho como talento bônus de classe no 1º nível.
- A contagem de magias iniciais de 1º círculo usa 3 + modificador positivo de INT; ainda falta confrontar seleção, duplicidade, truques e validação final com os registros do banco.
- Não presumir que preparação/limites diários devam ser automatizados: respeitar as decisões de produto já registradas pelo usuário para a ficha durante a campanha.

## Testes e alertas herdados
- Última execução CI consultada: 85 testes aprovados e 2 falhos (87 no total).
- Os dois testes falhos são de proficiência com bestas e reportam ausência da função `featParameterKey` nos scripts de classe que o teste tenta extrair. Isso demonstra falha da validação automatizada/teste de integração, mas não prova isoladamente que a regra de proficiência esteja errada na aplicação.
- Verificar o comportamento real da proficiência e a origem comum/compartilhada da função antes de classificar como defeito de regra.

## Próximas verificações — Mago
1. Ler a estrutura exata da seção Armadura (CA) e confirmar como bônus/armaduras são informados; testar limite máximo de Destreza, CA de toque, desprevenido, esquiva e bônus condicionais.
2. Conferir atributos e efeitos em todos os campos: FOR, DES, CON, INT, SAB e CAR; recálculo ao alterar valores e atributos temporários.
3. Conferir ataques, BBA, agarrar, resistências, iniciativa, PV, perícias, capacidade de carga, deslocamento e penalidades de armadura.
4. Conferir talentos, pré-requisitos, talento bônus, familiar e características de Mago.
5. Conferir grimório, círculos, CD, componentes e campos manuais; validar sem impor limites narrativos que o usuário decidiu deixar livres.
6. Conferir salvamento, recarregamento e edição de ficha existente; verificar se campos calculados e manuais são preservados corretamente.
7. Executar/estender testes focados e registrar o resultado.

## Estado
- Auditoria geral: em andamento.
- Classe atual: **Mago**.
- Área atual: cálculos derivados, com primeiro defeito confirmado na CA (limite máximo de Destreza da armadura).
- Nenhuma alteração foi feita nos modelos, motor ou banco de dados nesta auditoria.
