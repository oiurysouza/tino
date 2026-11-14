# Perfil do Tino · Tino's profile

O Tino funciona sem configuração. O perfil só liga o que depende do jeito de trabalhar de cada pessoa. Ele fica em `~/.claude/tino/perfil.json` (ou `$CLAUDE_CONFIG_DIR/tino/perfil.json`) e é escrito pela skill `tino-aprender`, depois do sim do usuário. O Tino relê o arquivo sozinho no fim de cada resposta.

Tino works with no setup. The profile only turns on what depends on how each person works. It lives in `~/.claude/tino/perfil.json` (or `$CLAUDE_CONFIG_DIR/tino/perfil.json`), is written by the `tino-aprender` skill after the user approves, and Tino re-reads it at the end of each response.

## Campos · Fields

| Campo | O que faz | Sem ele |
| --- | --- | --- |
| `versao` | Sempre `1`. | — |
| `idioma` | `pt-BR` ou `en`. Textos, dias e números. | Idioma do sistema (`LANG`). |
| `pastasIgnoradas` | Expressões regulares de pastas que não são projeto (temporárias do app). | As duas pastas temporárias do app. |
| `fluxo` | O fluxo de trabalho do usuário. `null` deixa o Tino no modo universal. | Modo universal. |
| `fluxo.arquivoProgresso` | Arquivo de progresso na pasta do projeto (`PROGRESSO.md`, `PROGRESS.md`…). O painel lê fase, próximo passo, decisões e correções dele. | Obrigatório dentro de `fluxo`. |
| `fluxo.secoes` | Começo dos títulos `##` de cada parte: `estado`, `fases` (lista `- [ ]`), `proximo`, `decisoes`, `correcoes`. | Os títulos padrão do idioma. |
| `fluxo.fraseContinuidade` | Frase que o usuário cola num chat novo. Liga o botão "Copiar frase" e o aviso de sessão longa usa ela. | O aviso de sessão longa sugere compactar. |
| `fluxo.agenteRevisor` | Subagente que revisa antes da entrega. Liga o aviso "revisor não rodou" e o botão "Rodar revisor". | Sem aviso de revisor. |
| `fluxo.ferramentaEntrega` | Ferramenta que entrega a peça (padrão `SendUserFile`). | `SendUserFile`, se houver revisor. |
| `fluxo.palavrasAprovacao` / `palavrasCorrecao` | Expressões que marcam aprovação e correção nas mensagens. Ligam os avisos "aprovou e não registrou" e "correção sem registro". | Listas padrão do idioma. |
| `atualizadoEm` | Data ISO. Depois de 30 dias, o Tino sugere `/tino aprender`. | — |

Exemplos: [`exemplos/perfil-fluxo-completo.json`](../exemplos/perfil-fluxo-completo.json) e [`exemplos/perfil-universal.json`](../exemplos/perfil-universal.json).

## Privacidade · Privacy

O perfil guarda só nomes (arquivo, títulos, agente) e expressões curtas. Nunca conteúdo de projeto. O Tino não faz chamadas de rede: lê os limites pela API do Claude Code, o arquivo de progresso e o git da pasta aberta, e guarda as amostras de uso no armazenamento local do mod.

The profile stores names only (file, headings, agent) and short patterns, never project content. Tino makes no network calls: it reads limits from Claude Code's API, the progress file and the git folder of the open project, and keeps usage samples in the mod's local store.
