# Novo fluxo de criação de personagem — D&D 3.5

**Status:** base de produto e regras para a nova experiência.  
**Primeiro modelo:** Mago, nível 1.  
**Referência normativa:** D&D 3.5, Livro do Jogador e SRD 3.5; a compra de pontos é a variante padrão de 25 pontos apresentada no Livro do Mestre.

## 1. Contrato de entrada

A criação da ficha começa depois da escolha de raça e classe. O fluxo recebe, sem pedir novamente:

- identificador e dados da raça;
- identificador e dados da classe;
- nível inicial definido pelo contexto da campanha (o primeiro modelo em implementação é nível 1);
- usuário autenticado, que identifica o jogador/proprietário.

Raça e classe podem aparecer como contexto informativo, mas não como seletores nesta jornada. Seus dados alimentam automaticamente características, restrições, perícias, proficiências, progressões e cálculos.

Cada classe terá um modelo próprio. O que pode ser compartilhado é o motor de regras, a navegação, o salvamento e componentes visuais; não uma lista genérica de etapas que esconda particularidades da classe.

## 2. Regra de interação

Cada informação da ficha pertence a uma destas categorias:

| Categoria | Comportamento |
|---|---|
| Escolha do jogador | Editável e validada conforme a regra que a permite. |
| Informação fixa de raça/classe | Preenchida pelo sistema e exibida sem edição direta. |
| Valor derivado | Calculado a partir das escolhas e exibido sem edição direta. |
| Informação narrativa livre | Editável quando a etapa oferecer esse campo. |

Se um valor automático estiver incorreto, a correção deve ocorrer na origem (raça, classe, nível ou escolha que o gerou), não pela edição manual do resultado. O jogador não precisa preencher novamente informações já determinadas pelo contexto.

Cada etapa deve explicar brevemente a decisão, oferecer apenas opções válidas e mostrar imediatamente os efeitos que dela decorrem. O progresso deve ser salvo como rascunho para que a criação possa ser retomada.

## 3. Etapas do primeiro modelo: Mago nível 1

### Etapa 1 — Identidade

**Escolhas:** nome, idade, tendência e divindade. Não solicitar origem ou local de nascimento. Não solicitar gênero, olhos, cabelos, altura ou peso corporal. A representação visual será feita por imagem do personagem em uma etapa própria da ficha.
**Automático:** jogador/proprietário autenticado, raça, classe e nível recebidos do contexto. A idade é interpretada conforme a tabela etária da raça.
**Não repetir:** seleção de raça ou classe.
**Validação:** exigir nome e idade válida; a idade deve alcançar a idade adulta mínima da raça. O sistema identifica a faixa etária e prepara os ajustes de atributos para a etapa seguinte.

### Etapa 2 — Atributos

Método padrão: compra de pontos do D&D 3.5, com orçamento de 25.

- Os seis valores-base começam em 8.
- O jogador distribui exatamente 25 pontos entre Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma.
- Os valores comprados ficam entre 8 e 18.
- O custo de cada valor é:

| Valor comprado | Custo |
|---:|---:|
| 8 | 0 |
| 9 | 1 |
| 10 | 2 |
| 11 | 3 |
| 12 | 4 |
| 13 | 5 |
| 14 | 6 |
| 15 | 8 |
| 16 | 10 |
| 17 | 13 |
| 18 | 16 |

- O custo considera somente o valor comprado. Ajustes raciais e etários são aplicados depois e não consomem pontos.
- O sistema mostra valor comprado, ajuste racial, ajuste etário, valor final e modificador.
- A faixa etária deriva da idade e da raça. Meia-idade: −1 Força/Destreza/Constituição e +1 Inteligência/Sabedoria/Carisma; idoso: −2 nos físicos e +1 nos mentais; venerável: −3 nos físicos e +1 nos mentais. Esses valores são os ajustes totais da faixa, não cumulativos entre categorias.
- O botão **Avançar** só é liberado quando os seis valores forem válidos e o custo total for exatamente 25. Ao avançar, o sistema guarda a distribuição no rascunho e abre a revisão dos valores calculados.

