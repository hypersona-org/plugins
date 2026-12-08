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

## What the Hypersona tools can do

The Hypersona MCP server brings eighteen tools. Every call acts as one of your personas and only within what you approved: you decide kind by kind, such as to-dos or notes, what the agent may see. Adding, changing and deleting each need your OK on an approval page the first time for each kind, and you can take any of it back in Hypersona under Apps and agents. Memories and other sensitive kinds stay off until you switch them on.

**Read only.** These change nothing:

- `whoami`: which persona the agent acts as.
- `types`: which kinds of data the persona keeps, and how many the agent may read.
- `shapes`, `get_shape`: the kinds of data on ShapeHub, and how to write one.
- `find`, `browse`, `read`, `read_many`, `read_metadata`: look up and read your documents and their details.
- `check_package`: checks a shape package an agent wrote. It stores and publishes nothing.

**Add and change your data.** These write to your own store, never anyone else's:

- `create_resource`: saves a new document, such as a to-do or a note.
- `create_container`: makes a new folder.
- `replace_resource`, `update_facts`: change a document.
- `set_metadata`: changes a document's details, such as its title.
- `set_home`: makes a folder the place where one kind of data is kept. Only you, as the store's owner, can do this.

**Delete.** `delete_resource` deletes one document or empty folder, and its details. It cannot be undone.

**Publish.** `publish_package` publishes a shape package (a description of a kind of data, not your data) on ShapeHub under your developer name, where other people and apps can see and use it. You approve each publish on its own approval page, and a released version can't be changed later.

No tool sends email or messages, makes payments, or changes who has access to your data. Only you change access, in Hypersona itself.

## What it sends and runs

The plugin itself runs nothing on your computer. Its only network connection is the Hypersona MCP server at `https://app.hypersona.org/mcp`, which signs you in with OAuth and acts only within the access you approve. The skills tell the agent to run `npm install @hypersona-org/sdk` and the `hypersona` command from that package in your project, and to read pages on `developer.hypersona.org`. Hypersona's [privacy policy](https://hypersona.org/legal/privacy) and [terms](https://hypersona.org/legal/terms) apply to the service.

## Help

Developer documentation: https://developer.hypersona.org. Support: support@hypersona.org.

The skills are the same files that the SDK package ships and that developer.hypersona.org serves. Licensed under Apache-2.0.
