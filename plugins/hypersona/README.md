# Hypersona

Build apps and agents on [Hypersona](https://hypersona.org), where each person keeps their own typed data, such as to-dos, notes and memories, and decides which apps and agents may use it. This plugin gives your coding agent two skills and a connection to the Hypersona MCP server.

## What you get

- **The `hypersona` skill** teaches the agent to add Hypersona to an app: pick a shared shape from ShapeHub before it writes a data model, install `@hypersona-org/sdk`, add the Connect with Hypersona button, read and write the person's data, keep a copy on the device, and answer every refusal by its code. It links to three complete examples on developer.hypersona.org.
- **The `hypersona-shapes` skill** teaches the agent to write a new shape package when no shape fits: descriptions, examples and rules for other agents, checked, tried as a draft and released only after you agree.
- **The Hypersona MCP server** at `https://app.hypersona.org/mcp`, so the agent can look up shapes, check a package, and read and write your own data while it builds.

## Install

In Claude Code:

```text
/plugin marketplace add hypersona-org/plugins
/plugin install hypersona@hypersona
```

In Codex:

```shell
codex plugin marketplace add hypersona-org/plugins
```

Then install Hypersona from the plugin list. For any other coding agent, install the skills with `npx skills add https://developer.hypersona.org --skill '*'`, as [Give your coding agent the Hypersona skill](https://developer.hypersona.org/agents/skill/) shows.

## Use it

Ask for the outcome and name the service:

```text
Add Connect with Hypersona to this app and keep its to-dos in the person's Hypersona.
The Hypersona service is https://app.hypersona.org.
```

The first time the agent calls a Hypersona tool, your browser opens to sign in to Hypersona and approve what the agent may see. You can turn that off again at any time in Hypersona under Apps and agents.

## What it sends and runs

The plugin itself runs nothing on your computer. Its only network connection is the Hypersona MCP server at `https://app.hypersona.org/mcp`, which signs you in with OAuth and acts only within the access you approve. The skills tell the agent to run `npm install @hypersona-org/sdk` and the `hypersona` command from that package in your project, and to read pages on `developer.hypersona.org`. Hypersona's [privacy policy](https://hypersona.org/legal/privacy) and [terms](https://hypersona.org/legal/terms) apply to the service.

## Help

Developer documentation: https://developer.hypersona.org. Support: support@hypersona.org.

The skills are the same files that the SDK package ships and that developer.hypersona.org serves. Licensed under Apache-2.0.