Exemplo de distribuição válida: FOR 15, DES 14, CON 13, INT 10, SAB 10 e CAR 10. Custo total: 8 + 6 + 5 + 2 + 2 + 2 = 25.

Modificador: floor((valor final − 10) / 2).

### Etapa 3 — Resultado automático dos atributos e da classe

Esta etapa apresenta, sem edição direta, os campos que já podem ser calculados com raça, classe, nível e atributos:

- valores finais e modificadores dos seis atributos;
- dado de vida d4 e PV de 1º nível (dado máximo + modificador de Constituição, mínimo de 1 PV);
- BBA +0;
- Fortitude +0, Reflexos +0 e Vontade +2 antes dos modificadores de atributo;
- iniciativa derivada de Destreza;
- CA e seus componentes disponíveis, incluindo modificador de Destreza e ajuste de tamanho racial;
- deslocamento, tamanho, sentidos e traços raciais;
- proficiências e características automáticas do Mago;
- CD das magias e demais valores dependentes de Inteligência, quando aplicáveis.

A interface deve mostrar os componentes de cada total. Não deve transformar equipamento narrativo em modificador automático.

### Etapa 4 — Perícias

Para Mago de 1º nível:

- orçamento: (2 + modificador de Inteligência) × 4;
- mínimo de 4 pontos no 1º nível, mesmo com penalidade de Inteligência;
- Humano recebe +4 pontos adicionais no 1º nível;
- máximo de 4 graduações em perícia de classe e 2 em perícia fora de classe;
- cada graduação de classe custa 1 ponto; graduação fora de classe custa 2 pontos e pode ser adquirida em incrementos de 0,5.

A lista deve partir do catálogo de perícias D&D 3.5 e indicar quais são de classe para o Mago. A escolha de graduações é editável; atributo-chave, modificadores raciais documentados, bônus e total são calculados.

**Conferência de fonte obrigatória:** a lista SRD de perícias de classe do Mago inclui Concentração, Ofício, Decifrar Escrita, Conhecimento (cada especialidade individualmente), Profissão e Identificar Magia. A presença de Decifrar Escrita deve ser conferida no catálogo e corrigida se estiver ausente antes de liberar a etapa.

### Etapa 5 — Talentos

- Todo personagem recebe um talento geral no 1º nível.
- Humano recebe um talento geral adicional.
- O Mago recebe automaticamente Escrever Pergaminho (Scribe Scroll) como talento bônus de classe no 1º nível. Esse benefício não consome uma escolha geral.
- A interface apresenta nome, descrição e pré-requisitos em português.
- Somente as escolhas do jogador são editáveis; talentos automáticos são exibidos como concedidos pela raça/classe.
- Pré-requisitos são avaliados usando atributos e graduações já definidos.

### Etapa 6 — Especialização arcana

- A especialização é opcional.
- Se escolher especialização, o jogador seleciona uma das oito escolas: Abjuração, Conjuração, Adivinhação, Encantamento, Evocação, Ilusão, Necromancia ou Transmutação.
- Um especialista escolhe duas escolas proibidas; se especializar em Adivinhação, escolhe somente uma.
- Adivinhação não pode ser proibida. Universal não é opção de especialização nem escola proibida.
- Sem especialização, não existem escolas proibidas.
- A escolha afeta quais magias podem entrar no grimório e deve ser definida antes da seleção de magias.
- O sistema exibe os efeitos da especialização, mas não cria botões de conjuração ou consumo de recursos.

### Etapa 7 — Grimório inicial

