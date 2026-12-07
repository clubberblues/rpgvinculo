# Auditoria das fichas de criação — D&D 3.5

**Data:** 7 de dezembro de 2026  
**Escopo:** criação de personagem de 1º nível, com um modelo próprio por classe. Não inclui automação de combate ou de mesa.

## Resultado geral

As onze classes básicas possuem página e fluxo próprios, roteados a partir da seleção de classe e incluídos na lista de arquivos web e Android:

- Bárbaro — `criacao-barbaro.html` / `barbarian-creation-v1.js`
- Bardo — `criacao-bardo.html` / `bard-creation-v1.js`
- Clérigo — `criacao-clerigo.html` / `cleric-creation-v1.js`
- Druida — `criacao-druida.html` / `druid-creation-v1.js`
- Guerreiro — `criacao-guerreiro.html` / `fighter-creation-v1.js`
- Monge — `criacao-monge.html` / `monk-creation-v1.js`
- Paladino — `criacao-paladino.html` / `paladin-creation-v1.js`
- Patrulheiro — `criacao-patrulheiro.html` / `ranger-creation-v1.js`
- Ladino — `criacao-ladino.html` / `rogue-creation-v1.js`
- Feiticeiro — `criacao-feiticeiro.html` / `sorcerer-creation-v1.js`
- Mago — `criacao-mago.html` / `mage-creation-v2.js`

## Progressão de 1º nível conferida

Os valores abaixo são os bônus-base de classe, antes de atributos, raça e tamanho.

| Classe | DV | BBA | Fort | Ref | Vontade | Perícias por nível |
|---|---:|---:|---:|---:|---:|---:|
| Bárbaro | d12 | +1 | +2 | +0 | +0 | 4 + INT |
| Bardo | d6 | +0 | +0 | +2 | +2 | 6 + INT |
| Clérigo | d8 | +0 | +2 | +0 | +2 | 2 + INT |
| Druida | d8 | +0 | +2 | +0 | +2 | 4 + INT |
| Guerreiro | d10 | +1 | +2 | +0 | +0 | 2 + INT |
| Monge | d8 | +0 | +2 | +2 | +2 | 4 + INT |
| Paladino | d10 | +1 | +2 | +0 | +0 | 2 + INT |
| Patrulheiro | d8 | +1 | +2 | +2 | +0 | 6 + INT |
| Ladino | d6 | +0 | +0 | +2 | +0 | 8 + INT |
| Feiticeiro | d4 | +0 | +0 | +0 | +2 | 2 + INT |
| Mago | d4 | +0 | +0 | +0 | +2 | 2 + INT |

No 1º nível, o orçamento de perícias multiplica por quatro o valor por nível, respeitando o mínimo de 1 ponto por nível antes da multiplicação. Todas as perícias continuam visíveis; a classe determina quais são perícias de classe e o custo/limite de graduações.

## Características específicas conferidas

| Classe | Características e restrições próprias no 1º nível |
|---|---|
| Bárbaro | Fúria 1/dia, Movimento Rápido +3 m nas condições da classe e analfabetismo inicial; tendência não leal |
| Bardo | Música de Bardo, Conhecimento de Bardo e conjuração espontânea; tendência não leal |
| Clérigo | Escolha de dois domínios, expulsar/repreender mortos-vivos e conjuração divina preparada; tendência compatível com a divindade |
| Druida | Companheiro animal, Sentido da Natureza +2 e Empatia Selvagem; tendência parcialmente neutra; sem alternativa de domínio |
| Guerreiro | Escolha de um talento adicional da lista de talentos de Guerreiro, respeitando pré-requisitos |
| Monge | Bônus de Sabedoria na CA sob as condições da classe, Rajada de Golpes, Ataque Desarmado, Ataque Desarmado Aprimorado automático e escolha de um talento adicional específico; tendência leal |
| Paladino | Aura do Bem, Detectar o Mal à vontade e Destruir o Mal 1/dia; tendência Leal e Boa |
| Patrulheiro | Inimigo Predileto +2, talento Rastrear e Empatia Selvagem |
| Ladino | Ataque Furtivo +1d6 e Encontrar Armadilhas; não recebe talento adicional de classe |
| Feiticeiro | Familiar e conjuração espontânea baseada em Carisma |
| Mago | Familiar, Escrever Pergaminho, grimório e especialização escolar; conjuração baseada em Inteligência |

