---
name: tino-aprender
description: Teaches Tino (the usage mascot mod) the user's Claude Code setup and writes its profile. Use right after installing Tino, when the user runs "/tino aprender" or "/tino learn", or when they ask Tino to re-learn, reconfigure or update its profile. Read-only until the user approves the summary.
---

# Tino learns your setup

Tino is a mod that shows context, the 5-hour and weekly limits, how long each lasts at the current pace, and alerts. Its core works for everyone with no setup. This skill finds out how *this* user works so Tino can also follow their workflow: the progress file they keep per project, the reviewer agent they run before delivering, the phrase they paste to continue in a new chat, and the language they speak.

Talk to the user in their language (the one they write in). Keep it short and visual: what you found, what Tino will do with it.

## Rules

- **Read only** until the user approves. Never edit the user's `CLAUDE.md`, settings, hooks, agents or project files.
- The profile stores **names only**: file names, section titles, agent names, short regexes. Never project content, client names, paths with personal names, or anything secret.
- If something is unclear, leave that field out. A missing field turns that feature off; a wrong one makes Tino nag. When in doubt, off.

## 1. Find the Claude folder

`CLAUDE_DIR` is `$CLAUDE_CONFIG_DIR` if set, else `~/.claude`. The profile goes to `CLAUDE_DIR/tino/perfil.json`. If a profile already exists, read it and treat this run as an update: show what changes.

## 2. Gather (read-only)

Read what exists, skipping what does not:

1. **Global instructions:** `CLAUDE_DIR/CLAUDE.md` and any file it imports with `@`.
2. **Agents:** names and descriptions in `CLAUDE_DIR/agents/*.md` and in enabled plugins (`claude plugin list` if available).
3. **Recent projects:** the 10 most recently modified folders under `CLAUDE_DIR/projects/`. Each folder name is a project path with `/` and other characters turned into `-`; recover the real path by checking which candidate exists on disk. Skip temporary folders (names with `scratch`, `spares`, `tmp`).
4. In each real project folder found: its `CLAUDE.md`, and whether it has a progress-style file at the top level: `PROGRESSO.md`, `PROGRESS.md`, `HANDOFF.md`, `STATUS.md`, `NOTES.md`, `TODO.md`. Read only the `#` and `##` headings and the first line of each such file.

## 3. Decide

- **idioma:** `pt-BR` if the user writes in Portuguese (instructions, recent prompts), else `en`. Only these two exist.
- **fluxo.arquivoProgresso:** the progress file name the instructions tell Claude to keep, or the one found in at least 2 recent projects. None found → `fluxo: null` (Tino stays universal, and that is fine).
- **fluxo.secoes:** map the headings of that file to Tino's five slots. Use the start of the heading as written (Tino matches the beginning, case-insensitive):
  - `estado` current status (e.g. "Estado", "Status", "Current state")
  - `fases` a checklist of phases with `- [ ]` / `- [x]` items (e.g. "Fases", "Phases", "Milestones")
  - `proximo` the next step (e.g. "Próximo passo", "Next step", "Next")
  - `decisoes` decisions log (e.g. "Decisões", "Decisions")
  - `correcoes` corrections log (e.g. "Correções", "Corrections", "Feedback")
  Leave out a slot the file does not have.
- **fluxo.fraseContinuidade:** an exact phrase the instructions tell the user to paste in a new chat to resume (e.g. "Continue from PROGRESS.md"). Only if written literally in the instructions.
- **fluxo.agenteRevisor:** an agent whose name or description says it reviews or checks work before it is shown or delivered, *and* that the instructions say to run before delivering. Name exactly as the agent is named. Otherwise leave out.
- **fluxo.ferramentaEntrega:** the tool the instructions use to deliver files to the user (often `SendUserFile`). Only with a reviewer.
- **fluxo.palavrasAprovacao / palavrasCorrecao:** leave out to use Tino's defaults for the language. Add words only if the instructions name how the user approves or corrects (e.g. "say *approved* to move on").
- **pastasIgnoradas:** keep `["/scratch-workspaces/", "/\\.claude/spares/"]` and add any temporary-work folders the instructions mention.

## 4. Show the summary and ask

Show a short table: each field, the value, and in one phrase where it came from ("your CLAUDE.md, line about progress"; "found in 6 of 10 recent projects"). Then list what Tino will do with it, for example:

- "When you approve a step and PROGRESS.md does not change, Tino reminds you."
- "When a piece is delivered without `reviewer` running in the last hour, Tino reminds you."
- "In long sessions, the button copies 'Continue from PROGRESS.md'."

With `fluxo: null`, say Tino will show limits, context, forecasts and alerts, and that the workflow alerts stay off until a progress file shows up (run `/tino aprender` again later).

Ask the user to approve or correct. Apply corrections and show the summary again if anything changed.

## 5. Write

After the user approves, write `CLAUDE_DIR/tino/perfil.json`:

```json
{
  "versao": 1,
  "idioma": "pt-BR",
  "pastasIgnoradas": ["/scratch-workspaces/", "/\\.claude/spares/"],
  "fluxo": {
    "arquivoProgresso": "PROGRESSO.md",
    "secoes": { "estado": "Estado", "proximo": "Próximo passo", "decisoes": "Decisões", "correcoes": "Correções" },
    "fraseContinuidade": "Continue pelo PROGRESSO.md",
    "agenteRevisor": "revisor-visual",
    "ferramentaEntrega": "SendUserFile"
  },
  "atualizadoEm": "<today, ISO date>"
}
```

Tino re-reads the profile by itself at the end of the next turn. Tell the user in one line that Tino now knows their setup, and that `/tino aprender` runs this again whenever the setup changes. The full format is in the repository's `docs/perfil.md`.