- O grimório inicial recebe automaticamente todas as magias de 0º círculo da lista de Mago, exceto as pertencentes às escolas proibidas.
- O jogador escolhe três magias de 1º círculo, mais uma por ponto de bônus positivo de Inteligência.
- Penalidade de Inteligência não reduz as três magias básicas: quantidade = 3 + max(0, modificador de Inteligência).
- Magias de escolas proibidas não podem ser selecionadas.
- Nome, descrição e dados técnicos devem vir do catálogo em português; lacunas do catálogo não podem ser preenchidas por valores inventados.
- Grimório permanente e preparação diária são conceitos distintos. A decisão sobre incluir uma preparação inicial temporária nesta jornada fica separada da seleção permanente do grimório e não deve alterar o total de magias conhecidas.

### Etapa 8 — Idiomas

- Idiomas automáticos da raça são exibidos e não editáveis nesta etapa.
- Idiomas adicionais dependem do modificador de Inteligência e da lista de idiomas bônus permitidos pela raça.
- O Mago pode substituir um dos idiomas bônus disponíveis por Dracônico, conforme a regra da classe.
- O sistema calcula quantas escolhas existem e apresenta apenas opções válidas.

### Etapa 9 — Familiar

Invocar Familiar é uma característica de classe concedida ao Mago. A possibilidade de obter um familiar não significa que ele já exista automaticamente. O fluxo deve distinguir “característica disponível” de “familiar adquirido”. Se a aquisição for escolhida durante a criação, apresentar as exigências de ritual e custo da regra; caso contrário, registrar a característica como disponível, sem exigir a escolha de uma criatura.

### Etapa 10 — Riqueza e pertences

A etapa deve seguir a alternativa de riqueza/pacote inicial realmente escolhida e documentada para a combinação raça + Mago. Não misturar pacote inicial com rolagem de riqueza como se fossem cumulativos. O inventário deve registrar o que o personagem recebe ou escolhe; não aplicar efeitos automáticos a atributos.

**Ponto a fechar antes da interface:** confirmar, para a raça já selecionada, se o jogador utilizará o pacote inicial específico do Livro do Jogador ou a alternativa de riqueza inicial individual do Mago (3d4 × 10 PO). Não impor uma opção que não tenha sido definida.

### Etapa 11 — Revisão e confirmação

Apresentar a ficha completa, separar escolhas do jogador de informações automáticas, explicar os cálculos e apontar somente pendências reais. Confirmar a criação apenas quando todas as escolhas obrigatórias estiverem válidas.

## 4. Dependências entre etapas

1. Raça e classe vêm do contexto anterior.
2. Atributos dependem da raça para exibir ajustes e alimentam perícias, talentos e magia.
3. Perícias e talentos dependem dos atributos finais.
4. Especialização e escolas proibidas precisam ser definidas antes da seleção do grimório.
5. Idiomas adicionais dependem da raça e da Inteligência.
6. Familiar e riqueza dependem da classe/raça, mas não devem alterar os atributos comprados.

## 5. Regras reutilizáveis e particularidades

O motor compartilhado deve conter fórmulas genéricas (modificadores, orçamento de pontos, validações, cálculo de graduações e dependências). Cada modelo de classe fornece seus próprios dados e etapas: perícias, proficiências, progressão, talentos bônus, recursos e opções de classe.

Não criar uma ficha genérica com seções ocultas como substituto dos modelos específicos. O modelo do Mago valida primeiro a arquitetura comum; as outras classes terão seus próprios mapas de escolhas.

## 6. Referências de regras

- Livro do Mestre D&D 3.5, método padrão de compra de pontos: seis valores iniciam em 8; orçamento de 25; custos da tabela acima.
- SRD 3.5 — Mago: https://www.d20srd.org/srd/classes/sorcererWizard.htm
- SRD 3.5 — Perícias: https://www.d20srd.org/srd/skills/skillsSummary.htm
- SRD 3.5 — Talentos: https://www.d20srd.org/srd/feats.htm
- SRD 3.5 — Raças: https://www.d20srd.org/srd/races.htm

## 7. Primeira base técnica

O arquivo `character-creation-rules.js` implementa fórmulas puras compartilháveis: custos da compra, orçamento, aplicação posterior de ajustes raciais, modificadores, cálculo de magias iniciais do Mago e orçamento de perícias de 1º nível. Ele não consulta nem substitui os catálogos de raça/classe e ainda não está conectado à interface.

