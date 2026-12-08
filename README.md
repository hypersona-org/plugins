# Hypersona plugins

The Hypersona plugin for coding agents, and the marketplace files that let Claude Code and Codex install it. The plugin is in [plugins/hypersona](plugins/hypersona/): two skills, `hypersona` (add Hypersona to an app) and `hypersona-shapes` (write a shape package), and the Hypersona MCP server at `https://app.hypersona.org/mcp`.

## Install

Claude Code:

```text
/plugin marketplace add hypersona-org/plugins
/plugin install hypersona@hypersona
```

Codex:

```shell
codex plugin marketplace add hypersona-org/plugins
```

Any other agent: `npx skills add https://developer.hypersona.org --skill '*'`. The [developer documentation](https://developer.hypersona.org/agents/skill/) has every way.

## What is in this repository

| Path | For |
| --- | --- |
| `.claude-plugin/marketplace.json` | The Claude Code marketplace. |
| `.agents/plugins/marketplace.json` | The Codex marketplace. |
| `plugins/hypersona/.claude-plugin/plugin.json`, `.mcp.json` | The plugin for Claude Code and the Claude directory. |
| `plugins/hypersona/plugin.json`, `mcp.json` | The same plugin in the open Agent Plugins format, read by Codex and other agents. |
| `plugins/hypersona/skills/` | The skills, copied from developer.hypersona.org by `scripts/sync-skills.mjs`. Never edit them here. |

## Change the plugin

The skills are written once, in the Hypersona SDK, and developer.hypersona.org serves them with each Hypersona release. To bring a new release into the plugin, run `node scripts/sync-skills.mjs`, raise `version` in both `plugin.json` files, and open a pull request. The Check workflow fails every morning while the copy is behind the site.

Validate before you push:

```shell
claude plugin validate ./plugins/hypersona --profile directory
claude plugin validate .
node scripts/sync-skills.mjs --check
```

Licensed under Apache-2.0.
