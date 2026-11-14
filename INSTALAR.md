# Installing Tino: steps for Claude

> **For the user:** paste this in Claude Code and Claude does the rest:
> `Install Tino by following https://github.com/oiurysouza/tino/blob/main/INSTALAR.md`
> (em português: `Instale o Tino seguindo https://github.com/oiurysouza/tino/blob/main/INSTALAR.md`)

You are Claude, installing Tino for the user you are talking to. Follow these steps in order, check each one, and talk to the user in their language. Say in one line what each step does before running it. Stop and tell the user if a step fails; never work around a failure by editing their `CLAUDE.md`, hooks or agents.

## 1. Check that this Claude Code runs mods

Tino is a mod: a plugin with a hooks module that draws a bar above the prompt and a side panel. Mods need a recent Claude Code (the desktop app's Code tab, or the CLI) with function hooks.

- Find the `claude` command: `command -v claude`. In the desktop app it may not be on the PATH; then look for it under `~/Library/Application Support/Claude/claude-code/*/` (macOS) and use the newest one found. Call it `CLAUDE` below.
- Run `"$CLAUDE" --version` and `"$CLAUDE" plugin --help`. If `plugin install` is not listed, tell the user their Claude Code needs an update, and stop.

## 2. Install

From a shell:

```bash
"$CLAUDE" plugin install tino --marketplace oiurysouza/tino
```

It asks to add the marketplace (`y`) and for a scope: choose **user**, so Tino shows in every project. If the command cannot run in this session, give the user the in-app path instead: click **+** next to the prompt box → **Plugins** → **Add marketplace** with `oiurysouza/tino` → **Add plugin** → Tino.

If the repository is private, the install only works for people GitHub lets read it, with a git credential for github.com already on the machine (`gh auth login` then `gh auth setup-git`). The install never asks for one: if it fails with an authentication error, say so and stop.

**Fallback, only if the marketplace install is not available:** clone into the Claude folder and add it to `CLAUDE_CODE_PLUGIN_DIRS`.

```bash
git clone https://github.com/oiurysouza/tino.git "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/tino/repo"
```

Then, in `~/.claude/settings.json`, under `env`, **add** `<that folder>/plugin` to `CLAUDE_CODE_PLUGIN_DIRS`. If the variable already has a value, keep it and append with the platform's path separator (`:` on macOS and Linux). Show the user the line before and after, and ask before saving. Never replace other entries.

## 3. Teach Tino the user's setup

Use the `tino-aprender` skill that came with the plugin (`tino:tino-aprender`). It reads the user's setup, shows a summary, asks for approval and only then writes `~/.claude/tino/perfil.json`. If the skill is not found yet (it loads in new sessions), follow `plugin/skills/tino-aprender/SKILL.md` from the repository yourself.

## 4. Show it working

Ask the user to start a new chat (or reload plugins with `/reload-plugins` in a terminal). Tino appears above the prompt: the mascot, then Context, 5 hours and Week. In the new chat, `/tino` opens the panel.

Tell the user, in three short lines:
- what Tino shows (limits, how long they last, alerts);
- what it learned about their setup (or that it runs in universal mode);
- `/tino aprender` re-learns after the setup changes; `/tino testar ctx-70` shows a sample alert.

## Uninstall

```bash
"$CLAUDE" plugin uninstall tino
```

Then delete `~/.claude/tino/` (the profile, and the clone if the fallback was used) and, if the fallback was used, remove that one entry from `CLAUDE_CODE_PLUGIN_DIRS`.
