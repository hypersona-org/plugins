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
| `plugins/hypersona/` | The plugin for Claude Code and the Claude directory: `.claude-plugin/plugin.json`, `.mcp.json`, the skills, README, license and icon. This is the folder submitted to the directory, so it holds only Markdown, JSON and images. |
| `agent-plugins/hypersona/` | The same plugin in the open Agent Plugins format (`plugin.json`, `mcp.json`), read by Codex and other agents. |
| `scripts/build-openai-zip.mjs` | Builds the ZIP for the ChatGPT plugin directory from `agent-plugins/hypersona/`. |
| `*/hypersona/skills/` | The skills, copied from developer.hypersona.org by `scripts/sync-skills.mjs`. Never edit them here. The copy leaves out each skill's `examples/` programs and links to them on the site instead, because the directory accepts no program files from an organization it has not verified. |

## Change the plugin

The skills are written once, in the Hypersona SDK, and developer.hypersona.org serves them with each Hypersona release. To bring a new release into the plugin, run `node scripts/sync-skills.mjs`, raise `version` in `plugins/hypersona/.claude-plugin/plugin.json` and `agent-plugins/hypersona/plugin.json`, and open a pull request. The Check workflow fails every morning while the copy is behind the site.

Validate before you push:

```shell
claude plugin validate ./plugins/hypersona --profile directory
claude plugin validate .
node scripts/sync-skills.mjs --check
```

## Build the ChatGPT plugin ZIP

The ChatGPT plugin directory takes a ZIP of the Agent Plugins folder. `agent-plugins/hypersona/plugin.json` carries the listing (`extensions.com.openai.interface`) and the review test cases (`extensions.com.openai.review`: five that should use Hypersona and three that should not). The script adds the sign-in details (OAuth with a client ID metadata document) to the ZIP's `mcp.json` only, because the open Agent Plugins schema has no place for them.

```shell
node scripts/build-openai-zip.mjs   # writes dist/hypersona-openai-<version>.zip
```

It refuses to build until `demo_recording_url` holds the real demo video address. Reviewer sign-in details never go in the ZIP or this repository: they are typed into the review form on the OpenAI Platform.

Licensed under Apache-2.0.
