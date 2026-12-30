# Hypersona plugins

The Hypersona plugin for coding agents, and the marketplace files that let Claude Code and Codex install it and the [Recall plugin](#the-recall-plugin). The Hypersona plugin is in [plugins/hypersona](plugins/hypersona/): two skills, `hypersona` (add Hypersona to an app) and `hypersona-shapes` (write a shape package). The plugin declares the Hypersona MCP server at `https://app.hypersona.org/mcp` (`plugins/hypersona/.mcp.json` for Claude, `agent-plugins/hypersona/mcp.json` for Codex). The same server is listed in the Claude directory as the Hypersona connector.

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

### The Recall plugin

[Recall](https://recall.hypersona.org) is a board you share with your agents. Its plugin, `recall`, is one skill that teaches an agent to work on that board. Install it in a terminal:

```shell
claude plugin marketplace add hypersona-org/plugins ; claude plugin marketplace update hypersona ; claude plugin install recall@hypersona
codex plugin marketplace add hypersona-org/plugins ; codex plugin marketplace upgrade hypersona ; codex plugin add recall@hypersona
```

The middle step is for whoever added the marketplace before: without it, the agent looks in its old copy and does not find a newer plugin. To update the plugin later in Claude Code, run `claude plugin marketplace update hypersona ; claude plugin update recall@hypersona`.

Any other agent: `npx skills add hypersona-org/recall`. The plugin is kept in [hypersona-org/recall](https://github.com/hypersona-org/recall/tree/main/plugin), so it stays in step with the board; the marketplace files here only point to it.

## What is in this repository

| Path | For |
| --- | --- |
| `.claude-plugin/marketplace.json` | The Claude Code marketplace. |
| `.agents/plugins/marketplace.json` | The Codex marketplace. |
| `plugins/hypersona/` | The plugin for Claude Code and the Claude directory: `.claude-plugin/plugin.json`, `.mcp.json`, the skills, README, license and icon. This is the folder submitted to the directory, so it holds only Markdown, JSON and images. |
| `agent-plugins/hypersona/` | The same plugin in the open Agent Plugins format (`plugin.json`, `mcp.json`), read by Codex and other agents. |
| `scripts/build-openai-zip.mjs` | Builds the ZIP for the ChatGPT plugin directory from `agent-plugins/hypersona/`. |
| `skills.lock.json` | The `@hypersona-org/sdk` version whose skills the plugin carries, with its npm tarball and integrity. |
| `*/hypersona/skills/` | The skills, copied from the pinned SDK version by `scripts/sync-skills.mjs`. Never edit them here. The copy leaves out each skill's `examples/` programs and links to them on the site instead, because the directory accepts no program files from an organization it has not verified. |

## Change the plugin

The skills are written once, in the Hypersona SDK. `skills.lock.json` pins one SDK version and its npm integrity, and `scripts/sync-skills.mjs` copies that version's skills, so the same lock always gives the same files. developer.hypersona.org serves the skills of the SDK version its latest release pins; the plugin follows it:

```shell
node scripts/sync-skills.mjs --sdk docs     # pin the version developer.hypersona.org uses, copy its skills, raise the plugin version
node scripts/sync-skills.mjs --sdk 0.12.0   # or a version you name
```

The Sync skills workflow does this each morning and opens (or updates) one pull request on the branch `sync/skills` when it changes anything; merging it is a person's decision. By hand, open a pull request yourself. The sync raises `version` in `plugins/hypersona/.claude-plugin/plugin.json` and `agent-plugins/hypersona/plugin.json` itself when the skills change. The Check workflow fails on a pull request whose skills differ from the pinned version, and every morning while the pin is behind the latest docs release.

Validate before you push:

```shell
claude plugin validate ./plugins/hypersona --profile directory
claude plugin validate .
node scripts/sync-skills.mjs --check        # the copy equals the pinned SDK version
node scripts/sync-skills.mjs --check-docs   # the pin is the version developer.hypersona.org uses
```

## Build the ChatGPT plugin ZIP

The ChatGPT plugin directory takes a ZIP of the Agent Plugins folder. `agent-plugins/hypersona/plugin.json` carries the listing (`extensions.com.openai.interface`) and the review test cases (`extensions.com.openai.review`: five that should use Hypersona and three that should not). The script adds the sign-in details (OAuth with a client ID metadata document) to the ZIP's `mcp.json` only, because the open Agent Plugins schema has no place for them.

```shell
node scripts/build-openai-zip.mjs --draft   # dist/hypersona-openai-<version>-draft.zip, without the demo video
node scripts/build-openai-zip.mjs           # dist/hypersona-openai-<version>.zip, to submit
```

Upload the draft first: the portal shows the token for the domain check only after an upload. The ZIP to submit needs the address of the demo video in `demo_recording_url`, and the script refuses to build it without one. Reviewer sign-in details never go in the ZIP or this repository: they are typed into the review form on the OpenAI Platform.

Licensed under Apache-2.0.
