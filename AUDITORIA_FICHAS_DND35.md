# Auditoria das fichas D&D 3.5 — registro contínuo

## Estado atual para retomada — 2026-12-14
> **Esta seção é a referência prioritária para iniciar uma nova sessão.** As seções datadas abaixo formam o histórico detalhado. Quando houver divergência, prevalece o checkpoint mais recente, após conferência do estado atual da branch `main`.

### Projeto e escopo
- Repositório: `clubberblues/rpgvinculo`; branch de trabalho/publicação: `main`.
- Banco Supabase de produção: projeto `grrgwxcagvvafdmzsmro`.
- Objetivo em andamento: concluir a validação transversal das regras D&D 3.5, validar o Mago e reconstruir a ficha de consulta da campanha em uma composição compacta e gamificada. A auditoria individual dos 110 talentos já está concluída.
- Preservar o modelo de ficha e o fluxo já estabelecidos. Não iniciar redesign nem ampliar o escopo do VTT.
- Ataques, rolagens, reações, escolha de alvos e decisões narrativas continuam sob controle do jogador/Mestre. Aplicar automaticamente apenas efeitos passivos e cálculos objetivos que realmente alterem os valores da ficha.

### Rotas ativas confirmadas
- Criação do Mago iniciada pela mesa: `criacao-mago.html` → `mage-creation-v2.js`.

- Consulta e edição da ficha salva: `ficha.html`.

### Ficha de campanha — composição visual solicitada (2026-12-14)
- A referência enviada pelo usuário é a ficha de consulta usada durante a campanha, não a tela de criação. A tela de criação permanece separada e não deve ser redesenhada como se fosse a ficha final.
- A composição de consulta foi reconstruída no commit `1c722f9646f7a49c2c681ad976e35414c2064a89` (`ficha.html`): retrato integrado ao cabeçalho, identificação e dados principais no mesmo bloco, faixa compacta de PV/CA/iniciativa/deslocamento/BBA/agarrar, atributos em tabela, resistências, perícias treinadas, equipamento, ataques e talentos em uma grade de consulta.
- As seções completas abrem em painel sobreposto à ficha, com fundo desfocado: atributos, perícias, talentos, grimório/magias, equipamento, ataques, defesas, características e dados pessoais. A progressão aparece como tópico quando há níveis pendentes; pontos dourados sinalizam escolhas pendentes nos tópicos correspondentes.
- A composição de consulta usa a referência apenas como orientação de organização; não copia a ficha de Clérigo, seus dados ou suas regras.
- O fluxo de criação não foi alterado por esta mudança. Também não foram modificados registros de personagem no Supabase.
- **Validação atual do commit `1c722f9646f7a49c2c681ad976e35414c2064a89`:** os dois scripts inline de `ficha.html` passaram na compilação sintática local. GitHub Actions `Validate application JavaScript` e `Static validation` concluídos com sucesso; a suíte de regras D&D 3.5 passou com **307 testes aprovados, 0 falhas**. `Public pages smoke test` concluído com sucesso: as 11 páginas públicas, incluindo `ficha.html`, responderam HTTP 200 e passaram pelas verificações de título, idioma, viewport e corpo. `Build Android APK` também concluiu com sucesso, incluindo a publicação do artefato de build. O smoke test não autenticou uma ficha nem fez captura/avaliação visual da composição.
- **Próxima ação imediata:** inspeção visual real com uma ficha autenticada; não marcar a aparência como validada apenas com base no smoke test.

- Não confundir a rota de criação do Mago com o fluxo genérico embutido em `ficha.html`; a consulta da ficha salva é uma etapa distinta.

### Diagnóstico definitivo do erro de carregamento `Cannot read properties of undefined (reading 'INT')` (2026-12-16)
- Causa localizada no fluxo de consulta, não no formulário de criação: `renderizarFichaSRD35()` chama `dnd35GrimoireAvailability(state)` para determinar se a ficha deve exibir a área de magias do Mago (`gameIsWizard`), sem passar `attrs`. A função lia imediatamente `attrs[ability]`; para Mago, o acesso era `attrs.INT` e provocava exatamente o erro reportado. As correções anteriores protegeram outras funções e não cobriram esta chamada real.
- Correção no commit `71bc709ddfc25785dc209f336fca13d37dbe0d64`: `dnd35GrimoireAvailability` agora normaliza `state`, `state.classe` e `state.sheet`, deriva os atributos de `state.sheet.atributos` (ou dos valores de criação quando aplicável) e usa objeto vazio seguro antes de consultar o atributo-chave. Mantém o valor padrão 10 quando o atributo não está presente.
- Teste de regressão executável adicionado no commit `dc4cce0a6c653a0284c041155bb348e7da8eb646`: extrai e executa a função real em VM com dependências controladas; testa chamada sem segundo argumento com INT 16 (modificador +3), fallback sem atributos (modificador +0) e confirma a chamada sem argumento que existia no renderizador. Isso substitui a confiança exclusiva em testes que apenas procuravam texto no código.
- A verificação automatizada de CI e a publicação Pages do commit mais recente ainda precisam concluir. A abertura de uma ficha autenticada não foi reproduzida nesta sessão: a automação de navegador não iniciou por saldo TinyFish insuficiente. Não declarar a ficha validada até confirmar o carregamento real após publicação.
 
### Magias do Mago — preparação diária e consumo (2026-12-16)
- Foram aplicadas em produção as migrations `20261216031701_srd35_wizard_daily_preparation_rules.sql`, `20261216032026_srd35_wizard_spellbook_study_completion.sql`, `20261216032228_srd35_wizard_manual_cast_consumption.sql`, `20261216032240_srd35_wizard_preparation_requires_rest.sql`, `20261216032419_srd35_preserve_wizard_spellbook_rest_state.sql`, `20261216032625_srd35_wizard_study_requires_fresh_rest.sql` e `20261216032837_srd35_rest_uses_campaign_time_not_wall_clock.sql` no Supabase.
- A ficha registra `magias_preparacao_em` e `magias_estudo_pendente`; o primeiro preparo diário exige descanso longo registrado. Após preparar, o Mago pode preencher espaços que ainda estavam vazios, mas não pode remover/substituir ocorrências já preparadas ou gastas sem novo descanso.
- O descanso longo restaura as ocorrências gastas, grava `magias_descanso_em` e marca o estudo como pendente. A confirmação do descanso segue o SRD: 8 horas de repouso, +1 hora por interrupção e última hora ininterrupta antes da preparação; o Mestre/jogador confirma o tempo ficcional. Não há bloqueio de 8 horas do relógio real entre descansos, pois o Vínculo não controla relógio de campanha. Depois de salvar a lista, o jogador confirma a sessão de estudo: 1 hora para a capacidade diária completa, proporcional para uma preparação parcial e nunca menos de 15 minutos. Os RPCs bloqueiam preparação sem descanso e conjuração antes da confirmação do estudo.
- O grimório passa a exibir, por círculo, total de espaços, preparadas, gastas e livres. Os espaços comuns incluem bônus de Inteligência; a faixa de especialização aparece separada quando aplicável. A área de magias preparadas distingue estados aguardando estudo, prontas e gastas.
- A ficha apresenta um botão **Conjurar** em cada ocorrência preparada disponível. O clique registra a conjuração e consome atomicamente uma ocorrência pelo RPC `srd35_consumir_magia_preparada_mago`; não executa dano, cura, escolha de alvo ou qualquer outro efeito de combate. O RPC `conjurar_magia_srd` também exige estudo concluído e preserva o histórico `aprendidas_por_nivel` e `aprendidas_por_copia` ao atualizar o estado.
- O descanso de personagem e o descanso de NPC vinculado (caminho usado quando o Mestre controla a própria ficha como NPC) agora marcam estudo pendente para o Mago. Ambos preservam `aprendidas_por_nivel` e `aprendidas_por_copia`; a correção evita perder o histórico de magias gratuitas ao descansar.
- As regras do banco preservam o estado gasto ao salvar/editar o grimório; após descanso, a ficha permite reorganização. Não foi adicionada execução automática de efeitos de combate à tela de consulta.
- A ficha de produção existente não foi reiniciada nem teve magias preparadas apagadas. Para inicializar a regra nova, o horário de descanso antigo é invalidado nas fichas de Mago cuja preparação registrada antecede ou coincide com esse descanso; é exigido um novo descanso longo antes do primeiro estudo sob o fluxo novo. O teste prático com o Mago do usuário ainda precisa confirmar a sequência descanso → preparar → salvar → estudar → conjurar/consumir → descansar → reorganizar.
- Correção do erro `Cannot read properties of undefined (reading 'INT')`: `dnd35LanguageRules` agora inicializa com os atributos calculados da ficha quando não recebe o objeto e usa 10 como valor padrão de Inteligência. Teste de regressão adicionado em `tests/campaign-sheet-v4.test.js`. Validação estática da branch `main` passou após a correção. Validação do JavaScript passou; o smoke test público passou (HTTP/títulos/idioma/viewport, sem autenticação); o artefato APK foi publicado pelo workflow. A publicação Pages do commit mais recente ainda estava pendente na última consulta. O teste prático com a ficha autenticada do Mago continua pendente.

### Mago — situação atual
- **Status: criação manual confirmada pelo usuário; consulta/edição detalhada ainda não discriminadas por teste.**
- Foram corrigidos e testados problemas de idade mínima por raça/classe e normalização das perícias detalhadas ao reabrir a ficha.
- Foram tratados parâmetros/pré-requisitos de talentos, Maestria em Magia, dados de magias em português e outras regras registradas nas seções datadas abaixo.
- O usuário confirmou: “Ficha criada e tudo funcionando.” Isso registra a criação bem-sucedida do Mago e o funcionamento observado no teste do usuário.
- Para manter rastreabilidade, não marcar separadamente como comprovados reabertura pela mesa, edição após reabrir e criação de múltiplas fichas independentes sem confirmação explícita desses cenários.

### Auditoria dos talentos — situação atual
- Catálogo: 110 talentos.
- **110/110 talentos analisados individualmente**. Lotes 19 e 20 concluídos; o lote 20 inclui a revisão retroativa de Ágil, que havia ficado fora da primeira tabela do lote 01.
- Último lote concluído: lote 20, documentado ao fim do arquivo.
- Lote 14 concluído: Mãos Leves, Negociador, Mobilidade, Penetração Mágica e Penetração de Magia Maior. Lote 15 concluído: Persuasivo, Potencializar Magia, Proficiência com Arma Marcial, Proficiência com Armadura (Leve) e Proficiência com Armadura (Média). Lote 16 concluído: Proficiência com Armadura (Pesada), Prontidão, Punho Atordoante, Rastrear e Recarga Rápida. Lote 17 concluído: Reflexos de Combate, Reflexos Rápidos, Resistência, Saque Rápido e Sucesso Decisivo Aprimorado. Lote 18 concluído: Tenacidade, Tiro à Queima-Roupa, Tiro em Movimento, Tiro Longo e Tiro Preciso. Lote 19 concluído: Tiro Preciso Aprimorado, Tiro Rápido, Trespassar, Trespassar Maior e Usar Arma Exótica. Lote 20 concluído: Ágil (revisão retroativa), Usar Armas Simples, Usar Escudo de Corpo, Usar Escudos e Vontade de Ferro.
- **Auditoria individual dos 110 talentos concluída.** A conferência cruzada dos registros do Supabase identificou que Ágil havia sido omitido na primeira tabela do lote 01; foi auditado retroativamente no lote 20. Os quatro últimos registros na sequência do catálogo são Usar Armas Simples, Usar Escudo de Corpo, Usar Escudos e Vontade de Ferro.
- Estado do catálogo (consulta atual ao Supabase em 2026-12-12): 110 registros; 100 `ready`, 9 `implemented`, 1 `needs_review`. Maestria em Magia foi validada no fluxo do Mago: cada ocorrência do talento seleciona exatamente uma quantidade de magias igual ao modificador de Inteligência, limita a truques e magias de 1º círculo já conhecidos, persiste os IDs em `identidade.talentos_detalhados[].parametro` e a ficha reaberta apresenta os nomes em português. A preparação continua manual; o talento não prepara magias automaticamente. Seu status passou de `needs_review` para `ready`. A única pendência `needs_review` é Familiar Aprimorado, que exige catálogo e validação contextual de familiar, tendência e nível de conjurador. Magia Natural depende de Forma Selvagem; metamagias mantêm aplicação manual. As penalidades de proficiência reconhecida já estão integradas à ficha; os estados `ready` representam orientações/efeitos conferidos, não automatização de ações.
- **Proficiências — integração transversal ampliada e exceções raciais corrigidas:** `ficha.html` calcula penalidades de armadura/escudo na ficha salva, aplica –4 por arma não proficiente quando a categoria é conhecida, acumula penalidades de armadura/escudo não proficientes nos ataques e mostra o bônus ajustado sem executar ataques. O formulário manual de proteção registra categoria e material; categorias ausentes geram aviso. Nomes SRD em português identificados na conferência do catálogo são classificados, inclusive Corrente com cravos (exótica), Armadura com cravos (marcial) e as variantes de Lança Montaria; armas desconhecidas geram aviso sem penalidade presumida. `race-rules.js` distingue familiaridade de proficiência: anões (machado de guerra/urgrosh) e gnomos (martelo-gancho) tratam a arma como marcial, mas isso não concede proficiência por si só; elfos mantêm proficiência racial automática com espada longa, rapieira e arcos longo/curto, inclusive compostos. Clérigos com domínio da Guerra recebem proficiência com a arma predileta marcial da divindade; armas exóticas não são concedidas automaticamente. Espada bastarda e machado de guerra anão podem ser registrados com o sufixo `(duas mãos)` para aplicar a categoria marcial prevista no SRD; o parâmetro do talento específico continua associado à arma-base. As 11 classes e esses casos têm cobertura automatizada: 276 testes aprovados, 0 falhas. Os oito talentos de proficiência correspondentes estão `implemented`; 52 talentos condicionais/manuais estão `ready` com orientações na linha de ataque ou no resumo de combate, sem executar ações, reações, fabricação ou sequências. Permanecem a revisão dos 19 registros `needs_review`, nomes/variantes fora do SRD e a validação manual específica de reabertura/edição e fichas independentes.
- Em cada lote de cinco: conferir texto e pré-requisitos no SRD 3.5; distinguir efeito passivo, condicional, ação, permissão, metamagia e criação de item; identificar impacto real nos campos da ficha; implementar somente o que couber ao escopo; testar e documentar. Não marcar como pronto só por ter descrição ou metadados.

### Última validação automatizada registrada
- Lote 17: **251 testes aprovados, 0 falhas** no commit `4196de01b5d1e8f62d246c0775a9cbc29662592c`; Validate application JavaScript, Public pages smoke test e deploy GitHub Pages concluídos com sucesso.
- Lote 18: **252 testes aprovados, 0 falhas** no commit `a45c2f2ccb8e263c237e92167adbeb983d655a95`; Validate application JavaScript concluído com sucesso no commit `d34a6fd79be6a298ae3ba7f0165303233f5d11cc`.
- Lote 19: **253 testes aprovados, 0 falhas** no commit `794272d0231e422f45130ce0b0b48bb16b2293dd`; Validate application JavaScript e Public pages smoke test concluídos com sucesso no commit `cb9dd615be0dccfe9b347b50b95c530045b124a7`.
- Lote 20: **255 testes aprovados, 0 falhas** no commit `ca0a0cd19f0cd9b38ccd0b587b26ca1846e4a8ce`; Validate application JavaScript concluído com sucesso no commit funcional `78c83572708a0a4d3e5991d6fd4a5b3153119597`.
- **Validação transversal de proficiências e revisão de Maestria em Magia:** 279 testes aprovados, 0 falhas no commit de testes `f8d0edb43ecd6801c0bb1e95af3c83f7eb9140eb`; Static validation concluído com sucesso. `Validate application JavaScript` e `Public pages smoke test` concluídos com sucesso para o código de aplicação `cf8a177f151be1a3d404f63c84e0972dde1ca2f3`. Deploy GitHub Pages do commit de testes `f8d0edb43ecd6801c0bb1e95af3c83f7eb9140eb` está em execução; Build Android do código de aplicação `cf8a177f151be1a3d404f63c84e0972dde1ca2f3` ainda em execução.
- **Correções de exceções, proficiências e revisão de talentos condicionais:** 276 testes aprovados, 0 falhas no commit de testes `f97fa8065797e77bb2462ff9e12fec118c1e4e37`. `ficha.html` (`52b1c531ff927530e408623402f8231b7c7f9459`) mantém orientações de talentos condicionais e remove notas duplicadas/obsoletas de contramágica e proficiência. Static validation, Validate application JavaScript, Public pages smoke test, Build Android APK e deploy GitHub Pages concluídos com sucesso para o código de aplicação.
- Commits do lote 19: ficha `cb9dd615be0dccfe9b347b50b95c530045b124a7`; testes `794272d0231e422f45130ce0b0b48bb16b2293dd`. Commits do lote 20: ficha `78c83572708a0a4d3e5991d6fd4a5b3153119597`; testes `ca0a0cd19f0cd9b38ccd0b587b26ca1846e4a8ce`.
- Os testes automatizados não substituem a validação manual de criação, salvamento e reabertura no navegador.

### Regra obrigatória de atualização deste checkpoint
Ao concluir qualquer lote, correção ou validação, atualizar **esta seção** e acrescentar o detalhe técnico no fim do arquivo. Registrar sempre:
- o que foi concluído e o que permanece pendente;
- arquivos e objetos do banco alterados;
- commit(s) envolvidos;
- testes executados e resultado exato;
- situação do build/deploy;
- testes manuais ainda necessários;
- próximo passo específico, para não repetir trabalho na sessão seguinte.

### Próxima ação ao retomar
1. Validar na ficha real do Mago o ciclo diário recém-implementado: descanso longo → preparar → conjurar e consumir espaço → tentar alterar magia já preparada (deve bloquear) → novo descanso → reorganizar. Conferir também a contagem de espaços comuns, bônus de Inteligência e espaço de especialização por círculo. O código e a migration estão na branch `main`, mas o fluxo visual ainda depende do teste autenticado do usuário.
2. Familiar Aprimorado foi reavaliado contra o SRD e contra os fluxos ativos. A regra está compreendida, mas permanece `needs_review`: a criação ativa do Mago salva apenas personagens de 1º nível, enquanto a primeira opção SRD exige nível de conjurador 3; as demais exigem 5 ou 7. O formulário atual só escolhe familiares padrão, não tem catálogo de familiares aprimorados nem uma etapa de aquisição/substituição em progressão de nível. A ficha também não possui um fluxo de avanço de nível ativo que permita implementar essa escolha no momento correto. Não transformar o texto livre do parâmetro em falsa validação.
3. Completar a rastreabilidade dos testes separados de reabertura pela mesa, edição persistente e criação de fichas independentes, sem excluir nem sobrescrever dados existentes.



## Objetivo e limites
- Auditar os 11 modelos já construídos, começando pelo **Mago**.
- Conferir fidelidade às regras D&D 3.5 e se atributos/decisões atualizam os campos derivados.
- Conferir criação, edição, carregamento, consulta e persistência.
- Preservar o modelo visual e os fluxos existentes; não reconstruir fichas nem ampliar funcionalidades sem necessidade comprovada.
- Correções pontuais de defeitos confirmados fazem parte do trabalho quando necessárias para cumprir as regras e os requisitos já definidos; registrar cada alteração, teste e publicação.
- Diferenciar regras automatizadas de campos deliberadamente manuais/narrativos. O checkpoint do início do arquivo define a prioridade e o modo de trabalho atuais.

## Como retomar
1. Ler primeiro a seção **Estado atual para retomada** acima.
2. Conferir o HEAD da branch `main` e verificar se os arquivos/rotas indicados continuam ativos.
3. Seguir a seção **Próxima ação ao retomar** do checkpoint; não reiniciar etapas já concluídas.
4. Tratar as seções datadas abaixo como histórico. Registros mais recentes prevalecem sobre estados antigos quando houver divergência.
5. Depois de cada lote, correção ou validação, atualizar o checkpoint do início e acrescentar evidências ao histórico.

## Fonte de verdade da auditoria
- A fonte ativa deve ser confirmada pela navegação real da mesa para cada classe; não presumir que todas as classes compartilham a mesma rota de criação.
- Para o Mago, o fluxo de criação aberto pela mesa é `criacao-mago.html` → `mage-creation-v2.js`.
- Após salvar, a consulta/edição da ficha ocorre em `ficha.html`. Auditar as duas etapas em conjunto, sem confundir criação com consulta.
- `mage-sheet-app.js` e `archive/legacy-pages/ficha-original.html` são código legado/arquivado; achados feitos somente nesses arquivos não devem ser atribuídos à rota ativa.
- O modelo ativo consulta e grava dados SRD no Supabase. A auditoria inclui os scripts ativos e as funções SQL efetivamente chamadas por cada rota.

## Arquivos/objetos consultados no início da auditoria (referência histórica)
> Os SHAs e arquivos listados abaixo são o retrato de uma leitura anterior, não uma garantia de que ainda sejam os mais recentes. Sempre conferir o HEAD de `main` e as rotas ativas antes de trabalhar.
- `ficha.html` — motor ativo de criação, cálculos, perícias, magias, equipamento e carregamento da ficha. SHA: `2c34ca23133752cdf0dcb61f37c1912617f3951a`.
- `race-rules.js` — bônus raciais condicionais e de perícia. SHA: `61aa7ba12947126ed7ca14cf9ce14c301162046b`.
- `character-creation-rules.js` — funções auxiliares compartilhadas e testes. SHA anterior: `04661a8466357fd6c9deb9937d401b40dc9dec76`.
- `tests/character-creation-rules.test.js` — testes das regras compartilhadas. SHA anterior: `481436e02d085799d81806c8132c49016a68a223`.
- `tests/crossbow-proficiency.test.js` — teste de proficiência com bestas. SHA anterior: `d2c16225dcddf1d647914eea14247c376b5474cb`.
- Banco: projeto Supabase `grrgwxcagvvafdmzsmro`; tabelas `srd_classes`, `srd_class_level_features`, `srd_skills`, `srd_races`, `srd_character_sheets`, `srd_character_equipment`, `srd_equipment`.
- Funções SQL lidas: `finalizar_criacao_personagem_srd`, `criar_personagem_srd_completo`, `salvar_talentos_bonus_classe_inicial_srd`, `salvar_grimorio_srd`, `salvar_anotacoes_equipamento_srd`, `srd_calcular_ca_personagem_srd`, `srd35_deslocamento_personagem`.

## Mago — estado inicial da auditoria (histórico)
> Esta seção registra os primeiros achados. Alguns itens foram corrigidos ou reavaliados em seções datadas posteriores. Para saber o que permanece pendente, usar o checkpoint do início e os registros mais recentes; não tratar automaticamente todos os status antigos abaixo como atuais.

### Progressão de nível conferida
- O avanço do Mago concede o talento geral nos níveis 3, 6, 9, 12, 15 e 18, além dos talentos adicionais de Mago nos níveis 5, 10, 15 e 20. A tela e a função SQL exigem a quantidade correta de escolhas.
- A função SQL de avanço valida pré-requisitos dos talentos (atributos, BBA, nível, nível de conjurador, graduações e parâmetros), além de impedir escolhas repetidas indevidas.
- A função SQL aplica o aumento de atributo a cada 4 níveis, recalcula retroativamente os pontos de perícia quando INT aumenta e os PV de todos os níveis já adquiridos quando CON aumenta. A fórmula observada está correta.

### Dados de classe conferidos
Registro `srd_classes.id='mago'`:
- Dado de Vida d4: correto.
- 2 pontos de perícia por nível: correto.
- Progressão de BBA ruim: correta.
- Proficiências registradas: clava, adaga, besta leve, besta pesada e bordão; nenhuma armadura ou escudo: correto.
- Característica de nível 1: Invocar Familiar e Escrever Pergaminho. A função SQL `salvar_talentos_bonus_classe_inicial_srd` adiciona Escrever Pergaminho automaticamente à ficha, com origem `class_feature`: correto.

### Conferência da tabela de altura e peso — Elfo correto; Gnomos e Halflings com erro
A tabela brasileira 6-6 do Livro do Jogador 3.5 confirma os valores do Elfo usados em `dnd35RaceBodyProfile`: base de 1,45 m e 42 kg para masculino; 1,45 m e 40 kg para feminino; altura +2d6 × 2,5 cm; peso × (1d6 × 0,5 kg). Portanto, o apontamento anterior de que os valores do Elfo estavam errados foi um falso positivo causado por comparar a tabela métrica brasileira com uma conversão direta do SRD em inglês. **Retirado como defeito.** Fonte: https://anyflip.com/hgohy/pjla/basic/51-100

Foi identificado, porém, um erro real no mesmo conjunto de tabelas:
- Para Gnomo e Halfling, a tabela brasileira usa modificador de peso `× 0,5 kg`; o texto da tabela determina que o resultado da rolagem de altura também multiplica o modificador de peso.
- A função `dnd35RaceBodyProfile` marca essas duas raças com `body[7]=false`, e a geração calcula apenas `peso_base + 0,5 kg`, sem multiplicar pelo resultado da altura.
- A validação SQL também exige peso fixo: Gnomo masculino 20,5 kg/feminino 17,5 kg; Halfling masculino 15,5 kg/feminino 12,5 kg. Pela regra, o peso adicional deve variar com a rolagem de altura (2d4) × 0,5 kg.
- **Impacto:** Gnomos e Halflings não recebem a variação de peso prevista pela tabela 6-6; a ficha restringe o peso a um único valor fixo.
- **Status:** defeito confirmado na geração e validação de peso para Gnomo e Halfling; ainda não corrigido.

### Defeito confirmado — perícia de classe ausente
A lista `srd_classes.pericias_classe` do Mago contém Concentração, Ofício, Conhecimento (qualquer), Profissão e Identificar Magia, mas **não contém Decifrar Escrita**.
- `Decifrar Escrita` existe no catálogo `srd_skills`, é baseada em INT e é somente treinada.
- O SRD 3.5 inclui Decipher Script entre as perícias de classe do Wizard.
- **Impacto:** a ficha trata Decifrar Escrita como perícia fora de classe: cobra 2 pontos por graduação e aplica o limite de graduações de perícia cruzada, quando deveria custar 1 ponto e usar o limite de perícia de classe.
- Fonte: https://www.d20srd.org/srd/classes/sorcererWizard.htm
- **Status:** defeito confirmado nos dados da classe; ainda não corrigido.

### Defeito confirmado — benefícios do familiar não refletem nos valores derivados
A ficha apresenta as dez opções de familiar e seus benefícios, mas os cálculos de perícias, PV e resistências não consultam `identidade.familiar_id`.
- Morcego: +3 Ouvir; Gato: +3 Mover-se em Silêncio; Falcão: +3 Observar sob luz intensa; Lagarto: +3 Escalar; Coruja: +3 Observar na penumbra; Rato: +2 Fortitude; Corvo: +3 Avaliação; Víbora pequena: +3 Blefar; Sapo: +3 PV; Doninha: +2 Reflexos.
- O texto da própria ficha também descreve Prontidão (+2 Ouvir e Observar quando o familiar está a até 1,5 m), mas não há estado/controle para ativar esse bônus nem inclusão nos totais.
- O SRD condiciona os benefícios especiais do familiar à distância de até 1 milha; Prontidão exige proximidade de 1,5 m.
- **Impacto:** a ficha mostra o benefício escolhido, mas não o soma ao resultado correspondente. O jogador/Mestre precisa lembrar e aplicar manualmente.
- Fonte: https://www.d20srd.org/srd/classes/sorcererWizard.htm#familiars
- A interface permite escolher “Não adquirir familiar agora” e diz que a escolha pode ser feita depois, mas a escolha do familiar só aparece no fluxo de criação; não encontrei controle equivalente na ficha existente/campanha para fazer essa escolha posteriormente.
- **Status:** lacuna de aplicação de característica de classe confirmada; a opção “deixar para depois” também não tem fluxo posterior localizado; ainda não corrigida.

### Lacuna de aplicação — bônus racial condicional do Elfo
O módulo racial conhece o bônus de +2 do Elfo contra encantamentos, mas o resumo de resistências chama a função racial sem contexto e mostra apenas o bônus universal. Não encontrei, no fluxo ativo da ficha, uma rolagem contextual que acrescente o +2 quando o efeito é um encantamento. O traço aparece como texto na ficha, mas não está conectado ao total de resistência em uma situação específica.
- **Status:** bônus racial condicional descrito, mas sem aplicação automática contextual localizada.

### Talentos adicionais do Mago — motor correto, descrição do catálogo incompleta
- A ficha oferece um talento adicional nos níveis 5, 10, 15 e 20, e a rotina de avanço permite qualquer talento desde que os pré-requisitos normais sejam atendidos. A função SQL também valida os pré-requisitos. Isso corresponde ao texto do Livro do Jogador/SRD, que afirma que o Mago não fica limitado às categorias de criação de item, metamágicos ou Maestria em Magia ao escolher esses talentos.
- Porém, os resumos em `srd_class_level_features` dizem que a escolha deve ser limitada a criação de item, metamágicos ou Maestria em Magia. Essa descrição é incompleta e induz o jogador a pensar que o motor deveria restringir a escolha.
- O metadado `engine_status='needs_implementation'` também está desatualizado para essa escolha: o fluxo de avanço e a validação de pré-requisitos já existem.
- Fonte: https://www.d20srd.org/srd/classes/sorcererWizard.htm (seção Bonus Feats; ver também a edição brasileira do Livro do Jogador).
- **Status:** lógica do motor correta; texto/estado de implementação do catálogo precisam ser corrigidos em etapa futura.

### Defeitos/lacunas — especialização do Mago
- A escolha de escola e escolas proibidas está presente, e a validação impede escolas proibidas. A contagem de escolas proibidas está correta: Universalista 0; Adivinhação especializada 1; demais especializações 2.
- **Defeito confirmado:** quando o Mago especialista aprende as duas magias gratuitas ao subir de nível, uma delas deve pertencer à escola especializada. A interface não exige isso e a função SQL `salvar_grimorio_srd` também não valida; a variável `v_specialized_count` existe na função, mas não é utilizada. Assim, um especialista pode registrar as duas magias gratuitas de outras escolas permitidas.
- O SRD também concede +2 em testes de Identificar Magia (Spellcraft) para aprender magias da escola especializada. A rotina de perícias não aplica esse bônus condicional e o fluxo de cópia apenas pede confirmação de que o Mestre validou o teste; não mostra o +2.
- **Status:** exigência de uma magia da escola especializada por avanço é defeito de regra confirmado; bônus de +2 em Spellcraft não integrado ao fluxo de teste.
- Fonte: https://www.d20srd.org/srd/magicOverview/arcaneSpells.htm#addingSpellstoaWizardsSpellbook

### Magias e grimório — o que está correto e o que falta
- O SRD define a CD de resistência das magias do Mago como `10 + círculo da magia + modificador de INT`.
- A ficha calcula progressão de círculos e bônus de espaços com base na Inteligência; a função SQL `salvar_grimorio_srd` valida requisito de atributo para preparar/conjurar e para magias aprendidas em avanço de nível.
- O grimório inicial é tratado separadamente: todos os truques permitidos e três magias de 1º círculo, mais uma por ponto de bônus de INT. As magias iniciais podem constar no livro mesmo que o atributo ainda impeça prepará-las; a preparação continua sujeita a INT 10 + círculo.
- A preparação do Mago não impõe limite diário nem consumo automático, conforme decisão expressa do usuário; a ficha permite remover manualmente uma ocorrência usada.
- A seleção de novas magias em avanço de nível usa `catalogMax` para listar opções, enquanto a progressão efetivamente disponível e a Inteligência são verificadas no servidor. Assim, opções de círculo acima do permitido por INT podem aparecer na lista e só ser rejeitadas ao salvar. **Classificação:** validação visual tardia/UX, não gravação inválida no banco.
- A fórmula da CD de resistência (10 + círculo + INT) não foi encontrada como valor calculado/exibido na ficha atual. **Status:** informação derivada não apresentada; verificar se o fluxo de rolagem externo já a calcula.
- O catálogo contém 378 magias de Mago, do 0º ao 9º círculo; as 378 têm `nome_pt`, `descricao_pt` e `source_status='verified_srd'`. No nível inicial, são 19 truques e 47 magias de 1º círculo, todas com nome e descrição em português e marcadas como verificadas. Isso confirma cobertura dos registros, não uma revisão semântica linha a linha das traduções.
- Inconsistência de teste: `character-creation-rules.js` tem `wizardInitialFirstLevelSpellCount` que retorna 0 para INT abaixo de 11, mas o fluxo ativo e a função SQL preservam as três magias iniciais no grimório e impedem apenas sua preparação/conjuração. O helper/teste precisa ser confrontado com a regra de grimório inicial do SRD; não tratar o retorno 0 como verdade sem resolver essa diferença.

### Defeito confirmado — peso dos pertences não persiste
A seção manual de equipamento oferece campo `peso_kg` e usa esse valor para atualizar o total/capacidade de carga. Porém a função SQL `salvar_anotacoes_equipamento_srd` reconstrói cada item salvando somente `nome`, `quantidade` e `detalhes`; não grava `peso_kg`.
- **Impacto:** depois de salvar e recarregar a ficha, os pesos unitários são perdidos e o cálculo do peso total/carga deixa de refletir os itens.
- A seção também exige clicar em um botão de salvar; não há gravação automática a cada edição.
- **Status:** defeito de persistência confirmado; ainda não corrigido.

### Lacuna de integração — carga manual não altera deslocamento
- A tela manual grava itens em `srd_character_sheets.identidade.equipment_notes` e calcula a faixa de carga na própria ficha.
- A função SQL `srd35_deslocamento_personagem` calcula deslocamento usando `srd_character_equipment` e `srd_equipment`, não as anotações manuais `equipment_notes`.
- **Impacto:** o peso digitado no inventário manual atualiza a indicação de carga, mas não recalcula a redução de deslocamento por carga média/pesada.
- **Status:** integração ausente confirmada; ainda não corrigida.

### Edição durante a campanha — atributo não é editável diretamente
Os controles `+` e `−` dos seis atributos são renderizados apenas quando `creating=true`. Na ficha existente, os valores aparecem como leitura; o único aumento de atributo disponível no fluxo atual é o +1 automático a cada quatro níveis.
- **Impacto:** o jogador não consegue ajustar diretamente um atributo na ficha durante a campanha para refletir alteração narrativa/temporária, apesar da diretriz anterior de manter valores ajustáveis manualmente.
- **Status:** divergência de comportamento em relação ao requisito de edição ampla; confirmar a abrangência desejada antes de corrigir.

### Lacunas de apresentação — agarrar e idiomas
- O resumo de combate mostra BBA, iniciativa e bases de ataque corpo a corpo/à distância, mas não apresenta o modificador de agarrar (BBA + FOR + modificador de tamanho). Não encontrei cálculo de agarrar no fluxo ativo.
- A etapa de idiomas da ficha ativa usa um campo de texto livre e declara que não há catálogo, seleção automática nem validação. O fluxo sequencial de escolher e confirmar idiomas, incluindo idiomas automáticos da raça e idiomas adicionais por Inteligência, não está conectado à criação atual. A função de criação envia `p_idiomas:{}` e persiste apenas `idiomas_livres` em texto. Isso também não oferece ao Mago a escolha de substituir um idioma adicional racial por Dracônico de forma validada.
- **Status:** lacunas confirmadas na ficha atual; a questão dos idiomas também diverge do fluxo guiado previamente definido para a ficha.

### CA, armadura e perícias — fórmula versus integração
- Correção de um apontamento anterior: o código legado `mage-sheet-app.js` ignorava o limite máximo de Destreza da armadura, mas **não é a rotina ativa da ficha D&D 3.5**.
- Na ficha ativa, `srd_calcular_ca_personagem_srd` aplica `MIN(modificador de DES, limite máximo de DES da armadura)`, soma armadura, escudo, tamanho e efeitos, e trata perda de Destreza por condições. A fórmula SQL de CA normal está correta quanto ao limite máximo de Destreza.
- Porém essa função lê apenas itens em `srd_character_equipment` com `equipado=true`. A seção manual `protection` salva texto/quantidade/peso em `equipment_notes` e declara que não aplica efeitos de equipamento automaticamente. Portanto, os registros manuais de proteção não alteram a CA efetiva.
- A ficha atual apresenta apenas a CA normal; não apresenta CA de toque nem valor de CA desprevenido, e a função chamada pela tela usa apenas contexto `normal`. A função SQL também não oferece contexto de toque.
- `dnd35RenderSkills` sinaliza quais perícias sofrem penalidade de armadura, mas o total calculado soma graduações, atributo, bônus de classe, bônus racial e tamanho; não subtrai penalidade de armadura.
- **Status:** fórmula normal de CA conferida; integração do inventário manual com CA/penalidade de armadura e cobertura de CA de toque/desprevenido ainda pendentes. Não confundir com erro na fórmula de CA normal.

### Cálculos e dados que passaram na primeira conferência
- Compra de atributos usa tabela padrão de 25 pontos (8=0, 9=1, 10=2, 11=3, 12=4, 13=5, 14=6, 15=8, 16=10, 17=13, 18=16).
- Ajustes raciais e efeitos cumulativos de idade são aplicados aos atributos finais. Os modificadores cumulativos de idade (meia-idade -1/+1, velho -3/+2, venerável -6/+3) correspondem à acumulação das etapas descritas no SRD.
- Mago: PV inicial usa d4 máximo + modificador de CON, mínimo 1.
- Mago: BBA ruim resulta em +0 no 1º nível; Fortitude e Reflexos são progressões ruins e Vontade é boa.
- Perícias: pontos iniciais usam (2 + modificador de INT), mínimo 1, multiplicado por 4; humano recebe +4 no 1º nível. Perícia de classe custa 1 ponto, cruzada custa 2; limite de graduações é nível+3 ou metade disso. Bônus de classe +3 é aplicado quando há ao menos 1 graduação.
- Bônus raciais de perícia do Elfo (+2 Ouvir, Procurar, Observar) são aplicados por `DND35RaceRules`.
- A raça Elfo está cadastrada como Médio, deslocamento 9 m, +2 DES/-2 CON, imunidade a sono mágico, +2 contra encantamentos, visão na penumbra, proficiências raciais e idiomas SRD: Comum/Élfico automáticos e Dracônico/Gnoll/Gnômico/Goblin/Orc/Silvestre adicionais.

## Testes e alertas herdados
- A suíte atual `tests/caster-combat-calculations.test.js` lê `bard-creation-v1.js`, `cleric-creation-v1.js`, `druid-creation-v1.js`, `sorcerer-creation-v1.js` e `mage-creation-v2.js`. Os testes de criação, alinhamento e progresso também apontam para `criacao-mago.html` e `mage-creation-v2.js`.
- Não encontrei testes que carreguem ou executem o motor inline da ficha D&D 3.5 atual em `ficha.html`. Portanto, os testes verdes dos scripts antigos não cobrem as fórmulas e integrações que estão sendo auditadas nesta rota ativa.
- **Impacto:** falhas e acertos da CI atual não bastam para certificar a ficha ativa; será necessário criar testes focados no motor atual depois que a auditoria definir os resultados esperados.
- Última execução CI consultada: 85 testes aprovados e 2 falhos (87 no total).
- Os dois testes falhos são de proficiência com bestas e reportam ausência de `featParameterKey` nos scripts de classe que o teste tenta extrair. Isso demonstra falha da validação automatizada/teste de integração, mas não prova isoladamente que a regra de proficiência esteja errada na aplicação.
- O dado de classe do Mago contém as proficiências de besta leve e pesada; os testes falhos devem ser reavaliados contra o motor ativo e não tratados automaticamente como falha da regra.

## Próximas verificações — Mago
1. Confirmar o efeito da raça em todos os cálculos condicionais (salvamentos contra encantamento, imunidade a sono, sentidos e portas secretas).
2. Conferir CDs de magia, requisitos de atributo, progressão de círculos, bônus de espaços, escolas proibidas e bônus de especialização; revisar seleção de magias inválidas que só são rejeitadas ao salvar.
3. Verificar o familiar e seus benefícios no motor ativo, inclusive proximidade, Prontidão e aplicação dos bônus.
4. Conferir ataques, BBA, dano, iniciativa, agarrar, PV, deslocamento, carga e penalidades de armadura.
5. Conferir talentos, pré-requisitos e Scribe Scroll no registro da ficha.
6. Conferir CA normal, toque e desprevenido, além da conexão entre proteção manual e CA.
7. Testar salvamento, recarregamento e edição de ficha existente, especialmente pesos de pertences, perícias e grimório.
8. Executar/estender testes focados e registrar o resultado.

## Estado
- Auditoria geral: em andamento.
- Classe atual: **Mago**.
- Fonte ativa: `ficha.html` + funções SQL D&D 3.5.
- Defeitos confirmados: peso racial de Gnomo/Halfling não varia conforme a rolagem de altura; perícia de classe Decifrar Escrita ausente; benefícios do familiar não aplicados; peso unitário do inventário manual não persistido; peso manual não afeta deslocamento.
- Lacunas a fechar: bônus de especialização, CD de magia, CA de toque/desprevenido, conexão de proteção manual com CA/penalidade de armadura.
- Nenhuma alteração foi feita nos modelos, motor ou banco de dados nesta auditoria; somente este registro foi atualizado.


## Correções aplicadas — 2026-12-08

As correções abaixo foram aplicadas diretamente na branch `main`, sem reconstruir os modelos de classe:

1. **Perícia do Mago — Decifrar Escrita:** adicionada a `pericias_classe` do registro `srd_classes.id='mago'`. Consulta de verificação confirmou que o JSON contém a perícia.
2. **Especialização do Mago — magias gratuitas por nível:** a função `salvar_grimorio_srd` agora rejeita o registro de um nível em que nenhuma das magias gratuitas pertença à escola especializada. A regra não interfere em magias copiadas para o grimório nem na preparação manual livre.
3. **Peso dos itens manuais — persistência:** `salvar_anotacoes_equipamento_srd` agora valida e preserva o campo `peso_kg` em cada item.
4. **Carga e deslocamento:** `srd35_deslocamento_personagem` agora soma os pesos dos itens de `identidade.equipment_notes`, respeitando quantidade, e a ficha recalcula o deslocamento depois de salvar as anotações.
5. **Altura/peso de Gnomo e Halfling:** corrigida a tabela usada pela criação para calcular o peso adicional a partir da rolagem de altura (2d4 × 0,5 kg), em vez de fixar o acréscimo em 0,5 kg.

### Verificação das correções
- Consulta ao banco confirmou Decifrar Escrita como perícia de classe do Mago.
- Inspeção das definições instaladas confirmou os novos trechos de persistência do peso, integração de carga manual e validação da escola especializada.
- A atualização do deslocamento é disparada após salvar o inventário manual.
- O ajuste de Gnomo/Halfling foi publicado em `ficha.html`; ainda requer teste visual/funcional no navegador com personagens dessas raças.

### Ainda pendente — não declarar como corrigido
- Aplicação dos benefícios do familiar nos totais de perícia, PV e resistências, incluindo as condições de distância/iluminação e Prontidão.
- CD das magias (10 + círculo + modificador de INT) apresentada/calculada no fluxo da ficha.
- Bônus +2 em Identificar Magia para aprender magias da escola especializada.
- Idiomas guiados: idiomas automáticos raciais, escolhas adicionais por INT e seleção de Dracônico quando aplicável.
- Modificador de agarrar (BBA + FOR + tamanho).
- Bônus racial condicional do Elfo contra encantamentos.
- Penalidade de armadura nas perícias e integração de proteção manual com CA.
- CA de toque e CA desprevenido.
- Edição manual de atributos durante campanha, caso o requisito continue valendo para a ficha ativa.
- Testes automatizados focados no motor ativo em `ficha.html`; a suíte existente não cobre esse motor.

### Decisões de projeto preservadas
- Preparação de magias do Mago continua livre e manual, sem controle automático de descanso, limite diário ou consumo obrigatório.
- O inventário continua manual; esta correção apenas preserva peso e o utiliza para calcular carga/deslocamento, sem criar loja, catálogo ou efeitos automáticos de itens.


## Segunda rodada de correções — 2026-12-08

Os oito pontos que ainda estavam pendentes foram tratados na ficha ativa e no banco:

1. **Familiar — benefícios:** bônus de habilidade de morcego (+3 Ouvir), gato (+3 Mover-se em Silêncio), lagarto (+3 Escalar), corvo (+3 Avaliação) e víbora (+3 Blefar); bônus do falcão (+3 Observar em luz intensa) e da coruja (+3 Observar na penumbra) com controles situacionais; rato (+2 Fortitude), doninha (+2 Reflexos), sapo (+3 PV). O vínculo especial é condicionado por um controle de proximidade de 1 milha; Prontidão é outro controle de 1,5 m (+2 Ouvir/Observar). A criação grava esses estados e o servidor soma os +3 PV do sapo aos PV iniciais.
2. **CD das magias:** os cards do grimório exibem a CD para resistir, calculada como 10 + círculo + modificador de Inteligência do Mago.
3. **Especialização:** durante o aprendizado, o card de magia da escola especializada informa o bônus de +2 em Identificar Magia. A validação do servidor para uma das duas magias gratuitas por nível da especialização, aplicada na rodada anterior, permanece ativa.
4. **Idiomas:** a criação substitui o campo livre por idiomas raciais automáticos e seletores dos idiomas adicionais permitidos pelo modificador de Inteligência. Dracônico pode ser selecionado pelo Mago quando houver uma escolha adicional disponível. O servidor valida o catálogo, evita repetições, exige a quantidade correspondente ao modificador de INT e persiste em `idiomas_conhecidos`.
5. **Agarrar:** incluído o cálculo BBA + modificador de FOR + modificador de tamanho próprio de agarrar (−16 a +16, conforme categoria).
6. **Elfo:** a ficha agora exibe o bônus racial de +2 contra efeitos de Encantamento como bônus situacional separado, sem inflar o valor geral de Vontade.
7. **Proteção manual e penalidade de armadura:** a seção manual de proteção ganhou tipo (armadura/escudo), bônus de CA, limite de DES, penalidade de armadura e estado “Em uso”. Os campos são persistidos pelo RPC. A penalidade é aplicada às perícias marcadas como sujeitas a penalidade de armadura, e os bônus de armadura/escudo e limite de DES alimentam a CA.
8. **CA de toque e desprevenido:** os dois valores são exibidos separadamente. A CA de toque exclui armadura e escudo; a CA desprevenida remove DES, salvo Esquiva Sobrenatural, mantendo armadura, escudo, tamanho e efeitos aplicáveis.

### Verificação técnica
- O CI de validação estática e de JavaScript passou para o commit `366d72b1b63e507371ca4f70f2e1ffe9a98b7fa9`, depois de corrigir um erro de sintaxe no markup dos controles do familiar.
- O commit seguinte `1296b8e238e97c018f03ed3a4f3062211bc079c1` conectou também os campos estruturados da proteção manual no fluxo de criação; os workflows desse commit foram iniciados e estavam em execução no momento deste registro.
- Consultas ao Supabase confirmaram persistência de peso, proteção manual, penalidade de armadura, validação de idiomas, bônus de PV do sapo e regra da escola especializada.
- Ainda falta teste funcional visual em navegador com personagens de diferentes raças/familiares, especialmente armadura/escudo manual e as condições de luz/proximidade. A validação estática não substitui esses testes.

### Decisões preservadas
- A preparação de magias do Mago continua livre e manual, sem descanso obrigatório, limite diário ou consumo automático.
- Itens continuam sendo registrados manualmente; apenas os campos que o jogador preencher e marcar como “Em uso” influenciam CA/penalidade.


- **Correção complementar de tamanho:** o modificador de tamanho compartilhado da ficha agora segue a escala D&D 3.5 completa para ataques e CA (Miúdo +2, Pequeno +1, Médio 0, Grande −1, Enorme −2, Imenso −4, Colossal −8; categorias menores conforme a tabela). CA de toque e desprevenido usam o modificador efetivo retornado pelo cálculo de CA.
- **CI:** no commit `1296b8e238e97c018f03ed3a4f3062211bc079c1`, a validação estática e a checagem de sintaxe JavaScript passaram; os testes de smoke test e build APK ainda estavam em execução. O ajuste de tamanho posterior está no commit `0e23548fcc1221785967a86d47e6a7a1aa67e73e` e precisa ser incluído na próxima rodada de CI.


## Correção — fichas independentes e criação repetida — 2026-12-08

### Defeito confirmado
- A criação do Mago era iniciada pelo lobby em `criacao-mago.html`, fluxo antigo baseado em `mage-creation-v2.js`, em vez do motor integrado de `ficha.html?ruleset=dnd35`.
- O rascunho antigo era identificado por conta + raça + classe (`vinculo:dnd35:creation:v3:<user>:<race>:<class>`). Ele persistia `createdCharacterId` e `characterSaved`. Ao iniciar outro personagem com a mesma raça e classe, o navegador recuperava o ID anterior e o salvamento atualizava a ficha existente.
- A função atual do banco `criar_personagem_srd` insere um novo registro em `public.characters` e cria uma nova linha em `srd_character_sheets`; não há restrição única por usuário/raça/classe na tabela `characters`. Portanto, a causa estava no fluxo antigo/rascunho do cliente, não numa regra do banco que impedisse múltiplas fichas.

### Correção aplicada na main
- O lobby agora encaminha **todas as classes D&D 3.5** para o motor integrado `ficha.html`, passando `mode=criar`, `ruleset=dnd35`, raça e classe selecionadas. Cada abertura cria um estado novo em memória e a rotina de conclusão chama a RPC que insere um novo personagem.
- A galeria “Minhas Fichas” agora abre qualquer ficha com registro em `srd_character_sheets` pela rota integrada `ficha.html?ruleset=dnd35&char=<id>`, sem enviar Magos para `ficha-original.html`.
- O fluxo legado `criacao-mago.html` deixa de ser o destino do botão de criação do lobby. Rascunhos antigos ficam isolados e não são reutilizados pela nova rota.

### Verificação e pendências
- Verificação do arquivo publicado no GitHub confirmou que o lobby usa a rota integrada para criar e abrir fichas D&D 3.5; os direcionamentos antigos `criacao-mago.html` e `ficha-original.html` não aparecem mais no lobby.
- A definição SQL de `criar_personagem_srd` foi inspecionada: usa `INSERT INTO public.characters ... RETURNING id` e cria a ficha SRD pelo novo ID.
- Commit da correção: `150c700e6290c11eca57cb63c2cfed50d26aa986`.
- CI disparada para validação JavaScript, validação estática, smoke test das páginas públicas e build Android; resultados ainda pendentes no momento deste registro.
- **Teste funcional ainda necessário:** no lobby, criar um Mago, salvar, voltar, criar outro Mago com a mesma raça/classe e confirmar que os dois IDs aparecem separadamente em “Minhas Fichas”; abrir e editar um sem alterar o outro. Repetir com uma segunda classe para confirmar o encaminhamento geral.


### Ajuste da cobertura automatizada da rota unificada — 2026-12-08
- Os seis testes que ainda exigiam que o lobby encaminhasse Bard, Clérigo, Druida, Guerreiro, Monge e Ladino às páginas antigas foram atualizados para verificar a rota integrada. Os testes continuam verificando os arquivos e as regras específicas dessas classes; apenas a expectativa de navegação foi atualizada.
- Criado `tests/independent-character-creation.test.js`, cobrindo rota única, parâmetros de raça/classe, estado novo, RPC de criação e abertura independente pela galeria.
- Verificação estática direta dos arquivos atuais confirmou todos os nove pontos do novo contrato.
- No primeiro CI do commit da rota, **Validate application JavaScript** e **Public pages smoke test** passaram. **Static validation** falhou porque seis testes ainda exigiam as rotas antigas; as seis asserções foram atualizadas e o novo teste de fichas independentes foi adicionado. A nova execução da suíte após esses ajustes ainda não foi localizada.
- **Build Android APK** estava em execução, após concluir a sincronização dos arquivos web para o projeto Android; resultado final ainda pendente.
- O teste manual de criar dois personagens idênticos em raça/classe e editar cada um separadamente continua necessário para validação ponta a ponta.


## Correção visual da criação integrada — 2026-12-08
- A captura enviada pelo usuário mostrou que a criação estava sendo renderizada como formulário em pergaminho, com banner antigo, sem navegação por etapas e painéis claros — diferente do layout aprovado.
- Causa confirmada em `ficha.html`: o renderer adicionava a classe `dnd35-inline-creation`, e os blocos CSS `dnd35-parchment-reference-skin` e `dnd35-inline-creation-sheet` forçavam o tema de pergaminho, escondiam `.dnd35-create-nav` / `.dnd35-tabs` e expandiam os painéis em formulário linear.
- Correção aplicada: removida a classe de apresentação inline do HTML de criação, removido o banner legado de topo e removida a camada CSS de pergaminho. A estrutura volta a usar a apresentação D&D 3.5 integrada e sua navegação normal.
- Commit: `87ca0dfdab9145d3c748d5ec304cf5848b22ddb1`.
- Validação estática confirmou a atualização do renderer e remoção do bloco de tema de pergaminho. A confirmação visual final depende de recarregar a página publicada e conferir no navegador; ainda não declarar o layout visual aprovado até essa conferência.


## Investigação de recuperação da interface aprovada — 2026-12-08

### Correções importantes ao registro anterior
- A descrição anterior da correção visual no commit `87ca0dfdab9145d3c748d5ec304cf5848b22ddb1` estava incorreta/incompleta: o commit removeu a classe `dnd35-inline-creation` do renderer e o banner `dnd35-journey-art`, mas **não removeu** os blocos CSS `dnd35-parchment-reference-skin` nem `dnd35-inline-creation-sheet`. A leitura atual de `main:ficha.html` confirma que ambos ainda existem.
- Portanto, não registrar que o tema de pergaminho foi removido. O CSS `dnd35-parchment-reference-skin` continua afetando globalmente `.ficha.dnd35-mode`; a camada `dnd35-inline-creation-sheet` continua no arquivo, embora seus seletores dependam da classe inline no renderer.
- O SHA atual de `main:ficha.html` na inspeção foi `764e0fcca1c01fffe09082f54f884960964b4a65`. O arquivo atual contém a camada carvão/bronze e também camadas posteriores de pergaminho/inline; a simples presença do tema carvão não prova que ele seja o visual efetivamente renderizado.

### Linha do tempo visual comprovada
- `e344369397c7b3dc5e8cd265f9916ea8decdabd5` — commit intitulado “Alinha visual da ficha ao pergaminho medieval das referências”. Introduziu o bloco `dnd35-parchment-reference-skin`, explicitamente referenciando os arquivos `guerreiro.html` e `mago.feiticeiro(1).html` como referências visuais. Esses nomes não aparecem como arquivos versionados no tree atual; o lobby contém páginas de criação específicas, mas são artefatos distintos.
- `509e426e4d31bc1ac081eb7cf90c063a531e91e3` — commit “Refactor wizard creation into inline traditional character sheet”. Mudou `createNav` para string vazia, retirando a navegação lateral das etapas; adicionou a classe `dnd35-inline-creation` ao renderer e passou a exibir criação em folha tradicional inline. A versão imediatamente anterior, `ecf305993bdae35be01ed27793e85913ac471a73`, ainda gerava o menu `.dnd35-create-nav`.
- `e5338be3c8a65f3502167217ad8835313632fe6b` — refinou a composição da ficha inline, incluindo resumo de combate e painel de ataques.
- `87ca0dfdab9145d3c748d5ec304cf5848b22ddb1` — retirou novamente a classe inline e a arte/banner da jornada, mas não limpou os blocos CSS globais que a investigação anterior dizia terem sido removidos.

### Arquivos e versões comparados
- `main:ficha.html`: motor atualmente ligado pelo lobby; arquivo extenso com motor SRD, regras e persistência. Não confundir “motor ativo” com “layout aprovado”.
- `main:criacao-mago.html` e `main:criacao-guerreiro.html`: páginas separadas de criação, com cerca de 60–62 mil caracteres e estrutura própria baseada em `.sheet-hero`. Não são equivalentes ao motor integrado `ficha.html`.
- `feature/complete-character-sheet-rework:ficha.html`: versão de 445 mil caracteres.
- `feature/mage-character-creation-flow:ficha.html`: versão de 380 mil caracteres.
- `feat/original-sheet-integration:ficha.html`: versão de 571 mil caracteres; contém camadas visuais de carvão/bronze, navegação lateral, painel hero com arte e identidade, mas também camadas posteriores de pergaminho/inline. A branch não deve ser restaurada inteira sem diff e validação.
- `ficha-original.html` na main é apenas um arquivo histórico/redirect curto; `archive/legacy-pages/ficha-original.html` é uma ficha antiga de Mago e não deve ser tratada como a interface atual aprovada.

### Conclusão desta rodada
- A interface visual aprovada **ainda não foi identificada de forma conclusiva**. Existem sinais claros de regressões e de versões misturadas.
- Candidato estrutural relevante para comparação: a versão pré-inline `ecf305993bdae35be01ed27793e85913ac471a73`, que preservava `.dnd35-create-nav`, antes da refatoração de 21/11. Isso não é confirmação de que seja a versão visual final aprovada.
- Não foi feita nenhuma alteração de interface, lobby, regras ou banco nesta rodada. Apenas inspeção de branches, commits e arquivos.
- Próxima ação segura: comparar os commits que introduziram `dnd35-wide-layout-and-training-flow`, `dnd35-sheet-layout-corrections`, `dnd35-charcoal-bronze-final` e a etapa pré-inline, incluindo os arquivos de referência visuais mencionados no commit de pergaminho. Depois, identificar uma versão de referência por estrutura/estilos e verificar seu renderer antes de qualquer restauração.
- Não restaurar branches inteiras, não trocar novamente a rota do lobby e não declarar o layout recuperado sem confirmação visual.

## Confirmação da regressão do renderer e snapshot visual candidato — 2026-12-08

### Evidências verificadas diretamente nos arquivos
- O snapshot 8e2077dd35a198e361c941afa8810f907be4d62a (ficha.html, blob 65285a1c53518743e9debf9f089e0f6fb4e660f4) contém simultaneamente:
  - createNav gerando o menu lateral de etapas quando creating é verdadeiro;
  - o tema carvão/bronze (dnd35-charcoal-bronze-final);
  - o layout amplo com navegação lateral (dnd35-wide-layout-and-training-flow);
  - as correções do painel hero de arte e identidade (dnd35-sheet-layout-corrections);
  - o CSS editorial do painel hero;
  - nenhuma camada dnd35-parchment-reference-skin e nenhuma apresentação inline aplicada ao renderer.
- Esse snapshot é anterior ao commit e344369397c7b3dc5e8cd265f9916ea8decdabd5, que adicionou a pele de pergaminho. Ele é, até aqui, o candidato histórico mais consistente com a combinação carvão/bronze + navegação lateral + ficha horizontal/hero.
- O commit 509e426e4d31bc1ac081eb7cf90c063a531e91e3 alterou createNav para string vazia e adicionou a classe dnd35-inline-creation ao renderer. Isso desativou a navegação lateral e ativou a camada visual de criação inline.
- O commit 87ca0dfdab9145d3c748d5ec304cf5848b22ddb1 removeu a classe inline do renderer e o banner de jornada, além de retirar o bloco CSS global de pergaminho. Entretanto, não restaurou o menu lateral: createNav continuou vazio desde o commit 509.
- No main atual, a criação continua sem menu lateral. O renderer também inclui heroHtml apenas quando creating é falso; assim, a arte grande e os dados ao lado aparecem na ficha já criada/revisada, não durante o formulário de criação. Isso corresponde à separação de etapas conhecida, mas precisa ser conferido contra a referência visual aprovada.
- O CSS dnd35-inline-creation-sheet ainda existe no arquivo atual, mas seus seletores principais dependem da classe dnd35-inline-creation, que o renderer atual não adiciona. Portanto, a presença desse bloco não significa que ele esteja ativo.

### Correção do registro anterior
- O registro da seção anterior dizia que o commit 87 não havia removido dnd35-parchment-reference-skin. Isso estava incorreto: o patch do próprio commit 87 mostra a remoção do bloco completo. O arquivo atual confirma que o identificador não existe mais.
- O que permaneceu foi o bloco dnd35-inline-creation-sheet, agora sem a classe que ativaria seus seletores principais.
- A falha visual estrutural remanescente que está comprovada é a ausência da navegação lateral, pois o commit 87 não reverteu createNav='' introduzido no commit 509.

### Decisão segura
- Snapshot candidato para comparação: 8e2077dd35a198e361c941afa8810f907be4d62a. Não restaurar o arquivo inteiro nem mover a branch main para esse commit: ele é um ponto de referência histórico, não um pacote de regras atual.
- A correção mínima provável, caso a comparação visual final confirme, será recuperar apenas a geração do menu lateral a partir do renderer anterior ao commit 509, mantendo o motor e as correções funcionais atuais da main.
- Não foi feita alteração de interface, renderer, lobby, regras ou banco nesta etapa. Foi feita somente esta atualização de auditoria.
- Antes de qualquer correção visual em produção, ainda é necessário validar a composição visual exata contra uma captura ou referência original; os arquivos nomeados no comentário do commit e344 (guerreiro.html e mago.feiticeiro(1).html) não aparecem nas árvores das branches consultadas.
## Recuperação das referências HTML e comparação com a interface D&D 3.5 — 2026-12-08

- A busca na Biblioteca do usuário localizou os dois arquivos citados no commit e344, embora eles não estejam versionados nas árvores do Git: guerreiro.html e mago.feiticeiro(1).html.
- Os dois arquivos são fichas HTML estáticas independentes, com papel/pergaminho bege, tinta marrom, moldura de latão, layout principal de três colunas (230px + 1fr + 1.2fr) e retrato de 380px na coluna esquerda. São referências históricas reais, mas não são o renderer integrado da ficha D&D 3.5.
- Portanto, a camada dnd35-parchment-reference-skin introduzida por e344 foi uma tentativa de aproximar o motor integrado dessas fichas antigas. Isso explica a origem do pergaminho; não prova que essa pele fosse a interface final aprovada para o fluxo atual.
- A especificação visual atual registrada para o projeto é distinta: tema carvão/grafite/preto com bronze discreto, composição horizontal/hero para arte e identidade, e navegação lateral sutil nas etapas de criação. O snapshot 8e2077dd35a198e361c941afa8810f907be4d62a reúne esses elementos no motor integrado antes das regressões de pergaminho e criação inline.
- A Biblioteca também contém imagens de fichas antigas do Vínculo (por exemplo, Alric, Lumi e Vesper) com regras e campos genéricos próprios, incluindo PM/RM e habilidades de outras classes. Não usar essas imagens como fonte de regras ou layout final D&D 3.5 sem confirmação; elas pertencem a outro modelo de ficha.
- Nenhum dos arquivos de referência foi modificado. Esta atualização registra sua localização e distingue explicitamente as referências estáticas antigas da interface integrada atual.

## Recuperação dos fluxos individuais de criação — 2026-12-08

- O commit `150c700e62` havia alterado `lobby.html` para encaminhar todas as classes diretamente a `ficha.html?mode=criar&ruleset=dnd35`. Isso substituiu os fluxos individuais, embora as 11 páginas e seus scripts específicos continuassem versionados.
- Restaurada em `lobby.html` a seleção de rota por `class_key`: Mago, Druida, Feiticeiro, Patrulheiro, Bardo, Clérigo, Paladino, Bárbaro, Guerreiro, Ladino e Monge voltam a abrir suas respectivas páginas `criacao-*.html`.
- Cada rota continua recebendo os identificadores de raça e classe selecionados. Os scripts individuais leem esses parâmetros pela URL e usam as regras auxiliares compartilhadas.
- A rota de abertura de personagens já salvos permanece no motor integrado `ficha.html?ruleset=dnd35&char=...`; a mudança foi restrita à jornada de criação. Isso preserva a abertura e edição das fichas existentes.
- Foram atualizados os testes de roteamento para exigir as 11 páginas específicas e não a antiga rota única.
- Commit de restauração da rota: `bcb68a0a181bbbfce3ae27dad51f9180061d4c91`. Ajustes de testes seguiram em commits posteriores.
- Validação estática concluída com sucesso no commit `ef57dda8035ad8675683772e0d0e16f5352a628d`. A publicação do GitHub Pages ainda estava em andamento no momento deste registro.
- Não foi realizada validação visual/manual. O usuário fará a conferência das telas; não declarar o visual aprovado até essa validação.


## Fichas independentes por jogador — 2026-12-08

- Causa identificada: os 11 fluxos individuais usavam a mesma chave de rascunho para uma combinação de usuário + raça + classe (vinculo:dnd35:creation:v3). O rascunho guardava também createdCharacterId e characterSaved; ao iniciar outra ficha da mesma raça/classe, o navegador recuperava o ID do personagem anterior.
- Correção: cada abertura de criação no Lobby agora gera um identificador exclusivo (draft) e o inclui na URL. Os 11 scripts incorporam esse identificador à chave local de rascunho, isolando atributos, escolhas, retrato, estado de salvamento e ID do personagem entre tentativas.
- A versão dos scripts nas 11 páginas individuais foi atualizada para evitar que o navegador reutilize arquivos antigos em cache.
- Inspeção do banco: characters.id é a chave primária; não há restrição única por usuário + campanha, raça ou classe na tabela characters. As fichas D&D 3.5 e os dados associados referenciam o personagem por character_id. Portanto, não foi necessária alteração de esquema para permitir vários personagens; a falha estava na reutilização do rascunho no navegador.
- Foi criado tests/independent-character-drafts.test.js para validar a geração de identificador novo, a separação das chaves de rascunho nas 11 classes e a atualização dos recursos carregados.
- A independência foi corrigida no código de main; a confirmação automatizada depende da execução do CI e a confirmação visual/prática depende de criar duas fichas da mesma raça e classe e verificar que ambas aparecem separadamente na estante. Não declarar teste manual concluído antes dessa conferência.


## Finalização do Mago — integração da criação individual com a ficha salva — 2026-12-09

### Escopo confirmado
- O Lobby encaminha a criação do Mago para `criacao-mago.html` / `mage-creation-v2.js`.
- Depois de salvo, o personagem é aberto e editado pelo motor `ficha.html`.
- Portanto, a validação precisa cobrir o contrato entre esses dois fluxos; conferir somente o motor integrado não certifica o que a criação individual realmente grava.

### Defeitos confirmados na integração
1. **Especialização e escolas proibidas:** a criação gravava `especializacao` e `escolas_proibidas`; a ficha salva procura `wizard_specialization` e `wizard_prohibited_schools`. A ficha perdia a especialização e não conseguia aplicar a validação/progressão correspondente depois de salvar.
2. **Identificador de Mago generalista:** a criação usa `generalist`; a ficha salva usa `universalista`. Sem conversão, a ficha não reconhecia a opção generalista.
3. **Familiar:** a criação gravava `familiar` e `condicoes_familiar`; a ficha salva procura `familiar_id`, `familiar_proximo`, `familiar_alertness` e `familiar_vision_condition`. Os benefícios escolhidos podiam deixar de ser aplicados após reabrir a ficha.
4. **PV do Sapo:** a criação já incluía os +3 PV no valor salvo, mas não marcava `familiar_pv_aplicado`. Ao abrir a ficha, o cálculo poderia somar o bônus novamente.
5. **Familiar adiado:** a interface oferecia “Não adquirir familiar agora”, mas o validador exigia uma das dez opções. A promessa da interface não correspondia à regra de validação.
6. **Idiomas:** a criação individual do Mago não tinha seletor de idiomas e não gravava a coluna estruturada `idiomas_conhecidos`, embora a ficha salva e o fluxo SRD já consumam esse campo.

### Correções aplicadas na main
- Criada a conversão `wizardFichaIdentity` para gravar os campos lidos pela ficha salva.
- `generalist` é convertido para `universalista`; as escolas proibidas são preservadas.
- Familiar, proximidade, Prontidão e condição de visão são convertidos para os identificadores esperados pela ficha. “Sombras” da criação é convertido para `dim` na ficha salva.
- A identidade marca `familiar_pv_aplicado=true` somente quando o familiar é Sapo e está dentro de 1 milha, evitando duplicar os +3 PV já incluídos no salvamento inicial.
- A escolha de familiar pode ser adiada; se houver uma escolha, ela precisa ser uma das opções válidas.
- Adicionado ao estágio de perícias um painel de idiomas com seleção e confirmação sequencial. Ele mostra idiomas automáticos da raça, exige uma escolha por vez até completar o modificador positivo de INT, impede repetição, exclui idiomas secretos e permite ao Mago escolher Dracônico como idioma adicional.
- Os idiomas são gravados em `srd_character_sheets.idiomas_conhecidos` no formato `automaticos`, `bonus_inteligencia` e `comprados_falar_idioma`.
- A versão do script da página foi atualizada para evitar cache antigo.

### Arquivos e testes
- `mage-creation-v2.js` — SHA atual: `92f57bf40121de7a4bd664b0e70a5137759541cc`.
- `criacao-mago.html` — SHA atual: `7a0b20d9e96fef3d6fc58122483adba6491fd2bc`.
- `tests/mage-saved-identity-contract.test.js` — cobre especialização, escolas proibidas, identificador generalista, familiar, condição de visão e marcação de PV do Sapo.
- `tests/mage-language-rules.test.js` — cobre idiomas automáticos do Elfo, idiomas adicionais, Dracônico para Mago, idiomas secretos e modificador negativo de INT.
- `tests/independent-character-drafts.test.js` — atualizado para reconhecer a nova versão do script do Mago.
- A validação estática do commit `175d9e1ff8dbfba735700840bcda8c1e9176901e` concluiu com sucesso. A validação de sintaxe JavaScript e o smoke test público também passaram em execução anterior da mesma sequência de mudanças.
- A publicação do GitHub Pages e o build Android ainda estavam em execução na última consulta. Não houve teste manual de navegador nem teste ponta a ponta de salvar/reabrir com dados reais nesta rodada.

### Próxima validação funcional do Mago
1. Criar um Mago Elfo com INT 14: confirmar Comum/Élfico automáticos, escolher dois idiomas adicionais um de cada vez e conferir que Dracônico está disponível.
2. Salvar e reabrir: confirmar que os idiomas permanecem na ficha e que especialização/escolas proibidas continuam corretas.
3. Repetir com Mago generalista e com familiar adiado.
4. Testar Sapo, Rato, Doninha, Falcão e Coruja: verificar PV sem duplicação, resistências, bônus de perícia, distância e condição de iluminação após reabrir.
5. Depois de fechar o Mago, levar a mesma conferência de contrato e idiomas aos outros dez fluxos individuais; não presumir que compartilham as correções deste script.

### Estado atualizado
- Mago: correções de integração e idiomas implementadas; validação estática aprovada; validação funcional de navegador/banco ainda pendente.
- As demais classes continuam na matriz geral de auditoria. Não estão certificadas apenas porque os scripts passam na verificação de sintaxe.


## Correção transversal — envelhecimento D&D 3.5 e divindade do Mago — 2026-12-09

### Ajustes de idade: defeito encontrado nas 11 classes
A revisão dos fluxos individuais mostrou que a conclusão anterior sobre os ajustes de idade não correspondia ao código efetivamente usado pelas páginas de criação. Todos os 11 scripts aplicavam valores incorretos para as faixas Idoso e Venerável. Como os ajustes são aplicados diretamente aos atributos finais, o erro afetava os valores gravados na ficha.

Valores corrigidos conforme D&D 3.5:
- Adulto: 0 nos atributos físicos e 0 nos mentais.
- Meia-idade: −1 em Força, Destreza e Constituição; +1 em Inteligência, Sabedoria e Carisma.
- Idoso: −3 nos físicos; +2 nos mentais.
- Venerável: −6 nos físicos; +3 nos mentais.

A correção foi aplicada aos 11 scripts individuais: Bárbaro, Bardo, Clérigo, Druida, Guerreiro, Mago, Monge, Paladino, Patrulheiro, Ladino e Feiticeiro. As páginas receberam novas versões de cache para não reutilizarem JavaScript antigo.

Foi criado `tests/dnd35-age-adjustments.test.js`, que executa a função de idade de cada um dos 11 scripts e verifica as três faixas com valores de idade válidos.

### Mago: divindade opcional
O fluxo do Mago exigia selecionar uma divindade antes de avançar. Isso foi removido: a classe não exige culto a uma divindade. A interface agora oferece explicitamente “Sem divindade específica”, e o salvamento mantém `divindade: null` quando essa opção é usada.

### Validação automatizada
No commit `02e8722714e7ec675a9f53fd752e300af42d8a61`, a validação estática concluiu com:
- 106 testes aprovados.
- 0 testes reprovados.
- Inclui teste dos ajustes de idade nas 11 classes, integração de identidade do Mago, idiomas, familiar opcional, divindade opcional e isolamento de rascunhos.

A publicação do GitHub Pages desse commit ainda estava em execução na última consulta. O build Android também não estava concluído. Não foi realizado teste manual de navegador.

### Estado
- Correção dos ajustes de idade: aplicada em todas as 11 classes e coberta por teste automatizado.
- Mago: integração de identidade, idiomas sequenciais, familiar opcional, PV do Sapo sem duplicação e divindade opcional corrigidos.
- Mago ainda requer validação funcional de ponta a ponta: criar, salvar, reabrir e confirmar valores persistidos e bônus em condições diferentes.
- As outras dez classes ainda precisam de revisão individual de suas escolhas, progressões, perícias, talentos, proficiências, recursos e cálculos; a correção transversal de idade não certifica o restante das regras.


## Conferência do catálogo de magias e idiomas do Mago — banco de dados — 2026-12-09

Consulta somente de leitura ao projeto Supabase de produção:
- Magias oficiais verificadas com a classe Mago: 378.
- Nome em português preenchido: 378/378.
- Descrição em português preenchida: 378/378.
- Todos os 378 registros possuem `dados_tecnicos.source_field_values`.
- Idiomas oficiais cadastrados: 20, incluindo 1 idioma secreto; o seletor do Mago filtra `is_secret=true`.

Os campos técnicos não são uniformemente explícitos na fonte:
- Tempo de conjuração presente em 304/378 registros.
- Teste de resistência presente em 286/378.
- Resistência à magia presente em 278/378.
- Alcance presente em 315/378.
- Duração presente em 316/378.
- Componentes presentes em 318/378.

**Interpretação importante:** não preencher campos ausentes com valores presumidos. O SRD omite os campos de teste de resistência e resistência à magia para magias cujo alvo é “Você”; também há magias que funcionam como outra magia e herdam suas características. As omissões por alvo pessoal são corretas. As entradas que herdam características de outra magia precisam de revisão para decidir se o verso deve exibir os valores herdados ou uma referência clara à magia-base. Exemplo confirmado na fonte: Proteção contra o Caos funciona como Proteção contra o Mal, com exceções descritas no texto.

Nenhuma alteração foi feita no banco nesta conferência. A tradução dos nomes e descrições do Mago está completa; a revisão de metadados técnicos herdados permanece como pendência específica, sem automatizar efeitos de magia.


## Correção transversal — parâmetros de talentos e CD de magias — 2026-12-09

### Defeitos encontrados
1. Os 11 fluxos individuais convertiam nomes de escolas para identificadores internos em inglês, mas comparavam esses identificadores com uma lista em português. O resultado era rejeitar escolhas válidas de Foco em Magia.
2. O fluxo individual do Mago não verificava `feat_parameter_matches` nem `feat_parameters`; assim, Foco em Magia Maior poderia ser escolhido para uma escola diferente daquela coberta por Foco em Magia.
3. A ficha salva recebia os IDs dos talentos no campo `sheet.talentos`, mas os parâmetros escolhidos estavam em `identidade.talentos_detalhados`. A visualização de talentos consultava apenas o primeiro campo e perdia o nome/descrição ou a escola escolhida.
4. O cálculo de CD das magias do Mago não somava Foco em Magia, Foco em Magia Maior nem o +1 racial do Gnomo para magias de Ilusão.
5. A validação de pré-requisitos na ficha podia olhar apenas a primeira ocorrência de um talento repetível, mesmo quando outra ocorrência possuía o parâmetro correto.

### Correções aplicadas
- Os identificadores das oito escolas foram padronizados na validação dos 11 scripts.
- O Mago agora verifica parâmetros fixos e correspondência de escola para pré-requisitos encadeados.
- A ficha salva combina `talentos_detalhados`, IDs gravados em `sheet.talentos` e talentos automáticos da classe. Isso preserva parâmetros e mantém talentos automáticos disponíveis para validação de pré-requisitos sem exibi-los como escolhas manuais.
- A visualização de talentos salvos mostra o parâmetro escolhido, como “Escolha: Ilusão”.
- Foco em Magia acrescenta +1 à CD na escola escolhida; Foco em Magia Maior acrescenta +1 adicional na mesma escola; Gnomo acrescenta +1 à CD de magias de Ilusão.
- A comparação de pré-requisitos agora aceita qualquer seleção anterior correspondente, inclusive quando o talento foi escolhido mais de uma vez para escolas diferentes.
- Corrigido o alias de Evocação para manter a correspondência entre o nome português e o identificador interno.

### Testes
- `tests/mage-feat-parameters.test.js`: oito escolas válidas, escola inválida e exigência de mesma escola para Foco em Magia Maior.
- `tests/dnd35-spell-school-parameters.test.js`: validação das oito escolas nos 11 fluxos individuais.
- `tests/ficha-spell-dc-bonuses.test.js`: parâmetros recuperados, Foco em Magia, Foco em Magia Maior, bônus racial do Gnomo e talentos repetíveis.
- A validação estática do commit `06ec8c7748bd816af7c9d742219ae6d25d2a3065` concluiu com **120 testes aprovados e 0 reprovados**.

### Estado atualizado do Mago
- Correções de identidade, familiar, PV do Sapo, idiomas, divindade opcional, idade, parâmetros de talentos e CD de magias implementadas.
- A publicação do GitHub Pages e os testes públicos/empacotamento ainda precisam concluir a execução atual.
- O teste funcional de navegador e banco — criar Mago, salvar, voltar ao Lobby, reabrir e conferir todos os dados — continua pendente. Não marcar o Mago como certificado até esse teste.


## Regras adicionais — disponibilidade de magias e sinergias de perícia — 2026-12-09

### Requisito de atributo para aprender magias
A regra geral do D&D 3.5 exige atributo de conjuração igual a 10 + círculo da magia para aprender, preparar ou conjurar. A ficha salva já aplicava esse limite ao calcular espaços disponíveis para as classes conjuradoras. O fluxo individual do Mago, porém, ainda oferecia truques mesmo com Inteligência abaixo de 10.

Correção:
- `availableWizardSpells()` agora filtra cada magia por `INT >= 10 + círculo`.
- INT 8: não aprende truques nem magias de 1º círculo.
- INT 10: pode aprender truques, mas não magias de 1º círculo.
- INT 11: pode aprender magias de 1º círculo e recebe as três escolhas iniciais.
- INT 14: recebe cinco escolhas iniciais de 1º círculo.
- Escolas proibidas continuam excluídas.

Teste: `tests/mage-spell-ability-gates.test.js`.

### Sinergias de perícia
A ficha salva não somava sinergias de perícia depois de 5 graduações. Isso deixava incompletos os totais durante a evolução do personagem.

Correção em `ficha.html`:
- Sinergias universais de +2 são somadas ao total quando a perícia de origem tem 5 ou mais graduações.
- Sinergias dependentes da situação são mostradas separadamente; não são somadas ao total sem saber o contexto da jogada.
- A ficha identifica a origem do bônus aplicado.
- Ofício mantém a condição de que o item avaliado seja relacionado à especialização.
- Para o Mago especialista, a perícia Identificar Magia exibe +2 ao lidar com magia/efeito da escola especializada e −5 ao lidar com magia/efeito de escola proibida.
- A criação de personagem é de 1º nível, cujo máximo de graduações é 4; portanto, não há sinergia de 5 graduações na criação inicial. A ficha salva passa a calcular quando o personagem atingir o requisito.

Teste: `tests/dnd35-skill-synergy.test.js`.

### Idiomas por raça
A matriz de idiomas do Mago foi ampliada nos testes para cobrir as sete raças básicas: Anão, Elfo, Gnomo, Halfling, Humano, Meio-Elfo e Meio-Orc. A consulta ao catálogo confirmou os identificadores usados no banco e o filtro de idioma secreto. Teste: `tests/mage-language-rules.test.js`.

### Validação automatizada atual
No commit `1f36fa9b717952d527b59ce47d202ede9ddfb542`:
- 136 testes aprovados.
- 0 testes reprovados.
- Validação de sintaxe JavaScript aprovada.
- Teste público das páginas e publicação do GitHub Pages ainda em execução na última consulta.
- APK Android ainda em execução; não é pré-requisito para validar o fluxo web.

### Pendências reais para certificar o Mago
1. Teste funcional no site: criar um Mago com raça e escola escolhidas, salvar, voltar ao Lobby, reabrir a ficha e conferir dados e cálculos.
2. Repetir com um Mago de outra raça e com outro Mago da mesma raça/classe para confirmar independência.
3. Conferir manualmente magias cujo registro técnico herda campos de outra magia; não preencher valores ausentes sem fonte.
4. Confirmar os valores persistidos de familiar, idioma, talentos com parâmetros, especialização e escolas proibidas.


### Atualização de publicação — 2026-12-09
Após o checkpoint acima:
- `Static validation`: sucesso, 136 testes aprovados, 0 reprovados.
- `Validate application JavaScript`: sucesso.
- `Public pages smoke test`: sucesso.
- GitHub Pages: publicação do commit `1f36fa9b717952d527b59ce47d202ede9ddfb542` concluída com sucesso.
- O commit `80a4e4028f370ec67a751bf75e164c1e953b1068` acrescentou apenas este checkpoint de auditoria; sua publicação estava na fila.
- Build Android não é necessário para o teste do fluxo web e continuava em execução.

**Atenção:** a publicação bem-sucedida confirma que os arquivos foram disponibilizados no Pages; não equivale a teste manual de criação/salvamento/reabertura de personagem. O Mago permanece aguardando validação funcional no navegador.


## Auditoria da criação ativa do Mago — checkpoint 2026-12-09

### Rota e arquivos ativos confirmados
- O trecho atual de `lobby.html` mapeia `class_key='wizard'` para `criacao-mago.html`.
- `criacao-mago.html` carrega `race-rules.js`, `character-creation-rules.js` e `mage-creation-v2.js`.
- Portanto, esta rodada audita a criação individual ativa do Mago. Não usa `ficha.html` como substituto do fluxo de criação.
- Arquivos consultados nesta rodada: `lobby.html`, `criacao-mago.html`, `mage-creation-v2.js`, `character-creation-rules.js`, `race-rules.js` e os testes de Mago existentes.

### Regras confirmadas nesta leitura
- O banco retorna 7 raças básicas e o registro de classe Mago com 2 pontos de perícia por nível e perícias de classe: Concentração, Ofício, Conhecimento (qualquer), Profissão, Identificar Magia e Decifrar Escrita.
- A compra de atributos usa 25 pontos, valores-base de 8 a 18 e aplica ajustes raciais/etários depois da compra.
- Para Mago de 1º nível, os pontos de perícia são `max(1, 2 + modificador de INT) × 4`, acrescidos dos 4 pontos humanos quando aplicável. O limite é 4 graduações em perícia de classe e 2 em perícia cross-class.
- Os talentos disponíveis no 1º nível são 1, ou 2 para Humano; Escrever Pergaminho é concedido automaticamente pela classe.
- A criação oferece os dez familiares padrão do SRD. Os benefícios numéricos de cada um estão mapeados; Prontidão, vínculo empático, compartilhar magias e evasão aprimorada são descritos no detalhe do familiar.
- O catálogo consultado tem 378 magias de Mago verificadas; 378/378 têm nome PT-BR, descrição PT-BR, círculo e escola preenchidos.
- Os gates de Inteligência para círculos 0 e 1, o número de magias iniciais de 1º círculo, as escolas proibidas, os idiomas e os parâmetros de talentos têm testes existentes.

### Defeitos/lacunas comprovados no fluxo de criação

1. **Corvo — idioma sobrenatural sem escolha/persistência.**
   - O cartão do Corvo informa que ele pode falar um idioma escolhido pelo mestre.
   - Não há campo de escolha para esse idioma; `wizardFichaIdentity()` persiste o familiar e as condições, mas nenhum idioma do Corvo.
   - O SRD confirma a capacidade especial do Corvo. Ela precisa ser registrada como escolha independente dos idiomas do personagem.
   - Fonte: https://www.d20srd.org/srd/classes/sorcererWizard.htm

2. **CD na prévia da criação não reflete bônus específicos.**
   - `render()` e `renderReview()` exibem uma CD única de 1º círculo calculada como `11 + modificador de INT`.
   - A prévia não distingue a escola da magia nem soma Foco em Magia, Foco em Magia Maior e o +1 racial do Gnomo para Ilusão.
   - A correção anterior do cálculo na ficha de consulta não corrige automaticamente esta prévia de criação. O valor deve ser apresentado por magia/escola, sem somar bônus de uma escola a outra.
   - Evidência: trechos `CD das magias de 1º círculo` em `mage-creation-v2.js` (prévia de atributos e `renderReview()`); `wizardSpecializationBenefits()` não calcula CD.

3. **Metadados herdados de magias não chegam integralmente ao verso do card.**
   - A consulta da criação carrega `descricao_pt`, mas não carrega `dados_tecnicos.source_field_values`.
   - A função `spellDescriptionParts()` só extrai os campos que já estão escritos na descrição em português.
   - Exemplo verificado no banco: Proteção contra o Caos contém escola, nível e texto que remete a Proteção contra o Mal; seus campos técnicos de origem trazem apenas Level. Alcance, alvo, duração, componentes e demais dados herdados não aparecem no card.
   - A pendência é identificar a magia-base e apresentar referência/valores herdados com rastreabilidade; não preencher campos por suposição.
   - Fonte SRD: https://www.d20srd.org/srd/spells/protectionFromEvil.htm

4. **Bônus raciais condicionais ainda não estão integrados aos totais contextuais da criação.**
   - `skillBreakdown()` usa apenas `DND35RaceRules.skill(race, skill.nome)`, que retorna bônus fixos; não recebe contexto da perícia.
   - O registro do Anão possui +2 em Procurar para notar construção incomum de pedra, +2 em Avaliação e Ofício quando relacionados a pedra/metal, e estabilidade contra encontrão/rasteira. Esses bônus condicionais aparecem como texto racial, mas não há seleção/contexto para aplicá-los nos totais da prévia.
   - `racialSaveBonus()` chama `DND35RaceRules.save(race, kind, '')`; portanto, bônus condicionais contra veneno, magia, encantamento, ilusão e medo não podem ser refletidos como bônus situacionais no resultado genérico. O bônus universal do Halfling é aplicado.
   - Registrar como lacuna de integração contextual do motor racial, a ser corrigida sem somar bônus situacionais indiscriminadamente.

### Falso positivo descartado
- A hipótese anterior de que os familiares padrão exigiriam uma validação de compatibilidade de tendência foi descartada. A regra de alinhamento compatível pertence à seleção de familiares aprimorados; não deve ser imposta às dez opções padrão atuais. Não implementar esse bloqueio.

### Testes necessários para fechar os achados
- Corvo: selecionar idioma permitido, avançar, salvar e confirmar a escolha na identidade da ficha; outros familiares não devem exibir esse campo.
- CD: testar Mago Humano e Gnomo, com e sem Foco em Magia/Foco em Magia Maior; conferir magias da escola escolhida, outra escola e Ilusão.
- Metadados: revisar cada magia que herda dados de outra; garantir que o verso indique a fonte-base ou exiba metadados traduzidos verificados.
- Raças: testar os bônus fixos e situacionais de cada uma das sete raças sem contaminar os totais genéricos com bônus condicionais.

### Estado após esta rodada
- Auditoria de leitura da criação ativa: executada.
- Defeitos de criação confirmados: 3 lacunas específicas do Mago e 1 lacuna transversal de integração racial contextual.
- Correções de produção: nenhuma nesta rodada, conforme a regra do registro de auditoria de separar identificação de defeitos da etapa de correção.
- Mago: ainda não certificado. Próxima etapa: corrigir pontualmente os achados de criação, adicionar testes de regressão e só então executar a validação funcional no navegador.

## Correção da criação ativa do Mago — lote 01 (2026-12-10)

### Alterações aplicadas na main

1. **Idioma do Corvo**
   - A etapa de características do Mago agora apresenta uma escolha independente de idioma quando o familiar é o Corvo.
   - A escolha é validada pelo catálogo de idiomas, salva no rascunho e em identidade.familiar_idioma, e reaparece na revisão.
   - Não consome nem altera os idiomas conhecidos pelo personagem.
   - O campo é exigido somente quando o familiar selecionado é o Corvo.

2. **CD individual por magia**
   - A criação agora calcula 10 + círculo + modificador de Inteligência.
   - Soma Foco em Magia apenas para a escola correspondente; Foco em Magia Maior só soma quando Foco em Magia da mesma escola também está selecionado.
   - Soma o +1 racial do Gnomo exclusivamente para magias de Ilusão.
   - A CD final aparece na magia que exige teste de resistência. O valor genérico da prévia foi renomeado para CD base, evitando apresentá-lo como CD final universal.

3. **Metadados técnicos herdados**
   - A criação mantém o catálogo de escolhas do Mago separado de um catálogo de referência técnica com as magias SRD.
   - Quando a descrição PT-BR indica que uma magia funciona como outra, o resolvedor procura a magia-base, herda seus campos técnicos traduzidos, preserva os campos específicos da magia derivada e informa a origem dos dados.
   - O catálogo adicional é usado apenas como referência técnica; não libera magias de outras classes para seleção do Mago.
   - A resolução automática cobre relações identificadas no padrão textual “funciona como”; a revisão individual de todas as magias derivadas ainda é necessária.

4. **Bônus raciais condicionais**
   - A criação apresenta condições de perícia, resistência, combate, CA e características especiais sem somá-las aos valores permanentes.
   - Foram incluídos, entre outros: bônus do Anão em Procurar/Avaliação/Ofício, estabilidade, ataques contra orcs e goblinoides, defesa contra gigantes, stonecunning e deslocamento em armadura/carga; bônus do Gnomo em Esconder-se próximo à vegetação, ataques contra kobolds/goblinoides, defesa contra gigantes e comunicação com mamíferos escavadores; ataques do Halfling com armas arremessadas/fundas; e detecção élfica de portas secretas.
   - Bônus condicionais de resistência continuam apresentados com a condição específica; o bônus contra veneno é identificado como Fortitude.
   - Os cálculos contextuais existentes em race-rules.js não são convertidos em bônus universais.

5. **Familiares**
   - O identificador da Víbora miúda foi alinhado para snake_small_viper, compatível com o identificador usado na ficha salva.
   - Foram acrescentados testes dos dez familiares padrão, incluindo benefícios próprios, condições de distância e restrições de iluminação para Falcão e Coruja.
   - Não foi introduzida restrição de tendência para familiares padrão.

### Arquivos alterados
- mage-creation-v2.js
- race-rules.js
- criacao-mago.html (cache dos scripts atualizado para mage-corrections-02 e race-rules.js?v=7)
- tests/mage-creation-corrections.test.js
- tests/independent-character-drafts.test.js

### Validação automatizada
- Pipeline de validação estática concluído com sucesso.
- Verificação de sintaxe da criação do Mago concluída com sucesso.
- 149 testes aprovados, 0 falhas no pipeline concluído para o commit 73bd9781ceb4e529178d5796aee4c1c4c35b71c7.
- O teste público de páginas foi executado em commit anterior do mesmo lote; o deploy/cache final ainda está sendo confirmado após a atualização de versão dos scripts.
- Nenhuma escrita foi feita no banco de dados nesta correção.

### Limites e próximas verificações
- O Mago ainda não está certificado funcionalmente. Falta executar no navegador o fluxo completo, da seleção de raça até salvar, sair e reabrir a ficha.
- A exibição e edição de familiar_idioma na consulta da ficha após salvar ainda precisa ser verificada; nesta rodada o campo foi integrado ao fluxo ativo de criação e à identidade persistida.
- É necessário revisar os casos derivados do catálogo de magias individualmente para detectar formas de referência que não usem “funciona como”.
- A auditoria completa de todas as etapas do Mago continua aberta; este lote corrige as lacunas confirmadas e os defeitos adicionais encontrados na revisão dos familiares e das condições raciais.

## Auditoria transversal dos 110 talentos D&D 3.5 — checkpoint 2026-12-10

### Escopo e método
Leitura dos 110 registros de `public.srd_feats` (nome e descrição PT-BR, requisitos, parâmetros e `mechanics`), conferência dos cálculos da criação ativa do Mago em `mage-creation-v2.js`, da ficha em `ficha.html` e dos resolvedores SQL relacionados a talentos. Esta etapa é auditoria de leitura: não altera os 110 registros nem muda o comportamento da produção.

### Retrato do catálogo
- Total: **110 talentos**.
- `engine_status=ready`: 27.
- `engine_status=implemented`: 1.
- `engine_status=needs_review`: 82.
- Com efeitos estruturados em `mechanics.resolution.effects`: 33.
- Sem efeitos estruturados: 77.
- Entre os 33 com efeitos, 8 usam `stat_template` ou `kind=extra_attack`, em vez de um campo `stat` simples. Esses casos exigem resolvedor com parâmetro/estrutura de ataques; não devem ser tratados como bônus numérico comum.
- Os estados `ready` e `implemented` são metadados do catálogo; não provam, isoladamente, que cada tela ou cálculo consome o efeito.

### O que o código realmente aplica hoje

1. **Testes de resistência — aplicado no resolvedor de resistência da campanha.**  
   `priv.srd_feat_saving_throw_modifier` lê talentos `ready/implemented`, efeitos passivos e os atributos `fortitude`, `reflex` e `will`. `priv.srd_saving_throw_bonus` chama esse resolvedor. Os três talentos estruturados são Fortitude Maior, Reflexos Rápidos e Vontade de Ferro.

2. **Resistência à magia — aplicado no resolvedor de resistência à magia.**  
   `priv.srd_spell_penetration_feat_bonus` soma Penetração Mágica e Penetração de Magia Maior, quando presentes na ficha e marcadas `ready/implemented`.

3. **Iniciativa — aplicado, mas com filtro mais restrito.**  
   `priv.srd_passive_feat_modifier` procura somente talentos com `engine_status='implemented'`. O único registro nesse estado é Iniciativa Aprimorada (+4). A função é chamada nos fluxos de iniciativa do Mestre e do jogador.

4. **Pontos de vida — aplicação específica por gatilho.**  
   O trigger `srd_apply_toughness_hp_delta` acrescenta +3 PV máximos por ocorrência de Tenacidade e ajusta PV atuais sem ultrapassar o novo máximo. É uma implementação especial por ID, não o consumo genérico do campo `mechanics`.

5. **CD de magias — aplicação específica na ficha.**  
   `dnd35SpellDcBonuses` soma Foco em Magia (+1 na escola selecionada), Foco em Magia Maior (+1 adicional na mesma escola, se também houver Foco em Magia) e o bônus racial do Gnomo para Ilusão. A criação do Mago também possui cálculo próprio por magia/escola.

6. **Ataques — cobertura parcial e específica.**  
   O resolvedor de ataque contém tratamentos próprios para Acuidade com Arma, Ataque Poderoso, proficiências e Foco em Arma/Foco em Arma Maior. Não foi comprovado, nesta leitura, que todos os efeitos estruturados de ataque/dano do catálogo sejam consumidos: em especial, não marcar como concluídos Tiro à Queima-Roupa, Especialização em Arma/Maior, Tiro Rápido ou os talentos de combate com duas armas sem testes e confirmação do caminho exato.

7. **Perícias — lacuna confirmada na exibição dos totais.**  
   `dnd35RenderSkills` calcula graduação + atributo + bônus de classe + raça + tamanho + familiar + sinergia, menos penalidade de armadura. Não soma os efeitos de talentos do catálogo. Na criação individual do Mago, `skillBreakdown` inclui um tratamento específico de Prontidão/familiar, mas não um aplicador geral para os bônus de perícia dos demais talentos. Portanto, os bônus estruturados de Acrobático, Afinidade com Animais, Ágil, Aptidão Mágica, Atlético, Autossuficiente, Dedos Ágeis, Diligente, Enganador, Furtivo, Investigador, Mãos Leves, Negociador, Persuasivo e Foco em Perícia precisam ser integrados ao cálculo da ficha. Prontidão já tem tratamento específico, mas precisa de teste para evitar duplicidade com familiar.

8. **CA e modificadores condicionais — não são bônus permanentes.**  
   Esquiva, Mobilidade, Defesa com Duas Armas, Bater com Escudo Aprimorado e outros efeitos dependem de alvo, movimento, arma empunhada ou ação. Devem aparecer como modificadores situacionais identificados; não podem ser somados à CA base o tempo todo.

### Matriz funcional dos 110 talentos

A classificação abaixo distingue o que deve alterar um número da ficha do que representa permissão, ação ou efeito circunstancial. Efeitos condicionais só entram no cálculo quando o contexto da jogada confirma a condição.

**A. Bônus passivos ou parâmetros que devem alimentar cálculos da ficha**
- Perícias: Acrobático; Afinidade com Animais; Ágil; Aptidão Mágica; Atlético; Autossuficiente; Dedos Ágeis; Diligente; Enganador; Furtivo; Investigador; Mãos Leves; Negociador; Persuasivo; Prontidão; Foco em Perícia.
- Resistências: Fortitude Maior; Reflexos Rápidos; Vontade de Ferro.
- Iniciativa e PV: Iniciativa Aprimorada; Tenacidade.
- Magia: Foco em Magia; Foco em Magia Maior; Penetração Mágica; Penetração de Magia Maior.
- Ataque/dano com arma escolhida: Foco em Arma; Foco em Arma Maior; Especialização em Arma; Especialização em Arma Maior.
- Ataque à distância com condição de alcance: Tiro à Queima-Roupa.
- Ataque à distância sem penalidade específica: Tiro Preciso.
- Combate com duas armas: Combater com Duas Armas (redução das penalidades); Combater com Duas Armas Aprimorado e Maior (ataques adicionais); Tiro Rápido (ataque adicional e penalidade na sequência). São cálculos de sequência/ataque, não bônus fixos de ficha.

**B. Modificadores numéricos condicionais ou dependentes de escolha**
- Acuidade com Arma: usa DES em vez de FOR somente com arma elegível.
- Agarrar Aprimorado: +4 em testes de agarrar e não provocar ataque de oportunidade ao iniciar a manobra.
- Aprimorar Invocação: +4 de aprimoramento em FOR e CON das criaturas invocadas; efeito pertence às criaturas, não aos atributos do conjurador.
- Arqueria Montada: reduz penalidades de ataque à distância conforme movimento da montaria.
- Ataque Poderoso: troca escolhida entre penalidade de ataque e bônus de dano corpo a corpo.
- Atropelar Aprimorado: +4 no teste da manobra e impede que o alvo escolha evitar.
- Bater com Escudo Aprimorado: mantém o bônus de escudo na CA ao atacar com escudo.
- Defesa com Duas Armas: +1 de escudo na CA, com condição de empunhadura e bônus adicional ao lutar defensivamente.
- Derrubar Aprimorado, Desarmar Aprimorado, Despedaçar Aprimorado e Encontrão Aprimorado: bônus +4 nas manobras correspondentes e regras para evitar ataques de oportunidade.
- Especialização em Combate: troca escolhida entre ataque e CA.
- Esquiva: +1 de esquiva contra o oponente escolhido.
- Mobilidade: +4 de esquiva contra ataques de oportunidade provocados pelo movimento.
- Resistência: +4 somente nos testes e situações enumerados na descrição, não em todos os testes de CON/Fortitude.
- Tiro Longo: altera incremento de distância conforme tipo de arma.
- Sucesso Decisivo Aprimorado: dobra a margem de ameaça somente para a arma escolhida.
- Tiro Preciso Aprimorado: ignora benefícios de cobertura/ocultação parciais conforme a regra.
- Disparo Múltiplo: modifica quantidade de projéteis, ataque e dano da ação específica.
- Investida Montada Poderosa: multiplica dano apenas em investida montada.
- Corrida e Rastrear: alteram deslocamento/testes em situações próprias.
- Punho Atordoante: efeito de condição após ataque e resistência do alvo; não altera atributo permanente.
- Expulsão Adicional e Expulsão Aprimorada: alteram usos/nível efetivo da capacidade de expulsar/repreender.
- Duro de Matar: muda o comportamento de estabilização quando PV ficam entre –1 e –9.
- Combater às Cegas e Desviar Flechas: regras defensivas acionadas por ataques/ocultação, não bônus contínuos de CA.
- Combate Montado: reação para negar acerto na montaria mediante teste.
- Familiar Aprimorado: muda a opção de familiar e exige validação dos requisitos próprios da escolha.
- Proficiência com Arma Marcial, Usar Arma Exótica, Usar Armas Simples, Usar Escudos, Usar Escudo de Corpo e Proficiências com Armaduras: alteram permissões e penalidades de uso de equipamento, não o bônus de ataque/CA por si só.
- Recarga Rápida e Saque Rápido: alteram o tempo de ações de equipamento.
- Reflexos de Combate: altera a quantidade/disponibilidade de ataques de oportunidade.

**C. Efeitos sobre magias, grimório ou criação de itens — registrar como capacidade, sem automatizar a decisão narrativa**
- Acelerar Magia; Ampliar Magia; Aumentar Magia; Elevar Magia; Estender Magia; Magia sem Gestos; Magia Silenciosa; Maximizar Magia; Potencializar Magia: modificam uma magia escolhida e/ou o espaço de magia. Não devem alterar todos os feitiços permanentemente nem preparar magias automaticamente.
- Contramágica Aprimorada; Dispensar Materiais; Magia Natural: concedem permissões específicas ao conjurar.
- Maestria em Magia: exige registrar as magias escolhidas e permitir prepará-las sem consultar o grimório; não deve criar uma preparação automática.
- Escrever Pergaminho; Criar Armas e Armaduras Mágicas; Criar Bastão; Criar Cajado; Criar Item Maravilhoso; Criar Poção; Criar Varinha; Forjar Anel: concedem capacidades de fabricação; custos, tempo e execução dependem da campanha e do Mestre.
- Liderança: gera companheiros/seguidores e exige decisão de campanha; não é um modificador numérico automático do personagem.

**D. Ações, manobras e opções de combate — manter descrição e escolha manual**
- Agarrar Flechas; Ataque Desarmado Aprimorado; Ataque em Movimento; Ataque em Movimento Montado; Ataque Giratório; Atropelar Montado; Fintar Aprimorado; Tiro em Movimento; Trespassar; Trespassar Maior; Reflexos de Combate; Punho Atordoante; Disparo Múltiplo; Tiro Rápido; Combater com Duas Armas Aprimorado; Combater com Duas Armas Maior.
- Esses talentos podem habilitar opções, alterar uma manobra ou sequência de ataques. A ficha deve preservar a regra e a escolha, mas não deve executar ações do jogador nem decidir resultados de combate.

### Lacunas e correções que a auditoria recomenda

1. Criar um leitor central de efeitos passivos de talentos, orientado por `mechanics.resolution.effects`, que resolva bônus por estatística, parâmetro e tipo de bônus sem duplicar efeitos já tratados em código específico.
2. Integrar esse leitor aos totais de perícias da ficha e da criação do Mago; atualmente os bônus estruturados de perícia não entram no total geral.
3. Unificar o tratamento de bônus de resistência, iniciativa, PV, CD de magia e penetração mágica para que a mesma escolha produza o mesmo resultado em criação, ficha, evolução e mesa.
4. Revisar IDs e parâmetros usados nos resolvedores de ataque: há caminhos específicos/históricos e não se deve presumir que o ID de catálogo e o ID legado sejam intercambiáveis.
5. Implementar efeitos condicionais apenas quando a ficha/mesa tiver o dado contextual necessário; se não houver contexto, exibir o bônus como condicional e não somá-lo ao total permanente.
6. Classificar os 77 talentos sem efeitos estruturados, distinguindo metamagia/capacidades de ações e os modificadores que realmente podem alterar cálculos.
7. Revisar os 8 efeitos sem `stat` direto (modelos parametrizados e ataques adicionais), com resolvedores próprios; não convertê-los artificialmente em modificadores estáticos.

### Próxima ordem de trabalho
- Primeiro: corrigir o cálculo de perícias e consolidar bônus passivos numéricos, com testes de não duplicidade.
- Segundo: revisar ataque/dano, CA, manobras e efeitos parametrizados.
- Terceiro: tratar talentos metamágicos e capacidades como registros e opções manuais, sem criar automação narrativa.
- Quarto: executar testes funcionais com fichas reais e validar criação, salvamento, consulta e rolagens.
- Esta auditoria não certifica o Mago nem afirma que todos os talentos estão implementados. Nenhuma alteração de banco ou de lógica de produção foi feita nesta etapa.


## Implementação dos bônus passivos de perícia — lote 01 (2026-12-10)

### Alterações aplicadas na main
- As consultas do catálogo de talentos na criação do Mago e na ficha agora carregam também o campo `mechanics`.
- Foi adicionado um resolvedor de bônus passivos de perícia que lê `mechanics.activation` e `mechanics.resolution.effects`, aceita efeitos `ready/implemented`, reconhece perícias por ID ou nome PT-BR e resolve parâmetros como `Foco em Perícia`.
- O cálculo da ficha passou a somar esses bônus ao total da perícia, mostrando a parcela de talentos separadamente. A integração inclui especializações de Ofício e Profissão.
- A criação do Mago usa o mesmo critério e persiste a parcela em `bonus_talentos` no detalhamento das perícias.
- Efeitos condicionais não são somados sem contexto. Prontidão permanece no tratamento próprio já existente para não duplicar o +2 concedido pelo familiar a até 1,5 m.
- Não foram alterados os dados dos 110 talentos nem as regras de rolagem livre/manual.

### Testes e publicação
- Adicionados testes para bônus direto (Acrobático), bônus parametrizado (Foco em Perícia) e não duplicidade de Prontidão com familiar.
- Pipeline estático: **162 testes aprovados, 0 falhas**.
- Validação estática: 25 blocos JavaScript em 16 páginas ativas; contrato de clique dos dados manuais aprovado.
- Build do GitHub Pages aprovado; publicação final ainda em andamento no momento deste checkpoint.

### Próximo lote
- Conferir e consolidar os modificadores de ataque/dano por arma escolhida e os efeitos condicionais de combate, sem executar ações nem decidir resultados narrativos.
- Em seguida revisar CA/manobras, capacidades/metamagia e fechar a matriz de cobertura dos 110 talentos.


## Modificadores de talentos por arma — lote 02 (2026-12-10)

### Alterações aplicadas na main
- A ficha consulta os efeitos estruturados parametrizados `weapon_attack:{parameter}` e `weapon_damage:{parameter}`.
- Para cada arma registrada na tabela de ataques, a ficha compara o nome com a arma escolhida no talento e exibe separadamente os bônus correspondentes de ataque e dano.
- O valor manual informado pelo jogador nos campos de ataque e dano não é sobrescrito; os bônus de talento aparecem como parcela separada para aplicação na rolagem livre.
- Foram adicionadas notas situacionais para Tiro à Queima-Roupa (+1 ataque e dano à distância até 9 m) e Tiro Preciso (anula a penalidade de –4 contra oponente engajado em combate corpo a corpo). As notas não são somadas a valores permanentes.
- Nenhuma ação de combate é executada automaticamente.

### Validação
- Teste específico cobre Foco em Arma (+1 no ataque) e Especialização em Arma (+2 no dano), confirmando que só afetam a arma escolhida.
- Pipeline estático: **163 testes aprovados, 0 falhas**.
- Validação estática: 25 blocos JavaScript em 16 páginas ativas; contrato de dados manuais aprovado.
- A publicação do GitHub Pages referente a este lote ainda está em andamento no momento do checkpoint.


## Aplicação de bônus passivos e opções de combate — lote 03 (2026-12-10/11)

### Nova leitura do catálogo
Consulta direta a `public.srd_feats` confirmou:
- **110 talentos** no catálogo.
- **33** com efeitos estruturados em `mechanics.resolution.effects`; **77** ainda sem efeitos estruturados.
- Estado do motor: **27 ready**, **1 implemented** e **82 needs_review**.
- Os efeitos estruturados não são todos modificadores permanentes: há efeitos condicionais e registros `extra_attack` que precisam de tratamento específico.

### Aplicações integradas à ficha ativa
- **Iniciativa Aprimorada:** +4 no total de iniciativa.
- **Fortitude Maior, Reflexos Rápidos e Vontade de Ferro:** +2 no respectivo teste de resistência.
- **Tenacidade:** +3 PV por ocorrência; o gatilho SQL `srd_apply_toughness_hp_delta` já persiste o ajuste em PV máximo e atual. A ficha inclui o bônus na prévia de criação, mas não o soma novamente aos valores já persistidos.
- **Penetração Mágica e Penetração de Magia Maior:** +2 cada nos testes para superar resistência à magia; os bônus não tipados se acumulam.
- **Agarrar Aprimorado:** +4 no valor de agarrar, além da anotação de que iniciar a manobra não provoca ataque de oportunidade.
- **Perícias:** o resolvedor agora reconhece tanto o identificador SRD (ex.: `srd35_skill_jump`) quanto a perícia correspondente em PT-BR. Isso corrige a associação de bônus estruturados cujo campo `stat` ainda usa o ID original em inglês.
- **Combate condicional:** a ficha apresenta orientações específicas para Combater com Duas Armas, ataques adicionais, Tiro Rápido, Tiro Preciso, Acuidade com Arma, Esquiva, Mobilidade, Especialização em Combate, Ataque Poderoso, Derrubar Aprimorado, Desarmar Aprimorado, Encontrão Aprimorado, Trespassar, Ataque em Movimento, Tiro em Movimento, Ataque Giratório, Combate Montado, Punho Atordoante, Ataque Desarmado Aprimorado e Reflexos de Combate.
- Os efeitos dependentes de distância, alvo, arma secundária, sequência de ataque ou escolha do jogador são apresentados como condicionais; não entram nos totais permanentes e não executam ações.

### Limites preservados
- Não houve alteração de schema ou gravação de novos dados no Supabase.
- Não foram automatizados ataques, manobras, escolhas de penalidade, alvos, recursos diários ou resultados narrativos.
- A ficha mantém os campos manuais de ataque/dano. Os bônus de arma são informativos e separados dos valores digitados.
- Talentos sem efeitos estruturados e os 82 registros em `needs_review` não foram tratados como se estivessem mecanicamente validados. Ainda exigem revisão individual contra o SRD e classificação por efeito.

### Validação
- **166 testes aprovados, 0 falhas** no pipeline estático.
- Validação estática: 25 blocos JavaScript em 16 páginas ativas; contrato dos dados manuais aprovado.
- A verificação de sintaxe dos scripts da aplicação passou.
- A publicação GitHub Pages do commit mais recente ainda deve ser confirmada separadamente após o término do deploy.

### Próxima etapa
- Completar a matriz dos 110 talentos: revisar os 77 sem efeitos estruturados e os 82 `needs_review`, identificar requisitos/efeitos ausentes, conferir CA e demais modificadores condicionais e separar capacidades narrativas/metamágicas de cálculos que a ficha pode aplicar.
- Depois, testar a ficha ativa com personagens que possuam esses talentos e confirmar os valores após salvar, reabrir e editar.



## Validação do fluxo ativo de criação do Mago — checkpoint (2026-12-12)

### Rota de criação conferida
O botão do grimório na mesa direciona a classe Mago para `criacao-mago.html`, que carrega `mage-creation-v2.js`. Esta é a rota usada no teste de criação. Ela é distinta do fluxo genérico de criação embutido em `ficha.html`; a auditoria desta etapa passou a considerar a rota efetivamente aberta pela mesa.

### Ficha real examinada
A ficha Mago de 1º nível, raça Anão, foi comparada aos valores gravados no Supabase:
- **Atributos:** valores finais FOR 13, DES 13, CON 14, INT 13, SAB 12, CAR 8; ajustes raciais +2 CON e −2 CAR. A distribuição-base corresponde aos 25 pontos de compra.
- **PV:** 6, correspondentes ao d4 máximo (4) + modificador de CON +2.
- **Perícias:** 12 pontos disponíveis e 12 gastos, conforme (2 + modificador de INT +1) × 4. A lista persistida contém as graduações e os totais detalhados.
- **Familiar:** Morcego +3 em Ouvir; a proximidade de 1,5 m ativa Prontidão (+2 em Ouvir e Observar). Os totais salvos são Ouvir +6 e Observar +3.
- **Idiomas:** Comum e Anão automáticos; Goblin adicional, compatível com o modificador +1 de INT.
- **Talentos:** Ataque Poderoso foi aceito com FOR 13; Escrever Pergaminho foi adicionado automaticamente como característica de classe.
- **Grimório:** 19 truques permitidos e 4 magias de 1º círculo, compatíveis com INT 13. A lista de preparadas permanece vazia, como definido para o fluxo durante a campanha.
- **Riqueza:** 3d4 × 10 po; resultados 4, 1 e 4 = 90 po.
- **Benefícios raciais condicionais:** o resumo de criação apresenta separadamente as condições do Anão, sem somá-las como bônus permanentes. A ficha de consulta também tem o painel de condições raciais.

### Defeitos encontrados e correções aplicadas
- **Idade inicial:** a ficha real registra 40 anos, categoria Adulto. O fluxo estava usando apenas o início da faixa etária racial. O D&D 3.5 exige idade mínima de raça + classe: para Anão Mago, 40 + mínimo de 7d6 = 47 anos. Fonte de referência: https://www.d20srd.org/srd/description.htm#age. Corrigido em `mage-creation-v2.js`: a faixa Adulto agora começa no mínimo de idade inicial específico do Mago para cada raça; para Anão, 47 anos. O endereço do script na página de criação foi atualizado para invalidar o cache.
- **Perícias ao reabrir a ficha:** a criação do Mago grava `pericias` no formato detalhado `{versao, pontos_gastos, pontos_disponiveis, lista[]}`, enquanto a ficha genérica de consulta esperava um mapa simples de ID → graduações. Isso podia fazer a ficha reaberta exibir graduações zeradas mesmo com os dados detalhados salvos. Corrigido em `ficha.html`: o carregamento converte o formato detalhado para o mapa usado pela consulta e restaura especializações de Ofício/Profissão.
- **Identidade física:** sexo, altura e peso não são solicitados pela rota ativa `criacao-mago.html`; portanto, a ausência desses campos no JSON dessa criação não é uma falha de persistência deste fluxo.

### Testes e publicação
- Adicionados testes de regressão para recuperar as graduações e especializações do registro detalhado do Mago.
- Adicionado teste para a idade mínima de início por raça/classe (Anão Mago 47; Humano Mago 17; Elfo Mago 120).
- **Suíte estática: 171 testes aprovados, 0 falhas.**
- Verificação de sintaxe JavaScript: aprovada.
- Build do GitHub Pages: aprovado. O job de deploy da versão mais recente ainda estava em execução no momento deste checkpoint.
- Ainda é necessário abrir a ficha criada na mesa e verificar visualmente as graduações, os talentos e o grimório já carregados, além de continuar a auditoria individual de todos os 110 talentos.

### Conclusão
A criação do Mago foi conferida em dados reais e as divergências de idade mínima e formato das perícias foram corrigidas no código. **A validação integral ainda não terminou**: falta confirmar a suíte completa, o deploy mais recente e a consulta real da ficha reaberta. A auditoria dos 110 talentos também permanece em andamento.

## Retomada da validação do Mago — talentos e persistência (2026-12-12)

### Rota ativa preservada
- A rota de criação do Mago continua sendo `criacao-mago.html` → `mage-creation-v2.js`. A ficha genérica `ficha.html` é a tela de consulta/edição depois da criação, não substitui o fluxo ativo.
- A lista de talentos na criação ativa do Mago já apresenta o catálogo completo; não filtra as opções pela categoria SRD (`General`, `Item Creation`, `Metamagic`, `Special`). A elegibilidade depende dos pré-requisitos.
- Uma correção separada foi feita em `ficha.html` e nas rotinas genéricas do banco para não confundir categoria de catálogo com elegibilidade de talento. Essa alteração genérica não foi contada como correção exclusiva da rota ativa do Mago.

### Revalidação dos talentos do Mago
- `confirmTalents()` continua validando a quantidade de escolhas e executando `selectedFeatEligibilityErrors()` antes de avançar.
- Foram incluídos testes de regressão que executam a função real de confirmação:
  - Acrobático, sem pré-requisitos, com um espaço de talento: avança para a etapa de características do Mago.
  - Ataque Poderoso com FOR 10: não avança e mostra a exigência de FOR 13.
- O salvamento final agora executa novamente `selectedFeatEligibilityErrors()`, para impedir que um talento cujo requisito deixou de ser atendido seja gravado depois de alterações posteriores na ficha.
- A referência de cache em `criacao-mago.html` foi atualizada para `mage-creation-v2.js?v=20261212-feat-final-validation-02`.

### Talentos: integração constatada
- A consulta da ficha usa `dnd35PassiveFeatSkillBonus`, `dnd35PassiveFeatStatBonus`, `dnd35WeaponFeatBonuses`, `dnd35SpellDcBonuses` e as notas condicionais de combate. Esses resolvedores estão conectados à apresentação de perícias, PV, resistências, iniciativa, penetração mágica, CD de magias e linhas de ataque.
- A criação ativa do Mago também soma os efeitos passivos estruturados de perícia na etapa de treino; Prontidão permanece tratada separadamente para evitar duplicação com o benefício condicional de familiar.
- O catálogo atual tem 27 talentos com efeitos passivos estruturados em estado `ready`, 1 efeito passivo `implemented`, 5 registros passivos condicionais ainda em `needs_review` e 77 registros sem efeitos estruturados. Isso não significa que os 77 sejam todos bônus numéricos ausentes: incluem talentos de ação, manobra, permissão, criação de itens, metamagia e capacidades condicionais. Eles precisam ser classificados individualmente antes de liberar cálculo automático.
- A ficha mantém ações, ataques adicionais, escolha de alvos, penalidades e decisões de combate sob controle do jogador/Mestre; a integração não executa ações automaticamente.

### Validação automatizada desta rodada
- Pipeline estático no commit `eb089290e1aac19b0d3512216fc61011a02746cd`: **179 testes aprovados, 0 falhas**.
- A sintaxe da página e do script ativo do Mago passou.
- A publicação GitHub Pages deste commit ainda precisa ser confirmada separadamente.
- A simulação automatizada da função de confirmação não substitui o teste manual no navegador, logado: escolher um talento sem pré-requisito, avançar à etapa seguinte, concluir e conferir o registro na ficha reaberta.

### Estado
- A validação do Mago permanece **aberta**.
- Próximas verificações: confirmar o deploy, repetir no navegador o avanço de etapa relatado pelo usuário, concluir uma ficha de teste e conferir a persistência/consulta de talentos e bônus; continuar a classificação individual dos 77 registros sem efeitos estruturados e dos cinco talentos condicionais.

## Retomada da auditoria do Mago — Maestria em Magia e talentos (2026-12-12)

### Maestria em Magia integrada à criação
- Catálogo: `srd35_feat_spell_mastery` agora permite múltiplas escolhas do talento (`requisitos.repeatable=true`), conforme a regra “cada vez que escolher este talento”.
- A etapa do grimório, depois da seleção de talentos e das características de classe, apresenta uma lista própria para cada ocorrência do talento.
- Para cada ocorrência, exige exatamente uma quantidade de magias igual ao modificador de Inteligência. As opções são limitadas a truques automáticos e magias de 1º círculo efetivamente selecionadas para o grimório.
- Não permite repetir a mesma magia dentro de uma ocorrência, nem selecionar uma magia que não esteja no grimório. Ao remover do grimório uma magia que estava dominada, a referência obsoleta é removida e salva.
- A validação é repetida ao avançar da etapa e no salvamento final.
- Os IDs selecionados são persistidos em `talentos_detalhados[].parametro`; na ficha de consulta/reabertura, as magias escolhidas aparecem pelo nome em português.
- Cache da rota ativa atualizado para `mage-creation-v2.js?v=20261212-spell-mastery-04`.

### Inventário dos talentos sem efeitos estruturados
- A consulta ao catálogo confirmou 110 talentos. O subconjunto sem `mechanics.resolution.effects` não pode ser tratado como 77 bônus numéricos ausentes: inclui talentos metamágicos, criação de itens, proficiências, manobras, ações e benefícios que dependem da narrativa.
- Além dos lembretes condicionais de combate já registrados, a ficha agora informa os efeitos de Aprimorar Invocação (bônus nas criaturas conjuradas), Dispensar Materiais, Duro de Matar, Liderança e os principais talentos metamágicos (Acelerar, Ampliar, Aumentar, Elevar, Estender, Magia sem Gestos, Magia Silenciosa, Maximizar e Potencializar).
- Os bônus numéricos passivos continuam ligados aos resolvedores da ficha quando estruturados; CD de Foco em Magia e Foco em Magia Maior, por exemplo, são aplicados aos cards de magia. Efeitos situacionais e escolhas de combate permanecem informativos/manuais, sem automatizar ações do jogador.
- A classificação detalhada de todos os 110 talentos continua aberta; ainda é necessário confrontar cada benefício e pré-requisito com seu comportamento de ficha, sem considerar a mera existência de uma descrição como prova de integração automática.

### Magias e campos técnicos
- Catálogo: 607/607 magias com nome e descrição em português; 378 incluem Mago.
- A checagem dos campos técnicos diretos não encontrou outra lacuna em magias de Mago que não fosse coberta por uma magia-base. Geas/Missão e Trancar Portal foram corrigidas no banco e verificadas.
- A ficha de consulta agora extrai metadados técnicos da descrição em português e os herda de uma magia-base referenciada por “funciona como”, respeitando campos que a magia derivada substitui.

### Validação automatizada desta rodada
- Pipeline estático no commit `1a3fc7ae0a89e38fb67daa6242179b0cda1ac5f4`: **189 testes aprovados, 0 falhas**.
- Validação de sintaxe do script ativo do Mago, teste público de Pages e validação estática da rodada anterior passaram.
- Publicação de Pages para este checkpoint ainda precisa de confirmação final.
- A validação prática no navegador, com sessão autenticada, continua pendente: selecionar Maestria em Magia, escolher magias, salvar, reabrir a ficha e confirmar a lista persistida.

### Estado
- O Mago permanece **em validação, não concluído**.
- Próximos itens: confirmar o deploy do checkpoint; teste manual da criação e reabertura; terminar a classificação individual dos talentos e corrigir qualquer benefício aplicável à ficha que ainda não esteja integrado.

### Complemento da validação — persistência de Maestria em Magia (2026-12-12)
- A consulta da ficha não apresenta mais o parâmetro estruturado de Maestria em Magia como texto livre com IDs internos; a seleção fica vinculada ao grimório e é apresentada por nomes das magias na ficha reaberta.
- Os testes cobrem quantidade igual ao modificador de Inteligência, seleções independentes quando o talento é repetido, rejeição de duplicatas e de magias ausentes do grimório, poda de escolhas removidas e apresentação das magias em cada ocorrência.
- A migration `dnd35_spell_mastery_repeatable` foi aplicada no Supabase. Consulta posterior confirmou `requisitos.repeatable=true` e `exige_parametro=false` para `srd35_feat_spell_mastery`; o parâmetro estruturado é coletado na etapa do grimório.
- Pipeline estático no commit `dccf3f527ea2dd3101fb85b62d716f25cea89b8a`: **190 testes aprovados, 0 falhas**.


## Auditoria de talentos — lote 01 de 11 (posições 1–10 de 110, ordem alfabética) — 2026-12-12

### Talentos analisados individualmente

| # | Talento | Regra/pré-requisito conferido | Tratamento na ficha |
|---|---|---|---|
| 1 | Acelerar Magia | Metamagia; no máximo uma magia acelerada por rodada; espaço +4 círculos; não pode ser aplicada a magia lançada espontaneamente; tempo de conjuração acima de rodada completa não é elegível. | Classificado como `metamagic`. A ficha explica as condições; aplicar à magia e reservar espaço continuam decisões manuais. |
| 2 | Acrobático | Sem pré-requisitos; +2 em Acrobacia e Saltar. | Dois efeitos passivos estruturados; somados ao total das perícias na criação do Mago e na ficha de consulta. |
| 3 | Acuidade com Arma | BBA +1; Destreza substitui Força em armas leves, rapieira, chicote ou corrente com cravos apropriados ao tamanho; armas naturais contam como leves; penalidade de armadura do escudo também afeta o ataque. | Classificado como condicional. Requisitos já são interpretados pelo validador; a ficha exibe as condições, sem sobrescrever o ataque manual do jogador. |
| 4 | Afinidade com Animais | Sem pré-requisitos; +2 em Adestrar Animais e Cavalgar. | Dois efeitos passivos estruturados; somados aos totais das perícias na criação do Mago e na ficha de consulta. |
| 5 | Agarrar Aprimorado | DES 13 e Ataque Desarmado Aprimorado; +4 em todos os testes de agarrar; iniciar o toque para agarrar não provoca ataque de oportunidade. | O +4 foi migrado de um caso fixo para o resolvedor genérico de talentos passivos (`grapple +4`); a regra de não provocar ataque de oportunidade permanece condicional na descrição da ficha. |
| 6 | Agarrar Flechas | DES 15, Desviar Flechas e Ataque Desarmado Aprimorado; exige mão livre; permite agarrar uma arma arremessada desviada e arremessá-la de volta ou guardá-la. | Classificado como condicional; ficha apresenta a regra e destaca a mão livre exigida. Reação e escolha de devolver/guardar permanecem manuais. |
| 7 | Ampliar Magia | Metamagia; dobra medidas numéricas da área apenas em explosão, emanação, linha ou dispersão; espaço +3 círculos. | Classificado como `metamagic`; regra explicada na ficha, sem modificar automaticamente todas as magias. |
| 8 | Aprimorar Invocação | Exige Foco em Magia (Conjuração); cada criatura conjurada recebe +4 de aprimoramento em FOR e CON durante a duração da invocação. | Classificado como condicional, com destino do bônus explicitado (criatura invocada, não conjurador). Teste confirma que Ilusão não satisfaz o pré-requisito e Conjuração satisfaz. A criatura e seu controle continuam no fluxo narrativo/manual. |
| 9 | Aptidão Mágica | Sem pré-requisitos; +2 em Identificar Magia e Usar Instrumento Mágico. | Dois efeitos passivos estruturados; somados aos totais das perícias na criação do Mago e na ficha de consulta. |
| 10 | Arqueria Montada | 1 graduação em Cavalgar e Combate Montado; penalidade de ataque à distância montado cai pela metade: −2 em vez de −4 em movimento duplo; −4 em vez de −8 correndo. | Classificado como condicional. Validador verifica graduação e talento exigido; a ficha apresenta os valores, mas depende da ação real da montaria. |

### Implementação e dados
- Migrado **Agarrar Aprimorado** de uma exceção fixa para o leitor genérico de efeitos: `mechanics.activation.mode=passive`, efeito `grapple +4`, estado `ready`.
- Atualizados `activation.mode` e `review_reason` no catálogo para os seis talentos condicionais/metamágicos deste lote, sem marcar prematuramente esses seis como prontos para aplicação numérica automática.
- Atualizados os motivos de revisão dos quatro talentos passivos para indicar exatamente onde seus bônus entram: total das perícias na criação e na ficha de consulta. As rolagens continuam manuais, de acordo com o fluxo do projeto.
- Não foram automatizadas ações, reação, ataques, escolhas de alvo, montaria, invocações ou aplicação de metamagia a uma magia específica.

### Testes
- Cobertura nova: bônus de Afinidade com Animais e Aptidão Mágica em quatro perícias; +4 de Agarrar Aprimorado no resolvedor genérico; requisitos de BBA, atributos, talentos anteriores e graduação de Cavalgar; parâmetro obrigatório Conjuração para Aprimorar Invocação; notas condicionais/metamágicas dos dez talentos.
- Pipeline estático no commit `2e0b8f51abf8a6156722b523a83967b13352fc06`: **200 testes aprovados, 0 falhas**.
- Validação estática: 25 blocos JavaScript em 16 páginas ativas; contrato de rolagem manual aprovado.
- Build do GitHub Pages aprovado; o deploy desse commit estava em execução no último registro.
- O banco confirma 110 talentos no total: 28 `ready`, 1 `implemented`, 81 `needs_review` e 34 com efeitos estruturados. Os estados são globais do catálogo, não significam que todos os 110 estejam certificados.

### Resultado do lote
**10 de 110 talentos analisados.** Quatro talentos deste lote têm bônus passivos numéricos aplicados aos totais da ficha (Acrobático, Afinidade com Animais, Agarrar Aprimorado e Aptidão Mágica). Os seis restantes foram classificados e suas regras/condições registradas; continuam manuais por dependerem de contexto de combate, montaria, criatura invocada ou seleção metamágica.

### Próximo lote
Revisar os próximos 10 talentos pela ordem alfabética do catálogo, sem pular nem reclassificar talentos já tratados.


## Auditoria de talentos — lote 02 (posições 11–20 de 110, ordem alfabética) — 2026-12-12

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos | Tratamento na ficha |
|---|---|---|---|
| 11 | Ataque Desarmado Aprimorado | Sem pré-requisitos; personagem é considerado armado quando ataca desarmado, pode causar dano letal ou não letal e não provoca ataque de oportunidade dos oponentes armados que estiver atacando desarmado. | Efeito de permissão/defesa condicional, exibido na ficha. Não é bônus numérico permanente. O Monge recebe automaticamente no 1º nível; a regra de concessão automática é mantida no fluxo próprio de classe. |
| 12 | Ataque Giratório | DES 13, INT 13, Especialização em Combate, Esquiva, Mobilidade, Ataque em Movimento e BBA +4. Na ação de ataque total, faz um ataque com BBA total contra cada oponente ao alcance e abre mão dos ataques normais e extras de outras fontes. | Validador já interpreta atributos, BBA e talentos anteriores. A criação de 1º nível não libera a escolha quando o BBA +4 ainda não pode ser atingido. A ficha descreve a ação substitutiva; não executa ataques. |
| 13 | Ataque Poderoso | FOR 13. Escolha uma penalidade para todos os ataques corpo a corpo até o início do próximo turno e some o mesmo valor ao dano; dano dobrado com arma de duas mãos; armas leves não recebem o bônus de dano, exceto ataques desarmados/naturais. | A ficha descreve limites, duração e exceções. Valor da penalidade permanece escolha manual; campos de ataque/dano não são sobrescritos. |
| 14 | Ataque em Movimento | DES 13, Esquiva, Mobilidade e BBA +4. Permite mover pelo menos 1,5 m antes e depois do ataque corpo a corpo, sem exceder deslocamento; não pode usar com armadura pesada. O defensor atacado não recebe ataque de oportunidade pelo movimento, mas outras criaturas podem. | A ficha agora exibe todos esses limites e condições; deslocamento e ataque permanecem manuais. |
| 15 | Ataque em Movimento Montado | Cavalgar 1 graduação e Combate Montado. Na investida, permite atacar e continuar em linha reta, até o dobro do deslocamento da montaria; personagem e montaria não provocam ataque de oportunidade do oponente atacado. | Validador verifica graduação e talento exigido; ficha descreve a condição, sem mover a montaria nem executar a ação. |
| 16 | Atlético | Sem pré-requisitos; +2 em Escalar e Natação. | Dois efeitos passivos já estruturados e marcados `ready`; teste confirma +2 em ambas as perícias na ficha de consulta e na criação do Mago. |
| 17 | Atropelar Aprimorado | FOR 13 e Ataque Poderoso. O alvo não pode escolher evitar o atropelamento e o personagem recebe +4 no teste de Força para derrubá-lo. O texto completo do benefício não remove o ataque de oportunidade inicial da manobra. | Pré-requisito é validado pelo vínculo com Ataque Poderoso e atributo FOR. A ficha apresenta o +4 e preserva a regra do ataque de oportunidade; a manobra continua manual. |
| 18 | Atropelar Montado | Cavalgar 1 graduação e Combate Montado. O alvo não pode escolher evitar; a montaria faz o teste de Força da manobra usando o próprio modificador de tamanho; se derrubar o alvo, pode fazer um ataque de casco com +4 contra o alvo caído. | Validador confere Cavalgar e Combate Montado; a ficha registra o teste da montaria e o ataque de casco como condições manuais. |
| 19 | Aumentar Magia | Sem pré-requisitos. Dobra o alcance apenas de magias com alcance curto, médio ou longo definido por distância; usa espaço um círculo acima. | Classificado como metamagia; ficha informa alcance elegível e ajuste de espaço. A aplicação à magia concreta permanece manual. |
| 20 | Autossuficiente | Sem pré-requisitos; +2 em Cura e Sobrevivência. | Dois efeitos passivos já estruturados e marcados `ready`; teste confirma +2 em ambas as perícias na ficha de consulta e na criação do Mago. |

### Implementação e classificação
- Atualizadas as notas condicionais/metamágicas em `ficha.html` para explicar integralmente os efeitos de Ataque Desarmado Aprimorado, Ataque Giratório, Ataque Poderoso, Ataque em Movimento, Ataque em Movimento Montado, Atropelar Aprimorado, Atropelar Montado e Aumentar Magia.
- A descrição de Atropelar Montado agora especifica que a montaria usa seu próprio teste de Força e modificador de tamanho, além do ataque de casco com +4 contra alvo caído.
- Os dois talentos passivos (Atlético e Autossuficiente) permanecem `ready/passive`; suas quatro perícias foram cobertas tanto no resolvedor genérico da ficha quanto no cálculo da criação do Mago.
- Os oito talentos de ação/condição/metamagia foram classificados no catálogo como `conditional` ou `metamagic`, mas permanecem `needs_review` e não receberam efeitos permanentes artificiais.
- **Ataque Giratório:** o validador bloqueia o talento no fluxo de 1º nível enquanto BBA +4 não for possível; mesmo com os demais talentos e atributos, o Mago de 1º nível não pode selecioná-lo.
- **Atropelar Aprimorado:** conferido o texto completo da regra; o talento não elimina o ataque de oportunidade que ocorre ao iniciar um atropelamento. A ficha não deve prometer essa imunidade.

### Testes
- Novos testes para bônus passivos de Atlético e Autossuficiente na ficha de consulta e no cálculo da criação do Mago.
- Novos testes para a exibição das condições de ataque desarmado, ataque total, Ataque Poderoso, movimento, investida montada, atropelamento e metamagia.
- Testes de pré-requisito para Ataque Poderoso, Ataque Giratório, Atropelar Aprimorado e Ataque em Movimento Montado.
- Pipeline estático no commit `b88e4269aa99f409f6b92b08bed41a48bc0c4783`: **205 testes aprovados, 0 falhas**.
- O build/deploy do GitHub Pages do commit dos testes finais ainda precisa ser confirmado após o fechamento deste checkpoint.

### Resultado acumulado
**20 de 110 talentos analisados.** Seis talentos dos dois primeiros lotes têm bônus passivos numéricos aplicados aos totais de perícia/combate da ficha (Acrobático, Afinidade com Animais, Agarrar Aprimorado, Aptidão Mágica, Atlético e Autossuficiente). Os demais foram classificados e têm seus requisitos e condições descritos; nenhuma ação de combate ou decisão narrativa foi automatizada.

### Próximo lote
Continuar pelas posições 21–30 da lista alfabética. Não considerar os 110 talentos concluídos até terminar cada lote, testar as integrações e atualizar esta auditoria.


## Auditoria de talentos — lote 03 (cinco talentos seguintes; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 21 | Bater com Escudo Aprimorado | Usar Escudos. Ao realizar um ataque com escudo, mantém o bônus de escudo na CA que normalmente seria perdido até o próximo turno. Não concede bônus de CA extra. | mechanics.activation.mode=conditional, gatilho when_performing_shield_bash. A ficha informa que o efeito só ocorre durante ataque com escudo e não aumenta a CA permanentemente. |
| 22 | Combate Montado | Cavalgar 1 graduação. Uma vez por rodada, quando a montaria é atingida, o personagem pode tentar um teste de Cavalgar como reação; se o resultado superar a jogada de ataque do oponente, o acerto é negado. | mechanics.activation.mode=conditional, gatilho when_mount_is_hit_once_per_round. Pré-requisito de graduação é validado pelo criador. A ficha explica a reação e a comparação de resultados; não executa a rolagem. |
| 23 | Combater às Cegas | Sem pré-requisitos. Permite repetir uma vez a chance de falha por ocultação em combate corpo a corpo; contra atacante invisível em corpo a corpo preserva o bônus de DES na CA e remove o +2 por invisibilidade. Reduz a penalidade de deslocamento por visibilidade ruim para 3/4 do normal, em vez de 1/2. Não funciona contra Piscar. | mechanics.activation.mode=conditional, gatilho para falha por ocultação/invisibilidade/visibilidade ruim. A ficha descreve todas as condições, sem converter o efeito em CA ou deslocamento permanente. |
| 24 | Combater com Duas Armas | DES 15. Ao empunhar duas armas corpo a corpo, reduz em 2 a penalidade da mão principal e em 6 a da mão secundária. Base sem arma secundária leve: −6/−10; com arma secundária leve: −4/−8. Com o talento, os valores passam a −4/−4 e −2/−2, respectivamente. | mechanics.activation.mode=conditional, gatilho when_wielding_two_melee_weapons. Equipar duas armas é condição de uso, não pré-requisito para adquirir o talento. A ficha informa os números exatos; não executa os ataques. |
| 25 | Combater com Duas Armas Aprimorado | DES 17, Combater com Duas Armas e BBA +6. Em um ataque total com duas armas, concede um segundo ataque com a mão secundária a −5, além do ataque secundário normal. | mechanics.activation.mode=conditional, gatilho full_attack_with_two_melee_weapons. O efeito extra_attack já está estruturado no catálogo; a ficha informa a sequência e a penalidade. Não cria nem executa ataques automaticamente. O Mago de 1º nível é corretamente bloqueado pelo BBA +6. |

### Implementação e correções

- Atualizadas as notas de ficha.html para explicar a perda de CA evitada por Bater com Escudo Aprimorado, a reação de Combate Montado, as exceções de Combater às Cegas e as penalidades exatas de Combater com Duas Armas.
- O texto de Combater com Duas Armas Aprimorado agora deixa claro que o segundo ataque secundário ocorre somente dentro da ação de ataque total.
- Atualizados mechanics.activation e review_reason dos cinco registros em public.srd_feats. Todos continuam needs_review, pois são efeitos condicionais de combate e não devem ser tratados como bônus permanentes ou ações automatizadas.
- Confirmado que os requisitos de Combater com Duas Armas contêm apenas DES 15; a arma secundária/equipamento não é exigência para escolher o talento.
- Confirmado que Combater com Duas Armas Aprimorado exige DES 17, o talento anterior e BBA +6; também não exige estar empunhando as armas no momento da aquisição.
- A exceção de estilo de combate do Ranger (níveis 2/6 e armadura leve ou nenhuma) permanece uma regra de classe a conferir na auditoria específica do Ranger; não foi aplicada ao fluxo de criação do Mago.

### Testes e validação

- Teste das cinco descrições condicionais na ficha.
- Teste dos pré-requisitos: Usar Escudos; Cavalgar 1 graduação; nenhum pré-requisito para Combater às Cegas; DES 15 para Combater com Duas Armas; DES 17, talento anterior e BBA +6 para a versão Aprimorada.
- Pipeline estático no commit 84aea92ce65716c5177b34bb22d2ccf278daf0f3: 208 testes aprovados, 0 falhas.
- Validação estática: 25 blocos JavaScript em 16 páginas ativas; contrato de rolagem manual aprovado.
- Build do GitHub Pages aprovado. A etapa final de publicação ainda estava em execução neste checkpoint.

### Resultado acumulado

25 de 110 talentos analisados conforme o registro de progresso anterior. Neste lote, nenhum dos cinco talentos concede um bônus numérico permanente: quatro são efeitos condicionais de combate/defesa e um ajusta penalidades durante o uso de duas armas. Todos ficaram documentados e testados sem automatizar ações ou resultados narrativos.

### Próximo lote de cinco

1. Combater com Duas Armas Maior
2. Conjuração em Combate
3. Contramágica Aprimorada
4. Corrida
5. Criar Armas e Armaduras Mágicas

Continuar por esses cinco registros, revisar suas regras e pré-requisitos, verificar se cada efeito pode ser aplicado a um campo da ficha e manter manual tudo o que depender de decisão ou execução do jogador/Mestre.


## Auditoria de talentos — lote 04 (posições 26–30; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 26 | Combater com Duas Armas Maior | DES 19, Combater com Duas Armas, Combater com Duas Armas Aprimorado e BBA +11. Concede o terceiro ataque com a mão secundária a −10 durante ataque total com duas armas. A exceção do Ranger de 11º nível com estilo de duas armas e armadura leve/nenhuma é uma regra de classe. | Removidos do JSON de requisitos os campos `equipment` e `conditions`: empunhar duas armas é condição de uso, não requisito para adquirir o talento. `mechanics.activation` é condicional a ataque total com duas armas; o efeito de ataque extra permanece descritivo/estruturado, sem executar ataque ou rolagem. |
| 27 | Conjuração em Combate | Sem pré-requisitos. +4 em testes de Concentração para conjurar magia ou habilidade similar à magia na defensiva, ou enquanto agarrado ou imobilizado. | Classificado como condicional. A ficha esclarece que o +4 não é bônus geral da perícia e não altera o total permanente de Concentração. |
| 28 | Contramágica Aprimorada | Sem pré-requisitos. Ao realizar contramágica, permite usar magia da mesma escola que seja um ou mais níveis acima da magia-alvo. | Classificado como permissão condicional. A ficha não prepara a ação, não escolhe magia e não executa contramágica. Corrigida a redação da nota da ficha para exigir pelo menos um nível acima; o catálogo já preservava corretamente “um ou mais níveis acima”. |
| 29 | Corrida | Sem pré-requisitos. Deslocamento ×5 com armadura leve/média e carga até média; ×4 com armadura pesada ou carga pesada. +4 em Saltar após corrida e mantém o bônus de DES na CA durante a corrida. | Efeitos classificados como condicionais a correr e ao tipo de armadura/carga. A ficha explica multiplicadores, bônus de Saltar e retenção de DES na CA; não altera deslocamento, perícia ou CA permanentemente. |
| 30 | Criar Armas e Armaduras Mágicas | Nível de conjurador 5º. Permite criar/aprimorar arma, armadura ou escudo mágico se cumprir os pré-requisitos específicos. Item-base obra-prima fornecido pelo criador; 1 dia por 1.000 PO em propriedades mágicas; materiais = metade do preço das propriedades; XP = 1/25. Reparar item elegível custa metade de tempo, materiais e XP. | Pré-requisito de nível de conjurador 5 já é interpretado por `featEligibility`; Mago de 1º nível é bloqueado corretamente. Classificado como permissão de criação condicional; não criar catálogo de itens, calcular custos automaticamente nem automatizar escolhas/crafting. |

### Implementação e dados

- Atualizado `ficha.html` com explicações para os cinco talentos; texto de Combater com Duas Armas Maior especifica terceiro ataque secundário a −10.
- Atualizado `tests/mage-creation-corrections.test.js` com cobertura dos pré-requisitos do lote 04 e presença das notas condicionais.
- Atualizados os cinco registros em `public.srd_feats`: `mechanics.activation`, `mechanics.resolution`, `mechanics.review_reason` e `engine_status=needs_review`.
- Em `srd35_feat_greater_two_weapon_fighting`, removidos `equipment` e `conditions` de `requisitos`; preservados DES 19, BBA +11 e os dois talentos exigidos.
- Em `srd35_feat_craft_magic_arms_and_armor`, confirmado `caster_level_min=5`.
- A exceção de estilo de duas armas do Ranger permanece pendente para a auditoria específica do Ranger; não foi aplicada ao Mago.
- Os cinco talentos continuam `needs_review`: o catálogo e as notas foram classificados/documentados, mas os benefícios condicionais e permissões não são execução automática de jogo.

### Testes e validação

- Novos testes cobrem: bloqueio de Combater com Duas Armas Maior sem BBA +11 e sem os talentos anteriores; elegibilidade sem pré-requisitos para Conjuração em Combate, Contramágica Aprimorada e Corrida; bloqueio de Criar Armas e Armaduras Mágicas para Mago de 1º nível por nível de conjurador 5.
- Primeira execução detectou duas falhas nas asserções de regressão; as expectativas foram corrigidas e a suíte foi executada novamente.
- Workflow **Static validation**, commit `5edec4d5b701f41109259d9bc7d309bbd15cff52`: **210 testes aprovados, 0 falhas**.
- Workflow **Validate application JavaScript**: sucesso no mesmo commit.
- Smoke test das páginas públicas: sucesso. Build Android e GitHub Pages ainda em andamento no instante do checkpoint; não declarar deploy concluído até conferir o resultado final.

### Resultado acumulado

**30 de 110 talentos analisados individualmente.** Neste lote, nenhum dos cinco talentos gera bônus permanente que deva ser somado aos totais da ficha. Dois concedem benefícios numéricos apenas em condições específicas (Conjuração em Combate e Corrida), dois concedem permissões/ações condicionais (Contramágica Aprimorada e criação de itens), e um concede ataque adicional durante uma sequência específica (Combater com Duas Armas Maior). Nenhuma rolagem, ação de combate ou decisão narrativa foi automatizada.

### Próximo lote — posições 31–35

1. Criar Bastão
2. Criar Cajado
3. Criar Item Maravilhoso
4. Criar Poção
5. Criar Varinha

Continuar pela leitura das fontes SRD e dos cinco registros no banco. Conferir especialmente os níveis de conjurador exigidos e os custos/condições de criação, sem desenvolver fluxo de crafting fora do escopo da ficha.


## Auditoria de talentos — lote 05 (posições 31–35; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 31 | Criar Bastão | Nível de conjurador 9º. Permite criar bastões cujos pré-requisitos específicos sejam atendidos. Tempo: 1 dia por 1.000 PO do preço-base; XP = 1/25; matérias-primas = metade do preço. Componentes materiais e XP adicionais podem ser exigidos pela descrição do bastão. | Permissão condicional de criação; sem bônus permanente, catálogo, cálculo ou execução automática. |
| 32 | Criar Cajado | Nível de conjurador 12º. Permite criar cajados cujos pré-requisitos específicos sejam atendidos. Um cajado novo tem 50 cargas. Tempo: 1 dia por 1.000 PO; XP = 1/25; matérias-primas = metade do preço. Custos adicionais podem ser exigidos. | Permissão condicional; a ficha informa as 50 cargas iniciais, mas não fabrica cajados nem controla cargas. |
| 33 | Criar Item Maravilhoso | Nível de conjurador 3º. Permite criar itens maravilhosos cujos pré-requisitos sejam atendidos e reparar itens quebrados que o personagem poderia criar. Criação: 1 dia por 1.000 PO; XP = 1/25; matérias-primas = metade do preço. Reparação: metade do tempo, materiais e XP; custos extras também se aplicam. | Permissão condicional de criação/reparação; sem fluxo de crafting, catálogo ou cálculo automático. |
| 34 | Criar Poção | Nível de conjurador 3º. Permite preparar em 1 dia poções de magias conhecidas de 3º nível ou inferior que tenham como alvo uma ou mais criaturas. O criador escolhe o nível de conjurador, suficiente para conjurar a magia e não superior ao próprio nível. Preço-base = nível da magia × nível de conjurador × 50 PO; XP = 1/25; matérias-primas = metade. Componentes materiais e custos de XP da magia também são pagos. Quem bebe é o alvo; o criador faz as escolhas normais da magia. | Permissão condicional; corrigida a codificação de quebras de linha no texto PT-BR. Incluída a regra geral de que magia de 0º nível conta como 1/2 nível no cálculo do preço. Sem fabricação automática. |
| 35 | Criar Varinha | Nível de conjurador 5º. Permite criar varinhas de magias conhecidas de 4º nível ou inferior. Uma varinha nova tem 50 cargas. Preço-base = nível de conjurador × nível da magia × 750 PO; tempo = 1 dia por 1.000 PO; XP = 1/25; matérias-primas = metade do preço. Componentes materiais e custos de XP da magia são multiplicados por 50. Magias de 0º nível contam como 1/2 nível no cálculo do preço. | Permissão condicional; a ficha informa limite de magia, custos e 50 cargas iniciais, sem fabricar varinhas nem controlar consumo de cargas. |

### Implementação e dados

- Atualizado `ficha.html` com notas contextuais para os cinco talentos e uma nota geral sobre acesso a laboratório/oficina mágica e ferramentas especiais.
- Atualizado `tests/mage-creation-corrections.test.js` para validar os cinco pré-requisitos de nível de conjurador, bloqueio correto para Mago de 1º nível e presença das notas sem automatizar fabricação.
- Atualizados em `public.srd_feats` os cinco registros: `mechanics.activation` condicional com `action_type=item_creation`, `mechanics.resolution.effects` com `kind=permission`, justificativa de revisão e `engine_status=needs_review`.
- Confirmados os níveis de conjurador nos requisitos: Bastão 9, Cajado 12, Item Maravilhoso 3, Poção 3 e Varinha 5. Nenhum pré-requisito de classe ou BBA foi acrescentado.
- Corrigida a descrição PT-BR de Criar Poção, que continha sequências literais de barra-n em vez de quebras de linha.
- Acrescentada às descrições e notas de Poção/Varinha a regra SRD para magias de 0º nível (contam como 1/2 nível no preço).
- Nenhum dos cinco talentos altera atributos, perícias, CA, ataques ou outros totais permanentes da ficha. A criação depende de item específico, pré-requisitos adicionais e decisões do jogador/Mestre; não criar sistema de fabricação.
- A regra geral de criação de itens pressupõe acesso a laboratório/oficina mágica, ferramentas especiais e ao menos um dia de trabalho, salvo circunstâncias incomuns.

### Testes e validação

- **Static validation:** 212 aprovados, 0 falhas, no commit `e4e961b3241a2be63352b02bcde7a9f9fcee71ef`.
- **Validate application JavaScript:** sucesso no commit `80c97d6e5676c1ea23cf648493875dd1bf05858f`.
- **Public pages smoke test:** sucesso no commit `80c97d6e5676c1ea23cf648493875dd1bf05858f`.
- Build Android e GitHub Pages do HEAD mais recente estavam em andamento na última conferência; atualizar este checkpoint se os workflows terminarem antes da próxima retomada.

### Resultado acumulado

**35 de 110 talentos analisados individualmente.** Neste lote, todos os cinco talentos são permissões de criação de itens mágicos, não modificadores permanentes. Os níveis de conjurador foram conferidos e os efeitos foram documentados sem automatizar fabricação, custos, escolha de item, gasto de XP ou consumo de cargas.

### Próximo lote — posições 36–40

1. Dedos Ágeis
2. Defesa com Duas Armas
3. Derrubar Aprimorado
4. Desarmar Aprimorado
5. Despedaçar Aprimorado

Continuar pela ordem do catálogo, conferir pré-requisitos e texto no SRD 3.5, identificar efeitos condicionais versus passivos e só alterar a ficha quando houver efeito objetivo que caiba no escopo.


## Auditoria de talentos — lote 06 (posições 36–40; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 36 | Dedos Ágeis | Sem pré-requisitos. +2 em todos os testes de Operar Mecanismo e Abrir Fechaduras. | Bônus passivo não tipado estruturado nos dois IDs corretos de perícia. O resolvedor de ficha salva e o resolvedor de criação já aplicam o bônus aos totais sem alterar graduações; teste específico confirmou +2 em cada perícia e 0 em Acrobacia. Mantido `engine_status=ready`. |
| 37 | Defesa com Duas Armas | DES 15 e Combater com Duas Armas. Ao empunhar duas armas ou arma dupla (não inclui armas naturais nem ataques desarmados), +1 de bônus de escudo na CA; aumenta para +2 ao lutar defensivamente ou usar defesa total. | Requisitos mantidos apenas como DES 15 e talento anterior; empunhar duas armas é condição de uso, não requisito de aquisição. Efeito estruturado como bônus de escudo condicional, sem somar à CA automaticamente porque equipamento e modo de combate são situacionais. |
| 38 | Derrubar Aprimorado | INT 13 e Especialização em Combate. Não provoca ataque de oportunidade ao tentar derrubar enquanto desarmado; +4 no teste de Força para derrubar; ao derrubar em combate corpo a corpo, permite ataque corpo a corpo imediato contra o alvo. Um monge de 6º nível pode escolhê-lo como talento adicional mesmo sem pré-requisitos; guerreiro também pode escolhê-lo como talento adicional. | Manobra condicional; bônus e ataque extra permanecem explicativos/estruturados, sem executar manobra ou ataque. A exceção de monge de 6º nível foi documentada; não é concessão automática e não foi aplicada ao fluxo inicial do Mago. |
| 39 | Desarmar Aprimorado | INT 13 e Especialização em Combate. Não provoca ataque de oportunidade ao tentar desarmar; o oponente não tem chance de desarmá-lo em resposta; +4 na jogada de ataque resistida para desarmar. Monge de 6º nível pode escolhê-lo como talento adicional mesmo sem pré-requisitos; guerreiro também pode escolhê-lo como talento adicional. | Manobra condicional, sem executar rolagem ou desarme. Exceção de monge documentada para futura seleção de talento adicional de classe; não é concessão automática nem bypass genérico de pré-requisitos. |
| 40 | Despedaçar Aprimorado | FOR 13 e Ataque Poderoso. Ao atacar objeto segurado ou carregado por outro personagem, não provoca ataque de oportunidade e recebe +4 na jogada de ataque contra o objeto. | Requisito estruturado com FOR 13 e o ID real de Ataque Poderoso (`ataque_poderoso`); sem BBA mínimo. +4 só se aplica ao ataque contra o objeto, não a ataques comuns. Manobra permanece manual. |

### Implementação e dados

- Atualizado `ficha.html`: nota de Dedos Ágeis explica o bônus passivo nas duas perícias; nota de Defesa com Duas Armas agora explicita que armas naturais e ataques desarmados não contam e que o bônus é condicional; notas de Derrubar/Desarmar Aprimorado incluem as exceções de monge de 6º nível.
- Atualizado `tests/mage-creation-corrections.test.js` com testes dos dois resolvedores (ficha salva e criação do Mago) para Dedos Ágeis; elegibilidade de Defesa com Duas Armas, Derrubar Aprimorado, Desarmar Aprimorado e Despedaçar Aprimorado; e verificação das notas.
- Confirmados no catálogo os IDs de perícia `srd35_skill_disable_device` (Operar Mecanismo) e `srd35_skill_open_lock` (Abrir Fechaduras).
- Mantido Dedos Ágeis em `ready`; seu bônus passivo é efetivamente resolvido pelo código existente e coberto por testes específicos.
- Atualizados os outros quatro registros em `public.srd_feats`: ativação condicional, efeitos estruturados (`modifier`, `permission`, `extra_attack` quando aplicável), justificativas e `engine_status=needs_review`.
- Corrigida a formatação de quebras de linha de Derrubar Aprimorado e Despedaçar Aprimorado; reorganizadas as seções de Desarmar Aprimorado.
- Nenhum requisito de equipamento foi incluído em Defesa com Duas Armas; nenhum BBA foi inventado para os talentos do lote.
- Exceções de seleção do Monge no 6º nível para Derrubar/Desarmar Aprimorado foram documentadas. A interface atual de criação inicial nível 1 não possui o fluxo de escolha de talentos adicionais por progressão de classe; implementar essa exceção ficará vinculado à etapa de progressão/seleção de talentos de classe, sem liberar os talentos a personagens que não atendam à exceção.
- Não houve alteração de CA, ataque, dano ou resultados de manobras automaticamente. O único bônus aplicado automaticamente neste lote é Dedos Ágeis nas duas perícias correspondentes.

### Testes e validação

- **Static validation:** 215 aprovados, 0 falhas, no commit `ee3a5774ff58358fe77ed15080b5d77e9e566fa1`.
- **Validate application JavaScript:** sucesso no commit `5c794cbda39fe099c1714bf7044e5021bf634ccd`.
- **Public pages smoke test:** sucesso no commit `5c794cbda39fe099c1714bf7044e5021bf634ccd`.
- Build Android e deploy do GitHub Pages do HEAD atualizado ainda estavam em andamento na última conferência; verificar antes de afirmar publicação concluída.

### Resultado acumulado

**40 de 110 talentos analisados individualmente.** Neste lote, Dedos Ágeis é o único talento com bônus passivo que a ficha já consegue aplicar corretamente aos totais de perícia. Os outros quatro dependem de equipamento ou de manobras/estados de combate e permanecem sob decisão manual do jogador/Mestre.

### Próximo lote — posições 41–45

1. Desviar Flechas
2. Diligente
3. Disparo Múltiplo
4. Dispensar Materiais
5. Duro de Matar

Continuar pela ordem do catálogo, conferir requisitos e benefícios no SRD 3.5, distinguir efeitos passivos de condições reativas e não automatizar ações de combate ou decisões narrativas.


## Auditoria de talentos — lote 07 (posições 41–45; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 41 | Desviar Flechas | DES 13 e Ataque Desarmado Aprimorado. Uma vez por rodada, sem gastar ação, pode desviar um ataque de arma à distância que normalmente acertaria, anulando o dano. Exige consciência do ataque, não estar desprevenido e ter ao menos uma mão livre. Não funciona contra armas à distância excepcionalmente grandes nem ataques à distância gerados por efeitos de magia. Monge de 2º nível pode escolhê-lo como talento adicional mesmo sem pré-requisitos; guerreiro também pode escolhê-lo como talento adicional. | Requisitos de aquisição separados das condições de uso: mão livre/consciência/estado não desprevenido não viraram pré-requisitos. Reação condicional descrita; ficha não intercepta ataque nem toma decisão. Exceção do Monge documentada para seleção de talento adicional de classe. |
| 42 | Diligente | Sem pré-requisitos. +2 em todos os testes de Avaliação e Decifrar Escrita. | Bônus passivo não tipado estruturado para os IDs de perícia `avaliacao` e `decifrar_escrita`. Os resolvedores de ficha salva e criação do Mago já aplicam o bônus aos totais sem alterar graduações; testes específicos confirmaram +2 em ambas e nenhum bônus em Acrobacia. Mantido `engine_status=ready`. |
| 43 | Disparo Múltiplo | DES 17, Tiro Certeiro, Tiro Rápido e BBA +6. Como ação padrão, dispara duas flechas contra um único alvo a até 9,14 m usando uma única jogada de ataque com –4. A cada +5 de BBA acima de +6, acrescenta uma flecha, até quatro; cada flecha após a segunda acrescenta penalidade cumulativa de –2. Redução de dano/resistências são aplicadas por flecha; dano de precisão apenas uma vez e crítico apenas na primeira. Guerreiro pode escolhê-lo como talento adicional. Patrulheiro de 6º nível com estilo de arquearia é tratado como possuidor mesmo sem pré-requisitos, usando armadura leve ou nenhuma. | Requisitos estruturados e conferidos. Sequência de ataque permanece manual; não executar rolagem, disparos ou dano. Exceção de Patrulheiro documentada para regra de classe, sem conceder o talento a outras classes. Corrigida formatação e conversão de 30 pés para 9,14 m no texto PT-BR. |
| 44 | Dispensar Materiais | Sem pré-requisitos. Permite conjurar magia com componente material de custo de até 1 PO sem o componente. Não remove ataques de oportunidade; componentes materiais acima de 1 PO continuam necessários. | Permissão condicional de conjuração; não altera componentes do catálogo de magias nem automatiza conjuração. |
| 45 | Duro de Matar | Resistência como pré-requisito. Entre –1 e –9 PV, estabiliza automaticamente sem teste percentual para evitar perder 1 PV por rodada. Ao ficar com PV negativos, pode escolher imediatamente agir como incapacitado em vez de morrer; se não escolher, fica inconsciente. Enquanto incapacitado, pode realizar uma ação de movimento ou uma ação padrão por turno (não ambas), não pode fazer ação de rodada completa; ação padrão ou outra ação extenuante causa 1 PV de dano após concluída. Ao chegar a –10 PV, morre. | Estado de PV e decisão de continuar agindo permanecem manuais; a ficha explica consequências sem estabilizar, reduzir PV, selecionar ações ou decidir pelo jogador. |

### Implementação e dados

- Atualizado `ficha.html` com notas completas para Desviar Flechas, Disparo Múltiplo, Diligente e Duro de Matar; a nota de Dispensar Materiais já existia e foi conferida.
- Atualizado `tests/mage-creation-corrections.test.js` para validar Diligente nos resolvedores de ficha salva e criação do Mago; conferir que os dois bônus são +2 e não contaminam outras perícias; verificar os pré-requisitos de Desviar Flechas, Disparo Múltiplo e Duro de Matar; e validar as notas da ficha.
- Confirmados os IDs de perícia usados por Diligente: `avaliacao` (Avaliação) e `decifrar_escrita` (Decifrar Escrita).
- Mantido Diligente em `ready`; a justificativa do catálogo registra a integração efetiva e os testes específicos.
- Atualizados os quatro registros condicionais em `public.srd_feats`: ativação, permissões/condições de uso, justificativas e `engine_status=needs_review`.
- Disparo Múltiplo mantém DES 17, Tiro Certeiro, Tiro Rápido e BBA +6; não foi adicionado requisito de arma/equipamento extra. Exceção de Patrulheiro de 6º nível com estilo de arquearia foi documentada para o fluxo de classe.
- Desviar Flechas mantém DES 13 e Ataque Desarmado Aprimorado; mão livre e estar ciente/não desprevenido são condições de uso, não requisitos de aquisição. Exceção de Monge de 2º nível documentada.
- Corrigida a descrição de Disparo Múltiplo para quebras de linha reais e distância de 9,14 m. A descrição de Duro de Matar foi separada em seções para leitura.
- Nenhum ataque, reação, dano, estado de PV ou decisão de conjuração foi automatizado. O único bônus aplicado automaticamente neste lote é Diligente nas duas perícias corretas.

### Testes e validação

- **Static validation:** 218 aprovados, 0 falhas, no commit `14bdd6d7b41a9fc8b1ec9ae2b868ee4822857150`.
- **Validate application JavaScript:** sucesso no mesmo commit.
- Public pages smoke test, build Android e GitHub Pages ainda estavam em andamento na última conferência; conferir os resultados finais antes de declarar publicação completa.

### Resultado acumulado

**45 de 110 talentos analisados individualmente.** Neste lote, Diligente é o único talento que concede bônus passivos de perícia e já é resolvido automaticamente. Desviar Flechas, Disparo Múltiplo, Dispensar Materiais e Duro de Matar dependem de reação, ação, componente de magia ou estado/decisão narrativa e permanecem manuais.

### Próximo lote — posições 46–50

1. Elevar Magia
2. Encontrão Aprimorado
3. Enganador
4. Escrever Pergaminho
5. Especialização em Arma

Continuar pela ordem do catálogo, conferir pré-requisitos e regras de metamagia/manobra/criação, testar bônus passivos e manter ações de combate e escolhas narrativas manuais.


## Auditoria de talentos — lote 08 (posições 46–50; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 46 | Elevar Magia | Sem pré-requisitos. Eleva o nível efetivo da magia escolhida até o máximo de 9º. Diferentemente de outras metamagias, o nível efetivo realmente aumenta; CD e demais efeitos dependentes do nível usam o nível elevado. A magia ocupa espaço de magia do nível efetivo. | Metamagia descrita e estruturada como escolha do jogador; não elevar magias automaticamente nem alterar grimório/preparação narrativa. |
| 47 | Encontrão Aprimorado | FOR 13 e Ataque Poderoso. Ao realizar encontrão, não provoca ataque de oportunidade do defensor e recebe +4 no teste resistido de Força para empurrá-lo. Guerreiro pode escolhê-lo como talento adicional. | Manobra condicional; não realizar encontrão nem aplicar +4 a testes de Força comuns. |
| 48 | Enganador | Sem pré-requisitos. +2 em todos os testes de Disfarce e Falsificação. | Bônus passivo não tipado estruturado nos IDs `disfarce` e `srd35_skill_forgery`; os resolvedores de ficha salva e criação aplicam +2 aos totais sem alterar graduações. Testes confirmaram +2 em ambos e nenhum bônus em Avaliação. Mantido `engine_status=ready`. |
| 49 | Escrever Pergaminho | Nível de conjurador 1º. Permite criar pergaminho de qualquer magia conhecida. Preço-base = nível da magia × nível de conjurador × 25 PO; tempo = 1 dia por 1.000 PO (mínimo 1 dia); XP = 1/25; matérias-primas = metade do preço. Componentes materiais caros e custos em XP da magia são pagos adicionalmente. Magias de 0º nível contam como 1/2 nível para o preço. | Permissão condicional, sem fabricação automática. O Mago recebe o talento automaticamente no 1º nível; o fluxo de criação registra o talento automático sem consumir escolha normal. Para outras classes conjuradoras, continua selecionável quando o nível de conjurador exigido é atendido. |
| 50 | Especialização em Arma | Proficiência com a arma escolhida, Foco em Arma com a mesma arma e guerreiro de 4º nível. +2 em todas as jogadas de dano com a arma escolhida. Pode ser escolhido várias vezes para armas diferentes; os efeitos não se acumulam na mesma arma. Ataque desarmado e agarrar também podem ser escolhidos para os fins do talento. Guerreiro pode escolhê-lo como talento adicional. | Bônus passivo de +2 no dano, resolvido por `dnd35WeaponFeatBonuses` e exibido na linha da arma correspondente, separado do campo manual. Corrigido requisito ausente `weapon_proficiency_required=true`; a escolha precisa coincidir com o parâmetro de Foco em Arma. Mantido `engine_status=ready`. |

### Implementação e dados

- Atualizado `ficha.html` com notas de Enganador, Escrever Pergaminho e Especialização em Arma. Elevar Magia e Encontrão Aprimorado já tinham notas e foram conferidos.
- Atualizado `tests/mage-creation-corrections.test.js` para verificar Enganador em ficha salva e criação; Especialização em Arma no cálculo de dano por arma; Escrever Pergaminho automático para Mago e seleção normal por outro conjurador; pré-requisitos de Encontrão Aprimorado/Especialização; proficiência, correspondência da arma com Foco em Arma e repetibilidade para armas diferentes.
- Enganador: confirmados os alvos `disfarce` (Disfarce) e `srd35_skill_forgery` (Falsificação); bônus +2 automático nas duas perícias.
- Especialização em Arma: corrigido requisito ausente `weapon_proficiency_required=true`. Mantidos `class_key_required=fighter`, `class_level_min=4`, Foco em Arma com a mesma arma, `repeatable=true` e `repeatable_mode=different_parameter`. O teste confirmou +2 de dano somente para a arma selecionada, sem bônus no ataque ou em outra arma.
- Escrever Pergaminho: requisitos mantêm nível de conjurador 1. O código da criação do Mago já concede o talento automaticamente ao Mago de 1º nível e inclui o ID no salvamento; testes confirmaram que o Mago não o escolhe novamente e outro conjurador de 1º nível pode selecioná-lo. O mecanismo de crafting continua não automatizado.
- Atualizados os registros em `public.srd_feats`: Elevar Magia como metamagia; Encontrão Aprimorado como manobra condicional; Escrever Pergaminho como permissão condicional de criação. Os três permanecem `needs_review` por não executarem ações/metamagia/crafting.
- Enganador e Especialização em Arma permanecem `ready` porque os efeitos passivos já são resolvidos pelo código e receberam testes específicos.
- Elevar Magia não recebeu requisito inventado; a diferença para outras metamagias (nível efetivo realmente elevado) ficou explícita. Não automatizar aumento de CD ou escolha de espaço de magia fora da decisão de preparação do jogador.
- Nenhuma manobra, conjuração ou fabricação foi executada automaticamente.

### Testes e validação

- **Static validation:** 223 aprovados, 0 falhas, no commit `b8854d8ec74dd33f3bc097d93200fd20d0f9cd00`.
- **Validate application JavaScript:** sucesso no commit `fcd5a7c4183eb5b2971a5431dc49201e01d043f1`.
- **Public pages smoke test:** sucesso no commit `fcd5a7c4183eb5b2971a5431dc49201e01d043f1`.
- **GitHub Pages deploy:** sucesso no commit `b8854d8ec74dd33f3bc097d93200fd20d0f9cd00`.
- Build Android ainda estava em andamento na última conferência.

### Resultado acumulado

**50 de 110 talentos analisados individualmente.** Neste lote, Enganador e Especialização em Arma têm efeitos passivos resolvidos automaticamente (perícias e dano da arma escolhida). Escrever Pergaminho é concedido automaticamente ao Mago no 1º nível, mas a fabricação permanece manual/narrativa. Elevar Magia e Encontrão Aprimorado também permanecem decisões/ações manuais.

### Próximo lote — posições 51–55

1. Especialização em Arma Maior
2. Especialização em Combate
3. Esquiva
4. Estender Magia
5. Expulsão Adicional

Continuar pela ordem do catálogo, conferir pré-requisitos e efeitos de arma/defesa/metamagia/expulsão, testar efeitos passivos e manter ações e decisões narrativas manuais.


## Auditoria de talentos — lote 09 (posições 51–55; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 51 | Especialização em Arma Maior | Proficiência com a arma escolhida, Foco em Arma Maior com a mesma arma, Foco em Arma com a mesma arma, Especialização em Arma com a mesma arma e guerreiro de 12º nível. +2 em todas as jogadas de dano com a arma escolhida; acumula com Especialização em Arma. Pode ser escolhido várias vezes para armas diferentes; não acumula consigo mesmo na mesma arma. | Bônus passivo de +2 já lido pelo resolvedor da ficha e somado ao de Especialização em Arma. Corrigido requisito ausente `weapon_proficiency_required=true`; testes confirmaram +4 total na arma que tem ambos os talentos, sem bônus em outras armas. Mantido `engine_status=ready`. |
| 52 | Especialização em Combate | INT 13. Ao usar ação de ataque ou ataque total corpo a corpo, pode escolher penalidade de até –5 nos ataques e receber bônus de esquiva igual na CA; a penalidade não pode exceder o BBA. Os efeitos duram até a próxima ação. Guerreiro pode escolhê-lo como talento adicional. | Escolha condicional do jogador; ficha descreve o efeito, mas não altera ataque/CA automaticamente nem mantém a escolha como modificador permanente. |
| 53 | Esquiva | DES 13. Durante uma ação, escolhe um oponente e recebe +1 de bônus de esquiva na CA contra ataques desse oponente. Pode escolher novo oponente em outra ação. Perde bônus de esquiva quando perde o bônus de DES na CA; bônus de esquiva acumulam. Guerreiro pode escolhê-lo como talento adicional. | Bônus de CA condicionado ao oponente escolhido; não é somado à CA base nem aplicado contra todos. Escolha permanece manual. |
| 54 | Estender Magia | Sem pré-requisitos. Dobra a duração da magia, exceto duração de concentração, instantânea ou permanente. Ocupa espaço de magia um nível acima do nível real. | Metamagia; jogador escolhe quais magias preparar/conjurar com o talento. Não alterar duração nem espaço de magia automaticamente. |
| 55 | Expulsão Adicional | Capacidade de expulsar ou repreender criaturas. Cada escolha concede +4 usos por dia a cada habilidade de expulsar/repreender que o personagem possua. Pode ser escolhido várias vezes e os efeitos se acumulam. | Corrigido o texto PT-BR que dizia incorretamente “fascinar” em vez de “repreender”. Requisito especial usa `turn_or_rebuke_creatures`; a ficha verifica Clérigo e Paladino (Paladino a partir do 4º nível). Como não há contador dedicado de usos de expulsão na ficha, o bônus fica documentado e manual, sem inventar contador ou consumir usos. |

### Implementação e dados

- Atualizado `ficha.html`: notas de Especialização em Arma Maior, Especialização em Combate, Esquiva e Expulsão Adicional; nota de Estender Magia já existia e foi conferida.
- Atualizado `tests/mage-creation-corrections.test.js`: soma de Especialização em Arma + Especialização em Arma Maior; pré-requisitos de arma/proficiência/Foco em Arma/Foco em Arma Maior/nível de guerreiro; INT 13 para Especialização em Combate; DES 13 para Esquiva; ausência de pré-requisito para Estender Magia; habilidade especial e repetibilidade acumulativa de Expulsão Adicional.
- Especialização em Arma Maior: adicionada a exigência `weapon_proficiency_required=true`; preservados parâmetros de arma e correspondência da mesma opção em Foco em Arma, Foco em Arma Maior e Especialização em Arma. A ficha soma os bônus não tipados +2 e +2, exibindo +4 na linha de ataque correspondente.
- Especialização em Combate: estruturada como escolha condicional que troca penalidade em ataque corpo a corpo por bônus de esquiva igual na CA, limitado por 5 e pelo BBA. Sem execução automática.
- Esquiva: descrição PT-BR normalizada para quebras de linha reais; efeito condicional estruturado com alvo escolhido e regras de perda/acúmulo do bônus de esquiva.
- Estender Magia: estruturada como metamagia com duração ×2, exceções e espaço de magia +1; sem automatizar preparação.
- Expulsão Adicional: requisito textual corrigido para “capacidade de expulsar ou repreender criaturas”; descrição revisada para usar “repreender” corretamente. Estruturado +4 usos/dia por habilidade, cumulativo; permanece `needs_review` porque a ficha não possui contador de usos de expulsão.
- Nenhum ataque, defesa, duração de magia ou uso de expulsão foi aplicado automaticamente.

### Testes e validação

- **Static validation:** 226 aprovados, 0 falhas, no commit `b4a5e2ef6c29338cca08c9e9e8b11d188350730e`.
- **Validate application JavaScript:** sucesso no commit `c6f02362e72f52ae4b0bc76878b83b50496f445f`.
- Public pages smoke test, build Android e GitHub Pages do HEAD mais recente ainda estavam em andamento na última conferência; atualizar quando concluírem.

### Resultado acumulado

**55 de 110 talentos analisados individualmente.** Neste lote, Especialização em Arma Maior é um bônus passivo já aplicado pelo resolvedor de dano. Especialização em Combate e Esquiva exigem escolha de combate; Estender Magia exige decisão de metamagia; Expulsão Adicional aumenta usos de habilidade, mas não há contador na ficha e o controle permanece manual.

### Próximo lote — posições 56–60

1. Expulsão Aprimorada
2. Familiar Aprimorado
3. Fintar Aprimorado
4. Foco em Arma
5. Foco em Arma Maior

Continuar pela ordem do catálogo, verificar capacidade especial, familiares permitidos, manobra de fintar e bônus de ataque por arma; testar efeitos passivos e preservar as escolhas/ações manuais.


## Auditoria de talentos — lote 10 (posições 56–60; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 56 | Expulsão Aprimorada | Capacidade de expulsar ou repreender criaturas. Ao usar essa capacidade, conta como se tivesse +1 nível na classe que concede a habilidade para determinar os efeitos da expulsão/repreensão. | Corrigido o texto de requisito que misturava “fascinar” com “repreender”. Efeito condicional estruturado; não altera nível geral nem usos/dia, e a ficha não calcula a expulsão. |
| 57 | Familiar Aprimorado | Capacidade de adquirir familiar, tendência compatível (até um passo em cada eixo) e nível de conjurador arcano suficiente. A lista SRD inclui opções a partir do 3º, 5º e 7º níveis; exemplos incluem lagarto chocante, stirge, trabalhador formiano, diabrete, pseudodragão, quasit, falcão celestial, víbora miúda abissal, elementais pequenos, homúnculo e mephit do gelo. | Permissão condicional estruturada, mas continua bloqueado: identidade já armazena tendência, porém a ficha não valida compatibilidade nem oferece catálogo/seleção estruturada dos familiares aprimorados. Não liberar a escolha até essa verificação e o catálogo existirem. |
| 58 | Fintar Aprimorado | INT 13 e Especialização em Combate. Permite realizar teste de Blefar para fintar em combate como ação de movimento, em vez de ação padrão. Guerreiro pode escolhê-lo como talento adicional. | Manobra condicional descrita; não realiza teste de Blefar, não escolhe alvo e não executa fintas automaticamente. |
| 59 | Foco em Arma | Proficiência com a arma escolhida e BBA +1. +1 em todas as jogadas de ataque com a arma escolhida. Pode ser escolhido várias vezes para armas diferentes, sem acumular na mesma. Também pode escolher ataque desarmado, agarrar ou raio (se conjurador). | Bônus passivo +1 no ataque, aplicado pelo resolvedor à linha da arma correspondente. Proficiência e BBA +1 permanecem requisitos. O validador reconhece raio para conjuradores arcanos/divinos suportados. Mantido `engine_status=ready`. |
| 60 | Foco em Arma Maior | Proficiência com a arma escolhida, Foco em Arma com a mesma arma e guerreiro de 8º nível. +1 em todas as jogadas de ataque com a arma escolhida, acumulando com Foco em Arma. Pode ser escolhido várias vezes para armas diferentes, sem acumular na mesma. | Corrigido requisito ausente `weapon_proficiency_required=true`. Bônus passivo +1 soma ao de Foco em Arma, totalizando +2 na linha da arma escolhida. Mantido `engine_status=ready`. |

### Implementação e dados

- Atualizado `ficha.html` com notas de Expulsão Aprimorada, Familiar Aprimorado, Fintar Aprimorado, Foco em Arma e Foco em Arma Maior.
- Atualizado `tests/mage-creation-corrections.test.js`: soma +2 de ataque com Foco em Arma e Foco em Arma Maior; seleção de arma/proficiência; BBA +1; classe e nível de guerreiro 8; correspondência de arma com Foco em Arma; suporte a raio para conjuradores; habilidade especial de expulsar/repreender; pré-requisitos de Fintar Aprimorado e Familiar Aprimorado.
- Expulsão Aprimorada: requisito textual corrigido para “habilidade de expulsar ou repreender criaturas”; estruturado +1 nível efetivo apenas para determinar efeitos da habilidade, sem usos adicionais.
- Familiar Aprimorado: a tendência do personagem já é armazenada em `identity.alignment` e persistida como `tendencia`. A justificativa e o requisito dinâmico foram corrigidos para indicar a limitação real: falta validação de compatibilidade e catálogo estruturado dos familiares aprimorados. O bloqueio permanece intencional.
- Fintar Aprimorado: ativação condicional como ação de movimento; descrições com quebras de linha reais.
- Foco em Arma Maior: corrigido `weapon_proficiency_required=true`, mantendo Foco em Arma com a mesma opção e guerreiro nível 8.
- Foco em Arma e Foco em Arma Maior: bônus passivos +1 cada são somados pelo resolvedor `dnd35WeaponFeatBonuses`; testes confirmaram +2 na arma escolhida, 0 em outra arma e nenhum bônus de dano.
- Nenhum nível de personagem, uso de expulsão, familiar, manobra ou ataque é alterado automaticamente.

### Testes e validação

- **Static validation:** 229 aprovados, 0 falhas, no commit `011a4a112cbf54934a55915550faa8c027f51b23`.
- **Validate application JavaScript:** sucesso no commit `b7f3c1fb9a5b04bb9f09bd0f7da514957be22ace`.
- **Public pages smoke test:** sucesso no commit `b7f3c1fb9a5b04bb9f09bd0f7da514957be22ace`.
- Deploy do GitHub Pages para o HEAD mais recente estava na fila; build Android ainda estava em andamento na última conferência.

### Resultado acumulado

**60 de 110 talentos analisados individualmente.** Neste lote, Foco em Arma e Foco em Arma Maior são bônus passivos de ataque já resolvidos na linha da arma. Expulsão Aprimorada, Familiar Aprimorado e Fintar Aprimorado permanecem condicionais; Familiar Aprimorado está bloqueado até haver validação de tendência e catálogo de opções.

### Próximo lote — posições 61–65

1. Foco em Magia
2. Foco em Magia Maior
3. Foco em Perícia
4. Forjar Anel
5. Fortitude Maior

Continuar pela ordem do catálogo, verificar bônus de CD por escola, bônus de perícia, criação de anéis e resistência; testar passivos e não automatizar crafting ou decisões de combate.


## Auditoria de talentos — lote 11 (posições 61–65; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 61 | Foco em Magia | Sem pré-requisitos. Escolhe uma escola; +1 na CD dos testes de resistência contra magias dessa escola. Pode ser escolhido várias vezes para escolas diferentes; não acumula na mesma. | O cálculo de CD nos cartões de magia do Mago já soma +1 para a escola escolhida. Mantido `engine_status=ready`; a aplicação nas fichas de outras classes conjuradoras aguarda validação dos respectivos cartões de magia. |
| 62 | Foco em Magia Maior | Foco em Magia na mesma escola. +1 adicional na CD das magias dessa escola, acumulando com Foco em Magia (total +2). Pode ser escolhido várias vezes para escolas diferentes, sem acumular na mesma. | O cálculo de CD do Mago já soma +1 adicional quando ambos os talentos foram escolhidos para a mesma escola. Mantido `engine_status=ready`; outras classes conjuradoras ainda precisam de validação. |
| 63 | Foco em Perícia | Sem pré-requisitos. +3 em testes da perícia escolhida; se possuir 10 ou mais graduações nela, o bônus aumenta para +6. Pode ser escolhido várias vezes para perícias diferentes; não acumula na mesma. | Corrigida descrição PT-BR e implementado limite dinâmico nos resolvedores da ficha salva e criação do Mago: +3 com até 9 graduações e +6 a partir de 10. Testes específicos confirmaram os dois limites. Mantido `engine_status=ready`. |
| 64 | Forjar Anel | Nível de conjurador 12º. Permite criar anéis mágicos cujos pré-requisitos específicos sejam atendidos e reparar anéis quebrados que o personagem poderia criar. Criação: 1 dia por 1.000 PO, matérias-primas = metade do preço, XP = 1/25. Reparação custa metade do tempo, materiais e XP. Custos adicionais de componentes/XP também se aplicam. | Permissão condicional de criação/reparação; não há catálogo nem processo de crafting automático. Mantido `needs_review`. |
| 65 | Fortitude Maior | Sem pré-requisitos. +2 em todos os testes de resistência de Fortitude. | Bônus passivo de +2 já aplicado pelo resolvedor da ficha ao total de Fortitude, sem alterar Constituição ou progressão da classe. Teste específico confirmou que não afeta Reflexos. Mantido `engine_status=ready`. |

### Implementação e dados

- Atualizado `ficha.html` e `mage-creation-v2.js` para que Foco em Perícia use as graduações atuais: valor-base +3 e valor +6 quando a perícia alcança 10 graduações.
- Atualizado `tests/mage-creation-corrections.test.js`: teste de Foco em Perícia com 9 e 10 graduações nos dois resolvedores; CD de Foco em Magia e Foco em Magia Maior por escola; bônus de Fortitude Maior; pré-requisitos de Foco em Magia Maior e Forjar Anel.
- Corrigida a descrição PT-BR de Foco em Perícia para incluir o aumento de +6 a partir de 10 graduações.
- Foco em Magia e Foco em Magia Maior receberam `mechanics.activation=passive` e efeitos parametrizados por escola; os cartões de magia do Mago usam `dnd35SpellDcBonuses` para somar +1 e +1 quando os dois talentos são escolhidos para a mesma escola.
- Foco em Perícia recebeu `rank_thresholds` no efeito: `minimum_ranks=10`, `value=6`; o resolvedor da ficha lê `state.sheet.pericias` e o resolvedor da criação consulta as graduações atuais.
- Forjar Anel recebeu ativação e permissão condicional de criação/reparação com custos e tempos estruturados; não há execução automática.
- Fortitude Maior mantém efeito passivo `stat=fortitude`, `value=2`; testes confirmaram que o bônus entra apenas no total de Fortitude.
- Descrição de Foco em Magia Maior e Forjar Anel normalizada para quebras de linha reais.
- Limitação registrada: o bônus de CD por escola está conectado aos cartões do Mago; as fichas/cartões de outras classes conjuradoras ainda precisam passar pela mesma validação quando forem implementados. Não afirmar cobertura universal ainda.

### Testes e validação

- **Static validation:** 234 aprovados, 0 falhas, no commit `28c23211c9bf0fef36146e149f94a2f15e10aa6e`.
- **Validate application JavaScript:** sucesso no commit `dde8be5ccebbd923e1bf5ab43888d8189682b566`.
- **Public pages smoke test:** sucesso no commit `dde8be5ccebbd923e1bf5ab43888d8189682b566`.
- Deploy do GitHub Pages e build Android do HEAD mais recente ainda estavam em andamento na última conferência.

### Resultado acumulado

**65 de 110 talentos analisados individualmente.** Foco em Magia, Foco em Magia Maior, Foco em Perícia e Fortitude Maior têm efeitos passivos resolvidos (CD de magia do Mago, perícia com limiar dinâmico e Fortitude). Forjar Anel permanece uma permissão de criação manual.

### Próximo lote — posições 66–70

1. Furtivo
2. Iniciativa Aprimorada
3. Investida Montada Poderosa
4. Investigador
5. Liderança

Continuar pela ordem do catálogo, verificar bônus de perícia/iniciativa, combate montado, habilidades de investigação e o sistema narrativo de Liderança; manter escolhas e efeitos condicionais sob controle manual.


## Auditoria de talentos — lote 12 (posições 66–70; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 66 | Furtivo | Sem pré-requisitos. +2 em Esconder-se e Mover-se Silenciosamente. | Bônus passivos aplicados automaticamente aos totais das duas perícias, sem alterar graduações. Corrigida a descrição PT-BR de “Furtividade” para o nome da perícia SRD “Mover-se Silenciosamente”. Mantido `engine_status=ready`. |
| 67 | Iniciativa Aprimorada | Sem pré-requisitos. +4 nos testes de iniciativa. | Bônus já implementado no resolvedor de iniciativa; teste confirmou +4 apenas em iniciativa. Mantido `engine_status=implemented`. |
| 68 | Investida Montada Poderosa | Cavalgar 1 graduação, Combate Montado e Ataque em Movimento Montado. Durante investida montada, dobra o dano com arma corpo a corpo ou triplica com lança. | Requisitos e multiplicadores estruturados; só se aplicam durante investida montada. Não executar investida nem multiplicar dano manualmente. Mantido `needs_review`. Corrigido o nome do pré-requisito para “Ataque em Movimento Montado”. |
| 69 | Investigador | Sem pré-requisitos. +2 em Obter Informação e Procurar. | Bônus passivos aplicados automaticamente aos totais das duas perícias, sem alterar graduações. Mantido `engine_status=ready`. |
| 70 | Liderança | Nível de personagem 6º. Permite atrair aliado e seguidores conforme pontuação de Liderança (nível + modificador de Carisma + modificadores de reputação/condição) e tabela SRD. Aliado deve estar pelo menos dois níveis abaixo do líder; seguidores costumam estar cinco ou mais níveis abaixo. | Regra estruturada como permissão narrativa. O Mestre/jogador decide PdMs, quantidade, tendência, classe, comportamento e XP; a ficha não cria personagens, distribui XP ou controla seguidores. Mantido `needs_review`. |

### Implementação e dados

- Atualizado `ficha.html` com notas de Furtivo, Iniciativa Aprimorada, Investigador, Investida Montada Poderosa e Liderança.
- Atualizados os testes em `tests/mage-creation-corrections.test.js`: bônus de Furtivo/Investigador nos resolvedores da ficha e criação; +4 de Iniciativa Aprimorada; pré-requisitos de Investida Montada Poderosa; nível mínimo de Liderança; validação das notas.
- Furtivo: confirmados IDs `esconder_se` e `mover_silenciosamente`; testes específicos confirmaram +2 em ambas e nenhum bônus em Avaliação.
- Investigador: confirmados IDs `srd35_skill_gather_information` (Obter Informação) e `procurar`; testes específicos confirmaram +2 em ambas e nenhum bônus em Avaliação.
- Iniciativa Aprimorada: mantido efeito `stat=initiative`, `value=4`, `engine_status=implemented`; teste confirmou que o bônus não contamina Fortitude.
- Investida Montada Poderosa: ativação condicional durante investida montada, com dano ×2 para arma corpo a corpo e ×3 para lança; requisitos de Cavalgar, Combate Montado e Ataque em Movimento Montado confirmados. A palavra “Investida Montada” foi corrigida no pré-requisito para “Ataque em Movimento Montado”.
- Liderança: ativação condicional e permissão de recrutamento estruturadas; não automatizar pontuação final, criação de PdMs, tabela, XP ou comportamento.
- Furtivo e Investigador permanecem `ready` porque seus bônus passivos são resolvidos em ficha e criação. Investida Montada Poderosa e Liderança permanecem `needs_review` por dependerem de ações/decisões narrativas.

### Testes e validação

- **Static validation:** 238 aprovados, 0 falhas, no commit `db15690929f4ca1666370ff334d3dcdddd886ae2`.
- **Validate application JavaScript:** sucesso no commit `393744906b0f8fe070af439d599e21603225cf0e`.
- Public pages smoke test e deploy do GitHub Pages para o HEAD mais recente ainda estavam em andamento na última conferência; build Android também permanece em andamento.

### Resultado acumulado

**70 de 110 talentos analisados individualmente.** Furtivo e Investigador são bônus passivos de perícia já resolvidos; Iniciativa Aprimorada está implementado; Investida Montada Poderosa e Liderança continuam sob controle manual.

### Próximo lote — posições 71–75

1. Maestria em Magia
2. Magia Natural
3. Magia Silenciosa
4. Magia sem Gestos
5. Maximizar Magia

Continuar pela ordem do catálogo, verificar benefícios de metamagia e conjuração, requisitos de forma selvagem e aplicação dos talentos sem automatizar escolhas de magia.


## Auditoria de talentos — lote 13 (posições 71–75; 2026-12-12)

### Talentos analisados individualmente

| # | Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|---|
| 71 | Maestria em Magia | Mago de 1º nível. Cada escolha permite selecionar uma quantidade de magias já conhecidas igual ao modificador de Inteligência; essas magias podem ser preparadas sem consultar o grimório. Pode ser escolhido várias vezes. | O código da ficha salva já consegue exibir IDs de magias dominadas gravados no parâmetro do talento, mas a criação ainda não possui etapa de seleção/persistência dessas magias após a escolha do grimório. Adicionado bloqueio dinâmico para não permitir escolher o talento sem registrar o benefício. Não automatizar preparação. |
| 72 | Magia Natural | SAB 13 e Forma Selvagem. Permite completar componentes verbais e gestuais em Forma Selvagem por ruídos/gestos e usar componentes materiais/focos incorporados à forma. Não concede fala nem permite usar itens mágicos incompatíveis com a forma. | Corrigido requisito ausente `sab_min=13`. Permissão condicional documentada; não conjurar automaticamente. |
| 73 | Magia Silenciosa | Sem pré-requisitos. Remove componentes verbais e usa espaço de magia um nível acima. Magias sem componentes verbais não são afetadas. Magias de Bardo não podem ser modificadas por este talento. | Metamagia estruturada com exceção de Bardo; escolha e aplicação permanecem manuais. |
| 74 | Magia sem Gestos | Sem pré-requisitos. Remove componentes somáticos e usa espaço de magia um nível acima. Magias sem componentes somáticos não são afetadas. | Metamagia estruturada; escolha e aplicação permanecem manuais. |
| 75 | Maximizar Magia | Sem pré-requisitos. Maximiza efeitos variáveis e numéricos; não afeta testes de resistência, jogadas resistidas nem magias sem variáveis aleatórias. Usa espaço de magia três níveis acima. Com Potencializar Magia, aplica o resultado máximo mais metade do resultado normal. | Metamagia estruturada com custo de espaço +3 e exceções; escolha e cálculo permanecem manuais. |

### Implementação e dados

- Atualizado `public.srd_feats` com ativação e efeitos para Maestria em Magia, Magia Natural, Magia Silenciosa, Magia sem Gestos e Maximizar Magia.
- Maestria em Magia: requisito textual traduzido para “Mago de 1º nível”; mantida repetibilidade; adicionado `dynamic_prerequisites` para bloquear seleção até existir UI que escolha e persista magias dominadas do grimório. O motivo é limitação do fluxo, não pré-requisito de regra.
- Magia Natural: corrigido o requisito ausente `sab_min=13`; mantida exigência de Forma Selvagem. A descrição PT-BR foi normalizada com quebras de linha reais.
- Magia Silenciosa: efeito remove componente verbal e ocupa espaço +1; exceção de magias de Bardo registrada.
- Magia sem Gestos: efeito remove componente somático e ocupa espaço +1; magias sem componente somático não são afetadas.
- Maximizar Magia: efeito maximiza valores numéricos variáveis, ocupa espaço +3, não altera testes de resistência/jogadas resistidas/magias sem variáveis aleatórias; combinação com Potencializar Magia registrada.
- Atualizado `ficha.html` com notas completas para Magia Natural e as três metamagias; a nota de Maestria em Magia agora informa quando a seleção de magias dominadas ainda não foi registrada.
- Atualizado `tests/mage-creation-corrections.test.js` para verificar o bloqueio de Maestria em Magia até existir seleção de magias dominadas, SAB 13 e Forma Selvagem para Magia Natural, elegibilidade das três metamagias sem pré-requisitos e notas/exceções.
- Nenhum talento deste lote automatiza escolha de magias, preparação, componentes, forma selvagem ou resultados numéricos de conjuração.

### Testes e validação

- **Static validation:** 241 aprovados, 0 falhas, no commit `4670a625396483281e68a05e1c628cd04ea34295`.
- **Validate application JavaScript:** sucesso no commit `1ba55020516ea3f9e48e04e1e56956b201845734`.
- Public pages smoke test, deploy do GitHub Pages e build Android para o HEAD mais recente ainda estavam em andamento na última conferência.

### Resultado acumulado

**75 de 110 talentos analisados individualmente.** Nenhum talento deste lote foi marcado como pronto: Maestria em Magia precisa de seleção/persistência de magias dominadas; Magia Natural depende de Forma Selvagem; Magia Silenciosa, Magia sem Gestos e Maximizar Magia continuam metamagias manuais.

### Próximo lote — posições 76–80

1. Mobilidade
2. Mãos Leves
3. Negociador
4. Penetração Mágica
5. Penetração de Magia Maior

Continuar pela ordem do catálogo, conferir bônus de defesa/perícias e penetração de resistência à magia; manter ações e decisões manuais.


## Auditoria de talentos — lote 14 (cinco talentos seguintes após o lote 13; 2026-12-12)

### Talentos analisados individualmente

| Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|
| Mãos Leves | Sem pré-requisitos. +2 em Prestidigitação e Usar Cordas. | Bônus passivos aplicados automaticamente aos totais das duas perícias, sem alterar graduações. IDs conferidos: `prestidigitacao` e `srd35_skill_use_rope`. `engine_status=ready`. |
| Negociador | Sem pré-requisitos. +2 em Diplomacia e Sentir Motivação. | Bônus passivos aplicados automaticamente aos totais das duas perícias, sem alterar graduações. IDs conferidos: `diplomacia` e `sentir_motivacao`. `engine_status=ready`. |
| Mobilidade | DES 13 e Esquiva. +4 de bônus de esquiva na CA contra ataques de oportunidade provocados ao sair de uma área ameaçada ou mover-se dentro dela. Bônus de esquiva acumulam; perde-se quando o personagem perde o bônus de DES na CA. | Requisitos estruturados com DES 13 e talento Esquiva. Benefício condicional documentado; não aplicar +4 à CA geral/permanente nem automatizar ataque de oportunidade. `engine_status=needs_review`. |
| Penetração Mágica | Sem pré-requisitos. +2 em testes de nível de conjurador (1d20 + nível de conjurador) para superar Resistência à Magia. | Efeito passivo `stat=spell_penetration`, +2. O resolvedor SQL `priv.srd_spell_penetration_feat_bonus(character_id)` soma os efeitos passivos dos talentos ativos e não altera o nível de conjurador para outros fins. `engine_status=ready`. |
| Penetração de Magia Maior | Exige Penetração Mágica. +2 adicional nos testes de nível de conjurador para superar Resistência à Magia; acumula com Penetração Mágica, total +4. | Requisito estruturado por ID `srd35_feat_spell_penetration`; efeito passivo adicional +2 somado pelo mesmo resolvedor SQL. `engine_status=ready`. |

### Implementação e dados

- Atualizado `ficha.html` com notas para os cinco talentos.
- Atualizado `mage-creation-v2.js` para aplicar bônus passivos de Mãos Leves e Negociador aos totais das perícias na criação, sem alterar graduações.
- Confirmados no catálogo os registros e IDs de Prestidigitação, Usar Cordas, Diplomacia e Sentir Motivação.
- Confirmado o requisito de Mobilidade: DES 13 e Esquiva; a condição de +4 CA é exclusivamente contra ataques de oportunidade provocados por movimento.
- Confirmados no Supabase os efeitos passivos `spell_penetration +2` de Penetração Mágica e Penetração de Magia Maior. O segundo exige o primeiro.
- Inspecionada a definição de `priv.srd_spell_penetration_feat_bonus(text)`: agrega por talento os efeitos passivos ativos com `engine_status` ready/implemented, evitando somar duplicatas do mesmo talento e preservando o escopo do bônus em testes contra Resistência à Magia.
- Não criar bônus permanente de CA para Mobilidade, nem modificar graduações ou nível de conjurador.

### Testes e validação

- Atualizado `tests/mage-creation-corrections.test.js` com testes dos bônus de Mãos Leves e Negociador na ficha e na criação; requisitos de Mobilidade e Penetração de Magia Maior; notas de Mobilidade e penetração.
- Uma execução intermediária falhou por escapes de quebras de linha no teste; corrigido no commit `5d880f9c496c9a3f249cb37f97faa613f1805194`.
- **Static validation:** 244 testes aprovados, 0 falhas, no HEAD `5d880f9c496c9a3f249cb37f97faa613f1805194`.
- **Validate application JavaScript**, **Public pages smoke test** e **Build Android APK**: sucesso no commit funcional `c8041e0af1ebc306c09b991fee0dc5c80629dc2d`.
- **GitHub Pages build/deploy:** sucesso no HEAD `5d880f9c496c9a3f249cb37f97faa613f1805194`.

### Resultado acumulado

**80 de 110 talentos analisados individualmente.** Mãos Leves, Negociador, Penetração Mágica e Penetração de Magia Maior têm bônus passivos conectados aos totais/ao resolvedor apropriado. Mobilidade permanece condicional porque o +4 depende de um ataque de oportunidade provocado por movimento; não deve ser somado à CA geral.

### Próximo lote — cinco talentos seguintes

1. Persuasivo
2. Potencializar Magia
3. Proficiência com Arma Marcial
4. Proficiência com Armadura (Leve)
5. Proficiência com Armadura (Média)

Prosseguir pela leitura das fontes SRD, conferir requisitos e exceções de classe, e avaliar se cada benefício altera algum campo passivo da ficha ou apenas autoriza proficiência/metamagia. Não ampliar o escopo para automatizar ataques ou conjuração.


## Auditoria de talentos — lote 15 (cinco talentos seguintes; 2026-12-12)

### Talentos analisados individualmente

| Talento | Pré-requisitos e benefício conferidos no SRD | Tratamento na ficha |
|---|---|---|
| Persuasivo | Sem pré-requisitos. +2 em todos os testes de Blefar/Enganação e Intimidar. | Efeitos passivos estruturados para `skill:enganacao` e `skill:intimidacao`; adicionada nota à ficha e teste dos bônus nos resolvedores da criação e ficha salva. `engine_status=ready`. |
| Potencializar Magia | Sem pré-requisitos. Aumenta em 50% todos os efeitos variáveis e numéricos; não afeta testes de resistência, jogadas resistidas ou magias sem variáveis aleatórias. Ocupa espaço de magia dois níveis acima. | Metamagia estruturada com multiplicador 1,5, exclusões e incremento de espaço +2. Escolha da magia, aplicação e espaço continuam manuais; não modificar a magia original nem o nível de conjurador. `engine_status=needs_review`. |
| Proficiência com Arma Marcial | Sem pré-requisitos. Escolha uma arma marcial específica; pode ser escolhido várias vezes, cada vez para uma arma diferente. Permite realizar ataques normalmente com a arma escolhida. Bárbaros, guerreiros, paladinos e patrulheiros já têm todas as armas marciais; clérigo do domínio da Guerra recebe a arma favorita da divindade se marcial. | A criação já grava a arma selecionada em `proficiencias.armas`; a ficha salva recupera essa proficiência. Teste confirma a persistência no resumo de proficiências. Mantido `needs_review` até validar a remoção da penalidade de −4 em ataques com arma não proficiente no cálculo exibido. |
| Proficiência com Armadura (Leve) | Sem pré-requisitos. Com proficiência, a penalidade de armadura aplica-se apenas a Equilíbrio, Escalar, Arte da Fuga, Esconder-se, Saltar, Mover-se Silenciosamente, Prestidigitação e Acrobacia. Sem proficiência, aplica-se também às jogadas de ataque e a todas as perícias que envolvem movimento, incluindo Cavalgar. Todas as classes exceto Mago, Feiticeiro e Monge recebem automaticamente. | O Mago não recebe automaticamente; a seleção é gravada e recuperada na lista de proficiências. A regra completa de penalidade para não proficientes ainda não está integrada aos ataques/perícias de movimento; manter `needs_review`. |
| Proficiência com Armadura (Média) | Exige Proficiência com Armadura (Leve). Concede proficiência média e leve. Bárbaros, bardos, clérigos, druidas, guerreiros e paladinos recebem automaticamente; patrulheiros também têm proficiência média por classe. | A validação exige a proficiência leve antes de liberar a média; a ficha registra ambas. A integração completa das penalidades de não proficiência permanece pendente; manter `needs_review`. |

### Implementação e dados

- Atualizado `ficha.html` com notas de Persuasivo, Potencializar Magia e proficiências com armas/armaduras.
- Atualizado `tests/mage-creation-corrections.test.js`: bônus de Persuasivo +2 em Enganação e Intimidação na criação e ficha salva; seleção de arma marcial e proficiências de armadura no resumo; bloqueio de Proficiência com Armadura (Média) sem Proficiência com Armadura (Leve); notas de todos os talentos.
- Supabase: Persuasivo atualizado com ativação passiva e `engine_status=ready`; Potencializar Magia recebeu efeito metamagico estruturado e permanece `needs_review`; Proficiência com Arma Marcial recebeu permissão parametrizada por arma; Proficiências com Armadura (Leve/Média) receberam permissões estruturadas e notas sobre concessões automáticas e pendências.
- Contagem verificada no Supabase: 110 registros; 30 `ready`, 1 `implemented`, 79 `needs_review`.
- Achado transversal: `dnd35RenderSkills` aplica a penalidade de armadura às perícias marcadas com `penalidade_armadura`, mas não diferencia personagem proficiente de não proficiente nem aplica a penalidade a todas as perícias de movimento/ataques quando não proficiente. A correção deve ser tratada como pendência da integração de proficiências, sem presumir que a mera gravação do talento já aplica a regra completa.

### Testes e validação

- Uma primeira execução revelou falhas nas novas asserções de VM/contagem/notas; corrigidos os escapes de quebra de linha, a comparação de arrays entre contextos e as expressões regulares. Não foram alteradas expectativas de regra para mascarar falhas.
- **Static validation:** 246 testes aprovados, 0 falhas, no commit `01a2ee04ac8ed09119e7f36b5f905e138af83371`.
- **Validate application JavaScript**, **Public pages smoke test** e **Build Android APK**: sucesso no commit de código `7208573b1349ffb7875c8620a0a757e3003acc8e`.
- GitHub Pages: build e deploy concluídos com sucesso no commit `01a2ee04ac8ed09119e7f36b5f905e138af83371`.

### Resultado acumulado

**85 de 110 talentos analisados individualmente.** Persuasivo está pronto como bônus passivo de perícia. Potencializar Magia continua metamagia manual. Os três talentos de proficiência têm seleção/registro descritos, mas permanecem `needs_review` até a integração completa da penalidade de não proficiência ser testada nos valores de ataque e perícias.

### Próximo lote — cinco talentos seguintes

1. Proficiência com Armadura (Pesada)
2. Prontidão
3. Punho Atordoante
4. Rastrear
5. Recarga Rápida

Conferir os pré-requisitos e as exceções de classe/nível; em especial, verificar se Proficiência com Armadura (Pesada) depende da proficiência média e leve e quais classes a recebem automaticamente. Não automatizar ações de combate de Punho Atordoante nem rastreamento narrativo.


## Lote 16 — 2026-12-12 — 90/110 talentos analisados

### Talentos conferidos individualmente
1. **Proficiência com Armadura (Pesada)** — exige Proficiência com Armadura (Leve) e (Média); concede proficiência nos três graus. Guerreiros, paladinos e clérigos recebem automaticamente. A ficha do Mago já reconhece a seleção e registra os três graus; a integração geral das penalidades por não proficiência continua pendente. **Status: needs_review**, sem declarar aplicação completa.
2. **Prontidão** — não possui pré-requisitos; concede +2 em Ouvir e Observar. O mestre de familiar também recebe o benefício quando o familiar está a até 1,5 m. O fluxo ativo de criação do Mago já possui `alertnessSkillBonus`, que aplica o bônus do talento ou a condição do familiar, e o inclui no detalhamento das perícias. **Status do catálogo: ready**; requer confirmação visual em ficha salva/mesa.
3. **Punho Atordoante** — exige DES 13, SAB 13, Ataque Desarmado Aprimorado e BBA +8. Deve ser declarado antes do ataque; só produz o teste de Fortitude após acerto com ataque desarmado. CD = 10 + metade do nível de personagem + modificador de SAB; 1 uso diário por quatro níveis (regra especial para monge), no máximo uma vez por rodada. Constructos, limos, plantas, mortos-vivos, incorpóreos e criaturas imunes a acertos críticos não podem ser atordoados. **Status: needs_review**; resolução/contador ficam manuais, sem automatizar combate.
4. **Rastrear** — não possui pré-requisitos; permite seguir rastros com Sobrevivência mesmo quando a CD excede 10. CDs-base: terreno muito macio 5, macio 10, firme 15 e duro 20; há modificadores por tamanho, quantidade, tempo, chuva, neve e visibilidade. Deslocamento: metade da velocidade; velocidade normal com –5; até o dobro com –20. Repetição após falha: 1 hora ao ar livre ou 10 minutos em ambiente interno. Ranger recebe automaticamente; não rastreia criaturas sob Caminhar sem Deixar Rastros. **Status: needs_review**; é procedimento contextual de exploração, controlado pelo Mestre.
5. **Recarga Rápida** — exige proficiência com o tipo de besta escolhido; escolha entre besta de mão, leve ou pesada e pode ser repetida para tipos diferentes. Recarga vira ação livre (mão/leve) ou ação de movimento (pesada), ainda provoca ataque de oportunidade; bestas de mão/leves permitem disparos em ataque total como arco. **Status: needs_review**; seleção de tipo e requisito de proficiência já estão estruturados; execução da ação permanece manual.

### Implementação e arquivos
- `ficha.html`: incluídas notas explicativas dos cinco talentos para consulta da ficha salva, preservando o modelo visual existente.
- `tests/mage-creation-corrections.test.js`: adicionados testes para bônus de Prontidão/familiar, pré-requisitos e registro de proficiência pesada, restrições de Punho Atordoante e validação do parâmetro de Recarga Rápida.
- Supabase `srd_feats`: mechanics estruturado para Proficiência com Armadura (Pesada), Punho Atordoante, Rastrear e Recarga Rápida; mantidos como `needs_review` porque os efeitos são permissões/ações manuais ou dependem da integração de penalidades. Prontidão já estava `ready` com bônus passivos estruturados.
- Consulta de verificação confirmou os cinco registros, pré-requisitos, efeitos e status no catálogo.
- A tentativa inicial de UPDATE apontou que `review_reason` é campo dentro de `mechanics`, não coluna independente; a atualização foi refeita corretamente e a consulta posterior confirmou os dados.

### Testes e publicação
- Static validation: **250 aprovados, 0 falhas** no commit `9e51955747fa611ccb39ae51028c9815e11a50c9`. A primeira execução falhou porque os testes novos concatenavam separadores de linha escapados incorretamente; corrigido no commit `9e51955747fa611ccb39ae51028c9815e11a50c9` e reexecutado com sucesso.
- O código funcional de criação não precisou ser alterado neste lote: Prontidão e proficiência pesada já eram reconhecidas no fluxo do Mago. O arquivo `ficha.html` recebeu apenas descrições/observações adicionais.
- Validação manual pendente: abrir ficha salva de Mago e conferir o +2 de Prontidão em Ouvir/Observar com familiar próximo; conferir apresentação das notas dos cinco talentos; não há automatização de ações de combate ou rastreamento.

### Próximo lote
1. Reflexos de Combate
2. Reflexos Rápidos
3. Resistência
4. Saque Rápido
5. Sucesso Decisivo Aprimorado

## Lote 17 — 2026-12-12 — 95/110 talentos analisados

### Talentos conferidos individualmente
1. **Reflexos de Combate** — sem pré-requisitos. Permite ataques de oportunidade adicionais por rodada em quantidade igual ao modificador de Destreza e permite ataques de oportunidade mesmo quando desprevenido. Não concede ataques adicionais quando o modificador de Destreza é zero ou negativo; não permite ao Ladino usar Oportunista mais de uma vez por rodada. **Status: needs_review**; é benefício condicional de combate e os ataques/contador continuam manuais.
2. **Reflexos Rápidos** — sem pré-requisitos. +2 em todos os testes de resistência de Reflexos. **Status: ready**; bônus passivo estruturado no catálogo e aplicado pelo resolvedor de resistências. A ficha salva agora também explica a aplicação.
3. **Resistência** — sem pré-requisitos. +4 apenas em testes específicos: Natação para resistir a dano não letal; Constituição para continuar correndo, marcha forçada, prender a respiração e evitar dano não letal por fome/sede; Fortitude para evitar dano não letal por calor/frio e resistir a dano por sufocamento. Permite dormir com armadura leve ou média sem ficar fatigado. Patrulheiro recebe automaticamente no 3º nível. **Status: needs_review**; os bônus são contextuais e não devem contaminar os totais gerais de perícia ou Fortitude.
4. **Saque Rápido** — exige BBA +1. Sacar arma é ação livre; sacar arma escondida é ação de movimento; permite arremessar armas na cadência normal de ataques de um arco. **Status: needs_review**; pré-requisito BBA estruturado; economia de ações e ataques permanecem manuais.
5. **Sucesso Decisivo Aprimorado** — exige proficiência com a arma escolhida e BBA +8. Dobra a margem de ameaça dessa arma; pode ser escolhido novamente para outra arma, mas não acumula com outros efeitos que ampliem a margem. **Status: needs_review**; parâmetros e pré-requisitos estão estruturados, mas a margem de ameaça deve ser aplicada somente à arma selecionada e o cálculo/execução de ataques continua manual.

### Implementação e dados
- `ficha.html`: adicionadas notas de Reflexos de Combate e Reflexos Rápidos; detalhada a limitação contextual de Resistência, o BBA de Saque Rápido e a arma específica de Sucesso Decisivo Aprimorado. Nenhum ataque, ação ou resultado de combate foi automatizado.
- `tests/mage-creation-corrections.test.js`: novo teste de presença e precisão das cinco notas. Uma primeira execução falhou por quebra de linha escapada incorretamente e por uma asserção de texto que dependia da redação anterior; ambos corrigidos sem alterar as regras esperadas.
- Supabase `public.srd_feats`: mechanics estruturado para Reflexos de Combate (permissões condicionais de ataques de oportunidade), Resistência (bônus contextuais +4 e permissão para dormir com armadura leve/média), Saque Rápido (ações de sacar arma e cadência de armas arremessadas) e Sucesso Decisivo Aprimorado (multiplicador de margem de ameaça para arma parametrizada). Todos permanecem `needs_review` por dependerem de contexto/ações manuais. Reflexos Rápidos já estava `ready`, sem alteração de status.
- Consulta de verificação no Supabase confirmou os cinco registros, pré-requisitos, efeitos e estados. Bônus de Resistência não são aplicados ao total geral de Fortitude/Natação; não há falso bônus passivo.

### Testes e publicação
- **Static validation:** 251 testes aprovados, 0 falhas no commit `4196de01b5d1e8f62d246c0775a9cbc29662592c`.
- **Validate application JavaScript:** sucesso no commit `8abab50726a9686f7109663b0dd6919195cf1acf`.
- **Public pages smoke test**, **Build Android APK** e deploy do GitHub Pages estavam em execução na última conferência; registrar resultado final quando concluírem.
- A validação automatizada não substitui conferir visualmente uma ficha salva na mesa.

### Próximo lote — posições seguintes no catálogo
1. Tenacidade
2. Tiro à Queima-Roupa
3. Tiro em Movimento
4. Tiro Longo
5. Tiro Preciso

## Lote 18 — 2026-12-12 — 100/110 talentos analisados

### Talentos conferidos individualmente
1. **Tenacidade** — sem pré-requisitos. Concede +3 PV máximos por escolha e pode ser selecionado várias vezes; os efeitos se acumulam. **Status: ready**; bônus passivo integrado à criação e à ficha salva, e o trigger de banco atualiza PV máximos por cópia (testes transacionais prévios confirmaram +3 e +6 PV para uma e duas cópias).
2. **Tiro à Queima-Roupa** — sem pré-requisitos. +1 nas jogadas de ataque e dano com armas à distância contra alvos a até 9 m. **Status: ready**; efeitos condicionais já estruturados e resolvidos pelo servidor apenas quando o alvo está dentro do alcance. Não converter em bônus global.
3. **Tiro em Movimento** — exige DES 13, Esquiva, Mobilidade, Tiro à Queima-Roupa e BBA +4. Ao usar a ação de ataque com arma à distância, permite mover antes e depois do ataque, desde que a distância total não exceda o deslocamento. **Status: needs_review**; é uma permissão de sequência de ações e permanece manual, incluindo movimento e ataques de oportunidade.
4. **Tiro Longo** — exige Tiro à Queima-Roupa. Aumenta em 50% o incremento de alcance de armas de projétil e dobra o incremento de armas arremessadas. **Status: needs_review**; alcance depende do tipo de arma e permanece anotação/manual até existir cálculo contextual confiável.
5. **Tiro Preciso** — exige Tiro à Queima-Roupa. Remove a penalidade padrão de –4 ao atacar à distância um oponente engajado em combate corpo a corpo. **Status: needs_review**; o efeito condicional +4 está estruturado, mas a mesa ainda não dispõe de estado confiável de engajamento do alvo. Não inferir engajamento apenas pela proximidade dos tokens.

### Implementação e dados
- `ficha.html`: incluídas notas para Tenacidade, Tiro à Queima-Roupa e Tiro Preciso; detalhado o requisito/uso de Tiro em Movimento. A nota existente de Tiro Longo foi mantida.
- `tests/mage-creation-corrections.test.js`: adicionado teste para presença e precisão das cinco notas; cobertura de Tenacidade e bônus condicionais já existente foi preservada.
- Supabase `public.srd_feats`: Tiro Longo recebeu efeitos estruturados para incremento de alcance de armas de projétil (×1,5) e arremessadas (×2), mantendo `needs_review`; Tiro em Movimento recebeu permissão estruturada para movimento antes/depois do ataque, com limite de deslocamento e regras normais de ataques de oportunidade, mantendo `needs_review`.
- Tenacidade permanece `ready` com +3 PV por cópia e repetibilidade acumulativa. Tiro à Queima-Roupa permanece `ready` com +1 ataque/dano a até 9 m. Tiro Preciso permanece `needs_review` até haver estado explícito de alvo engajado.
- Consulta de verificação confirmou os efeitos e pré-requisitos no catálogo. Nenhuma ação de combate foi automatizada.

### Testes e publicação
- **Static validation:** 252 testes aprovados, 0 falhas no commit `a45c2f2ccb8e263c237e92167adbeb983d655a95`.
- **Validate application JavaScript:** sucesso no commit `d34a6fd79be6a298ae3ba7f0165303233f5d11cc`.
- **Public pages smoke test**, **Build Android APK** e deploy GitHub Pages estavam em execução na última conferência; atualizar este registro quando terminarem.
- Testes automatizados não substituem a conferência visual da ficha salva na mesa.

### Próximo lote — posições seguintes no catálogo
1. Tiro Preciso Aprimorado
2. Tiro Rápido
3. Trespassar
4. Trespassar Maior
5. Usar Arma Exótica

## Lote 19 — 2026-12-12 — cinco talentos (posições seguintes após Tiro Preciso)

### Talentos conferidos individualmente
1. **Tiro Preciso Aprimorado** — exige DES 19, Tiro à Queima-Roupa, Tiro Preciso e BBA +11. Ataques à distância ignoram bônus de CA de cobertura inferior a total e chance de falha por ocultação inferior a total; contra um alvo em agarramento, o atacante escolhe qual envolvido atingir. Cobertura total e ocultação total continuam valendo. Patrulheiro de 11º nível com estilo de combate à distância recebe o benefício sem pré-requisitos enquanto usa armadura leve ou nenhuma. **Status: needs_review**; efeitos condicionais estruturados, mas contexto de cobertura/ocultação/agarramento e exceção de classe não são automatizados.
2. **Tiro Rápido** — exige DES 13 e Tiro à Queima-Roupa. Em ação de ataque total com arma à distância, concede um ataque adicional com o maior BBA e aplica –2 a todos os ataques da sequência. Patrulheiro de 2º nível com estilo de combate à distância recebe o benefício sem pré-requisitos quando usa armadura leve ou nenhuma. **Status: needs_review**; sequência e modificadores continuam sob controle do jogador/Mestre.
3. **Trespassar** — exige FOR 13 e Ataque Poderoso. Ao derrubar um oponente com ataque corpo a corpo, permite imediatamente um ataque adicional contra outro alvo ao alcance, com a mesma arma e o mesmo bônus de ataque; não permite passo de ajuste de 1,5 m antes do ataque adicional e só pode ocorrer uma vez por rodada. **Status: needs_review**; gatilho depende do resultado narrativo/combate e permanece manual.
4. **Trespassar Maior** — exige FOR 13, Ataque Poderoso, Trespassar e BBA +4. Funciona como Trespassar, mas remove o limite de uma vez por rodada; cada ataque adicional ainda exige derrubar outro oponente e ter outro alvo ao alcance. **Status: needs_review**; cadeia de ataques permanece manual.
5. **Usar Arma Exótica** — exige BBA +1 e escolha de uma arma exótica; pode ser escolhido novamente para armas diferentes. Espada bastarda e machado de guerra anão também exigem FOR 13. Concede proficiência apenas com a arma escolhida. **Status: needs_review**; parâmetro, repetibilidade e FOR condicional estruturados, mas a penalidade geral de –4 por não proficiência ainda precisa ser integrada aos ataques exibidos.

### Implementação e dados
- `ficha.html`: detalhadas as condições e exceções de Tiro Preciso Aprimorado, Tiro Rápido, Trespassar, Trespassar Maior e Usar Arma Exótica.
- `tests/mage-creation-corrections.test.js`: novo teste para notas dos cinco talentos, incluindo requisitos, sequência de ataques e proficiência exótica.
- Supabase `public.srd_feats`: Tiro Preciso Aprimorado recebeu permissões condicionais para cobertura/ocultação e escolha de alvo em agarramento, preservando a exceção de Patrulheiro de 11º nível; Tiro Rápido teve registrada a exceção de Patrulheiro de 2º nível com estilo de arquearia; Trespassar e Trespassar Maior receberam efeitos condicionais de ataque adicional; Usar Arma Exótica recebeu permissão parametrizada por arma. Os cinco permanecem `needs_review` porque dependem de contexto, ação manual ou integração da penalidade de não proficiência.
- Os requisitos existentes foram conferidos: Tiro Preciso Aprimorado (DES 19, talentos anteriores, BBA +11); Tiro Rápido (DES 13 e Tiro à Queima-Roupa); Trespassar (FOR 13 e Ataque Poderoso); Trespassar Maior (FOR 13, Ataque Poderoso, Trespassar e BBA +4); Usar Arma Exótica (BBA +1 e FOR 13 apenas para espada bastarda/machado de guerra anão).

### Testes e publicação
- **Static validation:** 253 testes aprovados, 0 falhas no commit `794272d0231e422f45130ce0b0b48bb16b2293dd`.
- **Validate application JavaScript** e **Public pages smoke test:** sucesso no commit funcional `cb9dd615be0dccfe9b347b50b95c530045b124a7`.
- Build Android e deploy GitHub Pages foram acompanhados junto com o lote 20; ver checkpoint para o estado mais recente.

## Lote 20 — 2026-12-12 — conclusão dos 110 talentos

### Talentos conferidos individualmente
1. **Ágil** — sem pré-requisitos. +2 em Equilíbrio e Arte da Fuga. **Status: ready**; bônus passivos já estruturados para `srd35_skill_balance` e `fuga`, e a validação agora confirma +2 nas duas perícias na criação e na ficha salva, sem alterar graduações. **Correção retroativa:** o talento constava no catálogo de 110, mas havia sido omitido da primeira tabela do lote 01; incluído nesta conferência para fechar a cobertura integral.
2. **Usar Armas Simples** — sem pré-requisitos. Concede proficiência com todas as armas simples. Bárbaro, Bardo, Clérigo, Feiticeiro, Guerreiro, Ladino, Paladino e Patrulheiro recebem automaticamente; Druida, Monge e Mago não. **Status: needs_review**; permissão de proficiência registrada, mas penalidade de –4 por não proficiência ainda depende da integração geral dos ataques.
3. **Usar Escudo de Corpo** — exige Usar Escudos. Concede proficiência com escudo de corpo; Guerreiro recebe automaticamente como talento adicional de classe. **Status: needs_review**; pré-requisito e concessão automática registrados; penalidade de escudo para não proficientes continua pendente.
4. **Usar Escudos** — sem pré-requisitos. Concede proficiência com todos os escudos. Bárbaro, Bardo, Clérigo, Druida, Guerreiro, Paladino e Patrulheiro recebem automaticamente. Sem proficiência, a penalidade de armadura do escudo aplica-se às jogadas de ataque e às perícias que envolvem movimento, incluindo Cavalgar. **Status: needs_review**; concessões e permissões estruturadas, mas penalidade geral ainda não integrada.
5. **Vontade de Ferro** — sem pré-requisitos. +2 em todos os testes de resistência de Vontade. **Status: ready**; bônus passivo estruturado e aplicado pelo resolvedor de resistências.

### Implementação e dados
- `ficha.html`: adicionadas notas de Ágil, Usar Armas Simples, Usar Escudos, Usar Escudo de Corpo e Vontade de Ferro; explicadas concessões automáticas por classe e limitações de proficiência.
- `tests/mage-creation-corrections.test.js`: testes adicionados para confirmar +2 de Ágil em Arte da Fuga e Equilíbrio na ficha salva e na criação, sem bônus em Acrobacia; notas dos quatro talentos restantes verificadas.
- Supabase `public.srd_feats`: Usar Armas Simples, Usar Escudos e Usar Escudo de Corpo receberam permissões estruturadas e as exceções automáticas de classe. Permanecem `needs_review` até a integração das penalidades por não proficiência. Ágil e Vontade de Ferro permanecem `ready` com bônus passivos.
- Conferência cruzada final entre os 110 registros de `public.srd_feats` e as entradas de auditoria: todos os 110 talentos estão agora individualmente registrados; nenhum registro ficou sem revisão.

### Testes e publicação
- **Static validation:** 255 testes aprovados, 0 falhas no commit `ca0a0cd19f0cd9b38ccd0b587b26ca1846e4a8ce`.
- **Validate application JavaScript:** sucesso no commit funcional `78c83572708a0a4d3e5991d6fd4a5b3153119597`.
- No último acompanhamento, **Public pages smoke test**, **Build Android APK** e deploy GitHub Pages ainda estavam em execução; confirmar a conclusão antes de declarar publicação final.
- A validação automatizada não substitui a confirmação manual da ficha salva na mesa.

### Próxima etapa do projeto
- A auditoria individual dos 110 talentos está concluída. Não iniciar uma nova lista de talentos.
- Prioridade imediata: terminar a classificação de armas para ataques digitados manualmente e ampliar os testes de proficiência para as 11 classes, incluindo exceções raciais/classe e talentos. Depois confirmar deploy e smoke test, e então validar manualmente criação, salvamento, reabertura e edição da ficha do Mago na aplicação publicada.

## Implementação transversal de proficiências — 2026-12-12

### Primeira entrega aplicada em `ficha.html`
- A ficha calcula a proficiência da proteção equipada a partir da classe, talentos e exceções conhecidas. O formulário manual de proteção passou a registrar a categoria necessária para essa validação: armadura leve/média/pesada ou escudo comum/de corpo, além do material quando relevante.
- Penalidade normal de armadura/escudo continua sendo aplicada às perícias que têm a marca de penalidade de armadura; Natação recebe o dobro. Quando a proteção equipada não é proficiente, a penalidade correspondente também alcança as demais perícias baseadas em FOR/DES. As penalidades de armadura e escudo não proficientes se acumulam.
- Ataques: quando a arma é reconhecida e não há proficiência, a ficha mostra –4; armadura e escudo não proficientes acrescentam suas penalidades. Se o bônus-base foi informado, a ficha exibe o bônus ajustado, inclusive em sequências como `+6/+1`. Armas digitadas manualmente são classificadas pelos nomes PT-BR conhecidos (incluindo Foice como arma simples); nomes que não permitem identificar a categoria exibem aviso e não recebem penalidade presumida. Nenhuma rolagem, ataque, escolha de alvo ou ação de combate foi automatizada.
- Mago, Guerreiro e Druida foram incluídos nos testes: Mago sem proficiência em armaduras/escudos; Guerreiro com proficiências automáticas inclusive escudo de corpo; Druida com armadura leve/média não metálica e escudos de madeira, sem extensão automática a armadura metálica ou escudo de corpo.
- Proteção equipada sem categoria informada gera aviso; o sistema não inventa a categoria nem aplica penalidade de não proficiência sem os dados necessários.

### Testes
- `tests/mage-creation-corrections.test.js`: dois testes novos cobrem penalidades empilhadas, Natação em dobro, Cavalgar sob não proficiência, bônus ajustado de ataques, proficiências automáticas do Guerreiro, exceções do Druida e talentos de proficiência.
- **Static validation: 259 testes aprovados, 0 falhas** no commit `8ccb3d48fd8c403b329cbf3e2fbf6c8a1923116f`; cobertura de proficiência ampliada para as 11 classes e correção da categoria de Foice (arma simples).
- **Validate application JavaScript e Public pages smoke test:** sucesso no commit funcional `7de5f8aa662a14372c3c27ec04ba1483b82a615c`.
- Deploy GitHub Pages do commit mais recente está na fila; Build Android do código mais recente ainda em execução. Não declarar publicação concluída até os workflows terminarem.

### Pendências que permanecem abertas
1. Conferir nomes de armas fora do catálogo SRD e variantes personalizadas. A classificação reconhece os nomes SRD comuns em português; quando não reconhece uma arma digitada manualmente, a ficha sinaliza a incerteza e não presume a penalidade de –4.
2. Ampliar a validação das exceções raciais de proficiência e dos talentos que concedem proficiência parametrizada.
3. Após o deploy confirmado, validar manualmente no site a criação do Mago, salvamento, retorno à mesa, reabertura e edição da mesma ficha. A validação automatizada não substitui esse teste no navegador.

### Commits
- `ficha.html`: `995d0e2ff835d3bdbcdb21b0dc899782f4e9f417`.
- `tests/mage-creation-corrections.test.js`: `8ccb3d48fd8c403b329cbf3e2fbf6c8a1923116f`.


## Terceiro lote dos talentos restantes — 2026-12-12

- **Atropelar Aprimorado:** manobra condicional revisada; o alvo não pode escolher evitar e o personagem recebe +4 no teste resistido de FOR para derrubar. Não remove o ataque de oportunidade inicial. A manobra permanece manual.
- **Atropelar Montado:** manobra condicional revisada; exige Cavalgar e Combate Montado; o alvo não pode evitar e a montaria pode realizar ataque de casco +4 contra alvo caído. Movimento e execução permanecem manuais.
- **Aumentar Magia:** metamagia revisada; dobra o alcance apenas para magias com alcance curto, médio ou longo definido por distância, usando espaço +1 nível. A escolha e o registro da magia modificada permanecem manuais.
- **Bater com Escudo Aprimorado:** orientação condicional adicionada à linha de ataque do escudo: mantém o bônus normal de escudo na CA ao atacar com ele; não concede CA extra. Status `ready`.
- **Combate Montado:** reação revisada; uma vez por rodada, quando a montaria é atingida, o jogador pode fazer teste de Cavalgar para tentar negar o acerto. Teste e decisão permanecem manuais.
- Teste da orientação de Bater com Escudo Aprimorado e casos anteriores: **267 aprovados, 0 falhas** no commit `1e12f812ef3358036bcf49e104e6540f36abd8f2`.

## Quinto lote dos talentos restantes — 2026-12-12

- **Contramágica Aprimorada:** orientação manual consolidada: permite usar magia de mesma escola e nível pelo menos um acima da magia-alvo, sem exigir magia exata; ainda exige ação preparada e regras normais. Não escolhe nem executa a contramágica. Status `ready`.
- **Corrida:** orientação manual no resumo: deslocamento ×5 ou ×4 conforme armadura/carga, +4 em Saltar após corrida e manutenção do bônus de DES na CA enquanto corre. Movimento e condições permanecem manuais. Status `ready`.
- **Criar Armas e Armaduras Mágicas:** permissão, pré-requisitos, tempo, materiais, XP e reparação documentados; fabricação e escolha de item manuais. Status `ready`.
- **Criar Bastão:** permissão, custos e tempo documentados; fabricação manual. Status `ready`.
- **Criar Cajado:** permissão, 50 cargas iniciais, custos e tempo documentados; fabricação e controle de cargas manuais. Status `ready`.
- Foi removida uma nota duplicada de Contramágica Aprimorada no resumo de combate.
- Testes de orientação e regras manuais: **269 aprovados, 0 falhas** no commit `6c5a24b8643d9a2b3e754580ecb0f1ac387368bd`.

## Décimo terceiro lote dos talentos restantes — 2026-12-12

- **Resistência:** orientação manual: +4 apenas em testes específicos de Natação, Constituição e Fortitude; permite dormir com armadura leve/média sem fadiga. Não é bônus geral de Fortitude ou perícia. Status `ready`.
- **Saque Rápido:** orientação manual: sacar arma como ação livre, arma escondida como ação de movimento e arremessar na cadência normal de arco. Não cria ataques nem executa ações. Status `ready`.
- **Sucesso Decisivo Aprimorado:** orientação manual: dobra a margem de ameaça somente da arma proficiente escolhida; pode ser escolhido para armas diferentes, sem acumular com outros efeitos de ampliação. A ficha registra a escolha, mas não confirma sucessos decisivos. Status `ready`.
- **Tiro em Movimento:** orientação manual: permite mover antes e depois da ação de ataque à distância sem exceder o deslocamento; movimento e ataques de oportunidade continuam manuais. Status `ready`.
- **Tiro Longo:** orientação manual: +50% no incremento de alcance de armas de projétil e ×2 para armas arremessadas. Não altera alcance permanentemente nem resolve distância de alvos. Status `ready`.
- Testes dessas orientações: **276 aprovados, 0 falhas** no commit `f97fa8065797e77bb2462ff9e12fec118c1e4e37`.
- Contagem verificada no Supabase: **82 ready / 9 implemented / 19 needs_review**.

## Décimo segundo lote dos talentos restantes — 2026-12-12

- **Potencializar Magia:** orientação manual: aumenta em 50% os efeitos variáveis e numéricos, exceto testes de resistência, jogadas resistidas e magias sem variáveis aleatórias; ocupa espaço dois círculos acima. Não modificar a magia original nem o nível de conjurador. Status `ready`.
- **Punho Atordoante:** orientação manual: exige DES 13, SAB 13, Ataque Desarmado Aprimorado e BBA +8; declarar antes do ataque, acerto desarmado e Fortitude CD 10 + metade do nível + SAB; usos por dia limitados, no máximo um por rodada. A ficha não executa ataque, teste ou contador. Status `ready`.
- **Rastrear:** orientação manual: testes de Sobrevivência com CDs por superfície e modificadores por idade, chuva, neve, tamanho, grupo e visibilidade; deslocamento reduzido ou penalidade conforme velocidade. Testes e decisões ficam com o Mestre; Ranger recebe automaticamente. Status `ready`.
- **Recarga Rápida:** orientação manual: escolher besta de mão, leve ou pesada; exige proficiência com o tipo escolhido; recarga livre ou de movimento conforme tipo, ainda provoca ataque de oportunidade. Bestas de mão/leves permitem disparos em ataque total como arco. Status `ready`.
- **Reflexos de Combate:** orientação manual: ataques de oportunidade adicionais iguais ao modificador de DES e ataques mesmo desprevenido; não automatizar ataques nem exceder a regra de Oportunista do Ladino. Status `ready`.
- Testes dessas orientações: **275 aprovados, 0 falhas** no commit `769fa4093f92b385505eb11ac014227bef43a533`.
- Contagem verificada no Supabase: **77 ready / 9 implemented / 24 needs_review**.

## Décimo primeiro lote dos talentos restantes — 2026-12-12

- **Magia Natural:** orientação manual: conjura em forma selvagem sem componentes verbais/somáticos, mantém nível de conjurador e componentes materiais; não permite falar nem manipular itens incompatíveis com a forma. Status `ready`.
- **Magia sem Gestos:** remove componentes somáticos, ocupa espaço um círculo acima; não afeta magias sem componente somático. Preparação manual. Status `ready`.
- **Magia Silenciosa:** remove componentes verbais, ocupa espaço um círculo acima; não se aplica a magias de Bardo. Preparação manual. Status `ready`.
- **Maximizar Magia:** maximiza efeitos numéricos variáveis, não testes de resistência/jogadas resistidas; ocupa espaço três círculos acima; com Potencializar, resultado máximo + metade do normal. Aplicação manual. Status `ready`.
- **Mobilidade:** orientação condicional de +4 de bônus de esquiva na CA contra ataques de oportunidade provocados pelo movimento; não é CA permanente e se perde ao perder o bônus de DES. Status `ready`.
- Testes dessas orientações: **274 aprovados, 0 falhas** no commit `4857c5c24c0c724bf355cff6081dfaf578a96f69`.
- Contagem verificada no Supabase: **72 ready / 9 implemented / 29 needs_review**.

## Décimo lote dos talentos restantes — 2026-12-12

- **Fintar Aprimorado:** orientação manual: teste de Blefar para fintar em combate como ação de movimento em vez de padrão; exige INT 13 e Especialização em Combate. A ficha não realiza a finta. Status `ready`.
- **Forjar Anel:** permissão, nível de conjurador 12º, tempo, materiais, XP e reparação documentados; fabricação manual. Status `ready`.
- **Investida Montada Poderosa:** orientação manual: durante investida montada, dobra o dano da arma corpo a corpo ou triplica o dano da lança; exige Cavalgar, Combate Montado e Ataque em Movimento Montado. Status `ready`.
- **Liderança:** orientação manual para pontuação básica, aliado até dois níveis abaixo e seguidores conforme tabela; Mestre define PdMs, tendências, equipamentos, quantidades e XP. A ficha não cria personagens nem distribui XP. Status `ready`.
- **Maestria em Magia:** permanece `needs_review`. A ficha informa que a seleção de magias dominadas ainda não está disponível; falta uma etapa para selecionar e persistir magias já conhecidas em quantidade igual ao modificador de INT. Não preparar magias automaticamente.
- Testes dessas orientações: **273 aprovados, 0 falhas** no commit `5fe4bf4c01a05930afab3ed6d5949c4e1410e971`.
- Contagem verificada no Supabase: **67 ready / 9 implemented / 34 needs_review**.

## Nono lote dos talentos restantes — 2026-12-12

- **Esquiva:** orientação manual: +1 de bônus de esquiva na CA contra um oponente escolhido durante a ação; pode trocar o alvo em outra ação; perde o bônus ao perder o bônus de DES na CA; bônus de esquiva acumulam. Não somar à CA permanente sem alvo escolhido. Status `ready`.
- **Estender Magia:** orientação manual: dobra a duração, exceto concentração, instantânea ou permanente; ocupa espaço um nível acima. Preparação e escolha permanecem manuais. Status `ready`.
- **Expulsão Adicional:** orientação manual: +4 usos por dia para cada capacidade de expulsar/repreender; pode ser escolhido várias vezes e acumula. A ficha não mantém contador nem consome usos. Status `ready`.
- **Expulsão Aprimorada:** orientação manual: conta como +1 nível na classe que concede a capacidade para determinar efeitos; não aumenta usos por dia nem nível geral. A ficha não resolve a expulsão. Status `ready`.
- **Familiar Aprimorado:** continua `needs_review`: exige catálogo de familiares não padrão e validação de nível de conjurador, tipo/subtipo e tendência compatível. Não liberar seleção sem essas verificações.
- Testes dessas orientações: **272 aprovados, 0 falhas** no commit `fe4d27b9ebc29e9a41596d643bd4468da5de3eea`.
- Contagem verificada no Supabase: **63 ready / 9 implemented / 38 needs_review**.

## Oitavo lote dos talentos restantes — 2026-12-12

- **Duro de Matar:** orientação manual para estabilização automática entre −1 e −9 PV, decisão imediata entre agir como incapacitado ou ficar inconsciente, limite de ações e dano por ação extenuante; a ficha não altera PV nem decide pelo jogador. Status `ready`.
- **Elevar Magia:** orientação manual: o jogador escolhe nível efetivo até 9º; CD e efeitos dependentes do nível usam o nível elevado e o espaço corresponde ao nível escolhido. Não alterar grimório/preparação automaticamente. Status `ready`.
- **Encontrão Aprimorado:** orientação manual: não provoca ataque de oportunidade do defensor e concede +4 no teste resistido de FOR; não aplicar a testes comuns nem executar a manobra. Status `ready`.
- **Escrever Pergaminho:** permissão e custos documentados; Mago recebe o talento automaticamente no 1º nível, sem consumir escolha normal. A ficha não fabrica pergaminhos. Status `ready`.
- **Especialização em Combate:** orientação manual: escolha de penalidade de até −5 nos ataques corpo a corpo, limitada pelo BBA, com bônus de esquiva igual na CA até a próxima ação; não alterar ataque/CA permanentes. Status `ready`.
- Testes dessas orientações: **271 aprovados, 0 falhas** no commit `dc591a0f015e1d002ab8224c8013e088e6df0437`.
- Contagem verificada no Supabase: **59 ready / 9 implemented / 42 needs_review**.

## Sétimo lote dos talentos restantes — 2026-12-12

- **Desarmar Aprimorado:** orientação manual: +4 na jogada resistida, não provoca ataque de oportunidade e o oponente não pode desarmá-lo em resposta; exceção de Monge de 6º nível respeitada na seleção. Status `ready`.
- **Despedaçar Aprimorado:** orientação manual: ao atacar objeto segurado/carregado, não provoca ataque de oportunidade e recebe +4 contra o objeto; não aplicar a ataques comuns. Status `ready`.
- **Desviar Flechas:** orientação manual: uma vez por rodada, sem ação, pode anular dano de ataque de arma à distância se estiver ciente, não desprevenido e com mão livre; exclusões de armas enormes e ataques mágicos registradas. Status `ready`.
- **Disparo Múltiplo:** orientação manual: ação padrão, 2–4 flechas contra um alvo até 9,14 m, uma jogada de ataque e penalidades cumulativas; redução de dano por flecha, precisão uma vez e crítico só na primeira. A ficha não executa ataques. Status `ready`.
- **Dispensar Materiais:** orientação manual: dispensa componentes materiais até 1 PO; componentes mais caros continuam necessários e a conjuração ainda provoca ataques de oportunidade. Status `ready`.
- Testes dessas orientações: **270 aprovados, 0 falhas** no commit `907148af2fbec96f133905b302e6e148a10e5b3f`.
- Contagem verificada no Supabase: **54 ready / 9 implemented / 47 needs_review**.

## Sexto lote dos talentos restantes — 2026-12-12

- **Criar Item Maravilhoso:** permissão, custo, tempo, XP e reparação documentados; criação manual. Status `ready`.
- **Criar Poção:** magias elegíveis, nível de conjurador, custos, tempo e definição manual do alvo documentados; fabricação manual. Status `ready`.
- **Criar Varinha:** magias elegíveis, 50 cargas, custos e tempo documentados; fabricação e consumo de cargas manuais. Status `ready`.
- **Defesa com Duas Armas:** orientação condicional de +1 de bônus de escudo na CA ao empunhar duas armas/arma dupla, aumentando para +2 ao lutar defensivamente ou usar defesa total; não é CA permanente. Status `ready`.
- **Derrubar Aprimorado:** orientação condicional de +4 no teste de FOR, tentativa desarmada sem ataque de oportunidade e ataque imediato após derrubar; manobra e ataque permanecem manuais. Status `ready`.
- Testes dessas orientações: **269 aprovados, 0 falhas** no commit `6c5a24b8643d9a2b3e754580ecb0f1ac387368bd`.
- Contagem verificada no Supabase: **49 ready / 9 implemented / 52 needs_review**.

## Quarto lote dos talentos restantes — 2026-12-12

- **Combater às Cegas:** orientação condicional no resumo de combate: repetir chance de falha por ocultação em combate corpo a corpo; manter bônus de DES contra atacante invisível corpo a corpo; reduzir penalidade de deslocamento por visibilidade ruim; não funciona contra Piscar. Rolagem e aplicação situacional manuais. Status `ready`.
- **Combater com Duas Armas:** orientação no resumo de combate para redução das penalidades da mão principal/secundária, considerando se a arma secundária é leve. A ficha não cria nem executa ataques. Status `ready`.
- **Combater com Duas Armas Aprimorado:** orientação para o segundo ataque secundário a −5 durante ataque total com duas armas. Sequência manual. Status `ready`.
- **Combater com Duas Armas Maior:** orientação para o terceiro ataque secundário a −10 durante ataque total com duas armas. Sequência manual. Status `ready`.
- **Conjuração em Combate:** orientação de +4 somente em testes de Concentração para conjuração defensiva, agarrado ou imobilizado; não altera o total permanente da perícia. Teste e condição manuais. Status `ready`.
- Testes de exibição dessas cinco regras: **267 aprovados, 0 falhas** no commit `1e12f812ef3358036bcf49e104e6540f36abd8f2`.
- Contagem verificada no Supabase: **39 ready / 9 implemented / 62 needs_review**.

## Segundo lote dos talentos restantes — 2026-12-12

- **Ataque Desarmado Aprimorado:** orientação exibida na linha `Golpe desarmado`: o personagem é considerado armado ao atacar desarmado e escolhe dano letal/não letal manualmente. Monges são reconhecidos como possuidores automáticos do talento. Status `ready`.
- **Ataque em Movimento:** benefício condicional revisado (DES 13, Esquiva, Mobilidade, BBA +4, movimento antes/depois e sem armadura pesada). Movimento e ataques de oportunidade são resolvidos manualmente; não automatizar. Continua `needs_review`.
- **Ataque em Movimento Montado:** benefício condicional revisado (Cavalgar 1 graduação, Combate Montado, continuação em linha reta até o dobro do deslocamento da montaria). Movimento e resolução permanecem manuais. Continua `needs_review`.
- **Ataque Giratório:** benefício revisado como ação de ataque total substitutiva contra cada oponente ao alcance. Seleção de alvos e sequência de ataques permanecem sob controle do jogador/Mestre. Continua `needs_review`.
- **Ataque Poderoso:** orientação exibida na linha de ataque quando o talento está selecionado: o jogador escolhe penalidade até o BBA e soma o valor ao dano corpo a corpo; a nota informa o dobro com arma de duas mãos e a exceção das armas leves. A escolha por rodada continua manual. Status `ready`.
- A suíte passou com **265 testes, 0 falhas** no commit `847d828282d092af7d9665e32862b71843e21e44`.
- Contagem do catálogo após este lote: **33 ready / 9 implemented / 68 needs_review**.

## Primeiro lote dos talentos restantes — 2026-12-12

- **Acelerar Magia:** metamagia revisada. A aplicação e o espaço +4 níveis são escolhas manuais do jogador ao registrar/preparar a magia; a ficha não deve alterar slots ou ações automaticamente. Continua `needs_review` até haver campo explícito para registrar a variante metamágica.
- **Acuidade com Arma:** orientação condicional adicionada à linha de ataque para armas leves, rapieira, chicote e corrente com cravos. A nota lembra a condição de tamanho, a troca FOR→DES e a penalidade de armadura do escudo; se o escudo não for proficiente, a penalidade já aparece no ajuste da ficha. O bônus final permanece manual. Status atualizado para `ready`.
- **Agarrar Flechas:** efeito reativo revisado; agarrar, devolver ou guardar o projétil continua decisão do jogador/Mestre. Sem automação de reação. Continua `needs_review`.
- **Ampliar Magia:** metamagia revisada; dobra medidas numéricas apenas em explosão, emanação, linha ou dispersão, com espaço +3 níveis. Aplicação e registro são manuais. Continua `needs_review`.
- **Aprimorar Invocação:** bônus de +4 de aprimoramento em FOR e CON aplica-se à criatura invocada, não ao conjurador. A ficha do monstro e a resolução ficam sob controle do Mestre; aplicação manual. Continua `needs_review`.
- Contagem verificada após a atualização de Acuidade com Arma: **31 ready / 9 implemented / 70 needs_review**.
- Testes de Acuidade com Arma e os casos anteriores: **264 aprovados, 0 falhas** no commit `626d86dfb707d6dcf578447a07eec15196b24af9`.

## Talentos de proficiência — integração confirmada — 2026-12-12

- Foram adicionados testes diretos para a concessão de proficiência de arma simples, arma marcial específica e arma exótica específica. O teste confirma que um talento parametrizado não concede proficiência com outras armas da mesma categoria.
- Foram adicionados testes diretos para Proficiência com Armadura (Leve/Média/Pesada), Usar Escudos e Usar Escudo de Corpo, confirmando que cada talento remove apenas a penalidade adicional dos graus que concede e respeita os pré-requisitos.
- Após a validação, oito registros em `srd_feats.mechanics` foram atualizados para `engine_status = implemented`, com `review_reason` revisado: `srd35_feat_martial_weapon_proficiency`, `srd35_feat_exotic_weapon_proficiency`, `srd35_feat_simple_weapon_proficiency`, `srd35_feat_armor_proficiency_light`, `srd35_feat_armor_proficiency_medium`, `srd35_feat_armor_proficiency_heavy`, `srd35_feat_shield_proficiency` e `srd35_feat_tower_shield_proficiency`.
- Consulta de verificação após a atualização: 110 talentos no catálogo, **30 ready / 9 implemented / 71 needs_review**. A mudança foi somente nos metadados `mechanics.engine_status` e `mechanics.review_reason` desses oito registros; nenhum talento ou personagem foi excluído.
- A suíte de regras passou com **263 testes, 0 falhas** no commit `e383a061d456cf1b5721393b2740c41525390add`.

## Conferência de nomes do catálogo e empunhadura — 2026-12-12

- A leitura do catálogo SRD de equipamento identificou aliases em português que não estavam nas listas de fallback do campo de arma. Foram incluídos e testados: `Corrente com cravos` (exótica), `Armadura com cravos` (marcial) e `Lança Montaria` (marcial).
- O SRD permite usar espada bastarda com duas mãos como arma marcial. Um personagem Médio também pode usar machado de guerra anão com duas mãos como arma marcial; anões tratam o machado de guerra anão como marcial mesmo com uma mão. A ficha agora aceita o sufixo literal `(duas mãos)` no nome do ataque para registrar esses casos sem confundir com a proficiência exótica de uma mão.
- Ao comparar a arma com o parâmetro de talentos específicos (por exemplo, Foco em Arma), a ficha remove esse sufixo apenas para identificar a arma-base, preservando o bônus correto.
- Testes de classificação adicionados para os três aliases e para espada bastarda/machado de guerra anão com duas mãos; o total permanece em 261 testes, todos aprovados no commit `99b1ffd7f1ffaa24122a2e9bdefedf063a72b1e6`.
- Fonte de regra consultada: SRD 3.5, descrições de espada bastarda e machado de guerra anão. Verificar a empunhadura manualmente no nome do ataque; o sistema não presume que uma arma exótica esteja sendo usada com duas mãos.

## Exceções de proficiência — correções adicionais — 2026-12-12

### Regras corrigidas
- **Familiaridade racial não equivale a proficiência automática.** Em `race-rules.js`, `weaponFamiliarity` identifica armas de familiaridade de anões (machado de guerra anão e urgrosh anão) e gnomos (martelo-gancho gnomo). `weaponProficient` mantém apenas a proficiência racial automática dos elfos com espada longa, rapieira, arco longo e arco curto, incluindo versões compostas.
- Em `ficha.html`, a classificação usa a familiaridade racial para tratar as armas do anão/gnomo como marciais. Portanto, um Mago anão/gnomo continua não proficiente; uma classe com proficiência marcial, como Guerreiro, pode usá-las normalmente.
- **Domínio da Guerra:** o Clérigo com domínio `war` recebe proficiência com a arma predileta da divindade quando ela pertence à categoria marcial. O benefício não presume proficiência com arma exótica e não inventa arma predileta para personagem que segue causa/ideal sem divindade selecionada.
- As penalidades continuam informativas no campo de ataques: o sistema ajusta o bônus exibido, mas não executa ataques, ações ou decisões de combate.

### Testes e publicação
- Adicionados testes para: familiaridade de anões/gnomos sem proficiência automática; proficiência racial automática dos elfos; Mago versus Guerreiro com armas familiares; domínio da Guerra com arma marcial; rejeição de arma exótica e ausência de divindade.
- **Static validation:** 261 testes aprovados, 0 falhas no commit `7f1e8445b274b2217a346e8fda140287183672e2`.
- **Validate application JavaScript:** sucesso no commit funcional `5eda4a63133dc0e3d9401da42d7f64d94e6f2a36`.
- **Public pages smoke test:** sucesso no mesmo commit funcional.
- No momento do registro, o deploy GitHub Pages do HEAD e o Build Android ainda estavam em execução; confirmar antes de declarar publicação final.
- Commits: `race-rules.js` — `0c70ec564c9975bd68c0c006e6efa21c78a027d0`; `ficha.html` — `5eda4a63133dc0e3d9401da42d7f64d94e6f2a36`; testes — `7f1e8445b274b2217a346e8fda140287183672e2`.


## Atualização — Maestria em Magia e estado dos talentos (2026-12-12)
- Conferido o fluxo ativo `criacao-mago.html` → `mage-creation-v2.js`: Maestria em Magia mantém seleções separadas por ocorrência do talento; exige quantidade igual ao modificador de Inteligência; aceita somente truques e magias de 1º círculo conhecidos no grimório; remove seleções que deixem de ser válidas após mudanças nas escolhas; persiste os IDs selecionados em `identidade.talentos_detalhados[].parametro` e o resumo da ficha reaberta resolve os nomes PT-BR pelo catálogo de magias.
- `ficha.html`: corrigida a mensagem residual que dizia incorretamente que a seleção de Maestria em Magia não estava disponível. Quando não há magias dominadas registradas, a ficha agora informa isso claramente e lembra que a preparação permanece manual, sem automatização.
- Testes: adicionada regressão para a ficha sem parâmetros de Maestria em Magia e atualizada a expectativa antiga. **279 testes aprovados, 0 falhas** no commit `f8d0edb43ecd6801c0bb1e95af3c83f7eb9140eb`.
- Banco Supabase de produção `grrgwxcagvvafdmzsmro`: `srd35_feat_spell_mastery` passou de `needs_review` para `ready`; `source_notes` registra que seleção e persistência estão disponíveis e que preparação continua manual. Contagem confirmada: 110 talentos; 100 `ready`, 9 `implemented`, 1 `needs_review` (`srd35_feat_improved_familiar`).
- Commits: aplicação `cf8a177f151be1a3d404f63c84e0972dde1ca2f3`; testes finais `f8d0edb43ecd6801c0bb1e95af3c83f7eb9140eb`.
- CI: `Validate application JavaScript` e `Public pages smoke test` passaram para o commit da aplicação; `Static validation` passou com 279/279 no commit final de testes. Deploy GitHub Pages e Build Android ainda estavam em execução na última consulta; confirmar antes de declarar publicação completa.
- Próximo trabalho: analisar Familiar Aprimorado (único `needs_review`) e fechar os testes manuais de reabertura, edição e fichas independentes. A criação do Mago já foi confirmada pelo usuário.


## 2026-12-12 — Reavaliação de Familiar Aprimorado e publicação
- Releitura do registro `srd35_feat_improved_familiar` no Supabase e das funções ativas em `mage-creation-v2.js` e `ficha.html`.
- Confirmado que a criação ativa do Mago registra nível 1 e que o seletor disponível contém apenas familiares padrão. A ficha salva consegue exibir familiar e aplicar seus benefícios, mas não oferece catálogo de familiares aprimorados nem aquisição/substituição vinculada a progressão de nível.
- O SRD exige capacidade de adquirir um novo familiar, tendência compatível (até um passo em cada eixo) e nível de conjurador arcano conforme a criatura (3, 5 ou 7). Portanto, a validação não pode ser simulada com o parâmetro livre atual. Nenhuma alteração funcional foi feita e o talento permanece `needs_review`, evitando liberar escolha inválida ou marcar como implementado algo que o fluxo não suporta.
- Estado do catálogo permanece 110 talentos: 100 `ready`, 9 `implemented`, 1 `needs_review` (Familiar Aprimorado).
- Publicação verificada: Pages deploy do commit `d4fc70eb6d256b2bdcd80101426f467e2d00c624` concluído com sucesso (run `49004596749`). Build Android do código funcional `cf8a177f151be1a3d404f63c84e0972dde1ca2f3` concluído com sucesso (run `49004438941`); Validate application JavaScript e Public pages smoke test também passaram para esse commit. Static validation dos testes no commit `f8d0edb43ecd6801c0bb1e95af3c83f7eb9140eb`: 279 aprovados, 0 falhas.
- Próxima ação: realizar, com a sessão autenticada do usuário, os testes manuais ainda não confirmados: reabrir a ficha pela mesa, alterar um campo e verificar persistência após nova abertura, e criar uma segunda ficha independente sem sobrescrever a primeira. Não excluir dados existentes. A automação de navegador está indisponível nesta sessão; o teste precisa ser feito manualmente pelo usuário ou após restabelecer acesso ao navegador.


## 2026-12-12 — Auditoria inicial da progressão durante a campanha

- A progressão não começa do zero: a rota ativa `ficha.html` já contém `dnd35LevelupMarkup`, `dnd35LevelupReady` e `dnd35LevelupBind`. A interface orienta rolagem manual do dado de vida, distribuição de perícias, escolhas de talentos, aumento de atributo nos níveis múltiplos de 4 e apresenta características catalogadas para o próximo nível. O servidor aplica o avanço por `concluir_avanco_nivel_personagem_srd_v2`.
- XP é concedido pelo Mestre por `conceder_xp_personagem_srd`. A função atualiza `characters.xp`, sincroniza `srd_character_sheets.xp` e calcula `niveis_pendentes` comparando o nível atual com `nivel_de_xp`. A ficha possui assinatura Realtime para atualizar o aviso e a interface quando XP/níveis pendentes mudam. A tabela SRD usa os marcos oficiais: nível 2 a partir de 1.000 XP, nível 3 a partir de 3.000 XP, até o limite 20.
- O RPC de conclusão valida propriedade da ficha/campanha, nível pendente, dado de vida, pontos e limites de perícia, talentos e pré-requisitos, aumento de atributo a cada 4 níveis e ajuste retroativo de PV por Constituição e pontos de perícia por Inteligência. Também grava o nível e o histórico em `srd_character_class_levels`.
- Para o Mago, a tabela `srd_class_level_progressions` possui progressão de BBA, resistências, perícias e espaços de magia; o registro de nível 2 contém 4 truques e 2 espaços de 1º círculo. O fluxo da ficha, após aplicar o nível, abre o grimório para o jogador aprender as duas novas magias, separadamente da preparação. Isso respeita a escolha manual, mas a etapa de aprender magias ainda precisa ser auditada como parte obrigatória do avanço (persistência, quantidade e círculos elegíveis).
- Lacunas/risco identificados na primeira leitura: (1) o seletor de talento adicional do Mago aceita qualquer talento no front-end e a função SQL também não restringe a escolha à lista de criação de itens/metamágica/Maestria em Magia do SRD; isso precisa ser corrigido antes do nível 5. (2) características de classe são exibidas, mas o próprio catálogo marca Invocar Familiar/Escrever Pergaminho e talentos adicionais como `needs_implementation`; é preciso separar informação exibida de benefício efetivamente aplicado. (3) `special_tracks` da progressão (incluindo evolução do familiar) ainda precisa ser conectado ao avanço e à ficha. (4) Familiar Aprimorado depende do fluxo de escolha/substituição de familiar durante progressão. (5) auditar o gatilho/fluxo de XP de ponta a ponta e confirmar que a UI de avanço mantém escolhas temporárias ao atualizar/reabrir.
- Nenhum código funcional ou dado de personagem foi alterado nesta auditoria inicial. Nenhuma ficha/mesa foi apagada ou modificada.
- Próximo passo: corrigir e testar a elegibilidade de talentos adicionais do Mago (sem alterar os talentos gerais), auditar seleção/persistência das duas magias novas do grimório, conectar as características/especializações do nível de Mago e validar os casos de XP 999/1.000/2.999/3.000 com personagem de teste isolado. Depois generalizar o contrato de progressão por classe, sem duplicar a interface ou automatizar ações narrativas.


## 2026-12-13 — Restrição correta dos talentos adicionais do Mago

- Correção da auditoria anterior: o Mago **não** pode escolher qualquer talento como talento adicional. A regra SRD 3.5 restringe a escolha a talentos de criação de itens, metamágicos ou Maestria em Magia. A anotação anterior que dizia que o SRD não restringia categorias estava incorreta; foi corrigida na implementação.
- Interface em `ficha.html`: `dnd35LevelupFeatAllowed` agora filtra talentos adicionais do Mago pelas categorias `Item Creation` e `Metamagic`, além da exceção explícita `srd35_feat_spell_mastery`. Talentos gerais continuam na escolha geral e não são misturados com a lista adicional.
- Banco de produção: migração `restrict_wizard_bonus_feats_to_srd_categories` atualizou a função privada `priv.concluir_avanco_nivel_personagem_srd`. A validação do servidor agora rejeita categorias diferentes mesmo se uma chamada adulterada ignorar o filtro da interface. Os pré-requisitos normais continuam sendo validados.
- Catálogo verificado: 8 talentos de criação de itens, 8 metamágicos e Maestria em Magia estão registrados como opção de Mago; as categorias são lidas de `srd_feats.requisitos.type`, sem lista duplicada de IDs.
- Commit da interface: `a670aecc866e45f2c965200acc9ec00ce268aa27`. Verificação SQL pós-migração confirmou `restriction_active=true`.
- GitHub Actions disparadas para o commit: Validate application JavaScript, Public pages smoke test, Static validation e Build Android. Aguardar os resultados antes de declarar publicação e testes concluídos.
- Próxima etapa: auditar e corrigir o aprendizado das duas magias novas do Mago no nível, incluindo elegibilidade por círculo, quantidade exata, salvamento e recuperação após reabrir; depois revisar características de classe e evolução do familiar.

- Pós-correção: o teste automatizado antigo ainda esperava incorretamente que a categoria General fosse aceita como talento adicional de Mago. Atualizei `tests/dnd35-feat-category-eligibility.test.js` para refletir as categorias corretas e a exceção de Maestria em Magia. Static validation no commit `fff2f85319c1c951ecdfaf65c2f0efbfcfd716bf`: **279 aprovados, 0 falhas**. A falha do run anterior foi somente a expectativa obsoleta desse teste; o teste foi corrigido e passou.
- Build Android do commit funcional `a670aecc866e45f2c965200acc9ec00ce268aa27`: concluído com sucesso. Validate application JavaScript e Public pages smoke test também concluídos com sucesso. O deploy de Pages foi validado pelo smoke test público.


## 2026-12-13 — Aprendizado de magias na progressão do Mago

- Revisado o fluxo já existente de aprendizado: o grimório salva `aprendidas_por_nivel` junto com magias conhecidas/preparadas por meio de `salvar_grimorio_srd`. O banco já valida no servidor: no máximo duas magias gratuitas por nível, níveis de personagem válidos, IDs sem repetição, inclusão no grimório, lista do Mago, círculo acessível naquele nível, requisito de Inteligência e ao menos uma magia da escola especializada em cada nível de aprendizado. Cópias de pergaminhos/outros grimórios são registradas separadamente e continuam sob aprovação manual do Mestre.
- Lacuna encontrada e corrigida na interface: a etapa “Aprender magia” mostrava magias até o círculo catalogado pela progressão, mesmo quando o atributo-chave do personagem ainda não permitia conjurá-las. Agora mostra somente magias não conhecidas, de círculo acessível pelo nível **e** Inteligência atual, excluindo escolas proibidas. A validação no banco já recusava atributo/círculo inválido; a correção evita oferecer escolhas que seriam rejeitadas ao salvar.
- Teste novo `tests/mage-levelup-spells.test.js` cobre o filtro de círculo/atributo/escolas proibidas e a persistência do histórico por nível. Static validation no commit `5be9c586fe3a40a071555b810966400523be7a38`: **281 testes aprovados, 0 falhas**. Commit da interface: `bb5e08144cb0985294f771b508a020b13a3c4068`.
- Os quatro talentos adicionais de Mago (níveis 5, 10, 15 e 20) foram atualizados em `srd_class_level_features.mechanics.engine_status` para `implemented`, após a correção da lista de categorias e validação no servidor. Conferência SQL confirmou os quatro registros.
- Continuam pendentes na progressão do Mago: implementar/aplicar a evolução do familiar por nível e o efeito de Invocar Familiar/Escrever Pergaminho no registro de características do nível 1. O sistema já exibe a informação, mas a auditoria anterior classificou o efeito como `needs_implementation`; não marcar como implementado sem validar o cálculo e a persistência.
- CI do commit funcional: Validate application JavaScript e Static validation passaram; Public pages smoke test e Build Android estavam em execução na última consulta. Confirmar antes de declarar publicação completa.

- Validação do ambiente para teste prático: há 3 fichas de Mago no banco, mas as 3 estão sem `campaign_id` (nenhuma vinculada a uma mesa). Por isso, não alterei XP nem nível delas: o RPC de avanço exige campanha e o usuário poderá testar na mesa após vincular uma ficha existente ou criar/usar uma ficha de Mago dentro de uma mesa. Nenhuma ficha foi modificada durante esta etapa.
- CI final do commit funcional `bb5e08144cb0985294f771b508a020b13a3c4068`: Static validation 281/281; Validate application JavaScript aprovado; Public pages smoke test aprovado; Build Android APK aprovado.


## Continuidade — 13/12/2026: progressão do familiar e validação obrigatória do avanço do Mago

### Implementado nesta etapa
- `ficha.html` agora carrega `srd_class_level_progressions.special_tracks` até o próximo nível da classe.
- A ficha do Mago exibe a progressão atual do familiar e a prévia do próximo nível: bônus de armadura natural, Inteligência e habilidades especiais acumuladas. A lista contempla evasão aprimorada, compartilhar magias, vínculo empático, Prontidão (+2 em Ouvir/Observar a até 1,5 m), transmissão de magias de toque (3º), fala com o mestre (5º), fala com animais da espécie (7º), resistência à magia (nível do Mago +5 a partir do 11º) e observação pelos sentidos do familiar (13º).
- O catálogo de características do Mago no 1º nível foi atualizado para `engine_status=implemented`. A implementação registra a escolha e os benefícios do familiar; `Escrever Pergaminho` já é concedido e persistido como talento automático `srd35_feat_scribe_scroll`. O ritual de convocação e a criação de pergaminhos continuam manuais/narrativos, sem automação.
- A ficha agora exige o gasto integral dos pontos de perícia em cada avanço. A interface mostra quantos pontos ainda faltam e não habilita “Aplicar nível” até o orçamento estar completo.
- Para Mago, a ficha exige exatamente duas magias gratuitas registradas para cada nível de classe a partir do 2º. Um novo avanço fica bloqueado enquanto faltar o aprendizado de qualquer nível anterior. O servidor também valida isso em `salvar_grimorio_srd` e em `concluir_avanco_nivel_personagem_srd`, evitando contornar a regra pela interface.

### Banco de dados / migração
- Migração versionada no repositório: `supabase/migrations/20261213142000_require_complete_levelup_choices.sql`.
- Aplicada no projeto Supabase de produção com sucesso.
- Verificações pós-migração confirmaram: duas magias gratuitas por nível, bloqueio de avanço se houver aprendizado pendente e gasto integral dos pontos de perícia.
- A linha de característica Mago nível 1 foi marcada como implementada com nota explícita sobre o que permanece manual.

### Validação automatizada
- Static validation: **290 testes aprovados, 0 falhas** no commit `b9aa0316db87ce46c990c2ccccccb71695074a2d`.
- Validação de JavaScript da aplicação e smoke test público passaram no commit `cb8ade5cb8861b76c4f2e0352ae5cce8c2c1fb5b`.
- O deploy do GitHub Pages para a revisão mais recente ainda estava em andamento na última consulta.
- Nenhum XP, nível ou conteúdo de ficha foi alterado durante esta etapa. Não foi feito teste manual de interface; a liberação para teste prático fica pendente da conclusão das demais verificações do Mago e da associação correta de uma ficha à campanha.

### Situação das fichas colocadas no campo de batalha
- Foram encontrados três Magos de nível 1 (IDs internos 728, 729 e 730), todos com familiar escolhido e com `srd35_feat_scribe_scroll` gravado tanto nos talentos quanto em `identidade.talentos_automaticos_classe`.
- Os três continuam com `characters.campaign_id` nulo. O log da campanha ativa **Teste1** (ID interno 135) registra que foram adicionados como reforços ao campo de batalha (`reforco_adicionado`), não sentados como fichas de jogadores. A rotina de avanço exige uma ficha vinculada à campanha; por segurança, nenhuma associação foi alterada automaticamente.
- Para o teste prático de XP → avanço → salvamento → reabertura, será necessário usar uma ficha efetivamente vinculada à campanha como personagem de jogador, ou definir explicitamente como a ficha de reforço deverá participar desse fluxo.

### Próximas pendências
1. Concluir a auditoria dos efeitos do familiar em toda a progressão do Mago e conferir se a exibição da ficha permanece correta em níveis intermediários e altos.
2. Revisar as escolhas e características automáticas do Mago em cada nível, inclusive talentos gerais e bônus, para garantir que a interface e o servidor exijam todas as decisões aplicáveis.
3. Confirmar uma ficha de jogador vinculada à campanha para executar o teste manual completo. **Ainda não é hora de testar na prática.**
4. Depois da validação manual do Mago, generalizar o mesmo fluxo para as outras dez classes.


### Atualização complementar — trilha cumulativa do familiar e fluxo de XP
- A exibição das habilidades do familiar agora deriva os nomes de `special_tracks.familiar.habilidades_especiais` em todos os níveis anteriores, em vez de reconstruir os desbloqueios por limites fixos no JavaScript. Isso preserva a cumulatividade da tabela SRD e foi compartilhado com o Feiticeiro, que usa a mesma progressão.
- A ficha distingue explicitamente os efeitos: evasão aprimorada e habilidades especiais pertencem ao familiar; compartilhar magias e vínculo empático conectam conjurador e familiar; Prontidão beneficia o conjurador somente quando o familiar está a até 1,5 m; a resistência à magia do familiar é nível do conjurador +5 a partir do 11º; a observação pelos sentidos do familiar fica disponível ao conjurador a partir do 13º, uma vez por dia.
- A nota de alcance foi alinhada à regra SRD: as habilidades especiais dependentes da relação mestre/familiar exigem que ambos estejam a até 1 milha. O controle de Prontidão permanece separado, com alcance de 1,5 m.
- A trilha do familiar foi conferida contra a tabela SRD 3.5: armadura natural +1 a +10 e Inteligência 6 a 15, com os desbloqueios nos níveis 1, 3, 5, 7, 11 e 13. Fonte: https://www.d20srd.org/srd/classes/sorcererWizard.htm.
- O fluxo de XP foi conferido no servidor: `conceder_xp_personagem_srd` atualiza o XP em `characters` e `srd_character_sheets`, calcula `niveis_pendentes` pela tabela de XP e publica a alteração que a ficha acompanha em tempo real. O teste prático desse fluxo continua bloqueado para as três fichas atuais porque elas estão como reforços e não têm `campaign_id`.
- A atualização de status de implementação da característica de 1º nível do Mago também foi registrada em migração versionada: `supabase/migrations/20261213144000_mark_mage_familiar_feature_implemented.sql`.
- A validação estática mais recente incluiu **292 testes aprovados, 0 falhas**. A verificação pública, o build Android e a publicação da revisão mais recente ainda precisam terminar antes de liberar o teste prático.


## Continuidade — 13/12/2026: fechamento das regras de avanço do Mago

### Regras e escolhas concluídas
- **Maestria em Magia (Spell Mastery):** o catálogo agora declara `parameter_type=spell_list`, o formulário mostra a escolha quando há modificador positivo de INT e aceita nomes de magias em português separados por vírgula. A interface confere se as magias estão no grimório; o servidor também valida o grimório e aceita ID, nome original ou `nome_pt`. O registro da ficha exibe os nomes em português.
- Maestria em Magia pode ser escolhida mesmo com modificador de INT 0 ou negativo; nesse caso, não exige uma lista vazia de magias nem bloqueia o talento. Com modificador positivo, exige exatamente essa quantidade de magias. No nível 20, a quantidade considera o aumento de atributo escolhido naquele avanço.
- O registro de Maestria em Magia foi marcado como `engine_status=implemented`; removida a anotação antiga que dizia que a seleção ainda não era suportada.
- **Pontos de perícia retroativos:** a ficha e o servidor agora calculam a diferença real entre os pontos por nível antes/depois do aumento de INT, respeitando o mínimo de 1 ponto por nível. Exemplo auditado: Mago com 2 pontos-base que passa de modificador INT -2 para -1 continua recebendo 1 ponto por nível e não ganha pontos retroativos indevidos; de -1 para 0 passa a 2 por nível e recebe o ganho retroativo correspondente.
- O cálculo de orçamento de perícias foi centralizado em `dnd35LevelupSkillPointBudget`; a confirmação continua exigindo gastar todos os pontos disponíveis.
- Se o Mago fechar ou reabrir a ficha sem salvar as duas magias gratuitas de um nível, a pendência permanece visível na ficha, com atalho para abrir o grimório. A pendência só desaparece depois que o servidor confirma o salvamento. O próximo avanço continua bloqueado até que todos os níveis anteriores estejam completos.
- A progressão de talentos do Mago foi conferida: talento geral nos níveis 3, 6, 9, 12, 15 e 18; talento adicional de Mago nos níveis 5, 10, 15 e 20. No nível 15, a ficha exige as duas escolhas. A regra está alinhada entre interface e servidor.
- A tabela de progressão de classe contém os 20 níveis do Mago e do Feiticeiro; a trilha de familiar está presente nos 20 níveis de ambas as classes. As características específicas do Mago cadastradas nos níveis 1, 5, 10, 15 e 20 estão marcadas como implementadas.

### Migrações aplicadas em produção nesta etapa
- `20261213142000_require_complete_levelup_choices.sql`
- `20261213144000_mark_mage_familiar_feature_implemented.sql`
- `20261213152000_allow_spell_mastery_zero_int_mod.sql`
- `20261213160000_spell_mastery_pt_names_and_status.sql`
- `20261213163000_spell_mastery_parameter_type.sql`
- `20261213170000_fix_retroactive_skill_points_floor.sql`

### Validação
- Static validation: **306 testes aprovados, 0 falhas** no commit `8fac8c0944e10a244d3fa4f573d7040d9c30ad57`.
- Validação de JavaScript da aplicação: aprovada no mesmo commit.
- O build de páginas GitHub Pages para o commit de documentação/testes `8b39635ba58e38bd0ddaa9ceb22c44d8fa0f5411` construiu o artefato com sucesso; a etapa final de publicação ainda estava em andamento na última consulta.
- Smoke test público e build Android ainda estavam em execução na última consulta. O build Android não é requisito para testar pelo site no navegador.
- Nenhum XP, nível ou ficha existente foi alterado. Não foi executado teste manual de interface nesta etapa.

### Condição para liberar o teste prático
- As três fichas Mago continuam adicionadas ao campo de batalha como reforços, mas `characters.campaign_id` permanece nulo. O fluxo de XP e avanço de nível exige uma ficha vinculada à campanha como personagem de jogador.
- **Ainda não liberar o teste prático.** Aguardar a publicação web e definir uma ficha efetivamente vinculada à campanha; não converter reforço em personagem de jogador sem confirmação explícita.


### Fechamento de publicação web — 13/12/2026
- O aviso de magias gratuitas pendentes permanece visível depois de fechar/reabrir a ficha e só desaparece após o salvamento confirmado pelo servidor.
- Os botões de consulta do grimório e de aprendizado agora recebem seus eventos em todos os pontos da ficha; isso evita que o aviso de pendência impeça o botão normal do grimório de funcionar.
- Static validation final: **307 testes aprovados, 0 falhas** no commit `b7efbc433f124d4553f2a783ca2db96a70a9e7ff`.
- Validação de JavaScript da aplicação: aprovada no commit `5e83e6b89e10b2c82de598bf87275f6fb2515803`.
- GitHub Pages: build e publicação concluídos com sucesso no commit `b7efbc433f124d4553f2a783ca2db96a70a9e7ff`.
- Smoke test público com Chromium/Playwright: aprovado no commit `5e83e6b89e10b2c82de598bf87275f6fb2515803`.
- Build Android ainda estava em execução na última consulta; não impede o teste pelo site no navegador.
- **A implementação web do avanço do Mago está pronta para teste prático.** A validação manual ainda não foi executada porque a campanha `Teste1` tem apenas o membro GM e as três fichas Mago continuam como reforços, sem `characters.campaign_id`. Não converter nenhuma delas automaticamente.


### Autorização e vínculo para teste prático — 13/12/2026
- O usuário autorizou explicitamente vincular **Magoei** à campanha **Teste1**, mantendo **aweaeae** e **aeaeae** como reforços.
- Conferência anterior à alteração: campanha `Teste1` ID 135, ativa, estado `EXPLORACAO`; personagem `Magoei` ID 728, dono igual ao proprietário/Mestre da campanha, classe Mago, nível 1, XP 0. As outras duas fichas são IDs 729 e 730.
- Aplicada alteração pontual em `characters.campaign_id`: personagem 728 → campanha 135. Atualização condicionada ao nome/ID, campanha existente e `campaign_id IS NULL`; nenhum XP, nível, ficha SRD ou escolha foi alterado.
- Verificação posterior: Magoei está com `campaign_id=135`, nível 1, XP 0 e 0 níveis pendentes. `aweaeae` (729) e `aeaeae` (730) permanecem com `campaign_id=NULL`, nível 1 e XP 0. A campanha tem o usuário proprietário registrado como membro `GM`.
- **Próximo passo: liberar teste prático no site** usando Magoei na campanha Teste1. Testar concessão de XP pelo Mestre, aviso de nível disponível, preenchimento das escolhas do nível 2 do Mago (PV/dado de vida, pontos de perícia, duas magias gratuitas e familiar), confirmação, salvamento e reabertura da ficha. Não conceder XP de teste nem avançar nível automaticamente; aguardar ação do usuário/Mestre na mesa.


## Acesso do Mestre à própria ficha dentro da mesa — 2026-12-13
- Corrigido em `mesa.html`: o painel administrativo do Mestre agora inclui o atalho **Minha ficha**, sem remover ou substituir os controles de Mestre.
- `abrirMinhaFicha()` agora localiza uma personagem da campanha cujo `characters.user_id` corresponde à conta autenticada e abre a ficha no modal já existente (`ficha.html?char=...`). O bloqueio anterior que impedia o Mestre de abrir a própria ficha foi removido.
- `personagemAtivoDaInterface()` agora considera a personagem pertencente à conta autenticada também quando a conta é GM, em vez de selecionar por engano o primeiro personagem da campanha.
- Se não houver personagem própria vinculada à campanha, o botão apresenta orientação clara para vincular uma ficha pelo lobby; não abre a ficha de outro jogador.
- Commit: `26d1d7d7e145223c80c7d57a6e4c7ad9076f76ee`.
- Validação pendente: conferir a publicação do GitHub Pages e testar visualmente com a conta Mestre na mesa. Não declarar teste manual concluído sem essa verificação.


## Indicadores de decisões pendentes e camada de avanço — 2026-12-13
- Em `ficha.html`, o avanço de nível deixou de ocupar a página diretamente: agora é aberto por um atalho compacto com ponto dourado e aparece em uma camada sobreposta com fundo translúcido e desfoque.
- Indicadores dourados são calculados a partir das escolhas aplicáveis ao próximo nível: rolagem do dado de vida, orçamento de perícias, talentos concedidos e aumento de atributo quando o nível é múltiplo de 4. O grimório recebe indicador quando há aprendizado gratuito pendente do Mago.
- O estado aberto/fechado da camada é preservado durante as re-renderizações causadas pelas escolhas, e fechar a camada não descarta os dados ainda não aplicados.
- Commit: `e952629e04724aceba2903c140f3c03d32a17a69`.
- Esta etapa altera a apresentação e a abertura do fluxo de avanço; não concede XP, não altera níveis nem modifica fichas no banco.
- Validação automatizada e smoke test público do commit estão em execução. Ainda não declarar a publicação pronta nem liberar o teste manual até confirmar os resultados.
- Nota de regra: em D&D 3.5, aumento de atributo ocorre nos níveis 4, 8, 12, 16 e 20; não é concedido no nível 2. O Mago recebe duas magias gratuitas ao alcançar o nível 2, que são registradas no grimório após aplicar o avanço.

- Ajuste complementar: quando as duas magias gratuitas do Mago ficam pendentes depois de aplicar o nível, o atalho **Abrir grimório** também exibe o ponto dourado. Commit: `545dfd796c317e48402fca113389748a78215b77`.
- No commit anterior da interface (`e952629e04724aceba2903c140f3c03d32a17a69`), a validação estática e a verificação de sintaxe JavaScript passaram; o smoke test público também concluiu com sucesso. O ajuste complementar gerou uma nova rodada de validação, ainda em execução.


## 2026-12-13 — Referência visual da ficha e avanço cumulativo do Mago

### Referência visual
- O modelo enviado pelo usuário é referência de organização visual e densidade informacional, não de tópicos nem de regras. Não copiar os dados do Clérigo ilustrado.
- Commit `c0283c23b696e7831c6698fea78e68b5dff41973`: adicionada camada de estilo para pergaminho mineral, carvão e ouro envelhecido, preservando os dados e os controles atuais. O ajuste é uma primeira composição visual; requer inspeção visual no navegador antes de ser considerado aprovado.
- Ainda não foi feito teste visual real em navegador após o commit. Não declarar aprovação visual até esse teste.

### Estado confirmado da ficha Magoei
- Personagem: `Magoei`, ID 728, campanha 135, classe Mago, nível 1, XP 2.000.
- A ficha possui 0 linhas em `srd_character_class_levels`, embora registre nível 1 e 2.000 XP. PV atual/máximo: 6/6.
- Não alterar XP, nível, PV ou escolhas até a implementação do fluxo cumulativo estar consistente e validada. O alvo para nível 20 é 190.000 XP.
- A RPC atual `concluir_avanco_nivel_personagem_srd_v2` delega à função privada `concluir_avanco_nivel_personagem_srd`, que aplica somente o próximo nível, exige rolagem manual do Dado de Vida, distribuição integral dos pontos de perícia, talentos e aumento de atributo nos níveis múltiplos de 4, e bloqueia o Mago enquanto houver magias gratuitas anteriores não registradas.
- A estrutura atual não oferece uma forma segura de registrar em lote os benefícios automáticos e manter decisões pendentes por cada nível. Não simular 19 chamadas nem escrever nível 20 diretamente sem implementar esse fluxo.

### Próxima implementação obrigatória
- Criar progressão cumulativa que calcule os benefícios automáticos de todos os níveis liberados por XP, com decisões obrigatórias separadas por nível e sem rolagens/escolhas inventadas.
- Preservar o histórico de PV, perícias, talentos, atributos e magias; decisões ainda não resolvidas devem permanecer pendentes e navegáveis na ficha.
- Só elevar a ficha existente ao nível 20 depois de validar a consistência do novo fluxo e a forma de resolver as pendências acumuladas.


## 2026-12-13 — Progressão cumulativa aplicada ao Mago Magoei

- Commits no `main`: `c0283c2` (camada visual de pergaminho/carvão/ouro), `8b47469` (painel de decisões por nível), `4569c5d` (ordem final dos estilos), `03d400a` (PV com DVs pendentes), `655a883` (aprendizado de magias gratuitas por nível com salvamento parcial).
- Migrações aplicadas: tabela `srd_character_level_decisions`, RLS para leitura pelo dono, RPC `avancar_personagem_ate_nivel_srd` e atualização de `conceder_xp_personagem_srd` para consolidar automaticamente o nível liberado por XP.
- Magoei (ID 728, campanha Teste1 ID 135) foi atualizado diretamente de nível 1/2.000 XP para nível 20/190.000 XP, com uma linha de classe Mago nível 20 e 19 registros de decisões pendentes (níveis 2–20).
- Pendências registradas: 19 rolagens de d4; 19 distribuições de perícias; talentos gerais nos níveis 3, 6, 9, 12, 15 e 18; talentos bônus de Mago nos níveis 5, 10, 15 e 20; aumentos de atributo nos níveis 4, 8, 12, 16 e 20; duas magias gratuitas por nível de Mago dos níveis 2–20 (38 no total).
- Não foram inventados PV, escolhas de atributo/talento, perícias ou magias. PV permanece 6/6 até registrar as rolagens. Atributos, perícias, talentos e grimório atuais foram preservados.
- A concessão de XP agora chama a consolidação cumulativa quando o XP liberar níveis adicionais. O Mago pode salvar pares de magias gratuitas por nível progressivamente, sem bloquear o salvamento parcial do grimório.
- Validação de sintaxe: scripts inline compilados sem erro. A validação visual e o fluxo interativo ainda precisam de teste real no navegador; não declarar smoke test concluído sem essa verificação.


## 2026-12-13 — Correção da apresentação visual da ficha

- Commits no `main`: `3a24744` recompõe o resumo com arte do personagem em área lateral, dados de identidade e atributos em blocos compactos; remove o painel textual “Decisões aguardando o jogador” e a contagem de DVs pendentes do resumo. `184bcc3` remove avisos textuais extensos do topo e unifica botões, perícias, talentos, painéis e componentes do grimório em carvão, pergaminho e dourado, eliminando os estilos azuis/verde herdados na ficha.
- O resumo mantém PV como valor atual/máximo sem despejar a lista de rolagens que faltam. A pendência de magias é indicada por um ponto dourado discreto no próprio botão do grimório.
- Os dados de Magoei e seus registros de progressão não foram alterados nesta correção visual.
- Scripts inline compilados sem erro. A renderização final ainda precisa de inspeção no navegador para confirmar espaçamentos e responsividade; não declarar teste visual aprovado antes dessa etapa.


## 2026-12-14 — Recuperação do renderizador e validação da ficha

- Commit `b7691a1` removeu o painel de progressão textual restante do resumo e retirou a contagem textual de dados de vida pendentes; as decisões continuam acessíveis nos próprios tópicos da ficha.
- Durante a limpeza visual, foi detectada e corrigida uma regressão estrutural no renderizador principal. A versão atual foi reconstruída sobre a última base válida, preservando a lógica funcional anterior e reaplicando a composição visual em carvão, pergaminho e dourado.
- O resumo não apresenta o bloco “Decisões aguardando jogador”, nem a lista de DVs pendentes; o espaço de arte permanece integrado à composição e as informações essenciais aparecem em blocos compactos. A indicação de magia pendente permanece no botão do grimório.
- Verificação local dos scripts inline: todos compilam sem erro.
- GitHub Actions no commit `b7691a1`: `Static validation`, `Validate application JavaScript`, `Public pages smoke test` e `Build Android APK` concluídos com sucesso. O smoke test confirmou as páginas publicadas; o APK de depuração também foi compilado e o artefato publicado.
- Limite da validação: os checks automatizados confirmam sintaxe, contratos, páginas publicadas e build; não substituem a inspeção visual humana da composição em diferentes larguras de tela. Não foi alterado nenhum dado do personagem Magoei nesta etapa.


## 2026-12-14 — Correção emergencial de referência indefinida no resumo

- Após relato de erro em produção `pendingHitDice is not defined`, foi localizada uma interpolação residual no bloco de PV do resumo da ficha. A variável havia deixado de ser calculada quando a contagem textual de DVs pendentes foi removida.
- Correção aplicada no commit `d1e9392`: o resumo agora exibe somente `PV atual / PV máximo`, sem depender de `pendingHitDice`.
- Busca no arquivo confirmou ausência total da referência `pendingHitDice`; os dois scripts inline da página compilaram sem erro. Aguardar Actions/publicação para confirmar a correção no site.

## 2026-12-15 — Teste do Mago reiniciado no nível 1 e progressão sequencial

- Decisão de teste atualizada: validar o avanço real do Mago nível a nível, do 1 ao 20, sem pular níveis.
- Personagem de teste: **Magoei**, ID 728, campanha **Teste1**, ID 135, classe Mago, raça Anão.
- A ficha foi restaurada de nível 20/190.000 XP para nível 1/0 XP. PV permanece 6/6. Foram preservados atributos, talentos iniciais, perícias, familiar, especialização universalista, escolas proibidas e a lista original de 23 magias iniciais.
- Foram removidos somente os 19 registros de decisões artificiais criados para os níveis 2–20 e restaurada a linha de progressão de classe Mago para nível 1, sem PV acumulado inventado.
- Migração aplicada no Supabase e registrada no repositório: `20261216003000_srd35_sequential_levelup_flow.sql`.
- Novo contrato de progressão: concessão de XP calcula o nível desbloqueado e registra `niveis_pendentes`, mas mantém `srd_character_sheets.nivel` no nível efetivamente concluído. O jogador aplica um avanço por vez pela rotina existente, registrando o Dado de Vida, todas as graduações de perícia e as escolhas de talentos/atributos exigidas no nível.
- Ao concluir um nível, o histórico `srd_character_level_decisions` registra as decisões efetivamente aplicadas. Para o Mago, a decisão `wizard_spells` permanece pendente até que as duas magias gratuitas daquele nível sejam registradas no grimório; o próximo avanço continua bloqueado até resolver esse par.
- Testes de regressão adicionados em `tests/sequential-levelup-flow.test.js`, além dos testes da nova ficha e do grimório em `tests/campaign-sheet-v4.test.js`.
- **Validação pendente:** confirmar CI verde, publicação e teste autenticado do fluxo nível 1 → 2. Ainda não foi realizado teste visual real em navegador. Não iniciar o teste prático até que a validação automatizada e a integração estejam concluídas.

### Validação para iniciar o teste nível a nível
- GitHub Actions no commit `25dfed14b5ce4fb5d6dbb0a60e6e013c9984d18b`: Static validation concluída com **317 testes aprovados, 0 falhas**; 25 blocos de JavaScript verificados em 16 páginas ativas; contrato de clique manual do Dice confirmado.
- GitHub Actions no commit da ficha `8d91f4b752a2107152e3653af0ea2a1dbab49fc2`: `Validate application JavaScript`, `Static validation`, `Public pages smoke test` e `Build Android APK` concluídos com sucesso.
- Teste transacional no Supabase, usando identidade autenticada do Mestre e revertendo tudo ao final: conceder 1.000 XP manteve Magoei no nível efetivo 1, liberou apenas o nível 2 e criou uma decisão pendente; a simulação de aplicação atualizou a ficha para nível 2, calculou PV 12 e deixou somente `wizard_spells` pendente. A transação foi revertida; nenhum dado simulado foi salvo.
- Estado persistido após o teste: Magoei ID 728, Teste1 ID 135, nível 1, 0 XP, 0 níveis pendentes, PV 6/6, classe Mago nível 1. O próximo teste prático pode começar concedendo 1.000 XP pelo fluxo normal do Mestre.
- Limite: o smoke test verificou páginas públicas e o build, mas não substitui inspeção visual autenticada dentro da mesa. Registrar qualquer divergência visual/funcional observada no teste humano.


## 2026-12-15 — Reconstrução da linguagem visual limpa da ficha de campanha

- A captura enviada pelo usuário mostrou que a composição anterior não correspondia à direção artística solicitada. A orientação válida é: superfície transparente, sem caixas envolvendo cada dado, uso de tipografia, títulos, linhas e hierarquia visual; melhor aproveitamento da tela; experiência gamificada e limpa.
- Atualizada a composição principal para duas áreas integradas (arte do aventureiro e informações), com navegação textual horizontal abaixo, sem botões em blocos. A área de arte permanece ampla; quando não há imagem cadastrada, apresenta uma indicação tipográfica em vez de um símbolo decorativo isolado.
- Removidos visualmente fundos e bordas dos cartões nos editores; diálogos usam fundo translúcido e desfoque do conteúdo de trás. As linhas e os títulos fazem a separação dos assuntos.
- Tópico de magia renomeado para **Magias**; no editor, a escola do Mago é exibida em destaque discreto antes do conteúdo de magias. A estrutura de grimório/preparação continua funcional, sem alterar regras ou dados.
- Mantidos os sete tópicos e os indicadores dourados discretos para decisões pendentes e entregas do Mestre.
- Alterações em ficha.html nos commits 7b87339483d698ed10c8613199cab0a311dafa88 e 8b822f5c27a6505d1a78a9ecf37359f619012a5c. Adicionado teste de regressão para os novos contratos visuais.
- Limite da validação: código enviado ao branch main; ainda é necessário confirmar os checks automatizados e a inspeção visual autenticada em navegador. A ausência de arte cadastrada para o personagem naturalmente deixa o espaço de ilustração sem retrato.


## 2026-12-15 — Interface Character Experience: reconstrução dos tópicos

- O usuário solicitou eliminar os componentes visuais antigos e construir a consulta da ficha do zero, mantendo regras e dados. Foi substituída a composição interna dos sete painéis: atributos, perícias, talentos, magias, equipamento, combate e características agora usam markup próprio `vx-*`, sem chamar `dnd35RenderSkills`, `dnd35EquipmentMarkup` ou os antigos cartões de talentos para esses painéis.
- A ficha única mantém arte, identificação, estatísticas vitais e atributos; o conteúdo dos tópicos abre em overlay translúcido com blur e hierarquia tipográfica. Navegação textual, linhas sutis e indicadores dourados foram preservados.
- O tópico Magias separa escola, preparadas e acervo conhecido. O botão abre o modal do grimório, que recebeu uma camada visual independente de livro mágico: fundo translúcido, filtros, abas de grimório/aprendizado/preparação e listagem de magias sem cards flipados. A lógica existente de seleção, preparação, aprendizado e aprovação do Mestre foi preservada.
- Commits: `739aeb892269d3e8924f42dfb7f10cef72d737d6` (renderização própria) e `07e8f49ba3fccfd290a630248a0e4909e335c71f` (grimório independente).
- Teste de regressão para ausência de renderizadores legados nos tópicos foi adicionado. Validação final ainda depende de execução do workflow e inspeção visual autenticada; não declarar concluído até os checks terminarem.


## 2026-12-15 — Correção estrutural da ficha compacta (retorno do usuário)

- O usuário esclareceu que não quer tópicos navegáveis, caixas ou novas janelas para consultar a ficha. A versão anterior ainda contrariava essa definição; ela não deve ser considerada o resultado visual aprovado.
- A ficha de campanha foi reestruturada como uma página única: cabeçalho, arte e dados essenciais, atributos em faixa tabular, combate em tabela (CA normal/toque/desprevenido, iniciativa, BBA, agarrar e resistências), perícias em tabela de graduações/modificadores/total, talentos, magias, equipamentos e características visíveis no mesmo fluxo.
- Removida a navegação por tópicos da composição da ficha, o overlay de consulta e o botão/modal separado do grimório nessa experiência de consulta. O grimório e as magias conhecidas são listados diretamente na ficha; fluxos de edição/aprendizado permanecem sujeitos a revisão para garantir que não imponham navegação visual antiga.
- Fundo do conteúdo explicitamente transparente; seções sem cartões, bordas de caixa ou fundos preenchidos. A hierarquia usa linhas finas, títulos, texto e tabelas compactas. O CSS foi colocado ao final do head para prevalecer sobre estilos antigos ainda presentes no arquivo.
- Commit estrutural: ae0a110ab55661f573100d2b6c3ed903297f0b2e; precedência visual: 61eee5cf6d2cf2f3a2506b45002c4894bd41f4b0.
- Novos testes verificam página única, transparência, tabelas e ausência de overlays/navegação. Publicação e testes devem ser verificados antes de solicitar teste prático.


## 2026-12-15 — Diagramação da ficha baseada na referência enviada

- A referência do usuário define uma ficha diagramada, não uma página administrativa: retrato no quadrante superior esquerdo; identificação e metadados no quadrante superior direito; faixa horizontal de PV/CA/iniciativa/deslocamento/BBA/resistências; abaixo, três colunas assimétricas com atributos, perícias e resistências à esquerda, combate/talentos/características no centro e equipamentos/magias à direita.
- A composição de campanha foi alterada para essa hierarquia. Dados de raça, classe, nível, XP, dado de vida, tamanho e deslocamento ficam juntos na área de identificação, sem repetir o cabeçalho do personagem.
- Conteúdo sem cartões preenchidos ou molduras por seção. Tabelas usam alinhamento tabular, divisórias finas e tipografia serifada; a transparência pertence à ficha, enquanto o blur deve ser aplicado pelo modal/ambiente da mesa.
- Os seis atributos são dispostos horizontalmente; as três resistências ficam em uma faixa compacta. Indicadores dourados são inseridos junto a Atributos, Magias e Equipamentos quando há escolhas/entregas pendentes.
- Os dados continuam usando os valores e cálculos existentes do D&D 3.5; esta alteração reorganiza a apresentação, sem modificar regras ou escolhas do personagem.
- Commit da nova composição: `187181d493ea04266ccd206e20d3566dfaf7cb2d`; integração dos indicadores: `02018896681a9218bf35ef726cf7b52cf469a766`.
- Testes visuais foram atualizados para validar a estrutura de três colunas e a transparência. A publicação e inspeção visual ainda precisam ser verificadas antes do teste prático.

- Ajuste adicional: a tabela de perícias agora inclui o catálogo completo, inclusive perícias sem graduação, em vez de ocultar as perícias que não são de classe ou não receberam pontos. A seção foi ampliada para ocupar a largura combinada das duas primeiras colunas.
- A identificação do personagem não repete raça e classe na linha de subtítulo; esses dados aparecem uma única vez no quadro de metadados.


## 2026-12-16 — Refinamento da diagramação conforme a referência

- A arte e a identificação foram agrupadas no cabeçalho superior em duas áreas: retrato à esquerda; nome, tendência e metadados à direita.
- A faixa de valores essenciais organiza PV, CA/toque/desprevenido, iniciativa, deslocamento, BBA/agarrar e resistências.
- Abaixo, a ficha usa três colunas assimétricas: atributos e resistências à esquerda; combate, talentos e características no centro; equipamentos e magias à direita. A tabela de perícias ocupa a largura combinada das duas primeiras colunas, em vez de ficar espremida em uma coluna estreita.
- A tabela de perícias exibe o catálogo completo, inclusive perícias sem graduação, mantendo os cálculos existentes.
- O documento e a ficha ficam transparentes; o desfoque do ambiente é responsabilidade do modal da mesa. Foram removidos padding e fundo opaco do documento interno para evitar uma moldura artificial dentro do iframe.
- Os indicadores de pendência aparecem junto a Atributos, Perícias, Talentos, Magias e Equipamentos conforme o estado de cada personagem.
- Arquivos alterados: `ficha.html`, `tests/campaign-sheet-v4.test.js`. Commits de implementação: `187181d493ea04266ccd206e20d3566dfaf7cb2d`, `02018896681a9218bf35ef726cf7b52cf469a766`, `805f459c8ff9d0855fd3620029b91753fd51f2a6`, `12a1f99f04c23bba1f0f92da83c6e97c53a3aa1e`. Testes finais em `6d4608cf65678065b1c8812e3478b21818087530`.
- Ainda não declarar a experiência visual aprovada sem inspeção no navegador autenticado; a compilação, validação estática e smoke test de publicação são verificados separadamente.


## 2026-12-16 — Descrições sob demanda na ficha compacta

- Talentos: a ficha mantém o nome visível e recolhe a descrição em um elemento expansível no próprio nome. Ao clicar, o jogador consulta a descrição completa sem abrir outra página ou painel.
- Magias do grimório: a tabela passa a mostrar somente Magia, Escola e Círculo. A descrição longa é exibida sob demanda ao clicar no nome da magia.
- O comportamento usa o elemento nativo de expansão/recolhimento do navegador, sem novo menu, rota ou janela. As descrições continuam acessíveis por teclado.
- O ajuste não altera os registros, regras, escolhas, magias conhecidas ou preparadas; modifica apenas a densidade da apresentação.
- Commit: `fb507ee3e21c517fecc2fdbef5b853ae0541794a`.


## 2026-12-16 — Características e habilidades de classe sob demanda

- Traços raciais: os nomes ficam visíveis na ficha; as descrições são recolhidas e aparecem ao clicar no nome.
- Habilidades de classe: cada característica mantém o nome e o nível de aquisição visíveis; a descrição detalhada aparece ao expandir o nome.
- O texto explicativo geral da classe também fica recolhido em “Sobre as habilidades da classe”.
- Não foram alteradas regras, progressões ou dados da ficha. O ajuste é exclusivamente de apresentação e segue o mesmo padrão já aplicado a talentos e magias.
- Commit de implementação: `f641caf4ccce920ea8a8ed86db4e7abfd6ee8dd1`.


## 2026-12-16 — Características raciais e de classe sob demanda

- Traços raciais: cada entrada permanece como um título curto e clicável; sua descrição completa fica recolhida até a expansão. Para os registros que chegam como texto sem título separado, o rótulo é extraído sem alterar o texto descritivo armazenado.
- Características de classe: o nome de cada habilidade permanece visível; a descrição e o texto explicativo geral da classe ficam recolhidos. O nível de aquisição permanece como metadado compacto.
- O subtítulo “Características de classe” e o nome “Habilidades da classe · [classe]” permanecem visíveis para orientar a leitura.
- Não altera regras, dados da raça/classe, escolhas, nem a progressão. Somente a apresentação da ficha foi ajustada.
- Commit da implementação: `19f93b6618dd1862dd068739e437cf68cce4e19a`.


## 2026-12-16 — Área de magias preparadas na ficha

- O tópico Magias agora separa visualmente a escola de especialização, a área dedicada a “Magias preparadas” e o acervo permanente do Grimório.
- Cada magia preparada é apresentada como uma linha compacta com nome, círculo e resumo de dano/efeito extraído da descrição cadastrada. Magias sem dado de dano identificado são indicadas como “Sem dano direto” ou “Efeito”.
- O botão “Preparar magia” abre diretamente a etapa de preparação do grimório existente; “Consultar grimório completo” abre o acervo para consulta. As ações reutilizam o estado e a persistência já existentes, sem criar outro armazenamento.
- Para o Mago, a preparação continua independente do aprendizado: a magia permanece no grimório ao ser preparada ou retirada da lista de preparadas. Nenhuma regra de uso, consumo ou limite diário foi adicionada.
- Implementação de apresentação em `ficha.html`, commit `79fe46872bfe401ad614c6d41ecb57b41b8ddffc`.


## 2026-12-16 — Segunda proteção para erro de atributo INT ausente

- O usuário confirmou que o erro `Cannot read properties of undefined (reading 'INT')` persistiu após a proteção em `dnd35LanguageRules`.
- A revisão dos acessos encontrou outro caminho sem proteção: `dnd35PericiaBudget(state, attrs)` lia `attrs.INT` diretamente. Esse cálculo é chamado tanto na renderização/validação das perícias quanto na confirmação da criação da ficha.
- O cálculo agora normaliza `state`, recupera atributos da criação ou da ficha persistida quando `attrs` não é fornecido e usa INT 10 como fallback defensivo. O acesso à classe também passou a tolerar estado parcial.
- Foi adicionado teste de regressão específico para o orçamento de perícias com atributos ausentes.
- Commits: `b1fbe0312ddf650a1d48e6ec573016300dd4c72a` (correção) e `5b6545fec23d91069401e4a9f800097867163ef0` (teste e topo atual de `main`).
- A publicação e os workflows deste ajuste ainda precisam concluir; a correção não deve ser considerada validada no navegador até novo teste real da ficha.

## Refinamento visual da ficha de consulta do Mago (2026-12-16)

- Escopo: somente a apresentação da ficha de consulta/progressão em `ficha.html`; o fluxo independente de criação `criacao-mago.html` não foi alterado.
- Composição: removidos contornos/superfícies residuais dos wrappers da ficha; grade desktop redistribuída para dar largura útil à coluna de magias/equipamento; adaptação em duas colunas e coluna única em telas menores.
- Hierarquia: aumentada a legibilidade dos dados do cabeçalho, valores de XP, tabelas, títulos e resistências.
- Resistências: removida a linha redundante abreviada `F / R / V` da faixa superior. A seção dedicada mantém Fortitude, Reflexos e Vontade por extenso.
- Grimório: seção de Magias recebeu destaque visual e ações mais evidentes para preparar e consultar o grimório. A janela do grimório foi harmonizada com carvão/grafite/bronze, eliminando fundos claros de cartões e áreas de controle.
- Comportamento: nenhuma regra, cálculo, persistência, RPC, dado de personagem ou fluxo de criação foi alterado nesta mudança.
- Testes: adicionadas verificações de regressão para a nova grade, XP, nomes completos das resistências e contraste do grimório. Workflows acionados: validação estática, validação JS, smoke test público, build Android e publicação Pages; resultados devem ser confirmados antes de considerar a entrega publicada.
- Commit de implementação: `d66695ab846577359a7df035dd5f08816e7ac02f`.
- Commit de testes: `8c5fdc65c3ce0b5596c1bf4fc49e4708949869bf`.

## Dashboard MMORPG da ficha de consulta do Mago (2026-12-16)

- Direção visual: a ficha de consulta passa a ser organizada como dashboard de personagem de MMORPG, preservando a ficha de criação independente.
- Hierarquia principal: PV recebe destaque visual de recurso central; atributos e resistências formam a coluna de status; combate/ataques e talentos ficam no núcleo de consulta; equipamentos e magia ocupam a coluna de recursos.
- Perícias: movidas para baixo dos atributos na coluna de status. A tabela foi compactada para três colunas (Perícia, Graduação e Total); a graduação exibe em segunda linha o atributo/modificador e o bônus de perícia de classe quando aplicável.
- Grimório: permanece como área especial da coluna de recursos, com botão de acesso próprio e painel visual distinto.
- Responsividade: desktop em três colunas; telas intermediárias em duas áreas; celular em fluxo vertical.
- Escopo funcional: sem alteração em fórmulas, regras, dados persistidos, concessão de XP, progressão, preparação/consumo de magias ou criação do personagem.
- Testes de regressão acrescentados em `tests/campaign-sheet-v4.test.js` para estrutura do dashboard e tabela compacta.
- Commits: implementação `0e60affe13ec45c37351cfb34b057132ec874c45`; testes `8011bbbf29e860a0e2767a6a0354d51f993497cd`.

### Ficha de campanha — grimório unificado, perícias em duas partes e fórmulas dos recursos (2026-12-16)
- **Implementado no código de consulta (`ficha.html`):** commit inicial `9c469782be2b3367dbbf3b7afc558598570d6c9a`; remoção do gatilho de preparação separado `4ba430921edbb21cf4a0cdcde839d835551971d9`; detalhamento da regra de deslocamento `95cdbc2c4f4b3e37addd733a6aae406d74f1bc10`.
  - O tópico Magias deixou de oferecer dois acessos concorrentes (“Preparar magia” e “Consultar grimório completo”). Agora há um único botão **Abrir grimório · consultar, aprender e preparar**. O fluxo centraliza consulta das magias conhecidas, leitura de descrição e parâmetros (alcance, alvo, área, efeito, duração, tempo de conjuração, componentes, resistência e CD), aprendizado e organização/preparação. Dentro do grimório, as etapas passam a se chamar “Meu grimório”, “Aprender magia” e “Preparar e organizar”. A lista de magias preparadas e os botões de conjuração/consumo continuam visíveis na ficha.
  - As perícias foram retiradas da coluna lateral estreita e passam a ocupar a largura integral abaixo das três colunas principais, divididas em duas tabelas lado a lado. Todas as perícias continuam listadas, inclusive sem graduação. Cada linha expõe graduação, modificador do atributo, bônus de classe, racial, talento, sinergia, penalidade de armadura e total; o cálculo permanece `graduação + atributo + classe + racial + talento + sinergia − armadura`.
  - PV, CA, iniciativa, deslocamento e BBA ganharam um controle discreto **Ver fórmula**, que expande a composição/critério do valor. Para deslocamento, a ficha compara o deslocamento racial com o efetivo retornado pelo cálculo de campanha; não substitui o cálculo do banco.
- **Testes de regressão (`tests/campaign-sheet-v4.test.js`):** commit inicial `1e320b74bc6284aa71b2b2e67b931de57137e154` revelou três expectativas antigas/inconsistentes; os testes foram ajustados ao grimório unificado e aos cards de magia no commit `43ad1be4e9bd6cdbdd8c4a46d72d981750b1da26`. A validação estática desse último commit concluiu com sucesso; smoke test público e deploy Pages do código mais recente ainda precisam concluir.
- **Banco de dados:** nenhuma migration ou alteração de registros foi necessária. O fluxo existente de descanso longo, estudo, limite diário, preparação e consumo automático foi preservado; esta mudança é de interface/consulta e detalhamento.
- **Validação manual:** ainda não executada. O usuário fará o teste prático na ficha real do Mago depois de a publicação concluir; os testes automatizados e o smoke test não substituem a conferência autenticada do grimório e das tabelas.
- **Próxima ação:** conferir os workflows do commit de testes `1e320b74bc6284aa71b2b2e67b931de57137e154`; corrigir qualquer falha automatizada e só então considerar a versão pronta para teste prático.

### Reorganização da arte e das colunas da ficha de campanha (2026-12-16)
- A arte do aventureiro foi retirada do cabeçalho e transferida para o topo da coluna esquerda, ocupando o espaço anteriormente usado pelo conjunto de atributos, resistências, equipamento e magias. A área da arte agora tem perfil vertical ampliado e altura responsiva.
- O cabeçalho de identidade passa a ocupar toda a largura disponível, com os fatos do personagem reorganizados em faixa horizontal.
- A coluna central reúne atributos, resistências, equipamento e magias. A coluna esquerda reúne arte, combate/ataques e talentos. Características ficam no fim da coluna central. Perícias permanecem em coluna própria à direita.
- Em larguras intermediárias, a ficha usa duas colunas e as perícias passam para a faixa inferior; em celular, as áreas são empilhadas e a arte reduz sua altura mantendo proporção vertical.
- Escopo: alteração estrutural e visual. Não foram alterados cálculos, regras, valores, dados persistidos, progressão, grimório ou consumo de magias.
- Teste de regressão atualizado para validar a posição da arte, cabeçalho, ordem das seções e presença do layout vertical em tests/campaign-sheet-v4.test.js.
- Commits: layout inicial a593a66e31268a21429c156b13be6d125f78c524; testes af8aa9d174f7488ea8c5876a7f9b79ec9f7e3cab; correções de concatenação JavaScript 8d86c4cd3e7d91789b6f38be8d28c76d008ac294 e 43456d10392c5bcb6adf991f53492892af1b354a.
- Validação estática e validação de JavaScript concluídas com sucesso no commit 43456d10392c5bcb6adf991f53492892af1b354a; smoke test público, build Android e publicação Pages estavam em execução na última consulta. A validação manual autenticada continua reservada ao teste prático na ficha real.


## 2026-12-16 — Perícias em duas colunas legíveis na lateral direita

- A seção Perícias permanece exclusivamente na coluna direita da ficha de campanha e agora distribui o catálogo completo em duas listas lado a lado, sem rolagem horizontal.
- Cada perícia exibe nome, graduação, total e a composição dos modificadores em uma linha secundária: atributo, classe, racial, talento, sinergia e penalidade de armadura. Nenhum componente do cálculo foi removido.
- A tipografia das perícias foi ampliada e ganhou contraste; as duas colunas se mantêm em telas estreitas com ajuste tipográfico responsivo.
- Alteração somente de apresentação; fórmulas, regras, dados e progressão permanecem inalterados.
- Testes atualizados para verificar a estrutura em duas colunas, a presença de todos os modificadores e a ausência de largura mínima que causava rolagem horizontal.


## 2026-12-16 — Reorganização de Características e Talentos

- Características foi movido para a coluna esquerda, logo abaixo de Combate e ataques.
- Talentos foi movido para a coluna central, logo abaixo de Magias.
- Traços raciais, características e habilidades de classe continuam disponíveis por clique no nome; as descrições permanecem recolhidas inicialmente.
- A introdução “Sobre as habilidades da classe” e o bloco de Proficiências também ficam recolhidos, abrindo ao clicar nos respectivos títulos.
- Alteração apenas de composição e apresentação; conteúdo, requisitos e regras dos talentos/características não foram modificados.
- Testes de layout e de recolhimento atualizados.

## Ajuste visual das perícias — 16/12/2026
- A tabela de perícias foi reorganizada para exibir cada parcela do cálculo em coluna numérica independente: Graduações, atributo, classe, racial, talento, sinergia, armadura e total.
- Removida a linha descritiva por perícia que concatenava abreviações e nomes de atributos (ex.: INT, Cl, Rac, Tal, Sin, Arm).
- Colunas numéricas estreitas, com cabeçalhos compactos; coluna do nome preserva maior largura. Mantida a divisão em duas tabelas paralelas para evitar uma lista excessivamente longa.
- Alteração exclusivamente de apresentação; fórmula e fontes dos modificadores permanecem inalteradas.

## Refinamento das colunas de perícias — 16/12/2026
- Cabeçalhos substituídos por siglas de no máximo duas letras: Gr (graduações), At (atributo), Cl (classe), Rc (racial), Tl (talento), Sn (sinergia), Ar (armadura) e To (total). Os títulos completos ficam disponíveis no próprio cabeçalho.
- Aumentados o tamanho da fonte e o espaçamento dos valores numéricos; removida quebra de texto nos cabeçalhos para impedir sobreposição.
- Mantida a coluna Perícia com maior largura e preservada a fórmula de cálculo.

## 2026-12-16 — Faixa de recursos à direita e retrato ampliado

- A faixa horizontal de PV, CA, Iniciativa, Deslocamento e BBA foi deslocada para começar a 27% da largura da ficha, ocupando os 73% restantes à direita em telas largas.
- O espaço à esquerda da faixa fica livre e acompanha a área do retrato; a arte do aventureiro foi ampliada para uma altura responsiva entre 460 e 760 px.
- Em telas de até 1120 px, a faixa volta a ocupar toda a largura para preservar a leitura e evitar compressão dos cinco indicadores.
- Alteração exclusivamente visual em `ficha.html`; valores, fórmulas, regras e dados persistidos não foram alterados.
- Commit de implementação: `b9dc7f19ca5e24204d26ceb65aafce246505c635`.

## 2026-12-16 — Refinamento da faixa de PV, CA e demais recursos

- Em telas largas, a faixa de PV, CA, Iniciativa, Deslocamento e BBA passa a iniciar em 34% da largura útil e ocupa os 66% restantes, evitando avançar sobre a coluna esquerda da arte.
- Os cinco indicadores foram compactados: altura fixa de 54 px, espaçamentos internos menores, tipografia reduzida e barra de PV mais fina.
- A arte do aventureiro foi ajustada para altura responsiva entre 410 e 590 px, mantendo a coluna esquerda como área visual principal.
- Em larguras menores, a faixa permanece em largura total e usa dimensões compactas sem comprimir excessivamente os indicadores.
- Alteração apenas de CSS em `ficha.html`; cálculos, valores e regras não foram modificados.
- Commit: `1bed0106ce28ec57f06e747cc70c9eb8e692e842`.


## 2026-12-16 — Correção de RLS para arte da ficha D&D 3.5

- Corrigido no Supabase de produção o bloqueio de upload de arte no bucket público `midia`, que retornava `new row violates row-level security policy`.
- Criadas políticas de Storage para INSERT, SELECT e UPDATE restritas ao caminho `dnd35/characters/{id}/art.(png|jpg|webp)`.
- A autorização exige usuário autenticado e comprovação de que o personagem indicado no caminho pertence ao usuário (`characters.user_id = auth.uid()`). Isso também permite o fluxo de substituição de arte com `upsert: true`, sem abrir uploads gerais no bucket.
- Políticas verificadas no catálogo `pg_policies` após a migração. A tentativa real de upload ainda precisa ser confirmada na sessão autenticada do usuário.
- Migração Supabase: `allow_owned_dnd35_character_art_uploads`.
- Nenhuma regra de ficha, dado de personagem ou layout foi alterado.


## 2026-12-16 — Correção de alinhamento visual da ficha e perícias

- Corrigido o deslocamento excessivo da faixa PV/CA/Iniciativa/Deslocamento/BBA: removido o recuo lateral acumulado de 34% e restabelecida a faixa alinhada à largura do seu contêiner, com cinco cartões em grade uniforme e espaçamento consistente.
- Corrigida a apresentação de “Ver fórmula”, removendo bordas/linhas herdadas e normalizando o resumo dos detalhes.
- Reforçada a visibilidade dos valores numéricos das perícias, preservando as colunas de graduações, atributo, classe, racial, talento, sinergia, armadura e total. As duas tabelas seguem lado a lado em telas largas e empilham em telas menores.
- Ajuste exclusivamente CSS; cálculos, regras e dados não foram modificados.
- Commit: `c3ddac4af23c98bd8161ca024f9949badfad4e47`.
- A conferência visual final depende de recarregar a ficha no navegador; não foi simulada uma sessão autenticada com a ficha real.


## 2026-12-16 — Segunda correção RLS da arte D&D 3.5

- Investigação após novo relato identificou erro na expressão regular das três políticas anteriores: o ponto da extensão havia sido escapado em duplicidade, fazendo a condição não reconhecer `art.png/jpg/webp`.
- As políticas INSERT, SELECT e UPDATE foram recriadas usando `[.]` para corresponder ao ponto literal da extensão.
- Confirmado no banco que a ficha 728 pertence ao usuário autenticado associado ao objeto existente e que `arte_url` aponta para `dnd35/characters/728/art.png`. A política corrigida agora reconhece esse caminho e mantém a verificação de propriedade em `characters.user_id`.
- A tabela `characters` também possui política de UPDATE para o proprietário, permitindo atualizar `arte_url`.
- Migração aplicada: `fix_dnd35_art_storage_policy_pattern`. Políticas verificadas no catálogo `pg_policies`.
- Ainda é necessário confirmar o upload/substituição real pela sessão do navegador do usuário.


## 2026-12-16 — Reestruturação do fluxo de alteração da arte D&D 3.5

- Nova investigação encontrou uma dependência desnecessária de `upsert: true`: cada troca tentava sobrescrever o mesmo objeto, exigindo simultaneamente INSERT/SELECT/UPDATE no Storage e deixando a substituição vulnerável às políticas RLS.
- O fluxo de consulta agora gera um caminho imutável e exclusivo por envio (`dnd35/characters/{id}/art-{timestamp}-{sufixo}.{ext}`) e faz upload sem upsert. Depois atualiza `characters.arte_url` e exige confirmação de uma linha retornada por `.select('id').maybeSingle()`; se nenhuma linha for atualizada, informa explicitamente em vez de aparentar sucesso.
- O fluxo valida sessão autenticada antes do envio e registra o erro completo no console para diagnóstico.
- Políticas de Storage INSERT/SELECT/UPDATE atualizadas para aceitar o padrão de nome versionado, sempre limitado ao proprietário da ficha. Regex testada no banco para PNG, JPG e WebP; tanto caminhos versionados quanto o legado são reconhecidos.
- Migração aplicada: `allow_versioned_dnd35_art_paths`.
- Commit de implementação: `ca217f1ae35e12d5ee9188ed172214f5b625e8f1`.
- Ainda falta confirmar a troca real na sessão autenticada do usuário e confirmar os workflows/deploy Pages.

- Ajuste de regressão dos testes: o workflow de validação estática revelou dois testes antigos que ainda exigiam cabeçalhos de perícia de um layout anterior (três colunas “Graduação e modificadores”), incompatível com a tabela atual de parcelas numéricas Gr/At/Cl/Rc/Tl/Sn/Ar/To. As expectativas foram atualizadas para o HTML atual e foi acrescentado teste do fluxo de upload versionado. Commits: atualização dos testes `6a72b758ddd956d0a9cf131fb4e22f3ee7007e58`; teste do upload `626c8f1574ff5d5a215eb78139475893b90e3dde`.


## 2026-12-16 — Compatibilidade de arte entre renderizadores da ficha

- Os registros de produção confirmaram que o Storage recebeu a imagem e que `characters.arte_url` foi atualizado para um caminho versionado. A ficha 728 passou a apontar para o novo objeto, portanto o bloqueio RLS já não era a falha ativa.
- Identificada uma incompatibilidade de persistência: o renderizador D&D 3.5 consulta `arte_url`, enquanto o renderizador legado da ficha consulta `retrato_url`. O fluxo de alteração atualizava somente `arte_url`, deixando o campo legado desatualizado.
- O fluxo agora atualiza os dois campos na mesma operação e sincroniza ambos no estado em memória antes de redesenhar a ficha. Isso permite que os dois renderizadores exibam a arte recém-enviada.
- Acrescentado teste de regressão para a sincronização dos campos. Corrigida também a expressão regular inválida nos testes de cabeçalho das perícias que fazia o workflow estático falhar antes de executar a suíte completa.
- Commits: `8621b302c634902bcdca6c861c56ae0f07e962d1` (ficha) e `0626de272c622cac3ae652e22a8186b4e6548308` (testes).
- Aguardar validação estática e publicação Pages antes de considerar a correção pronta para teste no navegador.

- Correção adicional da suíte: três expectativas que escapavam tags HTML foram trocadas por verificações literais, evitando erro de parsing das regex no Node. Commit: `7ab24d147b0cbc3ce4b61782a3673a4cb5da7658`.


## 2026-12-16 — Ampliação vertical da área de arte

- Aumentado o limite vertical da área da arte do aventureiro para ocupar o espaço vazio identificado acima do fim da coluna esquerda.
- Desktop: altura responsiva de 500 a 780 px; área vazia e imagem compartilham a mesma altura. Mobile: limite responsivo de até 640 px.
- Mantido `object-fit:contain` para não cortar a arte enviada. Nenhuma alteração em dados ou regras.
- Commit: ` 69bcf057298125db7d0b2ddbd3fbdb16b6b07210 `.
- Aguardar publicação Pages e validar visualmente com a referência do usuário.


## 2026-12-16 — Preenchimento integral da área de arte (correção da proporção)

- O novo print confirmou que o espaço vazio não era causado apenas pela altura do contêiner: a imagem horizontal estava sendo renderizada com `object-fit:contain` e alinhamento inferior. Isso preservava a imagem inteira, mas a deixava concentrada no rodapé do quadro alto.
- Corrigido no último bloco CSS de `ficha.html`, depois de todas as regras anteriores, para que a imagem ocupe 100% da largura e da altura do quadro com `object-fit:cover` e foco central levemente acima do centro. Assim o espaço superior também passa a ser preenchido, preservando a proporção e aceitando corte das laterais da arte horizontal.
- Nenhuma regra, fórmula, dado de personagem ou fluxo de upload foi alterado.
- Commit da ficha: `bf1d1f4c88c08789a8943c6fd6eef225cf047291`.
- Aguardar workflow e publicação Pages; a conferência visual final ainda depende de recarregar a ficha real no navegador.


## 2026-12-16 — Remoção de deslocamento duplicado no cabeçalho da ficha

- Removido o campo “Deslocamento” da linha de identidade que reúne Raça, Classe, Nível, XP, Dado de Vida e Tamanho.
- Mantido o indicador dedicado de Deslocamento na faixa inferior de recursos, que continua exibindo o valor calculado. Nenhum cálculo ou dado foi alterado.
- Commit da ficha: `5e928bda02ddc98f4d6b89c6d0d76f5d5aab0409`.


## 2026-12-16 — Editor de arte antes do envio (D&D 3.5)

- O seletor de imagem agora abre uma janela de edição antes de qualquer upload ou aplicação à ficha.
- O editor oferece pré-visualização em proporção 4:5, zoom, posição horizontal e posição vertical/altura do enquadramento.
- “Salvar e aplicar” gera uma imagem JPEG recortada em alta resolução (1000 × 1250) e só então a envia para o Storage e atualiza `arte_url` e `retrato_url`; cancelar descarta a seleção e mantém a arte atual.
- Na criação de personagem, a imagem editada fica como pré-visualização e será enviada no fluxo normal de criação, sem upload antecipado.
- O processamento é feito localmente no dispositivo via canvas; não depende de serviço externo de edição. Nenhuma regra de jogo ou fórmula foi alterada.
- Commit da ficha: `2b088aaea001af2cbb95610afac7473e15f57598`.


## 2026-12-16 — Recorte direto com moldura móvel e redimensionável

- Substituído o editor anterior baseado em zoom e barras deslizantes por uma área de trabalho que exibe a imagem original inteira, sem recorte inicial.
- Uma moldura de seleção sobre a imagem pode ser arrastada para qualquer direção; oito alças (quatro cantos e quatro laterais) permitem ajustar largura e altura diretamente.
- A seleção é calculada em coordenadas proporcionais à resolução original, de modo que o recorte final usa os pixels da imagem original, não a pré-visualização reduzida na tela.
- A saída mantém a proporção livre definida pelo usuário e é limitada a 2000 px no maior lado para equilibrar qualidade e tamanho. Cancelar não altera a arte existente; confirmar continua usando o fluxo de upload já existente.
- Ajustes de interação por ponteiro funcionam com mouse e toque. Nenhuma regra ou dado de jogo foi alterado.
- Commit da ficha: `3bbc7886a39030d1b66e3313d9df20d01a8bb65b`.

## 2026-12-16 — Integração da loja da campanha com equipamento ativo na ficha D&D 3.5

- Mantido o fluxo existente de loja: o Mestre publica itens selecionados do catálogo srd_equipment; o jogador compra pela loja da campanha; a RPC srd_campaign_shop_buy debita o ouro, registra a compra e insere/atualiza srd_character_equipment com equipado=false. Não foi criado catálogo, loja ou inventário paralelo.
- A seção da ficha passou a apresentar os itens comprados/recebidos como inventário da campanha, com quantidade, descrição e propriedades catalogadas. Itens equipáveis exibem controle discreto para equipar/desequipar; itens de uso geral continuam no inventário sem receber efeitos não auditados.
- Equipar uma arma, armadura ou escudo desativa outro item ativo do mesmo grupo funcional, evitando duas armas ativas, duas armaduras ou dois escudos simultâneos. Acessórios podem coexistir no inventário equipado; nenhum efeito mecânico de acessório é presumido.
- A CA continua sendo calculada pela RPC D&D 3.5 existente, que consulta srd_character_equipment.equipado, soma separadamente bônus de armadura e escudo e aplica o limite máximo de Destreza da armadura. A ficha recarrega os dados e o cálculo após cada alteração.
- A arma equipada passa a preencher a primeira linha de Ataques com nome, dano, crítico, incremento de alcance e tipo de dano vindos do catálogo. Bônus de ataque e resolução de ações permanecem fora da automação, conforme escopo do projeto.
- A penalidade normal de armadura/escudo dos itens equipados do catálogo é somada automaticamente às perícias que têm penalidade de armadura (incluindo o dobro em Natação). A penalidade adicional por não proficiência permanece condicionada à classificação validada da categoria de armadura/escudo; não é inferida quando o catálogo não fornece essa classificação.
- Alteração de interface em ficha.html; sem alteração de schema ou funções SQL. Validação estática, workflows e teste real autenticado ainda precisam ser confirmados.

 
## 2026-12-16 — Slots permanentes de equipamento na ficha

- A seção de equipamento da ficha de campanha agora apresenta uma grade persistente de espaços visuais no estilo RPG: mão principal, mão secundária/escudo, armadura, cabeça, olhos, pescoço, ombros, torso, braços, item empunhado, luvas/manoplas, cintura, pés e dois espaços de anel.
- Os espaços permanecem visíveis quando vazios; quando um item compatível está equipado, o slot mostra seu nome e permite retirá-lo diretamente.
- O inventário da campanha permanece abaixo da grade e continua exibindo os itens adquiridos, suas descrições e propriedades. A ação Equipar/Desequipar permanece disponível na lista.
- A classificação de acessórios mágicos usa categorias e nomes do catálogo D&D 3.5; itens genéricos de “wondrous_items” não são automaticamente tratados como vestíveis. Foram contemplados os tipos de itens identificados no catálogo: óculos/olhos, elmos/chapéus/tiaras, amuletos/periapto/medalhões, capas/broches, vestimentas, braçadeiras/braceletes, luvas/manoplas, cintos e botas/sapatilhas.
- O catálogo de anéis permite até dois itens equipados simultaneamente, conforme a regra de D&D 3.5. A interface não atribui efeitos automáticos a acessórios que ainda não tenham mecânica auditada.
- Alteração apenas de apresentação e classificação no cliente; sem alteração de schema ou RPC. A validação de interação autenticada, incluindo equipar/desequipar e recálculo de CA, ainda precisa ser feita na ficha real.
- Commits da ficha: `1700d8bc5f1fc9a57408a9234bd873a3b9eb356e` (slots visuais) e commit subsequente da regra de dois anéis.

- Ajuste visual solicitado em 2026-12-16: os 15 slots devem ocupar exatamente três fileiras de cinco colunas dentro do tópico Equipamento central da ficha; não alterar a posição do tópico. Em telas estreitas, preservar as três fileiras de cinco com células mais compactas e rolagem horizontal do painel, em vez de reempilhar os slots.
- Relato do usuário: a publicação anterior não refletiu a alteração no site. A implementação só será considerada entregue após validar o HTML publicado, além da execução dos workflows.

- Correção do problema de publicação/integração relatado pelo usuário: a primeira implementação havia alterado `dnd35EquipmentMarkup`, mas a ficha real V4 monta o tópico central por `gamePanels[4][2]`, que continuava usando apenas `gameEquipmentRows`. Por isso os slots não apareciam na ficha efetivamente renderizada. Corrigido o ponto de integração: o tópico central `vx-topic-equipment` agora renderiza `dnd35EquipmentMarkup(state)`, mantendo o título existente "Equipamento".
- Grade ajustada para exatamente 3 fileiras × 5 colunas, com cartões compactos em orientação vertical. O painel permanece dentro da coluna central da ficha; inventário e controles ficam abaixo da grade.
- Teste de regressão criado em `tests/equipment-slots-layout.test.js`: verifica os 15 slots, o vínculo com o tópico central real e a grade 3×5.
- Commit da integração/grade: `0a1a88ae4207fda8854546bc525fa2a325037d54`. Commit do teste de regressão: será registrado após criação.
- A verificação pública do site anterior passou no smoke test, mas isso só confirma disponibilidade das páginas, não a presença do painel após autenticação. A validação visual autenticada ainda não foi possível nesta sessão; não declarar a mudança confirmada no navegador até conferir a ficha logada.

- Correção de layout efetivamente integrada no painel V4 central em commit `0a1a88ae4207fda8854546bc525fa2a325037d54`. O teste de regressão `15 equipment slots render inside the central equipment topic in a 3x5 grid` passou no workflow de testes (338 aprovados no total; 2 falhas preexistentes em testes de perícias e upload de arte).
- O CSS da grade 3×5 está na própria `ficha.html`; foi incluída uma verificação adicional no smoke test público para detectar CSS ausente/desatualizado. A publicação visual autenticada ainda não foi confirmada, pois o browser de automação não pôde iniciar nesta sessão.


## 2026-12-16 — Correção do escopo visual de equipamento

- Ajuste feito após esclarecimento do usuário: a seção deve conter somente os 15 slots persistentes e, logo abaixo, um inventário em grade no estilo MMORPG.
- Os slots mostram apenas o nome do espaço, o item equipado quando houver e a ação para desequipar. Removidos os glifos/ícones decorativos e o texto auxiliar de contagem/espaços.
- O inventário agora mostra exclusivamente os itens não equipados, em cartões de grade compactos; o botão Equipar move o item para seu slot. Desequipar retira do slot e o item reaparece no inventário após recarregar a ficha.
- Removidos deste tópico a lista antiga de itens com descrições/propriedades, o bloco de equipamento manual e quaisquer seções adicionais de riquezas, registro ou carga. Não foram solicitados e não fazem parte desta interface.
- Alteração aplicada em `ficha.html`, commit `79a8e03292b7a734b5491d13a516735ef7dca19f`. Teste de regressão ampliado em `tests/equipment-slots-layout.test.js`, commit `undefined`, para verificar a grade do inventário, a separação entre equipados/não equipados e ausência dos elementos extras.
- A interação de equipar/desequipar continua usando o fluxo existente de `srd_character_equipment`; não houve alteração no banco ou nas regras de catálogo. A validação visual autenticada e a execução da suíte após este ajuste ainda estão pendentes.


## 2026-12-16 — Células quadradas de equipamento

- Ajustados os 15 slots para proporção 1:1, preservando a grade de três fileiras por cinco colunas. Removidas alturas mínimas fixas que produziam cartões retangulares, inclusive no breakpoint móvel.
- As células do inventário também passaram a ser quadradas, mantendo cinco colunas e a apresentação em grade estilo MMORPG.
- Teste de regressão ampliado para exigir `aspect-ratio:1/1` tanto nos slots quanto nas células do inventário.


## 2026-12-16 — Rótulo de slots vazios fora dos quadrados

- Slots continuam quadrados. O interior fica sem texto quando não há item equipado; quando ocupado, exibe o nome do item (por exemplo, espada longa, espada curta ou escudo).
- O nome do espaço (cabeça, mãos, anel etc.) e o estado “Vazio” são exibidos abaixo do quadrado, sem ocupar a área interna. Em slots ocupados, o estado vazio não aparece.
- Teste de regressão ampliado para conferir o conteúdo interno e o rótulo externo.

## 2026-12-16 — Mão secundária sem restrição a escudo

- O slot anteriormente rotulado “Mão secundária · Escudo” agora se chama apenas “Mão secundária”.
- O slot pode exibir escudo, arma marcada para a mão secundária (`off_hand`) ou item empunhado compatível; não altera as regras de proficiência nem transforma qualquer item em equipamento válido para a mão.
- Mantida a identificação interna do slot para preservar compatibilidade com itens/escudos já equipados. Adicionado teste de regressão para o rótulo e a exibição de itens da mão secundária.
- Alterações aplicadas diretamente em `main`; validação visual autenticada ainda depende de conferir a ficha publicada.


### Slots de equipamento — silhuetas para espaços vazios (2026-12-16)
- Os 15 slots da ficha de campanha agora exibem uma silhueta SVG própria quando estão vazios: arma, mão secundária, armadura, cabeça, olhos, pescoço, ombros, torso, braços, item empunhado, luvas, cintura, pés e os dois anéis.
- As silhuetas são contornos monocromáticos discretos, centralizados no quadrado; não dependem de imagens externas nem de fontes de ícones. Ao equipar um item, a silhueta desaparece e o nome do item ocupa o slot.
- Mantidos o arranjo 3×5, os rótulos e o indicador “Vazio” abaixo do quadrado. Nenhuma regra de equipamento ou dado do personagem foi alterado.
- Teste de regressão atualizado para verificar o renderizador por tipo de slot, a presença da silhueta no espaço vazio e sua substituição quando o slot está ocupado. Validação automatizada e inspeção visual autenticada ainda precisam ser executadas.


### Inventário espacial estilo RPG e silhuetas monocromáticas — 2026-12-16
- Mantida a grade fixa dos 15 slots de equipamento em 3×5 e a correspondência de cada categoria: mão principal, mão secundária, armadura, cabeça, olhos, pescoço, ombros, torso, braços, item empunhado, luvas/manoplas, cintura, pés e dois anéis.
- Direção visual aprovada: esboços monocromáticos em preto, branco e cinza, com hachuras e baixa opacidade para comunicar espaço reservado, não item adquirido/equipado. A arte colorida não será usada como placeholder.
- O inventário passou a calcular a ocupação espacial de cada item e reservar células reais numa grade de 10 colunas com preenchimento automático compacto. A estrutura aceita dimensões explícitas do catálogo (inventory_width/inventory_height, grid_width/grid_height ou espacos_largura/espacos_altura) e, enquanto esses metadados não existem, usa regras provisórias por categoria/nome: anel 1×1; óculos/lentes 2×1; armadura, escudo e botas 2×2; armas longas 1×3; luvas 2×1; demais itens 1×1.
- Cada cartão declara largura/altura e número de espaços ocupados; itens maiores reservam células contíguas e não podem ser colocados por cima de outro cartão. O cálculo por metadados é a fonte futura de verdade; as inferências por nome são apenas fallback temporário até os tamanhos serem auditados no catálogo.
- Os itens no inventário reutilizam a linguagem visual monocromática dos placeholders de equipamento enquanto ainda não há arte individual do catálogo. A arte final desenhada para cada item será produzida posteriormente, como solicitado.
- Alterações em ficha.html e tests/equipment-slots-layout.test.js; validação visual autenticada e execução de workflow após esses commits ainda pendentes.


### Atualização efetiva dos slots e inventário espacial — 2026-12-17
- Corrigidos os placeholders simplificados: cada um dos 15 slots agora usa uma ilustração monocromática detalhada em estilo esboço, com traço/hachura e escala maior. Correspondência exata: espada, escudo, armadura, elmo, óculos, amuleto, ombreiras, veste de torso, braçais, bastão/varinha, luvas/manoplas, cinto, botas e dois anéis.
- Mão secundária usa escudo como placeholder; luvas/manoplas permanecem exclusivamente no slot próprio. Torso usa veste, separado da armadura. Item empunhado usa bastão/varinha.
- O inventário espacial permanece visível mesmo vazio, como grade de 10 colunas com células quadradas. Cada item reserva células contíguas conforme largura/altura do catálogo; o fallback atual por categoria/nome permanece provisório até registrar as dimensões definitivas no catálogo.
- Itens no inventário recebem esboço neutro ou da categoria enquanto não houver arte individual do item. Ao equipar, o registro sai da grade de inventário e ocupa o slot de equipamento correspondente; ao desequipar, retorna ao inventário.
- `ficha.html` atualizado; `tests/equipment-slots-layout.test.js` atualizado para validar os 15 slots, estilo de esboço, escudo na mão secundária, grade vazia e dimensões dos itens.
- Última validação de workflow conhecida no commit anterior `918b2e1`: teste de sintaxe JS passou e smoke test de páginas públicas passou; validação estática falhou em 3 testes (incluindo sintaxe do teste de equipamento, corrigida posteriormente, e dois testes preexistentes de perícias e upload de arte). As mudanças subsequentes em `ficha.html` ainda aguardam CI e inspeção visual autenticada.


### Integração das ilustrações bitmap nos slots — 2026-12-17

- Incorporado em `ficha.html` o atlas bitmap gerado a partir das ilustrações aprovadas, sem redesenho vetorial.
- Os 15 espaços vazios usam recorte individual do atlas: mão principal, mão secundária (escudo), armadura, cabeça, olhos, pescoço, ombros, torso, braços, item empunhado, luvas, cintura, pés e anéis 1 e 2.
- O atlas está em `assets/equipment-slots.webp`; grade, rótulos e comportamento de itens equipados/inventário foram preservados.
- Teste de layout atualizado para validar o carregamento do atlas e o mapeamento dos 15 quadros. A publicação e a execução do CI precisam ser verificadas após o commit.


## Ajuste estrutural dos slots de equipamento — 17/12/2026

- A ilustração vazia é aplicada diretamente como imagem de fundo do próprio elemento `.dnd35-equip-slot`.
- Removido o contêiner interno `.dnd35-slot-placeholder-wrap`: não existe mais um quadrado dentro de outro.
- Ao equipar um item, a arte vazia é removida e o mesmo elemento exibe o item.
- Testes atualizados para impedir a reintrodução do quadrado interno.


### Correção visual dos slots sem moldura — 17/12/2026

- Corrigido o erro da implementação anterior: o elemento do slot ainda desenhava borda, fundo escuro e preenchimento interno, fazendo a ilustração parecer encaixada numa moldura.
- Removidos borda, fundo, sombra, contorno e padding do próprio slot. A ilustração do atlas passa a ocupar diretamente o quadrado responsivo; não há moldura externa nem quadrado interno.
- Removido o texto adicional “Vazio” sob a ilustração. O rótulo do tipo de equipamento permanece fora do espaço ilustrado.
- Ao equipar, a arte placeholder é removida sem recriar fundo ou moldura no mesmo espaço.
- Teste atualizado para exigir ausência de borda, fundo, sombra, padding e texto de vazio.


### Asset do catálogo e vínculo com a ficha — 17/12/2026

- Criado o asset bitmap da **Adaga** em `assets/equipamentos/adaga.webp` (arte original, WebP com transparência).
- O registro `srd35_equipment_simple_weapons_light_melee_weapons_dagger` recebeu os campos `imagem_url` e `imagem_alt`; o caminho e a versão do asset também foram registrados em `detalhes`.
- Migration registrada em `supabase/migrations/20261217154800_srd35_equipment_catalog_image_assets.sql` e aplicada ao projeto Supabase de produção.
- A consulta da ficha já carrega `srd_equipment.select('*')`; o renderer agora usa `imagem_url` tanto no ícone do inventário quanto no slot ocupado, preservando o mesmo identificador do item. O toggle existente atualiza `equipado` e recarrega a ficha, fazendo a imagem sair da mochila e aparecer em Mão principal; ao desequipar, retorna ao inventário.
- Verificação no banco: a ficha de teste `728` possui 1 Adaga, ainda não equipada; o registro do catálogo retorna URL, texto alternativo, dano `1d4`, crítico `19—20/x2`, peso `1 lb.` e preço `2 po`.
- Asset confirmado no repositório pelo SHA do blob `0000620002025ae6968846551ee91b252085187f`; commit de integração visual `6b28b56f`; commit da migration `a94b3230`.
- A publicação GitHub Pages estava em execução na última consulta. Falta confirmar conclusão do deploy e validar visualmente o fluxo na ficha autenticada.


## Tema visual alternável Obsidian Glass — 17/12/2026

- Criada a folha independente `vinculo-theme-obsidian-glass.css`, carregada depois da cascata visual existente em `ficha.html`.
- O tema Obsidian Glass é a opção inicial para a ficha D&D 3.5: superfícies uniformes de vidro fumê, transparência e desfoque controlados, fundo atmosférico escuro, contornos neutros e detalhes em metal fosco.
- Removida visualmente a faixa antiga “VÍNCULO · D&D 3.5” do cabeçalho da ficha, sem remover dados nem deslocar os demais elementos.
- Criado um controle flutuante discreto para alternar entre `Obsidian Glass` e `Original`; a preferência fica persistida em `localStorage` pela chave `vinculo.ficha.theme`.
- O tema anterior não foi apagado nem reescrito: selecionar `Original` simplesmente desativa a camada nova.
- Escopo intencionalmente visual: paleta, fundos, transparências, desfoque, bordas, sombras e acabamento. Não foram alterados estrutura, grade, medidas, ordem das informações, navegação, fluxos, cálculos ou comportamento dos componentes.
- Publicação e validação automática acionadas no commit `21d7995a4a87d34b75de910cc013c6851bf05a28`; confirmar os resultados dos workflows antes de encerrar os testes.


### Refinamento Obsidian Glass — vidro translúcido e contenção de textos — 17/12/2026

- Revisada a camada `vinculo-theme-obsidian-glass.css` para aproximar o acabamento de vidro de janela: película neutra quase transparente, desfoque do plano de fundo, reflexo sutil nas bordas e cantos retos.
- Removidos os fundos em gradiente e os preenchimentos sólidos dos painéis, cartões de assunto, arte, grimório, janelas e ações principais na camada nova.
- Corrigido o tratamento de textos: `min-width:0`, `max-width:100%`, quebra de palavras longas e contenção de tabelas, linhas, cartões de magia e campos; sem redefinir a ordem ou as grades da ficha.
- Atualizada a versão da folha CSS no HTML para invalidar cache (`?v=2`).
- Adicionados testes para transparência, ausência de gradientes, cantos retos, desfoque e quebra de texto.
- Implementação preserva o seletor para retornar ao tema original.
- Commits desta revisão: CSS `43bb24f0`, HTML `6ca83050`, testes `3c145e11`. A publicação e os workflows desta revisão devem ser confirmados antes de considerar a validação encerrada.


- Revisão complementar: aplicada a mesma contenção de texto às janelas externas do inventário, detalhes de itens e caixas de diálogo; os cartões do inventário também receberam superfícies transparentes sem cantos arredondados.
- URL da folha atualizada para `vinculo-theme-obsidian-glass.css?v=3` para invalidar o cache após a revisão complementar.


- Confirmação da revisão publicada: GitHub Pages build/deploy concluído com sucesso no run `50155026907`; smoke test público concluído com sucesso no run `50155004175`; a URL da ficha já referencia a folha `?v=3`.
- A bateria estática executou 344 testes: 341 aprovados, incluindo os três testes de tema; permanecem apenas as três falhas preexistentes #40 (colunas de perícias), #44 (upload versionado da arte) e #124 (atlas bitmap dos slots).
- APK da revisão `7c989de2` estava em compilação na última consulta; sincronização do pacote web Android concluiu incluindo a folha de tema.


## Retificação do direcionamento visual — 17/12/2026

- A experiência de tema alternável Obsidian Glass foi rejeitada pelo usuário e não deve ser retomada. Removidos da ficha o seletor Aparência, a alternância Original/Obsidian, o armazenamento da preferência e a folha CSS separada; removida também a inclusão dessa folha no pacote Android.
- Direção correta: **uma única aparência fixa para todos os usuários**. O trabalho visual permitido é exclusivamente a troca da paleta de cores do estilo de ficha já existente. Preservar estrutura, composição, espaçamentos, dimensões, bordas, cantos, efeitos, tipografia, comportamento e organização atuais. Não criar glassmorphism, transparência/desfoque, alternância, seletor ou tema original/alternativo.
- O histórico de tentativa acima está supersedido por esta decisão. A paleta final ainda deve ser aplicada diretamente ao estilo existente, sem criar um sistema de temas.


## 2026-12-17 — Aplicação do acabamento visual definitivo de vidro

- Aplicado diretamente em ficha.html, dentro da folha de estilo já existente, um único acabamento visual fixo para todos os usuários.
- A mudança substitui a aparência de caixas opacas por superfícies de vidro fumê translúcido, com transparência, desfoque do plano de fundo, reflexo interno discreto e molduras finas.
- Paleta atualizada para carvão azulado, marfim/prata suave e dourado champagne; removida a predominância verde da camada visual D&D 3.5.
- Aplicado aos painéis, indicadores, atributos, tabelas, cartões, grimório, equipamento e janelas relacionadas.
- Preservados estrutura, grids, dimensões, posicionamento, conteúdo, regras, cálculos e interações. Não foi criado seletor, tema alternativo ou preferência por usuário.
- Commit de aplicação: 3014eac1a44984095f97a3254f9c8d4cc35ef835.
- Aguardar/confirmar publicação do GitHub Pages e executar validação visual na ficha autenticada; a criação do commit, por si só, não comprova que o deploy já terminou.


## 2026-12-17 — Correção da diferença visual entre lobby e ficha aberta na mesa

- Causa identificada: `mesa.html` abria `ficha.html?char=...` sem `ruleset=dnd35`, enquanto o lobby abria `ficha.html?ruleset=dnd35&char=...`. A mesa podia carregar a interface legada em vez da ficha D&D 3.5.
- Corrigido o iframe da mesa para abrir com `ruleset=dnd35`.
- Na ficha de campanha, o documento e o `#root` agora deixam o fundo transparente para o backdrop aparecer também dentro do iframe.
- Aplicado acabamento translúcido com bordas/reflexos discretos às caixas dos indicadores, PV/CA/iniciativa/deslocamento/BBA, atributos e demais cartões numéricos da ficha de campanha.
- Mantidas estrutura, proporções, dados e funcionalidades.
- Commits: mesa `105c43dbfb8fe26331e3f55d37b66e54fed16886`; ficha `e40d0f1f3852a8b97d63fc459c326b90a39488dd`.
- Verificação estática dos arquivos atuais: URL com `ruleset=dnd35` confirmada; CSS final presente e chaves balanceadas. Publicação Pages e conferência visual real no navegador ainda não confirmadas nesta etapa.


## 2026-12-17 — Refinamento do vidro nas caixas de status e atributos

- Feedback do usuário: as caixas já estavam translúcidas, mas a película cinza uniforme fazia o resultado parecer plástico fosco, não vidro.
- Refinado o acabamento das caixas de PV, CA, iniciativa, deslocamento, BBA, atributos e indicadores relacionados: removida a aparência cinza homogênea; reduzida a tinta escura de base; adicionados reflexos diagonais muito sutis, bordas claras/reflexivas, brilho interno superior e sombra externa leve.
- Mantida a transparência para que o cenário/fundo continue visível através das superfícies. Desfoque reduzido para preservar a leitura do que está atrás do vidro.
- Nenhuma alteração de estrutura, dimensões, espaçamento, conteúdo, cálculos ou comportamento.
- Commit: 969de733e61ac87689a9e75f96dab2bd09f0277e.
- Aguardando teste visual do usuário; commit não comprova publicação do Pages nem validação em navegador.


## 2026-12-17 — Grid de equipamento com ícones vetoriais e divisórias de vidro

- Localizada na Biblioteca a folha de 15 ícones de equipamento em grafite, na ordem correspondente aos slots existentes (arma, escudo, armadura, cabeça, olhos, pescoço, ombros, torso, braços, mãos, luvas, cintura, pés e dois anéis).
- Adicionado ao repositório um atlas SVG vetorial monocromático com representações claras desses 15 itens, em vez dos placeholders anteriores.
- Os espaços de equipamento agora são apresentados como um único grid 5×3, com divisórias translúcidas, bordas reflexivas claras e fundo de vidro sutil; removida a aparência de blocos opacos.
- Mantidos os slots existentes, seus mapeamentos, posições, interação de equipar/desequipar e a mochila. Não foi criado painel ou seletor visual adicional.
- Arquivos: `assets/equipment-slots-glass.svg` e `ficha.html`.
- Commits: atlas `f31078eb4fa0ea9078acf8345f738a7de94e5169`; ficha `c54e55584215dd6e76c2a60f2e3e2d08fafe522e`.
- Validação de código estático ainda necessária; publicação do Pages e inspeção visual no navegador não confirmadas.


## 2026-12-17 — Integração efetiva do atlas bitmap nos slots

- Corrigida a divergência entre a ficha e o teste de layout: o HTML ainda apontava para o antigo atlas SVG de pictogramas, embora o atlas bitmap `assets/equipment-slots.webp` já estivesse versionado no repositório.
- Os 15 slots vazios agora carregam o atlas bitmap aprovado, com recorte 5×3 pela posição de cada categoria. O filtro monocromático que apagava a cor/detalhe da arte foi removido.
- Mantido o grid único com divisórias translúcidas e reflexos discretos, integrado à paleta carvão/prata/dourado da ficha. Mantidos dimensões, posições, rótulos, mapeamento, interação de equipar/desequipar e mochila.
- O atlas antigo `assets/equipment-slots-glass.svg` deixa de ser usado pela ficha; nenhuma arte vetorial simplificada é aplicada aos slots.
- Commit da correção em `ficha.html`: `3f03abf9e9507bb2fabec13e642ed4ae2dd45be4`. A validação automatizada e a conferência visual publicada devem ser confirmadas antes de encerrar.


## Reorganização da ficha em três colunas e painel de Combate — 20/12/2026

- Atualizada a montagem da ficha de campanha em `ficha.html` para a distribuição aprovada: arte do aventureiro no topo da coluna esquerda; nova caixa COMBATE logo abaixo; Características na sequência; IDENTIFICAÇÃO no topo da coluna central; Atributos, Equipamentos, Magias e Talentos permanecem na coluna central; Perícias ocupa a coluna direita desde o topo.
- As três colunas foram definidas com larguras iguais (`repeat(3, minmax(0, 1fr))`) em telas de layout desktop/tablet. Em telas estreitas, permanece o empilhamento responsivo.
- A caixa de Atributos, a caixa de Equipamentos, a arte e as estruturas internas existentes foram mantidas; a alteração é de composição/realocação. A identidade visual existente do site foi preservada.
- PV e XP passaram para o painel COMBATE, com barras próprias: PV vermelho profundo (`#A9433F`) e XP dourado envelhecido (`#B18B50`). A barra de XP usa os marcos de experiência de D&D 3.5 para mostrar a progressão até o próximo nível (nível 20 fica no máximo).
- O painel reúne CA, CA de toque, CA desprevenido, Iniciativa, Deslocamento, BBA, Agarrar, Fortitude, Reflexos, Vontade, Corpo a corpo e À distância. Cada tópico abre, ao clicar no nome, um detalhe compacto com componentes e valores calculados para a ficha.
- A área de ataques já existente foi mantida dentro do painel de Combate.
- Commit de `ficha.html`: `35bdee7d7f1cdf09a2652a643a2f451f9d4d66b5`. Blob SHA após atualização: `a96afd6d7257de788f7f039e506840fd5ddf9c56`.
- Validação estática após refetch: 2 scripts inline analisados, sem erros de sintaxe; confirmadas as classes do painel interativo, as três colunas iguais e a remoção da faixa global antiga de indicadores. Ainda falta inspeção visual real no navegador e confirmação do deploy do GitHub Pages.


### Ajuste do painel de Combate: XP e agrupamento visual — 20/12/2026

- Removido o cartão clicável duplicado de XP; permanece a barra de progresso dourada, com XP acumulado e meta do próximo nível no cabeçalho da barra.
- Os indicadores agora são agrupados sob quatro categorias explícitas: **Defesa** (CA, CA de toque e CA desprevenido), **Indicadores** (Iniciativa, Deslocamento, BBA e Agarrar), **Resistências** (Fortitude, Reflexos e Vontade) e **Ataques** (Corpo a corpo e À distância).
- Removidas as molduras e fundos individuais dos indicadores. Os itens ficam no mesmo painel, separados por linhas finas douradas; as explicações flutuantes ao clicar permanecem.
- Commit de `ficha.html`: `cb5c495e623c606c4b19ac91247c468b3d36ac48`; commit dos testes: `bb55a9458e26c7f10108100513e9fc85c5eb98ef`.
- Validação estática após refetch: 2 scripts inline sem erros de sintaxe; verificadas a remoção do cartão duplicado, a presença da barra e as quatro categorias. Teste automatizado novo adicionado; execução e inspeção visual/publicação ainda precisam ser confirmadas.


### Refinamento do painel de Combate após retorno visual — 20/12/2026

- Removidos os títulos de categoria (Defesa, Indicadores, Resistências e Ataques). Os grupos são distinguidos somente por linhas horizontais douradas finas, sem rótulos intermediários.
- Removidas as caixas individuais dos indicadores: cada item apresenta somente seu nome e, logo abaixo, o valor. O conteúdo explicativo permanece acessível ao clicar no item.
- Mantidos PV em destaque, barra de XP e demais valores/cálculos; não houve alteração nas regras ou nas fórmulas.
- Commit de `ficha.html`: `a23dc77f56855bf714574fbda7b32b7611b30835`; commit dos testes: `60d8ea72fd4be5a9f1b1a82321f28bbfa40a4f86`.
- A validação visual no navegador e os workflows de publicação ainda precisam ser confirmados.


## 2026-12-20 — Tabela de composição dos atributos do Mago

- A caixa Atributos agora apresenta uma tabela única, diretamente sobre a superfície de vidro, sem cartões internos: Atributo, Base, Raça, Idade, Aumento por nível, Outros efeitos, Valor final e Modificador.
- srd_character_sheets.atributos continua sendo o total final autoritativo usado pelas regras. A nova coluna JSONB atributos_fontes mantém a decomposição dos seis atributos sem alterar os valores finais.
- A criação de personagem grava exatamente os valores de compra, ajustes raciais e modificadores de idade. A rotina transacional de avanço grava cada aumento de atributo nos níveis 4, 8, 12, 16 e 20 na origem “nível”.
- As fichas preexistentes foram recompostas usando os valores finais, ajustes raciais, idade registrada e decisões de aumento por nível já persistidas. Essas fichas recebem origem: legado_reconstruido; a composição recomposta não altera o total final da ficha.
- Verificação SQL: 4 fichas existentes receberam a composição; em todas as seis habilidades, a soma Base + Raça + Idade + Nível + Outros coincide com o atributo final (0 fichas com divergência). Confirmado também que criação e avanço persistem a origem.
- Migrações: 20261220150000_dnd35_mage_attribute_source_breakdown.sql e 20261220150500_dnd35_fix_empty_level_attribute_sources.sql.
- Commits: tabela em ficha.html — d703a318baf9f721ffc0024921e8721b19e9908f; correção de concatenação — 0026b07bf8a338a84a5c8f643325eb5472d50d67; ajuste de legibilidade — 2c86e2c389ff3b6a21e91bc7ed451969d56046cf; migrações — eaf35d86a58e5936c8d738fd8b8831094b1e55d3 e 82a2d43aed28cef9351437a45f8a171907be6147.
- Ainda falta confirmar o workflow de publicação e fazer inspeção visual real da ficha no navegador. A progressão prática nível por nível do Mago permanece para a etapa posterior já combinada.
