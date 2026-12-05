# Tino

Um mascote para o Claude Code que mostra, de relance, quanto sobra e até quando dura. · A Claude Code mascot that shows, at a glance, how much is left and how long it lasts.

![A barra do Tino: compacta, aviso e expandida](docs/img/barra.png)

**Português** · [English](#english)

## O que o Tino faz

- **Barra acima do prompt:** contexto, limite de 5 horas e limite semanal, cada um com o horário do reset e a previsão no seu ritmo ("dura até 14:01", "sobram 32% no reset").
- **Avisos curtos:** contexto alto, limite acima do ritmo ou esgotado, sessão longa. Cada aviso traz uma ação: compactar, baixar o esforço, abrir o painel.
- **Painel lateral** (`/tino`): resposta atual, limites com gráfico, projeto (git, chats, próxima etapa), avisos e ajustes.
- **Humor:** o Tino fica tranquilo, atento, preocupado, alarmado, feliz, trabalhando, entediado ou dormindo, conforme o que acontece.
- **Aprende o seu setup:** na instalação, lê como você trabalha (arquivo de progresso, agente revisor, idioma) e passa a avisar quando uma etapa aprovada fica sem registro ou uma entrega sai sem revisão.

![Os humores do Tino](docs/img/humores.png)

## Instalar

No Claude Code, cole:

```
Instale o Tino seguindo https://github.com/oiurysouza/tino/blob/main/INSTALAR.md
```

O Claude instala o mod, roda a skill `tino-aprender`, mostra o que aprendeu sobre o seu setup e só grava o perfil com o seu sim.

Para instalar à mão, num terminal:

```bash
claude plugin install tino --marketplace oiurysouza/tino
```

No app desktop: **+** ao lado da caixa do prompt → **Plugins** → **Add marketplace** com `oiurysouza/tino` → **Add plugin**.

## Comandos

| Comando | O que faz |
| --- | --- |
| `/tino` | Abre o painel. |
| `/tino aprender` | Relê o seu setup e atualiza o perfil. |
| `/tino recarregar` | Relê o perfil agora. |
| `/tino testar ctx-70` | Mostra um aviso de exemplo. |
| `/tino limpar` | Limpa os avisos. |

## Como ele aprende

O Tino funciona sem configuração. O perfil em `~/.claude/tino/perfil.json` só liga o que depende do seu jeito de trabalhar. Ele guarda nomes (arquivo, títulos de seção, agente), nunca conteúdo de projeto. Formato completo em [`docs/perfil.md`](docs/perfil.md).

## Requisitos

Claude Code com suporte a mods (hooks de função), no app desktop ou no terminal. Testado no macOS. Os limites de 5 horas e semana aparecem quando a sua conta os informa; sem eles, a barra mostra o contexto.

---

## English

### What Tino does

- **Bar above the prompt:** context, the 5-hour limit and the weekly limit, each with its reset time and a forecast at your pace ("lasts until 14:01", "32% left at reset").
- **Short alerts:** high context, a limit above pace or used up, a long session. Each alert has an action: compact, lower effort, open the panel.
- **Side panel** (`/tino`): current response, limits with a chart, project (git, chats, next step), alerts and settings.
- **Mood:** Tino is calm, alert, worried, alarmed, happy, working, bored or asleep, depending on what is going on.
- **Learns your setup:** on install it reads how you work (progress file, reviewer agent, language) and then reminds you when an approved step goes unlogged or a delivery skips review.

### Install

In Claude Code, paste:

```
Install Tino by following https://github.com/oiurysouza/tino/blob/main/INSTALAR.md
```

Claude installs the mod, runs the `tino-aprender` skill, shows what it learned about your setup, and writes the profile only after you approve.

By hand, in a terminal:

```bash
claude plugin install tino --marketplace oiurysouza/tino
```

In the desktop app: **+** next to the prompt box → **Plugins** → **Add marketplace** with `oiurysouza/tino` → **Add plugin**.

### Commands

| Command | What it does |
| --- | --- |
| `/tino` | Opens the panel. |
| `/tino learn` | Re-reads your setup and updates the profile. |
| `/tino reload` | Re-reads the profile now. |
| `/tino test ctx-70` | Shows a sample alert. |
| `/tino clear` | Clears alerts. |

### How it learns

Tino works with no setup. The profile at `~/.claude/tino/perfil.json` only turns on what depends on how you work. It stores names (file, section headings, agent), never project content. Full format in [`docs/perfil.md`](docs/perfil.md).

### Requirements

Claude Code with mod support (function hooks), in the desktop app or the terminal. Tested on macOS. The 5-hour and weekly limits show when your account reports them; without them, the bar shows context.

## Licença · License

MIT. Veja · see [LICENSE](LICENSE).

Maintainer: Iury Souza (@oiurysouza)
