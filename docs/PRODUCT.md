# Tino: produto

## O que é
Um mod para o Claude Code (app desktop e terminal) que coloca uma barra fina acima do prompt com:
- os números que importam ao vivo: contexto, limite de 5 horas e limite semanal;
- a previsão de até quando cada um dura no ritmo atual;
- o Tino, um mascote que conhece o jeito de trabalhar de quem o instalou e avisa na hora certa.

## Para quem
Quem usa o Claude Code todo dia e quer saber, sem abrir menus nem ler números crus, se o limite aguenta até o fim da tarefa. Não precisa ser desenvolvedor.

## Problema
- Os limites só aparecem quando já é tarde.
- Cada pessoa tem um fluxo (um arquivo de progresso, um revisor antes da entrega, uma frase para continuar num chat novo) que depende de alguém lembrar.

## Promessa
Bater o olho e saber três coisas: quanto sobra, até quando dura e o que fazer agora.

## Partes
1. **Barra compacta** (padrão): Tino com contador de avisos, Contexto, 5 horas, Semana, botão de expandir e botão de painel.
2. **Modo expandido:** linha do tempo de cada limite, com o agora, a previsão e o reset.
3. **Painel lateral** (`/tino`): resposta atual, limites, projeto, avisos e ajustes.
4. **Avisos:** cartão de cerca de 8 s na barra, com uma ação e Dispensar; reabertos ao clicar no Tino.
5. **Perfil:** o que o Tino aprendeu sobre o setup de quem instalou (`docs/perfil.md`).

## Tino
- **Visual:** nuvem com olhos grandes, sobre fundo escuro. A cor muda com o humor.
- **Humores:** tranquilo, atento, preocupado, alarmado, feliz, trabalhando, entediado, sonolento e dormindo.
- **Cérebro:** regras sem custo de token. O Tino não chama o modelo nem a rede.

## Limites técnicos (do app)
- Caixas, textos e botões usam o estilo nativo do app; o desenho livre entra como SVG.
- Só botões recebem clique.
- Os limites de 5 horas e semana aparecem quando a conta os informa.
