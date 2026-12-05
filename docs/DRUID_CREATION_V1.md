# Modelo de criação — Druida D&D 3.5, nível 1

**Página:** `criacao-druida.html`  
**Implementação:** `druid-creation-v1.js`  
**Entrada:** compêndio de raça e classe no `lobby.html`.  
**Fonte normativa:** D&D 3.5 Livro do Jogador / SRD 3.5.

## Regras próprias da classe

- Dado de Vida d8; PV no 1º nível = 8 + modificador de Constituição (mínimo 1).
- BBA +0; Fortitude +2, Reflexos +0, Vontade +2 antes dos modificadores de atributo.
- Tendência com componente neutro: Neutro e Bom, Leal e Neutro, Neutro, Caótico e Neutro ou Neutro e Mau.
- Perícias por nível: 4 + modificador de Inteligência, multiplicado por 4 no 1º nível; humano recebe +4 pontos raciais.
- Perícias de classe do catálogo: Concentração, Ofício, Diplomacia, Adestrar Animais, Cura, Conhecimento (Natureza), Ouvir, Profissão, Cavalgar, Identificar Magia, Observar, Sobrevivência e Natação.
- Sentido da Natureza: +2 em Conhecimento (natureza) e Sobrevivência. O bônus é somado na coluna de outros modificadores dessas perícias.
- Empatia Selvagem: nível de Druida + modificador de Carisma. O bônus +4 do Elo em testes relativos ao próprio companheiro é situacional e não é somado globalmente à perícia Adestrar Animais.
- Idioma Druídico concedido automaticamente.
- Proficiências: armas simples e armas específicas da classe; armaduras leves e médias não metálicas e escudos de madeira.
- No 1º nível, o Druida recebe um companheiro animal. A interface exige a escolha de uma criatura do conjunto básico verificado no catálogo de monstros (14 opções). O companheiro mantém as estatísticas normais da espécie e recebe Elo, Compartilhar Magias e um truque bônus.
- Não antecipar habilidades de níveis posteriores: Caminho da Floresta (2º), Rastro Invisível (3º), Resistir à Sedução da Natureza (4º) e Forma Selvagem (5º).
- Conjuração divina por Sabedoria. No 1º nível: 3 magias de 0º círculo e 1 de 1º círculo, mais espaços bônus de 1º círculo conforme Sabedoria. Não há espaços bônus de 0º círculo.
- A lista de magias do Druida no banco possui 170 registros com nome e descrição em português. A criação permite consultar a lista; não cria grimório, lista de magias conhecidas nem preparação inicial. A preparação fica para a campanha, conforme a decisão de produto já aplicada ao Mago. A aplicação não limita a quantidade preparada por espaços diários e não registra consumo automático; o jogador pode adicionar ou remover ocorrências conforme a narrativa. O campo `magias_conhecidas` e a lista `magias_preparadas` começam vazios.
- Conjuração espontânea: o Druida pode converter uma magia preparada em uma magia Invocar Aliado da Natureza de mesmo nível ou inferior.

## Correção de regra importante

**Druida não escolhe domínio em D&D 3.5.** A escolha entre companheiro animal e domínio da natureza é uma regra de Pathfinder, não do Livro do Jogador 3.5. Por isso, a interface desta classe apresenta somente a escolha do companheiro animal. Campos e funções de domínio que ainda existam no banco pertencem a fluxos legados e não são usados por esta ficha.

## Equipamento e riqueza

- O pacote inicial do Meio-Elfo Druida do Livro do Jogador é aplicado apenas à raça correspondente: armadura de peles, escudo pesado de madeira, cimitarra, clava, funda, mochila com suprimentos, 10 balas de funda, azevinho e visco, três tochas e 1d6 po.
- Para as demais raças, sem pacote de Druida específico no Livro do Jogador, a riqueza individual é rolada como 2d4 × 10 po. Nenhum item é inventado nem comprado na interface.
- O traje gratuito é escolhido entre as sete opções padrão.

## Fluxo

1. Identidade e idade.
2. Compra de atributos (25 pontos, com ajustes raciais e etários).
3. Perícias (todas as perícias do sistema; as de classe são destacadas).
4. Talento(s) do 1º nível, incluindo talento racial humano quando aplicável.
5. Escolha do companheiro animal.
6. Consulta à lista de magias divinas.
7. Equipamentos/riqueza inicial e traje.
8. Ficha final compacta em uma composição visual.
9. Salvamento na ficha SRD do personagem e fechamento da criação após confirmação.

## Persistência

A criação usa o RPC existente `criar_personagem_srd` para criar o personagem e a ficha base. Em seguida atualiza `srd_character_sheets` com atributos finais, PV, perícias, talentos, identidade, companheiro animal, riqueza, equipamento inicial e imagem. O ID do companheiro é salvo em `identidade.druid_animal_companion_id`; as estatísticas completas são consultadas no catálogo verificado `srd_monsters`.

A imagem é enviada ao bucket `character-portraits`. A ficha só fecha após o banco confirmar a atualização. Falhas preservam o rascunho local e deixam o botão disponível para nova tentativa.

## Verificações

- Catálogo de magias Druida: 170 registros; todos com nome e descrição em português.
- Catálogo básico de companheiros: 14 criaturas verificadas.
- Domínios: não utilizados no modelo D&D 3.5.
- JavaScript validado com `node --check`.
- O teste visual de navegador e uma criação real autenticada ainda precisam ser feitos; não declarar o fluxo como testado até concluir ambos.