As características de classe que dependem de situação ou narrativa — como Ataque Furtivo, Encontrar Armadilhas, Fúria, Destruir o Mal e Inimigo Predileto — são descritas e registradas na ficha; não foram convertidas em automações de combate.

## Riqueza inicial

Conferida com a tabela de riqueza inicial do Livro do Jogador 3.5:

| Classe | Rolagem |
|---|---|
| Bárbaro | 4d4 × 10 PO |
| Bardo | 4d4 × 10 PO |
| Clérigo | 5d4 × 10 PO |
| Druida | 2d4 × 10 PO |
| Guerreiro | 6d4 × 10 PO |
| Monge | 5d4 PO |
| Paladino | 6d4 × 10 PO |
| Patrulheiro | 6d4 × 10 PO |
| Ladino | 4d4 × 10 PO |
| Feiticeiro | 3d4 × 10 PO |
| Mago | 3d4 × 10 PO |

Nenhuma classe recebeu fluxo de loja ou kit recomendado. O inventário continua manual.

## Fórmulas comuns e correções da auditoria

- PV no 1º nível: dado de vida máximo + modificador de Constituição, mínimo 1.
- CA: 10 + modificador de Destreza + ajuste de tamanho, com armadura/escudo registrados à parte; o Monge soma Sabedoria apenas quando cumpre as condições da classe.
- Agarrar: BBA + modificador de Força + ajuste de tamanho.
- Iniciativa: modificador de Destreza.
- Resistências: bônus-base da classe + atributo correspondente + bônus racial/familiar quando aplicável.
- CD de magia: atributo correto da classe — Carisma para Bardo/Feiticeiro, Sabedoria para Clérigo/Druida e Inteligência para Mago.
- Conjuração de Paladino e Patrulheiro não aparece no 1º nível.
- A progressão de BBA utilizada é a tabela por nível em `srd_class_level_progressions`; o booleano legado `bab_bom` de `srd_classes` não é consumido pelos fluxos atuais.

A auditoria também corrigiu cálculos que estavam inconsistentes nas fichas já existentes: painel derivado do Clérigo (d8, Fortitude +2, Reflexos +0 e CD por Sabedoria), agarrar/BBA dos conjuradores e classes de BBA médio, e os valores de Fortitude/CD exibidos no resumo do Druida. O Druida não recebe bônus de familiar; seu vínculo é o companheiro animal. A restrição de tendência não leal do Bardo também passou a ser validada.

## Integração e validação

- As onze páginas estão no roteamento de classe em `lobby.html`.
- As onze páginas e seus scripts estão na lista de preparação dos arquivos web para Android.
- A validação estática inclui todas as páginas e scripts de classe.
- O workflow Android observa as páginas de criação de todas as classes.
- Foram adicionadas verificações de regressão para Guerreiro, Monge, Ladino, cálculos das classes conjuradoras, restrições de tendência e indicadores de progresso das onze fichas.
- O teste público automatizado das páginas foi concluído com sucesso; a validação estática mais recente também passou com todos os testes de regra.
- O build Android debug foi concluído com sucesso para a versão que inclui as páginas e scripts das onze classes; o artefato `Vinculo-Android-APK` foi publicado no GitHub Actions.

**Limite desta auditoria:** não foi feita uma sessão manual de criação autenticada no navegador ou no APK. Conforme combinado, essa validação prática fica para quando todas as classes estiverem disponíveis para seu teste.