Os testes automatizados estão em `tests/character-creation-rules.test.js`. A interface nova será construída sobre essa base, sem reutilizar o desenho ou a sequência visual anterior.

## 8. Implementação inicial — etapa de identidade e atributos

**Implementado na main:** a jornada do Mago iniciada pelo compêndio agora abre `criacao-mago.html`, levando os identificadores de raça e classe já escolhidos. A página consulta os registros canônicos e não pede uma nova seleção.

- Seis atributos iniciam em 8 e são ajustados por controles de +/−.
- O orçamento de 25 pontos, o custo individual e o saldo são atualizados em tempo real.
- Ajustes raciais são apresentados separadamente e aplicados ao valor final, sem consumir orçamento.
- A confirmação só é liberada quando os 25 pontos foram utilizados exatamente.
- Após confirmar, uma tela de revisão apresenta modificadores, PV, iniciativa, CA, resistências e CD de magia calculados; esses valores são somente leitura.
- O rascunho é salvo automaticamente no armazenamento local do navegador, associado ao usuário, raça e classe selecionados.
- A página e os dois scripts de regras foram adicionados à validação estática contínua.

**Limite desta entrega:** a etapa de atributos e sua revisão estão funcionais; as etapas seguintes e a gravação final da ficha no banco ainda serão implementadas. O rascunho desta primeira etapa permanece no navegador e não cria uma ficha de campanha por si só.

## 9. Implementação — reordenação da identidade e idade

**Implementado na main:** após a confirmação e revisão dos atributos, o jogador avança para a etapa de identidade do Mago.

- Nome e idade são obrigatórios. A idade deve ser compatível com a idade adulta mínima da raça.
- Tendência e divindade são informações de identidade; a apresentação de divindades será organizada por classe. Origem ou local de nascimento não é solicitado.
- Gênero, altura, peso corporal, olhos e cabelos não são solicitados. A imagem do personagem será o recurso de representação visual.
- Jogador autenticado, raça, classe e nível continuam vindo automaticamente do contexto; não são solicitados novamente.
- A etapa pode ser revisitada e editada, e seus campos são salvos junto do rascunho local da criação.
- A tela deixa explícito que esta gravação é apenas um rascunho no dispositivo: a ficha definitiva ainda não é criada no banco de dados.

**Limite desta entrega:** identidade e atributos estão disponíveis no rascunho local. As etapas seguintes e a gravação definitiva no banco permanecem pendentes.


## 10. Ajuste de apresentação — atributos e navegação

A etapa de atributos vem depois da identidade e da idade. Apresenta os seis atributos em uma tabela no estilo visual escuro do Vínculo. As colunas separam valor comprado (com controles de ajuste), ajuste racial, ajuste etário, valor final, modificador e custo em pontos. O botão principal chama-se **Avançar** e conduz à revisão dos valores calculados; a identidade é preenchida antes da compra de atributos.


### Catálogo visual de divindades e imagem do personagem

- A identidade apresenta as divindades em bandeiras/cards no mesmo padrão visual do catálogo de raça e classe, com destaque da escolha e informações resumidas.
- No primeiro modelo Mago, as opções típicas por classe do Livro do Jogador 3.5 são Wee Jas, Boccob e Vecna; a seleção é exigida pelo fluxo definido para esta ficha.
- A imagem do personagem é adicionada abaixo das informações de identidade em um quadro quadrado, proporcional à largura da ficha e sem fundo opaco próprio.
- Aceita PNG, JPEG e GIF. O recorte é ajustado em preview por arraste e zoom; o GIF mantém a animação porque o enquadramento é salvo como transformação, sem rasterizar os quadros.
- A imagem e o enquadramento ficam no rascunho local desta etapa. A persistência definitiva vinculada ao registro da ficha deverá ocorrer junto da etapa de salvamento da ficha completa.
