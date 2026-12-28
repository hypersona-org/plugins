# Hypersona

Build apps and agents on [Hypersona](https://hypersona.org), where each person keeps their own typed data, such as to-dos, notes and memories, and decides which apps and agents may use it. This plugin gives your coding agent two skills and the Hypersona MCP server.

## What you get

- **The `hypersona` skill** teaches the agent to add Hypersona to an app: pick a shared shape from ShapeHub before it writes a data model, install `@hypersona-org/sdk`, add the Connect with Hypersona button, read and write the person's data, keep a copy on the device, and answer every refusal by its code. It links to three complete examples on developer.hypersona.org.
- **The `hypersona-shapes` skill** teaches the agent to write a new shape package when no shape fits: descriptions, examples and rules for other agents, checked, tried as a draft and released only after you agree.
- **The Hypersona MCP server** at `https://app.hypersona.org/mcp`, the same server as [the Hypersona connector in the Claude directory](https://claude.ai/directory/hypersona). The agent uses it to look up shapes, check a package, and read and write your own data while it builds. Its tools are listed below.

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

## What the Hypersona tools can do

Every call to a tool of the Hypersona MCP server acts as one of your personas and only within what you approved: you decide kind by kind, such as to-dos or notes, what the agent may see. Adding, changing and deleting each need your OK on an approval page the first time for each kind, and you can take any of it back in Hypersona under Apps and agents. Memories and other sensitive kinds stay off until you switch them on.

**Read only.** These change nothing:

- `whoami`: which persona the agent acts as.
- `types`: which kinds of data the persona keeps, and how many the agent may read.
- `shapes`, `get_shape`: the kinds of data on ShapeHub, and how to write one.
- `find`, `browse`, `read`, `read_many`, `read_metadata`: look up and read your documents and their details.
- `shared_with_me`: what other people share with you, once you let the agent see it.
- `request_access`: makes a link you can open to give the agent the access it asks for. Nothing changes until you approve.
- `check_package`: checks a shape package an agent wrote. It stores and publishes nothing.

**Add and change your data.** These write to your own store, never anyone else's:

- `create_resource`: saves a new document, such as a to-do or a note.
- `create_container`: makes a new folder.
- `replace_resource`, `update_facts`: change a document.
- `set_metadata`: changes a document's details, such as its title.

**Delete.** `delete_resource` deletes one document or empty folder, and its details. It cannot be undone.

**Publish.** `publish_package` publishes a shape package to ShapeHub under your developer name. A shape describes a kind of data, such as a to-do, and holds none of your own data. Once published, others can use it. You approve each publish, and a released version can't be changed.

Hypersona has no tools for sending email or messages, or for payments. Access to your data can only be changed by you, in Hypersona.

## What it sends and runs

The plugin holds only Markdown, JSON and an image, and runs nothing on your computer. Its only network connection is the Hypersona MCP server at `https://app.hypersona.org/mcp`, declared in `.mcp.json`. It signs you in with OAuth in your browser and acts only within the access you approve.

The skills ask the agent to do these things in your project, the way any developer would:

- Install `@hypersona-org/sdk`, Hypersona's own package on npm (Apache-2.0, published with npm provenance), and run its `hypersona` command to add shapes to your app.
- To publish a shape package, run `hypersona publish`, which reads a publish key that you create in Hypersona from the `HYPERSONA_PUBLISH_TOKEN` variable. The skill asks you before anything is published, and never prints the key.

The skills link to three examples on developer.hypersona.org for you or the agent to read. They don't load instructions from it. Hypersona's [privacy policy](https://hypersona.org/legal/privacy) and [terms](https://hypersona.org/legal/terms) apply to the service.

## Help

Developer documentation: https://developer.hypersona.org. Support: support@hypersona.org.

The skills are the same files that the SDK package ships and that developer.hypersona.org serves. Licensed under Apache-2.0.
