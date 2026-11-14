# DESIGN.md: Tino

Sistema visual do Tino. O código em `plugin/hooks/` segue estas medidas; ao mudar o visual, mude aqui também. Medidas em pt.

## Contrato de direção
- **Tese:** uma barra que se lê de relance e diz até quando cada limite dura no ritmo atual, com números e nunca com frase vaga.
  **Recusa:** o painel de uso genérico, com barras longas, porcentagem solta e "folga no ritmo".
- **Mundo:** barra nativa do app Claude, escura, separada só por degraus de luminosidade (#191919, #252425, #3b3a3b).
  - Régua de traços e uma cor de estado por bloco.
  - Preenchimento ciano a azul na cor do mascote e haste fina como marcador.
  - Previsão adiante do agora, em tom mais fraco.
- **Primeira tela (compacta):** uma linha de 56 pt. Da esquerda para a direita:
  - o Tino de 40 pt com selo;
  - três blocos iguais (Contexto, 5 horas, Semana);
  - dois botões (expandir e painel).

  Em cada bloco, a primeira linha traz o nome com o reset e o número; a segunda, a régua e a previsão.
- **Assinatura:** a haste branca do "agora". É a mesma marca na régua da compacta e na linha do tempo do expandido e do painel.
- **Momento autoral:** o Tino, o único ponto focal e a única figura. Todo o resto é dado quieto.

## Régua
- **Modo:** criar.
- **Mundo da régua:** interface escura de dados (widgets).
- **Imagens da régua:**
  - interfaces escuras de widgets de dados, com números grandes em peso regular.
- **Celular:** não se aplica (barra do app de Mac). O painel lado a lado usa os prints do mock na escala real.
- **Regras medidas:**
  - barra com a largura e o x do prompt, compacta entre 48 e 56 pt;
  - mascote com no mínimo 70% da altura;
  - número em coluna própria à direita;
  - razão número/rótulo entre 1,3 e 1,5;
  - régua de traços com traço a 50% do passo;
  - uma cor de estado por bloco;
  - botões de 28 pt com área de toque de 44 pt.
- **Desvios conscientes:**
  - régua da compacta de 52 pt (8 traços), menor que o ideal, porque a previsão fica sempre visível (decisão de produto). Volta a 10 traços se o app der folga;
  - gutter de 20 pt (a regra pedia de 12 a 16), porque os filetes entre os blocos precisam de ar dos dois lados.

## Layout
- **Barra no app real (fase 4):** o app soma o próprio respiro em volta da linha, então a compacta mede ~64 pt (o mock tinha 56). O Tino tem 44 pt com o selo dentro da caixa (~70% da altura) e os botões têm área de toque de 44 pt. Desvio consciente: a altura vem do app.
- **Barra:** 768 pt de largura, raio de 14 pt, fundo #252425, padding de 8 × 14 pt.
  - Compacta: 56 pt de altura, com a linha de conteúdo em 40 pt.
  - Máximo de 12 linhas do app; o que não cabe vai para o painel.
- **Grade da compacta:** `40 | 1fr | 1fr | 1fr | 64`, gutter de 20 pt.
  - Filete vertical de 1 pt #333234, com 28 pt de altura, centrado no gutter entre os blocos.
  - Texto e régua nunca passam da coluna.
- **Bloco:** duas linhas, de 18 pt e 14 pt, com 6 pt entre elas.
  - Linha 1: nome à esquerda e número à direita.
  - Linha 2: régua à esquerda e previsão à direita.
  - A borda direita do número e a da previsão batem (±1 pt).
  - Folga mínima de 8 pt entre o texto e o que estiver ao lado, inclusive no pior caso ("100%" e "dura até qua 14h").
- **Expandida:** a compacta mais três faixas, cada uma com um filete de 1 pt #333234 em cima, 14 pt acima e 14 pt de padding:
  - linha do tempo das 5 horas;
  - linha do tempo da semana;
  - três colunas (Contexto, Fase, Subagentes) no grid da compacta.

  As faixas começam no x do primeiro bloco (o Tino fica com a coluna vazia) e terminam antes da coluna dos botões.
- **Expandida no app real (fase 6):** a barra tem no máximo 12 linhas do app (~21 pt cada, ~255 pt). Para caber sem rolar:
  - filete com 6 pt de cada lado (o mock tinha 14);
  - 6 pt entre o título da faixa e a linha do tempo;
  - linha do tempo de 30 pt de altura;
  - colunas de baixo em uma linha (rótulo cinza #a0a0a0 + valor, 12 pt), com 6 pt acima do filete e 8 abaixo, porque o app soma 2 pt embaixo.
  - A coluna Contexto mostra só "compacta em 85%", porque os tokens já estão na compacta.
  - A largura da linha do tempo sai de `bodyColumns × 8,4 pt − 44 − 88 − 32` (575 pt com 88 colunas). Os espaçadores são SVG pintados na cor da barra, porque o app não desenha SVG vazio.
  - Rótulos do eixo: "agora" e "dura até" ficam centrados na própria haste, o início é ancorado à esquerda e o reset à direita. Um rótulo que encostaria em outro (8 pt de folga) sai, pela ordem agora, dura até, reset, início. As duas hastes têm 12 pt.
- **Aviso:** grade `40 | 1fr | auto` com gutter de 20 pt. O texto começa no mesmo x do rótulo da compacta. São 16 pt entre o relógio e "Dispensar" e 8 pt entre os botões (gap do app; o mock tinha 6).
- **Painel lateral:** 360 pt de largura, padding de 18 pt e conteúdo de 324 pt.
  - Seções com 24 pt acima e título de 12 pt #a0a0a0.
  - Filas com filete de 1 pt #2a2a2a e 8 pt de padding vertical.
- **Escala de espaçamento:** 4, 6, 8, 12, 14, 16, 20, 24 (6 e 14 vêm da barra nativa).

## Tipografia
Só o texto nativo do app, na fonte Anthropic Sans, em cinco tamanhos: 12 (caption), 13 (footnote), 15 (body), 17 (heading) e 20 (title). Números tabulares sempre.
- **Número do bloco:** 17 pt regular, entrelinha de 18 pt.
- **Nome do bloco:** 12 pt, #9d9c9e. A razão 17/12 = 1,4.
- **Previsão:** 12 pt, #9d9c9e, ou âmbar quando há risco.
- **Expandida:** título da faixa em 13 pt #ececec; apoio e rótulos do eixo em 12 pt.
- **Painel:** nome do Tino em 17 pt regular; filas em 13 pt.
- **Selo:** desenhado em SVG, Anthropic Sans 12 pt semibold, branco.
- **Formato dos números:**
  - 5 horas em minutos nos horários ("dura até 19:30", "reset 21:00") e em horas e minutos nas durações ("1 h 30 sem cota");
  - semana em dia e hora cheia ("dura até seg 14h", "reset ter 23h");
  - contexto em mil ("252 mil", "252 mil de 1 M").
- **Por que esta fonte:** é a do app, e o mod precisa parecer parte dele.

## Cor (papéis)
| Papel | Valor | Contraste conferido |
|---|---|---|
| Conversa (fundo do app) | #191919 | — |
| Barra (superfície) | #252425 | — |
| Aviso (superfície) | #252425, igual à barra (no app, um Box com fundo próprio viraria caixa dentro da faixa) | — |
| Trilho, botão secundário | #3b3a3b / #343335 | — |
| Filetes | #333234 (barra), #2a2a2a (painel) | — |
| Texto | #ececec | ≈14:1 sobre #252425 |
| Texto secundário | #9d9c9e | ≈5,7:1 |
| Rótulo de seção | #a0a0a0 | ≈5,9:1 |
| Normal (acento, cor do Tino) | degradê #8fdcff → #1a6fe6 na régua; Tino #00baf3 → #008ff7 | — |
| Atenção (acaba antes do reset) | #f2b84b (régua #f7d08a → #f2b84b) | ≈8,7:1 |
| Crítico (só selo e esgotado) | #d93b30 | selo com texto branco |
| Passado na linha do tempo | #8a898b | — |
| Agora (haste) | #ececec | — |

Regras de cor:
- A cor do estado pinta só a régua, o número e a previsão daquele bloco.
- No máximo um bloco âmbar por vez em cada tipo de risco.
- Vermelho só no selo do contador e em limite esgotado.
- Relógio do aviso: traços acesos em #b5b5b5 (informativo), âmbar #f2b84b (ritmo e contexto) ou vermelho #d93b30 (esgotado); apagados em #4a494b (2:1 sobre a barra).

## Medidores
- **Régua (compacta e painel):** traço de 3 × 8 pt, passo de 6 pt, raio de 1,5 pt.
  - Cheio até o uso, com o degradê do estado; vazio em #3b3a3b.
  - Haste "tempo passado": 1,5 × 12 pt #ececec, sempre entre dois traços.
  - Traços além da haste querem dizer uso acima do ritmo.
- **Linha do tempo (expandida e painel):** o eixo é o tempo da janela, do início ao reset. Traço de 3 pt e passo de 6 pt.
  - Antes do agora: #8a898b.
  - Do agora até "dura até": âmbar de 35% a 60%.
  - Do "dura até" ao reset: trilho (sem cota).
  - Quando não acaba: do agora ao reset, tudo em trilho.
  - Divisões de hora (5 horas) e de dia (semana): traço de 10 pt de altura.
  - Marcas: haste branca no agora; haste âmbar de 2 × 12 pt no "dura até"; marca cinza no reset.
  - Rótulos de 12 pt, 4 pt abaixo das marcas:
    - 5 horas: "16:00 · agora · dura até 19:30 · reset 21:00";
    - semana: "desde ter · agora · reset ter 23h".
- **Previsão:** só aparece com amostra suficiente (5 horas: de 15 a 90 min atrás; semana: de 6 a 48 h atrás).
  - Com risco: "dura até X" em âmbar.
  - Sem risco: "sobram N% no reset" em cinza.
  - Sem amostra: "sem previsão ainda" (o reset já está no nome do bloco).

## Forma e superfície
- **Raios:** barra 14 pt; botão de texto e de ícone 8 pt; selo em cápsula; traços 1,5 pt.
- **Superfície:** separação só por degrau de luminosidade. Sem sombra, sem brilho, sem vidro.
- **Tino:** desenhado por `tinoSvg` em `plugin/hooks/register.tsx` (viewBox 120).
  - Nuvem de 3 lóbulos (cx 20/62/102, cy 62/52/60, r 24/26/23), base em y 60, degradê #00baf3 → #00a9f5 → #008ff7 de y 26 a 120. O céu do ícone é #3b3a3b → #222122.
  - Rosto: olhos de r 14,5 em (49, 71) e (77, 69), contorno de 3,4 u, pálpebra na cor da nuvem com linha preta, pupila de canto, boca em x ≈ 57.
  - Humores (tampa / inclinação / pupila dx, dy, r / boca): tranquilo .5 / 0 / 5, 4, 7 / sorriso; atento .12 / 0 / 0, −1, 8 / reta; preocupado .36 / 12 / 0, 5, 5,5 / onda; alarmado 0 / 0 / 0, 0, 4 / "o"; feliz: olhos em arco / riso; trabalhando .3 / 0 / −6, 8, 7 / inclinada; sonolento .86 / 0 / 2, 9, 7 / pequena, com contorno só embaixo da pálpebra.
  - Brilho da pupila: ponto r 2,2 abaixo de 56 pt; V a partir de 56 pt.
  - **Desvios conscientes da referência 02**, todos por legibilidade em 40 pt: contorno de 3,4 u (a ref tem ≈1,9 u), olhos circulares (a ref tem ovais) e céu escuro no lugar do branco.
  - Animação (fase seguinte): a pálpebra faz a transição entre humores em ease-out abaixo de 300 ms, o que também ajuda a separar Tranquilo, Preocupado e Sonolento. Piscar raro, sem loop de pulsar.
- **Selo:** 18 pt de diâmetro, recortado do fundo com um anel de 2,5 pt na cor da barra.
- **Botões:**
  - ícones de 16 pt, traço de 1,5 pt #b5b5b5;
  - área de 28 pt, com área de toque de 44 pt;
  - botão de texto em 13 pt com padding de 6 × 12 pt;
  - primário #ececec com texto #161616.

## Motion
- **Personalidade:** discreta e precisa. A barra é ferramenta, não vitrine.
- **Curvas e tempos:** entrada e saída em `cubic-bezier(0.23, 1, 0.32, 1)`, abaixo de 300 ms.
- **Troca de humor do Tino:**
  - a piscada dura 220 ms: fecha em 70, segura 20 e abre em 130, com ease-out `cubic-bezier(0.23, 1, 0.32, 1)` em cada trecho;
  - a pálpebra e o aro andam juntos, e o olho fechado é igual ao do Sonolento;
  - a pupila segura a posição antiga por 30 ms e troca escondida pela pálpebra;
  - a boca troca por opacidade em 150 ms, com ease-out;
  - para entrar no Feliz, a pálpebra só fecha (70 ms), os olhos apagam em 100 ms depois de 40 ms e os arcos entram;
  - para sair do Feliz, os olhos voltam fechados e só abrem;
  - a piscada só acontece quando o humor muda;
  - numa rajada de trocas, a piscada em curso é cancelada e a nova parte do valor atual.
- **Aviso (fase 5, no app real):** troca seca, porque só SVG anima. Fica 8 s. O relógio de 8 traços apaga um por segundo e, ao fim, o aviso volta à compacta. A chegada é marcada pelo Tino no humor do aviso e pelo relógio na cor do estado.
- **Altura da barra:** a transição é do app; só o que é SVG anima.
- **Tino:** 7 humores e animação definidos na fase 3. Nada de pulsar ou brilhar em loop.
- **O que não anima:** números, réguas na atualização normal, botões e filas do painel.
- **Reduced motion:** o aviso e o Tino trocam de estado sem movimento.

## Componentes e bibliotecas
- Primitivas: só as do app (texto nativo, caixa com fundo, botão de texto, SVG). Só botões recebem clique.
- Bibliotecas de efeito: nenhuma.

## Lista negra do projeto
- Barra longa e alta, frase vaga ("folga no ritmo") e texto que quebra ou encosta no número.
- Tirar a previsão de duração da compacta, por qualquer motivo.
- A mesma mensagem repetida na mesma tela (por exemplo, o aviso atual na lista de avisos).
- Cor de estado no eixo do tempo passado, porque mistura tempo e cota.
- Botão ou ícone fora da moldura.
- Caractere de texto como ícone (⇕, ◫).

## Regras de produto (aprendidas na criação)
- **Barra compacta:** uma linha baixa, medidor pequeno no lugar de barra longa, número em destaque e, abaixo, um dado útil só (hora do reset, "dura até" quando há risco). Texto nunca quebra nem encosta no número; botões não saem da moldura.
- **Previsão sempre visível:** "até que horas dura" fica na compacta, mesmo apertando o resto.
- **Espaço vazio é informação perdida:** se sobra espaço, use com um visual que informa (uso contra o tempo da janela). Medidores ocupam a largura toda.
- **Ponto focal:** o Tino grande, com o selo de contador legível de relance.
